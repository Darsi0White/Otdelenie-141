// Independent, deterministic match engine. No DOM, WebGL or audio dependency.
export const COMMON=['lens','power','cuffs','med','mirror','plate','token'];
export const CHAR=[
 {id:'vitya',name:'ВИТЯ',title:'Витя',room:'БУФЕТ',hp:3,p:5,pool:['burger','chipmunk'],line:'«Ну что, поиграем?»',win:'Витя отодвигает стул. Первый замок открыт.'},
 {id:'rostik',name:'РОСТИК',title:'Ростик',room:'ГАЗЯВА',hp:5,p:5,pool:['hookah','cookie','doll','vape'],line:'«…»',win:'Ростик исчезает в дымке. Вторая дверь открыта.'},
 {id:'helin',name:'АЛЬФРЕДО',title:'Альфредо / Хелин',room:'ПОСТ 139',hp:5,p:5,pool:['gpu','leyla','slots'],line:'«Лейла, следи за ним.»',win:'Альфредо убирает руки со стола. Третий замок открыт.'},
 {id:'narek',name:'НАРЕК',title:'Нарек',room:'АРЕНА',hp:6,p:5,pool:['uga','king','fireball','sparky','duplicate','iceSpirit','elite'],line:'«Сыграем по моим правилам.»',win:'Нарек опускает голову. Остался только главный.'},
 {id:'gleb',name:'ГЛЕБ',title:'Глеб / SASAVOT',room:'ОТДЕЛЕНИЕ 141',hp:6,p:6,pool:['helmet','candy','bag','beer','rocket'],line:'«Наконец-то. Посмотрим, чего ты стоишь.»',win:'Главный замок снят. Выход открыт.'}
];

