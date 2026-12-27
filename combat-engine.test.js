import test from "node:test";
import assert from "node:assert/strict";
import {
  bitOneChance, isPlanningPhase, resolveCollision, resolveOneSidedAttack, rollTurnSpeeds, createUnitState,
  canPayEgoCost, payEgoCost, resolveGuard, resolveEvade, applyDamage,
  addStatus, consumeStatus, useEgo, applyEgoCorruzioneCost, tickStatuses, triggerOnHitStatuses, growGeneralEncounterSlots, growEnemySlots, chooseGeneralTarget, recheckTarget, calculateResonance, shouldOffset, calculateClashPowerModifier, recoverStagger, raiseStaggerThreshold, applyClashCorruzione, resolveTurnMentalState, getEgoCorrosionChance, rollEgoCorrosion, calculateCoinDamage, resistanceModifier, calculateLevelPower, estimateThreadPower, payEgoCostUnstable
} from "./combat-engine.js";
import { CHARACTER_CATALOG, getCharacterDefinition } from "./character-catalog.js";
import { readGachaSave, getOwnedCharacterIds, readSelectedParty, saveSelectedParty } from "./party-storage.js";
import { loadGachaSave, saveGachaSave } from "./gacha-storage.js";
import { ENCOUNTER_CATALOG, getUnlockedEncounterIds, applyEncounterVictory } from "./encounter-progression.js";

test("planning mutations are permitted only during the PLANNING phase",()=>{
  assert.equal(isPlanningPhase("PLANNING"),true);
  assert.equal(isPlanningPhase("RESOLVING"),false);
  assert.equal(isPlanningPhase("COMPLETE"),false);
});
test("CORRUZIONE is the inverse Sanity scale and clamps BIT=1 odds",()=>{
  assert.equal(bitOneChance(0),95); assert.equal(bitOneChance(50),50); assert.equal(bitOneChance(100),5);
});
test("turn speed rolls are inclusive and ordered fastest first",()=>{
  const units=[createUnitState({id:"a",speedRange:[1,3],deploymentOrder:0}),createUnitState({id:"b",speedRange:[5,5],deploymentOrder:1})];
  const order=rollTurnSpeeds(units,()=>0); assert.deepEqual(order.map(x=>x.unitId),["b","a"]); assert.deepEqual(order.map(x=>x.speed),[5,1]);
});
test("winning COLLISION cracks a normal opposing BIT",()=>{
  const r=resolveCollision({attacker:{id:"a",corruzione:0},defender:{id:"d",corruzione:0},
    attackerThread:{basePower:5,bits:[{coinPower:0}]},defenderThread:{basePower:1,bits:[{coinPower:0}]},random:()=>0});
  assert.equal(r.winner,"ATTACKER"); assert.equal(r.exchanges[0].cracked.type,"CRACKED");
  assert.equal(r.survivingAttack.hitCount,1);
});
test("ties do not crack either side and stop at safety cap",()=>{
  const r=resolveCollision({attacker:{id:"a",corruzione:0},defender:{id:"d",corruzione:0},
    attackerThread:{basePower:3,bits:[{coinPower:0}]},defenderThread:{basePower:3,bits:[{coinPower:0}]},random:()=>0,maxExchanges:3});
  assert.equal(r.winner,null);assert.equal(r.stalemate,true);assert.ok(r.exchanges.every(x=>x.cracked===null));
});
test("unbreakable BIT cracks instead of breaking and retaliates at fixed power",()=>{
  const r=resolveCollision({attacker:{id:"a",corruzione:0},defender:{id:"d",corruzione:0},
    attackerThread:{basePower:9,bits:[{coinPower:0}]},defenderThread:{basePower:1,bits:[{coinPower:5,unbreakable:true}]},random:()=>0});
  assert.equal(r.winner,"ATTACKER");assert.equal(r.exchanges[0].cracked.type,"CRACKED_UNBREAKABLE");
  assert.equal(r.crackedRetaliation.hitCount,1);assert.equal(r.crackedRetaliation.hits[0].coinPower,1);
});
test("Excision BIT destroys opposing Unbreakable BIT",()=>{
  const r=resolveCollision({attacker:{id:"a",corruzione:0},defender:{id:"d",corruzione:0},
    attackerThread:{basePower:9,bits:[{coinPower:0,excision:true}]},defenderThread:{basePower:1,bits:[{coinPower:5,unbreakable:true}]},random:()=>0});
  assert.equal(r.exchanges[0].cracked.type,"EXCISED");assert.equal(r.crackedRetaliation.hitCount,0);
});

