import test from "node:test";
import assert from "node:assert/strict";
import {
  bitOneChance, resolveCollision, resolveOneSidedAttack, rollTurnSpeeds, createUnitState,
  canPayEgoCost, payEgoCost, resolveGuard, resolveEvade, applyDamage,
  addStatus, consumeStatus, useEgo
} from "./combat-engine.js";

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

test("combat page module parses and exposes required interaction controls",()=>{
  const html=readFileSync(new URL("./combat.html",import.meta.url),"utf8");
  const marker='<script type="module">';
  const start=html.indexOf(marker)+marker.length;
  const end=html.indexOf("</script>",start);
  const source=html.slice(start,end);
  assert.ok(source,"module script exists");
  const executable=source.split("\n").filter(line=>!line.startsWith("import ")).join("\n");
  assert.doesNotThrow(()=>new Function(executable));
  for(const id of ["enemyField","allyField","dashboard","skillList","targetList","guardBtn","evadeBtn","counterBtn","commitBtn","clashView"])
    assert.match(html,new RegExp('id="'+id+'"'));
});