export const ITEMS={
 lens:{name:'Лупа',desc:'Показывает тип первого патрона. После лупы можно применить ещё один предмет.',kind:'scan'},
 rocket:{name:'Красная кнопка',desc:'Активирует РПГ ×2. Холостой не наносит урона; холостой по себе сохраняет усиление.',kind:'boost'},
 power:{name:'Усилитель',desc:'Следующий выстрел ×2. Холостой по себе не расходует усилитель.',kind:'boost'},
 cuffs:{name:'Наручники',desc:'Соперник пропускает следующий ход целиком.',kind:'block'},
 med:{name:'Аптечка',desc:'Восстанавливает одно сердце, не выше максимума.',kind:'heal'},
 mirror:{name:'Видеокамера',desc:'Показывает последний оставшийся патрон на откидном экране. Не меняет порядок патронов.',kind:'mirror'},
 plate:{name:'Бронепластина',desc:'Блокирует один пункт следующего полученного урона.',kind:'armor'},
 token:{name:'Жетон',desc:'Извлекает первый патрон без выстрела.',kind:'eject'},
 chipmunk:{name:'Бурундук',desc:'Уносит случайный предмет соперника. Последний предмет защищён.',kind:'steal'},
 beer:{name:'Пиво',desc:'Извлекает первый патрон без выстрела. Ход сохраняется.',kind:'eject'},
 burger:{name:'Бургер',desc:'Восстанавливает одно сердце.',kind:'heal'},
 hookah:{name:'Калик',desc:'Рассеивает последний патрон и раскрывает его тип.',kind:'last'},
 doll:{name:'Лялька',desc:'Меняет местами первый и последний патроны.',kind:'swap'},
 cookie:{name:'Хрумка',desc:'Восстанавливает одно сердце.',kind:'heal'},
 vape:{name:'Вейп',desc:'Показывает случайную позицию в очереди и тип её патрона. Очередь не меняется.',kind:'randomScan'},
 slots:{name:'Слоты 139',desc:'45% — сердце, 35% — бронепластина, видеокамера или жетон, 20% — пусто. При полном здоровье шанс предмета 80%.',kind:'slots'},
 gpu:{name:'Видеокарта',desc:'Показывает два следующих патрона.',kind:'scan2'},
 leyla:{name:'Лейла',desc:'Случайный предмет соперника исчезает. Последний предмет защищён.',kind:'steal'},
 uga:{name:'Угабуга',desc:'Меняет тип первого патрона на противоположный.',kind:'flip'},
 king:{name:'Король',desc:'Уничтожает один случайный предмет соперника, кроме последнего. Ход не пропускается.',kind:'steal'},
 fireball:{name:'Фаерболл',desc:'Усиливает следующий выстрел до ×2. Холостой по себе сохраняет усиление.',kind:'boost'},
 sparky:{name:'Спарки',desc:'Заряжается со своего текущего хода; в начале третьего своего хода наносит сопернику 2 урона. Броня поглощает 1.',kind:'sparkCharge'},
 duplicate:{name:'Дубликат',desc:'Копирует случайный допустимый предмет с любой стороны стола. Сам себя не копирует.',kind:'duplicate'},
 iceSpirit:{name:'Ледяной дух',desc:'Случайный предмет соперника заморожен на один его ход; его нельзя применить.',kind:'freeze'},
 elite:{name:'Элитные варвары',desc:'Восстанавливают 2 сердца, не выше максимального здоровья.',kind:'heal',heal:2},
 helmet:{name:'Шлем',desc:'Поглощает один пункт следующего полученного урона.',kind:'armor'},
 candy:{name:'Конфетка',desc:'Восстанавливает одно сердце.',kind:'heal'},
 bag:{name:'Рюкзак',desc:'Даёт шлем или конфетку. Другой рюкзак не выпадает.',kind:'bag'}
};
export const cap=6, ONLINE_HP=5, BUILD_VERSION='8.0-test.1', AMMO_PROTOCOL=80;
export const other=a=>a==='p'?'e':'p';
const choice=(arr,rng=Math.random)=>arr[Math.min(arr.length-1,Math.floor(rng()*arr.length))];
export function shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function initial(stage=0,hard=false,trophy=null){const c=CHAR[stage];
 const make=max=>({hp:max,max,inv:[],slots:[],shield:0,block:false,boost:false,boostId:null,know:[],usedItem:false,usedLens:false,slavikUsed:false,frozenSlot:null,sparkCharge:null});
 return {stage,hard,placement:{p:[],e:[]},itemMode:'classic',allowedItems:null,cycle:0,ammoRevision:0,history:[],queue:[],initialCounts:[0,0],turn:'p',winner:null,shots:0,spent:0,trophy,belief:[],actor:{p:make(c.p),e:make(c.hp)}};
}
// Six usable places on each table strip in the test.
export function addItem(a,id,rng=Math.random){if(a.inv.length>=cap||!ITEMS[id])return false;let free=[0,1,2,3,4,5].filter(n=>!a.slots.includes(n));a.inv.push(id);a.slots.push(choice(free,rng));return true}
function removeItem(a,i){if(a.frozenSlot===a.slots[i])a.frozenSlot=null;a.slots.splice(i,1);return a.inv.splice(i,1)[0]}
export const HEAL_CAP=2;
const directHeals=me=>me.inv.filter(id=>ITEMS[id].kind==='heal').length;
function eligibleDraw(id,me){return (ITEMS[id].kind!=='heal'||directHeals(me)<HEAL_CAP)&&(id!=='rocket'||!me.inv.includes(id)&&!me.boost)}
function bossDraw(stage,me,rng){
 const available=CHAR[stage].pool.filter(id=>eligibleDraw(id,me));
 if(stage===0)return available.includes('burger')&&rng()<.66?'burger':'chipmunk';
 if(stage===1)return rng()<.10?'vape':choice(available.filter(id=>id!=='vape'),rng);
 return choice(available,rng)
}
function playerDraw(me,rng){return directHeals(me)<HEAL_CAP&&rng()<.25?'med':choice(COMMON.filter(id=>id!=='med'),rng)}
// The test engine is deliberately separate from the stable v6 protocol.
export const ALL_ITEMS=Object.freeze(Object.keys(ITEMS));
export function normalizeItemConfig(mode='classic',ids=null){
 if(mode==='classic')return {itemMode:'classic',allowedItems:null};
 if(mode==='chaos')return {itemMode:'chaos',allowedItems:ALL_ITEMS.slice()};
 if(mode!=='custom'||!Array.isArray(ids)||ids.some(id=>!ALL_ITEMS.includes(id)))return null;
 const allowedItems=ALL_ITEMS.filter(id=>ids.includes(id));
 if(!allowedItems.some(id=>ITEMS[id].kind!=='heal'&&id!=='rocket'))return null;
 return {itemMode:'custom',allowedItems}
}
export const pendingItems=(s,side)=>s?.placement?.[side]||[];
export const placing=s=>pendingItems(s,'p').length+pendingItems(s,'e').length>0;
export const availableSlots=(s,side)=>[0,1,2,3,4,5].filter(slot=>!s.actor[side].slots.some((n,i)=>n===slot&&!pendingItems(s,side).includes(i)));
export function placeItem(s,side,slot){
 if(!s||s.winner||!['p','e'].includes(side)||!Number.isInteger(slot)||!availableSlots(s,side).includes(slot))return null;
 const q=pendingItems(s,side),index=q[0];if(index==null)return null;
 const a=s.actor[side],old=a.slots[index],otherIndex=a.slots.indexOf(slot);
 // Reserved slots of still-boxed items are not occupied. Exchange reservations
 // without changing item order, ammo state, or any previously placed item.
 if(otherIndex>=0&&otherIndex!==index){if(!q.includes(otherIndex))return null;a.slots[otherIndex]=old}
 a.slots[index]=slot;q.shift();
 return {index,slot,id:a.inv[index],remaining:q.length}
}
export function validPlacement(s){
 if(!s?.placement)return false;
 return ['p','e'].every(side=>{const a=s.actor[side],q=s.placement[side];return Array.isArray(q)&&Array.isArray(a.inv)&&Array.isArray(a.slots)&&a.inv.length===a.slots.length&&a.inv.length<=cap&&a.inv.every(id=>ALL_ITEMS.includes(id))&&new Set(a.slots).size===a.slots.length&&a.slots.every(n=>Number.isInteger(n)&&n>=0&&n<6)&&new Set(q).size===q.length&&q.every((i,j)=>Number.isInteger(i)&&i>=0&&i<a.inv.length&&(j===0||i>q[j-1]))});
}
function itemPool(s,side){const character=seatCharacter(s,side);return s.allowedItems|| (character==null?COMMON:CHAR[character].pool)}
function initBeliefs(total,hot,hard){const q=[];for(let bits=1;bits<(1<<total)-1;bits++){let a=Array.from({length:total},(_,i)=>(bits>>i)&1),h=a.reduce((s,v)=>s+v,0);if(hard||h===hot)q.push(a)}return q}
export function replenish(s,rng=Math.random){if(s.winner||s.queue.length||placing(s))return null;
 const first=s.cycle===0;s.cycle++;s.history=[];
 let min=[4,5,5,6,6][s.roomStage??s.stage],total=min+Math.floor(rng()*3),hot=rng()<.10?(rng()<.5?1:total-1):2+Math.floor(rng()*(total-3));
 // Only 10% of loads contain exactly one shell of either type.
 let blank=total-hot;s.queue=shuffle([...Array(hot).fill(1),...Array(blank).fill(0)],rng);s.initialCounts=[hot,blank];s.ammoAudit={loaded:s.queue.slice(),events:[]};s.ammoRevision++;s.belief=initBeliefs(total,hot,s.hard);
 s.placement={p:[],e:[]};
 for(let a of ['p','e']){let me=s.actor[a];me.know=s.queue.map(()=>null);
  const n=first?4:(rng()<.5?1:2);
  const character=s.online?s.characters[a]:a==='e'?s.stage:null;
  for(let i=0;i<n;i++)if(me.inv.length<cap){
   const pool=s.allowedItems?.filter(id=>eligibleDraw(id,me));
   const id=pool?choice(pool,rng):first&&i===0&&character===4?'rocket':first&&i===0&&character===null?'med':character===null?playerDraw(me,rng):bossDraw(character,me,rng);
   const index=me.inv.length;if(addItem(me,id,rng))s.placement[a].push(index);
  }
 }
 return {...ammoSummary(s)};
}
function beliefsFor(s,a){let k=s.actor[a].know;return (s.belief||[]).filter(q=>q.length===k.length&&k.every((v,i)=>v==null||v===q[i]))}
export function odds(s,a,index=0){let k=s.actor[a].know[index];if(k!==null&&k!==undefined)return k;let b=beliefsFor(s,a);return b.length?b.reduce((x,y)=>x+(y[index]||0),0)/b.length:.5}
// Only the authoritative engine knows the complete queue. Online projections carry counts, never order.
export const isShell=v=>v===0||v===1;
export const shellName=v=>v===1?'БОЕВОЙ':v===0?'ХОЛОСТОЙ':'НЕИЗВЕСТЕН';
export function ammoSummary(s){
 if(s.online&&s.ammo&&s.queue.every(v=>v===null))return {...s.ammo};
 let hot=0,blank=0;for(const v of s.queue){if(v===1)hot++;else if(v===0)blank++;else throw Error('Invalid shell in authoritative queue')}
 return {hot,blank,total:hot+blank,revision:s.ammoRevision??0};
}
export function counts(s){let {hot,blank}=ammoSummary(s);return {hot,blank}}
// Deduce only from information available to this player. In hardcore, counts
// are deliberately excluded; a directly inspected position remains valid.
function certainFrom(ammo,knowledge,hard,index){
 if(!Number.isInteger(index)||index<0||index>=ammo.total)return null;
 if(isShell(knowledge[index]))return knowledge[index];
 if(hard)return null;
 const hot=ammo.hot-knowledge.filter(v=>v===1).length,blank=ammo.blank-knowledge.filter(v=>v===0).length;
 return hot===0&&blank>0?0:blank===0&&hot>0?1:null;
}
export function certainShellAt(s,index,side='p'){return certainFrom(ammoSummary(s),s.actor[side].know,s.hard,index)}
export function ammoSnapshot(s){return {ammo:ammoSummary(s),hard:s.hard,known:s.actor.p.know[0]??null,certain:certainShellAt(s,0),knowledge:s.actor.p.know.slice(),hp:{p:s.actor.p.hp,e:s.actor.e.hp},boost:Object.fromEntries(['p','e'].map(a=>[a,s.actor[a].boost?s.actor[a].boostId||'power':null])),itemUse:Object.fromEntries(['p','e'].map(a=>[a,{lens:!!s.actor[a].usedLens,item:!!s.actor[a].usedItem}])),turn:s.turn,cycle:s.cycle,deck:Object.fromEntries(['p','e'].map(k=>[k,{sparkCharge:s.actor[k].sparkCharge??null,frozenSlot:s.actor[k].frozenSlot??null,slots:[...s.actor[k].slots],inv:[...s.actor[k].inv],max:s.actor[k].max}]))}}
export const sameAmmo=(a,b)=>!!a&&!!b&&['revision','hot','blank','total'].every(k=>a[k]===b[k]);
const equalKnowledge=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
export function validAmmoView(s){
 if(!s||!Array.isArray(s.queue)||!s.actor?.p||!s.actor?.e||!validPlacement(s))return false;
 let a;try{a=ammoSummary(s)}catch{return false}
 const projected=s.online&&s.queue.every(v=>v===null);
 if(!projected&&!s.queue.every(isShell))return false;
 if(projected&&s.actor.e.know?.some(v=>v!==null))return false;
 return ['hot','blank','total','revision'].every(k=>Number.isSafeInteger(a[k])&&a[k]>=0)&&a.hot+a.blank===a.total&&a.total===s.queue.length&&['p','e'].every(k=>{
  const actor=s.actor[k],know=actor.know;if(actor.sparkCharge!=null&&(!Number.isInteger(actor.sparkCharge)||actor.sparkCharge<0||actor.sparkCharge>2))return false;if(actor.frozenSlot!=null&&!actor.slots.includes(actor.frozenSlot))return false;return Array.isArray(know)&&know.length===a.total&&know.every((v,i)=>v===null||(isShell(v)&&(projected||v===s.queue[i])))&&know.filter(v=>v===1).length<=a.hot&&know.filter(v=>v===0).length<=a.blank;
 });
}
// A reveal is a statement about one exact loading cycle and ammo revision.
export function inspectionProof(state,r){
 if(!r||!['scan','scan2','mirror','randomScan'].includes(ITEMS[r.id]?.kind)||!sameAmmo(ammoSummary(state),r.ammoAfter))return null;
 const proof={cycle:state.cycle,ammo:{...r.ammoAfter},id:r.id,positions:r.positions?.slice(),values:r.reveals?.slice()};
 return proofCurrent(state,proof)?proof:null;
}
export function proofCurrent(state,proof){
 if(!state||!proof||state.cycle!==proof.cycle||!validAmmoView(state)||!sameAmmo(ammoSummary(state),proof.ammo))return false;
 const kind=ITEMS[proof.id]?.kind,n=proof.ammo.total;
 const expected=kind==='scan2'?Math.min(n,2):1;
 if(!['scan','scan2','mirror','randomScan'].includes(kind)||!n||proof.positions?.length!==expected||proof.values?.length!==expected)return false;
 return proof.positions.every((pos,i)=>Number.isInteger(pos)&&pos>=1&&pos<=n&&isShell(proof.values[i])&&state.actor.p.know[pos-1]===proof.values[i]&&
 (kind!=='scan'||pos===1)&&(kind!=='scan2'||pos===i+1)&&(kind!=='mirror'||pos===n));
}
export function validLoad(before,after,r){
 if(!r||!validAmmoView(after)||!sameAmmo(ammoSummary(after),r)||r.total<2||r.hot<1||r.blank<1||after.actor.p.know.some(v=>v!==null)||after.actor.e.know.some(v=>v!==null))return false;
 if(after.initialCounts[0]!==r.hot||after.initialCounts[1]!==r.blank)return false;
 return !before||(before.ammo.total===0&&after.cycle===before.cycle+1&&r.revision===before.ammo.revision+1);
}
export function validItem(before,after,r,side){
 if(!r||!ITEMS[r.id]||!['p','e'].includes(side)||before.turn!==side||before.cycle!==after.cycle||!validAmmoView(after))return false;
 const a=before.ammo,b=ammoSummary(after),kind=ITEMS[r.id].kind,k=before.knowledge.slice(),known=after.actor.p.know;
 const used=before.itemUse[side],actor=after.actor[side],rival=after.actor[other(side)],rivalUsed=before.itemUse[other(side)];
 if(used.item||r.id==='lens'&&used.lens||actor.usedLens!==(used.lens||r.id==='lens')||actor.usedItem!==(r.id!=='lens')||rival.usedLens!==rivalUsed.lens||rival.usedItem!==rivalUsed.item)return false;
 if(!sameAmmo(a,r.ammoBefore)||!sameAmmo(b,r.ammoAfter)||r.empty!==(b.total===0)||before.turn!==after.turn)return false;
 const old=before.deck?.[side],oldRival=before.deck?.[other(side)];
 if(old&&oldRival){
  if(r.id==='sparky'&&(old.sparkCharge!=null||actor.sparkCharge!==2||actor.hp!==before.hp[side]))return false;
  if(r.id==='iceSpirit'&&(oldRival.frozenSlot!=null||rival.frozenSlot!==r.changed?.[0]||oldRival.inv[oldRival.slots.indexOf(rival.frozenSlot)]!==r.changed?.[1]))return false;
  if(r.id==='elite'&&(actor.hp!==Math.min(old.max,before.hp[side]+2)||r.changed?.[0]!==actor.hp-before.hp[side]))return false;
  if(r.id==='duplicate'){const copy=r.changed?.[0];if(!ITEMS[copy]||copy==='duplicate'||![...old.inv,...oldRival.inv].includes(copy)||actor.inv.filter(x=>x===copy).length!==old.inv.filter(x=>x===copy).length+1||actor.inv.length!==old.inv.length)return false}
 }
 let hot=a.hot,blank=a.blank,revision=a.revision;
 const scan=['scan','scan2','mirror','randomScan'].includes(kind);
 if(scan&&side==='p'){
  const n=kind==='scan2'?Math.min(2,a.total):1;
  if(r.reveals?.length!==n||r.positions?.length!==n)return false;
  for(let i=0;i<n;i++){let pos=r.positions[i]-1,v=r.reveals[i];
   if(!Number.isInteger(pos)||pos<0||pos>=a.total||!isShell(v)||(certainFrom(a,before.knowledge,before.hard,pos)!=null&&certainFrom(a,before.knowledge,before.hard,pos)!==v)||(kind==='scan'&&pos!==0)||(kind==='scan2'&&pos!==i)||(kind==='mirror'&&pos!==a.total-1))return false;k[pos]=v;
  }
 }else if(r.reveals?.length||r.positions?.length)return false;
 if(kind==='eject'||kind==='last'){
  const v=r.changed?.[0],expected=certainFrom(a,k,before.hard,kind==='last'?k.length-1:0);if(!isShell(v)||(expected!==null&&expected!==v))return false;kind==='last'?k.pop():k.shift();
  hot-=v===1?1:0;blank-=v===0?1:0;revision++;
 }else if(kind==='flip'){
  // The confirmed transformation changes exactly one shell type, never the number of shells.
  const delta=b.hot-a.hot;const expected=certainFrom(a,k,before.hard,0);if(Math.abs(delta)!==1||(expected!==null&&delta!==(expected===0?1:-1)))return false;
  hot+=delta;blank-=delta;revision++;if(k[0]!==null)k[0]^=1;
 }else if(kind==='swap'){
  if(k.length<2)return false;[k[0],k[k.length-1]]=[k[k.length-1],k[0]];revision++;
 }
 return hot>=0&&blank>=0&&sameAmmo(b,{hot,blank,total:hot+blank,revision})&&equalKnowledge(k,known);
}

