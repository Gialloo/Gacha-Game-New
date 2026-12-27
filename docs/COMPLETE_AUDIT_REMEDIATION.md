# Complete Audit Remediation — Astral Atelier / Packet Collision

Date: 2026-12-27
Working branch: `fix/audit-critical-integrity-v3`

## Scope and release safety

This remediation starts from the current integrated `preview/combat-pages` head. Changes remain isolated in a review branch. No merge to `main`, Pages deployment, balance reset, or player-save reset is performed by this work.

## Implemented in this remediation

| Area | Change | Acceptance evidence |
|---|---|---|
| Planning phase integrity | All planning entry points reject mutation outside `PLANNING`. | Static contract regression test plus browser suite. |
| Player agency / slot planning | Removed silent first-THREAD auto-fill. Commit requires a unique explicit THREAD or defense action for every available party slot. | Contract test checks slot completeness and absence of auto-fill; E2E plans every available slot. |
| Excision | Only an intact, uncracked Excision BIT can destroy an opposing Unbreakable BIT. | Regression test covers cracked and destroyed Excision BITs. |
| Save compatibility | Unknown top-level save fields survive normalization and future writes; known fields remain normalized and authoritative. | Round-trip regression test. |
| Save integrity | Save writes are read back and compared with the exact serialized payload. Silent failures are reported; rollback to the prior primary is attempted and the backup is retained. | Silent-write-failure regression test. |
| Gacha verification | Summon rules are extracted into a deterministic module with injectable randomness; cost constants are centralized. | Tests cover 1.2% Legendary, 7.8% Epic, 91% Rare, 10-pull Epic pity, 60-pull Legendary pity, pity resets, duplicate Stardust, and failure atomicity. |\n| Forecast readability | Planning UI shows expected THREAD/ COLLISION power ranges and current BIT-1 odds, labelled as estimates. | Pure estimate function tests plus HTML contract test. |\n| COLLISION pacing | Result beat auto-advances after a short readable hold; Continue and Escape can skip it. | Browser E2E and accessible dialog contract. |\n| Accessibility / motion | Battlefield fighters support keyboard activation; COLLISION dialog has labelled semantics and focus return; JS pacing and procedural model motion respect reduced-motion preference. | HTML contract tests; physical assistive-tech QA remains required. |

## Keep unchanged

- Summon price, starting currency, free wish, published rates, pity thresholds, and duplicate Stardust values.
- Character IDs, existing roster, authored THREAD/EGO kits, and campaign first-clear rewards.
- The repeated COLLISION / BIT-breakage combat grammar.
- The protected schema-v2 save format and separate party storage key.

## Still open — requires product decisions or external validation

### BLOCKER — Sustainable progression

The current campaign is a three-encounter vertical slice. Its first-clear rewards are not a repeatable long-term economy. Do not patch this by arbitrarily increasing currency or adding idle rewards. A progression proposal must define:
- the repeatable player activity and its mastery/collection purpose;
- expected play session and weekly cadence;
- first-clear versus repeatable rewards;
- duplicate Stardust sinks and meaningful uses;
- upgrade costs and the time-to-goal curve;
- how the 60-pull guarantee behaves under the intended acquisition pace.

No economy values should be implemented until the above model is reviewed.

### IMPROVE — Roster differentiation

Luna, Vesper, Bloom, and the Luna/Fern Rupture overlap remain design gaps. The next pass should prove a distinct team archetype or encounter use case for each, using existing engine rules first. Do not add statuses merely to make the kits look different.

### IMPROVE — Enemy identity and campaign variety

Three encounters establish a vertical slice, not a long-term campaign. Define enemy intent archetypes, boss rules, and encounter-specific tactical demands before expanding the roster or adding many stages.

### TEST REQUIRED — Combat and release QA

- Full battle simulations across representative parties and enemy compositions.
- Defeat, retry, reload, corrupted-save, quota-exceeded, and long-session paths.
- Physical iPhone Safari and representative Android devices.
- WebGL renderer profiling on low/mid-range devices, including fallback behavior.
- Accessibility, reduced-motion, touch target, and viewport review.
- Balance tests for all ten character kits and EGO resource curves.

A passing Chromium smoke test is not a physical-device release certification.

### BLOCKER — Canonical production baseline

The integrated game is now on the preview branch while `main` still represents the older Gacha-only build. The correct sequence is:
1. Complete and merge this integrity PR into `preview/combat-pages` after all checks pass.
2. Run a fresh full preview verification and deployment.
3. Open a separate promotion PR from the verified integrated preview to `main`.
4. Deploy production only after the promotion PR is reviewed and accepted.

Do not point two independent Pages deployment workflows at competing source branches.

## Explicit non-goals for this pass

- No new characters, statuses, currencies, monetization, or story chapters.
- No visual rewrite or additional post-processing.
- No changes to the summon economy values or character drop rates.
- No force-push, direct production edit, or merge into `main`.