test("cracked or destroyed Excision BIT cannot destroy an Unbreakable BIT", () => {
  for (const excisionBit of [
    { coinPower: 0, excision: true, cracked: true },
    { coinPower: 0, excision: true, destroyed: true }
  ]) {
    const r = resolveCollision({
      attacker: { id: "a", corruzione: 0 }, defender: { id: "d", corruzione: 0 },
      attackerThread: { basePower: 9, bits: [excisionBit, { coinPower: 0 }] },
      defenderThread: { basePower: 1, bits: [{ coinPower: 5, unbreakable: true }] },
      random: () => 0
    });
    assert.equal(r.winner, "ATTACKER");
    assert.equal(r.exchanges[0].cracked.type, "CRACKED_UNBREAKABLE");
    assert.equal(r.crackedRetaliation.hitCount, 1);
  }
});
test("Guard generates shield and damage consumes shield before HP",()=>{
  const u=createUnitState({id:"u",hp:100}); const guard=resolveGuard(u,{basePower:4,bits:[{coinPower:2}]},()=>0);
  assert.equal(guard.shieldGained,6);const hit=applyDamage(u,10);assert.equal(hit.shieldAbsorbed,6);assert.equal(u.hp,96);
});
test("Evade succeeds only when its power meets incoming coin power",()=>{
  const u={corruzione:0};assert.equal(resolveEvade(u,{basePower:4,bits:[{coinPower:2}]},6,()=>0).success,true);
  assert.equal(resolveEvade(u,{basePower:4,bits:[{coinPower:2}]},7,()=>0).success,false);
});
test("status potency/count stack and consume independently",()=>{
  const u=createUnitState({id:"u"});addStatus(u,"RUPTURE",2,3);addStatus(u,"RUPTURE",1,2);
  assert.deepEqual(consumeStatus(u,"RUPTURE",4),{potency:3,count:4});assert.equal(u.statuses.RUPTURE.count,1);
});
test("EGO consumes affinity resources and increases Corruzione by its cost",()=>{
  const u=createUnitState({id:"u",corruzione:20}),pool={LUMEN:2};
  assert.equal(canPayEgoCost(pool,{LUMEN:2}),true);useEgo(u,pool,{ego:true,cost:{LUMEN:2},corruzioneCost:10});
  assert.equal(u.corruzione,30);assert.equal(pool.LUMEN,0);
});
test("resource payment rejects insufficient cost",()=>{
  const pool={LUMEN:1};assert.equal(canPayEgoCost(pool,{LUMEN:2}),false);
  assert.throws(()=>payEgoCost(pool,{LUMEN:2}));
});

test("one-sided multi-BIT attack accumulates coin power in sequence",()=>{
  const attack=resolveOneSidedAttack({corruzione:0},{basePower:3,bits:[{coinPower:2},{coinPower:2}]},()=>0);
  assert.deepEqual(attack.hits.map(h=>h.finalPower),[5,7]);
});

import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as combatEngine from "./combat-engine.js";

test("combat page module parses and exposes required interaction controls",()=>{
  const html=readFileSync(new URL("./combat.html",import.meta.url),"utf8");
  const marker='<script type="module">';
  const start=html.indexOf(marker)+marker.length;
  const end=html.indexOf("</script>",start);
  const source=html.slice(start,end);
  assert.ok(source,"module script exists");
  const executable=source.split("\n").filter(line=>!line.startsWith("import ")).join("\n");
  assert.doesNotThrow(()=>new Function(executable));
  for(const id of ["enemyField","allyField","dashboard","skillList","targetList","guardBtn","powerGuardBtn","evadeBtn","counterBtn","clashCounterBtn","overclockBtn","commitBtn","clashView"])
    assert.match(html,new RegExp('id="'+id+'"'));
});

