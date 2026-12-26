/**
 * PACKET COLLISION — deterministic combat kernel.
 * Original code; recreates documented combat structures with original names.
 * Data is explicit and randomness is injectable for repeatable fixtures.
 */
export const LIMITS = Object.freeze({ CORRUZIONE_MIN: 0, CORRUZIONE_MAX: 100, COLLISION_EXCHANGES: 99 });
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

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
    fixedPower:b.fixedPower??null, onHead:b.onHead??null, onTail:b.onTail??null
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
    payload:heads?bit.onHead:bit.onTail};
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
    if(winner.bits.some(b=>b.excision&&!b.destroyed)) {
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
export function resolveCollision({attacker,defender,attackerThread,defenderThread,random=Math.random,maxExchanges=LIMITS.COLLISION_EXCHANGES,attackerModifiers={},defenderModifiers={}}) {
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
  return {...definition,hp:definition.hp??maxHp,maxHp,corruzione:clamp(definition.corruzione??50,0,100),
    staggerThresholds:definition.staggerThresholds??[Math.ceil(maxHp*.5)],
    staggerLevel:0,staggered:false,speed:null,slots:[],shield:definition.shield??0,
    statuses:{...(definition.statuses??{})},usedDefenseThisTurn:[]};
}
export function rollTurnSpeeds(units,random=Math.random) {
  return units.filter(u=>u.hp>0).map(u=>({unitId:u.id,speed:rollInclusive(u.speedRange??[1,1],random),deploymentOrder:u.deploymentOrder??0}))
    .sort((a,b)=>b.speed-a.speed||a.deploymentOrder-b.deploymentOrder);
}

export function applyDamage(target,amount,damageType="BLUNT",affinity=null,options={}) {
  const physical=target.resistances?.[damageType]??1, sin=affinity?(target.affinityResistances?.[affinity]??1):1;
  const multiplier=(options.multiplier??1)*physical*sin*(target.staggered?(target.staggerDamageMultiplier??1):1);
  const raw=Math.max(0,Math.floor(amount*multiplier));
  const shieldAbsorbed=Math.min(target.shield??0,raw); target.shield=(target.shield??0)-shieldAbsorbed;
  const damage=raw-shieldAbsorbed, before=target.hp;
  target.hp=Math.max(0,target.hp-damage);
  let staggeredNow=false;
  const thresholds=[...(target.staggerThresholds??[])].sort((a,b)=>b-a);
  const crossed=thresholds.findIndex((threshold,index)=>target.hp<=threshold && before>threshold && index+1>target.staggerLevel);
  if(crossed>=0){target.staggerLevel=crossed+1;target.staggered=true;staggeredNow=true;}
  return {damage,rawDamage:raw,shieldAbsorbed,hpBefore:before,hpAfter:target.hp,staggeredNow,staggerLevel:target.staggerLevel,defeated:target.hp===0};
}
export function recoverStagger(target) { target.staggered=false; return target; }

export function addStatus(target,id,potency=1,count=1,metadata={}) {
  const current=target.statuses[id]??{potency:0,count:0};
  target.statuses[id]={...current,...metadata,potency:current.potency+potency,count:current.count+count};
  return target.statuses[id];
}
export function consumeStatus(target,id,amount=1) {
  const status=target.statuses[id]; if(!status)return null;
  const used=Math.min(status.count,amount); status.count-=used;
  if(status.count<=0)delete target.statuses[id];
  return {potency:status.potency,count:used};
}
export function tickStatuses(target,timing) {
  const events=[];
  for(const [id,status] of Object.entries(target.statuses)) {
    if(status.timing!==timing)continue;
    if(id==="BURN"||id==="RUPTURE"||id==="TREMOR"||id==="SINKING") {
      const result=id==="SINKING"?(target.corruzione=clamp(target.corruzione+status.potency,0,100),{corruzione:target.corruzione})
        :id==="TREMOR"?{staggerDamage:status.potency*status.count}
        :applyDamage(target,status.potency,id==="BURN"?"BLUNT":"BLUNT",null,{multiplier:1});
      events.push({id,result});
    }
    status.count=Math.max(0,status.count-(status.decay??1));
    if(status.count===0)delete target.statuses[id];
  }
  return events;
}

export function resolveGuard(unit,thread,random=Math.random) {
  const t=normalizeThread(thread), rolls=t.bits.map(bit=>rollCoin(unit,bit,random));
  const shield=rolls.reduce((sum,r)=>sum+Math.max(0,t.basePower+r.power),0);
  unit.shield=(unit.shield??0)+shield;
  return {type:"GUARD",shieldGained:shield,rolls};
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
  const counter=defense?.defense==="COUNTER"||defense?.clashable;
  return !counter;
}
export function generateAffinityResource(pool,affinity,amount=1) { if(affinity)pool[affinity]=(pool[affinity]??0)+amount;return pool; }
export function canPayEgoCost(pool,cost={}) { return Object.entries(cost).every(([a,n])=>(pool[a]??0)>=n); }
export function payEgoCost(pool,cost={}) { if(!canPayEgoCost(pool,cost))throw new Error("Insufficient PACKET affinity resources.");for(const [a,n] of Object.entries(cost))pool[a]-=n;return pool; }
export function useEgo(unit,pool,thread) {
  if(!thread.ego)throw new Error("THREAD is not an EGO.");
  if(!canPayEgoCost(pool,thread.cost))throw new Error("Insufficient affinity resources.");
  payEgoCost(pool,thread.cost);
  unit.corruzione=clamp(unit.corruzione+(thread.corruzioneCost??10),0,100);
  return {paid:{...thread.cost},corruzione:unit.corruzione};
}
