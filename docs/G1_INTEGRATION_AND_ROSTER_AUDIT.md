# G1 Integration & Roster Audit

**Audited branch:** `feature/roster-10-playable`  
**Audited head:** `1858de9d5648b91b248deb340fa6e08805efb462`  
**PR:** [#2 — Add ten playable companions and owned-party selection](https://github.com/Gialloo/Gacha-Game-New/pull/2)  
**Audit status:** PARTIAL PASS — save/party contract implemented; complete player journey and strategic differentiation not yet proven.

## Executive verdict

The current branch establishes the core data connection from the existing Gacha save to the combat party. The code reads the existing `astral-atelier-save-v1` save, derives ownership from `owned`, filters the separately persisted `astral-atelier-party-v1` selection against current ownership, and builds combat units from the shared ten-character catalog.

This closes a substantial part of the original hardcoded-party blocker. It does **not** yet close the entire player journey or prove that all ten characters create meaningfully different team decisions.

## G1 — Gacha → owned roster → party → combat → result

| Stage | Status | Evidence / limitation |
|---|---|---|
| Summon grants ownership | KEEP | Existing Gacha flow increments `state.owned[character.id]`; summon rules remain untouched. |
| Combat reads ownership | KEEP | `readGachaSave` and `getOwnedCharacterIds` consume the existing save key. |
| Party selection | KEEP | Up to three owned IDs; duplicate and unowned IDs are sanitized. |
| Party persistence | KEEP | Separate key; malformed or stale party data falls back to owned IDs. |
| Combat unit construction | IMPROVE / TEST REQUIRED | Selected IDs are resolved through the catalog and passed to `createUnitState`; covered by catalog/contract tests, not a real browser session. |
| Victory / defeat | PARTIAL | The encounter reaches a local COMPLETE state and displays Victory or Defeat. |
| Return to Gacha | PARTIAL | Combat has a return link to Summons. The Gacha page has no direct link to Combat, so the player must know/open `combat.html` manually. |
| Rewards / progression | BLOCKER | No battle reward is granted and no post-battle progression loop is connected. Refresh restarts the fixed encounter. |

### Fresh-save behavior

The Gacha save initializes with 3,200 Star Shards, one free wish, and an empty `owned` object. The player can summon and obtain a companion using the existing flow. Combat correctly handles the zero-owned state with a message directing the player back to Summons; it does not silently grant a character.

### Navigation blocker

The path is technically possible but not discoverable from the Gacha page: the combat page links back to `index.html`, while `index.html` does not link to `combat.html`.

**BLOCKER:** add one clear Combat / Deploy entry point to the Gacha interface in a later, minimal, separately reviewed change. This audit deliberately does not modify `index.html`, summon rates, pity, currency, free-wish state, or duplicate conversion.

### Encounter boundary

The current encounter remains a fixed prototype. Victory and defeat are local terminal states, not a reward-bearing campaign loop. Do not describe G1 as fully closed until navigation, a real browser journey, and the intended reward behavior are validated.

## Ten-character tactical identity audit

The catalog contains ten original character definitions, each with three normal THREADs and one EGO. The following is a mechanical audit of the current data, not a balance certification.

| Character | Current mechanical hook | Audit |
|---|---|---|
| Luna | Multi-BIT high-pressure finisher; Rupture on an opening BIT | IMPROVE — “precision finisher” is mostly a role label. No explicit mark, conditional finisher, or target-state payoff distinguishes her from another high-output attacker. |
| Sol | Burn payloads across normal THREADs | KEEP / IMPROVE — Burn gives a clear damage identity, but the kit does not yet demonstrate a distinctive Burn conversion or payoff. |
| Mira | Sinking payloads and mental-pressure profile | KEEP — the clearest status-led identity in the roster. Team payoff and tuning still need encounter testing. |
| Orin | High speed and `offenseLevel` on Updraft Signal | KEEP — has a concrete engine-supported tempo hook. Verify the advantage matters across representative enemy speed/defense profiles. |
| Vesper | High starting Corruzione, high-output THREADs, expensive EGO | IMPROVE — risk is currently expressed mainly through baseline Corruzione and EGO cost; no bespoke risk/reward loop is proven. |
| Pippin | Bulwark Stance resolves as GUARD with defense level | KEEP — a mechanically distinct defensive action with a direct test. |
| Fern | Repeatable Rupture application | IMPROVE — overlaps Luna's Rupture access. Needs a clearer attrition payoff or a deliberate decision to keep both as different Rupture profiles. |
| Kip | Excision BIT on Express Delivery | KEEP — a concrete specialist mechanic with a direct Unbreakable-BIT test. |
| Bloom | Affinity sequencing and generic Resonance calculation | BLOCKER for claimed specialist identity — Resonance is calculated from the planned action affinities for the whole party; Bloom currently has no catalog-specific modifier or passive that makes her a unique Resonance support. |
| Nix | Undertow resolves as EVADE | KEEP — a concrete defensive/disruption action with a direct test. |

### Strategic proof verdict

The roster is **not yet ten proven playstyles**. The strongest mechanically distinct hooks today are Orin's offense-level tempo, Pippin's Guard, Kip's Excision, and Nix's Evade. Mira, Sol, and Fern have status-led identities, but the team-level payoff is not yet demonstrated. Luna, Vesper, and Bloom need clearer mechanical proof before their role labels can be treated as delivered gameplay.

**POSSIBLE DOWNGRADE:** do not solve this by adding many new status types or passive systems at once. First use the existing engine rules to make each role's decision and payoff observable, then test them in encounters that reward different choices.

## Automated validation

The branch reports GitHub Actions run #101 as **74/74 tests passed**. The suite covers:
- catalog IDs, uniqueness, THREAD/EGO counts and catalog validation;
- character instantiation and basic THREAD resolution;
- EGO costs and Corrosion variants;
- Pippin Guard, Nix Evade, Kip Excision, and Orin's offense-level hook;
- save parsing, ownership validation, party sanitization, reload fallback, and separate persistence;
- a minimal combat-page DOM smoke test.

**TEST REQUIRED:** this is not Playwright/browser end-to-end testing and not physical-device QA. It does not prove a player can navigate the Gacha page, summon, enter combat, complete an encounter, and return on a real browser/device.

## Decision register

- **KEEP:** existing summon economy and save schema; separate party save; all ten data-driven kits; Packet Collision's repeated COLLISION/BIT combat grammar.
- **IMPROVE:** Gacha-to-combat navigation; encounter result presentation; character-specific tactical payoffs; README and spec status accuracy.
- **BLOCKER:** no reward-bearing post-battle progression; Bloom's claimed Resonance-specialist identity is not mechanically unique.
- **TEST REQUIRED:** real browser flow, reload behavior in browser storage, victory and defeat with selected owned teams, responsive/mobile layout, balance across representative encounters.
- **POSSIBLE DOWNGRADE:** avoid replacing the combat engine, flattening BIT/COLLISION, or introducing a broad new status system just to differentiate the roster.

## Recommended next sequence

1. Add a minimal, separately reviewed Combat entry point to the Gacha page (requires an explicit change to `index.html`; not included here).
2. Add a real browser end-to-end test for summon → collection → party → combat → victory/defeat → return.
3. Define the smallest reward contract for a completed encounter before implementing a broader progression economy.
4. Refine the three weakest identity claims first: Luna's precision payoff, Vesper's risk/reward decision, and Bloom's actual Resonance support. Reassess Luna/Fern overlap at the same time.
5. Only then proceed to broader combat balance and additional encounter variety.

**Release statement:** the current work is a useful integration milestone, not a complete or release-ready game.
