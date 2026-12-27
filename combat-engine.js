/**
 * PACKET COLLISION — deterministic combat kernel.
 * Original code; recreates documented combat structures with original names.
 * Data is explicit and randomness is injectable for repeatable fixtures.
 */
export const LIMITS = Object.freeze({ CORRUZIONE_MIN: 0, CORRUZIONE_MAX: 100, COLLISION_EXCHANGES: 99, ALLY_DASHBOARD_SLOTS: 12, UNIT_MAX_SLOTS: 3 });
export const RESONANCE_LEVEL_BONUS = Object.freeze([0,0,1,3,3,5,5,7,7,9,9,11,11]);
export const ABSOLUTE_RESONANCE_LEVEL_BONUS = Object.freeze([0,0,0,3,5,5,7,7,9,9,11,11,13]);
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const isPlanningPhase = phase => phase === "PLANNING";

export function bitOneChance(corruzione = 50) {
  return clamp(95 - clamp(corruzione, 0, 100) * 0.9, 5, 95);
}
export function makeRandom(seed = Date.now()) {
  let t = seed >>> 0;
  return () => { t += 0x6D2B79F5; let x=t; x=Math.imul(x^(x>>>15),x|1); x^=x+Math.imul(x^(x>>>7),x|61); return ((x^(x>>>14))>>>0)/4294967296; };
}
export function rollInclusive([min,max], random=Math.random) { return min+Math.floor(random()*(max-min+1)); }

export function normalizeThread(thread) {
  if (!thread || !Array.isArray(thread.bits) || !thread.bits.length) throw new Error("A THREAD must contain at least one BIT.");
  return {...thread, basePower:Number(thread.basePower??0), bits:thread.bits.map((b,i)=>({
    id:b.id??`bit-${i+1}`, coinPower:Number(b.coinPower??0), unbreakable:Boolean(b.unbreakable),
    excision:Boolean(b.excision), cracked:Boolean(b.cracked), destroyed:Boolean(b.destroyed),
    fixedPower:b.fixedPower??null, onHead:b.onHead??null, onTail:b.onTail??null, onHit:b.onHit??null
  }))};
}
const activeBits = t => t.bits.filter(b=>!b.destroyed && (!b.cracked || b.unbreakable));
const clashBits = t => t.bits.filter(b=>!b.destroyed && !b.cracked);
function rollCoin(unit, bit, random, modifiers={}) {
  const heads=random()*100<bitOneChance(unit.corruzione??50);
  let coinPower=bit.fixedPower??bit.coinPower;
  coinPower += modifiers.coinPower??0;
  if (modifiers.forceZero) coinPower=0;
  return {id:bit.id,result:heads?1:0,coinPower, power:heads?coinPower:0,
    unbreakable:bit.unbreakable,excision:bit.excision,
    payload:heads?bit.onHead:bit.onTail,onHit:bit.onHit};
}
function rollClashSide(unit,thread,random,modifiers={}) {
  const rolls=clashBits(thread).map(bit=>rollCoin(unit,bit,random,modifiers));
  return {power:Math.max(0,thread.basePower+(thread.clashPower??0)+(modifiers.basePower??0)+rolls.reduce((s,r)=>s+r.power,0)),rolls};
}
function loseClashCoin(loser,winner) {
  const candidates=clashBits(loser);
  if(!candidates.length)return null;
  const bit=candidates[0];
  if(bit.unbreakable){
    bit.cracked=true; bit.fixedPower=1;
    if(winner.bits.some(b=>b.excision&&!b.cracked&&!b.destroyed)) {
      bit.destroyed=true;
      return {id:bit.id,type:"EXCISED"};
    }
    return {id:bit.id,type:"CRACKED_UNBREAKABLE"};
  }
  bit.cracked=true;
  return {id:bit.id,type:"CRACKED"};
}
function attackFromRemaining(unit,thread,random,modifiers={}) {
  const hits=[];
  let currentPower=Math.max(0,thread.basePower+(thread.attackPower??0)+(modifiers.basePower??0));
  for(const bit of activeBits(thread)) {
    const coin=rollCoin(unit,bit,random,modifiers);
    currentPower=Math.max(0,currentPower+coin.power);
    hits.push({...coin,finalPower:currentPower,damagePower:Math.max(1,currentPower)});
  }
  return {hits,totalPower:hits.reduce((s,h)=>s+h.finalPower,0),hitCount:hits.length};
}
export function resolveOneSidedAttack(unit,threadInput,random=Math.random,modifiers={}) {
  return attackFromRemaining(unit,normalizeThread(threadInput),random,modifiers);
}

