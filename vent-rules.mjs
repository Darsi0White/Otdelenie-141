// Discrete, hidden suspicion. There is deliberately no in-game noise meter.
// Keep the grate inside the middle wall bay and the sector box in the next bay.
export const VITYA_WALL_LAYOUT=Object.freeze({ventX:4.215,ventY:1.32,ventZ:.40,ventScale:1.13,sectorX:4.205,sectorZ:3.45});
export const SECRET_STAGE=5, BOLT_TURNS=3, QUIET_MS=850;
export function newVent(){return {bolts:[0,0,0,0],last:null,impatience:0,failed:false}}
export const ventOpen=v=>!!v&&!v.failed&&v.bolts.every(n=>n===BOLT_TURNS);
// The room route is earned before victory; a partly unscrewed grate never qualifies.
export const ventVictoryRoute=v=>ventOpen(v)?'choice':'door';
export function ventActionAllowed(type,v,{duel=false,choice=false}={}){
 if(type==='vent-bolt')return duel&&!ventOpen(v)&&!!v&&!v.failed;
 if(type==='vent-door')return choice&&ventOpen(v);
 if(type==='vent-grille')return choice&&ventOpen(v);
 return false;
}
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
