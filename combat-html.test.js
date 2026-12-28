import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const html = readFileSync(new URL("./combat.html", import.meta.url), "utf8");
const renderer = readFileSync(new URL("./combat-renderer.js", import.meta.url), "utf8");
const rendererBoot = readFileSync(new URL("./combat-renderer-boot.js", import.meta.url), "utf8");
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
  const style = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  assert.ok(style.includes(".ego-cinematic.open{display:grid}"), "EGO cinematic must become visible through its existing open state hook");
  assert.ok(html.includes("sprite-attack"), "character attack pose animation must exist");
  assert.ok(html.includes("EGO_CINEMATICS"), "character-specific EGO sequences must exist");
  for (const id of [
    "turnLabel", "rosterToggle", "logToggle", "clashLeftPortrait", "clashRightPortrait", "partyPanel", "logPanel", "phaseTitle", "phaseCount", "phaseHint", "resources",
    "partyRoster", "partyHint", "applyPartyBtn", "dashboard", "skillList",
    "targetList", "selectionHint", "overclockBtn", "guardBtn", "powerGuardBtn",
    "evadeBtn", "counterBtn", "clashCounterBtn", "commitBtn", "undoBtn",
    "resetBtn", "log", "forecastTitle", "forecastDetails", "forecastPower",
    "forecastBits", "forecastTarget", "allyField", "enemyField", "attackLinks"
  ]) assert.ok(ids.includes(id), "missing combat HUD hook: " + id);
});

test("mobile portrait keeps every THREAD and commit control inside a fixed viewport HUD", () => {
  const style = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  assert.ok(style.includes("@media(max-width:680px)"));
  assert.ok(style.includes("height:calc(100dvh - 44px - env(safe-area-inset-top) - env(safe-area-inset-bottom))"));
  assert.ok(style.includes("display:flex;flex-direction:column;overflow:hidden;padding:5px 5px calc(5px + env(safe-area-inset-bottom));gap:5px"), "mobile viewport must allocate space through a constrained flex stack");
  assert.ok(style.includes(".right{display:flex;flex:1 1 0;flex-direction:column;min-height:0;height:auto;overflow:hidden}"), "the command deck must consume only the remaining viewport height");
  assert.ok(style.includes(".dashboard-box{position:relative;inset:auto;flex:1 1 0;height:100%;min-height:0;z-index:5;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto auto"), "the command deck must stay inside the flex viewport, not use a fixed overlay");
  assert.ok(style.includes(".actor-threads{grid-column:1/-1;grid-row:3;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))"), "mobile THREAD rail must use the full row width");
  assert.ok(html.includes('$("dashboard").style.gridTemplateRows="repeat("+Math.max(1,sorted.length)+",minmax(0,1fr))"'), "command deck rows must adapt to the actual number of deployed allies");
  assert.ok(style.includes(".commit-btn{min-height:44px"), "the primary action must meet the 44px touch target");
  assert.ok(style.includes(".party-box,.logbox{display:none}"));
  assert.ok(!style.includes("}\\n .party-box"), "mobile overlay selectors must be separated by a real CSS newline");
  assert.ok(style.includes(".party-box.mobile-open,.logbox.mobile-open{display:block;position:fixed"));
  assert.ok(html.includes("class=\"mobile-return\""), "the roster overlay must keep the return-to-summons path accessible");
  assert.ok(style.includes(".top-tool{min-height:44px;min-width:56px"), "mobile overlay controls must meet a usable touch target");
  assert.ok(style.includes(".actor-thread b{grid-column:2;grid-row:1;font-size:11px"), "THREAD names must remain readable in the expanded mobile rail");
  assert.ok(style.includes(".actor-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:16px 44px 60px"), "each ally row must expose slots and a readable full-width THREAD rail");
  assert.ok(style.includes(".command-columns .command-panel:first-child{display:none}"), "the duplicate THREAD list must not consume mobile HUD space");
  assert.ok(style.includes(".targets{display:flex;flex-wrap:nowrap"), "enemy interception choices must remain available in a compact horizontal strip");
  assert.ok(style.includes("env(safe-area-inset-bottom)"), "mobile HUD must respect device safe areas");
  assert.ok(style.includes(".defense-actions .btn{flex:0 0 auto;min-height:44px"), "secondary action controls must remain comfortably tappable");
  assert.ok(style.includes(".fighter-name{font-size:12px"), "fighter names must use readable mobile type");
  assert.ok(!style.includes("rotate(90deg)"));
  assert.ok(!style.includes("position:fixed;inset:0 auto auto 0;width:100vh"));
});