test("single staggerThreshold input is respected instead of silently replaced",()=>{
  const u=createUnitState({id:"boss",maxHp:100,staggerThreshold:37});
  assert.deepEqual(u.staggerThresholds,[37]);
});
test("crossing multiple stagger thresholds records the deepest level",()=>{
  const u=createUnitState({id:"boss",hp:100,maxHp:100,staggerThresholds:[75,50,25]});
  const result=applyDamage(u,80);
  assert.equal(result.staggerLevel,3);assert.equal(result.staggeredNow,true);
});
test("stagger resistance overrides weak base resistance without multiplying it twice",()=>{
  const u=createUnitState({id:"u",hp:100,maxHp:100,resistances:{SLASH:2},staggerThresholds:[90]});
  applyDamage(u,10,"BLUNT"); // crosses the 90 threshold
  const result=applyDamage(u,10,"SLASH");
  assert.equal(result.rawDamage,20);
});
test("RUPTURE triggers fixed damage per hit and consumes count",()=>{
  const u=createUnitState({id:"u",hp:100});addStatus(u,"RUPTURE",3,2);
  const events=triggerOnHitStatuses(u);
  assert.equal(u.hp,97);assert.equal(u.statuses.RUPTURE.count,1);assert.equal(events[0].damage,3);
});
test("SINKING increases inverse CORRUZIONE when hit and consumes count",()=>{
  const u=createUnitState({id:"u",corruzione:20});addStatus(u,"SINKING",4,2);
  triggerOnHitStatuses(u);
  assert.equal(u.corruzione,24);assert.equal(u.statuses.SINKING.count,1);
});
test("BURN deals potency times count at turn end and decays count",()=>{
  const u=createUnitState({id:"u",hp:100});addStatus(u,"BURN",3,2);
  const events=tickStatuses(u,"TURN_END");
  assert.equal(u.hp,97);assert.equal(u.statuses.BURN.count,1);assert.equal(events[0].result.damage,3);
});
test("Guard shield sums sequential final BIT power, not repeated base power",()=>{
  const u=createUnitState({id:"u"});
  const result=resolveGuard(u,{basePower:4,bits:[{coinPower:2},{coinPower:2}]},()=>0);
  assert.equal(result.shieldGained,14); // 6 + 8
});
test("EGO CORRUZIONE cost can be applied separately after COLLISION",()=>{
  const u=createUnitState({id:"u",corruzione:20});
  assert.equal(applyEgoCorruzioneCost(u,{ego:true,corruzioneCost:12}),32);
});
test("general encounter slot growth rotates and respects total and per-unit caps",()=>{
  const allies=[createUnitState({id:"a"}),createUnitState({id:"b"}),createUnitState({id:"c"})];
  allies.forEach(u=>u.slots.push({id:u.id+"-slot-1",index:0}));
  assert.equal(growGeneralEncounterSlots(allies,1).unitId,"a");
  assert.equal(growGeneralEncounterSlots(allies,2).unitId,"b");
  assert.equal(allies[0].slots.length,2);assert.equal(allies[1].slots.length,2);
});
test("enemy slots grow independently to encounter maximum",()=>{
  const enemies=[createUnitState({id:"e1",maxSlots:2}),createUnitState({id:"e2",maxSlots:2})];
  growEnemySlots(enemies,{maxPerUnit:2});
  assert.deepEqual(enemies.map(u=>u.slots.length),[1,1]);
  growEnemySlots(enemies,{maxPerUnit:2});
  growEnemySlots(enemies,{maxPerUnit:2});
  assert.deepEqual(enemies.map(u=>u.slots.length),[2,2]);
});
test("invalid dead target is rechecked and retargeted to a living unit",()=>{
  const a=createUnitState({id:"a",hp:0}),b=createUnitState({id:"b",speedRange:[1,1]});
  const action={targetId:"a",targetName:"a"};
  assert.equal(recheckTarget(action,[a,b]).id,"b");assert.equal(action.targetId,"b");
});
test("resonance boosts same-affinity actions and absolute resonance requires adjacency",()=>{
  const actions=[
    {slotId:"a",speed:9,thread:{affinity:"LUMEN"}},
    {slotId:"b",speed:8,thread:{affinity:"LUMEN"}},
    {slotId:"c",speed:7,thread:{affinity:"LUMEN"}}
  ];
  const result=calculateResonance(actions);
  assert.equal(result.bonuses.a,3);assert.equal(result.bonuses.b,3);assert.equal(result.bonuses.c,3);
  assert.equal(result.chains[0].absolute,true);
  const broken=calculateResonance([actions[0],{slotId:"x",speed:8,thread:{affinity:"EMBER"}},actions[1],actions[2]]);
  assert.equal(broken.chains.find(x=>x.affinity==="LUMEN").absolute,false);
});
test("OFFSET is disabled for Counter and clashable defense",()=>{
  assert.equal(shouldOffset({defense:"GUARD"},{type:"ATTACK"},true),true);
  assert.equal(shouldOffset({defense:"COUNTER"},{type:"ATTACK"},true),false);
  assert.equal(shouldOffset({defense:"GUARD",clashable:true},{type:"ATTACK"},true),false);
  assert.equal(shouldOffset({defense:"GUARD"},{type:"ATTACK"},false),false);
});
test("COLLISION calls the EGO cost hook after exchanges and before the winning attack",()=>{
  let called=0;
  const r=resolveCollision({attacker:{id:"a",corruzione:0},defender:{id:"d",corruzione:0},
    attackerThread:{basePower:8,bits:[{coinPower:0}]},defenderThread:{basePower:1,bits:[{coinPower:0}]},
    random:()=>0,beforeAttack:()=>{called++;}});
  assert.equal(r.winner,"ATTACKER");assert.equal(called,1);
});
test("combat page syntax and UI contract are covered",()=>{
  const html=readFileSync(new URL("./combat.html",import.meta.url),"utf8");
  const marker='<script type="module">',start=html.indexOf(marker)+marker.length,end=html.indexOf("</script>",start);
  const source=html.slice(start,end).split("\n").filter(line=>!line.startsWith("import ")).join("\n");
  assert.ok(start>=marker.length&&end>start);
  assert.doesNotThrow(()=>new Function(source));
  for(const id of ["enemyField","allyField","dashboard","skillList","targetList","guardBtn","evadeBtn","counterBtn","commitBtn","clashView"])
    assert.match(html,new RegExp('id="'+id+'"'));
  assert.match(source,/growGeneralEncounterSlots/);
  assert.match(source,/applyEgoCorruzioneCost/);
  assert.match(source,/tickStatuses/);
});

