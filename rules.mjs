// Independent, deterministic match engine. No DOM, WebGL or audio dependency.
export const COMMON=['lens','power','cuffs','med','mirror','plate','token'];
export const CHAR=[
 {id:'vitya',name:'ВИТЯ',title:'Витя',room:'БУФЕТ',hp:3,p:5,pool:['burger','chipmunk'],line:'«Ну что, поиграем?»',win:'Витя отодвигает стул. Первый замок открыт.'},
 {id:'rostik',name:'РОСТИК',title:'Ростик',room:'ГАЗЯВА',hp:5,p:5,pool:['hookah','cookie','doll','vape'],line:'«…»',win:'Ростик исчезает в дымке. Вторая дверь открыта.'},
 {id:'helin',name:'АЛЬФРЕДО',title:'Альфредо / Хелин',room:'ПОСТ 139',hp:5,p:5,pool:['gpu','leyla','slots'],line:'«Лейла, следи за ним.»',win:'Альфредо убирает руки со стола. Третий замок открыт.'},
 {id:'narek',name:'НАРЕК',title:'Нарек',room:'АРЕНА',hp:6,p:4,pool:['uga','king'],line:'«Сыграем по моим правилам.»',win:'Нарек опускает голову. Остался только главный.'},
 {id:'gleb',name:'ГЛЕБ',title:'Глеб / SASAVOT',room:'ОТДЕЛЕНИЕ 141',hp:6,p:6,pool:['helmet','candy','bag','beer'],line:'«Наконец-то. Посмотрим, чего ты стоишь.»',win:'Главный замок снят. Выход открыт.'}
];

