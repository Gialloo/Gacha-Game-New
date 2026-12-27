import test from "node:test";
import assert from "node:assert/strict";
import { loadGachaSave, saveGachaSave } from "./gacha-storage.js";

const KEY = "astral-atelier-save-v1";
const INITIAL = { gems: 3200, dust: 0, legendPity: 0, epicPity: 0, owned: {}, freeUsed: false, campaignClears: [] };
const CATALOG = [{ id: "luna" }, { id: "sol" }, { id: "mira" }];

function memoryStorage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    snapshot() { return Object.fromEntries(values); }
  };
}

test("existing unversioned gacha saves load without losing valid progress", () => {
  const old = { gems: 480, dust: 12, legendPity: 23, epicPity: 4, owned: { luna: 2, unknown: 9 }, freeUsed: true };
  const loaded = loadGachaSave(memoryStorage({ [KEY]: JSON.stringify(old) }), CATALOG, KEY, INITIAL);
  assert.equal(loaded.source, "primary");
  assert.equal(loaded.safeToWrite, true);
  assert.deepEqual(loaded.state, { ...old, owned: { luna: 2 }, campaignClears: [] });
});

test("corrupt primary recovers the valid backup and preserves it on next write", () => {
  const backup = JSON.stringify({ gems: 640, dust: 8, legendPity: 12, epicPity: 3, owned: { sol: 1 }, freeUsed: false });
  const storage = memoryStorage({ [KEY]: "{broken", [KEY + ":backup"]: backup });
  const loaded = loadGachaSave(storage, CATALOG, KEY, INITIAL);
  assert.equal(loaded.source, "backup");
  assert.equal(loaded.recovered, true);
  assert.equal(loaded.state.gems, 640);
  const result = saveGachaSave(storage, { ...loaded.state, gems: 480 }, CATALOG, KEY, loaded.safeToWrite, INITIAL);
  assert.equal(result.ok, true);
  assert.equal(storage.getItem(KEY + ":backup"), backup);
  assert.equal(JSON.parse(storage.getItem(KEY)).gems, 480);
});

test("two unreadable save copies block writes instead of overwriting recoverable data", () => {
  const storage = memoryStorage({ [KEY]: "{broken", [KEY + ":backup"]: "not-json" });
  const before = storage.snapshot();
  const loaded = loadGachaSave(storage, CATALOG, KEY, INITIAL);
  assert.equal(loaded.safeToWrite, false);
  assert.equal(loaded.source, "unreadable");
  assert.equal(saveGachaSave(storage, INITIAL, CATALOG, KEY, loaded.safeToWrite, INITIAL).ok, false);
  assert.deepEqual(storage.snapshot(), before);
});

test("a future save schema is never overwritten by an older client", () => {
  const storage = memoryStorage({ [KEY]: JSON.stringify({ schemaVersion: 99, gems: 1 }) });
  const loaded = loadGachaSave(storage, CATALOG, KEY, INITIAL);
  assert.equal(loaded.safeToWrite, false);
  assert.equal(loaded.source, "newer-version");
  assert.equal(saveGachaSave(storage, INITIAL, CATALOG, KEY, loaded.safeToWrite, INITIAL).ok, false);
});

test("valid save writes the old primary to backup before replacing it", () => {
  const old = JSON.stringify({ gems: 1000, owned: { luna: 1 } });
  const storage = memoryStorage({ [KEY]: old });
  const loaded = loadGachaSave(storage, CATALOG, KEY, INITIAL);
  const result = saveGachaSave(storage, { ...loaded.state, gems: 840 }, CATALOG, KEY, true, INITIAL);
  assert.equal(result.ok, true);
  assert.equal(storage.getItem(KEY + ":backup"), old);
  assert.equal(JSON.parse(storage.getItem(KEY)).schemaVersion, 2);
  assert.equal(JSON.parse(storage.getItem(KEY)).gems, 840);
});

test("version 1 saves migrate campaign progress safely into schema 2", () => {
  const legacy = { schemaVersion: 1, gems: 800, dust: 5, legendPity: 7, epicPity: 2, owned: { luna: 1 }, freeUsed: true };
  const storage = memoryStorage({ [KEY]: JSON.stringify(legacy) });
  const loaded = loadGachaSave(storage, CATALOG, KEY, INITIAL);
  assert.equal(loaded.safeToWrite, true);
  assert.deepEqual(loaded.state.campaignClears, []);
  const result = saveGachaSave(storage, { ...loaded.state, campaignClears: ["null-signal"] }, CATALOG, KEY, loaded.safeToWrite, INITIAL);
  assert.equal(result.ok, true);
  const saved = JSON.parse(storage.getItem(KEY));
  assert.equal(saved.schemaVersion, 2);
  assert.deepEqual(saved.campaignClears, ["null-signal"]);
  assert.equal(saved.gems, 800);
  assert.deepEqual(JSON.parse(storage.getItem(KEY + ":backup")), legacy);
});

test("campaign clear IDs are normalized, unique, bounded strings", () => {
  const loaded = loadGachaSave(memoryStorage({ [KEY]: JSON.stringify({
    schemaVersion: 2, gems: 100, campaignClears: ["null-signal", "null-signal", "", 4, "x".repeat(81), "echoes-in-static"]
  }) }), CATALOG, KEY, INITIAL);
  assert.deepEqual(loaded.state.campaignClears, ["null-signal", "echoes-in-static"]);
});

test("missing saves create a fresh writable state", () => {
  const loaded = loadGachaSave(memoryStorage(), CATALOG, KEY, INITIAL);
  assert.equal(loaded.source, "new");
  assert.equal(loaded.safeToWrite, true);
  assert.deepEqual(loaded.state, INITIAL);
});

test("unknown top-level save fields survive normalization and the next write", () => {
  const storage = memoryStorage({ [KEY]: JSON.stringify({
    schemaVersion: 2, gems: 700, dust: 4, legendPity: 3, epicPity: 2,
    owned: { luna: 1 }, freeUsed: false, campaignClears: [],
    partyPreset: ["luna", "mira"], accessibility: { reducedMotion: true }
  }) });
  const loaded = loadGachaSave(storage, CATALOG, KEY, INITIAL);
  assert.deepEqual(loaded.state.partyPreset, ["luna", "mira"]);
  assert.deepEqual(loaded.state.accessibility, { reducedMotion: true });
  const saved = saveGachaSave(storage, { ...loaded.state, gems: 540 }, CATALOG, KEY, true, INITIAL);
  assert.equal(saved.ok, true);
  const persisted = JSON.parse(storage.getItem(KEY));
  assert.deepEqual(persisted.partyPreset, ["luna", "mira"]);
  assert.deepEqual(persisted.accessibility, { reducedMotion: true });
  assert.equal(persisted.gems, 540);
});

test("a silent storage write failure is detected and the old primary is retained", () => {
  const original = JSON.stringify({ gems: 1000, owned: { luna: 1 } });
  const values = new Map([[KEY, original]]);
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { if (key !== KEY) values.set(key, String(value)); }
  };
  const result = saveGachaSave(storage, { ...INITIAL, gems: 800 }, CATALOG, KEY, true, INITIAL);
  assert.equal(result.ok, false);
  assert.equal(storage.getItem(KEY), original);
});
