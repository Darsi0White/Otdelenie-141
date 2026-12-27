import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const DAY=86400000, OFFSET=3*3600000;
export function weekOf(now){
 const t=new Date(now+OFFSET),start=Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate())-((t.getUTCDay()+6)%7)*DAY;
 return {key:new Date(start).toISOString().slice(0,10),endsAt:start+7*DAY-OFFSET};
}
export function identify(key){
 return typeof key==='string'&&/^[a-f0-9]{64}$/.test(key)?createHash('sha256').update(key).digest('hex'):null;
}
// The public label is a stable decimal alias, not a credential and not user input.
export function playerName(id){
 return typeof id==='string'&&/^[a-f0-9]{64}$/.test(id)
  ?'Игрок '+String(BigInt('0x'+id.slice(0,16))%10000000000n).padStart(10,'0')
  :null;
}
const fresh=()=>Array.from({length:5},()=>({wins:0,losses:0,rankWins:0,rankLosses:0}));
export function createWeeklyStats({clock=Date.now,file=null}={}){
 let state={week:weekOf(clock()).key,players:{}};
 if(file){try{const saved=JSON.parse(readFileSync(file,'utf8'));if(saved.week===state.week&&saved.players&&typeof saved.players==='object')state=saved}catch(e){if(e.code!=='ENOENT')console.error('stats read:',e.message)}}
 function save(){
  if(!file)return;
  try{mkdirSync(dirname(file),{recursive:true});writeFileSync(file+'.tmp',JSON.stringify(state),{mode:0o600});renameSync(file+'.tmp',file)}catch(e){console.error('stats save:',e.message)}
 }
 function refresh(){let w=weekOf(clock());if(state.week!==w.key){state={week:w.key,players:{}};save()}return w}
 // Migrate old snapshots without touching the profile key or win/loss counters.
 let changed=false;
 for(const p of Object.values(state.players)){
  if(p&&typeof p==='object'&&Object.hasOwn(p,'name')){delete p.name;changed=true}
 }
 if(changed)save();
 function get(id,create=false){
  refresh();
  if(!playerName(id))return null;
  let p=state.players[id];
  if(!p&&create&&Object.keys(state.players).length<50000){p=state.players[id]={chars:fresh()};save()}
  return p||null;
 }
 function profile(id){let p=get(id,true);return p?{name:playerName(id),chars:p.chars}:null}
 function complete(winner,loser,ranked){
  refresh();
  for(const [seat,won] of [[winner,true],[loser,false]]){
   const p=get(seat.profile,true);
   if(p){const a=p.chars[seat.char];a[won?'wins':'losses']++;if(ranked)a[won?'rankWins':'rankLosses']++}
  }
  save();
 }
 function report(id,char=null){
  const week=refresh(),p=get(id),rows=[];
  for(const [playerId,player] of Object.entries(state.players)){
   const name=playerName(playerId);if(!name)continue;
   const selected=char===null?player.chars:[player.chars[char]];
   const wins=selected.reduce((sum,c)=>sum+c.rankWins,0),losses=selected.reduce((sum,c)=>sum+c.rankLosses,0);
   if(wins>0)rows.push({name,wins,losses});
  }
  rows.sort((a,b)=>b.wins-a.wins||a.losses-b.losses||a.name.localeCompare(b.name,'ru'));
  return {week:week.key,endsAt:week.endsAt,profile:p?{name:playerName(id),chars:p.chars}:null,leaders:rows.slice(0,100),rankedOnly:true};
 }
 return {profile,complete,report};
}
