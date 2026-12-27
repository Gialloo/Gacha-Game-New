# Remediation status addendum — 27 December 2026

This addendum updates the historical audit below after the preview fixes merged on 27 December. The original findings remain useful as a record of what was found.

## Closed or materially improved

| Original finding | Updated status | Evidence / remaining caveat |
|---|---|---|
| P0.1 Full-party mobile HUD | **PASS IN CHROMIUM** | PR #31 merged; three-character hit targets checked at 390×844 and 390×667. Physical iPhone Safari remains untested. |
| P1.3 Shallow forecast | **IMPROVED** | PR #40 merged; forecast shows BIT success chance at current Corruzione, resonance contribution and selected THREAD details. Full damage forecasting remains a possible later improvement. |
| P1.4 Silent slot auto-fill | **FIXED** | PR #40 merged; Commit requires explicit actions for all available slots; E2E checks partial plan stays locked and complete plan unlocks it. |
| P1.5 Interruptive COLLISION pacing | **IMPROVED** | PR #38 merged; results auto-advance after a readable hold, Continue/Escape can skip. E2E now uses natural timing. |
| P1.9 Misleading featured-banner wording | **FIXED** | PR #33 merged; single-pool wording no longer promises a nonexistent featured unit. |
| P1.14 Keyboard and dialog accessibility | **IMPROVED** | PR #38 merged; battlefield controls are keyboard-operable and COLLISION has labelled dialog semantics, focus handling and skip controls. Physical assistive-tech QA remains. |
| P1.15 Reduced-motion delays | **IMPROVED** | PR #38 merged; combat timing and procedural motion respect reduced-motion preference. Device testing remains. |
| P1.17 E2E timing shortcuts | **IMPROVED** | PR #38 removed global timeout compression and auto-clicking of Continue. WebGL is still disabled in campaign E2E, so renderer validation remains separate. |

## Newly corrected / merged

- Save normalization preserves unknown top-level fields; writes are read back and verified. Silent storage failures return an error and attempt to restore the previous primary.
- Excision requires an intact, uncracked BIT to destroy Unbreakable.
- Summon rules are extracted into a deterministic, injectable module with automated tests for published rates, pity and duplicate conversion.
- PR #44 merged into `preview/combat-pages` as `ae42a2d`. Pre-merge CI #267 and post-merge CI #268 both passed; isolated Pages deployments #33 and #34 completed successfully.

## Still open

The following are not solved by the preview UI/combat fixes:
- sustainable repeatable gacha economy, reachable 60-pull guarantee, and Stardust sink;
- full encounter balance simulation and approved balance thresholds;
- enemy AI archetypes and campaign variety;
- distinct roster payoffs and a persistent character-improvement loop;
- production character art, bespoke animation and audio;
- physical iPhone/Android QA, renderer frame-time/memory budgets and context-loss fallback;
- full defeat/retry/EGO/status/campaign test journeys;
- server-authoritative ownership, pity and summon resolution before any real-money monetization.

**Release judgement remains unchanged:** this is a stronger prototype, not a commercial-ready gacha RPG. A successful CI run is not proof of retention, balance, device performance or production art quality.

---

# Ultra-severe prototype audit — Gacha-Game-New

**Date:** 27 December 2026  
**Baseline:** `preview/combat-pages` after mobile HUD, summon-copy, accessibility/pacing and explicit-planning fixes (`907ec258`)  
**Scope:** summon loop, persistence, roster, combat rules, campaign, mobile HUD, COLLISION, renderer, accessibility, CI and release readiness.

The benchmark is the *quality discipline* of a premium turn-based gacha RPG such as Honkai: Star Rail: readable combat, distinct characters, meaningful team decisions, reliable feedback, strong production art/audio and robust device support. This does not mean copying its mechanics or identity.

## Executive verdict

**Not release-ready. Not yet a validated vertical slice.** The project has a functioning technical skeleton and several good foundations, but it is still a small browser prototype. The largest risks are systemic: full-party mobile interaction can fail, combat has not been balance-validated at encounter level, the gacha economy has no sustainable loop, and the visual layer is placeholder-quality.

