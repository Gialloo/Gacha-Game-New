export const ENCOUNTER_CATALOG = Object.freeze([
  Object.freeze({ id: "null-signal", title: "NULL SIGNAL", subtitle: "First contact", enemyIds: ["drone"], rewardShards: 160 }),
  Object.freeze({ id: "echoes-in-static", title: "ECHOES IN STATIC", subtitle: "A second signal answers", enemyIds: ["drone", "wisp"], rewardShards: 160 }),
  Object.freeze({ id: "broken-kernel", title: "BROKEN KERNEL", subtitle: "The source of the interference", enemyIds: ["drone", "wisp", "kernel"], rewardShards: 160 })
]);

export function getUnlockedEncounterIds(clearedIds = []) {
  const cleared = new Set(Array.isArray(clearedIds) ? clearedIds : []);
  const unlocked = [];
  for (const encounter of ENCOUNTER_CATALOG) {
    unlocked.push(encounter.id);
    if (!cleared.has(encounter.id)) break;
  }
  return unlocked;
}

export function applyEncounterVictory(save, encounterId) {
  const encounter = ENCOUNTER_CATALOG.find(item => item.id === encounterId);
  if (!encounter) throw new Error("Unknown encounter.");
  const cleared = Array.isArray(save?.campaignClears) ? [...new Set(save.campaignClears)] : [];
  if (cleared.includes(encounterId)) {
    return { state: { ...save, campaignClears: cleared }, firstClear: false, rewardShards: 0 };
  }
  if (!getUnlockedEncounterIds(cleared).includes(encounterId)) {
    throw new Error("This encounter is still locked.");
  }
  return {
    state: {
      ...save,
      gems: Math.max(0, Number(save?.gems) || 0) + encounter.rewardShards,
      campaignClears: [...cleared, encounterId]
    },
    firstClear: true,
    rewardShards: encounter.rewardShards
  };
}