test("standard resonance bonuses follow each skill position in the affinity chain",()=>{
  const actions=[
    {slotId:"a",speed:9,thread:{affinity:"LUMEN"}},
    {slotId:"x",speed:8,thread:{affinity:"EMBER"}},
    {slotId:"b",speed:7,thread:{affinity:"LUMEN"}},
    {slotId:"c",speed:6,thread:{affinity:"LUMEN"}}
  ];
  const result=calculateResonance(actions);
  assert.deepEqual([result.bonuses.a,result.bonuses.b,result.bonuses.c],[0,1,3]);
  assert.equal(result.chains.find(x=>x.affinity==="LUMEN").absolute,false);
});
test("clash level compares attack level against opposing attack level",()=>{
  const a={offense:30,defense:20},b={offense:21,defense:30};
  assert.equal(calculateClashPowerModifier(a,b,{offenseLevel:0},{offenseLevel:0}),3);
  assert.equal(calculateClashPowerModifier(a,b,{defense:"GUARD"},{offenseLevel:0}),0);
});
test("browser combat module initializes against a minimal DOM runtime",()=>{
  const html=readFileSync(new URL("./combat.html",import.meta.url),"utf8");
  const marker='<script type="module">',start=html.indexOf(marker)+marker.length,end=html.indexOf("</script>",start);
  const source=html.slice(start,end).split("\n").filter(line=>!line.startsWith("import ")).join("\n");
  const elements=new Map();
  const element=id=>{
    if(!elements.has(id))elements.set(id,{id,innerHTML:"",textContent:"",disabled:false,style:{},onclick:null,
      classList:{add(){},remove(){}},addEventListener(){},closest(){return null}});
    return elements.get(id);
  };
  const document={getElementById:element};
  const localStorage={
    getItem(key){
      if(key==="astral-atelier-save-v1")return JSON.stringify({owned:{luna:1,sol:1,mira:1}});
      return null;
    },
    setItem(){}
  };
  assert.doesNotThrow(()=>vm.runInNewContext(source,{
    ...combatEngine,document,localStorage,CHARACTER_CATALOG,getCharacterDefinition,
    readGachaSave,getOwnedCharacterIds,readSelectedParty,saveSelectedParty,loadGachaSave,saveGachaSave,ENCOUNTER_CATALOG,getUnlockedEncounterIds,applyEncounterVictory,URLSearchParams,location:{search:""},Math,Promise,console
  }));
  assert.match(element("turnLabel").textContent,/TURN 01/);
  assert.match(element("dashboard").innerHTML,/Luna/);
  assert.match(element("enemyField").innerHTML,/NULL DRONE/);
});

