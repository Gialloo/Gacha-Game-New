import test from "node:test";
import assert from "node:assert/strict";
import { summonOne, SUMMON_RULES } from "./gacha-mechanics.js";

const catalog = [
  { id: "legendary-a", rarity: "Legendary" },
  { id: "epic-a", rarity: "Epic" },
  { id: "rare-a", rarity: "Rare" }
];
const state = (overrides = {}) => ({
  gems: 3200, dust: 0, legendPity: 0, epicPity: 0,
  owned: {}, freeUsed: false, ...overrides
});
const sequence = (...values) => {
  let index = 0;
  return () => values[index++] ?? 0;
};

test("published summon thresholds preserve the 1.2% / 7.8% / 91% distribution", () => {
  assert.equal(SUMMON_RULES.costPerSummon, 160);
  assert.equal(SUMMON_RULES.tenSummonCount, 10);
  assert.equal(SUMMON_RULES.legendaryChance, 0.012);
  assert.equal(SUMMON_RULES.epicCumulativeChance - SUMMON_RULES.legendaryChance, 0.078);
  assert.equal(1 - SUMMON_RULES.epicCumulativeChance, 0.91);
  assert.equal(summonOne(state(), catalog, sequence(0.011999, 0)).rarity, "Legendary");
  assert.equal(summonOne(state(), catalog, sequence(0.012, 0)).rarity, "Epic");
  assert.equal(summonOne(state(), catalog, sequence(0.09, 0)).rarity, "Rare");
});

test("the tenth non-Legendary pull guarantees Epic or better", () => {
  const save = state({ epicPity: 9, legendPity: 9 });
  const result = summonOne(save, catalog, sequence(0.5, 0));
  assert.equal(result.rarity, "Epic");
  assert.equal(save.epicPity, 0);
  assert.equal(save.legendPity, 10);
});

test("the sixtieth pull guarantees Legendary and resets both pity counters", () => {
  const save = state({ epicPity: 9, legendPity: 59 });
  const result = summonOne(save, catalog, sequence(0.5, 0));
  assert.equal(result.rarity, "Legendary");
  assert.equal(save.epicPity, 0);
  assert.equal(save.legendPity, 0);
});

test("natural Epic resets only Epic pity while Legendary pity continues", () => {
  const save = state({ epicPity: 4, legendPity: 12 });
  summonOne(save, catalog, sequence(0.05, 0));
  assert.equal(save.epicPity, 0);
  assert.equal(save.legendPity, 13);
});

test("duplicate conversion uses the existing rarity-specific Stardust values", () => {
  for (const [rarity, id, expectedDust, roll] of [
    ["Legendary", "legendary-a", 40, 0],
    ["Epic", "epic-a", 12, 0.02],
    ["Rare", "rare-a", 3, 0.5]
  ]) {
    const save = state({ owned: { [id]: 1 } });
    const result = summonOne(save, catalog, sequence(roll, 0));
    assert.equal(result.rarity, rarity);
    assert.equal(result.duplicate, true);
    assert.equal(save.owned[id], 2);
    assert.equal(save.dust, expectedDust);
  }
});

test("summon resolution fails clearly without partially mutating pity when a rarity pool is missing", () => {
  assert.throws(() => summonOne(state(), [], sequence(0, 0)), /non-empty character catalog/);
  const save = state({ legendPity: 17, epicPity: 4 });
  assert.throws(() => summonOne(save, [{ id: "only-rare", rarity: "Rare" }], sequence(0, 0)), /no Legendary entries/);
  assert.equal(save.legendPity, 17);
  assert.equal(save.epicPity, 4);
  assert.deepEqual(save.owned, {});
});
