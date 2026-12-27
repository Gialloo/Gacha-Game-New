# Full Playable Roster — Implementation Specification

Status: IMPLEMENTED IN ISOLATED PREVIEW / PARTIAL VALIDATION
Branch: `preview/combat-pages`
Scope: make all ten summonable Astral Atelier companions playable in Packet Collision.

## Product decision

All ten characters in the existing summon pool must have complete combat data and be selectable for the player's party. No summon result may be a collection-only character. The initial implementation keeps the existing ten identities, rarities, summon rates, pity, duplicate conversion, and currency rules.

## IP / originality boundary

Packet Collision may retain its established high-level combat grammar: multi-BIT THREADs, repeated COLLISION exchanges, surviving-BIT attacks, speed/interception, defense actions, status interactions, EGO resource costs, and Corruzione-driven BIT odds. Character names, visual designs, biographies, dialogue, exact skill names, exact skill effects, and authored kits must remain original to Astral Atelier. Do not copy Limbus Company character expression or individual skill/identity kits.

## Roster architecture

Create a single data-driven character catalog consumed by both party selection and combat. Each entry must define:
- stable character ID matching the existing gacha save IDs;
- display name, title, rarity, role, affinity, HP, speed range, offense, defense, resistances;
- three normal THREADs and one EGO THREAD;
- every THREAD's rank, type, affinity, base POWER, ordered BITs, coin POWER, descriptions, and supported payloads;
- EGO affinity cost and Corruzione cost;
- deterministic, testable passive hooks only where the current engine can support them without introducing unverified rules.

The current three kits (Luna, Mira, Pippin) are the compatibility baseline, not a reason to leave the other seven as clones. Preserve their existing useful identities while normalizing them into the catalog.

## Ten playable identities and tactical roles

| Character | Rarity | Combat identity | Core gameplay |
|---|---|---|---|
| Luna | Legendary | Precision finisher | Mark a priority target with Rupture, then cash in with a high-impact multi-BIT finisher. |
| Sol | Legendary | Aggressive ignition | Build pressure through Burn and convert sustained offense into a costly EGO burst. |
| Mira | Epic | Mental pressure / control | Apply Sinking and weaken enemy consistency before winning decisive COLLISIONs. |
| Orin | Epic | Speed / tempo controller | High speed and an offense-level edge help it act early and contest priority COLLISIONs. |
| Vesper | Epic | Risk / Corruzione specialist | Trade personal Corruzione for high ceiling, with an EGO whose use demands careful timing. |
| Pippin | Rare | Defensive anchor | Bulwark Stance converts its defensive THREAD into a shield; durable HP and resistances support the frontline. |
| Fern | Rare | Rupture attrition | Reapply Rupture and pressure enemy HP over repeated hits; no healing mechanic is claimed. |
| Kip | Rare | Speed / Excision skirmisher | Use high speed and an Excision BIT to threaten Unbreakable defenses. |
| Bloom | Rare | Resonance support | Coordinate affinity sequences and improve the value of allies' THREAD resolution. |
| Nix | Rare | Evasive disruptor | Undertow is an EVADE THREAD; use its defense window to avoid a hostile action before striking. |

## Kit design constraints

1. Every character has exactly three normal THREADs plus one EGO in the first playable pass.
2. Each character must have at least one clear preferred use case and one meaningful weakness.
3. No character may be strictly superior in all three of: COLLISION power, damage output, and defensive utility.
4. Keep to the engine's existing supported effects first: Rupture, Burn, Sinking, Guard, Evade, Counter, EGO, Resonance, Stagger, and Corruzione. Do not invent status names in character data.
5. BIT count and coin POWER must create different COLLISION and post-COLLISION profiles; do not make all skills simple damage upgrades.
6. EGO must have a real affinity cost, Corruzione cost, and a distinct tactical reason to use it.
7. Enemy data remains separate from the playable character catalog.
8. The party must support the current engine's safe slot limits and cannot silently duplicate a character unless the party rules explicitly allow it.

## G1 implementation sequence

### G1.1 — Catalog and validation
- Add the ten-character catalog as a separate module.
- Add schema/validation tests for IDs, uniqueness, required fields, THREAD count, BIT count, EGO costs, and known status payloads.
- Port Luna, Mira, and Pippin without losing their current THREAD/EGO behavior.

