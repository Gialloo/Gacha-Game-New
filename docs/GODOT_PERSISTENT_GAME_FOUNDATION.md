# ASTRAL ATELIER — GODOT PERSISTENT GAME FOUNDATION

**Decision record:** 27 December 2026  
**Status:** DIRECTION APPROVED — IMPLEMENTATION NOT STARTED  
**Target:** Godot, mobile-first, persistent single-player gacha RPG  
**Reference prototype:** `Gialloo/Gacha-Game-New`, branch `preview/combat-pages`

---

## 1. Executive decision

Astral Atelier is to be developed as a **persistent mobile RPG in Godot**, not as a browser game to be wrapped or mechanically copied into another engine.

The existing web prototype remains a design and rules reference. It is not the production runtime, save format, networking architecture, or technical foundation of the Godot game.

The Godot project must be a clean implementation that carries forward validated design:
- the COLLISION combat identity and its vocabulary;
- THREAD = attack/ability;
- POWER = strength/value of the THREAD;
- BIT = variable binary component involved in resolution;
- PAYLOAD = effect carried by the THREAD;
- the roster and character-kit direction documented in the prototype;
- verified integrity fixes and test cases as behavioral requirements.

Do not silently port browser-specific implementation details or assume every prototype value is a final product decision.

## 2. Product target

### 2.1 Product definition

- **Genre:** persistent single-player character-collection RPG with turn-based/structured COLLISION combat.
- **Primary platform:** Android; iOS follows after mobile UX and device performance are proven.
- **Engine:** Godot 4.x, using GDScript unless a measured technical requirement justifies another language.
- **Presentation:** native mobile application; responsive layouts designed for touch first.
- **Persistence:** long-term player account/progression, roster, currencies, pity state, campaign progress and settings.
- **Online dependency:** the first playable development builds may run locally. A public F2P release with paid currency or monetized summons must use a server-authoritative service for ownership, premium currency, summon results and pity.

### 2.2 Core player loop

1. Earn or acquire summon resources.
2. Summon characters and expand the roster.
3. Build a team around character roles, kits and synergies.
4. Fight through campaign and repeatable challenges using COLLISION.
5. Earn progression materials and unlock new goals.
6. Improve characters and teams.
7. Return to harder or newly released content.

The loop must create reasons to use and develop different characters. A larger roster alone is not meaningful long-term progression.

### 2.3 Product constraints

- No pay-to-win advantage may be assumed as an acceptable design shortcut.
- Do not add currencies unless each has a clear source, sink, cap/overflow behavior and player-facing purpose.
- Do not add character levels, ascension, equipment, duplicates or stamina systems merely because other gacha RPGs have them. Each system must solve a demonstrated product problem.
- Do not lock core combat understanding behind rarity.
- Do not finalize summon rates, pity, prices or duplicate conversion as commercial policy until the complete economy has been modeled and approved.
- No live-service promise until content production, backend operations, QA and update cadence are credible.

## 3. Repository and project separation

### 3.1 Required separation

Keep these responsibilities distinct:

| Asset | Responsibility |
|---|---|
| `Gacha-Game-New` | Historical web prototype, behavioral reference and design documents |
| New Godot game repository | Production game project, GDScript, scenes, assets, tests and export configuration |
| `Gacha-Game-studio` | Optional studio tooling only; not the game's runtime or source of game rules |

Do not place Godot production code into the studio-tool repository. Do not let another game’s design data leak into Astral Atelier.

### 3.2 Repository decision

**Recommended:** create a dedicated repository named `Astral-Atelier` (or an explicitly approved final name) for the Godot project.

The repository should contain:
- `project.godot`;
- `scenes/`;
- `scripts/`;
- `data/`;
- `assets/`;
- `tests/`;
- `docs/`;
- `export_presets.cfg` only when actual export configuration is ready;
- CI scripts for headless validation and automated tests.