A green unit-test suite is not proof of a good game. At the initial audit snapshot, 91 logic/storage/progression tests and 10 HTML contract tests passed, while the three-character campaign browser test failed because a THREAD button could not receive a click; another UI element intercepted it.

### Snapshot scores

| Area | Score | Assessment |
|---|---:|---|
| Core combat implementation | 5/10 | A real rules engine exists; full encounter balance and player agency are unproven |
| Mobile HUD / usability | 2/10 | Three-character layout regression reproduced in Playwright |
| Gacha and economy | 2/10 | One pool, no featured logic, no Stardust sink, hard pity unreachable from available rewards |
| Roster identity | 4/10 | Ten kits exist; several declared roles lack distinct, proven payoffs |
| Campaign / content | 2/10 | Three encounters and three enemy definitions |
| Visual / audio production | 2/10 | Emoji, generated SVG portraits and shared procedural humanoid models; no production audio |
| Persistence / local integrity | 7/10 | Versioned save, backup and migration protections are good foundations |
| QA / release confidence | 3/10 | Useful unit tests; insufficient browser, device and performance coverage |

**Overall:** approximately 4/10 as a prototype foundation; 2/10 as a commercial-ready product. These are readiness scores, not a judgement of the concept.

## P0 — blockers to calling the prototype stable

### P0.1 — Full-party mobile HUD is not proven stable

- **Evidence:** PR #31's three-character browser run failed at `#dashboard [data-actor-unit="luna"][data-actor-thread="l1"]`. Playwright reported that Guard, the command header and another THREAD card intercepted pointer input.
- **Impact:** a control that is visible but cannot receive a tap is not usable. The one-character smoke test passed; the three-character campaign test exposed the failure.
- **Required:** all ally rows, slots, four THREAD choices, target/interception selection and Commit must fit and receive pointer input at 390×844 and a shorter mobile viewport. Test hit targets, not only bounding boxes. Add 360px width and safe-area checks.
- **Status:** **BLOCKER / FIX IN PROGRESS.** PR #31 is merged into `preview/combat-pages`. The updated Playwright run passed, including three-character hit-target checks at 390×844 and 390×667. Physical iPhone Safari remains untested.

### P0.2 — Published preview and working branch are different builds

- **Evidence:** PR #31 and PR #33 have been merged into `preview/combat-pages`. The Pages deployment is triggered from that branch; verify its final job and test the published URL before claiming the public preview is updated.
- **Impact:** a fix visible in a PR branch is not necessarily present at the public URL.
- **Required:** after every accepted PR, verify the Pages deployment run and test the exact published URL. Keep `main` isolated until deliberate release integration.
- **Status:** **TEST REQUIRED.**

## P1 — Critical product and gameplay issues

### P1.1 — Combat balance is not validated at encounter level

- **Evidence:** `tools/combat-benchmark.js` measures normal THREAD BIT rates at five Corruzione checkpoints and isolated ordered pair matchups. Collision matchups use only the first non-EGO THREAD for each character. There are no acceptance thresholds.
- **Missing:** full turns, team compositions, EGO use/cost/corrosion, resonance chains, status interactions, enemy slot growth, defense actions, defeat rates, encounter duration and player win rates.
- **Impact:** isolated THREAD averages cannot tell us whether a three-unit team can beat an encounter fairly, whether one strategy dominates, or whether late turns become tedious.
- **Required:** deterministic full-encounter simulation over many seeds; composition matrix; player/enemy win rates; median/p95 turns; damage/status contribution; EGO usage and stalemate rates. Define target ranges before tuning.
- **Status:** **BLOCKER FOR BALANCE SIGN-OFF.**

### P1.2 — Enemy AI is mostly random selection

