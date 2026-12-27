import test from "node:test";
import assert from "node:assert/strict";
import { runCombatDiagnostics } from "./tools/combat-benchmark.js";

test("combat diagnostics are deterministic for the same sample counts", () => {
  const options = { attackSamples: 12, collisionSamples: 6 };
  assert.deepEqual(runCombatDiagnostics(options), runCombatDiagnostics(options));
});

test("combat diagnostics cover every normal THREAD at every Corruzione checkpoint", () => {
  const report = runCombatDiagnostics({ attackSamples: 4, collisionSamples: 2, includeMatchups: false });
  assert.equal(report.attackRows.length, 10 * 3 * 5);
  assert.ok(report.attackRows.every(row => row.bitOneRate >= 0 && row.bitOneRate <= 1));
  assert.ok(report.attackRows.every(row => Number.isFinite(row.meanPowerPerUse)));
  assert.equal(report.collisionRows.length, 0);
});

test("collision matchup diagnostics produce bounded outcome rates", () => {
  const report = runCombatDiagnostics({ attackSamples: 1, collisionSamples: 3 });
  assert.equal(report.collisionRows.length, 10 * 10);
  for (const row of report.collisionRows) {
    assert.ok(row.attackerWinRate >= 0 && row.attackerWinRate <= 1);
    assert.ok(row.defenderWinRate >= 0 && row.defenderWinRate <= 1);
    assert.ok(row.stalemateRate >= 0 && row.stalemateRate <= 1);
    assert.ok(row.meanExchanges >= 1);
  }
});