test("clash character portraits and clash results are visible and animated at the same time", () => {
  assert.ok(html.includes('id="clashLeftPortrait"') && html.includes('id="clashRightPortrait"'));
  assert.ok(html.includes('classList.add("active")'));
  assert.ok(html.includes('const characterBeat=playBattleBeat(a,d,"clash")'));
  assert.ok(html.includes('await Promise.all([wait(750),characterBeat])'));
  assert.ok(!html.includes('await playBattleBeat(collisionWinner,collisionLoser,"clash")'));
});

test("campaign combat UI exposes encounter selection and a persistent first-clear result", () => {
  assert.ok(html.includes('id="encounterSelect"'), "campaign encounter picker must exist");
  assert.ok(html.includes('id="encounterResult"'), "encounter result panel must exist");
  assert.ok(html.includes('id="encounterReward"'), "first-clear reward must be visible");
  assert.ok(html.includes('id="retryEncounterBtn"'), "completed encounters must offer a retry");
  assert.ok(html.includes('"Continue campaign"'), "a first clear must offer a direct path to the next unlocked encounter");
  assert.ok(html.includes("function finishEncounter(victory)"), "victory and defeat must share a terminal result handler");
  assert.ok(html.includes("applyEncounterVictory(latest.state,activeEncounterId)"), "first-clear rewards must use the tested progression contract");
  assert.ok(html.includes("saveGachaSave(localStorage,result.state"), "campaign reward and clear state must be persisted through protected Gacha storage");
});