/**
 * COLLISION exchange: each exchange tosses all currently uncracked coins;
 * the lower total loses one coin. Ties remove neither side. Once a side has
 * no breakable coins left, the winner attacks with surviving coins. Cracked
 * Unbreakable BITs remain available at fixed coin power 1 for the losing
 * side's post-hit retaliation.
 */
export function resolveCollision({attacker,defender,attackerThread,defenderThread,random=Math.random,maxExchanges=LIMITS.COLLISION_EXCHANGES,attackerModifiers={},defenderModifiers={},beforeAttack=null}) {
  const aThread=normalizeThread(attackerThread), dThread=normalizeThread(defenderThread);
  const exchanges=[]; let winner=null,stalemate=false;
  for(let i=0;i<maxExchanges;i++) {
    const a=rollClashSide(attacker,aThread,random,attackerModifiers);
    const d=rollClashSide(defender,dThread,random,defenderModifiers);
    const outcome=a.power===d.power?"TIE":a.power>d.power?"ATTACKER":"DEFENDER";
    let cracked=null;
    if(outcome==="ATTACKER") { cracked=loseClashCoin(dThread,aThread); if(!clashBits(dThread).length)winner="ATTACKER"; }
    if(outcome==="DEFENDER") { cracked=loseClashCoin(aThread,dThread); if(!clashBits(aThread).length)winner="DEFENDER"; }
    exchanges.push({index:i+1,attackerPower:a.power,defenderPower:d.power,attackerRolls:a.rolls,defenderRolls:d.rolls,outcome,cracked,
      attackerBitsRemaining:clashBits(aThread).length,defenderBitsRemaining:clashBits(dThread).length});
    if(winner)break;
    if(outcome==="TIE" && !clashBits(aThread).length && !clashBits(dThread).length){stalemate=true;break;}
  }
  if(!winner && exchanges.length>=maxExchanges)stalemate=true;
  if(winner==="ATTACKER") {
    applyClashCorruzione(attacker,"WIN",exchanges.length);
    applyClashCorruzione(defender,"LOSS",exchanges.length);
  } else if(winner==="DEFENDER") {
    applyClashCorruzione(defender,"WIN",exchanges.length);
    applyClashCorruzione(attacker,"LOSS",exchanges.length);
  }
  if(beforeAttack)beforeAttack({winner,attacker,defender,attackerThread:aThread,defenderThread:dThread});
  const winningUnit=winner==="ATTACKER"?attacker:winner==="DEFENDER"?defender:null;
  const winningThread=winner==="ATTACKER"?aThread:winner==="DEFENDER"?dThread:null;
  const losingUnit=winner==="ATTACKER"?defender:winner==="DEFENDER"?attacker:null;
  const losingThread=winner==="ATTACKER"?dThread:winner==="DEFENDER"?aThread:null;
  const survivingAttack=winningUnit?attackFromRemaining(winningUnit,winningThread,random):null;
  const crackedRetaliation=losingUnit&&losingThread?attackFromRemaining(losingUnit,losingThread,random):null;
  return {winner,stalemate,exchanges,attackerThread:aThread,defenderThread:dThread,survivingAttack,
    crackedRetaliation,cancelledThread:winner?losingThread:null};
}

