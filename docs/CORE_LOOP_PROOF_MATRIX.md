# Astral Atelier — Core Loop Proof Matrix

**Status:** Design/QA proposal; no runtime rules or economy values changed  
**Baseline:** `preview/combat-pages`, commit `7f0dde1069912dfbf96a4b00313f55fe7de53baf`  
**Purpose:** Turn the remaining broad refinement goals into small, repeatable experiments with explicit evidence and stop conditions.

---

## 1. What is already proven

The following are already covered by the current nine-scenario Playwright suite and must not be re-labelled as missing:

- mobile portrait summon → owned party → THREAD planning;
- first victory reward and next-encounter unlock;
- defeat with no reward or unlock;
- two-tab summon-state preservation;
- panicked-enemy targeting without a turn softlock;
- full three-encounter first-clear progression;
- normal EGO resource/payment/Corruzione/cinematic flow;
- repeat-clear reward idempotency;
- rejected save write blocks victory reward.

The 106 Node, 18 HTML/UI contract, 1 deployment contract and 9 E2E checks passed in CI run #52179939408. The isolated preview deploy passed in run #52180262172. This is a verified browser prototype baseline, not a physical-device or production certification.

## 2. Remaining reliability tests

| ID | Test | Setup | Expected invariant | Status |
|---|---|---|---|---|
| R-10 | Corrupt primary + valid backup | Seed invalid primary and valid backup, open Gacha UI | Recover visibly from backup; preserve currency, pity, free wish and ownership; never overwrite the only valid copy during recovery | TEST REQUIRED |
| R-11 | Campaign reward vs summon cross-tab race | Two tabs share one save; trigger a first-clear reward and a summon concurrently | Final balance, ownership, pity, free wish and clear record equal one valid serial ordering; no lost or duplicated reward | TEST REQUIRED |
| R-12 | Forced Corrosion EGO branch | Build a deterministic state that forces the relevant Corrosion branch | Correct forced target/effect; no invalid manual target; costs and Corruzione applied exactly once | TEST REQUIRED |
| R-13 | Rolled Corrosion EGO branch | Fixed seeds covering both outcomes | Outcome matches seeded resolution; UI log and state agree | TEST REQUIRED |
| R-14 | Overclock EGO branch | Deterministic setup satisfying overclock preconditions and one failing precondition | Valid activation only; exact cost, action order, and terminal state; no softlock | TEST REQUIRED |

### Reliability acceptance

- Tests must run through the player-facing page where a UI exists, not solely through isolated helper functions.
- Each concurrency test must verify the complete final save object, not just the displayed currency.
- Each failure test must assert that the player is not shown a success/reward that was not persisted.
- Every test must record the commit SHA and workflow run.

Do not reopen already-passing journeys unless a later code change regresses them.

---

## 3. Combat proof — move from isolated mechanics to full encounters

### Current evidence boundary

The deterministic combat diagnostics cover:

- every normal THREAD across five Corruzione checkpoints;
- BIT=1 frequency and mean POWER;
- ordered first-normal-THREAD matchups across the ten-character catalog;
- win/loss/stalemate rates and mean COLLISION exchanges.

This is useful diagnostic coverage. It is not a full encounter simulator: it does not model turn orchestration, enemy intent selection, party-level resource economy, EGO timing over multiple turns, player decision quality, or campaign rewards.

**Do not change combat values based on the diagnostic matrix alone.**

### Experiment C-1 — Role hypothesis matrix

The catalog currently labels the following roles. The team combinations below are hypotheses to test, not approved archetypes or claims that the current kits already synergize.