Do not create a placeholder production project and call it a port. The first commit should establish a runnable, testable Godot shell with a documented engine version and reproducible test command.

## 4. Proposed Godot architecture

Keep the first architecture modular, explicit and boring. Avoid a giant autoload singleton that owns every system.

### 4.1 Layers

1. **Presentation**
   - scenes, controls, animation, transitions, audio and accessibility;
   - reads state and emits player intent;
   - does not decide gacha outcomes, combat rules or reward ownership.

2. **Application / orchestration**
   - coordinates flows such as summon, team edit, battle start, battle result and save;
   - validates transitions and handles failure states.

3. **Domain systems**
   - combat/COLLISION;
   - roster and character progression;
   - gacha and pity;
   - campaign and encounter progression;
   - currencies and inventory;
   - reward rules.

4. **Data definitions**
   - stable character, THREAD, enemy, encounter, banner and item definitions;
   - versioned identifiers;
   - no player-owned mutable state inside shared definitions.

5. **Infrastructure**
   - local persistence;
   - backend API client;
   - analytics/telemetry only after privacy and product requirements are defined;
   - logging, crash reporting and backup/recovery.

### 4.2 Suggested project layout

```text
res://
  project.godot
  scenes/
    app/
    home/
    summon/
    roster/
    team/
    battle/
    campaign/
    settings/
  scripts/
    app/
    domain/
      combat/
      gacha/
      roster/
      progression/
      economy/
      campaign/
    application/
    infrastructure/
      save/
      network/
      logging/
    ui/
  data/
    characters/
    threads/
    enemies/
    encounters/
    banners/
    items/
  assets/
    characters/
    environments/
    ui/
    vfx/
    sfx/
    music/
  tests/
    unit/
    integration/
    fixtures/
  docs/
```

This is a proposed structure, not a requirement to create every directory in the first milestone.

### 4.3 Data-driven content

Character and encounter definitions should be data-driven and immutable at runtime. Use Godot Resources or validated JSON/CSV imports where they provide a real benefit.

Each character needs a stable ID independent of display name, portrait filename, rarity or roster position. The same applies to THREADs, enemies, items, banners and encounters.

Player-owned character instances must be separate from character definitions. A definition describes what a character is; an instance records what this player owns and has progressed.

Avoid using array positions as permanent IDs.

## 5. Persistence and account integrity

### 5.1 Local development save

The first Godot vertical slice may use a local save service. It must already be designed for schema evolution.

Minimum save envelope:
- schema version;
- save revision;
- player/profile identifier (local placeholder until account service exists);
- owned character instances;
- team presets;
- currencies and inventory;
- campaign progress and claim history;
- summon history and pity counters;
- settings;
- integrity/diagnostic metadata that does not pretend to provide security.

Required behaviors:
- validate before loading;
- preserve or explicitly migrate unknown fields where safe;
- write to a temporary file, verify the result, then rotate the previous valid save to backup;
- recover from a corrupted or incomplete primary save;
- never grant a reward if the save/transaction failed;
- never silently reset player progression;
- test interrupted writes, invalid data, old schema migration and backup recovery.

Encryption or obfuscation of a local file does **not** make local premium currency or summon outcomes secure.

### 5.2 Production authority

For a monetized persistent game, the backend must be authoritative for:
- player identity and account ownership;
- purchased currency and transaction receipts;
- summon requests, random result generation and pity counters;
- character ownership and duplicate conversion;
- premium currency spending;
- reward claims that can be exploited or repeated;
- event rankings or competitive results, if those features are introduced.

The client requests an action; the server validates cost and eligibility, performs the transaction atomically, records the result and returns the new state.

Do not ship real-money gacha on a client-authoritative economy.

### 5.3 Offline behavior

Offline access is a product decision, not an excuse to trust client-side premium transactions. Define which modes are available offline and how progress synchronizes before implementation. Never silently resolve conflicting saves by overwriting the newer or more valuable state.

