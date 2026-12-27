import test from "node:test";
import assert from "node:assert/strict";
import { ENCOUNTER_CATALOG, getUnlockedEncounterIds, applyEncounterVictory } from "./encounter-progression.js";

const save = { gems: 3200, dust: 0, owned: { kip: 1 }, campaignClears: [] };

test("campaign unlocks only the first encounter on a fresh save", () => {
  assert.deepEqual(getUnlockedEncounterIds([]), ["null-signal"]);
});

test("out-of-order or malformed clear records cannot skip campaign gates", () => {
  assert.deepEqual(getUnlockedEncounterIds(["echoes-in-static"]), ["null-signal"]);
  assert.deepEqual(getUnlockedEncounterIds(["broken-kernel"]), ["null-signal"]);
});

test("first clear grants one summon worth of Star Shards and unlocks the next encounter", () => {
  const result = applyEncounterVictory(save, "null-signal");
  assert.equal(result.firstClear, true);
  assert.equal(result.rewardShards, 160);
  assert.equal(result.state.gems, 3360);
  assert.deepEqual(result.state.campaignClears, ["null-signal"]);
  assert.deepEqual(getUnlockedEncounterIds(result.state.campaignClears), ["null-signal", "echoes-in-static"]);
});

test("repeat victories never grant a duplicate first-clear reward", () => {
  const cleared = { ...save, gems: 3360, campaignClears: ["null-signal"] };
  const result = applyEncounterVictory(cleared, "null-signal");
  assert.equal(result.firstClear, false);
  assert.equal(result.rewardShards, 0);
  assert.equal(result.state.gems, 3360);
  assert.deepEqual(result.state.campaignClears, ["null-signal"]);
});

test("later encounters remain locked until the previous encounter is cleared", () => {
  assert.throws(() => applyEncounterVictory(save, "broken-kernel"), /still locked/);
  const first = applyEncounterVictory(save, "null-signal");
  assert.throws(() => applyEncounterVictory(first.state, "broken-kernel"), /still locked/);
  const second = applyEncounterVictory(first.state, "echoes-in-static");
  assert.deepEqual(getUnlockedEncounterIds(second.state.campaignClears), ENCOUNTER_CATALOG.map(item => item.id));
});

test("unknown encounter IDs are rejected without changing the save", () => {
  assert.throws(() => applyEncounterVictory(save, "not-an-encounter"), /Unknown encounter/);
  assert.deepEqual(save, { gems: 3200, dust: 0, owned: { kip: 1 }, campaignClears: [] });
});
