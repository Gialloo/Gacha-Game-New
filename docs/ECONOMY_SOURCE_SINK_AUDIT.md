# Economy Source–Sink Audit

**Scope:** documentation-only audit of the current browser prototype economy on `preview/combat-pages`.
**Evidence reviewed:** `README.md`, `index.html`, `gacha-mechanics.js`, `gacha-storage.js`, `encounter-progression.js`, and the corresponding mechanics/storage tests.
**Status:** factual ledger plus design risks. No economy values are approved or changed by this document.

## Executive finding

The current prototype has one spendable summon currency (displayed as **Star Shards**), one duplicate reward currency (**Stardust**), a free wish, and three one-time campaign rewards.

- Star Shards have clear sources and one sink: summon costs.
- Stardust has a source (duplicate conversion) but no implemented sink or demonstrated use.
- The prototype's starting grant plus all three first-clear rewards fund **23 paid summons**, plus one free wish: 24 total wishes if all first clears are completed and the free wish is used.
- The pity counters advance on every summon call, including the free wish. This is implemented behavior, but the UI does not clearly call out that the free wish advances pity.
- The current system is a prototype loop, not a proven sustainable live-service economy. There is no repeatable shard source after the three first clears in the inspected progression slice, and no meaningful Stardust spend loop.
- The save is browser-local. This is suitable for a no-purchase prototype, not a trusted authority for paid summons, premium currency, ownership, or pity.

**Recommendation:** do not tune rates or add currency layers yet. First decide what Stardust is meant to do, prove the intended free progression cadence, and define the server-authoritative boundary before any real-money economy is considered.

## 1. Current economy ledger

### Star Shards

| Flow | Implemented value | Frequency / condition | Evidence |
|---|---:|---|---|
| Initial grant | 3,200 | New save only | `index.html` initial state |
| Campaign reward | 160 | First victory per encounter; 3 encounters in current slice | `encounter-progression.js` |
| Repeat campaign clear | 0 | Already-cleared encounter | `applyEncounterVictory` |
| Defeat | 0 | Encounter lost | README and campaign E2E contract |
| Single summon | -160 | Each paid summon | `SUMMON_RULES.costPerSummon` |
| Ten summons | -1,600 | Ten paid summons | UI and `SUMMON_RULES.tenSummonCount` |
| Free wish | 0 | Once per save | `freeUsed` flag |

Current campaign first-clear maximum: 3 × 160 = **480 Star Shards**.

Starting grant plus all first clears: 3,200 + 480 = **3,680 Star Shards**.

At 160 per paid summon: 3,680 ÷ 160 = **23 paid summons**, with no remainder. Add the separate one-time free wish for **24 total summons** if the player completes all three first clears and uses the free wish.

This arithmetic describes the current vertical slice only. It is not a forecast of future earnings or a recommendation for commercial generosity.

### Stardust

| Flow | Implemented value | Frequency / condition | Evidence |
|---|---:|---|---|
| Duplicate Legendary | +40 | Duplicate summon | `gacha-mechanics.js` |
| Duplicate Epic | +12 | Duplicate summon | `gacha-mechanics.js` |
| Duplicate Rare | +3 | Duplicate summon | `gacha-mechanics.js` |
| First copy | 0 | Character not previously owned | `summonOne` |
| Spending / exchange | **Not implemented in inspected prototype** | No shop, direct purchase, conversion, or upgrade sink found in the reviewed flow | `index.html`, `gacha-mechanics.js` |

Stardust currently accumulates as a displayed balance. There is no player decision attached to it and therefore no demonstrated long-term utility. Do not assign a value to a future Stardust shop until its purpose, acquisition pace, and repeatability are designed together.

## 2. Summon rules and pity behavior

| Rule | Current implementation |
|---|---|
| Legendary natural chance | 1.2% |
| Epic-or-better cumulative chance | 9.0% |
| Epic natural chance | 7.8% (9.0% minus 1.2%) |
| Rare natural chance | 91.0% |
| Epic guarantee | At least Epic on the 10th consecutive summon without Epic or Legendary |
| Legendary guarantee | Legendary on the 60th summon without a previous Legendary |
| Epic reset | Epic or Legendary resets Epic pity |
| Legendary reset | Legendary resets both counters |
| Pool selection | Uniform random selection within the rolled rarity pool |
| Featured banner | None; one shared pool in this prototype |

