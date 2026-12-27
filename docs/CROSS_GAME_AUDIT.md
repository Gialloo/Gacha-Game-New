# Cross-game technical audit — Gacha-Game-New

Date: 27 December 2026  
Target baseline: `preview/combat-pages` (isolated combat preview)  
Purpose: reuse proven engineering practices from the owner's other game repositories without importing their game rules, visual identity, lore, assets or progression systems.

## Executive decision

Only two runtime improvements are included in this pass:

1. **Gacha save integrity and recovery** — protect the existing browser save with a verified backup, preserve the current unversioned save format as a supported legacy input, recover from a valid backup, and block writes when existing save copies are unreadable or belong to a newer schema.
2. **Deterministic combat diagnostics** — provide a repeatable report for BIT=1 rates across Corruzione levels and an ordered first-THREAD COLLISION matchup matrix. The report is diagnostic only; it sets no balance targets and does not change combat rules.

A third deliverable records what was reviewed, what is reusable, and what is deliberately excluded. No foreign game code, assets, names, mechanics or visual palettes are copied into this project.

## Repositories reviewed

| Repository | Reference inspected | Reusable engineering evidence |
|---|---|---|
| `Gialloo/ODISPEL` | `claude/v3-prologo`, README, `docs/STILE_VISIVO.md`, `docs/AUDIT_OTTIMIZZAZIONE_0.58.0.md`, save-integrity tests, seeded combat tests, performance and battle stress tools, audio system | Explicit evidence labels; seeded repeatable battles; p50/p95/max frame reporting; save validation and backup recovery; targeted regression tests |
| `Gialloo/BODY-JACKPOT` | `master`, `project.godot`, `body_jackpot/save_store.gd`, `combat_snapshot.gd`, `feedback.gd`, `mobile_ui.gd` | Verified save writes and backup preservation; immutable combat input snapshots and deterministic encounter seed; local-only playtest/performance measurement; mobile safe-area and touch-size helpers |
| `Gialloo/Gacha-Game-studio` | `main`, README, guide, architecture, status, component registry and tests | Separation between games; explicit approval gates; honest IMPLEMENTED/TESTED/VERIFIED/NOT TESTED labels; preview and rollback discipline |
| `Gialloo/body-jackpot-tester` | `main`, README/release instructions | Android APK distribution only; not a combat or architecture source for this browser game |
| `Gialloo/Gacha-Game-New` | `preview/combat-pages`, README, combat engine/catalog, party storage, browser tests and gacha save code | Current project baseline and regression constraints |

Repository access note: the BODY-JACKPOT repository did not expose a root README or searchable code index through the connected GitHub search, so the review used directly retrievable project/configuration and implementation files. This is a targeted technical audit, not a claim that every file in every repository was exhaustively read.

## Adopted: save integrity

### Source pattern
BODY-JACKPOT's `SaveStore` validates the state, writes and reads back a temporary file, preserves a known-good backup, and avoids overwriting a backup when recovering from a damaged primary. ODISPEL adds explicit malformed-state and backup-recovery tests.

### Target weakness
The gacha page previously parsed `astral-atelier-save-v1` inline. If parsing failed, it silently continued with initial state; the next summon could overwrite the existing damaged save. There was no last-known-good backup or future-schema protection.

### Implemented here
- New `gacha-storage.js` isolates load, normalization, recovery and write behavior.
- Existing unversioned saves remain readable.
- New writes carry `schemaVersion: 2` (current implementation).
- The last valid primary is copied to `astral-atelier-save-v1:backup` before replacement.
- A valid backup is used if the primary is corrupt; that backup is not overwritten by the recovery write.
- If both existing copies are unreadable, or the primary belongs to a newer schema, saving and summoning are blocked rather than destroying player data.
- A failed save rolls the pending summon state back in memory; the pull is not presented as successful.
- Tests cover legacy compatibility, recovery, future-version protection, backup preservation and fresh installs.

### Follow-up implementation status — 27 December 2026

- The protected Gacha save is now used by the root Pages entry point as well as the isolated combat preview; the Pages assembly no longer publishes the stale direct-localStorage Gacha page.
- Campaign progression now has a deterministic browser E2E covering the first victory, first-clear reward persistence, and unlock/entry into the second encounter.
- The combat page uses the responsive left-allies / central-lane / right-enemies layout. Automated mobile and desktop geometry checks pass; physical iPhone/Safari QA remains outstanding.
- Current Gacha save writes use schema v2. Legacy saves remain readable, and the protected backup/recovery behavior is covered by automated tests.

