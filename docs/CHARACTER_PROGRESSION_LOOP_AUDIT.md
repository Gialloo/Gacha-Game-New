# Character Progression Loop Audit

**Status:** source audit / proposal only  
**Scope:** current browser prototype on `preview/combat-pages`  
**Runtime changes:** none  
**Commercial design approval:** none implied by this document

## Executive finding

The current prototype has **character acquisition, ownership, team selection, and tactical differentiation**, but no demonstrated persistent individual-character growth loop.

A character can become more useful to a player because the player obtains a different character, changes the selected party, chooses different THREADs, or builds a different affinity sequence. The inspected implementation does not show a way to invest in an already-owned character and permanently improve that character.

This is a material gap between the collection loop and a long-term character RPG loop. It is not, by itself, proof that a particular progression system should be added. The next design decision should begin by defining what the player is expected to become attached to and what meaningful improvement should change in play.

## Evidence from the current source

### 1. Character definitions are static

- `character-catalog.js` defines the ten playable characters and their base combat data: HP, speed range, Corruzione, offense, defense, resistances, affinity, three normal THREADs, and one EGO THREAD.
- The catalog exposes lookup and validation functions. No character-level, experience, upgrade-rank, awakening, skill-rank, or per-character progression state is defined there.
- `combat-engine.js` consumes those base statistics when resolving combat. `calculateLevelPower` is a comparison of offense/defense values and THREAD modifiers; it is not a character-level system.

**Finding:** character identity is currently authored as a fixed combat profile, not a profile with a persistent growth track.

### 2. Ownership and duplicates do not develop a character

- The Gacha save stores `owned` as character ID → positive integer count.
- A repeat summon increments that count and grants Stardust based on the duplicate's rarity.
- The inspected summon and save code contains no character-specific duplicate conversion, limit break, constellation, shard track, or upgrade application.
- Stardust has no demonstrated sink in the inspected player flow (also recorded in the economy audit).

**Finding:** duplicates currently represent collection count plus a currency payout. They do not make the owned copy stronger or alter its kit.

### 3. Party selection is tactical, not developmental

- `party-storage.js` persists a separate list of up to three owned character IDs under `astral-atelier-party-v1`.
- The party sanitizer validates ownership, removes duplicate IDs, and enforces the slot limit.
- No character build, equipment loadout, upgrade allocation, or progression choice is persisted with the party selection.

**Finding:** the player can choose who participates, but the inspected party system does not let the player shape how an individual character develops.

### 4. Combat contains temporary growth and team expression, not persistent progression

- Affinity Resonance can grant additional POWER bonuses to actions when compatible THREAD affinities align within a turn.
- General encounter slots grow during a battle as turns pass; enemy slots also grow under their own encounter rule.
- Stagger, Corruzione, status effects, shields, and EGO costs change the tactical state during combat.
- These effects are encounter/action state. No inspected path writes them back as permanent character development.

**Finding:** the combat layer already has tactical depth and short-term mastery opportunities. These should not be mislabeled as account-level or character-level progression.

### 5. Campaign rewards advance the shared economy, not character growth

- The current campaign catalog contains three ordered encounters.
- First clears grant 160 Star Shards; repeat clears grant no additional reward.
- The persisted campaign record tracks cleared encounter IDs. The reward is added to the shared `gems` balance.
- The inspected progression path does not award character XP, character materials, skill points, or character-specific unlocks.

**Finding:** campaign progression currently advances summon resources and unlock access to the next encounter, not the strength or development of a selected character.

## Current loop map

| Player action | Implemented result | Persistent individual growth? |
|---|---|---|
| Summon a new character | Adds ownership count | No |
| Summon a duplicate | Increments count and grants Stardust | No |
| Select a party | Saves up to three owned IDs | No |
| Choose THREADs and targets | Changes tactical decisions | No |
| Build an affinity sequence | Grants temporary Resonance POWER | No |
| Clear an encounter for the first time | Grants Star Shards and records clear | No |
| Replay a cleared encounter | No repeat reward | No |

## Audit verdict

### KEEP

