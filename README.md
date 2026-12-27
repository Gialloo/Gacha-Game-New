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

Open `combat.html` to play the **Packet Collision** combat lab.

- All ten summon characters have original, data-driven combat kits: three normal THREADs and one EGO THREAD each.
- Combat reads character ownership from `astral-atelier-save-v1`. Select up to three owned companions in the party panel before deploying.
- The selected party is saved separately under `astral-atelier-party-v1`; combat does not modify summon currency, pity, free-wish state, or ownership.
- THREADs have Base POWER, Coin POWER, BIT count, attack type and affinity. BITs are flipped during combat; Corruzione lowers the chance of a BIT resolving as 1.
- When opposing THREADs target one another, they enter COLLISION. Their current Clash Power is compared repeatedly; the lower side loses a BIT. The surviving THREAD resolves its remaining BITs as attacks.
- Speed is rolled each turn and determines resolution order. Enemy intentions are visible before actions are committed.
- The current prototype implements STAGGER, Corruzione, Burn, Rupture and Sinking. MEMORY and Tremor are not implemented yet.
- THREADs generate affinity reserves. EGO actions consume specified reserves and have stronger effects.

Character identities and authored kits are original Astral Atelier content. Packet Collision retains its own established combat grammar and does not copy Limbus Company character expression or individual kits.

The roster catalog and owned-party selection are implemented on the open draft PR. GitHub Actions run #102 passed 74/74 automated tests. This is not browser/device validation: real-browser playtesting, mobile checks, encounter/reward-loop completion, and character balance validation remain outstanding. The gacha page still has no direct link to combat.
