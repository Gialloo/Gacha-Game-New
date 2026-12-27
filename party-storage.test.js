import test from "node:test";
import assert from "node:assert/strict";
import {
  readGachaSave, getOwnedCharacterIds, sanitizePartyIds,
  readSelectedParty, saveSelectedParty
} from "./party-storage.js";

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    snapshot() { return Object.fromEntries(values); }
  };
}

const catalog = [
  { id: "luna" }, { id: "sol" }, { id: "mira" },
  { id: "orin" }, { id: "vesper" }, { id: "pippin" }
];

test("gacha save reader safely handles valid, malformed and non-object data", () => {
  assert.deepEqual(readGachaSave(memoryStorage({
    save: JSON.stringify({ owned: { luna: 1 } })
  }), "save"), { owned: { luna: 1 } });
  assert.deepEqual(readGachaSave(memoryStorage({ save: "{bad json" }), "save"), {});
  assert.deepEqual(readGachaSave(memoryStorage({ save: "null" }), "save"), {});
  assert.deepEqual(readGachaSave(memoryStorage({ save: "[]" }), "save"), {});
});

test("ownership accepts only positive integer counts for catalog IDs", () => {
  const save = { owned: { luna: 1, sol: 2, mira: 0, orin: -1, vesper: 1.5, unknown: 9 } };
  assert.deepEqual(getOwnedCharacterIds(save, catalog), ["luna", "sol"]);
  assert.deepEqual(getOwnedCharacterIds({ owned: [] }, catalog), []);
  assert.deepEqual(getOwnedCharacterIds({}, catalog), []);
});

test("party sanitizer removes unowned and duplicate IDs and enforces the slot limit", () => {
  assert.deepEqual(
    sanitizePartyIds(["luna", "sol", "luna", "unknown", "mira", "orin"], ["luna", "sol", "mira", "orin"], 3),
    ["luna", "sol", "mira"]
  );
  assert.deepEqual(sanitizePartyIds("luna", ["luna"]), []);
});

test("saved party reload filters invalid IDs and falls back to owned companions", () => {
  const storage = memoryStorage({ party: JSON.stringify(["luna", "unknown", "luna", "mira"]) });
  assert.deepEqual(readSelectedParty(storage, "party", ["luna", "sol", "mira"], 3), ["luna", "mira"]);
  assert.deepEqual(readSelectedParty(memoryStorage({ party: "{broken" }), "party", ["sol", "mira"], 3), ["sol", "mira"]);
  assert.deepEqual(readSelectedParty(memoryStorage({ party: "[]" }), "party", ["sol", "mira"], 3), ["sol", "mira"]);
});

test("party save writes only valid owned IDs and refuses an empty party", () => {
  const storage = memoryStorage({ "astral-atelier-save-v1": JSON.stringify({ gems: 3200, owned: { luna: 1 } }) });
  const before = storage.getItem("astral-atelier-save-v1");
  assert.deepEqual(
    saveSelectedParty(storage, "party", ["luna", "unknown", "luna"], ["luna", "sol"], 3),
    ["luna"]
  );
  assert.deepEqual(JSON.parse(storage.getItem("party")), ["luna"]);
  assert.equal(storage.getItem("astral-atelier-save-v1"), before);
  assert.throws(() => saveSelectedParty(storage, "party", ["unknown"], ["luna"], 3));
});

test("silent party storage write failure preserves the previous party", () => {
  const previous = JSON.stringify(["luna"]);
  const values = new Map([["party", previous]]);
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { if (key !== "party") values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  assert.throws(
    () => saveSelectedParty(storage, "party", ["sol"], ["luna", "sol"], 3),
    /could not be verified/
  );
  assert.equal(storage.getItem("party"), previous);
});

test("party storage exceptions are reported without changing the existing selection", () => {
  const previous = JSON.stringify(["luna"]);
  const values = new Map([["party", previous]]);
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) {
      if (key === "party") throw new Error("quota exceeded");
      values.set(key, String(value));
    }
  };
  assert.throws(
    () => saveSelectedParty(storage, "party", ["sol"], ["luna", "sol"], 3),
    /storage rejected/
  );
  assert.equal(storage.getItem("party"), previous);
});
