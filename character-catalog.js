/**
 * Astral Atelier playable character catalog.
 * Original character/skill content using the Packet Collision combat schema.
 * Keep summon IDs stable: they are the ownership keys in astral-atelier-save-v1.
 */
const bit = (coinPower, extra = {}) => ({ coinPower, ...extra });
const thread = (id, name, rank, type, affinity, basePower, bits, description, extra = {}) => ({
  id, name, rank, type, affinity, basePower, bits, description, ...extra
});
const ego = (id, name, type, affinity, basePower, bits, cost, corruzioneCost, description) => {
  const corrosionThread = thread(
    id + "-corrosion", name + " / CORROSION", "EGO", type, affinity,
    basePower + 2, bits.map(b => bit((b.coinPower ?? 0) + 1, b.onHit ? { onHit: b.onHit } : {})),
    "Uncontrolled Corrosion variant.", { ego: true, corrosion: true, targetMode: "INDISCRIMINATE" }
  );
  return thread(id, name, "EGO", type, affinity, basePower, bits, description, {
    ego: true, cost, corruzioneCost, corrosionThread
  });
};

export const CHARACTER_CATALOG = Object.freeze([
  {
    id:"luna", name:"Luna", title:"Moonlit Wayfarer", rarity:"Legendary", role:"Precision finisher",
    affinity:"LUMEN", hp:130, maxHp:130, speedRange:[3,7], corruzione:35, offense:30, defense:28, deploymentOrder:0,
    resistances:{SLASH:1,PIERCE:1,BLUNT:.75},
    threads:[
      thread("l1","Star Needle","I","PIERCE","LUMEN",4,[bit(2,{onHit:{status:"RUPTURE",potency:1,count:1}}),bit(2),bit(2)],"Three precise BITs; establishes Rupture."),
      thread("l2","Orbit Break","II","SLASH","EMBER",5,[bit(3,{onHit:{status:"BURN",potency:2,count:2}}),bit(3)],"Two heavy BITs; applies Burn."),
      thread("l3","Nova Cascade","III","BLUNT","PRISM",3,[bit(4),bit(4),bit(4)],"Three escalating impact BITs; strongest against a prepared target."),
      ego("le","Astral Overwrite","PIERCE","LUMEN",8,[bit(4),bit(4),bit(4)],{LUMEN:2,PRISM:1},10,"A costly multi-BIT execution THREAD.")
    ]
  },
  {
    id:"sol", name:"Sol", title:"Keeper of Dawn", rarity:"Legendary", role:"Aggressive ignition",
    affinity:"EMBER", hp:124, maxHp:124, speedRange:[3,7], corruzione:32, offense:32, defense:25, deploymentOrder:1,
    resistances:{SLASH:.75,PIERCE:1,BLUNT:1},
    threads:[
      thread("s1","First Light","I","SLASH","EMBER",4,[bit(2,{onHit:{status:"BURN",potency:1,count:2}}),bit(2)],"Reliable ignition; starts a Burn sequence."),
      thread("s2","Solar Flare","II","PIERCE","LUMEN",5,[bit(3),bit(3,{onHit:{status:"BURN",potency:2,count:1}})],"Focused two-BIT burst; rewards existing Burn."),
      thread("s3","Daybreak Rupture","III","BLUNT","EMBER",4,[bit(4),bit(3),bit(3)],"Heavy three-BIT pressure with a strong opening POWER."),
      ego("se","Crown of Noon","BLUNT","EMBER",9,[bit(4),bit(4),bit(3)],{EMBER:2,LUMEN:1},12,"A high-pressure ignition finisher.")
    ]
  },
  {
    id:"mira", name:"Mira", title:"Dreaming Cartographer", rarity:"Epic", role:"Mental pressure / control",
    affinity:"TIDE", hp:112, maxHp:112, speedRange:[4,8], corruzione:48, offense:29, defense:27, deploymentOrder:2,
    resistances:{SLASH:1,PIERCE:.75,BLUNT:1},
    threads:[
      thread("m1","Glass Thread","I","PIERCE","TIDE",4,[bit(2,{onHit:{status:"SINKING",potency:2,count:2}}),bit(2)],"Two precise BITs; applies Sinking."),
      thread("m2","Folded Horizon","II","SLASH","GROVE",5,[bit(3,{onHit:{status:"RUPTURE",potency:1,count:2}}),bit(3),bit(3)],"Three-BIT route through a target's defenses."),
      thread("m3","Dream Fracture","III","BLUNT","UMBRA",3,[bit(4,{onHit:{status:"SINKING",potency:2,count:2}}),bit(4),bit(4)],"Three heavy mental-pressure BITs."),
      ego("me","Blue Hour","BLUNT","TIDE",8,[bit(4),bit(4)],{TIDE:2,UMBRA:1},10,"A focused EGO that converts setup into a decisive strike.")
    ]
  },
  {
    id:"orin", name:"Orin", title:"Cloud Shepherd", rarity:"Epic", role:"Speed / tempo controller",
    affinity:"GROVE", hp:118, maxHp:118, speedRange:[5,9], corruzione:42, offense:27, defense:29, deploymentOrder:3,
    resistances:{SLASH:1,PIERCE:.75,BLUNT:1},
    threads:[
      thread("o1","Updraft Signal","I","PIERCE","GROVE",3,[bit(2),bit(2)],"Fast opener with a stronger offense-level edge.",{offenseLevel:3}),
      thread("o2","Crosswind Relay","II","SLASH","TIDE",4,[bit(3),bit(2),bit(2)],"Three-BIT tempo tool; benefits from acting before the target."),
      thread("o3","Stormfront Detour","III","BLUNT","PRISM",5,[bit(4),bit(3)],"Two strong BITs for a priority target."),
      ego("oe","Eye of the Gale","PIERCE","GROVE",8,[bit(4),bit(4),bit(3)],{GROVE:2,TIDE:1},10,"A high-speed EGO strike.")
    ]
  },
  {
    id:"vesper", name:"Vesper", title:"Night Market Witch", rarity:"Epic", role:"Risk / Corruzione specialist",
    affinity:"UMBRA", hp:108, maxHp:108, speedRange:[3,8], corruzione:64, offense:31, defense:23, deploymentOrder:4,
    resistances:{SLASH:.75,PIERCE:1,BLUNT:1},
    threads:[
      thread("v1","Velvet Hex","I","SLASH","UMBRA",4,[bit(2,{onHit:{status:"SINKING",potency:1,count:2}}),bit(2)],"A measured curse that pressures enemy consistency."),
      thread("v2","Borrowed Pulse","II","PIERCE","TIDE",5,[bit(3),bit(3,{onHit:{status:"RUPTURE",potency:1,count:1}})],"Two-BIT strike; accepts risk for reliable damage."),
      thread("v3","Midnight Auction","III","BLUNT","UMBRA",3,[bit(5),bit(4)],"High coin POWER with a vulnerable base clash profile."),
      ego("ve","The Last Bargain","BLUNT","UMBRA",10,[bit(5),bit(4)],{UMBRA:2,TIDE:1},16,"Exceptional output at a steep Corruzione cost.")
    ]
  },
  {
    id:"pippin", name:"Pippin", title:"Pocket-Sized Knight", rarity:"Rare", role:"Defensive anchor",
    affinity:"GROVE", hp:150, maxHp:150, speedRange:[2,6], corruzione:20, offense:31, defense:32, deploymentOrder:5,
    resistances:{SLASH:.75,PIERCE:1,BLUNT:.5},
    threads:[
      thread("p1","Bulwark Stance","I","BLUNT","GROVE",5,[bit(2),bit(2)],"A defensive THREAD that converts its BITs into a protective shield.",{defense:"GUARD",defenseLevel:2}),
      thread("p2","Iron Reboot","II","SLASH","EMBER",5,[bit(3,{onHit:{status:"BURN",potency:2,count:2}}),bit(3)],"Two-BIT counter-pressure with Burn."),
      thread("p3","Fortress Crash","III","BLUNT","GROVE",4,[bit(4),bit(4),bit(4)],"Three-BIT heavy impact."),
      ego("pe","Citadel Protocol","BLUNT","PRISM",9,[bit(4),bit(4),bit(4)],{GROVE:2,EMBER:1},10,"A durable anchor's decisive EGO.")
    ]
  },
  {
    id:"fern", name:"Fern", title:"Mossbound Herbalist", rarity:"Rare", role:"Rupture attrition",
    affinity:"GROVE", hp:142, maxHp:142, speedRange:[2,6], corruzione:28, offense:26, defense:31, deploymentOrder:6,
    resistances:{SLASH:1,PIERCE:.75,BLUNT:.75},
    threads:[
      thread("f1","Bramble Stitch","I","PIERCE","GROVE",3,[bit(2,{onHit:{status:"RUPTURE",potency:1,count:2}}),bit(2)],"Repeatable Rupture application; specializes in attrition."),
      thread("f2","Pollen Veil","II","BLUNT","TIDE",4,[bit(3),bit(2)],"Defensive-leaning two-BIT attack."),
      thread("f3","Old Growth","III","SLASH","GROVE",5,[bit(4),bit(3)],"Slow, reliable two-BIT finisher."),
      ego("fe","Heartwood Oath","BLUNT","GROVE",8,[bit(4),bit(3),bit(3)],{GROVE:2,TIDE:1},9,"A steady EGO that rewards a patient team.")
    ]
  },
  {
    id:"kip", name:"Kip", title:"Starry-Eyed Courier", rarity:"Rare", role:"Speed skirmisher",
    affinity:"LUMEN", hp:105, maxHp:105, speedRange:[6,10], corruzione:38, offense:28, defense:22, deploymentOrder:7,
    resistances:{SLASH:1,PIERCE:.75,BLUNT:1},
    threads:[
      thread("k1","Parcel Dart","I","PIERCE","LUMEN",3,[bit(2),bit(2)],"Fast two-BIT poke."),
      thread("k2","Shortcut Slash","II","SLASH","TIDE",4,[bit(3),bit(3)],"Reliable two-BIT attack for early resolution."),
      thread("k3","Express Delivery","III","PIERCE","PRISM",3,[bit(4,{excision:true}),bit(4),bit(4)],"Three-BIT finisher; its first BIT can Excision an Unbreakable BIT."),
      ego("ke","Meteor Dispatch","PIERCE","LUMEN",8,[bit(4),bit(4),bit(3)],{LUMEN:2,TIDE:1},10,"A fast multi-BIT EGO strike.")
    ]
  },
  {
    id:"bloom", name:"Bloom", title:"Petal Dancer", rarity:"Rare", role:"Resonance support",
    affinity:"PRISM", hp:116, maxHp:116, speedRange:[4,8], corruzione:34, offense:26, defense:27, deploymentOrder:8,
    resistances:{SLASH:.75,PIERCE:1,BLUNT:1},
    threads:[
      thread("b1","Petal Waltz","I","SLASH","PRISM",3,[bit(2),bit(2)],"Low-pressure affinity link."),
      thread("b2","Chorus of Seeds","II","PIERCE","GROVE",4,[bit(3),bit(2),bit(2)],"Three-BIT bridge for affinity sequencing."),
      thread("b3","Full Bloom","III","BLUNT","PRISM",4,[bit(4),bit(4)],"Two-BIT strike for a completed sequence."),
      ego("be","Garden of Stars","BLUNT","PRISM",8,[bit(4),bit(4),bit(3)],{PRISM:2,GROVE:1},10,"A resonance-focused EGO finisher.")
    ]
  },
  {
    id:"nix", name:"Nix", title:"Little Tidecaller", rarity:"Rare", role:"Evasive disruptor",
    affinity:"TIDE", hp:112, maxHp:112, speedRange:[5,9], corruzione:30, offense:27, defense:25, deploymentOrder:9,
    resistances:{SLASH:.75,PIERCE:1,BLUNT:1},
    threads:[
      thread("n1","Ripple Needle","I","PIERCE","TIDE",3,[bit(2),bit(2)],"Quick two-BIT precision attack."),
      thread("n2","Undertow","II","SLASH","UMBRA",4,[bit(3),bit(2)],"A defensive evade THREAD that creates a safe response window.",{defense:"EVADE",defenseLevel:2}),
      thread("n3","Drowning Moon","III","BLUNT","TIDE",4,[bit(4),bit(3),bit(3)],"Three-BIT pressure with a stable opening."),
      ego("ne","Abyssal Lantern","PIERCE","TIDE",8,[bit(4),bit(4),bit(3)],{TIDE:2,UMBRA:1},10,"A focused EGO strike from the deep.")
    ]
  }
]);