- **Evidence:** `makeEnemyPlan()` selects a random enemy THREAD for each slot; target choice is distributed by `chooseGeneralTarget`. It does not evaluate ally weaknesses, exposed targets, status synergies, kill opportunities or defensive intent.
- **Impact:** visible intentions provide information, but not a convincing opponent. Repeated encounters risk feeling like the same attack pattern with different names.
- **Required:** a few readable enemy archetypes with deterministic decision rules and telegraphed patterns. Do not add a universal AI complexity system.
- **Status:** **IMPROVE.**

### P1.3 — Forecast is too shallow for strategic decisions

- **Evidence:** `renderForecast()` displays selected THREAD name, target, opposing THREAD name, Base POWER and BIT count. It does not show estimated damage, BIT success odds, resistance/affinity effects, resonance contribution or status payload.
- **Impact:** players make multi-slot decisions without enough information to understand likely outcomes.
- **Required:** concise, truthful preview of effective Clash Power, expected damage range, BIT success probability after Corruzione, resistance, resonance and status effects. Label estimates versus guaranteed outcomes.
- **Status:** **IMPROVE.**

### P1.4 — Commit silently fills unassigned slots

- **Evidence:** `commitTurn()` fills every unassigned ally slot with the character's first THREAD and an automatically selected target.
- **Impact:** the instruction says to assign a THREAD to every slot, but the game silently chooses on the player's behalf.
- **Required:** block Commit until all slots are assigned, or make auto-fill an explicit, visible player choice. Never silently substitute a basic THREAD.
- **Status:** **IMPROVE.**

### P1.5 — COLLISION pacing is unnecessarily interruptive

- **Evidence:** `showCollision()` waits for a manual Continue click after every collision. Each exchange also waits 750ms. Multi-action turns can repeatedly stop for confirmation.
- **Impact:** the player must acknowledge every clash instead of following the turn. The E2E suite installs an interval to click Continue automatically, evidence of the friction.
- **Required:** retain a readable result beat, auto-advance after a deliberate short display interval, and keep tap-to-skip/continue. Respect reduced-motion settings. Both combatants and BIT results must remain visible together.
- **Status:** **IMPROVE.**

### P1.6 — Roster identity is not strong enough

- **Evidence:** ten characters have three normal THREADs and one EGO each. The repository's README itself identifies Luna, Vesper and Bloom as the clearest role/payoff gaps.
- **Impact:** characters need to create different team decisions, not merely different names, stats and attack strings.
- **Required:** define each character's unique tactical promise, prove it with a repeatable mechanic and a team interaction, then test whether the character changes a composition. Do not inflate every kit with generic passives.
- **Status:** **IMPROVE.**

### P1.7 — Gacha economy is a short demo, not a sustainable loop

- **Evidence:** initial 3,200 Star Shards buy 20 pulls; the one free wish adds one. Three first-clear rewards add 480 shards (three more pulls). Replays award nothing. Total current supply is 23 paid pulls plus one free wish.
- **Impact:** the advertised Legendary guarantee at 60 pulls cannot be reached through the prototype's available rewards. There is no repeatable shard source, event reward loop or banner rotation.
- **Required:** decide whether this is intentionally a short demo or a persistent gacha. If persistent, design an earn/spend/reward loop before claiming a 60-pull guarantee as a meaningful player promise.
- **Status:** **BLOCKER FOR GACHA ECONOMY SIGN-OFF.**

### P1.8 — Stardust has no use

- **Evidence:** duplicates add Stardust and the wallet displays it, but no shop, exchange, upgrade or other sink consumes it.
- **Impact:** the duplicate reward is a dead-end counter, not a meaningful consolation prize.
- **Required:** define a useful, balanced sink or stop presenting Stardust as a functional currency until one exists.
- **Status:** **IMPROVE.**

### P1.9 — Banner claims did not match implemented behaviour

- **Evidence:** the entry screen called the only pool “LIMITED · FEATURED” and said pity carried between banners, while there is no featured unit/rate-up or second banner.
- **Impact:** even a prototype must not promise systems that do not exist.
- **Required:** use truthful single-pool wording until featured banners exist.
- **Status:** **FIXED IN PR #33 AND MERGED INTO PREVIEW.**