- **KEEP — Distinct fixed character identities.** The catalog already provides different base profiles, affinities, THREAD payloads, defensive rules, and EGO costs. This is the foundation that any future progression must preserve.
- **KEEP — Party choice as a meaningful tactical decision.** A compact three-character party gives the roster a clear team-building constraint.
- **KEEP — In-combat mastery.** Resonance, target selection, COLLISION, defense choices, Corruzione management, and EGO timing are real tactical levers. They should remain distinguishable from permanent growth.
- **KEEP — Stable character IDs and save migration.** Character IDs are ownership keys; any future progression schema must preserve them and migrate existing saves safely.

### IMPROVE

- **IMPROVE — The post-acquisition promise.** The current loop does not yet answer: “I got this character. What can I work toward with them now?”
- **IMPROVE — The reason to revisit an owned character.** The player can change the party, but has no demonstrated character-specific milestone to pursue after acquisition.
- **IMPROVE — The relationship between campaign and collection.** Campaign rewards currently feed more summons. There is no demonstrated route from playing a character to developing that character.
- **IMPROVE — Duplicate meaning.** Duplicate conversion is presently detached from the character that was duplicated. Its long-term value cannot be evaluated until Stardust has a defined, approved purpose.

### BLOCKER

- **BLOCKER — No persistent character-development loop is implemented in the inspected prototype.** Do not describe the current game as having character leveling, skill upgrades, awakening, equipment progression, or duplicate-based character enhancement.
- **BLOCKER — No evidence yet that a player wants to invest in an already-owned character.** Collection and tactical use alone do not prove this motivation.
- **BLOCKER — No validated progression economy.** The current Star Shards/Stardust values are prototype parameters. Do not infer costs, material sources, caps, upgrade curves, or monetization from them.

### TEST REQUIRED

Before choosing or implementing a growth system, prove these player-facing questions:

1. **Attachment:** After obtaining a character, does the player want to keep using that character rather than immediately replace them with a higher-rarity option?
2. **Motivation:** Can the player name a concrete improvement goal for a character they already own?
3. **Gameplay impact:** Does pursuing that goal change combat decisions, team composition, or the situations in which the character is valuable?
4. **Choice:** Does character development create meaningful trade-offs, or does every player simply max everything in the same order?
5. **Roster health:** Can Rare and Epic characters retain a distinct reason to be used alongside Legendary characters?
6. **Economy:** Can the player understand where development resources come from and what they are giving up by spending them?
7. **Return motivation:** After a campaign clear, is there a compelling reason to return and work on a particular character, beyond earning more summon currency?

## POSSIBLE DOWNGRADE

A progression system can make the game worse if it:

- turns every character into the same stat ladder and erases their authored identities;
- makes numerical investment dominate tactical decisions and team composition;
- forces the player to spread scarce resources across a wide roster before any character feels usable;
- makes duplicates the only efficient route to meaningful character power;
- creates a grind that exists only to justify resource sinks;
- adds several parallel upgrade currencies, menus, and daily chores without producing a visible combat payoff;
- makes new acquisitions feel unusable until the player repeats a long upgrade process.

These are risks to test, not claims that such systems are already present.

## Design recommendation — proposal, not approval

Do **not** select a conventional gacha progression package by default. First define the desired player promise in one sentence:

> “When I invest in a character I like, I can see and feel a meaningful change in how they perform or how I build my team.”

Then compare any proposed progression concept against four criteria:

1. It reinforces the character's existing identity rather than flattening the roster.
2. It creates a visible and understandable combat payoff.
3. It gives the player a meaningful choice about where to invest.
4. It connects play, rewards, and character improvement without requiring an excessive number of currencies or chores.

Only after those criteria are clear should the project decide whether it needs levels, skill development, equipment, character-specific milestones, duplicate use, or a different structure entirely. None of those options is approved by this audit.

## Evidence boundaries

This is a source audit of the current `preview/combat-pages` browser prototype, not a full production Godot audit or a player research study. The absence findings refer to the inspected catalog, save, party, campaign, and combat paths. They do not prove that no uninspected experimental branch or external document contains a proposal.

No runtime files were changed. No new progression mechanics, currencies, costs, rewards, or monetization were implemented or approved. No tests were run for this documentation-only change.