## Adopted: repeatable combat diagnostics

### Source pattern
ODISPEL has deterministic seeded combat tests and dedicated AUTO battle stress tools. Its performance report separates warm-up from samples and reports distributions and peaks rather than relying on averages. BODY-JACKPOT builds a single combat snapshot so the arena, tests and balance report use the same resolved inputs.

### Target gap
The current browser combat engine already accepts injected random functions and has broad unit tests, but it has no small, repeatable distribution report for BIT outcomes or first-THREAD matchup tendencies. Automated correctness tests alone cannot show whether a mechanic is producing an unexpectedly skewed distribution.

### Implemented here
- New `tools/combat-benchmark.js` uses deterministic seeds.
- It reports BIT=1 frequency and mean POWER for every normal THREAD at Corruzione 0/25/50/75/100.
- It reports ordered first-normal-THREAD COLLISION outcomes, stalemate rate and mean exchanges for all roster pairings.
- `ATTACK_SAMPLES` and `COLLISION_SAMPLES` can increase the sample count when running the report locally.
- The CI tests check determinism, coverage and bounded outcome rates.

### Interpretation warning
This is a diagnostic harness, not a complete encounter simulator and not a balance certification. It does not model turn orchestration, enemy intent selection, party composition, EGO economy over a full encounter, rewards or player behavior. A suspicious result must lead to a focused test and design review, not an automatic rebalance.

## Adopted: evidence and change discipline

The Game Studio repository's strongest transferable practice is its separation of proposal, implementation, automated test and real-game verification. This audit follows those labels:

- **IMPLEMENTED** means code or documentation exists.
- **TESTED** means an automated test actually ran.
- **DEVICE QA REQUIRED** means browser/device behavior remains unverified.
- **PROPOSAL** means no runtime change has been made.

Changes are isolated in a branch and proposed through a PR. No other game's repository is edited by this audit.

## Explicitly not transferred

- **ODISPEL's modern neon / urban cel-shaded art direction**: incompatible with Astral Atelier's current dark theatrical fantasy presentation.
- **ODISPEL's Timeline, SLANCIO, RITMO, BREAK, reaction minigames or battle engine**: different game grammar and not approved for Packet Collision.
- **ODISPEL's layered soundtrack and voice ticks**: potentially useful presentation research, but audio production and integration are outside this pass.
- **BODY-JACKPOT's creature-building, organ/socket, biological interaction, auto-combat and expedition systems**: unrelated game identity and loop.
- **BODY-JACKPOT's Godot safe-area implementation**: the underlying safe-area principle is useful, but the Godot code is not portable to this browser UI. Real device layout testing remains required.
- **Gacha-Game-studio's content factory, adapters, project manager and journal engine**: development tooling, not runtime game systems. Only its evidence and approval discipline is adopted.
- **Any foreign art, audio, character, story, name, data table or proprietary mechanic**: not copied.

## Existing target gaps — not silently filled

| Area | Current evidence | Decision |
|---|---|---|
| MEMORY and Tremor | README states they are not implemented | Remain explicit gaps. Do not invent their rules or payload interactions in this audit. |
| Full encounter simulation | Unit tests cover many isolated mechanics; the new report covers BIT/first-THREAD distributions only | Further simulation needs a stable encounter runner and approved enemy behavior fixtures. |
| Balance | No validated win-rate or encounter-duration targets in the reviewed baseline | No automatic balance changes. Collect results and define targets before tuning. |
| Mobile visual QA | CSS regression tests exist; physical iPhone Safari behavior is not verified | Device test required; CI is not a substitute. |
| Save synchronization | Browser localStorage is local to one browser/profile | No cloud account or cross-device sync is introduced. |
| Analytics | BODY-JACKPOT has a local-only playtest log | No telemetry or data collection is added to this game in this pass. |

## Validation plan

1. Run `npm test` and JavaScript syntax checks in CI.
2. Run `node tools/combat-benchmark.js` locally and archive the output with the tested commit and sample counts.
3. Manually test a fresh save, an existing legacy save, a corrupt primary with valid backup, and a future-schema save.
4. Test gacha pulls in a real browser, including storage quota/unavailable behavior where practical.
5. Test the landscape combat preview on physical mobile hardware before calling the visual pass complete.

No combat formula, THREAD kit, character, gacha rate, pity threshold, currency rule, party limit or visual style is changed by this audit.
