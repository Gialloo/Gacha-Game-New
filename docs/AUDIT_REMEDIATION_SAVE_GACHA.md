# Audit Remediation — Save, Gacha and Excision

Date: 2026-12-27
Working branch: `fix/audit-save-gacha-excision-v2`
Base: current `preview/combat-pages` after combat-planning, forecast and accessibility fixes.

## Implemented here

| Area | Change | Evidence |
|---|---|---|
| Save migration | Preserve unknown top-level fields while normalizing fields owned by the current schema. | Round-trip regression test. |
| Save write integrity | Read back and compare the exact serialized payload after writing; report silent failures and attempt rollback to the previous primary while retaining the backup. | Silent-write-failure regression test. |
| Excision | A cracked or destroyed Excision BIT no longer destroys an Unbreakable BIT. | Regression test covers both edge cases. |
| Gacha rules | Extract summon rules into a deterministic module with injectable randomness and centralized cost/rate/pity/duplicate constants. | Tests cover 1.2% Legendary, 7.8% Epic, 91% Rare, Epic guarantee on pull 10, Legendary guarantee on pull 60, pity resets and Stardust conversion. |

## Included from the merged combat-planning work

- Explicit action assignment for every available party slot; no silent first-THREAD auto-fill.
- Commit remains locked until the plan is complete.
- Planning forecast displays current BIT odds, resonance contribution and selected THREAD details.
- Browser tests cover partial and complete slot assignment.
- COLLISION auto-advance, Continue/Escape-to-skip, keyboard targeting, focus management and reduced-motion behavior.

## Keep unchanged

- Existing summon prices, starting shards, free wish, published rates, pity thresholds and duplicate Stardust values.
- Character catalog, character kits, campaign reward amounts and schema-v2 save version.
- Existing COLLISION/BIT combat grammar.

## Remaining product and release gates

### BLOCKER — Sustainable gacha progression

The campaign currently has three encounters, and repeat clears do not provide rewards. The current initial supply is 3,200 Star Shards (20 pulls), one free wish and three first-clear rewards of 160 shards (three additional pulls): 23 paid pulls plus one free wish. The 60-pull Legendary guarantee is therefore not reachable from the current demo rewards.

Do not arbitrarily inflate currency or add login rewards. A persistent economy needs an approved model for repeatable activity, session cadence, first-clear/repeat rewards, a Stardust sink, upgrade costs and the time-to-guarantee curve.

### IMPROVE — Stardust utility

Duplicates currently produce Stardust, but there is no sink. Define one compact, meaningful use before adding more currencies or increasing duplicate rewards.

### IMPROVE — Roster and enemy identity

Luna, Vesper and Bloom have weaker mechanical payoffs; Luna/Fern overlap on Rupture. Enemy selection is largely random and the three encounters do not yet demonstrate distinct tactical identities. Prove team archetypes and enemy patterns using existing rules before adding statuses or characters.

### TEST REQUIRED — Combat balance and presentation

- Deterministic full-encounter simulations across team compositions and enemy patterns.
- Defeat/retry, EGO, status, save-recovery and full-campaign browser paths.
- Physical iPhone Safari and representative Android Chrome testing.
- WebGL profiling, frame-time/memory budgets and fallback/context-loss testing.
- Accessibility and reduced-motion review with physical assistive technology.

A passing Chromium suite does not certify device performance or commercial readiness.

### BLOCKER — Production promotion

This work targets the integrated preview lineage. `main` remains the older Gacha-only baseline. Do not deploy production until the combat-planning PR and this PR are accepted, the preview deployment is verified, and a separate promotion PR is reviewed.

## Non-goals

No new currency, monetization, banner rotation, character kits, status effects, story chapters or art direction are introduced in this technical remediation.


## Follow-up — P0/P1 gameplay integrity (27 Dec 2026)

### KEEP / FIXED
- **KEEP:** first-clear-only campaign rewards, sequential encounter unlocks, verified Gacha save writes, and no reward on defeat.
- **FIXED:** party selection now verifies the value written to browser storage and attempts to restore the previous selection when a write is rejected or silently fails.

- **FIXED:** Gacha pulls re-read the latest save before mutating it, synchronize open tabs through storage events, and serialize same-origin summon transactions with the Web Locks API where available. A browser E2E test opens two tabs, deliberately suppresses the second tab's storage listener, and verifies that the second summon preserves the first tab's free wish, ownership, and balance.
- **FIXED:** turn-plan validation now counts only required player slots. Forced actions from CORRUZIONE actors are retained in the turn order but no longer make a complete player plan appear incomplete.

- **FIXED:** staggered allies are now excluded from manual THREAD planning and command controls. The resolver already skips their actions; the planner must not demand actions that cannot execute.
- **FIXED / VERIFIED:** Playwright defeat path proves that a defeated party receives no Star Shards, records no clear, and cannot unlock the next encounter. The regression test weakens the test roster to force a deterministic defeat.
- **PASS / VERIFIED:** CI run #52124234212 passed 106 Node tests, 18 HTML/UI contract tests, 1 deployment contract test, and 5 Playwright E2E scenarios. Preview Pages deployment #52171660422 completed successfully.

### Scope boundary
These changes do not alter summon rates, pity, currency values, character ownership, combat damage formulas, or campaign reward amounts. They protect the existing game loop rather than redesigning its economy.


### Follow-up verification — full campaign persistence (27 Dec 2026)

**PASS / VERIFIED:** Playwright now completes NULL SIGNAL, ECHOES IN STATIC and BROKEN KERNEL in sequence in one browser session. The test confirms each 160-Star-Shard first-clear reward, the ordered clear IDs, and the final 3,680-Star-Shard balance persist across full-page encounter transitions. It uses a test-only enemy fixture to isolate campaign progression and save integrity; it does not claim encounter balance.

CI run #52178696757 passed all 106 Node tests, 18 HTML/UI contract tests, 1 deployment contract test and 6 Playwright E2E scenarios. The EGO end-to-end journey, UI-level save-recovery path, and simultaneous campaign-reward/summon cross-tab race remain open.


### Follow-up verification — EGO, replay and storage failure (27 Dec 2026)

**PASS / VERIFIED:** Playwright now covers the normal EGO player journey (affinity generation, payment, Corruzione, cinematic and return to planning), replaying an already-cleared encounter without duplicate rewards, and a victory where browser storage rejects the save write. The latter must display SAVE BLOCKED and grant no reward.

CI run #52179939408 passed 106 Node tests, 18 HTML/UI contract tests, 1 deployment contract test and 9 Playwright E2E scenarios. Remaining save/combat journey gaps are backup recovery from a corrupt primary save, forced/rolled Corrosion and overclock EGO paths, and a simultaneous campaign-reward/summon cross-tab transaction.