export function getCharacterDefinition(id) {
  return CHARACTER_CATALOG.find(character => character.id === id) ?? null;
}

export function validateCharacterCatalog(catalog = CHARACTER_CATALOG) {
  const errors = [];
  const ids = new Set();
  const validStatuses = new Set(["RUPTURE","BURN","SINKING"]);
  const validAffinities = new Set(["LUMEN","EMBER","TIDE","GROVE","UMBRA","PRISM"]);
  const validDefenses = new Set(["GUARD","EVADE","COUNTER"]);
  for (const character of catalog) {
    if (!character.id || ids.has(character.id)) errors.push("Missing or duplicate character id: " + character.id);
    ids.add(character.id);
    if (!Array.isArray(character.threads)) { errors.push(character.id + ": missing THREAD list"); continue; }
    const normal = character.threads.filter(item => !item.ego);
    const egos = character.threads.filter(item => item.ego);
    if (normal.length !== 3) errors.push(character.id + ": expected exactly three normal THREADs");
    if (egos.length !== 1) errors.push(character.id + ": expected exactly one EGO THREAD");
    for (const item of character.threads) {
      if (!item.id || !item.name || !item.bits?.length) errors.push(character.id + ": incomplete THREAD " + item.id);
      if (!validAffinities.has(item.affinity)) errors.push(character.id + "/" + item.id + ": unknown affinity " + item.affinity);
      if (item.defense && !validDefenses.has(item.defense)) errors.push(character.id + "/" + item.id + ": unsupported defense " + item.defense);
      for (const coin of item.bits ?? []) {
        for (const payload of [coin.onHit, coin.onHead, coin.onTail]) {
          if (payload?.status && !validStatuses.has(payload.status)) errors.push(character.id + "/" + item.id + ": unsupported status " + payload.status);
        }
      }
      if (item.ego && (!item.cost || !Object.keys(item.cost).length || !(item.corruzioneCost > 0))) {
        errors.push(character.id + ": EGO must define affinity cost and Corruzione cost");
      }
    }
  }
  return errors;
}
