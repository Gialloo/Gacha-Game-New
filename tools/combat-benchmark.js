import { makeRandom, resolveOneSidedAttack, resolveCollision, createUnitState } from "../combat-engine.js";
import { CHARACTER_CATALOG } from "../character-catalog.js";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CORRUZIONE_LEVELS = [0, 25, 50, 75, 100];
const seedFor = (text, sample) => {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash ^ Math.imul(sample + 1, 0x9e3779b1)) >>> 0;
};

export function runCombatDiagnostics({ attackSamples = 1000, collisionSamples = 200, includeMatchups = true } = {}) {
  const attackRows = [];
  for (const character of CHARACTER_CATALOG) {
    for (const thread of character.threads.filter(item => !item.ego)) {
      for (const corruzione of CORRUZIONE_LEVELS) {
        let bitCount = 0, bitOnes = 0, totalPower = 0;
        for (let sample = 0; sample < attackSamples; sample++) {
          const unit = createUnitState({ ...character, corruzione });
          const result = resolveOneSidedAttack(unit, thread, makeRandom(seedFor(`${character.id}/${thread.id}/${corruzione}`, sample)));
          bitCount += result.hitCount;
          bitOnes += result.hits.filter(hit => hit.result === 1).length;
          totalPower += result.totalPower;
        }
        attackRows.push({
          character: character.id, thread: thread.id, corruzione,
          bitOneRate: bitCount ? bitOnes / bitCount : 0,
          meanPowerPerUse: totalPower / attackSamples
        });
      }
    }
  }

  const collisionRows = [];
  if (includeMatchups) {
    const normalThreads = CHARACTER_CATALOG.map(character => ({
      character,
      thread: character.threads.find(item => !item.ego)
    }));
    for (const attacker of normalThreads) {
      for (const defender of normalThreads) {
        let attackerWins = 0, defenderWins = 0, stalemates = 0, exchanges = 0;
        for (let sample = 0; sample < collisionSamples; sample++) {
          const result = resolveCollision({
            attacker: createUnitState({ ...attacker.character, corruzione: 50 }),
            defender: createUnitState({ ...defender.character, corruzione: 50 }),
            attackerThread: attacker.thread,
            defenderThread: defender.thread,
            random: makeRandom(seedFor(`${attacker.character.id}> ${defender.character.id}`, sample))
          });
          if (result.winner === "ATTACKER") attackerWins++;
          else if (result.winner === "DEFENDER") defenderWins++;
          if (result.stalemate) stalemates++;
          exchanges += result.exchanges.length;
        }
        collisionRows.push({
          attacker: attacker.character.id, defender: defender.character.id,
          attackerWinRate: attackerWins / collisionSamples,
          defenderWinRate: defenderWins / collisionSamples,
          stalemateRate: stalemates / collisionSamples,
          meanExchanges: exchanges / collisionSamples
        });
      }
    }
  }
  return { attackSamples, collisionSamples: includeMatchups ? collisionSamples : 0, attackRows, collisionRows };
}

function printReport(report) {
  console.log("PACKET COLLISION DIAGNOSTICS — report only; no balance thresholds are assumed.");
  console.log(`Attack samples per THREAD/corruzione: ${report.attackSamples}`);
  console.log("character,thread,corruzione,BIT1_rate,mean_POWER");
  for (const row of report.attackRows) {
    console.log([row.character,row.thread,row.corruzione,row.bitOneRate.toFixed(4),row.meanPowerPerUse.toFixed(3)].join(","));
  }
  if (report.collisionRows.length) {
    console.log(`\nCOLLISION samples per ordered matchup: ${report.collisionSamples}`);
    console.log("attacker,defender,attacker_win,defender_win,stalemate,mean_exchanges");
    for (const row of report.collisionRows) {
      console.log([row.attacker,row.defender,row.attackerWinRate.toFixed(4),row.defenderWinRate.toFixed(4),row.stalemateRate.toFixed(4),row.meanExchanges.toFixed(3)].join(","));
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const attackSamples = Math.max(1, Number(process.env.ATTACK_SAMPLES) || 1000);
  const collisionSamples = Math.max(1, Number(process.env.COLLISION_SAMPLES) || 200);
  printReport(runCombatDiagnostics({ attackSamples, collisionSamples }));
}