Important implementation details:
- Each summon call rolls rarity and then uniformly selects a character from that rarity pool.
- The free wish calls the same `summonOne` function as paid summons. It advances the same pity counters and can produce duplicates/Stardust.
- A natural Epic resets Epic pity but does not reset Legendary pity.
- A Legendary resets both pity counters.
- Ten-summon is ten sequential summon resolutions, so pity can trigger within the batch.
- The guarantee is a hard ceiling in summon count, not a separately priced guarantee item.

### Pity cost illustration (prototype values only)

If the one free wish is used before the first Legendary and it counts as one summon, the worst-case path to the 60th-summon Legendary contains **59 paid summons**:
- 59 × 160 = **9,440 Star Shards** total paid cost for that path.
- Current starting grant plus the three first-clear rewards = 3,680.
- Remaining shard gap after exhausting that prototype supply = **5,760 Star Shards**, equivalent to 36 more paid summons.

This is a deterministic worst-case arithmetic illustration, not an expected-cost estimate. It assumes the free wish is used within the 60-summon sequence and no Legendary occurs earlier.

The 10-summon Epic guarantee does not itself guarantee a Legendary and does not create an additional cost beyond the ordinary per-summon cost.

## 3. Naming and data-model consistency

The visible UI labels the primary balance **Star Shards**, while the persisted state and code property are named `gems`. The UI labels the duplicate balance **Stardust**, while the persisted property is `dust`.

This is not automatically a functional bug: the mapping is consistent in the reviewed code. It is, however, an avoidable semantic mismatch that can cause confusion in future Godot migration, API design, analytics, and documentation.

**Recommendation:** when defining the production data model, use domain-specific identifiers such as `star_shards` and `stardust` (or an equally explicit agreed naming convention). Treat this as a future migration/design decision, not a request to rename prototype fields in place. Preserve compatibility/migration behavior if the prototype save format remains in use.

## 4. Economy risks and unproven assumptions

### E-01 — Stardust has no sink
<badge color="warning">BLOCKER for a meaningful duplicate loop</badge>

Duplicates award currency, but the inspected UI and mechanics expose no way to spend it. A duplicate therefore creates a balance number, not a meaningful choice or progression reward.

Before designing a sink, answer:
- What player problem does Stardust solve?
- Is it primarily collection completion, targeted acquisition, character improvement, or cosmetic expression?
- Does it retain value for both new and long-term players?
- Can the player understand the value of a duplicate at the moment it appears?

Do not introduce a universal duplicate-to-character-power conversion by default; that could turn collection duplicates into a hidden power gate.

### E-02 — No repeatable Star Shard source in the current slice
<badge color="warning">TEST REQUIRED beyond vertical slice</badge>

The three current campaign encounters award one-time first-clear rewards. Replays do not pay again. The README documents no other repeatable Star Shard source in this prototype slice.

This is acceptable for a short proof-of-concept if intentional. It is not evidence of a complete persistent F2P loop. Do not add daily quests, login streaks, stamina, or endless farming as automatic fixes. First define the target play cadence and the repeatable activity the player should want to do.

### E-03 — Pity progress from free wish is not explicit in UI
<badge color="warning">CLARITY GAP</badge>

The free wish uses the same pity state as paid pulls. This is mechanically consistent and may be desirable, but the UI should make the rule explicit so players do not misunderstand whether the free wish counts.

### E-04 — Duplicate value is rarity-based, not character-specific
<badge color="secondary">DESIGN DECISION REQUIRED</badge>

Current duplicate conversion is 40 / 12 / 3 by rarity. No character-specific duplicate milestone or ownership cap is present in the inspected summon mechanic. This is simple and legible, but its long-term value cannot be evaluated without a Stardust sink and duplicate-rate simulations.

### E-05 — Save integrity is not commercial transaction integrity
<badge color="danger">BLOCKER before paid economy</badge>

