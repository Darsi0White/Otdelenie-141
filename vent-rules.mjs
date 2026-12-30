// Discrete, hidden suspicion. There is deliberately no in-game noise meter.
export const SECRET_STAGE=5, BOLT_TURNS=3, QUIET_MS=850;
export function newVent(){return {bolts:[0,0,0,0],last:null,impatience:0,failed:false}}
export const ventOpen=v=>v.bolts.every(n=>n===BOLT_TURNS);
export function turnBolt(v,i,now,guarded){
 if(v.failed||!Number.isInteger(i)||i<0||i>3||!Number.isFinite(now)||ventOpen(v))return 'ignored';
 const elapsed=v.last===null?Infinity:Math.max(0,now-v.last);
 v.last=now;
 if(elapsed<QUIET_MS){
  if(guarded){v.impatience++;if(v.impatience>=3){v.failed=true;return 'caught'}return 'warning'}
  return 'jam';
 }
 if(elapsed>=2100)v.impatience=Math.max(0,v.impatience-Math.floor(elapsed/2100));
 if(v.bolts[i]>=BOLT_TURNS)return 'ignored';
 v.bolts[i]++;
 return ventOpen(v)?'open':'turn';
}