export function createUnitState(definition) {
  const maxHp=definition.maxHp??definition.hp??100;
  const thresholds=definition.staggerThresholds??(definition.staggerThreshold!=null?[definition.staggerThreshold]:[Math.ceil(maxHp*.5)]);
  return {...definition,hp:definition.hp??maxHp,maxHp,corruzione:clamp(definition.corruzione??50,0,100),
    staggerThresholds:[...thresholds].sort((a,b)=>b-a),staggerLevel:0,staggered:false,staggerTurnsRemaining:0,panicked:false,panicRecoveryPending:false,panicRecovery:definition.panicRecovery??true,corroded:false,corrosionRecoveryPending:false,forcedCorrosionThread:null,lowMorale:false,speed:null,slots:[],
    maxSlots:definition.maxSlots??LIMITS.UNIT_MAX_SLOTS,shield:definition.shield??0,
    statuses:{...(definition.statuses??{})},usedDefenseThisTurn:[],pendingEvade:null,pendingCounter:null};
}
export function rollTurnSpeeds(units,random=Math.random) {
  return units.filter(u=>u.hp>0).map(u=>({unitId:u.id,speed:rollInclusive(u.speedRange??[1,1],random),deploymentOrder:u.deploymentOrder??0}))
    .sort((a,b)=>b.speed-a.speed||a.deploymentOrder-b.deploymentOrder);
}

export function applyDamage(target,amount,damageType="BLUNT",affinity=null,options={}) {
  const basePhysical=target.resistances?.[damageType]??1;
  const staggerMultiplier=2+Math.max(0,(target.staggerLevel??1)-1)*0.5;
  const physical=options.ignoreResistances?1:(target.staggered?(target.staggerDamageMultiplier??staggerMultiplier):basePhysical);
  const sin=options.ignoreResistances?1:(affinity?(target.affinityResistances?.[affinity]??1):1);
  const multiplier=(options.multiplier??1)*physical*sin;
  const raw=Math.max(0,Math.floor(amount*multiplier));
  const shieldBefore=target.shield??0;
  const shieldAbsorbed=Math.min(shieldBefore,raw);target.shield=shieldBefore-shieldAbsorbed;
  const damage=raw-shieldAbsorbed,before=target.hp;
  target.hp=Math.max(0,target.hp-damage);
  let nextLevel=target.staggerLevel??0;
  if(shieldBefore===0)for(let i=0;i<(target.staggerThresholds??[]).length;i++){
    const threshold=target.staggerThresholds[i];
    if(target.hp<=threshold)nextLevel=Math.max(nextLevel,Math.min(3,i+1));
  }
  const staggeredNow=nextLevel>(target.staggerLevel??0);
  if(staggeredNow&&!target.staggered)target.staggerTurnsRemaining=2;
  target.staggerLevel=nextLevel;
  if(nextLevel>0&&target.staggerTurnsRemaining>0)target.staggered=true;
  return {damage,rawDamage:raw,shieldAbsorbed,hpBefore:before,hpAfter:target.hp,staggeredNow,staggerLevel:target.staggerLevel,defeated:target.hp===0};
}
export function applyClashCorruzione(unit,outcome,clashCount=1) {
  const count=Math.max(1,clashCount);
  const winBase=unit.clashCorruzioneWinBase??10,winGrowth=unit.clashCorruzioneWinGrowth??0.2;
  const lossBase=unit.clashCorruzioneLossBase??5,lossGrowth=unit.clashCorruzioneLossGrowth??0.1;
  const delta=outcome==="WIN"?-Math.round(winBase*(1+winGrowth*(count-1))):
    outcome==="LOSS"?Math.round(lossBase*(1+lossGrowth*(count-1))):0;
  unit.corruzione=clamp((unit.corruzione??50)+delta,0,100);
  return {outcome,delta,corruzione:unit.corruzione};
}
export function getEgoCorrosionChance(corruzione) {
  const rawSp=45-0.9*clamp(corruzione,0,100);
  const sp=rawSp<0?-Math.round(Math.abs(rawSp)):Math.round(rawSp);
  if(sp>=-22)return 0;
  if(sp>=-33)return 25;
  if(sp>=-44)return 75;
  return 100;
}
export function rollEgoCorrosion(unit,thread,random=Math.random) {
  if(!thread?.ego||thread.stable||thread.overclock||thread.unstableOverclock||!thread.corrosionThread)return {corroded:false,chance:0,thread};
  const chance=getEgoCorrosionChance(unit.corruzione??50);
  const corroded=random()*100<chance;
  return {corroded,chance,thread:corroded?thread.corrosionThread:thread};
}
export function resolveTurnMentalState(unit) {
  if(unit.corrosionRecoveryPending) {
    unit.corruzione=50;unit.corroded=false;unit.corrosionRecoveryPending=false;
    unit.forcedCorrosionThread=null;unit.panicked=false;unit.lowMorale=false;
    return "CORROSION_RECOVERED";
  }
  if(unit.panicRecoveryPending&&unit.panicRecovery!==false) {
    unit.corruzione=50;unit.panicked=false;unit.panicRecoveryPending=false;
    unit.lowMorale=false;
    return "PANIC_RECOVERED";
  }
  unit.lowMorale=(unit.corruzione??50)>=83.3333333333;
  if((unit.corruzione??50)>=100) {
    const ego=unit.threads?.find(t=>t.ego&&!t.stable&&t.corrosionThread);
    if(ego) {
      unit.corroded=true;unit.forcedCorrosionThread=ego.corrosionThread;
      unit.corrosionRecoveryPending=true;unit.panicked=false;
      return "CORROSION";
    }
    unit.panicked=true;unit.panicRecoveryPending=unit.panicRecovery!==false;
    return "PANIC";
  }
  unit.panicked=false;unit.corroded=false;unit.forcedCorrosionThread=null;
  return unit.lowMorale?"LOW_MORALE":null;
}
export function recoverStagger(target) {
  target.staggerTurnsRemaining=Math.max(0,(target.staggerTurnsRemaining??1)-1);
  if(target.staggerTurnsRemaining===0)target.staggered=false;
  return target;
}

