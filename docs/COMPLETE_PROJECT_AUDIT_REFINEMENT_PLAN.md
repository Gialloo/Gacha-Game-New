# ASTRAL ATELIER — Complete Project Audit & Refinement Plan

**Document type:** Strategic audit / design and engineering proposals only  
**Status:** REVIEW REQUIRED — NO IMPLEMENTATION AUTHORIZED  
**Audit baseline:** `main`, latest reviewed code commit `2851546043c775a156666da9f23ab333ce234813`, followed by documentation-only commit `288f67ff0a3c9f2f7796ec08cac9cbcd52cddc7f`  
**Scope:** `index.html`, `combat.html`, `combat-engine.js`, `combat-engine.test.js`, `README.md`, `docs/PACKET_COLLISION_REVERSE_DESIGN.md`, CI workflows.  
**Product ambition:** an original gacha RPG whose combat structure is deliberately close to Limbus Company, without copying proprietary artwork, characters, text, animations, or code.

---

## 0. Executive verdict

Astral Atelier is currently **two playable demonstrations, not yet one integrated game**:

1. A local browser gacha/summon screen with a small collection, currencies, pity counters and duplicate conversion.
2. A standalone Packet Collision combat lab with a fixed party, fixed enemy encounter and an increasingly substantial combat kernel.

The combat kernel is the strongest technical asset. It has a coherent vocabulary and meaningful pieces of the intended combat model. The gacha screen is a working summon simulator. The missing product layer is the connection between them, the repeatable game loop, content architecture, and proof that different character builds create different strategic experiences.

**Overall status: prototype — not production-ready, not a complete gacha RPG, and not yet demonstrated to have Limbus-level combat fidelity.**

The next phase should not be a content sprint or a visual polish sprint. It should close the highest-risk integration and rules gaps, establish a reproducible validation method, and prove that the combat loop is enjoyable and strategically expressive.

### Audit confidence

- **High confidence:** static code structure, fixed party/encounter, save integration status, implemented engine functions, test scope and documentation mismatches.
- **Medium confidence:** likely UX and maintainability risks inferred from the current structure.
- **Not established:** actual mobile usability, fun, difficulty curve, balance, performance on target devices, player retention, and full mechanical parity. These require hands-on playtests and reference-by-reference validation.

---

## 1. Product definition and design guardrails

### KEEP

- **Astral Atelier** as the game/product identity.
- **Packet Collision** as the combat identity and terminology: THREAD, POWER, BIT, PAYLOAD, COLLISION, CORRUZIONE.
- Original characters, world, writing, visual identity, and assets.
- The explicit ambition to reproduce the *combat structure and decision density* of the reference rather than reducing it to a generic turn-based RPG.
- The current combat kernel as the foundation to audit and extend rather than automatically rewrite.

### IMPROVE

Write a short, binding product definition before implementation:

> Astral Atelier is an original character-collection RPG whose primary differentiator is a highly tactical, Limbus-inspired clash/coin combat system. Collection, team construction, encounters, rewards and character progression must all feed that combat identity.

Define the intended first playable product loop:

**Acquire → Build a team → Prepare → Fight → Earn → Improve → Fight a harder/different encounter → Repeat.**

Each link must exist in the game and be testable. A summon result that cannot enter the party is not yet a useful RPG acquisition. A victory that grants no persistent reward is not yet progression.

### BLOCKER — Scope must be explicit

The current repository is a small browser prototype. Decide and document whether the next target is:
- a browser vertical slice that proves the core game loop, or
- the foundation of a larger mobile-first product.

Do not mix release ambitions with prototype assumptions. The immediate recommendation is a **browser vertical slice**, with architecture that does not prevent later mobile packaging.

### POSSIBLE DOWNGRADE — Avoid generic simplification

Do not replace COLLISION with a simple power comparison, remove BIT-level outcomes, flatten EGO/Corruzione into generic mana, or make character kits interchangeable merely to ship faster. Simplify presentation or content volume before simplifying the combat identity.

---

## 2. P0 — Integrate the gacha, roster and combat

**Priority: BLOCKER. First implementation gate after approval.**

### Current evidence

- `index.html` stores the summon state under `astral-atelier-save-v1`.
- The summon page has ten collectible companions, three rarities, Star Shards, Stardust, pity counters and duplicate conversion.
- `combat.html` hardcodes the playable party as LUNA, MIRA and PIPPIN and hardcodes three enemies.
- `combat.html` contains no `localStorage` access, no reference to `astral-atelier-save-v1`, and no roster import. The README says combat reads the existing browser save for compatibility, but the current combat page does not perform that read. This is a documentation/code mismatch as well as a missing integration.
- The combat party does not change when the player summons a different companion.

