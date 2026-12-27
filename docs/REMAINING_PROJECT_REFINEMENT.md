# Current verification addendum — 27 December 2026, 22:20 CET

> This addendum supersedes older blanket statements in this document wherever they describe the P0 browser journey as wholly unverified. It records only the latest evidence that is actually present in the repository and GitHub Actions.

## P0 journey status — PARTIAL PASS, not a blanket blocker

**PASS / VERIFIED:** GitHub Actions run [#52179939408](https://github.com/Gialloo/Gacha-Game-New/actions/runs/52179939408), commit `24cdeb2a1dc2aa4cda21c9abb6c509deb6f0fda6`, completed successfully. The workflow ran `npm test`, Playwright Chromium E2E, and renderer syntax checks. The recorded test totals are 106 Node tests, 18 HTML/UI contract tests, 1 Pages deployment contract test, and 9 browser E2E scenarios.

The nine browser journeys currently covered are:

1. Mobile portrait: summon, deploy an owned party, plan a THREAD target.
2. First campaign victory: persist reward and unlock the next encounter.
3. Defeat: grant no reward and unlock nothing.
4. Two open tabs summoning: preserve latest currency, pity, free-wish and ownership state.
5. Panicked enemy remains targetable; no player-turn softlock.
6. Full three-encounter campaign: all first clears and rewards persist across encounters.
7. Normal EGO journey: affinity generation, payment, Corruzione and cinematic.
8. Replay a cleared encounter: no duplicate first-clear reward.
9. Victory with rejected storage writes: no reward is granted.

The isolated preview deployment workflow also completed successfully on commit `7f0dde1069912dfbf96a4b00313f55fe7de53baf` in run [#52180262172](https://github.com/Gialloo/Gacha-Game-New/actions/runs/52180262172). This verifies deployment of the isolated preview, not production release or physical-device behaviour.

### Remaining P0/P0.5 gaps — still open

- **TEST REQUIRED:** UI-level recovery from a corrupt primary save using a valid backup. Storage unit/contract tests are not a substitute for the complete player-facing recovery journey.
- **TEST REQUIRED:** a cross-tab race in which one tab completes a campaign reward while another performs a summon. The existing two-tab summon test does not cover this mixed transaction.
- **TEST REQUIRED:** forced/rolled Corrosion and overclock EGO paths. The normal EGO journey passes; advanced branches are not thereby certified.
- **TEST REQUIRED:** real iPhone Safari and Android Chrome, including touch, safe areas, interruption/resume, memory and renderer behaviour.

Therefore: the ordinary victory/defeat/replay/reward/save-rejection journeys are no longer blanket blockers. The remaining edge cases are specific and listed above.

## Corrected priority interpretation

- **P0 ordinary browser journey:** PASS for the nine listed automated journeys.
- **P0 edge-case persistence:** PARTIAL; backup recovery UI and mixed cross-tab transaction remain open.
- **P1 tactical differentiation and balance:** NOT PROVEN. Existing deterministic diagnostics measure BIT/first-THREAD matchup tendencies, not full-encounter team performance or player mastery.
- **P2 economy and long-term progression:** NOT PROVEN. Existing campaign rewards validate save integrity, not a sustainable economy or meaningful Stardust sink.
- **P4 physical-device/accessibility/performance:** TEST REQUIRED.
- **P6 Godot production:** BLOCKER until the dedicated repository and G0 shell exist.

Do not re-run or report the same nine journeys as outstanding work. The next engineering work should target only the uncovered cases and the missing strategic/economy evidence.

---

# ASTRAL ATELIER — Remaining Project Refinement & Exit Gates

**Document type:** Current-state audit and actionable refinement roadmap  
**Baseline:** `preview/combat-pages` at the time this document was prepared (27 Dec 2026)  
**Scope:** Existing browser prototype, campaign, roster, combat, progression, QA, and transition to the dedicated Godot product  
**Change policy:** Documentation and proposals only. No gameplay code, economy values, roster kits, or production architecture are changed by this document.

---

## 0. Executive decision

Astral Atelier has moved beyond the earlier disconnected gacha screen and combat lab. The current preview lineage contains an integrated browser vertical slice:

- summon and collection;
- ten data-driven playable characters;
- ownership-aware party selection;
- persistent party selection;
- deterministic combat modules and a substantial COLLISION ruleset;
- a three-encounter sequential campaign;
- first-clear rewards and protected campaign-save migration;
- automated unit/contract coverage and scoped Chromium mobile-viewport journeys.

This is meaningful progress, but it is **not yet a complete persistent RPG, not commercially ready, and not proof of long-term player retention**.

The remaining work should be sequenced around four proofs:

1. **Reliability:** the full player journey survives victory, defeat, reload, malformed saves, and repeated sessions.
2. **Combat value:** different teams and character roles create measurably different, understandable tactical choices.
3. **Progression value:** players have a fair, understandable reason to return and a meaningful use for earned resources.
4. **Product readiness:** the game is usable on real mobile devices and has a credible production path in Godot.

Do not solve these proofs by adding more currencies, status effects, rarity tiers, characters, or monetization.

## 1. Canonical project boundaries

### KEEP

- Astral Atelier is the original game identity.
- Packet Collision is the combat identity and terminology: THREAD, POWER, BIT, PAYLOAD, COLLISION, CORRUZIONE.
- The browser prototype is a design reference and validation sandbox.
- The intended product is a persistent, mobile-first Godot RPG, with Android first and iOS afterward.
- Character expression, writing, visual design, and authored kits must remain original.

### BLOCKER — Keep prototype and production separate

The browser prototype must not silently become the Godot production repository. The Godot foundation document already defines the separation and the G0–G7 sequence. The dedicated production repository is still a prerequisite for implementation.

### KEEP — Branch discipline

- `preview/combat-pages` is the current integrated prototype/reference lineage.
- `main` is not to be promoted automatically.
- PR #3 (roster/party integration into `main`) remains a draft and must not be merged as a side effect of this refinement.
- Godot implementation must not be placed inside the browser prototype repository merely to bypass repository creation.

## 2. Current feature status

| Area | Current status | Decision |
|---|---|---|
| Gacha and collection | Implemented in browser prototype; local client save | KEEP as prototype |
| Ten playable characters | Data-driven catalog and party integration present in preview | KEEP; validate role differentiation |
| Party persistence | Separate party storage and ownership checks present | KEEP; continue failure-path QA |
| COLLISION engine | Substantial deterministic kernel and tests | KEEP; close rules and full-battle coverage |
| Campaign | Three ordered encounters, sequential unlocks, first-clear rewards | KEEP as vertical slice; expand only after proof |
| Campaign rewards | 160 Star Shards per first clear; no repeat-clear reward | Prototype rule only; economy review required |
| Save migration | Schema-v2 campaign integration and migration claims in current docs | KEEP; test recovery and transaction edge cases |
| Status effects | Burn, Rupture, Sinking, Corruzione and Stagger described as implemented; MEMORY/Tremor are not implemented | Correctly label; no implied support |
| Enemy behaviour | Three encounter slice; broader enemy identity and behaviour remain limited | IMPROVE |
| Stardust | Duplicate conversion exists; no demonstrated sink | BLOCKER for a sustainable economy |
| Long-term progression | Not demonstrated beyond the initial campaign slice | BLOCKER for persistent-RPG claim |
| Physical mobile QA | Not established by Chromium viewport automation | TEST REQUIRED |
| Production Godot project | Not started; dedicated repository missing | BLOCKER |

This table describes the browser preview, not a Godot build.

## 3. P0 — Complete reliability proof for the existing vertical slice

**Priority: BLOCKER before expanding content.**

Do not add systems until the existing journey has reliable end-to-end coverage.

### Already verified in the current browser suite (27 Dec 2026)

The current CI run proves these journeys; they are not open blockers:

1. Fresh browser state → free summon → ownership → party deployment → reload → combat planning.
2. Mobile planning at portrait and landscape viewports, including keyboard selection and explicit THREAD/target assignment.
3. First encounter victory → exactly one first-clear reward → persisted clear record → second encounter unlock and entry.
4. Deterministic defeat → no reward → no clear record → later encounter remains locked and redirects to the first unlocked encounter.
5. Two open tabs summoning concurrently preserve the latest currency, pity, free-wish and ownership state.
6. A panicked enemy remains targetable and does not softlock the player turn.
7. Full campaign: all three ordered encounters are cleared in one browser session; each first-clear reward is granted once; all three clear IDs and the final 3,680-Star-Shard balance persist across full-page navigation.
8. EGO: normal THREADs generate LUMEN/PRISM; Astral Overwrite consumes its cost, applies Corruzione, plays its cinematic and returns to the next planning phase.
9. Replay: a previously cleared encounter produces no duplicate first-clear reward.
10. Save failure: rejected storage writes produce a visible SAVE BLOCKED result and grant no reward.

The verified CI run #52179939408 for code commit `24cdeb2a1dc2aa4cda21c9abb6c509deb6f0fda6` passed 106 Node tests, 18 HTML/UI contract tests, 1 Pages deployment contract test, and all 9 Playwright E2E scenarios. The full-campaign and EGO tests use test-only fixtures to isolate progression/save and EGO flow, not balance. The latest preview Pages deployment #52179939419 completed successfully.

### Still required journeys

1. Extend EGO E2E to forced/rolled Corrosion and overclock; normal EGO resource/payment/cinematic use is now verified.
2. Exercise recovery from a corrupt primary save using a valid backup through the actual UI; rejected-write protection is now verified.
3. Verify campaign reward and summon transactions cannot overwrite one another across tabs; current multi-tab E2E covers summons, not a simultaneous campaign claim.
4. Continue physical-device, assistive-technology and long-session QA.

### Acceptance criteria

- Each still-required journey has a deterministic browser test with an explicit initial state and final assertions.
- A reward is granted exactly once and only after a valid victory.
- Reloading at every meaningful transition does not duplicate or erase progress.
- Storage failure is visible and does not produce a false success state.
- Test output identifies which journey failed; a generic green test count is not enough.

### TEST REQUIRED

Chromium coverage at 390×844, 390×667 and landscape is useful evidence for responsive layout and pointer/keyboard interactions, but it is not iPhone Safari, Android Chrome, real touch input, assistive technology or device-performance validation.

## 4. P1 — Prove COLLISION mastery and roster differentiation

**Priority: BLOCKER for claiming a deep tactical RPG.**

The engine's complexity is not itself proof of strategic depth. The player must be able to understand and influence the outcome.

### KEEP

- Multi-BIT THREADs and repeated COLLISION exchanges.
- BIT breakage and Unbreakable/Excision interactions.
- Speed and interception.
- Guard, Evade and Counter.
- EGO resource costs and Corruzione.
- Resonance and Stagger.
- Deterministic engine functions and reproducible tests.

Do not simplify these into a single power roll or generic damage exchange.

### IMPROVE — Character proof, not character count

The ten-character catalog exists, but the roles still need gameplay evidence. In particular, current project notes identify Luna, Vesper and Bloom as requiring stronger mechanical proof, and Luna/Fern as having a Rupture-overlap risk.

For every character, record:

- intended tactical job;
- preferred encounter condition;
- strongest contribution;
- meaningful limitation or trade-off;
- one team interaction;
- one reason to choose them over a plausible alternative;
- evidence from test encounters.

### Required team experiments

Use the existing roster and mechanics to demonstrate at least three meaningfully different team plans. Examples of *test hypotheses*, not approved archetype names:

- pressure/attrition;
- speed and priority control;
- defensive survival into EGO payoff.

The teams must win or lose for understandable reasons. Do not make a single rare unit mandatory for all viable teams.

### Required encounter experiments

Use a small test matrix that varies enemy intent and tactical pressure. Do not add a large enemy catalogue yet. At minimum, demonstrate:

- a basic encounter that teaches the planning loop;
- a defensive check that rewards Guard/Evade decisions;
- a status interaction check;
- a boss-like encounter that tests multi-turn resource planning.

### Acceptance criteria

- At least three team plans produce visibly different action priorities and resource decisions.
- No character is strictly superior across COLLISION strength, damage, and defensive utility.
- Enemy intent is legible and not arbitrary in a way that invalidates planning.
- A player can explain why a selected THREAD, target, or defense was chosen.
- Balance claims are supported by repeatable simulations and observed playtests, not kit descriptions alone.

## 5. P2 — Define a sustainable progression economy before changing numbers

**Priority: BLOCKER for a persistent RPG; no economy changes authorized by this document.**

The current prototype economy must not be mistaken for an approved commercial economy.

### Current known constraint

The prototype starts with 3,200 Star Shards, one free wish, and three first-clear campaign rewards of 160 Star Shards each. That is 23 shard-funded pulls plus one free wish if all three first clears are completed. The prototype's 60-pull Legendary guarantee is therefore not reachable from those initial demo rewards alone.

Duplicate conversion produces Stardust, but a meaningful Stardust spending use has not been demonstrated. Repeat clears currently do not grant repeat rewards.

This is not a reason to inflate rewards arbitrarily. It is evidence that the current demo economy is a test setup, not a sustainable long-term economy.

### Required economy specification

Before changing rates, costs, or reward amounts, produce one source-of-truth table with:

- currency name and player-facing purpose;
- every source and sink;
- amount per activity and frequency;
- expected session cadence;
- first-clear versus repeat-clear treatment;
- duplicate conversion and duplicate utility;
- time-to-pity under realistic play patterns;
- new-player catch-up and bad-luck protection;
- maximum/minimum expected progression over a defined period;
- what happens when the player cannot afford the next meaningful action.

### Design constraints

- Do not add a currency unless it solves a demonstrated problem that existing currencies cannot solve.
- Do not add login chores, stamina, paid progression, or artificial scarcity as a shortcut to retention.
- Do not make duplicates mandatory for basic character viability.
- Do not approve the current 160/3,200/60-pull values as final merely because they are implemented.
- Keep monetization out of scope until the free progression loop is coherent and fun.
- If paid summons are ever introduced, summon resolution, pity, premium currency, ownership and transaction records must be server-authoritative.

### Acceptance criteria

A player can explain what they are earning, what they can spend it on, how long a meaningful goal should take, and why the system is fair. The economy has at least one meaningful sink for each persistent currency, or the unused currency is removed from the visible economy until its purpose is approved.

## 6. P3 — Give the player a reason to return

**Priority: BLOCKER for long-term product proof; design only after P0–P2 evidence.**

The current three-encounter campaign is a valid vertical slice. It is not enough to prove a long-term RPG loop.

### Required player loop

**Acquire → Build → Prepare → Fight → Earn → Improve → Face a new tactical problem → Return.**

Each transition must be tangible:

- Acquire: a character enters the owned roster.
- Build: the player forms a team for a purpose.
- Prepare: the player chooses THREADs/targets/resources with visible information.
- Fight: COLLISION rewards planning and execution.
- Earn: victory creates a persistent, correctly recorded outcome.
- Improve: rewards enable a meaningful choice, not merely a larger number.
- New problem: the next encounter asks for a different tactical answer.

### Content policy

- Expand encounter variety before expanding the roster.
- Make bosses and encounter modifiers test existing mechanics before inventing new ones.
- Add story chapters only when the combat/progression loop can carry them.
- Do not use endless repeat battles as a substitute for meaningful goals.
- Do not add PvP, co-op, live events, equipment layers, or a second progression tree during this proof phase.

### Acceptance criteria

- A player has a clear next goal after every completed encounter.
- At least one improvement choice changes a future tactical decision.
- Campaign progress and improvement state survive reload.
- The player can make progress without spending money or relying on duplicate pulls.

## 7. P4 — Accessibility, presentation and performance

**Priority: TEST REQUIRED; visual polish is not the next blocker.**

### KEEP

- Dark astral presentation direction.
- Spatial separation of allies, central COLLISION lane and enemies.
- Visible enemy intentions and combat log.
- Distinct COLLISION focal moment.

### IMPROVE

- Consistent visual language for planning, locked actions, enemy intent, BIT outcomes, defense, Stagger, EGO costs and resource reserves.
- A concise in-context glossary for each implemented status and combat term.
- A staged tutorial that teaches one decision at a time; do not dump the full ruleset on first launch.
- Keyboard and touch navigation, visible focus, labelled dialogs, safe-area handling, and minimum 44 CSS-pixel touch targets.
- One reduced-motion policy that covers CSS, JavaScript delays and renderer animation.
- Error states for storage, unsupported WebGL, missing assets and interrupted combat.

### TEST REQUIRED — Real devices

Record tests on actual devices and browsers:

- iPhone Safari, portrait and landscape;
- representative Android Chrome device, portrait and landscape;
- tablet;
- desktop browser;
- low-power device profile.

Measure load time, frame-time stability, memory, GPU fallback, heat/battery behaviour, touch latency, text legibility and safe-area clipping. Browser viewport emulation is not a substitute.

### POSSIBLE DOWNGRADE

If performance is poor, reduce expensive post-processing, shadow quality, render scale, fog and decorative animation before reducing combat readability or removing the COLLISION feedback that communicates the rules.

## 8. P5 — Content and rules documentation integrity

**Priority: IMPROVE continuously; no unsupported feature claims.**

Maintain one authoritative status for every combat system:

- **IMPLEMENTED:** exists in the engine and has relevant tests.
- **PARTIAL:** only a subset of the intended behaviour exists.
- **MISSING:** not implemented.
- **TEST REQUIRED:** code exists but real behaviour is not sufficiently proven.

Known documentation boundary:

- Burn, Rupture, Sinking, Corruzione and Stagger are described as current prototype mechanics.
- MEMORY and Tremor are not implemented; do not list them as playable systems.
- Focused Encounters/parts and broader boss mechanics remain future design work unless independently verified.
- A passing unit test does not prove complete reference parity.

Every rules entry should include timing, stack/decay behaviour, interactions, edge cases and at least one deterministic fixture. Keep the engine independent of the UI and character-specific data.

## 9. P6 — Production transition to Godot

**Priority: BLOCKER for the actual persistent mobile product; independent of browser prototype refinement.**

The approved Godot foundation document remains the production architecture source of truth.

### G0 — Repository and runnable shell

- Create the dedicated private repository `Astral-Atelier`.
- Pin an exact Godot 4.x editor version and renderer.
- Add a minimal runnable project, boot scene, mobile-safe layout, README, headless validation and CI.
- Do not port browser UI wholesale.

### G1 — Persistence

- Versioned local save.
- Atomic writes, backup, recovery and migration tests.
- Explicit failure handling; no reward is granted if persistence fails.
- No client-side local save is treated as authoritative for future paid transactions.

### G2 — COLLISION vertical slice

- Port the deterministic combat domain model, not the browser presentation.
- Preserve seeded/reproducible resolution.
- Test the same rules without scene or animation dependencies.

### G3–G7

Proceed through roster, gacha, progression/content, backend readiness and mobile QA only when each previous gate has recorded evidence.

### KEEP

The browser prototype remains a design reference and rules testbed. Its current rates and reward amounts are not automatically commercial design decisions.

## 10. Explicit non-goals for the next refinement cycle

Do not start any of the following until the preceding gates justify them:

- new summon currencies or extra rarity tiers;
- equipment, relics, weapons or artifact layers;
- new status effects purely to increase complexity;
- a large roster expansion;
- PvP, co-op or live-service events;
- paid summons, premium packs or monetization experiments;
- expensive cinematic art/animation production;
- a wholesale rewrite of the combat engine;
- promotion of `main`;
- Godot implementation inside the browser repository.

## 11. Execution order and exit gates

| Order | Work | Exit gate |
|---|---|---|
| 1 | P0 reliability journey tests | Victory, defeat, reload, save recovery and concurrent actions proven |
| 2 | P1 combat/roster proof | Three distinct team plans and encounter-specific decisions demonstrated |
| 3 | P2 economy model | Sources, sinks, pity timeline and fairness documented; no unapproved values |
| 4 | P3 return loop | Meaningful improvement and next goal persist across sessions |
| 5 | P4 mobile/accessibility/performance QA | Physical device evidence and measured budgets recorded |
| 6 | P5 content/rules completeness | No stale or unsupported system claims |
| 7 | P6 Godot production | G0–G7 gates completed in dedicated repository |

A gate is not PASS because a document exists or a test file was added. It is PASS only when the required test has run and its result is recorded against the relevant commit/build.

## 12. Final verdict

**KEEP:** the current preview vertical slice, the original Astral Atelier identity, the COLLISION combat grammar, the ten-character data catalog, save/party integration, first-clear campaign structure and deterministic tests.

**IMPROVE:** combat role differentiation, enemy encounter identity, tutorial/readability, status glossary, save recovery evidence and device accessibility/performance.

**BLOCKER:** sustainable progression economy, meaningful Stardust utility, long-term return loop, full victory/defeat/save journeys, and the dedicated Godot repository for production.

**TEST REQUIRED:** physical iPhone/Android QA, renderer performance, full campaign and defeat paths, EGO end-to-end, balance across team archetypes, and real player comprehension/enjoyment.

**POSSIBLE DOWNGRADE:** adding more mechanics, currencies, roster volume, monetization, or visual complexity before the core loop is proven.

The next meaningful milestone is not “more content.” It is **a reliable, strategically expressive, fair vertical slice that gives players a reason to return**.
