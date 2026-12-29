// Original campaign side challenge. No changes to the online duel protocol.
export const BOLT_COUNT=4, BOLT_TURNS=3, QUIET_MS=750;
export function newVent(){return {bolts:Array(BOLT_COUNT).fill(0),last:null,noise:0,failed:false}}
export const ventOpen=v=>v.bolts.every(n=>n===BOLT_TURNS);
export function turnBolt(v,i,now,guarded){
 if(v.failed||!Number.isInteger(i)||i<0||i>=BOLT_COUNT||v.bolts[i]>=BOLT_TURNS||!Number.isFinite(now))return 'ignored';
 const elapsed=v.last===null?Infinity:Math.max(0,now-v.last);
 v.last=now;
 if(elapsed<QUIET_MS){
   if(guarded){v.noise++;if(v.noise>=3){v.failed=true;return 'caught'}return 'noise'}
   return 'jam';
 }
 if(elapsed>=1500)v.noise=Math.max(0,v.noise-Math.floor(elapsed/1500));
 v.bolts[i]++;return ventOpen(v)?'open':'turn';
}
export const SIZE=8, CELLS=SIZE*SIZE, RELAYS=8, ACTIONS=2;
export function neighbors(i){const x=i%SIZE,y=Math.floor(i/SIZE);return [i,x>0?i-1:-1,x<SIZE-1?i+1:-1,y>0?i-SIZE:-1,y<SIZE-1?i+SIZE:-1].filter(n=>n>=0)}
function shuffled(a,rng){a=[...a];for(let j=a.length-1;j>0;j--){let n=Math.floor(rng()*(j+1));[a[n],a[j]]=[a[j],a[n]]}return a}
function side(rng){return {relays:new Set(shuffled(Array.from({length:CELLS},(_,i)=>i),rng).slice(0,RELAYS)),disabled:new Set(),marks:new Map(),probes:new Map()}}
export function newSector(rng=Math.random){return {p:side(rng),e:side(rng),turn:'p',energy:ACTIONS,round:1,winner:null,events:[]}}
export const remaining=a=>a.relays.size-a.disabled.size;
export function sectorAction(s,actor,kind,i){
 if(s.winner||s.turn!==actor||!Number.isInteger(i)||i<0||i>=CELLS||!['scan','pulse'].includes(kind))return null;
 const a=s[actor],b=s[actor==='p'?'e':'p'];
 if(kind==='scan'&&a.probes.has(i)||kind==='pulse'&&a.marks.has(i))return null;
 let result;
 if(kind==='scan'){result=neighbors(i).filter(n=>b.relays.has(n)&&!b.disabled.has(n)).length;a.probes.set(i,result)}
 else{result=b.relays.has(i);a.marks.set(i,result?'hit':'miss');if(result){b.disabled.add(i);for(const [pos,count] of a.probes)if(neighbors(pos).includes(i))a.probes.set(pos,Math.max(0,count-1))}}
 s.energy--;const event={actor,kind,i,result};s.events.push(event);
 if(remaining(b)===0)s.winner=actor;
 else if(!s.energy){s.turn=actor==='p'?'e':'p';s.energy=ACTIONS;if(s.turn==='p')s.round++}
 return event;
}
export function sectorAI(s,rng=Math.random){
 const a=s.e,unknown=Array.from({length:CELLS},(_,i)=>i).filter(i=>!a.marks.has(i));
 if(!unknown.length)return null;
 // AI uses only its own observations, never the player's hidden relay locations.
 const weight=i=>{let w=0.1;for(const [pos,n] of a.probes){const cells=neighbors(pos).filter(k=>!a.marks.has(k));if(cells.includes(i)&&cells.length){if(n===0)return -1;w+=n/cells.length*5}}return w};
 const weighted=unknown.map(i=>({i,w:weight(i),j:rng()})).sort((a,b)=>b.w-a.w||a.j-b.j);
 const best=weighted[0],probes=unknown.filter(i=>!a.probes.has(i)&&neighbors(i).filter(j=>!a.marks.has(j)&&weight(j)>=0).length>=3);
 if(probes.length&&best.w<1.6&&s.energy===ACTIONS&&rng()<.65)return {kind:'scan',i:probes[Math.floor(rng()*probes.length)]};
 return {kind:'pulse',i:best.i};
}