export function addStatus(target,id,potency=1,count=1,metadata={}) {
  const current=target.statuses[id]??{potency:0,count:0};
  const defaults=id==="BURN"?{timing:"TURN_END",decay:1}:{};
  target.statuses[id]={...defaults,...current,...metadata,potency:current.potency+potency,count:current.count+count};
  return target.statuses[id];
}
export function consumeStatus(target,id,amount=1) {
  const status=target.statuses[id]; if(!status)return null;
  const used=Math.min(status.count,amount); status.count-=used;
  if(status.count<=0)delete target.statuses[id];
  return {potency:status.potency,count:used};
}
export function triggerOnHitStatuses(target,context={}) {
  const events=[];
  for(const [id,status] of Object.entries(target.statuses)) {
    if(id==="RUPTURE"&&status.count>0) {
      const damage=Math.max(0,status.potency??0);
      const result=applyDamage(target,damage,"TRUE",null,{ignoreResistances:true});
      status.count=Math.max(0,status.count-1);
      events.push({id,damage:result.damage,hp:target.hp});
    } else if(id==="SINKING"&&status.count>0) {
      target.corruzione=clamp((target.corruzione??50)+(status.potency??0),0,100);
      status.count=Math.max(0,status.count-1);
      events.push({id,corruzione:target.corruzione});
    } else if(status.onHitDamage>0&&status.count>0) {
      const result=applyDamage(target,status.onHitDamage,"TRUE",null,{ignoreResistances:true});
      status.count=Math.max(0,status.count-(status.onHitDecay??1));
      events.push({id,result});
    }
    if(status.count<=0)delete target.statuses[id];
  }
  return events;
}
export function tickStatuses(target,timing) {
  const events=[];
  for(const [id,status] of Object.entries(target.statuses)) {
    if((status.timing??"TURN_END")!==timing)continue;
    if(id==="BURN") {
      const damage=Math.max(0,status.potency??0);
      const result=applyDamage(target,damage,"TRUE",null,{ignoreResistances:true});
      events.push({id,result});
    } else if(status.turnEndDamage>0) {
      const result=applyDamage(target,status.turnEndDamage,"TRUE",null,{ignoreResistances:true});
      events.push({id,result});
    }
    status.count=Math.max(0,status.count-(status.decay??1));
    if(status.count===0)delete target.statuses[id];
  }
  return events;
}