### Required proposal

Create a single, versioned save/data contract shared by the summon page and combat page. Do not let the combat page directly depend on incidental DOM state from the gacha page.

Minimum data concepts:
- owned character IDs and duplicate counts;
- persistent currencies;
- pity state and free-wish state;
- selected party IDs and party order;
- character progression fields, even if some are initially locked or unused;
- save schema version and safe migration/default handling.

Combat should load the selected party from owned characters. If the save is absent or invalid, provide a clear first-run/default-state flow rather than silently pretending the roster is connected.

### Acceptance criteria

- Summoning a character makes that character available in party selection.
- An unowned character cannot be selected.
- Party composition and order persist across reloads.
- A character's combat kit is resolved from that character's data, not from a fixed party array.
- Combat never overwrites summon state accidentally.
- A malformed/old save recovers safely and predictably.
- A test proves that changing the roster changes the actual units and THREADs entering combat.

**Do not expand the character count until this gate passes.**

---

## 3. P1 — Close combat-engine integrity and fidelity gaps

**Priority: BLOCKER. Protect the current core; do not add mechanics indiscriminately.**

### 3.1 Rules specification

Create a source-linked rules matrix. For every rule, record:
- reference behaviour;
- Astral Atelier interpretation;
- exact timing (Turn Start, planning, collision exchange, attack, on-hit, Turn End);
- data inputs and outputs;
- edge cases;
- test fixture;
- status: KEEP / IMPLEMENTED / PARTIAL / MISSING / TEST REQUIRED.

Do not use the phrase “Limbus-level parity” based on a general resemblance. Each system must pass its own rules and fixture gate.

### 3.2 Known incomplete systems

| System | Current status | Required next action |
|---|---|---|
| COLLISION / BIT | Core exists; parity not proven | Validate all tie, exhausted-BIT, Unbreakable, Excision and retaliation cases against references |
| Damage formula | Static core exists; dynamic effects incomplete | Add source-linked fixtures for each modifier and ordering rule |
| Status catalogue | Only a small live subset has specific behaviour | Specify and implement statuses individually, including stacking, decay and interactions |
| Tremor | README claims representation; full Tremor behaviour is not present in the engine | Correct README now; design exact mechanic before implementation |
| MEMORY | README lists MEMORY, but no corresponding engine status implementation is evident | Clarify whether this is a real mechanic, a UI label, or stale documentation |
| Corruzione / mental state | Basic mapping and selected states exist | Validate exact trigger timing, recovery, identity-specific modifiers and edge cases |
| EGO / Overclock | First-pass flow exists | Validate resource timing, cancellation/refund, selection limits, passives and character variants |
| Guard / Evade / Counter / Offset | Prototype implementations exist | Build a timing matrix and complete integration tests |
| Resonance | Basic and Absolute calculations exist | Verify ordering, chain qualification, bonuses and actual effect on combat |
| Stagger | Thresholds and recovery exist | Validate shield interactions, multiple thresholds, duration, recovery and all damage modifiers |
| Focused Encounters / parts | Missing | Design after general encounter rules are stable |
| Enemy AI | Random THREAD selection and simplified targeting | Replace arbitrary selection with explicit encounter behaviour and intent rules |

### 3.3 Critical code-level risk: planning input during resolution

The page changes `phase` to `RESOLVING` and disables several buttons, but the delegated click handlers for dashboard slots, skills, targets and ally field still call selection/assignment functions. Those functions do not consistently reject input outside `PLANNING`.

Because turn resolution is asynchronous, this leaves a path for the player to mutate selection or the planned action array while the resolution sequence is running.

**Required fix proposal:** make phase validation authoritative inside every state-mutating action function, not merely a visual disabled state. Lock planning inputs for the full resolution and restore them only when the next planning phase begins.

**Acceptance test:** while COLLISION animation and turn resolution are active, attempts to select slots, THREADs, targets, defense actions, undo or reset must not mutate battle state.

### 3.4 Determinism and reproducibility

The engine accepts injectable random functions and includes a seeded PRNG helper, but the browser combat page currently uses `Math.random()` directly. A bug found in a full battle therefore cannot be reliably replayed from a seed.

**Required proposal:** every encounter run should accept and retain a seed. Log the seed and relevant action sequence. Use it for speed rolls, enemy choices, BIT rolls, targeting and other random decisions. This is for testing and debugging; it does not mean every production battle must expose its seed to the player.

### Acceptance criteria for P1