### P1.10 — Content volume is far below a complete game

- **Evidence:** `ENCOUNTER_CATALOG` contains three encounters: Drone; Drone+Wisp; Drone+Wisp+Kernel. There are three enemy definitions.
- **Missing:** boss mechanics, enemy variants, narrative chapters, repeatable modes, events, challenge modifiers, long-term collection goals and rewards after the third clear.
- **Impact:** this is a short vertical slice, not evidence of retention or long-term team building.
- **Required:** expand only after combat and economy pass validation. More content built on an unvalidated loop multiplies rework.
- **Status:** **BLOCKER FOR CONTENT SIGN-OFF.**

### P1.11 — No character progression or collection investment loop

- **Evidence:** ownership and duplicates are saved, but there is no character level, skill investment, equipment, upgrade path or other persistent improvement system.
- **Impact:** after collection, the player has little reason to keep using or improving a favourite character.
- **Required:** define one compact progression loop that deepens existing characters without stacking unrelated currencies.
- **Status:** **DESIGN GAP.**

### P1.12 — Art and animation are placeholders

- **Evidence:** summon portraits use emoji. Combat portraits are generated from shared SVG templates with palette/hair/weapon variations. The WebGL renderer builds every fighter from the same capsule/cone/sphere humanoid structure and changes palette by name hash. There is no bespoke character rig, facial performance or character-specific animation set.
- **Impact:** characters lack the silhouette, expression, recognisability and emotional performance expected from a premium gacha RPG.
- **Required:** approve one art bible; create unique silhouettes and production illustrations/models; build character-specific attack, hit, stagger, victory, defeat and EGO animation sets. Replace emoji and generic placeholder models.
- **Status:** **BLOCKER FOR VISUAL SIGN-OFF.**

### P1.13 — Audio is absent

- **Evidence:** no combat SFX, UI feedback, voice, music or audio implementation is present in the prototype.
- **Impact:** hits, BIT flips, EGO activations and rewards lack weight and feedback.
- **Required:** define an audio direction and implement a high-quality core set before content expansion.
- **Status:** **BLOCKER FOR PRESENTATION SIGN-OFF.**

### P1.14 — Accessibility is incomplete

- **Evidence:** battlefield fighters are clickable `div` elements rather than semantic buttons; the clash overlay has `role="dialog"` and `aria-modal` but no labelled title/focus management; several mobile labels are 5–10px; safe-area and short-viewport coverage is absent from the published baseline.
- **Impact:** keyboard and assistive-technology users cannot reliably select targets; small text is difficult to read; overlays can disrupt focus.
- **Required:** keyboard-operable ally/enemy selection, visible focus, labelled dialogs, focus entry/return, safe-area support, 44px touch targets and tested reduced-motion behaviour.
- **Status:** **IMPROVE / TEST REQUIRED.**

### P1.15 — Reduced motion does not reduce all JavaScript delays

- **Evidence:** CSS disables most CSS animation, but combat sequences still use fixed JavaScript waits in `playBattleBeat`, `playEgoCinematic` and `showCollision`. The renderer continues its animation loop.
- **Impact:** reduced-motion preference suppresses some visuals but not the full pacing/animation workload.
- **Required:** one shared reduced-motion policy for CSS, renderer and combat timing.
- **Status:** **IMPROVE.**

### P1.16 — Renderer performance is high-risk and unmeasured

- **Evidence:** WebGL combines SSAO, bloom, afterimage, colour grading, a planar reflector, a 1024² shadow map, animated fog raymarching and other shader layers. Pixel ratio is capped at 1.35, but there are no measured frame-time budgets or adaptive quality profiles.
- **Impact:** mobile GPU load, heat, battery and frame stability are unknown. No verified iPhone Safari performance result exists.
- **Required:** profile representative low/mid/high devices; define frame-time and memory budgets; add quality tiers and context-loss fallback; disable expensive passes on low-power devices.
- **Status:** **TEST REQUIRED / HIGH RISK.**

### P1.17 — Browser tests do not validate the renderer or real timing