## 6. Gacha and economy: baseline versus decisions

The web prototype contains the following implemented baseline:
- summon cost: 160 Shards per pull;
- multi: 10 pulls;
- Legendary: 1.2%;
- Epic: 9% cumulative including Legendary (7.8% Epic-only);
- Rare: 91%;
- Epic guarantee at 10 consecutive non-Epic pulls;
- Legendary guarantee at 60 consecutive non-Legendary pulls;
- Legendary resets both counters; Epic resets Epic pity while Legendary pity continues;
- duplicate conversion: 40 / 12 / 3 Stardust for Legendary / Epic / Rare.

**Classification: PROTOTYPE BASELINE — NOT APPROVED COMMERCIAL ECONOMY.**

These values must be re-audited before being treated as final. In particular:
- model expected pulls and worst-case pulls;
- model free currency earned per day/week and per campaign chapter;
- model paid currency separately from earned currency;
- model every Stardust source and sink;
- verify duplicate value against character progression requirements;
- define banner pool rules, rate-up rules, carry-over rules and guarantee wording;
- simulate long-term acquisition for free, low-spend and high-spend cohorts;
- test the effect of new character releases on roster pressure and power creep.

No new currency or sink should be implemented until the full economy has a source/sink table and simulation.

## 7. COLLISION migration rules

The combat design documents in the web prototype remain the reference. Rebuild the rules in a pure, deterministic domain layer before attaching animation or UI.

Requirements:
- combat resolution must be independent from scene nodes and frame timing;
- use explicit battle state and legal phase transitions;
- deterministic fixtures must be able to reproduce a result from a known seed and input sequence;
- UI forecasts must derive from the same rules as actual resolution;
- no hidden auto-assignment or silent plan completion;
- failed or invalid actions must not partially mutate battle state;
- all combat effects need tests for normal, boundary, invalid and stacked interactions;
- animation timing must never decide the combat result.

Keep the canonical vocabulary:
- **THREAD:** attack or ability;
- **POWER:** strength/value of the THREAD;
- **BIT:** variable binary component in the resolution;
- **PAYLOAD:** effect transported by the THREAD;
- **COLLISION:** the interaction/resolution between opposing THREADs.

Do not rename these concepts casually during implementation.

## 8. Production milestones and exit gates

Do not start with a full roster, campaign or monetization. Prove the foundation in narrow vertical slices.

### G0 — Product and technical foundation
Deliver:
- final project/repository identity;
- supported Godot version and rendering choice;
- Android target devices and minimum OS decision;
- resolution, aspect-ratio and safe-area rules;
- repository layout, naming rules and test command;
- product decisions separated from proposals.

**Exit gate:** a clean Godot project opens and runs on the target development machine; CI can validate it headlessly.

### G1 — Core app shell and persistence
Deliver:
- navigation shell;
- profile placeholder;
- versioned local save service;
- atomic write, backup and recovery;
- schema migration tests.

**Exit gate:** save/load/recovery tests pass, including simulated failed writes. No real economy yet.

### G2 — COLLISION vertical slice
Deliver:
- one complete player team and a small enemy encounter;
- deterministic combat domain model;
- phase validation and result calculation;
- readable mobile battle UI;
- forecast/resolution parity tests.

**Exit gate:** repeated seeded fixtures produce identical results; UI cannot bypass legal combat transitions.

### G3 — Character and roster loop
Deliver:
- character definitions and owned instances;
- roster view and team composition;
- a small, deliberately differentiated test roster;
- one meaningful progression path only after its purpose is proven.

**Exit gate:** players can explain why they would choose different characters and teams; no placeholder progression inflation.

### G4 — Gacha vertical slice
Deliver:
- summon UI and transparent rates;
- deterministic test RNG in automated tests;
- pity state and duplicate handling;
- transaction-safe currency spending;
- summon history and recovery behavior.

