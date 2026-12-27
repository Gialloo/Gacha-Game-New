import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHARACTER_CATALOG, getCharacterDefinition, validateCharacterCatalog } from "./character-catalog.js";
import { createUnitState, resolveOneSidedAttack, normalizeThread, useEgo, rollEgoCorrosion, resolveGuard, resolveEvade, resolveCollision, calculateLevelPower } from "./combat-engine.js";

test("the playable catalog covers all ten existing summon IDs", () => {
  assert.deepEqual(CHARACTER_CATALOG.map(c => c.id), [
    "luna","sol","mira","orin","vesper","pippin","fern","kip","bloom","nix"
  ]);
});

test("every character has three normal THREADs and one complete EGO", () => {
  assert.deepEqual(validateCharacterCatalog(), []);
  for (const character of CHARACTER_CATALOG) {
    assert.equal(character.threads.filter(t => !t.ego).length, 3, character.id);
    const [ego] = character.threads.filter(t => t.ego);
    assert.ok(ego.cost && Object.keys(ego.cost).length, character.id);
    assert.ok(ego.corruzioneCost > 0, character.id);
    assert.ok(ego.corrosionThread?.bits?.length, character.id);
  }
});

test("all ten characters instantiate in the combat engine and resolve every THREAD", () => {
  for (const [index, definition] of CHARACTER_CATALOG.entries()) {
    const unit = createUnitState({ ...definition, deploymentOrder:index });
    assert.equal(unit.id, definition.id);
    assert.equal(unit.threads.length, 4);
    for (const thread of unit.threads) {
      const result = resolveOneSidedAttack(unit, thread, () => 0);
      assert.equal(result.hitCount, thread.bits.length, definition.id + "/" + thread.id);
      assert.ok(result.hits.every(hit => Number.isFinite(hit.finalPower)), definition.id + "/" + thread.id);
    }
  }
});


test("each EGO has a payable cost and a valid Corrosion variant", () => {
  for (const character of CHARACTER_CATALOG) {
    const unit = createUnitState({ ...character });
    const ego = character.threads.find(t => t.ego);
    const pool = { ...ego.cost };
    assert.doesNotThrow(() => useEgo(unit, pool, ego), character.id);
    assert.ok(Object.values(pool).every(value => value === 0), character.id);
    assert.equal(unit.corruzione, Math.min(100, character.corruzione + ego.corruzioneCost));
    const normalized = normalizeThread(ego.corrosionThread);
    assert.equal(normalized.bits.length, ego.bits.length, character.id);
    assert.equal(rollEgoCorrosion({ corruzione: 100 }, ego, () => 0).corroded, true, character.id);
  }
});

test("specialist roles use combat mechanics already supported by the engine", () => {
  const pippin = getCharacterDefinition("pippin");
  const nix = getCharacterDefinition("nix");
  const kip = getCharacterDefinition("kip");
  assert.equal(pippin.threads[0].defense, "GUARD");
  assert.equal(nix.threads[1].defense, "EVADE");
  assert.equal(kip.threads[2].bits[0].excision, true);
  assert.ok(getCharacterDefinition("orin").threads[0].offenseLevel > 0);
});


test("Pippin Guard and Nix Evade THREADs resolve through existing defense rules", () => {
  const pippin = createUnitState({ ...getCharacterDefinition("pippin") });
  const guard = resolveGuard(pippin, pippin.threads[0], () => 0);
  assert.equal(guard.type, "GUARD");
  assert.ok(guard.shieldGained > 0);

  const nix = createUnitState({ ...getCharacterDefinition("nix") });
  const evade = resolveEvade(nix, nix.threads[1], 5, () => 0);
  assert.equal(evade.type, "EVADE");
  assert.equal(evade.success, true);
});

test("Kip Excision BIT can remove an opposing Unbreakable BIT", () => {
  const kip = createUnitState({ ...getCharacterDefinition("kip") });
  const target = createUnitState({
    id: "test-target", name: "TEST TARGET", hp: 100, offense: 1, defense: 1, corruzione: 50,
    threads: [{ id: "unbreakable", name: "Unbreakable", basePower: 1, bits: [{ coinPower: 1, unbreakable: true }] }]
  });
  const result = resolveCollision({
    attacker: kip, defender: target, attackerThread: kip.threads[2],
    defenderThread: target.threads[0], random: () => 0
  });
  assert.equal(result.winner, "ATTACKER");
  assert.equal(result.exchanges[0].cracked.type, "EXCISED");
  assert.equal(result.exchanges[0].defenderBitsRemaining, 0);
});

test("Orin's tempo THREAD contributes its declared offense-level advantage", () => {
  const orin = createUnitState({ ...getCharacterDefinition("orin") });
  const target = createUnitState({ id: "target", hp: 100, offense: 10, defense: 10 });
  assert.ok(calculateLevelPower(orin, target, orin.threads[0]) > calculateLevelPower(orin, target, orin.threads[1]));
});

test("all character and THREAD identifiers are unique", () => {
  const threadIds = CHARACTER_CATALOG.flatMap(c => c.threads.map(t => t.id));
  assert.equal(new Set(threadIds).size, threadIds.length);
  assert.equal(new Set(CHARACTER_CATALOG.map(c => c.id)).size, CHARACTER_CATALOG.length);
});

test("catalog lookup is stable and safely handles unknown IDs", () => {
  assert.equal(getCharacterDefinition("luna").name, "Luna");
  assert.equal(getCharacterDefinition("not-a-character"), null);
});

test("catalog validation rejects duplicate IDs and unsupported status payloads", () => {
  const bad = [
    { ...CHARACTER_CATALOG[0], threads: CHARACTER_CATALOG[0].threads.map((t, i) =>
      i === 0 ? { ...t, bits: [{ coinPower: 1, onHit: { status: "UNIMPLEMENTED" } }] } : t
    ) },
    { ...CHARACTER_CATALOG[0] }
  ];
  const errors = validateCharacterCatalog(bad);
  assert.ok(errors.some(message => message.includes("duplicate character id")));
  assert.ok(errors.some(message => message.includes("unsupported status")));
});

test("combat page reads owned IDs and the separate selected-party key", () => {
  const html = readFileSync(new URL("./combat.html", import.meta.url), "utf8");
  assert.match(html, /from "\.\/character-catalog\.js"/);
  assert.match(html, /astral-atelier-save-v1/);
  assert.match(html, /astral-atelier-party-v1/);
  assert.match(html, /data-party-id/);
  assert.match(html, /getCharacterDefinition\(id\)/);
});