test("WebGL Fresnel shader references a declared view-space normal", () => {
  assert.ok(renderer.includes("normalize(vNormal)"), "Fresnel lighting must use the declared vNormal varying");
  assert.ok(!renderer.includes("normalize(normal)"), "do not reference normal before normal_fragment_begin declares it");
  assert.ok(renderer.includes("packet-pbr-erosion-fresnel-v3"), "shader cache key must change with the corrected shader source");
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

test("combat uses the approved DarkTales left-allies, right-enemies battlefield placement", () => {
  const style = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  assert.ok(style.includes(".arena{") && style.includes("grid-template-columns:minmax(0,1fr) 52px minmax(0,1fr)"), "battlefield must reserve a clear central lane between both teams");
  assert.ok(style.includes(".arena .arena-caption,.arena .attack-links{position:absolute"), "battlefield decoration and attack links must not participate in grid placement");
  assert.ok(html.indexOf('id="allyField"') < html.indexOf('id="arena-mid"') || html.includes('<div class="side" id="allyField"></div>'), "allies must occupy the left battlefield lane");
  assert.ok(html.includes('<div class="side" id="enemyField"></div>'), "enemies must occupy the right battlefield lane");
  assert.ok(style.includes("@media(max-width:680px)"), "the same left/right formation must adapt on narrow screens");
  assert.ok(style.includes("height:100dvh;min-height:0") && style.includes("overflow:hidden!important"), "portrait mobile combat must fit a fixed viewport without page scrolling");
  assert.ok(style.includes("grid-template-columns:repeat(3,minmax(0,1fr))"), "mobile THREAD cards must remain visible as distinct draggable actions");
  assert.ok(style.includes("@media(max-height:520px) and (orientation:landscape)"), "short landscape screens need a separate readable layout");
  assert.ok(style.includes("min-height:46px"), "touch targets must remain comfortably tappable");
  assert.ok(!style.includes("rotate(90deg)"), "the page must not be rotated to simulate landscape");
  assert.ok(style.includes(".actor-threads{display:grid"), "each ally must own a visible THREAD row");
  assert.ok(html.includes('data-actor-thread="'), "THREAD cards must be attached to their unit");
  assert.ok(html.includes('$("enemyField").addEventListener("click"'), "enemy models must be direct target selectors");
  assert.ok(html.includes('targeted?"targeted ":""'), "selected enemy must receive a visible target state");
  assert.ok(html.includes(`data-enemy-slot="'+a.slotId+'"`), "every declared enemy action must be a direct interception target");
  assert.ok(html.includes('class="intent-drop"'), "enemy intentions must render as visible drop targets");
  assert.ok(html.includes('function assignDraggedThread(unitId,slotId,threadId,targetId)'), "a dropped THREAD must be assigned to its selected ally slot");
  assert.ok(html.includes('listenDocument("pointermove"'), "drag planning must use pointer events for mouse, pen and touch");
  assert.ok(html.includes('ghost.className="thread-drag-ghost"'), "dragging must have visible feedback");
  assert.ok(html.includes('.intent-drop.drag-over'), "enemy intent must visibly accept a dragged THREAD");
});


test("summon screen does not promise a non-existent featured banner or cross-banner pity", () => {
  assert.ok(gachaIndex.includes("STANDARD SUMMONS · PROTOTYPE"));
  assert.ok(gachaIndex.includes("one summon pool"));
  assert.ok(!gachaIndex.includes("LIMITED · FEATURED"));
  assert.ok(!gachaIndex.includes("carry over between banners"));
});

 
test("combat targets are keyboard-operable and the collision dialog has accessible focus semantics", () => {
  assert.ok(html.includes('role="button" tabindex="'), "fighter targets must expose keyboard button semantics");
  assert.ok(html.includes(`role="'+(ally?"button":"group")+'"`), "enemy formations must not contain nested interactive buttons");
  assert.ok(html.includes('role="button" tabindex="0" aria-label="Drop a THREAD to intercept '), "enemy declared actions must be keyboard-accessible drop targets");
  assert.ok(html.includes('aria-labelledby="clashTitle" aria-describedby="clashMessage"'));
  assert.ok(html.includes('aria-hidden="true" aria-labelledby="clashTitle"'));
  assert.ok(html.includes('clashCard.focus({preventScroll:true})'));
  assert.ok(html.includes('id="phaseTitle" tabindex="-1"'));
  assert.ok(html.includes('focusReturn.focus({preventScroll:true})'));
  assert.ok(html.includes('clashNext.addEventListener("click",finish)'));
  assert.ok(html.includes('setTimeout(finish,prefersReducedMotion?900:1800)'), "collision result must auto-advance while remaining skippable");
  assert.ok(html.includes('if(e.key==="Tab")') && html.includes('if(e.key==="Escape"'), "collision dialog must trap focus and support Escape");
  assert.ok(html.includes('const prefersReducedMotion=typeof window!=="undefined"?(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches??false):false'));
});


test("Commit requires an explicit THREAD and target for every active ally slot", () => {
  assert.ok(html.includes("function requiredPlanSlotIds()"));
  assert.ok(html.includes("function isPlanComplete()"));
  assert.ok(html.includes("isActionPlanComplete(requiredPlanSlotIds(),plan)"));
  assert.ok(html.includes("if(!isPlanComplete())"));
  assert.ok(!html.includes("// Fill unassigned slots with the first THREAD"));
  assert.ok(html.includes('plan.length+"/"+requiredSlots.length+" assigned."'));
  assert.ok(html.includes('BIT 1 "+bitOneChance(actor.corruzione)+"% · CORR "+actor.corruzione'));
  assert.ok(html.includes("thread.description"));
});

test("combat planning inputs are inert during turn resolution", () => {
  const body = name => {
    const start = html.indexOf(name);
    const end = html.indexOf(String.fromCharCode(10)+"}", start);
    return html.slice(start, end < 0 ? html.length : end);
  };
  for (const [name, guard] of [
    ["function chooseSlot(id)", "if(!isPlanningPhase(phase))return;"],
    ["function chooseThread(id)", "if(!isPlanningPhase(phase)||!selectedSlot)return;"],
    ["function assignThread()", "if(!isPlanningPhase(phase)||!selectedSlot"],
    ['function defenseAction(type="GUARD")', "if(!isPlanningPhase(phase)||!selectedSlot)return;"]
  ]) assert.ok(body(name).includes(guard), name + " must reject input outside planning");
  const dashboard = html.slice(html.indexOf('$("dashboard").addEventListener'), html.indexOf('$("skillList").addEventListener'));
  const skills = html.slice(html.indexOf('$("skillList").addEventListener'), html.indexOf('$("targetList").addEventListener'));
  assert.ok(dashboard.includes("if(!isPlanningPhase(phase))return;"), "dashboard clicks must be ignored outside planning");
  assert.ok(skills.includes("if(!isPlanningPhase(phase))return;"), "THREAD clicks must be ignored outside planning");
});

test("every living enemy offers a unit target plus optional intent COLLISION targets", () => {
  assert.ok(html.includes('FOCUS · "+unit.name+" · UNOPPOSED'), "every living enemy must be targetable without selecting an intent");
  assert.ok(html.includes('const intentChoices=actions.map(action=>({id:action.slotId,label:"CLASH · "+unit.name'), "enemy intents must remain separately selectable for COLLISION");
  assert.ok(html.includes("return [...intentChoices,unitChoice]"), "declared enemy intents remain the default before optional direct FOCUS");
  assert.ok(html.includes('selectedTarget.startsWith("unit:")'), "unit-only target IDs must resolve without an enemy action slot");
  assert.ok(html.includes('targetSlotId=targetAction?.slotId??null'), "unopposed attacks must not invent an opposing slot");
  assert.ok(html.includes('const action=enemyPlan.find(a=>a.unitId===unit.id&&!a.resolved);selectedTarget=action?.slotId??("unit:"+unit.id)'), "selecting an enemy portrait must default to its declared intent when present");
});

test("revisiting an ally slot restores its assigned THREAD and target", () => {
  const chooseSlot=html.slice(html.indexOf("function chooseSlot(id)"),html.indexOf("function chooseThread(id)"));
  assert.ok(chooseSlot.includes('const committed=plan.find(a=>a.slotId===slot.id)'), "slot selection must recover its committed plan entry");
  assert.ok(chooseSlot.includes('selectedThread=committed?.thread??draft?.thread??null'), "assigned or unfinished THREAD must be restored on slot switch");
  assert.ok(chooseSlot.includes('selectedTarget=committed?(committed.targetSlotId??("unit:"+committed.targetId)):(draft?.target??null)'), "assigned or unfinished target must be restored on slot switch");
  assert.ok(html.includes('.skill.assigned{'), "assigned THREADs need a persistent visual state");
  assert.ok(html.includes('class="assigned-mark"'), "assigned THREAD cards must show their saved state");
});

test("unfinished THREAD and target selections persist independently per ally slot", () => {
  const chooseSlot=html.slice(html.indexOf("function chooseSlot(id)"),html.indexOf("function chooseThread(id)"));
  assert.ok(html.includes("const slotDrafts=new Map()"), "planning drafts must be stored per slot");
  assert.ok(html.includes("function saveCurrentDraft()"), "current unfinished selection must be saved before switching");
  assert.ok(chooseSlot.includes("saveCurrentDraft();"), "switching slots must save the previous slot draft");
  assert.ok(chooseSlot.includes("draft=slotDrafts.get(slot.id)"), "switching back must restore that slot's draft");
  assert.ok(chooseSlot.includes("selectedThread=committed?.thread??draft?.thread??null"), "uncommitted THREAD selection must be restored");
  assert.ok(chooseSlot.includes("(draft?.target??null)"), "uncommitted target selection must be restored");
  assert.ok(html.includes('slotDrafts.delete(slot.id)'), "completed assignments must clear the temporary draft");
  assert.ok(html.includes("slotDrafts.clear()"), "reset and new turns must clear stale drafts");
  assert.ok(html.includes(".slot.drafted{"), "unfinished slot choices must be visibly distinguished");
  assert.ok(html.includes(".actor-thread.has-draft{"), "pending THREAD choices must be visibly distinguished");
});

test("multiple ally slots can independently target the same enemy unit", () => {
  assert.ok(html.includes('const unitChoice={id:"unit:"+unit.id'), "unit-level target must be available even when enemy intents exist");
  assert.ok(html.includes('return [...intentChoices,unitChoice]'), "unit target and intent clashes must coexist in target selection");
});

test("THREAD drag drop hit-testing searches through layered battlefield elements", () => {
  assert.ok(html.includes('document.elementsFromPoint(e.clientX,e.clientY).map(node=>node.closest?.(".intent-drop")).find(Boolean)'), "drag hover must resolve an intent beneath decorative layers");
  assert.ok(html.includes('document.elementsFromPoint(e.clientX,e.clientY).map(node=>node.closest?.("[data-enemy-slot],[data-enemy-unit]")).find(Boolean)'), "drag release must resolve the actual enemy intent or unit target");
  assert.ok(html.includes('pointerDrag.targetId=target?.dataset.enemySlot??(target?.dataset.enemyUnit?("unit:"+target.dataset.enemyUnit):null)'), "drag must remember the last valid intent while hovering");
  assert.ok(html.includes('drop?.dataset.enemyUnit?("unit:"+drop.dataset.enemyUnit):drag.targetId'), "drag release must use the last valid hovered target if overlays obscure pointerup hit-testing");
});

test("combat commands use a consistent icon language and distinguish focus from COLLISION", () => {
  assert.ok(html.includes("function threadGlyph(t)"), "THREAD icons must be derived consistently from type and affinity");
  assert.ok(html.includes("actor-thread-glyph"), "the compact mobile skill rail must show icons");
  assert.ok(html.includes("slot-index"), "each action slot must have a visible index");
  assert.ok(html.includes('class="target-glyph"'), "target choices must have an icon");
  assert.ok(html.includes('class="focus-mark">FOCUS</em>'), "directly focused enemy units must be marked on the field");
  const style = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  assert.ok(style.includes(".target.focus-target"), "direct focus targets need a distinct visual treatment");
  assert.ok(style.includes(".target.clash-target"), "intent COLLISION targets need a distinct visual treatment");
  assert.ok(style.includes(".actor-thread.has-assignment:after"), "already used THREADs must be visibly marked");
});

test("mobile skill rail keeps icon, name and POWER/BIT summary visible", () => {
  const style = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  assert.ok(style.includes(".actor-thread-glyph{grid-column:1;grid-row:1/3;width:21px;height:21px;font-size:14px}"), "the mobile THREAD icon must stay visible beside its name and stats");
  assert.ok(style.includes(".actor-thread small{grid-column:2;grid-row:2;display:block;font-size:8px"));
  assert.ok(!style.includes(".actor-thread small{display:none;font-size:9px"), "mobile must not hide all skill metadata");
});

test("WebGL context loss restores the original SVG combatants", () => {
  assert.ok(renderer.includes('addEventListener("webglcontextlost"'), "renderer must detect GPU context loss");
  assert.ok(renderer.includes("dispose({restoreSprites:true})"), "context loss must stop rendering and dispose GPU resources");
  assert.ok(renderer.includes('node.classList.remove("has-realtime-model")'), "the original character sprites must become visible again");
  assert.ok(renderer.includes('window.addEventListener("pagehide",()=>dispose()'), "renderer resources must still be released on navigation");
});

test("narrow combat viewports use original 2D character art without WebGL", () => {
  assert.ok(rendererBoot.includes('window.matchMedia?.("(max-width: 900px)")?.matches'));
  assert.ok(rendererBoot.includes("using original 2D character art"));
  assert.ok(rendererBoot.includes('import("./combat-renderer.js")'), "desktop may still use the optional live renderer");
});

test("combat deck includes a concise accessible first-turn guide", () => {
  assert.ok(html.includes('<details class="combat-guide">'), "quick guide must be collapsed by default");
  assert.ok(html.includes("<summary>HOW TO PLAY · QUICK GUIDE</summary>"));
  for (const phrase of [
    "Tap an ally slot, then tap one of its THREADs",
    "Choose a red intent for COLLISION",
    "Every active ally slot needs both a THREAD and a target",
    "The losing side cracks a BIT; ties repeat",
    "Use Undo slot or Reset plan",
    "Touch: use the tap sequence; no dragging is required."
  ]) assert.ok(html.includes(phrase), "quick guide is missing: " + phrase);
  assert.ok(html.includes(".combat-guide summary{min-height:40px"), "mobile guide summary must remain a comfortable touch target");
});


test("combat HUD has strong visual hierarchy, icon-led THREAD cards and tactical button glyphs", () => {
  const style = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  assert.ok(style.includes(".stage-head{\n height:42px"), "battlefield header must read as the primary scene frame");
  assert.ok(style.includes(".actor-thread-glyph{\n grid-column:1;grid-row:1/3"), "THREAD cards must lead with a prominent ability glyph");
  assert.ok(style.includes(".commit-btn:before{content:\"✦\""), "commit action must have a distinct primary-action icon");
  assert.ok(style.includes("#guardBtn:before{content:\"◈\""), "defense controls must use recognizable action glyphs");
  assert.ok(style.includes(".target.focus-target{border-left:3px solid #a8bf91}"), "direct FOCUS targets must remain visually distinct");
  assert.ok(style.includes(".target.clash-target{border-left:3px solid #d27678}"), "COLLISION targets must remain visually distinct");
  assert.ok(style.includes(".actor-row.active{\n border-color:#e6c27d"), "active ally must have a high-contrast focus state");
  assert.ok(style.includes(".commit-btn{\n min-height:48px"), "primary turn action must be prominent and touch-friendly");
});


test("command deck exposes accessible turn readiness and explicit selection states", () => {
  assert.match(html, /id="planProgress" role="progressbar"/);
  assert.match(html, /id="planProgressFill"/);
  assert.match(html, /progress\.setAttribute\("aria-valuenow"/);
  assert.match(html, /data-state=/);
  assert.match(html, /aria-pressed=/);
  assert.match(html, /\.plan-progress\[data-complete="true"\]/);
  assert.ok(html.includes("Touch: use the tap sequence; no dragging is required."));
});


test("mobile combat HUD is a one-screen icon-first game interface", () => {
  const style = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  assert.ok(html.includes('data-tip="'+'), "THREAD controls must carry their inspectable description");
  assert.ok(style.includes(".actor-thread:active:after,.actor-thread:focus-visible:after"), "holding a THREAD must reveal its description");
  assert.ok(style.includes("grid-template-rows:14px 29px 40px"), "each fighter command row must fit into the compact mobile deck");
  assert.ok(style.includes("grid-template-columns:repeat(5,minmax(0,1fr))"), "THREADs must be represented by compact icon controls rather than long text buttons");
  assert.ok(style.includes("overflow:hidden!important"), "the mobile battle must not require vertical page scrolling");
  assert.ok(style.includes(".fighter-art{height:clamp(86px,17vh,138px)"), "the battlefield must retain visible character art on phone screens");
  assert.ok(style.includes(".clash{position:fixed;inset:0;z-index:400"), "COLLISION presentation must occupy the phone screen");
});