- Each implemented combat rule has a source-linked specification and deterministic tests.
- No known rule is described as complete while its timing or edge cases remain unverified.
- A full multi-turn battle can be replayed from a seed.
- No player input can mutate a resolving turn.
- Full-turn integration tests cover collisions, one-sided attacks, defenses, statuses, EGO, Stagger, defeat and victory.
- The combat kernel remains separable from presentation code.

---

## 4. P2 — Prove strategic depth before producing lots of characters

**Priority: TEST REQUIRED.**

The project has three playable allies in the combat page, but the summon collection contains ten companions. These are not yet a set of ten playable, mechanically differentiated characters.

### Required vertical-slice proof

Build a small, deliberately chosen playable roster rather than a large catalogue. Each included character must have:
- a clear combat role and identity;
- a distinctive set of THREADs;
- at least one meaningful interaction with another character or team mechanic;
- a reason to choose them over an alternative;
- clear strengths, weaknesses and encounter matchups.

Create at least three deliberately different team archetypes using the same underlying combat rules. The player should be able to explain why they selected a composition and what tactical plan it enables.

### Required playtest questions

- Does COLLISION create anticipation and meaningful decisions, or does it feel like watching repeated dice rolls?
- Can the player influence outcomes through team building, targeting, speed, defensive choices and resource planning?
- Are BIT outcomes readable and understandable?
- Does Corruzione create a meaningful risk/reward decision?
- Are EGO actions memorable and worth their resource/cost consequences?
- Can two different teams win through different strategies?
- Does the enemy telegraph enough information for a fair decision without making the encounter trivial?

### Acceptance criteria

- Three viable team archetypes are demonstrated.
- Each character in the vertical slice has a distinct gameplay contribution.
- No single character is mandatory for every composition.
- Encounter results and player decisions are recorded in structured playtest notes.
- Balance changes are supported by observed data, not intuition alone.

**POSSIBLE DOWNGRADE:** do not add more rarity tiers, duplicate power systems, equipment layers or extra combat currencies before the core team-building choices are proven.

---

## 5. P3 — Turn the combat lab into a repeatable RPG loop

**Priority: BLOCKER for an RPG vertical slice.**

### Current limitations

- The combat page launches a single hardcoded encounter.
- Victory and defeat end the session; the instruction is to refresh to restart.
- No persistent combat reward is connected to the gacha save.
- Stardust has no spending sink.
- Star Shards have a starting amount but no repeatable earn loop.
- There is no stage selection, campaign progression, encounter unlock structure or persistent player goal.
- Duplicate conversion exists, but duplicate value has no demonstrated long-term purpose.

### Required proposal

Create a small progression loop with a clear beginning, middle and repeat:
1. Choose an available encounter.
2. Select a party from owned characters.
3. Fight.
4. Receive a defined reward on victory (and a clear outcome on defeat).
5. Spend or use rewards for a meaningful improvement or future summon.
6. Unlock a new encounter or a new strategic challenge.

Keep the first version narrow. A few encounters with distinct mechanics are more valuable than a long list of identical battles.

### Economy requirements

Before changing numbers, define:
- every currency's purpose;
- every source;
- every sink;
- expected earning rate;
- expected cost;
- what happens when the player cannot progress;
- how duplicates contribute without becoming mandatory power.

Stardust must have a real, understandable use or be removed from the visible economy until one exists. Do not introduce paid currency or monetization as a substitute for an unproven progression loop.

### Acceptance criteria

- A player can complete multiple encounters without refreshing the page.
- Victories grant persistent rewards.
- Rewards can be spent on a meaningful progression action.
- A new encounter or goal becomes available through play.
- The player can identify what they are working toward after a battle.
- Save/reload preserves the entire progression loop.

---

## 6. P4 — Content architecture and encounter design

**Priority: IMPROVE after P0–P3 foundations.**

### Current maintainability risk

Character definitions, enemy definitions, THREADs, EGO variants, and encounter setup are embedded in the combat page. This is acceptable for a small lab but will become costly when characters and encounters multiply.

### Proposal

Move toward validated data definitions for:
- characters and their combat stats;
- THREADs and BIT payloads;
- EGO and corrosion variants;
- enemy units and AI profiles;
- encounter formations, slot rules and win conditions;
- status definitions and timing.

Keep the combat engine responsible for rules, not for knowing the identity of every character or enemy. Keep the UI responsible for presentation and player input, not for inventing battle rules.

### Encounter progression

Start with:
- a basic general encounter;
- an encounter that teaches a defensive mechanic;
- an encounter that tests status interactions;
- a boss encounter with a clear phase or part-based mechanic.