- **Evidence:** campaign E2E explicitly disables WebGL, replaces `Math.random` with a constant, caps all `setTimeout` calls at 10ms and auto-clicks clash Continue.
- **Impact:** a green test can coexist with a broken WebGL renderer, slow clash pacing or an unbalanced encounter.
- **Required:** separate deterministic logic tests from visual/runtime tests; add renderer-enabled browser coverage, retain real timing for clash presentation tests, and add seeded varied combat scenarios.
- **Status:** **IMPROVE.**

### P1.18 — Local save and client RNG are not production-safe for a monetized gacha

- **Evidence:** state and pity live in browser localStorage; summon outcomes use client-side `Math.random()`. There is no account service or authoritative server.
- **Impact:** local data can be edited/lost and cannot sync across devices. A client-controlled RNG/pity system cannot protect paid pulls.
- **Required:** before any real-money economy, move ownership, currency, pity and summon resolution to an authoritative service with transaction logging, recovery and fraud controls.
- **Status:** **RELEASE BLOCKER IF MONETIZED.** Not required for a local prototype.

## P2 — Important production gaps

1. **Brand coherence:** “Astral Atelier / Starfall Summons / cozy little universe” and “Packet Collision / NULL SIGNAL / hostile packets” currently read like two product identities. Decide whether this is deliberate contrast or unfinished naming/art direction.
2. **No onboarding/tutorial:** BIT, Corruzione, affinity resources, EGO, STAGGER and COLLISION are introduced without a staged learning path.
3. **No status glossary:** Burn, Rupture, Sinking, Corruzione and Stagger need clear in-context explanations and consistent icons/stack rules.
4. **No visual regression suite:** contract tests inspect source strings and browser tests check some geometry; there are no screenshot baselines or visual diff thresholds.
5. **No physical device QA:** Chromium viewport tests are not iPhone Safari, Android Chrome, touch latency, safe-area or GPU tests.
6. **No defeat-path browser test:** defeat, retry, party recovery and no-reward behaviour are not proven end-to-end.
7. **No full campaign E2E:** only first victory/reward/unlock is exercised; the second encounter is entered but the full campaign is not completed.
8. **No EGO end-to-end test:** resource generation, payment, overclock, corrosion and forced corrosion are not covered as a complete player journey.
9. **No performance CI budget:** renderer syntax is checked, but frame time, draw calls, memory, load time and GPU fallback are not.
10. **No localisation pipeline:** strings are hardcoded in English; language expansion will become expensive if deferred.
11. **CI maintenance:** GitHub Actions reported the Node 20 deprecation warning for current checkout/setup action versions. Update action versions deliberately and verify compatibility.

## KEEP — foundations worth preserving

- Versioned Gacha save with legacy migration, known-good backup and protection against overwriting a future schema.
- Deterministic seeded combat helpers and testable pure engine functions.
- Separate party storage and validation of owned character IDs.
- First-clear campaign rewards are idempotent; repeat wins do not duplicate rewards.
- The roster is data-driven and all ten summon IDs are represented in combat.
- Corruzione, EGO, Stagger, Burn, Rupture, Sinking, resonance and defense actions already have explicit engine tests.
- The shield rule that a hit beginning against an active shield does not trigger Stagger is an explicit test contract; do not “fix” it without a design decision.
- Other games' mechanics/assets/lore are kept out of this project's scope.

## Validation truth table

| Claim | Evidence | Verdict |
|---|---|---|
| Core logic and storage are tested | 91 Node tests in current suite | **PARTIAL PASS** |
| HTML/CSS contract is tested | 13 source/contract tests | **PARTIAL PASS** |
| Full-party mobile HUD works | Updated Playwright checks all THREAD/slot hit targets at 390×844 and 390×667 | **PASS IN CHROMIUM; PHYSICAL DEVICE NOT TESTED** |
| Clash portraits and BIT results can appear together | Source contract and browser assertion check simultaneous visible/active state | **PARTIAL; not visual proof** |
| WebGL renderer works on mobile | Campaign E2E disables WebGL; no device profiling | **NOT TESTED** |
| iPhone Safari works | No physical device run | **NOT TESTED** |
| Combat is balanced | Isolated THREAD/matchup diagnostics only; no full encounter simulation | **NOT PROVEN** |
| Game has a sustainable gacha loop | Current shard sources cap the slice below 60-pull pity; no Stardust sink | **FAIL** |
| Game is production art/audio ready | Placeholder art and no audio | **FAIL** |