| Test team | Composition | Hypothesis to test | Failure signal |
|---|---|---|---|
| Tempo | Orin + Kip + Nix | Speed and evasive options can create a different action/defense priority from a raw damage team | Team only wins because of stat advantage; speed/evade decisions do not alter outcomes |
| Sustain/defense | Pippin + Fern + Mira | Defensive stability and status pressure can trade speed for survival and controlled attrition | Guard/status actions are always inferior to attacking, or the team cannot finish within reasonable encounter length |
| Pressure | Sol + Luna + Fern | Burn/Rupture and finisher pressure can reward target sequencing | Status application has no measurable payoff, or Luna/Fern compete for the same job without a reason to choose |
| Risk/EGO | Vesper + Mira + Orin | Corruzione and EGO timing can create a high-risk/high-payoff plan | Vesper is either always unsafe or always optimal; EGO is either never worth its cost or mandatory |

Do not force all four teams to have equal win rates. Their tactical decisions should differ, and their strengths should depend on encounter pressure.

### Experiment C-2 — Controlled encounter matrix

Use the current campaign encounters first:

1. NULL SIGNAL — Drone.
2. ECHOES IN STATIC — Drone + Wisp.
3. BROKEN KERNEL — Drone + Wisp + Kernel.

For each team hypothesis:

- run the same encounter and the same deterministic seed set;
- preserve enemy intent and action-selection inputs;
- repeat across enough seeds to separate deterministic edge cases from ordinary variance;
- record win/loss, turns, remaining HP, THREAD choices, COLLISION outcomes, BIT breaks, Guard/Evade/Counter use, EGO use, affinity reserves, Corruzione changes and Stagger events;
- include a baseline/control team using the same encounter and seed set.

The existing full-campaign E2E uses a test-only weak-enemy fixture to isolate progression and save integrity. It must not be used as combat-balance evidence.

### Experiment C-3 — Player comprehension

After deterministic tests, run short observed sessions with players who have not been taught the full rules.

Ask them to explain, in their own words:

- why they chose a particular THREAD;
- why they targeted that enemy;
- why they used or held a defensive action;
- why they used or held EGO;
- what caused the outcome of a COLLISION.

Record misreads and hesitation points. A player choosing correctly by guessing is not proof of readable rules.

### Combat acceptance

A combat archetype is proven only when:

1. its intended decision pattern appears in actual play;
2. it has at least one encounter where its trade-off matters;
3. it is not strictly dominated by another team across all current encounters;
4. its outcomes are explainable from visible rules;
5. the conclusion survives multiple deterministic seeds and observed play.

If the teams feel identical, refine the existing kits or encounter pressure before adding new status effects or characters.

---

## 4. Economy proof — no unapproved numbers

### Current prototype facts

- Starting supply: 3,200 Star Shards.
- Summon cost: 160 Star Shards.
- One free wish.
- Three current first-clear rewards of 160 Star Shards each.
- The initial 3,200 shards fund 20 paid pulls; the three first clears add 3 more paid pulls. The free wish is separate: 23 shard-funded pulls plus one free wish, assuming all three first clears.
- The Legendary guarantee is at 60 pulls.
- Duplicate conversion produces Stardust.
- Repeat campaign clears currently provide no reward.
- A meaningful Stardust sink has not yet been demonstrated.

These are prototype parameters, not an approved live-service economy.

### Economy questions that must be answered before tuning

| Question | Required evidence |
|---|---|
| How often should a player earn a summon? | Expected rewards by session length and play frequency |
| How long should the 60-pull guarantee take? | Time-to-guarantee model for low, median and high engagement |
| What is Stardust for? | One useful sink, cost, acquisition rate and duplicate fairness analysis |
| What does a player improve between chapters? | A persistent choice with a visible tactical consequence |
| Can a player progress without duplicates? | A complete free progression path and viable non-duplicate baseline |
| What happens after first clears? | A repeatable activity that is valuable without becoming a chore |
| Is the economy resilient to bad luck? | Distribution analysis, not only average expected pulls |

### Economy decision gate

Before changing a single rate or cost, write a model with:

- source/sink ledger for every currency;
- expected earnings by session and week;
- summon probability and pity simulation;
- duplicate conversion and spending;
- progression costs and time-to-goal;
- new-player and returning-player cases;
- minimum, median and maximum plausible progression.