Focused Encounters and destructible parts should be designed as a deliberate extension, not bolted into the current fixed encounter.

### Acceptance criteria

- A new character can be added primarily through data, not by editing the turn resolver.
- A new encounter can be configured without copying the combat page.
- Data validation catches missing IDs, invalid BIT arrays, unknown status IDs, invalid targets and impossible costs.
- The same engine runs ally and enemy THREADs consistently.

---

## 7. P5 — UX, visual identity and mobile validation

**Priority: TEST REQUIRED first; production polish later.**

### KEEP

- The current dark astral visual direction as a prototype foundation.
- The separate COLLISION overlay as a clear focal moment.
- Visible enemy intentions and combat log as useful readability tools.

### IMPROVE

- Replace procedural placeholder portraits with original character art only after character identities and kits are stable.
- Establish visual hierarchy for planning, enemy intent, target selection, resource costs and action resolution.
- Add meaningful BIT, hit, stagger, defense and EGO feedback.
- Add accessibility options for motion, contrast, text size and combat feedback.
- Make the action controls work comfortably on narrow screens and touch devices.

### TEST REQUIRED

No mobile-ready claim should be made until the complete flow is tested on actual target devices and browsers. Desktop responsive previews are not a substitute for touch testing.

Required QA matrix:
- narrow phone portrait;
- large phone portrait;
- phone landscape;
- tablet;
- desktop;
- keyboard-only navigation where applicable;
- touch targets, scroll behaviour, modal behaviour and text legibility.

### POSSIBLE DOWNGRADE

Do not spend heavily on premium animation, elaborate cinematic sequences or a large art catalogue while the party, encounter, progression and core rules are still unstable. Use clean, readable temporary presentation until the vertical slice is proven.

---

## 8. P6 — QA, CI and documentation integrity

**Priority: BLOCKER before declaring a milestone complete.**

### Current test position

The repository has a Node test suite with 56 reported passing tests. This is useful coverage of selected deterministic engine functions. It is not proof of a correct full battle or usable UI.

The browser-page test extracts the module script, checks that it parses, and checks for required UI element IDs. It does not execute the full page in a real browser, simulate a player, or validate the complete DOM/event lifecycle.

The combat test workflow's `push` path filter includes `combat.html`, but its `pull_request` path filter does not. A PR that changes only the combat page may therefore miss the combat test workflow.

### Required test layers

1. **Unit tests:** formulas, individual rule helpers, status operations, resource operations.
2. **Integration tests:** complete turn sequences, collisions plus damage, defenses plus target resolution, status timing, EGO costs and Stagger.
3. **Browser tests:** real DOM, event delegation, modal flow, state transitions and page reload.
4. **Save tests:** first run, valid save, malformed save, old schema migration, roster and party persistence.
5. **Device tests:** touch, layout, performance and mobile browser behaviour.
6. **Balance tests:** encounter win rates, action choices, team composition diversity and dominant strategies.

### Documentation corrections required

- README says combat reads the existing browser save, but current `combat.html` has no save access. Update the README to describe the actual standalone state until integration is implemented.
- README lists MEMORY and Tremor as represented. The current engine has no dedicated MEMORY or Tremor rules; generic status hooks do not count as implementing those mechanics. Correct the wording.
- The reverse-design document contains historical status snapshots that conflict with later implementation sections. Add a prominent current-state summary and label historical sections as snapshots, or consolidate them.
- Keep a single authoritative implementation-status table. Every row must have code evidence, tests and a clear completion definition.
- Never count a passing CI run as a gameplay validation result.

### Acceptance criteria

- PR workflow runs when `combat.html` changes.
- A browser end-to-end suite covers the core flow.
- Save migration and persistence tests exist.
- The README matches actual behaviour.
- The audit/status document can be trusted without reconciling contradictory historical sections manually.

---

## 9. Ordered refinement roadmap

| Gate | Focus | Must be true before moving on |
|---|---|---|
| G0 | Product definition and baseline | Scope, target vertical slice and non-negotiable combat identity approved |
| G1 | Gacha ↔ roster ↔ party integration | Owned characters can be selected and actually enter combat; save is safe |
| G2 | Combat integrity | Rules matrix, phase locking, deterministic replay and full-turn tests pass |
| G3 | Strategic proof | Three distinct viable team archetypes and meaningful player decisions demonstrated |
| G4 | RPG loop | Multiple encounters, persistent rewards, progression and currency sinks work |
| G5 | Data and encounter architecture | Characters, THREADs, enemies and encounters are data-driven and validated |
| G6 | UX and presentation | Original art direction and mobile interaction validated on real devices |
| G7 | Release readiness | Performance, accessibility, browser/device QA, save resilience and release checks pass |