## Recommended order of work

1. **Stabilise mobile planning** with three owned fighters, every slot/THREAD, target choices and Commit inside the viewport. Merge only with passing 390×844 and short-height Playwright tests; then physically test iPhone Safari.
2. **Lock combat behaviour** with full deterministic encounter simulation and measurable balance targets. Fix actual rule defects only when tests and design intent confirm them.
3. **Improve combat readability and pacing:** meaningful forecast, clear intent/targeting, reduced-motion support, automatic clash continuation with tap-to-skip, accessible dialogs and keyboard target selection.
4. **Repair the gacha loop:** truthful banner language, reachable pity, meaningful duplicate currency and repeatable shard source — only after the economy is explicitly designed.
5. **Prove character identity:** give weak roles a concrete team payoff and test compositions before adding more characters.
6. **Build production presentation:** character art, bespoke animation, VFX and audio. More post-processing is not a substitute for art direction.
7. **Expand campaign content** only after combat, economy and presentation pass their gates.
8. **Release hardening:** device matrix, renderer performance budgets, save recovery tests, localisation, analytics/privacy decisions and server authority before monetisation.

## Release gate

- [ ] Three-character mobile planning is fully tappable without page scrolling.
- [ ] iPhone Safari and Android Chrome are physically tested.
- [ ] Full encounter simulation has approved balance thresholds and passes them.
- [ ] Defeat, retry, EGO, status, save-recovery and full campaign paths pass browser tests.
- [ ] Gacha pity, rewards and duplicate currency form a coherent, reachable loop.
- [ ] Every roster role has a mechanically demonstrated reason to exist.
- [ ] Character art, animation, UI and audio share one approved production direction.
- [ ] Renderer meets measured performance budgets and survives context loss/fallback.
- [ ] Accessibility covers keyboard, focus, reduced motion, contrast and touch targets.
- [ ] Monetised progression, if introduced, is server-authoritative.

**Final judgement:** there is a good technical prototype underneath this, especially in save integrity and the testable combat engine. But it is not yet at premium gacha RPG quality. Close the mobile and combat-validation blockers before adding more content or visual effects.


## Addendum — verified fixes merged after the initial audit

This addendum supersedes the earlier status lines above where they conflict. The original findings remain useful as a record of what was broken and why it was prioritised.

| Finding | Latest change | Current status |
|---|---|---|
| Full-party mobile HUD | PR #31 compacted each ally row, restored readable THREAD labels, 44px targets, target strip and safe-area handling. Playwright checks hit targets at 390×844 and 390×667. | **FIXED IN PREVIEW.** Physical iPhone Safari / Android Chrome still untested. |
| Public preview mismatch | PRs #31, #33, #38 and #40 are merged into `preview/combat-pages`. | **DEPLOYMENT RUN 52108639653 PENDING AT AUDIT UPDATE.** Verify Pages before calling public URL current. |
| Forecast | PR #40 shows current BIT success chance, Corruzione, previewed resonance and THREAD description. | **PARTIALLY FIXED.** Expected damage, effective Clash Power and resistance/affinity preview remain missing. |
| Silent slot auto-fill | PR #40 removed automatic first-THREAD substitution. Commit is locked until every active slot has a THREAD and target. | **FIXED IN PREVIEW.** Longer encounters and defense-only plans still need more coverage. |
| COLLISION pacing | PR #38 auto-advances after 1.8s (900ms with reduced motion); tap/Continue and Escape can skip. E2E uses natural timers. | **FIXED IN PREVIEW.** Result dwell time still needs player testing. |
| False featured-banner claims | PR #33 changed the banner to a truthful single-pool prototype message and removed cross-banner pity claims. | **FIXED IN PREVIEW.** |
| Keyboard/accessibility | PR #38 adds Enter/Space target selection, focus styles, labelled clash dialog, focus containment/return and Escape-to-skip. PR #31 adds safe areas and 44px touch targets. | **PARTIALLY FIXED.** VoiceOver/TalkBack, contrast, text scaling and physical-device QA remain. |
| Reduced motion | PR #38 reduces combat waits, freezes procedural idle phase and haze motion. | **PARTIALLY FIXED.** Renderer still runs its frame loop; battery/performance must be profiled. |
| Browser timing | PR #38 removes the 10ms global timeout compression and interval-based auto-click. The E2E observes natural auto-advance. | **IMPROVED.** Campaign E2E still disables WebGL and fixes Math.random; renderer and varied RNG are not validated. |