If Stardust has no approved purpose, hide or defer its sink rather than inventing a low-value shop. Do not introduce a second currency to solve a problem caused by the first.

---

## 5. Return-loop proof

The three-encounter campaign currently proves sequential unlock and reward persistence. It does not yet prove that the player wants to return after the initial slice.

The next vertical-slice design should connect:

**Acquire → Build → Prepare → Fight → Earn → Improve → New tactical challenge.**

The missing proof is the **Improve** step. It must produce a choice that changes a later tactical decision. It must not be merely a larger number, a duplicate requirement, or a cosmetic reward presented as power progression.

### Required before implementation

- Define one permanent improvement axis.
- Explain why the improvement is interesting for more than one character.
- Show at least two viable choices with different tactical consequences.
- Confirm that a player can earn the improvement through normal play.
- Model its economy cost before assigning a value.
- Test that the next encounter makes the choice perceptible without making one option mandatory.

No new equipment layer, relic system, skill tree, stamina, login chore, PvP, co-op or paid progression is authorized by this proposal.

---

## 6. Mobile and accessibility proof

Browser viewport E2E at 390×844 is useful but is not physical-device QA.

Required device record:

| Target | Required checks |
|---|---|
| iPhone Safari | Portrait/landscape, safe areas, touch targets, interrupted/resumed tab, storage |
| Android Chrome | Same checks plus low-memory/background behaviour |
| Tablet | Scaling, layout density, touch/keyboard coexistence |
| Desktop | Keyboard navigation, focus, renderer fallback |
| Assistive technology | Labels, reading order, focus management, reduced motion |

Record device model, OS/browser version, build/commit, test steps, screenshots/video where appropriate, defects, and retest result.

**POSSIBLE DOWNGRADE:** if performance is weak, reduce post-processing, shadow quality, render scale, fog and decorative animation before reducing combat readability or COLLISION feedback.

---

## 7. Recommended execution order

| Order | Work | Exit condition |
|---|---|---|
| 1 | R-10 corrupt-save recovery UI | Backup recovery is visible, safe and end-to-end tested |
| 2 | R-11 mixed cross-tab transaction | Reward and summon produce one valid serializable final state |
| 3 | R-12–R-14 advanced EGO | Forced, rolled and overclock branches have deterministic browser coverage |
| 4 | C-1–C-3 combat proof | Team plans differ, encounters test trade-offs, players understand outcomes |
| 5 | Economy model | Every persistent currency has a purpose and a modeled source/sink |
| 6 | Return-loop proposal | One meaningful improvement choice is demonstrated on paper before implementation |
| 7 | Physical mobile/accessibility QA | Evidence recorded on actual supported devices |
| 8 | Godot G0 | Dedicated repository, pinned engine, runnable shell and CI exist |

### Stop conditions

Stop adding content when:

- a test is failing for a known integrity issue;
- a role has no measurable reason to exist;
- an economy value has no source/sink model;
- an improvement is just a stat increase;
- a proposed mechanic duplicates an existing rule without a meaningful payoff.

---

## 8. Final decision

**KEEP:** current nine passing player journeys, deterministic COLLISION engine, ten-character catalog, three-encounter campaign, save protections and isolated preview deployment.

**IMPROVE:** full-encounter diagnostics, role differentiation, enemy tactical identity, Stardust purpose, the permanent improvement loop, tutorials and presentation.

**BLOCKER:** sustainable economy/return-loop proof and dedicated Godot production repository.

**TEST REQUIRED:** corrupt-save UI recovery, campaign-reward/summon cross-tab race, advanced EGO branches, full-encounter balance, player comprehension, physical device and assistive-technology QA.

**POSSIBLE DOWNGRADE:** more characters, status effects, currencies, progression layers or monetization before the current loop demonstrates strategic and economic value.

This matrix is a test and design plan. It does not silently approve any new gameplay system or change any current rule.