export function validShot(before,after,r){
 if(!r||!isShell(r.v)||!['p','e'].includes(r.actor)||!['p','e'].includes(r.target)||before.turn!==r.actor||before.cycle!==after.cycle)return false;
 const a=before.ammo,b=after.ammo;
 return sameAmmo(a,r.ammoBefore)&&sameAmmo(b,r.ammoAfter)&&equalKnowledge(before.knowledge.slice(1),after.knowledge)&&a.total>0&&b.total===a.total-1&&b.revision===a.revision+1&&b.hot===a.hot-(r.v===1?1:0)&&b.blank===a.blank-(r.v===0?1:0)&&b.hot>=0&&b.blank>=0&&
 (before.known==null||before.known===r.v)&&(before.certain==null||before.certain===r.v)&&r.hpBefore===before.hp[r.target]&&r.hpAfter===after.hp[r.target]&&r.loss===r.hpBefore-r.hpAfter&&after.hp[other(r.target)]===before.hp[other(r.target)]&&
 r.boostId===before.boost[r.actor]&&after.boost[r.actor]===(r.kept?r.boostId:null)&&r.power===(r.boostId?2:1)&&(r.blocked===0||r.blocked===1)&&r.loss===(r.v===0?0:Math.min(r.hpBefore,r.power-r.blocked))&&(r.v===1||r.blocked===0)&&r.empty===(b.total===0)&&r.kept===(r.actor===r.target&&r.v===0);
}
// The independent journal reconstructs the exact initially loaded sequence and all allowed mutations.
export function auditAmmo(s){
 if(!s.ammoAudit)return true;
 const {loaded,events}=s.ammoAudit,q=loaded.slice();
 const initialHot=q.filter(v=>v===1).length;if(initialHot!==s.initialCounts[0]||q.length-initialHot!==s.initialCounts[1])return false;
 for(const e of events){
  if(e.kind==='pop'||e.kind==='shift'){if((e.kind==='pop'?q.pop():q.shift())!==e.v)return false;}
  else if(e.kind==='flip'){if(!q.length||q[0]!==e.before)return false;q[0]^=1;}
  else if(e.kind==='swap'){if(q.length<2)return false;[q[0],q[q.length-1]]=[q[q.length-1],q[0]];}
  else if(e.kind==='shuffle'){
   const order=e.order;
   if(!Array.isArray(order)||order.length!==q.length||new Set(order).size!==q.length||order.some(i=>!Number.isInteger(i)||i<0||i>=q.length))return false;
   q.splice(0,q.length,...order.map(i=>q[i]));
  }
  else return false;
 }
 return equalKnowledge(q,s.queue);
}
function assertQueue(s){
 if(!s.queue.every(isShell)||!auditAmmo(s))throw Error('Invalid shell queue or round journal');
 for(const k of ['p','e']){let know=s.actor[k].know;if(know.length!==s.queue.length||know.some((v,i)=>v!==null&&v!==s.queue[i]))throw Error('Shell knowledge out of sync')}
}
function take(s,fromEnd=false){assertQueue(s);if(!s.queue.length)throw Error('Empty chamber');s.ammoRevision=(s.ammoRevision??0)+1;const n=fromEnd?s.queue.pop():s.queue.shift();s.ammoAudit?.events.push({kind:fromEnd?'pop':'shift',v:n});
 for(const a of ['p','e'])fromEnd?s.actor[a].know.pop():s.actor[a].know.shift();
 s.belief=(s.belief||[]).filter(q=>q[fromEnd?q.length-1:0]===n).map(q=>fromEnd?q.slice(0,-1):q.slice(1));return n}