**Current proven state:** 91 Node tests and 13 HTML contract tests pass. Both Playwright browser scenarios pass, including mobile geometry/hit targets, keyboard target selection, simultaneous clash portrait/result visibility, natural clash auto-advance, explicit slot completion and the first campaign reward path. The post-PR40 Pages deployment completed successfully.

**Still not proven:** physical mobile browsers, WebGL renderer on-device, full encounter balance, long campaign completion, defeat/retry, all EGO/status paths, sustainable economy, production art/audio and server-authoritative gacha integrity.


## Verification correction — 27 December 2026

The historical P2 item stating that no defeat-path browser test existed is superseded. The current browser.e2e.test.js contains a deterministic defeat journey that confirms no Star Shards are granted, no campaign clear is written, and a locked later encounter falls back to the first unlocked stage.

The latest verified code CI run (#52124234212, commit 72a695f6e23f539b1e1260b6f81cf14b1dcf0051) passed:
- 106 Node unit/integration tests;
- 18 HTML/UI contract tests;
- 1 deployment contract test;
- 5 Playwright browser E2E scenarios, including victory, defeat, two-tab summon integrity and panicked-enemy targeting.

The remaining browser gaps are full three-encounter campaign completion, a complete EGO player journey, UI-level save-recovery failure tests, and concurrent campaign-claim/summon coverage. Physical iOS/Android, assistive-technology and WebGL device profiling remain untested.

The CI workflows now have a separate maintenance correction in the review branch: current Node 24-compatible GitHub Actions versions replace the deprecated Node 20 action versions. This correction is not considered verified until its own PR checks and preview deployment pass.


## Verification correction — full campaign persistence (27 December 2026)

The full three-encounter campaign journey is now covered by a deterministic Playwright E2E test. It completes NULL SIGNAL, ECHOES IN STATIC and BROKEN KERNEL in one browser session and verifies all three first-clear rewards, ordered clear records and final currency persist across full-page encounter navigation. The test weakens enemies through a test-only fixture and does not validate balance.

Latest verified CI run: #52178696757 — 106 Node tests, 18 HTML/UI contract tests, 1 deployment contract test and 6 Playwright E2E tests passed. Remaining browser journey gaps: complete EGO use, UI-level save-recovery failures, UI repeat-clear idempotency and concurrent campaign reward versus summon. Physical iOS/Android, assistive-technology and on-device WebGL performance remain untested.


## Verification correction — EGO, replay and storage failure (27 December 2026)

The browser suite now covers normal EGO use from resource generation through cost payment, Corruzione, cinematic and return to planning; replaying a cleared encounter without another reward; and a victory where rejected storage writes result in SAVE BLOCKED with no reward granted.

Latest verified CI run: #52179702992 — 106 Node tests, 18 HTML/UI contract tests, 1 deployment contract test and 9 Playwright E2E tests passed. Remaining gaps: forced/rolled Corrosion and overclock EGO paths, UI recovery from a corrupt primary save using backup, cross-tab campaign reward versus summon, and physical-device/assistive-technology/WebGL performance QA.