**Exit gate:** every edge case is tested; production authority is designed before any paid currency is enabled.

### G5 — Persistent progression and content
Deliver:
- campaign progression;
- reward sources and claim records;
- economy source/sink model;
- repeatable content with distinct purposes;
- retention goals that are not solely daily chores.

**Exit gate:** a modeled player journey demonstrates sustainable acquisition and progression without arbitrary grind.

### G6 — Backend and live-service readiness
Deliver:
- account service;
- authoritative summon and currency transactions;
- secure receipt validation if purchases are enabled;
- cloud save and conflict handling;
- operational logging, abuse controls, privacy and support procedures.

**Exit gate:** client tampering cannot mint premium currency, duplicate rewards or alter pity.

### G7 — Mobile QA and release candidate
Deliver:
- physical Android device QA;
- iOS QA before iOS release;
- performance/memory budgets;
- lifecycle, interruption and low-storage testing;
- accessibility, localization and store compliance;
- crash-free test cohort and rollback plan.

**Exit gate:** no unresolved P0/P1 defects, reproducible release build and verified recovery/transaction behavior.

## 9. Testing policy

Every domain system must be testable without rendering a scene.

Required test layers:
- **Unit:** formulas, pity, currency arithmetic, combat interactions and validators.
- **Integration:** save/load, summon transaction, battle completion and reward claim.
- **Migration:** old save versions to current schema.
- **Determinism:** fixed seeds and fixture-based combat outcomes.
- **UI automation:** navigation, touch targets, interrupted flows and error messages.
- **Device QA:** actual Android hardware, low memory, background/resume, rotation where supported, network loss and storage exhaustion.

A green editor run is not proof of correctness. A green headless suite is not proof of good mobile UX. Record each separately.

## 10. Scope controls and explicit non-goals

Until G2 and G3 pass, do not:
- produce a large character roster;
- build elaborate summon animations;
- add multiple currencies or several parallel upgrade systems;
- add PvP, co-op, guilds or competitive leaderboards;
- build live events and a seasonal calendar;
- add monetization or paid summon flows;
- optimize speculative systems before profiling.

These are not rejected forever. They are blocked until the core loop proves its value.

## 11. First implementation ticket

The first coding task is **not** to port the gacha or combat code.

Create a new, dedicated Godot repository and deliver a minimal project shell:
1. pinned Godot version and project settings;
2. one boot scene and navigation placeholder;
3. a minimal mobile-safe layout;
4. a headless validation/test command;
5. CI that opens/parses the project and runs the initial tests;
6. README with exact setup/run/test instructions;
7. no copied browser UI and no invented game content.

After that, implement the save service (G1) before adding player-facing economy.

## 12. Current status and decision log

| Item | Status |
|---|---|
| Persistent Godot direction | **APPROVED by Founder, 27 Dec 2026** |
| Browser prototype retained as reference | **APPROVED** |
| Dedicated Godot repository | **RECOMMENDED; creation pending** |
| Godot version and renderer | **PROPOSAL; validate against target hardware** |
| Local versioned save foundation | **REQUIRED** |
| Backend-authoritative paid economy | **REQUIRED before monetized release** |
| Prototype summon rates and costs | **REFERENCE ONLY; not final economy approval** |
| Currency sinks and progression costs | **OPEN — requires economy model** |
| Character progression systems | **OPEN — do not invent** |
| Full roster/content scale | **BLOCKED until vertical slice proves the loop** |
| Godot implementation | **NOT STARTED / NOT TESTED** |

---

## Final release judgement

The web prototype is a useful design reference with meaningful combat, planning, gacha and save-integrity work. It is not yet a persistent commercial RPG and it is not a Godot project.

The correct next move is a clean Godot foundation, followed by persistence and a deterministic COLLISION vertical slice. Economy, roster scale and monetization follow only when those foundations have passed their gates.

**Never report a milestone as PASS unless its exit gate has actually been run and its evidence recorded.**