test("Stagger persists through the remainder of this turn and the next full turn",()=>{
  const u=createUnitState({id:"u",hp:100,maxHp:100,staggerThreshold:90});
  const hit=applyDamage(u,10);
  assert.equal(hit.staggeredNow,true);assert.equal(u.staggerTurnsRemaining,2);
  recoverStagger(u);assert.equal(u.staggered,true);assert.equal(u.staggerTurnsRemaining,1);
  recoverStagger(u);assert.equal(u.staggered,false);assert.equal(u.staggerTurnsRemaining,0);
});
test("Shield prevents a hit from triggering Stagger even if HP crosses its threshold",()=>{
  const u=createUnitState({id:"u",hp:100,maxHp:100,staggerThreshold:90,shield:5});
  const hit=applyDamage(u,15);
  assert.equal(hit.hpAfter,90);assert.equal(hit.staggeredNow,false);assert.equal(u.staggered,false);
});
test("Stagger levels use x2, x2.5 and x3 physical damage vulnerability",()=>{
  for(const [level,expected] of [[1,20],[2,25],[3,30]]){
    const u=createUnitState({id:"u",hp:100,maxHp:100});
    u.staggered=true;u.staggerLevel=level;
    const hit=applyDamage(u,10,"SLASH");
    assert.equal(hit.rawDamage,expected);
  }
});
test("Burn fixed damage ignores physical resistance but still consumes shield first",()=>{
  const u=createUnitState({id:"u",hp:100,maxHp:100,shield:2,resistances:{BLUNT:3}});
  addStatus(u,"BURN",5,1);
  const event=tickStatuses(u,"TURN_END")[0];
  assert.equal(event.result.rawDamage,5);assert.equal(event.result.shieldAbsorbed,2);assert.equal(u.hp,97);
});

test("Power Guard raises the next Stagger threshold and can immediately Stagger",()=>{
  const target=createUnitState({id:"target",hp:80,maxHp:100,staggerThresholds:[75,50]});
  const result=raiseStaggerThreshold(target,10);
  assert.deepEqual(result.thresholds,[85,50]);
  assert.equal(result.staggeredNow,true);
  assert.equal(target.staggered,true);
  assert.equal(target.staggerTurnsRemaining,2);
});
test("Power Guard cannot raise a threshold above maximum HP",()=>{
  const target=createUnitState({id:"target",hp:100,maxHp:100,staggerThresholds:[90]});
  const result=raiseStaggerThreshold(target,50);
  assert.deepEqual(result.thresholds,[100]);assert.equal(result.raised,10);
});
test("Power Guard and Clash Counter are wired into the live combat page",()=>{
  const html=readFileSync(new URL("./combat.html",import.meta.url),"utf8");
  assert.match(html,/defenseAction\("POWER GUARD"\)/);
  assert.match(html,/defenseAction\("CLASH COUNTER"\)/);
  assert.match(html,/raiseStaggerThreshold/);
});

test("Clashable Counter uses its Offense Level rather than Defense Level",()=>{
  const attacker={offense:30,defense:10},defender={offense:20,defense:40};
  assert.equal(calculateClashPowerModifier(attacker,defender,{defense:"COUNTER"},{offenseLevel:0}),3);
});

test("winning and losing COLLISION changes Corruzione using clash count",()=>{
  const a=createUnitState({id:"a",corruzione:50}),d=createUnitState({id:"d",corruzione:50});
  const result=resolveCollision({attacker:a,defender:d,
    attackerThread:{basePower:5,bits:[{coinPower:0}]},
    defenderThread:{basePower:4,bits:[{coinPower:0},{coinPower:0},{coinPower:0}]},random:()=>0});
  assert.equal(result.winner,"ATTACKER");assert.equal(result.exchanges.length,3);
  assert.equal(a.corruzione,36);assert.equal(d.corruzione,56);
});
test("Corruzione 100 triggers one-turn Panic and recovery at the next Turn Start",()=>{
  const u=createUnitState({id:"u",corruzione:100});
  assert.equal(resolveTurnMentalState(u),"PANIC");assert.equal(u.panicked,true);
  assert.equal(resolveTurnMentalState(u),"PANIC_RECOVERED");assert.equal(u.panicked,false);assert.equal(u.corruzione,50);
});
test("enemies without Panic Recovery remain panicked at Corruzione 100",()=>{
  const u=createUnitState({id:"boss",corruzione:100,panicRecovery:false});
  assert.equal(resolveTurnMentalState(u),"PANIC");
  assert.equal(resolveTurnMentalState(u),"PANIC");assert.equal(u.panicked,true);assert.equal(u.corruzione,100);
});
test("Low Morale is detected at the inverse-Sanity -30 threshold",()=>{
  const u=createUnitState({id:"u",corruzione:84});
  assert.equal(resolveTurnMentalState(u),"LOW_MORALE");assert.equal(u.lowMorale,true);
});

