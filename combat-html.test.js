import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const html = readFileSync(new URL("./combat.html", import.meta.url), "utf8");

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

test("combat presentation is landscape-first with per-unit THREAD placement", () => {
  assert.ok(html.includes("@media(orientation:portrait) and (max-width:700px)"), "portrait phones must rotate into landscape combat");
  assert.ok(html.includes("transform:rotate(90deg) translateY(-100%)"), "portrait layout must use a horizontal battle viewport");
  assert.ok(html.includes(".actor-threads{display:grid"), "each ally must own a visible THREAD row");
  assert.ok(html.includes('data-actor-thread="'+t.id+'"') || html.includes('data-actor-thread="'+t.id), "THREAD cards must be attached to their unit");
  assert.ok(html.includes('$("enemyField").addEventListener("click"'), "enemy models must be direct target selectors");
  assert.ok(html.includes('targeted?"targeted ":""'), "selected enemy must receive a visible target state");
});
