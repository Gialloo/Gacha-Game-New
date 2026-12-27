import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const html = readFileSync(new URL("./combat.html", import.meta.url), "utf8");

test("combat page has one syntactically valid inline module", () => {
  const scripts = [...html.matchAll(/<script type="module">([\\s\\S]*?)<\\/script>/g)];
  assert.equal(scripts.length, 1, "expected exactly one inline module script");
  const path = join(tmpdir(), "packet-collision-inline-check.mjs");
  try {
    writeFileSync(path, scripts[0][1], "utf8");
    const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr || result.stdout || "inline module syntax check failed");
  } finally {
    try { unlinkSync(path); } catch {}
  }
});

test("combat HUD keeps every required interaction hook unique", () => {
  const ids = [...html.matchAll(/\\bid="([^"]+)"/g)].map(match => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual(duplicates, []);
  for (const id of [
    "turnLabel", "phaseTitle", "phaseCount", "phaseHint", "resources",
    "partyRoster", "partyHint", "applyPartyBtn", "dashboard", "skillList",
    "targetList", "selectionHint", "overclockBtn", "guardBtn", "powerGuardBtn",
    "evadeBtn", "counterBtn", "clashCounterBtn", "commitBtn", "undoBtn",
    "resetBtn", "log", "forecastTitle", "forecastDetails", "forecastPower",
    "forecastBits", "forecastTarget", "allyField", "enemyField"
  ]) assert.ok(ids.includes(id), "missing combat HUD hook: " + id);
});
