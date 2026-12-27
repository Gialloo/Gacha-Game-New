export const SUMMON_RULES = Object.freeze({
  costPerSummon: 160,
  tenSummonCount: 10,
  legendaryChance: 0.012,
  epicCumulativeChance: 0.09,
  legendaryPityLimit: 60,
  epicPityLimit: 10,
  duplicateDust: Object.freeze({ Legendary: 40, Epic: 12, Rare: 3 })
});

/**
 * Resolve one summon using an injectable random source.
 * Mutates only the supplied save state and returns the summoned character.
 */
export function summonOne(state, characters, random = Math.random) {
  if (!state || typeof state !== "object" || !state.owned || typeof state.owned !== "object") {
    throw new TypeError("A valid summon save state is required.");
  }
  if (!Array.isArray(characters) || characters.length === 0) {
    throw new TypeError("A non-empty character catalog is required.");
  }
  let rarity;
  const roll = random();
  if (state.legendPity >= SUMMON_RULES.legendaryPityLimit - 1 || roll < SUMMON_RULES.legendaryChance) {
    rarity = "Legendary";
  } else if (state.epicPity >= SUMMON_RULES.epicPityLimit - 1 || roll < SUMMON_RULES.epicCumulativeChance) {
    rarity = "Epic";
  } else {
    rarity = "Rare";
  }
  if (rarity === "Legendary") {
    state.legendPity = 0;
    state.epicPity = 0;
  } else {
    state.legendPity += 1;
    if (rarity === "Epic") state.epicPity = 0;
    else state.epicPity += 1;
  }
  const pool = characters.filter(character => character.rarity === rarity);
  if (!pool.length) throw new Error("The character catalog has no " + rarity + " entries.");
  const index = Math.max(0, Math.min(pool.length - 1, Math.floor(random() * pool.length)));
  const character = pool[index];
  const previous = Number.isSafeInteger(state.owned[character.id]) ? state.owned[character.id] : 0;
  state.owned[character.id] = previous + 1;
  if (previous > 0) state.dust += SUMMON_RULES.duplicateDust[rarity];
  return { ...character, duplicate: previous > 0 };
}