The current save is stored in browser local storage. The code includes valuable safety behavior (backup recovery, schema migration, write verification, blocked writes for unreadable/future saves), and browser E2E covers several failure cases. Those protections do not make local storage authoritative or tamper-resistant.

Before any real-money purchase, premium currency, paid summon, or valuable account-bound ownership:
- server-authorize balances, transactions, summons, pity, ownership, and duplicate conversion;
- make reward grants and summon spending idempotent and transactionally consistent;
- prevent client-side balance edits, replayed requests, and concurrent double-spend;
- define receipt validation, refunds/chargebacks, audit logs, and recovery policy;
- test mixed concurrent operations, especially campaign reward versus summon.

No paid currency or purchase is implemented or approved by this audit.

### E-06 — Mixed cross-tab transaction race remains unverified
<badge color="warning">TEST REQUIRED</badge>

The current E2E coverage verifies two-tab summon-state preservation, but the README explicitly lists a campaign reward racing a summon as unverified. These operations both mutate the same save balance and ownership/progression state. A successful two-tab summon test does not prove that a reward-plus-summon interleaving is safe.

The existing browser lock is used around the summon flow where supported. The campaign reward path must be tested under the same concurrency model, including browsers without the Web Locks API. Do not treat localStorage events as a transaction lock.

## 5. Required proof before economy tuning

### A. Source/sink and cadence simulation

Use deterministic simulations, not intuition, to measure:
- Star Shards earned by activity and by elapsed play sessions;
- paid-equivalent summon count over the intended early, mid, and long-term windows;
- time to first Epic and first Legendary under natural rates and pity;
- duplicate frequency by rarity and cumulative Stardust balance;
- whether Stardust has a useful spend opportunity at realistic balances;
- whether repeat play remains worthwhile after all first clears are exhausted.

Run multiple seeds and report distributions (median, percentiles, and worst-case), not only one lucky run. Keep free wishes, first-clear rewards, and any future recurring rewards as separate source categories.

### B. Player comprehension test

Ask players to explain:
- what Star Shards buy;
- what Stardust is for;
- whether the free wish advances pity;
- what the Epic and Legendary guarantees mean;
- what happens on a duplicate;
- how many additional wishes they can reasonably expect from the visible current campaign rewards.

If Stardust's purpose cannot be explained because no sink exists, record that as a product-design gap rather than hiding it with tooltip text.

### C. Acceptance gate for a future economy proposal

Do not approve new numerical values until a proposal includes:
1. complete source/sink ledger for every currency;
2. expected and worst-case acquisition cadence;
3. pity and duplicate simulations across representative player cohorts;
4. a clear purpose and spend loop for each currency;
5. repeatable F2P progression after one-time content is exhausted;
6. abuse, concurrency, migration, and recovery threat model;
7. explicit separation of prototype values from proposed production values.

## 6. Recommended next steps

1. **KEEP:** current simple two-currency prototype for testing; do not add more currencies.
2. **IMPROVE:** decide the player-facing purpose of Stardust before inventing its shop or exchange.
3. **TEST REQUIRED:** simulate summon/pity/duplicate outcomes and the post-first-clear resource cadence.
4. **TEST REQUIRED:** add a mixed cross-tab reward-plus-summon reliability case to the proof matrix.
5. **BLOCKER before monetization:** move all valuable economy operations to a server-authoritative transaction model.
6. Only after these proofs, write a separate production economy proposal with explicit options and trade-offs.

## Explicit non-decisions

This audit does **not** approve:
- the 3,200 starting grant, 160 summon cost, 1.2%/7.8% rates, 10/60 pity, 40/12/3 duplicate conversion, or 160 first-clear reward as commercial values;
- any Stardust shop, exchange, upgrade, duplicate awakening, or direct character purchase;
- any daily/weekly reward, login streak, stamina, battle pass, or repeatable farm;
- premium currency, real-money purchase, paid summon, or monetization;
- any change to the prototype save schema or runtime code.

**Bottom line:** the prototype demonstrates a functioning summon-and-collection transaction loop, but not a complete persistent F2P economy. Star Shards currently fund the first slice; Stardust currently records duplicate value without letting the player use it. Prove the intended long-term loop before tuning numbers or adding monetization.
