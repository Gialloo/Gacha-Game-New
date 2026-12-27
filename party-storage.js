export function readGachaSave(storage, key = "astral-atelier-save-v1") {
  try {
    const value = JSON.parse(storage?.getItem(key) ?? "null");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export function getOwnedCharacterIds(save, catalog) {
  const owned = save?.owned;
  if (!owned || typeof owned !== "object" || Array.isArray(owned)) return [];
  return catalog
    .filter(character => Number.isSafeInteger(owned[character.id]) && owned[character.id] > 0)
    .map(character => character.id);
}

export function sanitizePartyIds(ids, ownedIds, limit = 3) {
  if (!Array.isArray(ids) || !Array.isArray(ownedIds)) return [];
  const owned = new Set(ownedIds);
  return [...new Set(ids)]
    .filter(id => typeof id === "string" && owned.has(id))
    .slice(0, Math.max(0, limit));
}

export function readSelectedParty(storage, key, ownedIds, limit = 3) {
  try {
    const saved = JSON.parse(storage?.getItem(key) ?? "null");
    const valid = sanitizePartyIds(saved, ownedIds, limit);
    if (valid.length) return valid;
  } catch {
    // Invalid local party data falls back to the first owned characters.
  }
  return ownedIds.slice(0, limit);
}

export function saveSelectedParty(storage, key, ids, ownedIds, limit = 3) {
  const valid = sanitizePartyIds(ids, ownedIds, limit);
  if (!valid.length) throw new Error("Select at least one owned companion.");
  const serialized = JSON.stringify(valid);
  const previous = storage.getItem(key);
  try {
    storage.setItem(key, serialized);
    if (storage.getItem(key) !== serialized) {
      if (previous === null) {
        try { storage.removeItem?.(key); } catch {}
      } else {
        try { storage.setItem(key, previous); } catch {}
      }
      throw new Error("The party selection could not be verified. Your previous selection was preserved where possible.");
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("could not be verified")) throw error;
    if (previous !== null) {
      try { storage.setItem(key, previous); } catch {}
    }
    throw new Error("Browser storage rejected the party selection. Your previous selection was preserved where possible.");
  }
  return valid;
}