export function resolveGuard(unit,thread,random=Math.random) {
  const attack=attackFromRemaining(unit,normalizeThread(thread),random);
  const shield=attack.hits.reduce((sum,hit)=>sum+Math.max(0,hit.finalPower),0);
  unit.shield=(unit.shield??0)+shield;
  return {type:"GUARD",shieldGained:shield,rolls:attack.hits};
}
export function resolveEvade(unit,thread,incomingCoinPower,random=Math.random) {
  const t=normalizeThread(thread), roll=rollCoin(unit,t.bits[0],random);
  const evadePower=t.basePower+roll.power;
  const success=evadePower>=incomingCoinPower;
  return {type:"EVADE",evadePower,incomingCoinPower,success,usableAgain:success};
}
export function resolveCounter(unit,target,thread,random=Math.random) {
  const attack=resolveOneSidedAttack(unit,thread,random);
  return {type:"COUNTER",targetId:target.id,attack};
}
export function shouldOffset(defense,opposingSkill,stillTargetsEachOther=true) {
  if(!stillTargetsEachOther)return false;
  const excluded=skill=>skill?.defense==="COUNTER"||skill?.clashable===true;
  return !excluded(defense)&&!excluded(opposingSkill);
}
export function generateAffinityResource(pool,affinity,amount=1) { if(affinity)pool[affinity]=(pool[affinity]??0)+amount;return pool; }
export function canPayEgoCost(pool,cost={}) { return Object.entries(cost).every(([a,n])=>(pool[a]??0)>=n); }
export function payEgoCost(pool,cost={}) { if(!canPayEgoCost(pool,cost))throw new Error("Insufficient PACKET affinity resources.");for(const [a,n] of Object.entries(cost))pool[a]-=n;return pool; }
export function applyEgoCorruzioneCost(unit,thread) {
  if(!thread.ego)throw new Error("THREAD is not an EGO.");
  unit.corruzione=clamp((unit.corruzione??50)+(thread.corruzioneCost??10),0,100);
  return unit.corruzione;
}
export function payEgoCostUnstable(pool,cost={}) {
  for(const [affinity,amount] of Object.entries(cost))pool[affinity]=(pool[affinity]??0)-amount;
  return pool;
}
export function useEgo(unit,pool,thread) {
  if(!thread.ego)throw new Error("THREAD is not an EGO.");
  if(!canPayEgoCost(pool,thread.cost))throw new Error("Insufficient affinity resources.");
  payEgoCost(pool,thread.cost);
  applyEgoCorruzioneCost(unit,thread);
  return {paid:{...thread.cost},corruzione:unit.corruzione};
}

