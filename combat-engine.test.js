import test from "node:test";
import assert from "node:assert/strict";
import { bitOneChance, resolveCollision, rollTurnSpeeds, createUnitState, canPayEgoCost, payEgoCost } from "./combat-engine.js";

test("CORRUZIONE maps inversely to BIT=1 probability", () => {
  assert.equal(bitOneChance(0), 95);
  assert.equal(bitOneChance(50), 50);
  assert.equal(bitOneChance(100), 5);
});

test("speed rolls are inclusive and ordered fastest first", () => {
  const units = [
    createUnitState({ id: "a", speedRange: [1, 3], deploymentOrder: 0 }),
    createUnitState({ id: "b", speedRange: [5, 5], deploymentOrder: 1 })
  ];
  const order = rollTurnSpeeds(units, () => 0);
  assert.deepEqual(order.map(x => x.unitId), ["b", "a"]);
  assert.deepEqual(order.map(x => x.speed), [5, 1]);
});

test("higher COLLISION power cracks one opposing BIT then wins", () => {
  const result = resolveCollision({
    attacker: { id: "a", corruzione: 0 },
    defender: { id: "d", corruzione: 0 },
    attackerThread: { basePower: 5, bits: [{ coinPower: 0 }] },
    defenderThread: { basePower: 1, bits: [{ coinPower: 0 }] },
    random: () => 0
  });
  assert.equal(result.winner, "ATTACKER");
  assert.equal(result.exchanges.length, 1);
  assert.equal(result.exchanges[0].cracked, "DEFENDER");
  assert.equal(result.survivingAttack.hitCount, 1);
});

test("ties do not crack either side", () => {
  const result = resolveCollision({
    attacker: { id: "a", corruzione: 0 },
    defender: { id: "d", corruzione: 0 },
    attackerThread: { basePower: 3, bits: [{ coinPower: 0 }] },
    defenderThread: { basePower: 3, bits: [{ coinPower: 0 }] },
    random: () => 0,
    maxExchanges: 3
  });
  assert.equal(result.winner, null);
  assert.equal(result.stalemate, true);
  assert.ok(result.exchanges.every(x => x.cracked === null));
});

test("EGO resource payment validates and consumes exact costs", () => {
  const pool = { LUMEN: 2, PRISM: 1 };
  const cost = { LUMEN: 2, PRISM: 1 };
  assert.equal(canPayEgoCost(pool, cost), true);
  payEgoCost(pool, cost);
  assert.deepEqual(pool, { LUMEN: 0, PRISM: 0 });
  assert.equal(canPayEgoCost(pool, cost), false);
});