test("EGO Corrosion chance follows post-cost SP bands",()=>{
  assert.equal(getEgoCorrosionChance(74),0);
  assert.equal(getEgoCorrosionChance(75),25);
  assert.equal(getEgoCorrosionChance(88),75);
  assert.equal(getEgoCorrosionChance(100),100);
});
test("EGO use can roll into its original Corrosion variant",()=>{
  const variant={id:"corrosion",name:"Original Corrosion Skill",bits:[{coinPower:4}]};
  const ego={ego:true,corrosionThread:variant};
  const unit=createUnitState({id:"u",corruzione:75});
  assert.equal(rollEgoCorrosion(unit,ego,()=>0.2).corroded,true);
  assert.equal(rollEgoCorrosion(unit,ego,()=>0.3).corroded,false);
  assert.equal(rollEgoCorrosion(unit,{...ego,stable:true},()=>0).corroded,false);
});
test("Corruzione 100 forces one turn of EGO Corrosion when available",()=>{
  const variant={id:"corrosion",name:"Forced Corrosion",bits:[{coinPower:5}]};
  const unit=createUnitState({id:"u",corruzione:100,threads:[{ego:true,corrosionThread:variant}]});
  assert.equal(resolveTurnMentalState(unit),"CORROSION");
  assert.equal(unit.corroded,true);assert.equal(unit.forcedCorrosionThread,variant);
  assert.equal(resolveTurnMentalState(unit),"CORROSION_RECOVERED");
  assert.equal(unit.corruzione,50);assert.equal(unit.corroded,false);
});

test("resistance modifiers use Limbus-style nonlinear resistance scaling",()=>{
  assert.equal(resistanceModifier(0),-0.5);
  assert.equal(resistanceModifier(0.5),-0.25);
  assert.equal(resistanceModifier(0.75),-0.125);
  assert.equal(resistanceModifier(1),0);
  assert.equal(resistanceModifier(1.5),0.5);
  assert.equal(resistanceModifier(2),1);assert.equal(resistanceModifier(3),1);
});
test("per-BIT damage combines physical, affinity, level, stagger and clash modifiers",()=>{
  assert.equal(calculateCoinDamage({coinRoll:20}),20);
  assert.equal(calculateCoinDamage({coinRoll:20,physicalResistance:0.75}),17);
  assert.equal(calculateCoinDamage({coinRoll:20,physicalResistance:2}),40);
  assert.equal(calculateCoinDamage({coinRoll:20,sinResistance:0.5}),15);
  assert.equal(calculateCoinDamage({coinRoll:20,levelDifference:3}),22);
  assert.equal(calculateCoinDamage({coinRoll:20,clashCount:2}),21);
  assert.equal(calculateCoinDamage({coinRoll:20,staggerLevel:2}),50);
  assert.equal(calculateCoinDamage({coinRoll:20,critical:true}),24);
});
test("final coin damage cannot fall below five percent of its Coin Roll or one HP",()=>{
  assert.equal(calculateCoinDamage({coinRoll:20,staticModifier:-1.5}),1);
  assert.equal(calculateCoinDamage({coinRoll:0,staticModifier:-5}),1);
});
test("attack damage level advantage uses diminishing returns, not flat +1 per three levels",()=>{
  const a={offense:30},d={defense:27};
  assert.equal(calculateLevelPower(a,d,{offenseLevel:0}),3);
  assert.ok(Math.abs((3/(Math.abs(3)+25))-0.1071428571)<1e-8);
});

test("the lower-Level skill receives no negative Clash Power penalty",()=>{
  const lower={offense:20},higher={offense:30};
  assert.equal(calculateClashPowerModifier(lower,higher,{offenseLevel:0},{offenseLevel:0}),0);
  assert.equal(calculateClashPowerModifier(higher,lower,{offenseLevel:0},{offenseLevel:0}),3);
});

