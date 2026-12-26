/**
 * PACKET COLLISION — deterministic combat kernel
 * Original implementation; rules model Limbus Company's public combat structure.
 * All randomness is injectable so every result can be reproduced in tests.
 */
export const LIMITS = Object.freeze({ CORRUZIONE_MIN: 0, CORRUZIONE_MAX: 100, COLLISION_EXCHANGES: 99 });

export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function bitOneChance(corruzione = 50) {
  // Limbus SP: 50 + SP. PACKET CORRUZIONE is the inverse scale.
  return clamp(95 - clamp(corruzione, 0, 100) * 0.9, 5, 95);
}

export function makeRandom(seed = Date.now()) {
  // Mulberry32: deterministic PRNG, not a security primitive.
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollInclusive([min, max], random = Math.random) {
  return min + Math.floor(random() * (max - min + 1));
}

export function rollBit(unit, bit, random = Math.random) {
  const heads = random() * 100 < bitOneChance(unit.corruzione ?? 50);
  return {
    result: heads ? 1 : 0,
    power: heads ? (bit.coinPower ?? 0) : 0,
    unbreakable: Boolean(bit.unbreakable),
    payload: heads ? bit.onHead ?? null : bit.onTail ?? null
  };
}

export function normalizeThread(thread) {
  if (!thread || !Array.isArray(thread.bits) || thread.bits.length === 0) {
    throw new Error("A THREAD must contain at least one BIT.");
  }
  return {
    ...thread,
    basePower: Number(thread.basePower ?? 0),
    bits: thread.bits.map((bit, index) => ({
      id: bit.id ?? `bit-${index + 1}`,
      coinPower: Number(bit.coinPower ?? 0),
      unbreakable: Boolean(bit.unbreakable),
      cracked: Boolean(bit.cracked),
      onHead: bit.onHead ?? null,
      onTail: bit.onTail ?? null
    }))
  };
}

function remainingBits(thread) {
  return thread.bits.filter(bit => !bit.cracked);
}

function rollClashSide(unit, thread, random) {
  const bits = remainingBits(thread);
  const rolls = bits.map(bit => rollBit(unit, bit, random));
  const power = thread.basePower + rolls.reduce((sum, roll) => sum + roll.power, 0);
  return { power, rolls, remaining: bits.length };
}

function crackNextBit(thread) {
  const bit = thread.bits.find(candidate => !candidate.cracked && !candidate.unbreakable);
  if (!bit) return false;
  bit.cracked = true;
  return true;
}

/**
 * COLLISION:
 * - Each exchange rolls every currently uncracked BIT on both THREADs.
 * - Higher total POWER wins the exchange.
 * - The losing THREAD cracks its first available ordinary BIT.
 * - Ties crack neither side.
 * - Once one side has no ordinary BITs left, the survivor attacks with
 *   surviving BITs, rolled anew (the clash results are not reused as damage rolls).
 */
export function resolveCollision({
  attacker, defender, attackerThread, defenderThread,
  random = Math.random, maxExchanges = LIMITS.COLLISION_EXCHANGES
}) {
  const aThread = normalizeThread(attackerThread);
  const dThread = normalizeThread(defenderThread);
  const exchanges = [];
  let winner = null;
  let stalemate = false;

  for (let index = 0; index < maxExchanges; index++) {
    const a = rollClashSide(attacker, aThread, random);
    const d = rollClashSide(defender, dThread, random);
    const outcome = a.power === d.power ? "TIE" : a.power > d.power ? "ATTACKER" : "DEFENDER";

    let cracked = null;
    if (outcome === "ATTACKER") {
      cracked = crackNextBit(dThread) ? "DEFENDER" : null;
      if (!remainingBits(dThread).length) winner = "ATTACKER";
    } else if (outcome === "DEFENDER") {
      cracked = crackNextBit(aThread) ? "ATTACKER" : null;
      if (!remainingBits(aThread).length) winner = "DEFENDER";
    }

    exchanges.push({
      index: index + 1,
      attackerPower: a.power,
      defenderPower: d.power,
      attackerRolls: a.rolls,
      defenderRolls: d.rolls,
      outcome,
      cracked,
      attackerBitsRemaining: remainingBits(aThread).length,
      defenderBitsRemaining: remainingBits(dThread).length
    });

    if (winner) break;
    if (!remainingBits(aThread).some(bit => !bit.unbreakable) &&
        !remainingBits(dThread).some(bit => !bit.unbreakable) &&
        a.power === d.power) {
      // Only a safety stop for a configuration where neither side can lose a BIT.
      stalemate = true;
      break;
    }
  }

  if (!winner && !stalemate && exchanges.length >= maxExchanges) stalemate = true;
  const winnerUnit = winner === "ATTACKER" ? attacker : winner === "DEFENDER" ? defender : null;
  const winnerThread = winner === "ATTACKER" ? aThread : winner === "DEFENDER" ? dThread : null;
  const loserThread = winner === "ATTACKER" ? dThread : winner === "DEFENDER" ? aThread : null;

  return {
    winner,
    stalemate,
    exchanges,
    attackerThread: aThread,
    defenderThread: dThread,
    survivingAttack: winnerUnit && winnerThread
      ? resolveOneSidedAttack(winnerUnit, winnerThread, random)
      : null,
    cancelledThread: winner && loserThread ? loserThread : null
  };
}

export function resolveOneSidedAttack(unit, threadInput, random = Math.random) {
  const thread = normalizeThread(threadInput);
  const hits = [];
  let totalPower = 0;
  for (const bit of remainingBits(thread)) {
    const roll = rollBit(unit, bit, random);
    const power = Math.max(1, thread.basePower + roll.power);
    totalPower += power;
    hits.push({ bitId: bit.id, ...roll, power });
  }
  return { hits, totalPower, hitCount: hits.length };
}

export function createUnitState(definition) {
  return {
    ...definition,
    hp: definition.hp ?? definition.maxHp ?? 100,
    maxHp: definition.maxHp ?? definition.hp ?? 100,
    corruzione: clamp(definition.corruzione ?? 50, 0, 100),
    staggerThreshold: definition.staggerThreshold ?? Math.ceil((definition.maxHp ?? definition.hp ?? 100) * 0.5),
    staggered: false,
    speed: null,
    slots: [],
    statuses: { ...(definition.statuses ?? {}) }
  };
}

export function rollTurnSpeeds(units, random = Math.random) {
  return units.filter(unit => unit.hp > 0).map(unit => ({
    unitId: unit.id,
    speed: rollInclusive(unit.speedRange ?? [1, 1], random),
    deploymentOrder: unit.deploymentOrder ?? 0
  })).sort((a, b) => b.speed - a.speed || a.deploymentOrder - b.deploymentOrder);
}

export function applyDamage(target, amount, damageType = "BLUNT") {
  const resistance = target.resistances?.[damageType] ?? 1;
  const damage = Math.max(1, Math.floor(amount * resistance));
  const before = target.hp;
  target.hp = Math.max(0, target.hp - damage);
  const staggeredNow = !target.staggered &&
    before > target.staggerThreshold && target.hp <= target.staggerThreshold;
  if (staggeredNow) target.staggered = true;
  return { damage, hpBefore: before, hpAfter: target.hp, staggeredNow, defeated: target.hp === 0 };
}

export function generateAffinityResource(pool, affinity, amount = 1) {
  if (!affinity) return pool;
  pool[affinity] = (pool[affinity] ?? 0) + amount;
  return pool;
}

export function canPayEgoCost(pool, cost = {}) {
  return Object.entries(cost).every(([affinity, amount]) => (pool[affinity] ?? 0) >= amount);
}

export function payEgoCost(pool, cost = {}) {
  if (!canPayEgoCost(pool, cost)) throw new Error("Insufficient PACKET affinity resources.");
  for (const [affinity, amount] of Object.entries(cost)) pool[affinity] -= amount;
  return pool;
}