// Solo final-boss ability: one atomic, audited rearrangement per duel.
// It changes neither shell counts nor item counts, health, shields or boosts.
// Each replacement respects the same healing/rocket limits as normal draws.
export function seatCharacter(s,side){return s.online?(s.characters?.[side]??(side==='p'?s.localChar:s.stage)):(side==='e'?s.stage:null)}
export function slavikEligible(s,side='e'){
 if(!s||!['p','e'].includes(side)||s.winner||placing(s)||sparkReady(s)||s.turn!==side||seatCharacter(s,side)!==4)return false;
 const a=s.actor[side];
 if(!a||a.hp<1||a.hp>3||a.block)return false;
 return s.online?!a.slavikUsed&&s.queue.length>0:side==='e'&&!s.slavikUsed&&!a.usedItem&&s.queue.length>=2;
}
export function slavikHelp(state,rng=Math.random,owner='e'){
 if(!slavikEligible(state,owner))return null;
 const s=structuredClone(state);assertQueue(s);
 const before=ammoSummary(s),order=shuffle(s.queue.map((_,i)=>i),rng);
 s.queue=order.map(i=>s.queue[i]);
 s.ammoAudit?.events.push({kind:'shuffle',order});s.ammoRevision++;
 // After the new order, every previously revealed position is obsolete.
 // In hardcore preserve all publicly possible remaining compositions, not the secret count.
 const counts=new Set(s.hard?(s.belief||[]).filter(q=>q.length===s.queue.length).map(q=>q.reduce((n,v)=>n+v,0)):[before.hot]);
 if(!counts.size)for(let k=0;k<=s.queue.length;k++)counts.add(k);
 s.belief=[];
 for(let bits=0;bits<1<<s.queue.length;bits++){
  const q=Array.from({length:s.queue.length},(_,i)=>(bits>>i)&1);
  if(counts.has(q.reduce((n,v)=>n+v,0)))s.belief.push(q);
 }
 for(const side of ['p','e']){
  const a=s.actor[side],previous=a.inv.slice();a.know=s.queue.map(()=>null);a.inv=[];a.frozenSlot=null;
  const pool=itemPool(s,side);
  for(const old of previous){
   const available=pool.filter(id=>id!==old&&eligibleDraw(id,a));
   const replacement=choice(available.length?available:pool.filter(id=>eligibleDraw(id,a)),rng);
   a.inv.push(replacement);
  }
 }
 if(s.online)s.actor[owner].slavikUsed=true;else{s.actor.e.usedItem=true;s.slavikUsed=true}assertQueue(s);
 const after=ammoSummary(s);
 if(!sameAmmo(after,{...before,revision:before.revision+1})||!validAmmoView(s)||(s.online&&!validSlavik(state,s,{ammoBefore:before,ammoAfter:after},owner)))throw Error('Slavik shuffle transaction mismatch');
 return {state:s,result:{ammoBefore:before,ammoAfter:after}};
}
// Validate both authoritative and privacy-filtered online snapshots.
export function validSlavik(before,after,result,owner){
 if(!before?.online||!after?.online||!slavikEligible(before,owner)||!validAmmoView(after))return false;
 const a=ammoSummary(before),b=ammoSummary(after);
 if(!sameAmmo(a,result?.ammoBefore)||!sameAmmo(b,result?.ammoAfter)||!sameAmmo(b,{...a,revision:a.revision+1})||before.cycle!==after.cycle||before.turn!==after.turn||before.winner!==after.winner)return false;
 return ['p','e'].every(side=>{
  const x=before.actor[side],y=after.actor[side],c=seatCharacter(before,side);
  return c===seatCharacter(after,side)&&['hp','max','shield','boost','boostId','block','usedItem','usedLens'].every(k=>x[k]===y[k])&&
   !!y.slavikUsed===(side===owner||!!x.slavikUsed)&&y.know.every(v=>v===null)&&x.inv.length===y.inv.length&&equalKnowledge(x.slots,y.slots)&&
   y.inv.every(id=>(before.allowedItems||CHAR[c]?.pool).includes(id))&&directHeals(y)<=HEAL_CAP&&y.inv.filter(id=>id==='rocket').length<=1&&(!y.boost||!y.inv.includes('rocket'));
 });
}
const type=shellName;
export function isFrozen(s,a,i){const me=s?.actor?.[a];return !!me&&me.frozenSlot!=null&&me.slots[i]===me.frozenSlot}
function duplicateChoices(s,a,i){
 const me=s.actor[a],r=s.actor[other(a)];
 return [...me.inv.filter((_,j)=>j!==i),...r.inv].filter(id=>id!=='duplicate'&&ITEMS[id]&&eligibleDraw(id,me));
}
export function sparkReady(s){return !!s&&!s.winner&&!placing(s)&&s.actor[s.turn]?.sparkCharge===0}
export function sparkyStrike(state){
 if(!sparkReady(state))return null;
 const s=structuredClone(state),actor=s.turn,target=other(actor),a=s.actor[actor],b=s.actor[target],before=ammoSummary(s),hpBefore=b.hp;
 a.sparkCharge=null;const blocked=b.shield?1:0;b.shield-=blocked;if(!b.shield)b.armorId=null;
 const loss=Math.min(b.hp,2-blocked);b.hp-=loss;if(b.hp<=0)s.winner=actor;
 const result={actor,target,power:2,blocked,loss,hpBefore,hpAfter:b.hp,winner:s.winner,ammoBefore:before,ammoAfter:ammoSummary(s)};
 if(!validSpark(state,s,result))throw Error('Spark transaction mismatch');
 return {state:s,result};
}
export function validSpark(before,after,r){
 if(!r||!sparkReady(before)||!validAmmoView(after)||before.turn!==r.actor||r.target!==other(r.actor)||before.turn!==after.turn||before.cycle!==after.cycle)return false;
 const a=ammoSummary(before),b=ammoSummary(after),x=before.actor[r.target],y=after.actor[r.target],owner=after.actor[r.actor],blocked=x.shield?1:0,loss=Math.min(x.hp,2-blocked);
 return sameAmmo(a,b)&&sameAmmo(a,r.ammoBefore)&&sameAmmo(b,r.ammoAfter)&&r.power===2&&r.blocked===blocked&&r.loss===loss&&r.hpBefore===x.hp&&r.hpAfter===x.hp-loss&&y.hp===r.hpAfter&&y.shield===x.shield-blocked&&owner.hp===before.actor[r.actor].hp&&owner.sparkCharge==null&&y.sparkCharge===x.sparkCharge&&after.winner===(y.hp===0?r.actor:null)&&r.winner===after.winner&&['p','e'].every(k=>equalKnowledge(before.actor[k].know,after.actor[k].know)&&equalKnowledge(before.actor[k].slots,after.actor[k].slots)&&equalKnowledge(before.actor[k].inv,after.actor[k].inv));
}

