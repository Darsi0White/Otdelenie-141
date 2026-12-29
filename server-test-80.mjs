import http from 'node:http';
import {readFileSync} from 'node:fs';
import {randomBytes,createHash,randomInt} from 'node:crypto';
import {initialOnline,replenish,usable,item,shot,other,CHAR,ammoSummary,checkedAction,sparkyStrike,BUILD_VERSION,AMMO_PROTOCOL,normalizeItemConfig,placeItem,placing} from './rules-test-80.mjs';
import {identify,playerName} from './online-identity.mjs';
const rulesSha256=createHash('sha256').update(readFileSync(new URL('./rules-test-80.mjs',import.meta.url))).digest('hex');
const token=()=>randomBytes(24).toString('hex');
const matchLimit=150, TTL=25*60_000, waitingTTL=3*60_000, matchHeartbeat=10*60_000, presenceTTL=45_000, presenceCap=4096;
const validPresenceId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const own=(a,seat)=>a==null?null:a===seat?'p':'e';
export function createTestServer({rng=Math.random,clock=Date.now}={}){
 const sessions=new Map(),matches=new Map(),waiting=[],presence=new Map(),invites=new Map();
 const inviteCode=()=>{let code;do{code=String(randomInt(100000,1000000))}while(invites.has(code));return code};
 function onlineCount(){
  const now=clock(),ids=new Set();
  for(const [id,v] of presence)if(now-v.t<=presenceTTL)ids.add(id);
  for(const p of sessions.values())if(!p.closed&&!p.match?.closed&&now-p.touched<=presenceTTL)ids.add(p.presenceId||p.token);
  return ids.size;
 }
 const playerView=(s,seat)=>({
  placement:{p:s.placement[seat].slice(),e:s.placement[other(seat)].slice()},itemMode:s.itemMode,allowedItems:s.allowedItems,stage:s.characters[other(seat)],roomStage:s.roomStage,localChar:s.characters[seat],online:true,hard:s.hard,cycle:s.cycle,
  queue:s.queue.map(()=>null),ammo:ammoSummary(s),initialCounts:s.initialCounts.slice(),turn:own(s.turn,seat),winner:own(s.winner,seat),
  actor:{p:{...s.actor[seat],inv:[...s.actor[seat].inv],slots:[...s.actor[seat].slots],know:[...s.actor[seat].know]},
    e:{...s.actor[other(seat)],inv:[...s.actor[other(seat)].inv],slots:[...s.actor[other(seat)].slots],know:s.queue.map(()=>null)}}
 });
 function publicLobby(){
  const now=clock(),players=new Map(),rooms=[];
  for(const [id,v] of presence)if(now-v.t<=presenceTTL)players.set(v.name,{name:v.name,status:'online',room:null});
  for(const p of sessions.values()){
   if(p.closed||p.match?.closed||now-p.touched>presenceTTL)continue;
   const m=p.match,playing=m&&!m.s.winner,room=playing&&!m.private?m.id.slice(0,16):null;
   players.set(p.name,{name:p.name,status:playing?'playing':m?'online':'waiting',room,char:p.char});
  }
  for(const m of matches.values())if(!m.private&&!m.closed&&!m.s.winner&&Object.values(m.players).every(p=>!p.closed&&now-p.touched<=presenceTTL)){
   rooms.push({id:m.id.slice(0,16),label:m.id.slice(0,8),stage:m.s.roomStage,players:['p','e'].map(k=>({name:m.players[k].name,char:m.players[k].char,hp:m.s.actor[k].hp})),cycle:m.s.cycle});
  }
  return {onlineCount:onlineCount(),players:[...players.values()].sort((a,b)=>a.name.localeCompare(b.name)),rooms};
 }
 // Explicit allowlist for the public post-action snapshot, including no private inspection data.
 function publicWatchState(v){
  const actor={};for(const k of ['p','e']){const a=v.actor[k];actor[k]={hp:a.hp,max:a.max,shield:a.shield,armorId:a.armorId,boost:a.boost,boostId:a.boostId,block:a.block,usedLens:a.usedLens,usedItem:a.usedItem,slavikUsed:!!a.slavikUsed,sparkCharge:a.sparkCharge??null,frozenSlot:a.frozenSlot??null,inv:a.inv.slice(),slots:a.slots.slice(),know:v.queue.map(()=>null)}}
  return {placement:structuredClone(v.placement),itemMode:v.itemMode,allowedItems:v.allowedItems,stage:v.stage,roomStage:v.roomStage,localChar:v.localChar,online:true,hard:v.hard,cycle:v.cycle,queue:v.queue.map(()=>null),ammo:{...v.ammo},initialCounts:v.initialCounts.slice(),turn:v.turn,winner:v.winner,actor};
 }
 function spectatorView(m,after){
  const state=publicWatchState(playerView(m.s,'p'));
  // Initial connection needs only the current snapshot, not historical action data.
  const events=m.events.p.filter(e=>e.revision>after).map(e=>{
   const base={revision:e.revision,kind:e.kind,actor:e.actor,publicAfter:publicWatchState(e.state)};
   if(e.kind==='place'||e.kind==='slavik'||e.kind==='spark')return {...base,result:e.result};
   if(e.kind==='item')return {...base,item:e.result.id,itemIndex:e.index,...(['fireball','sparky','duplicate','iceSpirit','elite','uga','king'].includes(e.result.id)?{cardChanged:e.result.changed}: {})};
   if(e.kind==='shot')return {...base,target:e.result.target,v:e.result.v,loss:e.result.loss,boostId:e.result.boostId,winner:e.result.winner};
   return base;
  });
  return {status:m.closed?'closed':'matched',room:m.id.slice(0,16),revision:m.revision,state,events,players:['p','e'].map(k=>({name:m.players[k].name,char:m.players[k].char}))};
 }
 function record(m,kind,actor,result,index){
  const revision=++m.revision;
  for(const seat of ['p','e']){
   let r=structuredClone(result);
   if(kind==='item'&&actor!==seat&&r.reveals?.length){r.reveals=[];r.positions=[];r.changed=[];r.msg='Соперник проверил патрон.'}
   if(kind==='shot'||kind==='spark'){r.actor=own(r.actor,seat);r.target=own(r.target,seat);r.winner=own(r.winner,seat)}
   m.events[seat].push({revision,kind,actor:own(actor,seat),index,result:r,state:playerView(m.s,seat)});
  }
 }
 function close(p,why='opponent-left'){
  if(!p||p.closed)return;
  if(p.presenceId)presence.delete(p.presenceId);p.closed=true;if(p.code&&invites.get(p.code)===p)invites.delete(p.code);const m=p.match;
  if(m&&!m.closed&&!m.s.winner){m.closed=why;m.touched=clock()}
 }
 function cleanup(){
  const now=clock();
  for(const [id,v] of presence)if(now-v.t>presenceTTL)presence.delete(id);
  for(const [t,p] of sessions){if(now-p.touched>(p.match?matchHeartbeat:waitingTTL)){close(p,'opponent-left');sessions.delete(t)}}
  for(let i=waiting.length-1;i>=0;i--)if(waiting[i].closed||!sessions.has(waiting[i].token))waiting.splice(i,1);
  for(const [id,m] of matches)if(now-m.touched>TTL)matches.delete(id);
 }
 function snapshot(p,after=0,round=null){
  if(p.closed)return {status:'closed',onlineCount:onlineCount()};
  if(!p.match)return {status:'waiting',onlineVersion:2,onlineCount:onlineCount(),private:!!p.private,code:p.code||null,playerName:p.name};
  const m=p.match,peer=m.players[other(p.seat)];
  if(round!==null&&String(round)!==String(m.round))after=0;
  return {protocol:AMMO_PROTOCOL,version:BUILD_VERSION,onlineVersion:2,onlineCount:onlineCount(),status:m.closed&&!m.s.winner?'closed':'matched',reason:m.closed||null,room:m.id.slice(0,8),round:m.round,private:m.private,playerName:p.name,opponentName:peer.name,revision:m.revision,state:playerView(m.s,p.seat),rematch:m.s.winner?{me:m.rematch[p.seat],peer:m.rematch[other(p.seat)],available:!peer.closed&&!p.closed&&!m.closed}:null,chat:m.chat.map(v=>({id:v.id,side:own(v.side,p.seat),text:v.text,ts:v.ts})),events:m.events[p.seat].filter(e=>e.revision>after)};
 }
 function startMatch(a,b,priv=false,round=1){
  const m={id:token(),round,private:priv,players:{p:a,e:b},s:initialOnline(a.char,b.char,rng,a.config||normalizeItemConfig()),revision:0,chat:[],chatSeq:0,events:{p:[],e:[]},touched:clock(),closed:null,rematch:{p:null,e:null}};
  for(const [seat,p] of [['p',a],['e',b]]){if(p.code)invites.delete(p.code);p.code=null;p.seat=seat;p.match=m;p.lastAction=null}
  matches.set(m.id,m);record(m,'load',null,replenish(m.s,rng));return m;
 }
 function handleJoin(char,presenceId,profile,kind,code,config){
  cleanup();if(sessions.size>=2*matchLimit+30||matches.size>=matchLimit)return {error:'capacity',status:503};
  if(profile&&[...sessions.values()].some(p=>!p.closed&&p.profile===profile))return {error:'profile-in-use',status:409};
  let rival=null;
  if(kind==='invite'){
   rival=invites.get(code);
   if(!rival||rival.closed||rival.match)return {error:'room-not-found',status:404};
   if(profile&&rival.profile===profile)return {error:'same-profile',status:409};
  }
  const joinToken=token();
  const name=playerName(profile||createHash('sha256').update('anonymous:'+joinToken).digest('hex'));
  const p={token:joinToken,char,touched:clock(),closed:false,presenceId:validPresenceId(presenceId)?presenceId:null,profile,name,config,private:kind!=='public'};
  if(p.presenceId)presence.delete(p.presenceId);sessions.set(p.token,p);
  if(kind==='create'){p.code=inviteCode();invites.set(p.code,p);return {p}}
  if(kind==='public'){const i=waiting.findIndex(w=>w.config.itemMode===config.itemMode);if(i>=0)rival=waiting.splice(i,1)[0]}
  if(!rival){waiting.push(p);return {p}}
  startMatch(rival,p,kind==='invite');return {p};
 }
 const origins=new Set(['https://otdelenie-141.cvote3.workers.dev','http://localhost:8000','http://127.0.0.1:8000']);
 const server=http.createServer(async(req,res)=>{
  const origin=req.headers.origin;
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization, X-141-Test-Code','Vary':'Origin'};
  if(origin&&origins.has(origin))headers['Access-Control-Allow-Origin']=origin;
  const send=(status,obj)=>{res.writeHead(status,headers);res.end(JSON.stringify(obj))};
  if(origin&&!origins.has(origin))return send(403,{error:'origin'});
  if(req.method==='OPTIONS'){res.writeHead(204,headers);return res.end()}
  const u=new URL(req.url,'http://localhost');
  if(req.headers['x-141-test-code']!==String(process.env.TEST_CODE_141||'2361'))return send(403,{error:'test-code'});
  if(u.pathname==='/healthz')return send(200,{ok:true,version:BUILD_VERSION,protocol:AMMO_PROTOCOL,rulesSha256,onlineVersion:2,names:'numeric-auto',lobbyVersion:2});
  try{
   cleanup();let data={};
   if(req.method==='POST'){let body='';for await(const chunk of req){body+=chunk;if(body.length>2048)return send(413,{error:'body'})}try{data=JSON.parse(body||'{}')}catch{return send(400,{error:'json'})}}
   // Presence is anonymous and ephemeral; it is not linked to account or IP.
   if(u.pathname==='/api/presence'){
    if(req.method==='GET')return send(200,{onlineCount:onlineCount()});
    if(req.method!=='POST'||!validPresenceId(data.id))return send(400,{error:'presence-id'});
    if(data.leave===true)presence.delete(data.id);
    else if(presence.has(data.id)||presence.size<presenceCap)presence.set(data.id,{t:clock(),name:playerName(identify(data.profileKey)||createHash('sha256').update('presence:'+data.id).digest('hex'))});
    else return send(503,{error:'presence-capacity'});
    return send(200,data.lobby===true?publicLobby():{onlineCount:onlineCount()});
   }
   if(req.method==='GET'&&u.pathname==='/api/lobby')return send(200,publicLobby());
   if(req.method==='GET'&&u.pathname==='/api/watch'){const id=u.searchParams.get('room');if(!/^[a-f0-9]{16}$/.test(id||''))return send(404,{error:'room-not-found'});const m=[...matches.values()].find(m=>!m.private&&m.id.startsWith(id));if(!m)return send(404,{error:'room-not-found'});return send(200,spectatorView(m,Math.max(0,Number(u.searchParams.get('after'))||0)))}
   if(u.pathname==='/api/stats')return send(404,{error:'not-found'});
   if(req.method==='POST'&&u.pathname==='/api/join'){
    if(data.protocol!==AMMO_PROTOCOL)return send(426,{error:'update-required',version:BUILD_VERSION,protocol:AMMO_PROTOCOL});
    if(!Number.isInteger(data.char)||!CHAR[data.char])return send(400,{error:'character'});
    const kind=data.kind||'public',profile=identify(data.profileKey);
    if(!['public','create','invite'].includes(kind))return send(400,{error:'mode'});
    if((kind!=='public'||data.profileKey!=null)&&!profile)return send(400,{error:'profile'});
    if(kind==='invite'&&(typeof data.code!=='string'||!/^\d{6}$/.test(data.code)))return send(400,{error:'code'});
    const config=normalizeItemConfig(data.itemMode||'classic',data.allowedItems);
    if(!config||kind==='public'&&config.itemMode==='custom')return send(400,{error:'item-config'});
    const joined=handleJoin(data.char,data.presenceId,profile,kind,data.code,config);
    if(joined.error)return send(joined.status,{error:joined.error});
    const p=joined.p;return send(200,{token:p.token,...snapshot(p)});
   }
   const key=(req.headers.authorization||'').replace(/^Bearer /,'');const p=sessions.get(key);
   if(!p)return send(401,{error:'session'});p.touched=clock();
   if(p.match)p.match.touched=clock();
   if(req.method==='GET'&&u.pathname==='/api/state')return send(200,snapshot(p,Math.max(0,Number(u.searchParams.get('after'))||0),u.searchParams.get('round')));
   if(req.method==='POST'&&u.pathname==='/api/leave'){close(p);return send(200,{status:'closed'})}
   if(req.method==='POST'&&u.pathname==='/api/rematch'){
    const m=p.match;
    if(!m||!m.s.winner||p.closed||m.closed||m.players[other(p.seat)].closed||data.round!==m.round)return send(409,{error:'rematch-unavailable',...snapshot(p)});
    if(!['offer','decline'].includes(data.choice))return send(400,{error:'choice'});
    m.rematch[p.seat]=data.choice;
    if(data.choice==='offer'&&m.rematch[other(p.seat)]==='offer'){
     matches.delete(m.id);startMatch(m.players.p,m.players.e,m.private,m.round+1);
    }
    return send(200,snapshot(p));
   }
   if(req.method==='POST'&&u.pathname==='/api/chat'){
    const m=p.match;if(!m||m.closed||p.closed)return send(409,{error:'closed'});
    const msg=typeof data.text==='string'?data.text.trim().replace(/[\u0000-\u001f\u007f]/g,' '):'';
    if(!msg||msg.length>240)return send(400,{error:'chat-length'});
    const now=clock();if(now-(p.lastChat||0)<750)return send(429,{error:'slow-down'});
    p.lastChat=now;m.chat.push({id:++m.chatSeq,side:p.seat,text:msg,ts:now});if(m.chat.length>60)m.chat.shift();
    return send(200,snapshot(p,Math.max(0,Number(data.after)||0),data.round??null));
   }
   if(req.method!=='POST'||u.pathname!=='/api/action')return send(404,{error:'not-found'});
   const m=p.match,seat=p.seat;
   if(!m||m.closed||p.closed)return send(409,{error:'closed'});
   if(typeof data.actionId!=='string'||data.actionId.length>80||!data.actionId)return send(400,{error:'action-id'});
   if((m.round>1||data.round!=null)&&data.round!==m.round)return send(409,{error:'round',...snapshot(p)});
   if(p.lastAction===data.actionId)return send(200,snapshot(p,Number(data.revision)||0));
   if(data.protocol!==AMMO_PROTOCOL)return send(426,{error:'update-required',version:BUILD_VERSION,protocol:AMMO_PROTOCOL});
   if(data.revision!==m.revision||data.ammoRevision!==m.s.ammoRevision||data.knownChamber!==(m.s.actor[seat].know[0]??null)||(data.kind!=='place'&&m.s.turn!==seat)||m.s.winner)return send(409,{error:'turn',...snapshot(p,Number(data.revision)||0)});
   if(m.revision>500){m.closed='match-limit';return send(409,{error:'closed'})}
   let tx;
   if(data.kind==='place'){
    const next=structuredClone(m.s),result=placeItem(next,seat,data.slot);if(!result)return send(422,{error:'invalid-slot'});
    m.s=next;p.lastAction=data.actionId;record(m,'place',seat,result);
    const spark=sparkyStrike(m.s);if(spark){m.s=spark.state;record(m,'spark',spark.result.actor,spark.result)}
    return send(200,snapshot(p,data.revision));
   }
   if(placing(m.s))return send(409,{error:'placement',...snapshot(p,Number(data.revision)||0)});
   if(data.kind==='item'&&Number.isInteger(data.index)&&usable(m.s,seat,data.index))tx=checkedAction(m.s,seat,'item',data.index,rng);
   if(data.kind==='shot'&&['p','e'].includes(data.target))tx=checkedAction(m.s,seat,'shot',data.target==='p'?seat:other(seat),rng);
   if(data.kind==='slavik')tx=checkedAction(m.s,seat,'slavik',null,rng);
   if(!tx)return send(422,{error:'invalid-action'});
   m.s=tx.state;const r=tx.result;p.lastAction=data.actionId;record(m,data.kind,seat,r,data.kind==='item'?data.index:undefined);
   const spark=sparkyStrike(m.s);if(spark){m.s=spark.state;record(m,'spark',spark.result.actor,spark.result)}
   if(!m.s.winner&&!m.s.queue.length)record(m,'load',null,replenish(m.s,rng));
   return send(200,snapshot(p,data.revision));
  }catch(err){console.error('request error',err.message);return send(500,{error:'server'})}
 });
 const timer=setInterval(cleanup,30_000);timer.unref();server.on('close',()=>clearInterval(timer));return server;
}

