# Roster Role Differentiation Audit

**Scope:** documentation-only audit of the ten playable character definitions on `preview/combat-pages`.
**Evidence reviewed:** `character-catalog.js`, `combat-engine.js`, and the current `README.md`.
**Status:** design audit; no character kit, balance value, or combat rule is changed or approved by this document.

## Executive finding

The roster has recognizable stat profiles, affinities, and several distinct tactical hooks. It does **not yet demonstrate ten mechanically distinct roles**. Some role labels describe intentions that are only partially expressed by the current kit data; others are supported mainly by a stat range or a generic EGO.

The highest-confidence differentiators already present are:
- **Pippin:** GUARD is an explicit defensive action that converts its remaining BIT results into shield.
- **Nix:** EVADE has an explicit success check and can be used again after a successful evade.
- **Kip:** the first BIT of Express Delivery has the explicit `excision` flag, interacting with Unbreakable BITs in COLLISION.
- **Sol:** repeated BURN application gives the clearest direct ignition/DoT identity.
- **Fern:** repeatable RUPTURE application gives a more sustained status identity than Luna's single listed RUPTURE payload.

Other distinctions are plausible but not yet proven as a player-facing role payoff. Do not add characters, status systems, or extra kit layers to compensate before testing the existing roster.

## Audit rules

- **KEEP** means the current hook is concrete enough to preserve and test, not that it is balanced or release-ready.
- **IMPROVE** means the role promise is not sufficiently expressed by the current data.
- **OVERLAP** means two characters currently compete for a similar tactical space.
- **TEST REQUIRED** means an encounter/team test is needed before changing anything.
- This is not a request to buff every character. A stat difference or affinity label alone is not proof of a satisfying role.
- No new character, new resource, new status, new progression axis, or new monetization assumption is proposed.

## Character-by-character audit

| Character | Current role label | Evidence in current kit | Assessment |
|---|---|---|---|
| Luna | Precision finisher | Star Needle has one RUPTURE payload; Orbit Break applies BURN; Nova Cascade has three BITs with high Coin POWER but no explicit finisher condition. | **IMPROVE / TEST REQUIRED.** The kit has a broad three-BIT attack profile, but “precision finisher” is not yet a unique mechanical payoff. |
| Sol | Aggressive ignition | First Light and Solar Flare apply BURN; Daybreak Rupture has a heavy opening POWER profile. | **KEEP / TEST REQUIRED.** The clearest ignition identity. Verify that BURN pressure changes target priority and encounter decisions rather than only adding passive damage. |
| Mira | Mental pressure / control | Glass Thread applies SINKING; SINKING increases target Corruzione on hit. Folded Horizon applies RUPTURE; Dream Fracture applies SINKING. | **KEEP / TEST REQUIRED.** SINKING gives a concrete mental-pressure route. The control promise should be demonstrated through enemy Corruzione consequences, not inferred from the role label. |
| Orin | Speed / tempo controller | Highest speed range (5–9, tied with Nix); Updraft Signal has an offense-level modifier; remaining kit has no explicit speed manipulation field. | **IMPROVE / TEST REQUIRED.** Fast acting is supported by stats; “tempo controller” is not yet supported by an explicit control effect. Test whether turn order alone creates a sufficiently distinct play pattern. |
| Vesper | Risk / Corruzione specialist | Highest starting Corruzione (64); SINKING on Velvet Hex; EGO has a high Corruzione cost (16) and high Coin POWER. | **IMPROVE / TEST REQUIRED.** Vesper incurs risk, but the current data does not show a unique payoff for managing or exploiting that risk. A high starting value plus a costly EGO may feel like a penalty, not a specialist identity. |
| Pippin | Defensive anchor | Bulwark Stance is GUARD with defense level 2; the engine's GUARD resolution generates shield from remaining BITs. High HP and defense stats. | **KEEP / TEST REQUIRED.** A clear defensive action exists. Confirm whether self-shielding protects Pippin only or creates enough team-level value to justify “anchor.” |
| Fern | Rupture attrition | Bramble Stitch applies RUPTURE with potency 1 and count 2; higher HP/defense profile; later THREADs have lower-pressure profiles. | **KEEP / OVERLAP / TEST REQUIRED.** Sustained RUPTURE is concrete, but it overlaps Luna's RUPTURE access. Preserve the distinction between repeated attrition and burst/finisher only if encounters prove it matters. |
| Kip | Speed skirmisher | Highest speed range (6–10); Express Delivery has three BITs and first BIT can Excision an Unbreakable BIT. | **KEEP / TEST REQUIRED.** Speed plus the Excision interaction is a distinctive hook. Test whether Excision occurs often enough to be felt and whether it is understandable to players. |
| Bloom | Resonance support | Prism/Grove affinity mix; Chorus of Seeds has three BITs; the engine calculates same-affinity resonance chains. No explicit ally-buff payload appears in the character definition. | **IMPROVE / TEST REQUIRED.** Resonance is a system interaction, but the support payoff is currently indirect and may be hard to attribute to Bloom. Prove a meaningful contribution before adding a bespoke support effect. |
| Nix | Evasive disruptor | Undertow is EVADE with defense level 2; engine allows a successful evade to be used again. Speed range 5–9. | **KEEP / TEST REQUIRED.** A distinct defensive action exists. Verify success frequency, clarity, and whether repeated use creates a satisfying tactical window rather than a safe default. |