export const ITEMS={
 lens:{name:'Лупа',desc:'Показывает тип первого патрона.',kind:'scan'},
 power:{name:'Усилитель',desc:'Следующий выстрел ×2. Холостой по себе не расходует усилитель.',kind:'boost'},
 cuffs:{name:'Наручники',desc:'Соперник пропускает следующий ход целиком.',kind:'block'},
 med:{name:'Аптечка',desc:'Восстанавливает одно сердце, не выше максимума.',kind:'heal'},
 mirror:{name:'Зеркало',desc:'Показывает тип последнего патрона.',kind:'mirror'},
 plate:{name:'Бронепластина',desc:'Блокирует один пункт следующего полученного урона.',kind:'armor'},
 token:{name:'Жетон',desc:'Извлекает первый патрон без выстрела.',kind:'eject'},
 chipmunk:{name:'Бурундук',desc:'Уносит случайный предмет соперника. Последний предмет защищён.',kind:'steal'},
 beer:{name:'Пиво',desc:'Извлекает первый патрон без выстрела. Ход сохраняется.',kind:'eject'},
 burger:{name:'Бургер',desc:'Восстанавливает одно сердце.',kind:'heal'},
 hookah:{name:'Калик',desc:'Рассеивает последний патрон и раскрывает его тип.',kind:'last'},
 doll:{name:'Лялька',desc:'Меняет местами первый и последний патроны.',kind:'swap'},
 cookie:{name:'Хрумка',desc:'Восстанавливает одно сердце.',kind:'heal'},
 vape:{name:'Вейп',desc:'Показывает случайную позицию в очереди и тип её патрона. Очередь не меняется.',kind:'randomScan'},
 slots:{name:'Слоты 139',desc:'45% — сердце, 35% — бронепластина, зеркало или жетон, 20% — пусто. При полном здоровье шанс предмета 80%.',kind:'slots'},
 gpu:{name:'Видеокарта',desc:'Показывает два следующих патрона.',kind:'scan2'},
 leyla:{name:'Лейла',desc:'Случайный предмет соперника исчезает. Последний предмет защищён.',kind:'steal'},
 uga:{name:'Угабуга',desc:'Меняет тип первого патрона на противоположный.',kind:'flip'},
 king:{name:'Король',desc:'Уничтожает один случайный предмет соперника, кроме последнего. Ход не пропускается.',kind:'steal'},
 helmet:{name:'Шлем',desc:'Поглощает один пункт следующего полученного урона.',kind:'armor'},
 candy:{name:'Конфетка',desc:'Восстанавливает одно сердце.',kind:'heal'},
 bag:{name:'Рюкзак',desc:'Даёт шлем или конфетку. Другой рюкзак не выпадает.',kind:'bag'}
};
export const cap=5, ONLINE_HP=5;
export const other=a=>a==='p'?'e':'p';
const choice=(arr,rng=Math.random)=>arr[Math.min(arr.length-1,Math.floor(rng()*arr.length))];
export function shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function initial(stage=0,hard=false,trophy=null){const c=CHAR[stage];
 const make=max=>({hp:max,max,inv:[],slots:[],shield:0,block:false,boost:false,know:[],usedItem:false});
 return {stage,hard,cycle:0,ammoRevision:0,history:[],queue:[],initialCounts:[0,0],turn:'p',winner:null,shots:0,spent:0,trophy,belief:[],actor:{p:make(c.p),e:make(c.hp)}};
}
// Six places on each table strip; only five may be occupied.
export function addItem(a,id,rng=Math.random){if(a.inv.length>=cap||!ITEMS[id])return false;let free=[0,1,2,3,4,5].filter(n=>!a.slots.includes(n));a.inv.push(id);a.slots.push(choice(free,rng));return true}
function removeItem(a,i){a.slots.splice(i,1);return a.inv.splice(i,1)[0]}
function bossDraw(stage,rng){if(stage===0)return rng()<.22?'chipmunk':'burger';if(stage===1)return rng()<.10?'vape':choice(['hookah','doll','cookie'],rng);return choice(CHAR[stage].pool,rng)}
function initBeliefs(total,hot,hard){const q=[];for(let bits=1;bits<(1<<total)-1;bits++){let a=Array.from({length:total},(_,i)=>(bits>>i)&1),h=a.reduce((s,v)=>s+v,0);if(hard||h===hot)q.push(a)}return q}
export function replenish(s,rng=Math.random){if(s.winner||s.queue.length)return null;
 const first=s.cycle===0;s.cycle++;s.history=[];
 let min=[4,5,5,6,6][s.roomStage??s.stage],total=min+Math.floor(rng()*3),hot=rng()<.10?(rng()<.5?1:total-1):2+Math.floor(rng()*(total-3));
 // Only 10% of loads contain exactly one shell of either type.
 let blank=total-hot;s.queue=shuffle([...Array(hot).fill(1),...Array(blank).fill(0)],rng);s.initialCounts=[hot,blank];s.ammoRevision++;s.belief=initBeliefs(total,hot,s.hard);
 for(let a of ['p','e']){let me=s.actor[a];me.know=s.queue.map(()=>null);
  const n=first?4:(rng()<.5?1:2);
  for(let i=0;i<n;i++)if(me.inv.length<cap)addItem(me,s.online?bossDraw(s.characters[a],rng):a==='p'?choice(COMMON,rng):bossDraw(s.stage,rng),rng)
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
export function ammoSnapshot(s){return {ammo:ammoSummary(s),known:s.actor.p.know[0]??null,hp:{p:s.actor.p.hp,e:s.actor.e.hp},turn:s.turn,cycle:s.cycle}}
export function validShot(before,after,r){
 if(!r||!isShell(r.v)||!['p','e'].includes(r.actor)||!['p','e'].includes(r.target)||before.turn!==r.actor||before.cycle!==after.cycle)return false;
 const a=before.ammo,b=after.ammo;
 return a.total>0&&b.total===a.total-1&&b.revision===a.revision+1&&b.hot===a.hot-(r.v===1?1:0)&&b.blank===a.blank-(r.v===0?1:0)&&b.hot>=0&&b.blank>=0&&
 (before.known==null||before.known===r.v)&&r.hpBefore===before.hp[r.target]&&r.hpAfter===after.hp[r.target]&&r.loss===r.hpBefore-r.hpAfter&&after.hp[other(r.target)]===before.hp[other(r.target)]&&
 (r.power===1||r.power===2)&&(r.blocked===0||r.blocked===1)&&r.loss===(r.v===0?0:Math.min(r.hpBefore,r.power-r.blocked))&&(r.v===1||r.blocked===0)&&r.empty===(b.total===0)&&r.kept===(r.actor===r.target&&r.v===0);
}
function assertQueue(s){
 if(!s.queue.every(isShell))throw Error('Invalid shell queue');
 for(const k of ['p','e']){let know=s.actor[k].know;if(know.length!==s.queue.length||know.some((v,i)=>v!==null&&v!==s.queue[i]))throw Error('Shell knowledge out of sync')}
}
function take(s,fromEnd=false){assertQueue(s);if(!s.queue.length)throw Error('Empty chamber');s.ammoRevision=(s.ammoRevision??0)+1;const n=fromEnd?s.queue.pop():s.queue.shift();
 for(const a of ['p','e'])fromEnd?s.actor[a].know.pop():s.actor[a].know.shift();
 s.belief=(s.belief||[]).filter(q=>q[fromEnd?q.length-1:0]===n).map(q=>fromEnd?q.slice(0,-1):q.slice(1));return n}
const type=shellName;
export function usable(s,a,i){let me=s.actor[a],r=s.actor[other(a)],id=me?.inv[i],d=ITEMS[id];if(!d||s.winner||s.turn!==a||me.block||me.usedItem||!s.queue.length)return false;
 switch(d.kind){case 'scan':return me.know[0]==null;case 'scan2':return me.know[0]==null||(s.queue.length>1&&me.know[1]==null);case 'mirror':return me.know.at(-1)==null;
 case 'boost':return !me.boost;case 'block':return !r.block;case 'heal':return me.hp<me.max;case 'armor':return !me.shield;case 'swap':return s.queue.length>1;case 'steal':return r.inv.length>1;default:return true}}
export function item(s,a,i,rng=Math.random){if(!usable(s,a,i))return null;
 assertQueue(s);const ammoBefore=ammoSummary(s);
 const me=s.actor[a],r=s.actor[other(a)],id=removeItem(me,i),d=ITEMS[id];me.usedItem=true;let msg='',reveals=[],positions=[],changed=[];if(a==='p')s.spent++;
 function reveal(j){me.know[j]=s.queue[j];reveals.push(s.queue[j]);positions.push(j+1)}
 function give(x){if(addItem(me,x,rng))changed=[x]}
 switch(d.kind){
 case 'scan':reveal(0);msg=(a==='p'||s.online)?'Первый патрон: '+type(reveals[0])+'.':'Соперник проверил первый патрон.';break;
 case 'scan2':for(let j=0;j<Math.min(2,s.queue.length);j++)reveal(j);msg=(a==='p'||s.online)?reveals.map(type).join(' → '):'Соперник проверил два патрона.';break;
 case 'mirror':reveal(s.queue.length-1);msg=(a==='p'||s.online)?'Последний патрон: '+type(reveals[0])+'.':'Соперник посмотрел последний патрон.';break;
 case 'randomScan':reveal(Math.floor(rng()*s.queue.length));msg=(a==='p'||s.online)?'Патрон №'+positions[0]+': '+type(reveals[0])+'.':'Соперник увидел случайный патрон.';break;
 case 'boost':me.boost=true;msg='Следующий выстрел ×2.';break;
 case 'block':r.block=true;msg='Следующий ход соперника пропущен.';break;
 case 'heal':me.hp=Math.min(me.max,me.hp+1);msg='+1 сердце.';break;
 case 'armor':me.shield=1;me.armorId=id;msg='Защита на 1 урон.';break;
 case 'eject':case 'last':{let v=take(s,d.kind==='last');changed=[v];s.history.push({v,kind:'eject',actor:a});msg=(d.kind==='last'?'Рассеян последний: ':'Извлечён первый: ')+type(v)+'.';break}
 case 'flip':s.ammoRevision++;s.queue[0]^=1;for(let k of ['p','e'])if(s.actor[k].know[0]!=null)s.actor[k].know[0]^=1;s.belief=s.belief.map(q=>[q[0]^1,...q.slice(1)]);msg='Тип первого патрона изменён. Состав обновлён.';break;
 case 'swap':{s.ammoRevision++;let j=s.queue.length-1;let swap=q=>{[q[0],q[j]]=[q[j],q[0]];return q};swap(s.queue);for(let k of ['p','e'])swap(s.actor[k].know);s.belief=s.belief.map(q=>swap(q.slice()));msg='Первый и последний поменялись местами.';break}
 case 'steal':{let j=Math.floor(rng()*r.inv.length),x=removeItem(r,j);changed=[j,x];msg='Убран предмет: '+ITEMS[x].name+'.';break}
 case 'bag':give(choice(['helmet','candy'],rng));msg='В рюкзаке: '+ITEMS[changed[0]].name+'.';break;
 case 'slots':{let roll=rng();if(roll<.45&&me.hp<me.max){me.hp++;msg='139! +1 сердце.'}else if(roll<.80){give(choice(['plate','mirror','token'],rng));msg='Слоты выдали: '+ITEMS[changed[0]].name+'.'}else msg='Ничего не выпало.';break}
 }
 assertQueue(s);return{id,msg,changed,ammoBefore,ammoAfter:ammoSummary(s),reveals:(a==='p'||s.online)?reveals:[],positions:(a==='p'||s.online)?positions:[],empty:!s.queue.length};
}
export function shot(s,a,target){if(!s.queue.length||s.winner||s.turn!==a||!s.actor[target]||s.actor[a].block)return null;
 assertQueue(s);const ammoBefore=ammoSummary(s);const me=s.actor[a],t=s.actor[target];const hpBefore=t.hp;let v=take(s),power=me.boost?2:1,loss=0,blocked=0,kept=a===target&&v===0,skipped=false;
 if(!kept)me.boost=false;
 if(v===1){blocked=t.shield?1:0;t.shield-=blocked;if(!t.shield)t.armorId=null;loss=Math.min(t.hp,power-blocked);t.hp=hpBefore-loss}
 s.history.push({v,kind:'shot',actor:a,target});if(a==='p')s.shots++;if(t.hp<=0)s.winner=other(target);
 if(!s.winner&&!kept){let next=other(a);if(s.actor[next].block){s.actor[next].block=false;s.actor[next].usedItem=false;skipped=true;s.turn=a}else s.turn=next;s.actor[s.turn].usedItem=false}
 assertQueue(s);return{v,ammoBefore,ammoAfter:ammoSummary(s),power,loss,blocked,hpBefore,hpAfter:t.hp,target,actor:a,kept,skipped,winner:s.winner,empty:!s.queue.length};
}
export function aiItem(s,a,rng=Math.random){let me=s.actor[a],r=s.actor[other(a)],p=odds(s,a),last=odds(s,a,s.queue.length-1),best=-1,score=3;
 for(let i=0;i<me.inv.length;i++){if(!usable(s,a,i))continue;let d=ITEMS[me.inv[i]],w=0;
 switch(d.kind){
 case 'heal':w=a==='e'&&s.stage===0?(me.hp===1&&rng()<.72?12:0):me.hp<=2?12:7;break;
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

export function initialOnline(p,e,rng=Math.random){
 const s=initial(p,false);
 s.online=true;s.characters={p,e};s.roomStage=p;
 for(const a of ['p','e']){s.actor[a].hp=ONLINE_HP;s.actor[a].max=ONLINE_HP}
 s.turn=rng()<.5?'p':'e';return s;
}
