import test from "node:test";
import assert from "node:assert/strict";
import { CHARACTER_CATALOG, getCharacterDefinition, validateCharacterCatalog } from "./character-catalog.js";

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