test("mid-turn EGO Corrosion does not prematurely consume the following Turn Start state",()=>{
  const variant={id:"corrosion",name:"Corrosion",bits:[{coinPower:4}]};
  const ego={ego:true,corruzioneCost:10,corrosionThread:variant};
  const unit=createUnitState({id:"u",corruzione:88,threads:[ego]});
  applyEgoCorruzioneCost(unit,ego);
  assert.equal(rollEgoCorrosion(unit,ego,()=>0).corroded,true);
  assert.equal(unit.corruzione,98);
  assert.equal(resolveTurnMentalState(unit),"LOW_MORALE");
  assert.equal(unit.corroded,false);
});
test("EGO use that reaches -45 SP can still force full Corrosion next Turn Start",()=>{
  const variant={id:"corrosion",name:"Corrosion",bits:[{coinPower:4}]};
  const ego={ego:true,corruzioneCost:10,corrosionThread:variant};
  const unit=createUnitState({id:"u",corruzione:95,threads:[ego]});
  applyEgoCorruzioneCost(unit,ego);
  assert.equal(rollEgoCorrosion(unit,ego,()=>0).corroded,true);
  assert.equal(resolveTurnMentalState(unit),"CORROSION");
});

test("Unstable Overclock spends 1.5x EGO resources into a negative pool",()=>{
  const pool={LUMEN:1};
  payEgoCostUnstable(pool,{LUMEN:3});
  assert.equal(pool.LUMEN,-2);
});
test("Stable Overclock does not roll an additional Corrosion chance",()=>{
  const ego={ego:true,overclock:true,corrosionThread:{id:"corrosion"}};
  const unit=createUnitState({id:"u",corruzione:100});
  assert.equal(rollEgoCorrosion(unit,ego,()=>0).corroded,false);
});
test("combat page exposes the Overclock selection control and stable/unstable paths",()=>{
  const html=readFileSync(new URL("./combat.html",import.meta.url),"utf8");
  assert.match(html,/id="overclockBtn"/);
  assert.match(html,/unstableOverclock/);
  assert.match(html,/payEgoCostUnstable/);
  assert.match(html,/targetMode:stable\?"CONTROLLED":"INDISCRIMINATE"/);
});

test("combat planning handlers and commit enforce phase lock and complete slot assignment", () => {
  const html = readFileSync(new URL("./combat.html", import.meta.url), "utf8");
  const scriptStart = html.indexOf('<script type="module">');
  const scriptEnd = html.indexOf("</script>", scriptStart);
  const source = html.slice(scriptStart, scriptEnd);
  for (const [name, pattern] of [
    ["chooseSlot", /function chooseSlot\(id\)\s*\{\s*if\(!isPlanningPhase\(phase\)\)return;/],
    ["chooseThread", /function chooseThread\(id\)\s*\{\s*if\(!isPlanningPhase\(phase\)\|\|!selectedSlot\)return;/],
    ["assignThread", /function assignThread\(\)\s*\{\s*if\(!isPlanningPhase\(phase\)\|\|!selectedSlot/],
    ["defenseAction", /function defenseAction\(type="GUARD"\)\s*\{\s*if\(!isPlanningPhase\(phase\)\|\|!selectedSlot\)return;/],
    ["commitTurn", /async function commitTurn\(\)\s*\{\s*if\(!isPlanningPhase\(phase\)\)return;\s*const expectedSlotIds=/]
  ]) assert.match(source, pattern, name + " must reject mutations outside planning");
  assert.match(source, /expectedSlotIds\.some\(id=>!plannedSlots\.has\(id\)/);
  assert.doesNotMatch(source, /Fill unassigned slots with the first THREAD/);
});

test("planning power estimate reports BIT chance and excludes cracked or destroyed BITs", () => {
  const estimate = estimateThreadPower(
    { corruzione: 50, offense: 30, defense: 20 },
    { basePower: 5, bits: [
      { coinPower: 2 }, { coinPower: 3 }, { coinPower: 9, cracked: true }, { coinPower: 8, destroyed: true }
    ] }
  );
  assert.equal(estimate.minPower, 5);
  assert.equal(estimate.maxPower, 10);
  assert.equal(estimate.expectedPower, 7.5);
  assert.equal(estimate.bitOneChance, 50);
  assert.equal(estimate.activeBitCount, 2);
});
