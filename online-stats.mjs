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
export function nickname(name){
 if(typeof name!=='string')return null;
 const n=name.trim().replace(/\s+/gu,' ');
 return n.length>=2&&n.length<=24&&!/[\p{C}<>]/u.test(n)?n:null;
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
 function get(id,name){
  refresh();
  if(!id)return null;
  let p=state.players[id];
  if(!p&&name&&Object.keys(state.players).length<50000){p=state.players[id]={name,chars:fresh()};save()}
  if(p&&name&&p.name!==name){p.name=name;save()}
  return p||null;
 }
 function profile(id,name){let p=get(id,name);return p?{name:p.name,chars:p.chars}:null}
 function complete(winner,loser,ranked){
  refresh();
  for(const [seat,won] of [[winner,true],[loser,false]]){
   const p=get(seat.profile,seat.name);
   if(p){const a=p.chars[seat.char];a[won?'wins':'losses']++;if(ranked)a[won?'rankWins':'rankLosses']++}
  }
  save();
 }
 function report(id,char=null){
  const week=refresh(),p=get(id),rows=[];
  for(const player of Object.values(state.players)){
   const selected=char===null?player.chars:[player.chars[char]];
   const wins=selected.reduce((sum,c)=>sum+c.rankWins,0),losses=selected.reduce((sum,c)=>sum+c.rankLosses,0);
   if(wins>0)rows.push({name:player.name,wins,losses});
  }
  rows.sort((a,b)=>b.wins-a.wins||a.losses-b.losses||a.name.localeCompare(b.name,'ru'));
  return {week:week.key,endsAt:week.endsAt,profile:p?{name:p.name,chars:p.chars}:null,leaders:rows.slice(0,100),rankedOnly:true};
 }
 return {profile,complete,report};
}
