# Astral Atelier — Browser Prototype

An original character-collection RPG prototype with a browser-based summon screen and a tactical Packet Collision campaign. No account or purchases required.

## Play

Open `index.html` in a modern browser. If your browser restricts local storage for file URLs, serve the repository locally:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

The GitHub Pages preview entry opens the isolated campaign build:
<https://gialloo.github.io/Gacha-Game-New/preview/combat.html>

## Gameplay

- Start with 3,200 Star Shards and summon companions for 160 shards each, or use your one free wish.
- Summon once or ten times; view and collect ten original companions across Rare, Epic, and Legendary rarities.
- See the summon rates up front. A summon is guaranteed Epic or better at least every 10 pulls and Legendary by 60 pulls.
- Duplicates grant Stardust. Your shards, collection, pity counters, and campaign first-clear records are saved in your browser.

The shard costs, summon rates, pity thresholds, duplicate conversion and first-clear rewards listed here are prototype parameters, not an approved commercial/live-service economy.

## Packet Collision campaign

- All ten summon characters have original, data-driven combat kits: three normal THREADs and one EGO THREAD each.
- Combat reads character ownership from `astral-atelier-save-v1`. Select up to three owned companions in the party panel before deploying.
- The selected party is saved separately under `astral-atelier-party-v1`.
- Three ordered encounters form the initial campaign slice: NULL SIGNAL (Drone), ECHOES IN STATIC (Drone + Wisp), and BROKEN KERNEL (Drone + Wisp + Kernel).
- Clearing an encounter for the first time grants 160 Star Shards. The next encounter unlocks; replaying a cleared encounter grants no repeat reward. Defeat grants no reward.
- Campaign clears are stored in the protected Gacha save (schema v2), with legacy and v1 saves migrated without resetting currency, pity, ownership, or the free wish.
- THREADs have Base POWER, Coin POWER, BIT count, attack type and affinity. BITs are flipped during combat; Corruzione lowers the chance of a BIT resolving as 1.
- When opposing THREADs target one another, they enter COLLISION. Their current Clash Power is compared repeatedly; the lower side loses a BIT. The surviving THREAD resolves its remaining BITs as attacks.
- Speed is rolled each turn and determines resolution order. Enemy intentions are visible before actions are committed.
- The current prototype implements STAGGER, Corruzione, Burn, Rupture and Sinking. MEMORY and Tremor are not implemented yet.
- The combat presentation uses a responsive left-allies / central-lane / right-enemies layout. Portrait phones keep the same spatial arrangement without rotating the page.
- THREADs generate affinity reserves. EGO actions consume specified reserves and have stronger effects.

Character identities and authored kits are original Astral Atelier content. Packet Collision retains its own established combat grammar and does not copy Limbus Company character expression or individual kits.

## Validation status

- The latest verified code CI run (#52179702992, commit `c349052`) passed **106 Node tests, 18 HTML/UI contract tests, 1 deployment contract test, and 9 Playwright E2E scenarios**.
- The mobile browser journey covers summon → ownership → party deployment → reload persistence → THREAD selection → enemy-intent targeting, including portrait/landscape viewport checks and keyboard selection.
- Campaign E2E completes all three ordered encounters in one browser session, verifies each +160 Star Shards first-clear reward, and confirms all clear records and the final 3,680-Star-Shard balance persist across encounter navigation. A separate first-clear test still checks the initial unlock transition.
- The full-campaign test uses a test-only weak-enemy fixture to isolate progression and save integrity; it is not evidence of encounter balance.
- A separate deterministic defeat E2E proves defeat grants no reward and does not unlock the next encounter; a locked encounter URL falls back to the first unlocked stage.
- Additional E2E checks cover two-tab summon-state preservation and targetability of a panicked enemy without a turn softlock.
- EGO E2E generates LUMEN/PRISM reserves through normal THREADs, pays Astral Overwrite's cost, verifies the Corruzione change and EGO cinematic, and returns to planning.
- Replay E2E proves an already-cleared encounter grants no second first-clear reward.
- Save-failure E2E simulates rejected writes and proves victory is reported as SAVE BLOCKED without granting or persisting the reward.
- The preview Pages deployment after the E2E expansion (#52179939419) completed successfully. Test fixtures do not alter deployed gameplay.
- Browser automation is not physical iPhone/Safari validation or device-performance QA; the campaign E2E deliberately disables WebGL, so it does not certify the desktop 3D renderer.

## Remaining release gaps

- Advanced EGO coverage: forced/rolled Corrosion and overclock remain to be tested end-to-end; the normal EGO resource/payment/Corruzione/cinematic path now passes.
- UI-level corrupt-save recovery from backup and a cross-tab race between a campaign reward and a summon remain unverified; rejected-write protection and repeat-clear idempotency now have E2E coverage.
- Full encounter balance and campaign content beyond the three-encounter vertical slice.
- MEMORY and Tremor are not implemented.
- Several roster roles still need distinct, mechanically proven payoffs; Luna, Vesper, and Bloom are the clearest gaps.
- Physical mobile QA, assistive-technology review, renderer profiling, and production art/audio remain outstanding.