export function growGeneralEncounterSlots(allies,turn,{maxTotal=LIMITS.ALLY_DASHBOARD_SLOTS,maxPerUnit=LIMITS.UNIT_MAX_SLOTS}={}) {
  const living=allies.filter(u=>u.hp>0);
  if(!living.length)return null;
  const total=living.reduce((sum,u)=>sum+u.slots.length,0);
  if(total>=maxTotal)return null;
  const owner=living[(turn-1)%living.length];
  if(owner.slots.length>=Math.min(owner.maxSlots??maxPerUnit,maxPerUnit))return null;
  const index=owner.slots.length;
  const slot={id:owner.id+"-slot-"+(index+1),index,speedModifier:0};
  owner.slots.push(slot);
  return {unitId:owner.id,slot};
}
export function growEnemySlots(enemies,{maxPerUnit=2}={}) {
  const grown=[];
  for(const enemy of enemies.filter(u=>u.hp>0)) {
    if(enemy.slots.length>=Math.min(enemy.maxSlots??maxPerUnit,maxPerUnit))continue;
    const index=enemy.slots.length,slot={id:enemy.id+"-slot-"+(index+1),index,speedModifier:0};
    enemy.slots.push(slot);grown.push({unitId:enemy.id,slot});
  }
  return grown;
}
export function createSlotActions(units,threadPicker,targetPicker) {
  const actions=[];
  for(const unit of units.filter(u=>u.hp>0))for(const slot of unit.slots) {
    const thread=threadPicker(unit,slot);
    if(!thread)continue;
    const target=targetPicker(unit,slot);
    actions.push({unitId:unit.id,slotId:slot.id,slotIndex:slot.index??0,speed:(unit.speed??0)+(slot.speedModifier??0),
      thread,targetId:target?.id??null,targetName:target?.name??"",resolved:false});
  }
  return actions;
}
export function chooseGeneralTarget(opponents,actions=[]) {
  const living=opponents.filter(u=>u.hp>0);
  if(!living.length)return null;
  const counts=new Map(living.map(u=>[u.id,actions.filter(a=>a.targetId===u.id&&!a.resolved).length]));
  return living.slice().sort((a,b)=>(counts.get(a.id)-counts.get(b.id))||
    ((a.speed??0)-(b.speed??0))||((a.deploymentOrder??0)-(b.deploymentOrder??0)))[0];
}
export function recheckTarget(action,opponents,actions=[]) {
  const current=opponents.find(u=>u.id===action.targetId&&u.hp>0);
  if(current)return current;
  const replacement=chooseGeneralTarget(opponents,actions);
  action.targetId=replacement?.id??null;action.targetName=replacement?.name??"";
  return replacement;
}
export function calculateResonance(actions) {
  const ordered=actions.filter(a=>a.thread?.affinity&&!a.thread?.ego&&a.thread?.defense==null)
    .slice().sort((a,b)=>(b.speed??0)-(a.speed??0)||(a.deploymentOrder??0)-(b.deploymentOrder??0)||(a.slotIndex??0)-(b.slotIndex??0));
  const result={bonuses:{},chains:[]};
  const groups=new Map();
  ordered.forEach((action,index)=>{
    const affinity=action.thread.affinity;
    if(!groups.has(affinity))groups.set(affinity,[]);
    groups.get(affinity).push({...action,order:index});
  });
  for(const [affinity,group] of groups) {
    if(group.length<2)continue;
    const standard=group.map((a,i)=>({id:a.slotId,bonus:RESONANCE_LEVEL_BONUS[Math.min(i+1,RESONANCE_LEVEL_BONUS.length-1)]}));
    let bestAbsolute=[];
    let run=[];
    for(const action of ordered) {
      if(action.thread.affinity===affinity)run.push(action);
      else {if(run.length>=3&&run.length>bestAbsolute.length)bestAbsolute=run;run=[];}
    }
    if(run.length>=3&&run.length>bestAbsolute.length)bestAbsolute=run;
    const absolute=bestAbsolute.length>=3?bestAbsolute.map((a,i)=>({id:a.slotId,bonus:ABSOLUTE_RESONANCE_LEVEL_BONUS[Math.min(bestAbsolute.length,ABSOLUTE_RESONANCE_LEVEL_BONUS.length-1)]})): [];
    for(const item of standard)result.bonuses[item.id]=item.bonus;
    for(const item of absolute)result.bonuses[item.id]=Math.max(result.bonuses[item.id]??0,item.bonus);
    result.chains.push({affinity,count:group.length,absolute:absolute.length>0,slots:group.map(a=>a.slotId)});
  }
  return result;
}
export function calculateLevelPower(attacker,defender,thread,bonus=0,defenseBonus=0) {
  const attackLevel=(attacker.offense??0)+(thread.offenseLevel??0)+bonus;
  const defenseLevel=(defender.defense??0)+defenseBonus;
  return attackLevel-defenseLevel;
}
export function resistanceModifier(value=1) {
  const x=clamp(value,0,2);
  if(x===0)return -0.5;
  if(x<1)return (x-1)/2;
  return x-1;
}
export function calculateCoinDamage({coinRoll,physicalResistance=1,sinResistance=1,levelDifference=0,staggerLevel=0,clashCount=0,critical=false,staticModifier=0,dynamicModifier=0}) {
  const physical=staggerLevel>0?staggerLevel*0.5+0.5:resistanceModifier(physicalResistance);
  const sin=resistanceModifier(sinResistance);
  const level=levelDifference/(Math.abs(levelDifference)+25);
  const crit=critical?0.2:0;
  const staticTotal=physical+sin+level+crit+(clashCount*0.03)+staticModifier;
  const raw=coinRoll*(1+staticTotal)*(1+dynamicModifier);
  return Math.max(1,Math.floor(Math.max(raw,coinRoll*0.05)));
}

