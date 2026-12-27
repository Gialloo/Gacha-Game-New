import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const html = readFileSync(new URL("./combat.html", import.meta.url), "utf8");
const gachaIndex = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const previewWorkflow = readFileSync(new URL("./.github/workflows/preview-deploy.yml", import.meta.url), "utf8");

test("combat page has one syntactically valid inline module", () => {
  const marker = '<script type="module">';
  const start = html.indexOf(marker);
  const end = html.indexOf("</script>", start + marker.length);
  assert.notEqual(start, -1, "inline module start exists");
  assert.notEqual(end, -1, "inline module end exists");
  assert.equal(html.indexOf(marker, start + marker.length), -1, "only one inline module is expected");
  const path = join(tmpdir(), "packet-collision-inline-check.mjs");
  try {
    writeFileSync(path, html.slice(start + marker.length, end), "utf8");
    const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr || result.stdout || "inline module syntax check failed");
  } finally {
    try { unlinkSync(path); } catch {}
  }
});

test("combat HUD keeps every required interaction hook unique", () => {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(match => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual(duplicates, []);
  assert.ok(html.includes('id="egoCinematic"'), "EGO cinematic overlay must exist");
  assert.ok(html.includes("function playEgoCinematic"), "EGO cinematic runner must exist");
  assert.ok(html.includes("sprite-attack"), "character attack pose animation must exist");
  assert.ok(html.includes("EGO_CINEMATICS"), "character-specific EGO sequences must exist");
  for (const id of [
    "turnLabel", "phaseTitle", "phaseCount", "phaseHint", "resources",
    "partyRoster", "partyHint", "applyPartyBtn", "dashboard", "skillList",
    "targetList", "selectionHint", "overclockBtn", "guardBtn", "powerGuardBtn",
    "evadeBtn", "counterBtn", "clashCounterBtn", "commitBtn", "undoBtn",
    "resetBtn", "log", "forecastTitle", "forecastDetails", "forecastPower",
    "forecastBits", "forecastTarget", "allyField", "enemyField", "attackLinks"
  ]) assert.ok(ids.includes(id), "missing combat HUD hook: " + id);
});

test("mobile landscape HUD keeps readable controls inside explicit layout rows", () => {
  const mobile = html.slice(html.indexOf("@media(orientation:portrait) and (max-width:700px){"));
  assert.ok(mobile.includes("grid-template-rows:minmax(0,1.12fr) auto minmax(0,.95fr)"), "mobile viewport must allocate stage, tactical bar, and command deck rows");
  assert.ok(mobile.includes(".party-box .party-controls{display:flex"), "party deployment must remain available in the rotated portrait-phone layout");
  assert.ok(mobile.includes(".party-box .party-controls button{width:100%;min-height:24px"), "party deployment button must remain touch-accessible in the narrow mobile roster panel");
  assert.ok(mobile.includes(".defense-actions .btn{flex:0 0 auto"), "defense controls must remain usable in a horizontal scroll row");
  assert.ok(mobile.includes(".actor-thread b{font-size:6px"), "THREAD labels must not collapse to unreadable microtext");
  assert.ok(mobile.includes(".fighter-name{font-size:7px"), "fighter names must remain legible on phone landscape");
  assert.ok(!mobile.includes("font-size:3px"), "mobile layout must not use 3px text");
});

test("campaign combat UI exposes encounter selection and a persistent first-clear result", () => {
  assert.ok(html.includes('id="encounterSelect"'), "campaign encounter picker must exist");
  assert.ok(html.includes('id="encounterResult"'), "encounter result panel must exist");
  assert.ok(html.includes('id="encounterReward"'), "first-clear reward must be visible");
  assert.ok(html.includes('id="retryEncounterBtn"'), "completed encounters must offer a retry");
  assert.ok(html.includes('"Continue campaign"'), "a first clear must offer a direct path to the next unlocked encounter");
  assert.ok(html.includes("function finishEncounter(victory)"), "victory and defeat must share a terminal result handler");
  assert.ok(html.includes("applyEncounterVictory(latestGachaLoad.state,activeEncounterId)"), "first-clear rewards must use the tested progression contract");
  assert.ok(html.includes("saveGachaSave(localStorage,result.state"), "campaign reward and clear state must be persisted through protected Gacha storage");
});

test("isolated preview deploy copies all campaign runtime modules", () => {
  assert.ok(previewWorkflow.includes("cp preview-source/gacha-storage.js site/preview/gacha-storage.js"));
  assert.ok(previewWorkflow.includes("cp preview-source/gacha-storage.js site/gacha-storage.js"), "root Gacha page must read and preserve campaign progression");
  assert.ok(previewWorkflow.includes("cp preview-source/encounter-progression.js site/preview/encounter-progression.js"));
  assert.ok(previewWorkflow.includes("test -s site/preview/gacha-storage.js"));
  assert.ok(previewWorkflow.includes("test -s site/gacha-storage.js"));
  assert.ok(previewWorkflow.includes("New · Packet Collision campaign"), "public preview landing page must describe the campaign build");
  assert.ok(previewWorkflow.includes("Enter Campaign →"), "public preview entry point must be relabeled for the campaign");
  assert.ok(previewWorkflow.includes('href="./preview/combat.html"'), "public Gacha entry point must route into the isolated campaign preview");
  assert.ok(previewWorkflow.includes("test -s site/preview/encounter-progression.js"));
});

test("published Gacha entry point uses protected save storage from the preview source", () => {
  assert.ok(previewWorkflow.includes("cp preview-source/index.html site/index.html"), "Pages must publish the save-safe Gacha entry point, not the stale main copy");
  assert.ok(gachaIndex.includes('import { loadGachaSave, saveGachaSave } from "./gacha-storage.js";'), "Gacha entry point must load the protected storage helper");
  assert.ok(gachaIndex.includes("saveGachaSave(localStorage, state, characters, storageKey, saveSafe, initial)"), "Gacha summons must persist through validated storage");
  assert.ok(!gachaIndex.includes("localStorage.setItem(storageKey, JSON.stringify(state))"), "Gacha entry point must not bypass protected storage");
});

test("assembled Gacha entry point opens the isolated campaign preview", () => {
  assert.ok(previewWorkflow.includes('s|href="./combat.html"|href="./preview/combat.html"|'), "Gacha campaign CTA must open the deployed preview, not the legacy main combat page");
});

test("combat presentation is landscape-first with per-unit THREAD placement", () => {
  assert.ok(html.includes("@media(orientation:portrait) and (max-width:700px)"), "portrait phones must rotate into landscape combat");
  assert.ok(html.includes("transform:rotate(90deg) translateY(-100%)"), "portrait layout must use a horizontal battle viewport");
  assert.ok(html.includes(".actor-threads{display:grid"), "each ally must own a visible THREAD row");
  assert.ok(html.includes('data-actor-thread="'), "THREAD cards must be attached to their unit");
  assert.ok(html.includes('$("enemyField").addEventListener("click"'), "enemy models must be direct target selectors");
  assert.ok(html.includes('targeted?"targeted ":""'), "selected enemy must receive a visible target state");
});