## Key overlaps and gaps

### 1. Luna ↔ Fern: RUPTURE access

Both can apply RUPTURE, but the listed payloads differ:
- Luna's Star Needle: potency 1, count 1.
- Fern's Bramble Stitch: potency 1, count 2.

This is a plausible burst-versus-attrition distinction, not yet a proven one. Measure total RUPTURE damage, time-to-value, number of successful applications, and opportunity cost across the same encounters. Do not remove RUPTURE from either character solely to force uniqueness.

### 2. Luna ↔ Vesper ↔ Bloom: role promises are underspecified

These three are already identified in the README as the clearest role-payoff gaps.
- Luna's “precision finisher” label needs an observable execution condition or a clearly superior target-finishing outcome.
- Vesper's “risk specialist” label needs evidence that taking/holding Corruzione creates a deliberate advantage, rather than only increasing danger and EGO cost.
- Bloom's “resonance support” label needs an attributable team benefit from affinity sequencing, not just participation in a general system available to other characters.

These are audit questions, not pre-approved mechanics.

### 3. Orin ↔ Kip ↔ Nix: speed identity overlap

All three have high speed ranges:
- Orin: 5–9
- Kip: 6–10
- Nix: 5–9

Their potential separation is currently “tempo/stat speed” (Orin), “Excision/skirmish” (Kip), and “EVADE” (Nix). Validate that those hooks produce different decisions. If turn order is the only felt difference, three speed-oriented labels will blur together.

### 4. Sol ↔ Pippin: BURN access

Sol is the primary ignition character, but Pippin also applies BURN through Iron Reboot. This is not automatically a problem: secondary access can help team construction. Verify that Sol remains the stronger/reliable BURN enabler and that Pippin's BURN does not accidentally become the main reason to deploy him.

## Required proof before kit changes

### A. Controlled encounter comparison

Use the existing three campaign encounters and deterministic seeds. Compare teams with one variable changed at a time. At minimum:

1. Sol-led BURN pressure versus a team without Sol.
2. Mira SINKING pressure versus a team without Mira.
3. Luna versus Fern as the RUPTURE source.
4. Vesper with EGO use versus conserving EGO; record Corruzione before and after each action.
5. Bloom present versus absent in a team that can form same-affinity chains.
6. Orin, Kip, and Nix in otherwise comparable teams; record action order, target selection, defense use, and Excision events.
7. Pippin GUARD versus a non-GUARD defensive alternative; record shield gained, damage prevented, and turns spent.

Record win/loss, turns, remaining HP, THREAD selections, COLLISION outcomes, BIT results, status applications/triggers, Corruzione changes, EGO use, resonance chains, GUARD/EVADE outcomes, and Excision events. A full-campaign test using weakened enemy fixtures is progression/save evidence, not balance evidence.

### B. Player comprehension

After a short encounter, ask players to explain in their own words:
- what this character contributes that another party member does not;
- which action expressed that identity;
- what decision they made differently because this character was present;
- whether the benefit was visible without reading the full kit text.

A role is not proven if the player can only repeat the role label.

### C. Minimum acceptance gate

A role can be considered **provisionally differentiated** only when:
1. the relevant hook occurs reliably in normal play;
2. it changes a meaningful decision or outcome;
3. players can identify the contribution;
4. the character is not strictly outclassed by a simpler alternative in the tested context;
5. the payoff does not require adding a new system layer solely to justify the role.

If the hook is rare or invisible, first inspect encounter opportunities, UI explanation, and action incentives. Do not immediately add complexity.

## Recommended order

1. **KEEP and verify:** Sol, Mira, Pippin, Fern, Kip, Nix.
2. **Highest-priority differentiation tests:** Luna, Vesper, Bloom.
3. **Secondary overlap test:** Orin versus Kip versus Nix.
4. Revisit role labels only after test results. Labels must describe demonstrated gameplay, not aspirations.

## Explicit non-decisions

This audit does **not** approve:
- any new passive, status, resource, affinity, or EGO rule;
- any numerical buff/nerf or rarity change;
- a mandatory team composition or “best team”;
- any roster expansion;
- a change to summon rates, pity, currency, or progression;
- any production-ready balance claim.

**Bottom line:** preserve the existing ten-character roster while testing whether each character changes how a player approaches a fight. The next meaningful milestone is not “more characters”; it is proof that players have a reason to choose, keep, and improve the characters already in the collection.