export function calculateClashPowerModifier(attacker,defender,attackerThread,defenderThread,bonus=0) {
  const attackerUsesDefense=attackerThread.defense==="GUARD"||attackerThread.defense==="EVADE";
  const defenderUsesDefense=defenderThread.defense==="GUARD"||defenderThread.defense==="EVADE";
  const attackerLevel=(attackerUsesDefense?(attacker.defense??0):(attacker.offense??0))+
    (attackerThread.offenseLevel??attackerThread.defenseLevel??0)+bonus;
  const defenderLevel=(defenderUsesDefense?(defender.defense??0):(defender.offense??0))+
    (defenderThread.offenseLevel??defenderThread.defenseLevel??0);
  return Math.max(0,Math.floor((attackerLevel-defenderLevel)/3));
}

export function raiseStaggerThreshold(target,amount) {
  const thresholds=target.staggerThresholds??[];
  if(!thresholds.length||amount<=0)return {raised:0,staggeredNow:false,thresholds:[...thresholds]};
  const index=Math.min(target.staggerLevel??0,thresholds.length-1);
  const previousThreshold=thresholds[index];
  const raisedThreshold=Math.min(target.maxHp??Infinity,previousThreshold+amount);
  thresholds[index]=raisedThreshold;
  thresholds.sort((a,b)=>b-a);
  let staggeredNow=false;
  if((target.shield??0)===0&&target.hp<=raisedThreshold&&!target.staggered){
    target.staggerLevel=Math.max(target.staggerLevel??0,index+1);
    target.staggered=true;target.staggerTurnsRemaining=2;staggeredNow=true;
  }
  return {raised:raisedThreshold-previousThreshold,staggeredNow,thresholds:[...thresholds]};
}

/** Returns true when every required player slot has exactly one planned action.
 * Forced actions for excluded actors (for example CORRUZIONE) may coexist in the plan.
 */
export function isActionPlanComplete(requiredSlotIds, actions) {
  if (!Array.isArray(requiredSlotIds) || !Array.isArray(actions)) return false;
  const required = new Set(requiredSlotIds);
  if (required.size !== requiredSlotIds.length) return false;
  const assigned = actions.filter(action => required.has(action?.slotId));
  if (assigned.length !== required.size) return false;
  const assignedIds = new Set(assigned.map(action => action.slotId));
  return assignedIds.size === required.size && [...required].every(id => assignedIds.has(id));
}

/** A unit can receive a manual THREAD assignment only while alive and able to act. */
export function isUnitCommandable(unit) {
  return Boolean(unit && unit.hp > 0 && !unit.panicked && !unit.corroded && !unit.staggered);
}