export function usable(s,a,i){let me=s.actor[a],r=s.actor[other(a)],id=me?.inv[i],d=ITEMS[id];if(!d||s.winner||placing(s)||s.turn!==a||me.block||sparkReady(s)||isFrozen(s,a,i)||me.usedItem||(id==='lens'&&me.usedLens)||!s.queue.length)return false;
 switch(d.kind){case 'scan':return me.know[0]==null;case 'scan2':return me.know[0]==null||(s.queue.length>1&&me.know[1]==null);case 'mirror':return me.know.at(-1)==null;
 case 'sparkCharge':return me.sparkCharge==null;case 'duplicate':return duplicateChoices(s,a,i).length>0;case 'freeze':return r.inv.length>0&&r.frozenSlot==null;case 'boost':return !me.boost;case 'block':return !r.block;case 'heal':return me.hp<me.max;case 'armor':return !me.shield;case 'swap':return s.queue.length>1;case 'steal':return r.inv.length>1;default:return true}}
export function item(s,a,i,rng=Math.random){if(!usable(s,a,i))return null;
 assertQueue(s);const ammoBefore=ammoSummary(s);
 const me=s.actor[a],r=s.actor[other(a)],copies=me.inv[i]==='duplicate'?duplicateChoices(s,a,i):[],id=removeItem(me,i),d=ITEMS[id];if(id==='lens')me.usedLens=true;else me.usedItem=true;let msg='',reveals=[],positions=[],changed=[];if(a==='p')s.spent++;
 function reveal(j){me.know[j]=s.queue[j];reveals.push(s.queue[j]);positions.push(j+1)}
 function give(x){if(x&&(!s.allowedItems||s.allowedItems.includes(x))&&addItem(me,x,rng))changed=[x];return changed.length>0}
 switch(d.kind){
 case 'scan':reveal(0);msg=(a==='p'||s.online)?'Первый патрон: '+type(reveals[0])+'.':'Соперник проверил первый патрон.';break;
 case 'scan2':for(let j=0;j<Math.min(2,s.queue.length);j++)reveal(j);msg=(a==='p'||s.online)?reveals.map(type).join(' → '):'Соперник проверил два патрона.';break;
 case 'mirror':reveal(s.queue.length-1);msg=(a==='p'||s.online)?'Последний патрон: '+type(reveals[0])+'.':'Соперник использовал видеокамеру.';break;
 case 'randomScan':reveal(Math.floor(rng()*s.queue.length));msg=(a==='p'||s.online)?'Патрон №'+positions[0]+': '+type(reveals[0])+'.':'Соперник увидел случайный патрон.';break;
 case 'boost':me.boost=true;me.boostId=id;msg=id==='rocket'?'Красная кнопка · РПГ ×2.':'Следующий выстрел ×2.';break;
 case 'block':r.block=true;msg='Следующий ход соперника пропущен.';break;
 case 'heal':{const gain=Math.min(me.max-me.hp,d.heal||1);me.hp+=gain;if(id==='elite')changed=[gain];msg=gain===1?'+1 сердце.':'+'+gain+' сердца.';break}
 case 'sparkCharge':me.sparkCharge=2;msg='Спарки заряжается · 2 хода до выстрела.';break;
 case 'duplicate':{const copy=choice(copies,rng);give(copy);msg='Дубликат: '+ITEMS[copy].name+'.';break}
 case 'freeze':{const j=Math.min(r.inv.length-1,Math.floor(rng()*r.inv.length));r.frozenSlot=r.slots[j];changed=[r.frozenSlot,r.inv[j]];msg='Заморожен предмет: '+ITEMS[r.inv[j]].name+'.';break}
 case 'armor':me.shield=1;me.armorId=id;msg='Защита на 1 урон.';break;
 case 'eject':case 'last':{let v=take(s,d.kind==='last');changed=[v];s.history.push({v,kind:'eject',actor:a});msg=(d.kind==='last'?'Рассеян последний: ':'Извлечён первый: ')+type(v)+'.';break}
 case 'flip':s.ammoRevision++;s.ammoAudit?.events.push({kind:'flip',before:s.queue[0]});s.queue[0]^=1;for(let k of ['p','e'])if(s.actor[k].know[0]!=null)s.actor[k].know[0]^=1;s.belief=s.belief.map(q=>[q[0]^1,...q.slice(1)]);msg='Тип первого патрона изменён. Состав обновлён.';break;
 case 'swap':{s.ammoRevision++;s.ammoAudit?.events.push({kind:'swap'});let j=s.queue.length-1;let swap=q=>{[q[0],q[j]]=[q[j],q[0]];return q};swap(s.queue);for(let k of ['p','e'])swap(s.actor[k].know);s.belief=s.belief.map(q=>swap(q.slice()));msg='Первый и последний поменялись местами.';break}
 case 'steal':{let j=Math.floor(rng()*r.inv.length),x=removeItem(r,j);changed=[j,x];msg='Убран предмет: '+ITEMS[x].name+'.';break}
 case 'bag':{const pool=(directHeals(me)<HEAL_CAP?['helmet','candy']:['helmet']).filter(id=>!s.allowedItems||s.allowedItems.includes(id));msg=give(choice(pool,rng))?'В рюкзаке: '+ITEMS[changed[0]].name+'.':'Рюкзак пуст.';break};
 case 'slots':{let roll=rng();if(roll<.45&&me.hp<me.max){me.hp++;msg='139! +1 сердце.'}else if(roll<.80){const pool=['plate','mirror','token'].filter(id=>!s.allowedItems||s.allowedItems.includes(id));msg=give(choice(pool,rng))?'Слоты выдали: '+ITEMS[changed[0]].name+'.':'Ничего не выпало.'}else msg='Ничего не выпало.';break}
 }
 assertQueue(s);return{id,msg,changed,ammoBefore,ammoAfter:ammoSummary(s),reveals:(a==='p'||s.online)?reveals:[],positions:(a==='p'||s.online)?positions:[],empty:!s.queue.length};
}
export function shot(s,a,target){if(!s.queue.length||s.winner||placing(s)||s.turn!==a||!s.actor[target]||s.actor[a].block||sparkReady(s))return null;
 assertQueue(s);const ammoBefore=ammoSummary(s);const me=s.actor[a],t=s.actor[target];const hpBefore=t.hp;let v=take(s),power=me.boost?2:1,boostId=me.boost?(me.boostId||'power'):null,loss=0,blocked=0,kept=a===target&&v===0,skipped=false;
 if(!kept){me.boost=false;me.boostId=null;}
 if(v===1){blocked=t.shield?1:0;t.shield-=blocked;if(!t.shield)t.armorId=null;loss=Math.min(t.hp,power-blocked);t.hp=hpBefore-loss}
 s.history.push({v,kind:'shot',actor:a,target});if(a==='p')s.shots++;if(t.hp<=0)s.winner=other(target);
 if(!s.winner&&!kept){me.frozenSlot=null;let next=other(a);if(s.actor[next].block){s.actor[next].block=false;s.actor[next].usedItem=false;s.actor[next].usedLens=false;s.actor[next].frozenSlot=null;skipped=true;s.turn=a}else s.turn=next;const entering=s.actor[s.turn];entering.usedItem=false;entering.usedLens=false;if(entering.sparkCharge>0)entering.sparkCharge--}
 assertQueue(s);return{v,ammoBefore,ammoAfter:ammoSummary(s),power,boostId,loss,blocked,hpBefore,hpAfter:t.hp,target,actor:a,kept,skipped,winner:s.winner,empty:!s.queue.length};
}
export function aiItem(s,a,rng=Math.random){let me=s.actor[a],r=s.actor[other(a)],p=odds(s,a),last=odds(s,a,s.queue.length-1),best=-1,score=3;
 for(let i=0;i<me.inv.length;i++){if(!usable(s,a,i))continue;let d=ITEMS[me.inv[i]],w=0;
 switch(d.kind){
 case 'sparkCharge':w=9.8;break;
 case 'freeze':w=r.inv.length>=2?7.2:4.7;break;
 case 'duplicate':w=6.9;break;
 case 'heal':w=d.heal===2?(me.max-me.hp>=2?14:7):a==='e'&&s.stage===0?(me.hp===1&&rng()<.72?12:0):me.hp<=2?12:7;break;
 case 'armor':w=p>=.35?8:4;break;
 case 'scan':case 'scan2':w=p>0&&p<1?10:0;break;
 case 'mirror':w=last>0&&last<1?5:0;break;
 case 'randomScan':w=p>0&&p<1?5:0;break;
 case 'block':w=s.queue.length>1?7:2;break;
 case 'boost':w=p>=.65&&r.hp>1?9:0;break;
 case 'steal':w=r.inv.length>=3?7.5:5;break;
 case 'bag':w=me.hp<me.max?7:6;break;
 case 'slots':w=me.hp<me.max?9:6;break;
 case 'flip':w=p<.5?11*(1-p):0;break;
 case 'eject':w=me.inv[i]==='beer'?(s.queue.length>1&&p>.65&&me.hp<=2?7:p<.23?5:0):s.queue.length>1&&p>.6&&r.shield?5:0;break;
 case 'last':w=s.queue.length>1&&last>.5?4.5:0;break;
 case 'swap':w=last-p>.12?8*(last-p)+4:0;break;
 }w+=rng()*.2;if(w>score){score=w;best=i}}
 return best;
}
export function aiTarget(s,a,rng=Math.random,skill=null){let p=odds(s,a),st=skill===null?s.stage:skill,me=s.actor[a],r=s.actor[other(a)];
 if(p===1)return other(a);if(p===0)return a;if(me.hp<=1&&!me.shield)return other(a);if(me.boost&&p>.40)return other(a);if(r.block)return other(a);
 if(a==='e'&&st===0&&rng()<.28)return rng()<.5?a:other(a);let threshold=st<2?.37:st<4?.45:.49;if(me.shield)threshold+=.15;if(r.shield)threshold+=.07;if(r.hp===1)threshold-=.16;return p<threshold?a:other(a)}

export function initialOnline(p,e,rng=Math.random,config=normalizeItemConfig()){
 const s=initial(p,false);
 s.online=true;s.characters={p,e};s.roomStage=p;Object.assign(s,config);
 for(const a of ['p','e']){s.actor[a].hp=ONLINE_HP;s.actor[a].max=ONLINE_HP}
 s.turn=rng()<.5?'p':'e';return s;
}

export function checkedAction(state,a,kind,arg,rng=Math.random){
 if(kind==='slavik')return state.online?slavikHelp(state,rng,a):null;
 const next=structuredClone(state),before=ammoSnapshot(state);
 const result=kind==='shot'?shot(next,a,arg):kind==='item'?item(next,a,arg,rng):null;
 if(!result)return null;
 const publicResult=kind==='item'&&a==='e'?{...result,reveals:[],positions:[]}:result;
 if(!validAmmoView(next)||!(kind==='shot'?validShot(before,ammoSnapshot(next),result):validItem(before,next,publicResult,a)))throw Error('Ammo transaction mismatch');
 return {state:next,result};
}
