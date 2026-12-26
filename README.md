# Gacha-Game-New

A cozy, browser-playable gacha game. No dependencies, build step, account, or purchases required.

## Play

Open `index.html` in a modern browser. If your browser restricts local storage for file URLs, serve the repository locally:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Gameplay

- Start with 3,200 Star Shards and summon companions for 160 shards each, or use your one free wish.
- Summon once or ten times; view and collect ten original companions across Rare, Epic, and Legendary rarities.
- See the summon rates up front. A summon is guaranteed Epic or better at least every 10 pulls and Legendary by 60 pulls.
- Duplicates grant Stardust. Your shards, collection, and pity counters are saved in your browser.

## Combat prototype

Open `combat.html` to test the first playable **Packet Collision** combat pass, or use the Combat button from the main game.

- Three companion trial units versus three hostile packets.
- Turn-based rounds: choose one THREAD for each available companion, then resolve the round.
- MEMORY is HP; each THREAD has POWER and a fixed four-bit structure.
- Enemy intentions are visible before committing actions.
- COLLISION compares the two THREAD bit patterns when an incoming enemy THREAD targets a companion who has also launched a THREAD.
- The prototype uses temporary numerical values and a first-pass BIT resolution rule. These are intended for playtesting and are not final balance or locked canon.

The original summon flow remains available in `index.html`. Both pages share the same browser save for the companion ownership display.
