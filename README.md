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

## Packet Collision combat

Open `combat.html` to play the standalone **Packet Collision** combat lab.

- Select a THREAD for each available companion and choose its target.
- THREADs have a Base POWER, Coin POWER, BIT count, attack type and affinity. BITs are flipped during combat; Corruption lowers the chance of a BIT resolving as 1.
- When opposing THREADs target one another, they enter COLLISION. Their current Clash Power is compared repeatedly; the lower side loses a BIT. The surviving THREAD resolves its remaining BITs as attacks.
- Speed is rolled each turn and determines resolution order. Enemy intentions are visible before actions are committed.
- The current prototype implements STAGGER, Corruzione, Burn, Rupture and Sinking. MEMORY and Tremor are not implemented yet.
- THREADs generate affinity reserves. EGO actions consume specified reserves and have stronger effects.
- All combat values and the affinity/status catalogue are original prototype content and remain open to iteration.

The summon flow in `index.html` is unchanged. Combat is currently a standalone prototype with a fixed test party; it does not yet read the collection save or use summoned companions. Connecting collection ownership, party selection and combat is the next integration milestone.
