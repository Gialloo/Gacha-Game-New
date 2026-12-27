# PACKET COLLISION — Combat Reverse Design
**Status:** design baseline for the combat rebuild  
**Reference:** Limbus Company combat loop (mechanical and interaction reference)  
**Project:** Astral Atelier / PACKET COLLISION  
**Scope lock:** combat.html only. The original Gacha page index.html must remain untouched.

## 1. Product decision

PACKET COLLISION is to reproduce the combat experience and rules architecture of Limbus Company as closely as practical: turn structure, skill-slot planning, speed ordering, targeting/interception, clashes, coin resolution, one-sided attacks, defense actions, stagger, resources, and E.G.O. The project keeps its own names, fiction, characters, illustrations, sound, animation assets, and code. No Limbus artwork, sprites, audio, text, characters, or proprietary source code are to be copied.

This is not a loose inspiration pass. Any deviation from the reference mechanics must be documented as an explicit PACKET COLLISION rule, not silently introduced for implementation convenience.

## 2. Canonical vocabulary mapping

| Limbus concept | PACKET COLLISION |
|---|---|
| Skill | THREAD |
| Skill Power | POWER |
| Coin | BIT |
| Coin effect | PAYLOAD |
| Clash | COLLISION |
| Sanity (SP) | CORRUZIONE |
| E.G.O | EGO |
| Sin resources / affinities | PACKET affinities (own names and set) |

**Important:** CORRUZIONE is the Sanity analogue, not a direct inversion of the previous prototype's arbitrary percentage. The approved PACKET COLLISION mapping deliberately reverses the displayed direction: higher CORRUZIONE means a lower Heads probability (more BIT=0); lower CORRUZIONE means a higher Heads probability (more BIT=1). This preserves the user's explicit CORRUZIONE convention while retaining the same probability curve as Sanity.

## 3. Battle lifecycle

1. **Turn Start**
   - Refresh each living unit's available action slots according to encounter rules.
   - Roll Speed independently for every unit from its inclusive Speed range.
   - Order actions by Speed, with deterministic tie-breaking (deployment order for allies; encounter-defined rule for enemies).
   - Apply turn-start effects and determine valid targets.
2. **Planning**
   - Show every ally's available THREAD slots on a persistent skill dashboard.
   - Player assigns a THREAD to each available slot and can change assignments before committing.
   - Player can redirect/intercept enemy actions only when the relevant Speed/targeting rules permit it.
   - Defense actions are selected from the unit portrait/slot interaction and replace the applicable action slot; they are not ordinary attacks.
   - Display target lines, predicted clashes, speed values, and skill power ranges before resolution.
3. **Resolution**
   - Resolve queued actions in Speed order.
   - Re-evaluate targets at the appropriate targeting check; do not assume the initial target is immutable.
   - Pair opposing actions into COLLISIONs when targeting conditions are met.
   - Resolve unopposed actions as one-sided attacks.
   - Apply on-use, clash-start, clash-win/loss, on-hit, and after-attack effects at their correct timing.
4. **Turn End**
   - Resolve turn-end status effects, stagger recovery/threshold changes, deaths, and encounter conditions.
   - Start the next turn if neither side has met its victory condition.

## 4. Unit model

Every combat unit needs, at minimum:
- HP and maximum HP.
- Speed range and current rolled Speed.
- Offense Level and Defense Level (or explicitly documented equivalents).
- Damage-type resistances (Slash / Pierce / Blunt analogue).
- Affinity resistances (PACKET affinity analogue).
- Stagger threshold and stagger state.
- CORRUZIONE value and current Heads probability.
- Status effects and passives.
- Deployment order, action slots, and current target/intent.

A unit may have multiple action slots. Slot count is encounter- and unit-dependent; it must not be hard-coded to one action per unit.

## 5. THREAD model

A THREAD is an action definition, not merely a button. It contains:
- Skill category (Attack / Defense / EGO).
- Base POWER.
- BIT count and each BIT's coin-power modifier.
- Damage type and affinity.
- Offense/Defense Level modifier.
- Targeting rule and valid target set.
- PAYLOAD triggers and effects (On Use, Clash Start, Clash Win, Clash Lose, On Hit, After Attack, etc.).
- Resource generation/cost.
- Special coin flags where required (e.g. unbreakable coin behaviour).

