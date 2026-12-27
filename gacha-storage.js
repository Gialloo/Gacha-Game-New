const SCHEMA_VERSION = 2;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeSave(value, catalog, initial) {
  if (!isRecord(value)) return { valid: false, state: { ...initial } };
  const version = Number.isSafeInteger(value.schemaVersion) ? value.schemaVersion : 0;
  if (version > SCHEMA_VERSION) return { valid: false, newer: true, state: { ...initial } };
  const owned = isRecord(value.owned)
    ? Object.fromEntries(catalog
      .filter(character => Number.isSafeInteger(value.owned[character.id]) && value.owned[character.id] > 0)
      .map(character => [character.id, value.owned[character.id]]))
    : {};
  const finiteNonNegative = (candidate, fallback) =>
    Number.isFinite(candidate) ? Math.max(0, candidate) : fallback;
  // Preserve fields owned by newer/adjacent systems while normalizing the
  // fields this version understands. Known fields remain authoritative.
  const knownFields = new Set([
    "schemaVersion", "gems", "dust", "legendPity", "epicPity",
    "owned", "freeUsed", "campaignClears"
  ]);
  const unknownFields = Object.fromEntries(
    Object.entries(value).filter(([field]) => !knownFields.has(field))
  );
  return {
    valid: true,
    state: {
      ...unknownFields,
      gems: finiteNonNegative(value.gems, initial.gems),
      dust: finiteNonNegative(value.dust, initial.dust),
      legendPity: Math.min(59, Math.floor(finiteNonNegative(value.legendPity, 0))),
      epicPity: Math.min(9, Math.floor(finiteNonNegative(value.epicPity, 0))),
      owned,
      freeUsed: value.freeUsed === true,
      campaignClears: Array.isArray(value.campaignClears)
        ? [...new Set(value.campaignClears.filter(id => typeof id === "string" && id.length > 0 && id.length <= 80))].slice(0, 100)
        : []
    }
  };
}

function readCandidate(storage, key, catalog, initial) {
  const raw = storage.getItem(key);
  if (raw === null) return { present: false, raw: null, valid: false };
  try {
    const parsed = JSON.parse(raw);
    return { present: true, raw, ...normalizeSave(parsed, catalog, initial) };
  } catch {
    return { present: true, raw, valid: false, state: { ...initial } };
  }
}

/**
 * Loads the current save or recovers the last known-good backup.
 * Legacy v0 saves (the existing unversioned format) remain supported.
 * If both existing copies are unreadable, writes are blocked to avoid
 * replacing potentially recoverable player data with a fresh save.
 */
export function loadGachaSave(storage, catalog, key, initial) {
  try {
    const primary = readCandidate(storage, key, catalog, initial);
    const backup = readCandidate(storage, `${key}:backup`, catalog, initial);
    if (primary.valid) {
      return { state: primary.state, source: "primary", recovered: false, safeToWrite: true, warning: "" };
    }
    if (primary.newer) {
      return { state: { ...initial }, source: "newer-version", recovered: false, safeToWrite: false,
        warning: "This save was created by a newer game version. Saving is disabled to protect it." };
    }
    if (backup.valid) {
      return { state: backup.state, source: "backup", recovered: true, safeToWrite: true,
        warning: "The main save could not be read. Progress was recovered from the backup." };
    }
    if (primary.present || backup.present) {
      return { state: { ...initial }, source: "unreadable", recovered: false, safeToWrite: false,
        warning: "Save data could not be read. Saving is disabled to protect existing data." };
    }
    return { state: { ...initial }, source: "new", recovered: false, safeToWrite: true, warning: "" };
  } catch {
    return { state: { ...initial }, source: "storage-unavailable", recovered: false, safeToWrite: false,
      warning: "Browser storage is unavailable. Progress cannot be saved safely." };
  }
}

/** Writes a verified save, preserving the previous valid primary as backup. */
export function saveGachaSave(storage, state, catalog, key, safeToWrite = true, initial = {
  gems: 3200, dust: 0, legendPity: 0, epicPity: 0, owned: {}, freeUsed: false
}) {
  if (!safeToWrite) return { ok: false, error: "Saving is disabled to protect existing progress." };
  const normalized = normalizeSave(state, catalog, initial);
  if (!normalized.valid) return { ok: false, error: "The save data failed validation." };
  try {
    const primaryRaw = storage.getItem(key);
    if (primaryRaw !== null) {
      let primaryValid = false;
      try { primaryValid = normalizeSave(JSON.parse(primaryRaw), catalog, initial).valid; } catch {}
      if (primaryValid) storage.setItem(`${key}:backup`, primaryRaw);
    }
    const next = JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...normalized.state });
    storage.setItem(key, next);
    if (storage.getItem(key) !== next) {
      // Best-effort rollback. The backup remains the last known-good copy.
      if (primaryRaw !== null) {
        try { storage.setItem(key, primaryRaw); } catch {}
      }
      return { ok: false, error: "The save could not be verified after writing. Your previous save was preserved where possible." };
    }
    return { ok: true, error: "" };
  } catch {
    return { ok: false, error: "Browser storage rejected the save. Your previous save was preserved." };
  }
}