### G1.2 — Save contract and party selection
- Read the existing `astral-atelier-save-v1` data without changing summon behavior.
- Treat `owned` as the source of ownership; only owned characters can enter the party.
- Add a party selection flow with legal slot count, ownership checks, duplicate prevention, and a safe default for existing saves.
- Persist party IDs in a versioned combat/party field without destroying unknown save fields.
- A fresh save must have a clear playable path: grant/choose a starter only through an explicitly designed, tested rule; do not silently grant summon results or modify pity/economy.

### G1.3 — Combat integration
- Build combat units from the selected owned character IDs and catalog data.
- Remove the hardcoded three-member player party.
- Handle zero-owned, malformed, missing, or no-longer-valid party IDs safely.
- Keep enemy encounter definitions independent from player characters.
- Preserve the phase-lock protections from the preceding fix branch.

### G1.4 — Verification
- Unit tests for all ten catalog entries and each character's THREAD/EGO data.
- Save migration, ownership, party selection, reload, malformed-save, and missing-character tests.
- Combat tests proving all ten can be instantiated and can select/resolve each normal THREAD and EGO when its costs are met.
- Browser smoke test for summon -> owned roster -> party selection -> combat.
- Mobile layout check for ten roster entries and party controls.

## Acceptance criteria

- [ ] All ten summon-pool characters have complete, distinct, data-driven kits.
- [ ] All ten can be summoned, owned, selected, loaded, and used in combat.
- [ ] No unowned character can be selected.
- [ ] Existing save data remains readable; unknown save fields are preserved.
- [ ] Summon rates, pity, free wish, starting currency, and duplicate Stardust conversion are unchanged.
- [x] Save/party integration is implemented without changing the Gacha summon rules; the isolated Pages workflow assembles the campaign entry point from `main` plus the preview combat build.
- [x] Automated unit/contract tests pass; a scoped Playwright browser smoke test passes. Full encounter and physical-device validation remain separate and outstanding.
- [ ] No direct copying of Limbus Company characters, stories, artwork, names, or individual authored kits.

## Current implementation status

- G1.1 catalog and validation: implemented; 74 automated tests pass in GitHub Actions run #102.
- G1.2 save contract and party selection: implemented in `preview/combat-pages`; reads existing ownership and persists party IDs separately. The Gacha page exposes an Enter Combat link, and Combat links back to Summons.
- G1.3 combat integration: implemented in `preview/combat-pages`; selected owned IDs resolve into combat units.
- G1.4 automated verification: 91/91 unit/contract tests and 7/7 combat-page tests pass at the campaign checkpoint. Playwright Chromium E2E passes at 390×844 portrait viewport for summon → ownership → party deployment → reload persistence → THREAD selection → enemy targeting/planning. The portrait layout keeps Deploy visible.
- Campaign progression: implemented in `preview/combat-pages` with three ordered encounters, 160 Star Shards for each first clear, sequential unlocks, no repeat-clear rewards, and protected schema-v2 save migration.
- Preview deployment: the Pages workflow copies the campaign-aware save module to the root Gacha page and preview combat directory, and routes the Gacha entry point to `/preview/combat.html`.
- Validation boundary: a dedicated real-browser first-victory/reward/next-encounter test is being validated on PR #15. Physical iPhone/Safari and device-performance QA remain outstanding.
- Not implemented: MEMORY/Tremor and distinct mechanical payoffs for every role are not yet proven.

## Risk register

- BLOCKER: campaign content is only a three-encounter vertical slice; broader encounter variety, story, and long-term progression are not complete.
- IMPROVE: Luna's precision-finisher payoff, Vesper's risk/reward loop, Bloom's Resonance-support identity, and the Luna/Fern Rupture overlap need mechanical proof.
- TEST REQUIRED: full browser victory/defeat → reward/no-reward → return flow, physical mobile Safari behavior, responsive layout across devices, and balance across representative encounters. Do not represent unsupported effects as implemented.
- KEEP: the passing portrait-mobile smoke test now covers the summon → party → combat-planning integration path; do not downgrade it to a desktop-only check.
- POSSIBLE DOWNGRADE: reducing COLLISION to a one-roll winner check, flattening BITs into generic damage, or making all ten kits stat-only variants.
- KEEP: deterministic combat kernel, repeated COLLISION resolution, BIT breakage/Unbreakable/Excision, speed order, defenses, EGO, Resonance, Stagger, and Corruzione.