**Do not run these gates as parallel feature sprints.** G1 and G2 are the immediate priorities. G3 is the proof that the game is worth expanding. G4 turns that proof into a repeatable game. G5–G7 scale and polish it.

---

## 10. Explicit KEEP / IMPROVE / BLOCKER / TEST REQUIRED / POSSIBLE DOWNGRADE register

### KEEP
- Packet Collision vocabulary and core identity.
- Existing deterministic combat kernel and its unit tests.
- Original IP, characters and assets.
- Gacha pity and duplicate-conversion prototype as a testable baseline.
- Visible enemy intent, speed ordering and COLLISION presentation.

### IMPROVE
- Data-driven character, THREAD, EGO, enemy and encounter definitions.
- Save schema and progression architecture.
- Enemy AI and encounter variety.
- Status/EGO/defense rule completeness.
- UI separation, responsive layout and accessibility.
- README and reverse-design status consistency.

### BLOCKER
- Gacha roster is not connected to the combat party.
- Combat uses a hardcoded party and hardcoded encounter.
- No repeatable battle reward/progression loop.
- Planning state can be mutated through delegated inputs during asynchronous resolution.
- Full combat parity and complete turn integration are not established.
- No browser end-to-end or real-device validation.

### TEST REQUIRED
- Full-turn combat edge cases.
- Status timing and interactions.
- EGO resource/corruption timing and cancellation.
- Target rechecks, defenses and Offset.
- Party save/load and migration.
- Mobile touch and layout.
- Balance and team archetype viability.

### POSSIBLE DOWNGRADE — explicitly avoid
- Replacing COLLISION with a generic power check.
- Flattening BITs into a single damage roll.
- Making all characters share interchangeable kits.
- Expanding roster size before party integration.
- Adding multiple new progression currencies before the economy has a proven loop.
- Premium animation/art expansion before combat and progression are validated.
- Declaring “complete” based on unit tests or successful deployment alone.

---

## 11. Recommended next development ticket (proposal only)

**Ticket:** G1 — Connect collection ownership to a persistent selectable combat party.

**Objective:** make the summon result matter in actual gameplay without changing the combat rules or redesigning the gacha.

**Scope proposal:**
1. Define and document the save schema.
2. Read and validate owned character IDs in combat.
3. Add party selection from owned characters.
4. Resolve combat stats and THREAD definitions from character data.
5. Persist selected party safely.
6. Add tests for ownership, selection, reload, malformed saves and actual party composition.
7. Update README only after the integration is real.

**Out of scope:** new characters, new status effects, monetization, new currencies, combat rebalancing, premium art, animations, and any change to the original `index.html` summon flow beyond the minimum approved save contract.

**Definition of done:** summon → own → select → enter battle → finish encounter → reload → selected party and ownership remain correct. The selected character must genuinely determine the THREADs and combat values used.

---

## 12. Instructions for the implementation agent

This document is an audit and proposal. It is **not permission to implement all sections**.

Before coding:
1. Review this plan and identify contradictions with the current branch.
2. Propose a small technical design for G1 only.
3. List exact files to change and explain why each is necessary.
4. Confirm that `index.html` and the summon/pity behaviour will remain unchanged unless the Founder explicitly approves a specific change.
5. Define tests and rollback risks before implementation.
6. Wait for explicit approval of the G1 design.

Do not implement G2–G7 in the same pass. Do not add content to make the prototype look larger. Do not report a system as complete without code evidence, tests and a clear acceptance result.

---

## 13. Audit source map

Primary repository files reviewed:
- `index.html` — summon pool, currencies, pity, duplicate conversion and browser save.
- `combat.html` — hardcoded party/enemies, planning UI, enemy planning, asynchronous resolution and event handlers.
- `combat-engine.js` — COLLISION, BITs, damage, status helpers, mental states, EGO, slot growth, targeting, resonance and Stagger.
- `combat-engine.test.js` — deterministic engine tests and limited page-script smoke checks.
- `README.md` — product and feature claims.
- `docs/PACKET_COLLISION_REVERSE_DESIGN.md` — reverse-design notes and historical implementation snapshots.
- `.github/workflows/combat-tests.yml` — automated test trigger configuration.
- `.github/workflows/pages.yml` — GitHub Pages deployment.

**Final audit status: REVIEW REQUIRED. No source code was changed as part of this document.**