BITs are resolved in their authored order. A BIT's Heads/Tails result modifies the THREAD's power according to that BIT's coin-power value; the result of a prior BIT must feed into subsequent skill resolution. Heads is not universally beneficial: a BIT may have a negative coin modifier or different Heads/Tails PAYLOADs.

## 6. CORRUZIONE / Sanity analogue

Use the Limbus probability model as the reference:
- Reference Sanity ranges from -45 to +45, with a 50% Heads chance at 0 and a 5%–95% clamp.
- PACKET COLLISION expresses the inverse as CORRUZIONE from 0 to 100: 0 Corruzione = 95% BIT=1; 50 = 50%; 100 = 5% BIT=1.
- Therefore HeadsChance = clamp(95 - (Corruzione * 0.9), 5, 95).
- This is intentional and canonically approved: higher Corruzione means greater risk of BIT=0.

The previous prototype's 100 - corruption formula is retained as the equivalent linear mapping when clamped to 5%–95%; it is not rejected. What must be rejected is any implementation that treats high Corruzione as increasing BIT=1 probability. Corruzione changes probabilities; it does not itself roll or predetermine a BIT.

## 7. COLLISION rules

A COLLISION is a contest between two opposing THREADs:
- Each side begins with its THREAD's authored BIT sequence.
- At each clash exchange, both THREADs flip **all currently uncracked BITs**; each BIT contributes its Heads/Tails modifier to that THREAD's total COLLISION POWER, alongside base POWER and applicable modifiers.
- Compare the two total results. The lower total loses its **front/next BIT**; the higher total keeps all its remaining BITs.
- On a tie, neither side loses a BIT; both sides repeat the exchange with their current BIT sets. Do not remove a BIT from both sides on a tie.
- Repeat until one side has no ordinary BITs left (or the encounter's verified stalemate limit is reached).
- The winner then performs the one-sided attack using its surviving BITs. Those BITs are rolled again for attack resolution; clash flips are not reused as the damage rolls.
- A normal lost THREAD is cancelled. Special BIT types (such as unbreakable BITs) may survive a lost COLLISION and resolve according to their explicit rule.
- The reference describes a high stalemate cap (99 exchanges); implement a data-driven cap only after confirming current live behaviour and define the stalemate result explicitly.

The previous prototype's per-single-BIT comparison, arbitrary 12-round cap, simultaneous BIT loss on ties, and invented damage based on half the remaining BIT count are rejected.

## 8. Targeting and interception

- Speed is rolled at Turn Start, not during action resolution.
- Faster units act earlier and can redirect/intercept an enemy action when the reference targeting conditions permit.
- General encounters can grow ally action slots over successive turns in deployment order; this is a core dashboard progression rule, not a fixed one-action-per-unit loop.
- Default targeting and slot selection must be represented explicitly.
- A COLLISION is not automatically created merely because two units selected each other in the planning UI; it depends on the action order and target checks.
- Show the current target line and indicate whether an action is interceptable.

## 9. Defense actions

Implement the distinct defensive action families rather than treating every action as an attack:
- **Guard:** defensive value and damage mitigation.
- **Evade:** evade check/resolution and repeat interaction as defined by the reference.
- **Counter:** retaliatory action with its own targeting and timing.
- **Clashable defense:** where supported, it can enter a COLLISION; its win/loss effects differ from an attack THREAD.

Defense actions must be selectable from the unit's dashboard/portrait, replace the relevant slot as in the reference flow, and be undoable during planning.

## 10. Damage, resistances, and stagger

- Damage is resolved per surviving BIT, with each BIT's own coin result and PAYLOAD.
- Damage type and affinity resistances modify damage independently.
- Offense/Defense Level disparity modifies clash power and damage using a diminishing-return model; it is not replaced by a flat arbitrary multiplier.
- Stagger threshold is a threshold system, not a countdown timer that automatically causes a lost action on the next turn.
- When a unit crosses its threshold, it enters Stagger; the corresponding damage vulnerability and action consequences follow the reference rules.
- The staggered state and its recovery/threshold changes must be implemented from the reference encounter rules, not as a generic one-turn skip.
- Stagger recovery and multiple thresholds must be data-driven.

## 11. Affinity resources and EGO

- THREADs generate affinity resources according to their affinity and use rules.
- Resonance is derived from the ordered chain of selected affinities, not simply from the total number of actions used.
- EGO has an explicit resource cost, skill power, BIT sequence, damage type, affinity, targeting, and PAYLOAD.
- EGO selection is part of the same planning/resolution flow, with its own presentation and costs.
- EGO CORROSION is a defined state/behaviour tied to the CORRUZIONE model and EGO rules. It must not be triggered by an arbitrary threshold formula invented for the prototype.

## 12. UI / presentation requirements

The combat screen must be composed around the same functional hierarchy:
1. Main battlefield with opposing formations and visible character silhouettes/poses.
2. Enemy intent / action indicators and targeting lines.
3. Persistent ally skill dashboard, ordered by Speed.
4. Distinct selectable THREAD cards/slots with BIT count, affinity, POWER, and target affordances.
5. Turn / phase / resource HUD.
6. COLLISION presentation that clearly shows both combatants, current power, BIT-by-BIT outcomes, cracked BITs, and the winner's remaining attack.
7. Damage, stagger, status, and PAYLOAD feedback at the affected unit.
8. EGO activation as a distinct high-impact presentation.

The UI must remain usable at mobile widths. Desktop layout must not be achieved by shrinking a desktop-only panel into a phone screen.

## 13. Rejected implementation from the first prototype

The following are explicitly rejected:
- Three allies vs three enemies as a permanent fixed architecture.
- One action per living unit as a universal rule.
- One skill picker detached from the skill-slot dashboard.
- Random target assignment as a substitute for targeting rules.
- Clash values that do not sum all current BIT contributions for each exchange.
- Arbitrary clash round caps and simultaneous BIT loss on ties.
- Invented damage = POWER + half remaining BITs.
- Treating all status effects as simple counters with generic end-turn damage.
- Treating stagger as a generic one-turn skip.
- EGO corruption as an arbitrary high-percentage self-attack.
- Cosmetic overlays that do not correspond to actual combat state.

## 14. Implementation gates

**Gate A — Mechanics specification:** verify exact current rules for clash tie handling, coin order, targeting re-checks, defense actions, and stagger against current in-game behaviour.  
**Gate B — Engine:** implement state-driven battle data and deterministic test fixtures for speed, targeting, clash, coin loss, one-sided attack, and stagger.  
**Gate C — Dashboard:** implement planning, slots, target assignment, interception, and undoable defense actions.  
**Gate D — Presentation:** battlefield composition, original character art/poses, clash camera, coin reveal, damage reactions, and EGO presentation.  
**Gate E — Validation:** test complete turns at desktop and mobile widths; verify Gacha page remains byte-for-byte unchanged.

No gate is considered complete based on JavaScript syntax validation alone.

## 15. Reference reading

- Limbus Company Wiki — Battles / Speed / turn order: https://limbuscompany.wiki.gg/wiki/Battles
- Limbus Company Wiki — Clash: https://limbuscompany.wiki.gg/wiki/Clash
- Limbus Company Wiki — Skills and Coins: https://limbuscompany.wiki.gg/wiki/Skills
- Prydwen — Combat mechanics (coins, clashes, Sanity, resistances): https://www.prydwen.gg/limbus-company/guides/combat-mechanics
- Prydwen — Advanced combat mechanics (defenses): https://www.prydwen.gg/limbus-company/guides/advanced-combat-mechanics

These are research references, not permission to copy protected assets or text.

## 16. Verified mechanics addendum — 26 Dec 2026

This addendum supersedes any ambiguous shorthand above.

### 16.1 COLLISION exchange sequence

The current combat reference describes each exchange as follows:
1. Roll every currently uncracked BIT on both THREADs.
2. Calculate each side's exchange POWER from its THREAD base POWER plus the coin-power contribution of the rolled BITs and applicable modifiers.
3. Higher exchange POWER wins; the losing side cracks one eligible BIT (normally its first remaining BIT).
4. Re-run the exchange with the remaining BITs. A tie removes no BIT and the exchange is repeated.
5. When one side has no usable BITs left, the winner proceeds to the one-sided attack phase with its surviving BITs.

The one-sided attack is a fresh attack resolution; COLLISION exchange rolls are not reused as the damage rolls. Unbreakable BITs require their own state and cannot be treated as ordinary breakable BITs. Their full current behaviour, including the cracked-coin attack exception, remains a dedicated implementation requirement rather than being approximated as a normal BIT.

References: current Limbus Company Wiki combat/clash pages and the current clash calculator:
- https://limbuscompany.wiki.gg/wiki/Clash
- https://limbuscompany.wiki.gg/wiki/Battles
- https://www.limbuscompany.tools/clash-lab

### 16.2 CORRUZIONE probability

The inverse display mapping is retained:
- CORRUZIONE 0 → 95% BIT=1
- CORRUZIONE 50 → 50% BIT=1
- CORRUZIONE 100 → 5% BIT=1

Formula: `BIT1Chance = clamp(95 - CORRUZIONE × 0.9, 5, 95)`.

This is a PACKET COLLISION terminology inversion of Limbus Sanity, not a change to the underlying linear probability range.

### 16.3 Confirmed system relationships

- Speed is rolled at Turn Start and orders action resolution; it is not rolled at the moment an action is executed.
- Skill definitions need Base POWER, BIT count and per-BIT Coin Power, damage type, affinity, and effect timing.
- A winning COLLISION does not itself deal the damage. It earns the surviving THREAD the one-sided attack phase.
- Affinity resources are generated by using affinity-bearing THREADs and spent by EGO.
- Sanity/CORRUZIONE affects coin outcomes; it is not a pre-generated fixed BIT result.

### 16.4 Not yet complete / must not be faked

The following cannot be declared complete from the current browser prototype:
- full targeting re-check and interception rules across multiple slots;
- all defence variants (Guard, Evade, Counter, clashable variants, Offset);
- unbreakable and excision BIT edge cases;
- full status effect timing and stacking;
- damage calculation with offense/defense levels, physical and affinity resistance, and per-BIT damage;
- Stagger levels, recovery, and threshold transitions;
- complete EGO cost, Sanity loss, corrosion and resistance changes;
- multi-slot growth and full encounter-specific enemy slot behaviour.

These require separate deterministic fixtures and end-to-end turn tests before the corresponding implementation gate can pass.


## 17. Implementation status — 26 Dec 2026

A first integrated combat-screen rebuild has now been pushed to `combat.html`. It replaces the prior portrait-card layout with a battlefield, enemy/ally formations, a speed-sorted skill dashboard, selectable THREADs, target assignment, a COLLISION overlay, affinity resource HUD, and a combat log. The page imports the shared `combat-engine.js` module.

A deterministic Node test suite is included in `combat-engine.test.js`, with `package.json` and `.github/workflows/combat-tests.yml` intended to run it in GitHub Actions.

**This is an integrated playable prototype, not feature parity or a completed Limbus-equivalent system.** The current UI/turn loop is still simplified. In particular:
- the dashboard slot growth is a small encounter demo, not the complete encounter-specific slot allocation rules;
- enemy AI, target re-checks, interception and multi-slot targeting are simplified;
- Guard exists only as a basic shield placeholder; Evade, Counter, clashable variants and Offset are not implemented;
- status effects, physical/affinity damage scaling, level modifiers and stagger recovery are incomplete;
- EGO costs are demonstrated, but EGO Sanity/CORROSION and the full EGO rules are not implemented;
- unbreakable/excision BIT interactions are not complete;
- damage calculation is a prototype approximation and must not be presented as verified Limbus parity.

The test suite currently targets the deterministic combat kernel only. It does not validate the full browser UI or end-to-end turn loop. A successful Pages deployment also does not imply combat correctness.

### Current external reference checks

The latest reference review confirms:
- Clash resolution uses skill power and coin cracking; the winner proceeds to the one-sided attack phase with surviving coins.
- Speed is rolled at Turn Start and orders actions; faster units can intercept in applicable situations.
- General encounters can grow ally skill slots over successive turns.
- Defense skills are distinct Guard / Evade / Counter actions, with clashable Guard and Counter variants and Offset conditions.
- Stagger has threshold levels and changes damage vulnerability; it is not a generic one-turn skip.
- EGO consumes affinity resources and Sanity, with the Sanity cost timing relevant to coin rolls.

References:
- https://limbuscompany.wiki.gg/wiki/Battles
- https://limbuscompany.wiki.gg/wiki/Skills
- https://limbuscompany.wiki.gg/wiki/Stagger
- https://www.prydwen.gg/limbus-company/guides/combat-mechanics

Do not mark the combat rebuild as complete until these missing systems are implemented and browser-tested at desktop and mobile widths, and the original `index.html` is confirmed unchanged.


## 18. Combat implementation pass — 26 Dec 2026

The integrated combat prototype and shared kernel have received a further implementation pass.

### Implemented in code
- BIT probability uses the inverse CORRUZIONE scale (0–100), mapped to the 5–95% range.
- COLLISION resolves repeated power comparisons, cracks the losing side's BITs, and handles ordinary, Unbreakable, and Excision BIT state.
- Unbreakable BITs that crack remain available for the post-hit retaliation at fixed Coin Power 1; Excision BITs can destroy them.
- One-sided attacks resolve each remaining BIT in sequence, with cumulative coin power.
- Damage is applied per BIT, including physical and affinity resistance inputs, shield absorption, and configured stagger thresholds.
- Turn SPEED is rolled and ally/enemy actions now share one speed-sorted resolution queue.
- The dashboard supports THREAD selection, target assignment, GUARD, EVADE, COUNTER and basic OFFSET handling.
- EGO resource payment and Corruzione cost are wired into the action flow.
- BIT payloads can attach data-driven status stacks; status tick effects are configurable rather than hardcoding unverified status behaviour.
- The combat-page module is included in CI syntax checks.

### Verification
- The Node test suite covers probability bounds, speed ordering, COLLISION, ties, Unbreakable/Excision BITs, Guard shield, Evade checks, status stacking, EGO payment, and cumulative coin power.
- CI also extracts and parses the browser module script and checks required UI controls.
- This remains automated code verification, not a browser/device playtest.

### Remaining blockers before claiming Limbus-level parity
- Complete enemy targeting and multi-slot interception/retargeting, including part-based targeting and focused encounter rules.
- Exact Guard/Evade/Counter/Offset timing edge cases and clashable defense variants.
- Full Sanity/CORRUZIONE gain/loss triggers, Panic/Corrosion states, and EGO-specific corrosion behaviour.
- Full status catalogue, per-status trigger/decay rules, and status-specific coin/damage modifiers.
- Exact offense/defense level damage scaling, damage adders, crits, physical and affinity resistance tiers, and stagger recovery/threshold shifting.
- Sin resonance, resource generation conditions, EGO costs and effects by skill.
- Enemy multi-slot growth and encounter-specific skill-slot rules.
- A real browser end-to-end pass on desktop and mobile, plus substantial original character art, poses, hit reactions, attack animation, EGO cinematics, and combat camera direction.

The current implementation is therefore an expanded playable prototype and a much more testable base, not a finished Limbus-equivalent combat system. Do not mark the project complete until the blockers above are addressed and verified.

Reference pages consulted:
- https://limbuscompany.wiki.gg/wiki/Coins
- https://limbuscompany.wiki.gg/wiki/Skills
- https://limbuscompany.wiki.gg/wiki/Sanity
- https://limbuscompany.wiki.gg/wiki/Combat
- https://limbuscompany.wiki.gg/wiki/Stagger
- https://www.prydwen.gg/limbus-company/guides/combat-mechanics


## 19. Combat implementation pass — 26 Dec 2026 (extended)

This pass moves the prototype closer to the requested Limbus-style encounter flow. It is still an original implementation with original names, UI assets and EGO variants.

### Implemented and covered by automated tests

**Encounter flow and skill slots**
- Player skills now target an individual enemy skill slot rather than only an enemy unit.
- A faster allied Attack can intercept an enemy slot and initiate COLLISION; a slower action resolves after the enemy action as a one-sided attack.
- Targets are rechecked if their selected unit dies before the action resolves.
- Enemy actions are generated per slot, with a second enemy slot added by the prototype's encounter growth rule.
- Player extra slots rotate by deployment order, with a per-unit cap and 12-slot dashboard ceiling.
- Enemy target selection distributes incoming actions and prefers the slowest available ally.

**Clashable and defensive skills**
- Standard GUARD, EVADE and COUNTER.
- GUARD/EVADE can OFFSET a paired attack when both actions still target each other.
- COUNTER triggers after the incoming attack and is not incorrectly treated as an ordinary clash.
- POWER GUARD can enter COLLISION: winning raises the target's next Stagger Threshold by the guard's final clash power; losing reduces the incoming attack's final power by that value.
- CLASH COUNTER enters COLLISION and performs its counterattack if it wins.
- When multiple defensive slots target the same incoming enemy slot, the resolver selects one according to the implemented priority and consumes the other defensive assignments.

**Corruzione, Panic and EGO**
- Clash wins and losses update Corruzione using configurable per-unit factors; current prototype defaults are +10 SP on a one-exchange win (Corruzione -10), and -5 SP on a one-exchange loss (Corruzione +5), with clash-count scaling.
- Corruzione 0–100 maps to the Limbus-style -45 to +45 SP range for BIT head probability.
- Low Morale is detected at the -30 SP threshold; Panic at -45 SP.
- Panic blocks actions for one turn and recovers to 0 SP at the next Turn Start when Panic Recovery is enabled.
- EGO corrosion chance uses post-cost SP bands: 0%, 25%, 75%, and 100%.
- Three original EGO corrosion variants are configured. Corrosion skills use indiscriminate random targets, including allies.
- At Turn Start, a unit at -45 SP with a configured Corrosion EGO is forced into one turn of Corrosion; without one, it Panics.
- EGO resource payment occurs before the clash; Corruzione cost and corrosion roll occur after clash resolution and before the winning attack's BIT rolls.

**Status, damage and stagger**
- RUPTURE triggers fixed damage per hit and consumes Count.
- BURN deals Potency damage at Turn End and loses Count.
- SINKING reduces Sanity by increasing inverse CORRUZIONE on hit and consumes Count.
- Fixed status damage bypasses physical/affinity resistance but still interacts with Shield.
- Custom and multiple stagger thresholds are respected; a hit while Shield is present does not trigger Stagger.
- Stagger lasts through the remainder of the current turn and the following turn; Stagger level controls the prototype's physical damage vulnerability.
- Actual threshold markers and Corruzione are displayed in the combat HUD.

**Resonance and regression coverage**
- Standard and Absolute Resonance are calculated from the selected skill sequence and feed the prototype's Offense Level bonus.
- CI tests cover collision, Unbreakable/Excision, defensive actions, target rechecks, multi-slot growth, resonance, EGO timing/corrosion, status triggers, stagger thresholds/duration, Panic and the browser module's initialization.
- At this checkpoint the test file contained 46 automated tests; section 20 records the current 51-test suite. The CI run for commit `6e309b83487f3e8e0aba2b710d81ab7bd314285a` completed successfully.

### Remaining blockers — do not mark complete

- **BLOCKER:** Full damage formula parity is not established. Offense/Defense level scaling, damage bonuses, crits, physical/affinity resistance edge cases and fixed-damage exceptions still need a source-by-source implementation and fixtures.
- **BLOCKER:** Full status catalogue and exact timing/stacking are not implemented. Current live statuses are only BURN, RUPTURE and SINKING; Tremor, Bleed, Charge, Poise, Rupture modifiers, status interactions and the rest of the library remain.
- **BLOCKER:** Low Morale currently displays a state but does not apply identity-specific Low Morale effects or Panic profiles.
- **BLOCKER:** EGO Passives, EGO grade/equipment management, Overclock, multiple EGO selection per turn, EGO resource refund/cancel and the complete EGO menu/slot replacement flow remain.
- **BLOCKER:** Corrosion variants are first-pass original data, not a fully balanced library of character-specific EGO corrosion skills, targeting rules, passives and animations.
- **BLOCKER:** Focused encounters, abnormality body parts, part HP/destruction, weighted slots, part targeting and encounter-specific retargeting are not implemented.
- **BLOCKER:** Enemy skill selection, slot growth, targeting and passive behaviours are still simplified; the current AI is not encounter-complete.
- **BLOCKER:** No real browser end-to-end playtest or mobile-device test has been completed. The CI browser check is a syntax/runtime smoke test with a minimal DOM, not a substitute for desktop/mobile QA.
- **BLOCKER:** Visual presentation is still prototype-grade. Original character art, sprites, attack/defense poses, coin animations, clash camera, hit reactions, stagger animations, EGO cinematics, audio and accessibility feedback remain.
- **BLOCKER:** Android/iOS packaging, performance profiling and release validation remain future work.

### Fidelity notes and source references
The current model follows the documented Sanity head chance formula, post-EGO corrosion chance bands, Turn Start Panic/Corrosion behaviour, and the general-encounter speed/interception model. Unit-specific Sanity factors and Panic profiles can vary in the reference game; the prototype exposes configurable factors but does not yet reproduce every Identity's unique configuration.

References:
- https://limbuscompany.wiki.gg/wiki/Clash
- https://limbuscompany.wiki.gg/wiki/Sanity
- https://limbuscompany.wiki.gg/wiki/Corrosion
- https://limbuscompany.wiki.gg/wiki/Battles
- https://limbuscompany.wiki.gg/wiki/Overclock
- https://limbuscompany.wiki.gg/wiki/Stagger
- https://limbuscompany.wiki.gg/wiki/Burn
- https://limbuscompany.wiki.gg/wiki/Rupture
- https://limbuscompany.wiki.gg/wiki/Sinking

Status: expanded playable prototype; **NOT COMPLETE / NOT Limbus-level parity**.


## 20. Per-coin damage formula pass — 26 Dec 2026

The previous simplified damage calculation has been replaced with a source-derived static/dynamic modifier model. This is a material correction: Clash Power no longer gets incorrectly added to attack damage.

### Implemented
- Each BIT's final Coin Roll is used independently to calculate damage.
- Static modifier components are added: physical damage-type resistance, Sin-affinity resistance, Offense/Defense Level advantage, Critical Hit modifier, and Clash Count (+3% per exchange).
- Resistance conversion follows the nonlinear scale: x0 gives -50%; values below x1 use (x-1)/2; values at or above x1 use x-1, clamped to x0–x2.
- Stagger replaces the physical resistance modifier with +1 / +1.5 / +2 for Stagger / Stagger+ / Stagger++.
- Offense/Defense damage advantage uses (Offense Level - Defense Level) / (absolute difference + 25).
- Critical hits have a +20% static modifier when a BIT is explicitly marked critical.
- Static and dynamic modifiers multiply separately; final damage is floored and cannot fall below 1 or 5% of the Coin Roll.
- Dynamic modifier and attack-adder hooks are exposed for later status/passive/skill effects.
- A defender using Evade or Power Guard contributes that Defense Skill's Defense Level to the damage calculation.
- Clash Power remains a separate mechanic: only the higher-Level skill receives +1 per 3 Level difference; this bonus does not increase Coin Roll damage.
- A losing Power Guard subtracts its final power from the incoming Coin Roll before damage calculation.

### Verification
- 51 automated tests currently pass, including resistance conversion, Offense/Defense diminishing returns, Stagger multipliers, Clash Count, critical modifier, minimum damage, and browser combat initialization.
- CI test run: https://github.com/Gialloo/Gacha-Game-New/actions/runs/52007372323
- Pages deploy for combat commit `79eb92285695b30978d88531a20ffbf025aef27a` completed successfully: https://github.com/Gialloo/Gacha-Game-New/actions/runs/52007372336

### Still incomplete
- Dynamic modifier catalogue (all statuses, passives, gifts, skill conditionals).
- Poise/critical chance generation, crit count, and all critical-specific modifiers.
- Attack Adders / Attack HP Adders and skill-specific bonus damage.
- Focused Encounter Part Defense Level, Part HP, Part destruction and part-specific resistances.
- Full per-Identity damage and defense passives, and the complete enemy resistance/status data.
- Observation Level remains intentionally omitted because the current reference formula reports it as zero in combat.

Reference:
- https://limbuscompany.wiki.gg/wiki/Damage_Formula
- https://limbuscompany.wiki.gg/wiki/Damage
- https://limbuscompany.wiki.gg/wiki/Defense_Level

Status remains **NOT COMPLETE**. The static damage core is implemented; full dynamic combat parity and production QA are not.


## 21. EGO Overclock pass — 26 Dec 2026

A first Overclock implementation is now connected to the planning UI.

### Implemented
- An EGO can be selected and toggled into Overclock before target-slot assignment.
- Overclock uses the EGO's original Corrosion skill variant and charges 1.5× affinity resources and 1.5× Corruzione cost (rounded up).
- **Stable Overclock:** if resources are available, the Corrosion skill remains player-directed and can target/intercept an enemy skill slot.
- **Unstable Overclock:** if resources are insufficient at selection or resolution, the skill becomes indiscriminate, selects a random living unit from either side, and the resource pool may go negative.
- A Stable Overclock is rechecked at action resolution. If earlier actions have consumed its resources, it degrades to Unstable rather than silently spending an affordable amount.
- Overclock does not roll an additional EGO Corrosion chance; it already uses the Corrosion skill variant.
- Normal EGO Awakening still uses the post-cost Corrosion chance bands. Reaching -45 SP can still force full-turn Corrosion at the next Turn Start.

### Verification
- 56 automated tests currently pass, including Overclock resource depletion, no double Corrosion roll, the Overclock UI contract, and browser module initialization.
- CI test run: https://github.com/Gialloo/Gacha-Game-New/actions/runs/52007856739

### Remaining EGO blockers
- Full EGO selection/slot replacement, EGO resource generation by exact skill use timing, Overclock cancellation/refund edge cases, and EGO Passives.
- Full library of original character-specific Corrosion skills and their unique targeting rules, passives, and animation.
- No EGO cinematic, art or audio has been produced yet.

Status: Overclock prototype connected; full EGO system parity remains incomplete.


## 17. Interaction implementation update — 27 Dec 2026

The planning interaction is implemented as a direct drag-to-intent flow:
- Each living enemy action slot renders its own visible intent card, including THREAD name, rolled Speed, and declared target.
- Each ally THREAD card is a draggable action. Dragging it onto a specific enemy intent assigns that ally slot to intercept that exact enemy action; the assigned opposing slot is stored as targetSlotId.
- A living enemy without an active THREAD exposes an unopposed drop target.
- Mouse, pen, and touch use the same Pointer Events path. The destination intent highlights while dragging; a floating card follows the pointer.
- Keyboard users can focus and activate each enemy intent. The existing click/slot workflow remains available as an alternative.
- After a drag assignment, the next drag defaults to the next unassigned ally slot. Explicitly selecting a filled slot still allows replacing its action.
- Interrupted pointer gestures clean up their ghost and highlight state.

Responsive presentation update:
- Portrait mobile uses a naturally scrollable page with a sticky battlefield. Enemy intent cards remain visible while the player scrolls to the ally THREAD deck.
- Short landscape viewports use a separate two-column battlefield/command layout.
- Narrow viewports retain the original 2D character art and do not initialize the optional WebGL renderer; the renderer is desktop-only.
- Desktop THREAD cards and slot controls have larger minimum dimensions and readable labels at laptop widths.

Validation now includes a Playwright pointer-drag from an ally THREAD card to a specific enemy intent, checks that the exact opposing THREAD is reflected in the forecast and ally slot, and viewport checks at 390×844 portrait, 844×390 landscape, and 1280×800 desktop. This validates the planning interaction and layout geometry, not physical-device performance or full equivalence of every Limbus mechanic.


## 20. First-turn usability pass — 27 Dec 2026

The combat dashboard now includes a collapsed, accessible **HOW TO PLAY · QUICK GUIDE**. It explains:
- direct THREAD-to-enemy-intent drag planning and the meaning of an unopposed target;
- the tap-based fallback sequence and the requirement to fill every active ally slot;
- the core COLLISION exchange loop and the winner's surviving-BIT attack;
- Undo, Reset and the available defense actions;
- touch, mouse and keyboard interaction.

The guide is intentionally collapsed so it does not consume battlefield or command-deck space by default. It describes only the current prototype behaviour; it does not claim complete Limbus Company parity.
