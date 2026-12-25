import * as THREE from "./lib/three.module.mjs";
const ASSETS={"vitya": "./assets/vitya.webp", "rostik": "./assets/rostik.webp", "helin": "./assets/helin.webp", "narek": "./assets/narek.webp", "gleb": "./assets/gleb.webp", "audio": {"shot": "./assets/shot.mp3", "click": "./assets/click.mp3", "load": "./assets/load.mp3", "item": "./assets/item.mp3", "door": "./assets/door.mp3"}, "music": "./assets/music.ogg"};
"use strict";
const COMMON=['lens','power','cuffs','med','eject'];
const CHAR=[
 {id:'vitya',name:'ВИТЯ',title:'Витя',room:'БУФЕТ',hp:3,p:5,pool:['burger'],line:'«Ну что, поиграем?»',win:'Витя отодвигает стул. Первый замок открыт.'},
 {id:'rostik',name:'РОСТИК',title:'Ростик',room:'ГАЗЯВА',hp:5,p:5,pool:['hookah','cookie','doll'],line:'«…»',win:'Ростик исчезает в дымке. Вторая дверь открыта.'},
 {id:'helin',name:'АЛЬФРЕДО',title:'Альфредо / Хелин',room:'ПОСТ 139',hp:5,p:5,pool:['gpu','leyla','slots'],line:'«Лейла, следи за ним.»',win:'Хелин убирает руки со стола. Третий замок открыт.'},
 {id:'narek',name:'НАРЕК',title:'Нарек',room:'АРЕНА',hp:6,p:4,pool:['uga','king'],line:'«Сыграем по моим правилам.»',win:'Нарек опускает голову. Остался только главный.'},
 {id:'gleb',name:'SASAVOT',title:'Глеб / SASAVOT',room:'ОТДЕЛЕНИЕ 141',hp:6,p:6,pool:['helmet','candy','bag'],line:'«Наконец-то. Посмотрим, чего ты стоишь.»',win:'Главный замок снят. Выход открыт.'}
];
const ITEMS={
 lens:{name:'Лупа',desc:'Узнать тип первого патрона.',asset:'core',cell:1,kind:'scan'},
 power:{name:'Усилитель',desc:'Следующий игровой выстрел наносит ×2 урон.',asset:'core',cell:2,kind:'boost'},
 cuffs:{name:'Наручники',desc:'Противник пропускает следующий ход.',asset:'core',cell:3,kind:'block'},
 med:{name:'Аптечка',desc:'Восстановить одно сердце.',asset:'core',cell:4,kind:'heal'},
 eject:{name:'Экстрактор',desc:'Удалить первый патрон без выстрела.',asset:'core',cell:5,kind:'eject'},
 helmet:{name:'Шлем',desc:'Поглощает один пункт следующего урона.',asset:'personalA',cell:0,kind:'armor'},
 candy:{name:'Конфетка',desc:'Восстановить одно сердце.',asset:'personalA',cell:1,kind:'heal'},
 bag:{name:'Рюкзак',desc:'Получить один случайный предмет Глеба (шлем или конфетка).',asset:'personalA',cell:2,kind:'bag'},
 hookah:{name:'Кальян',desc:'Дым рассеивает последний патрон в очереди; его тип раскрывается.',asset:'personalA',cell:3,kind:'last'},
 cookie:{name:'Печенька',desc:'Восстановить одно сердце.',asset:'personalA',cell:4,kind:'heal'},
 doll:{name:'Лялька',desc:'Поменять местами первый и последний патроны.',asset:'personalA',cell:5,kind:'swap'},
 slots:{name:'Слоты 139',desc:'45% — сердце, 35% — особый предмет, 20% — пусто. При полном здоровье бонус сердца заменяется предметом.',asset:'personalB',cell:0,kind:'slots'},
 leyla:{name:'Лейла',desc:'Сбивает случайный предмет соперника со стола.',asset:'personalB',cell:1,kind:'steal'},
 gpu:{name:'Видеокарта',desc:'Показывает два следующих патрона.',asset:'personalB',cell:2,kind:'scan2'},
 uga:{name:'Угабуга',desc:'Меняет тип первого патрона на противоположный.',asset:'personalB',cell:3,kind:'flip'},
 king:{name:'Король',desc:'Королевский приказ: соперник пропускает следующий ход.',asset:'personalB',cell:4,kind:'block'},
 burger:{name:'Бургер',desc:'Восстанавливает одно сердце.',asset:'personalB',cell:5,kind:'heal'}
};
const cap=6;
const other=a=>a==='p'?'e':'p';
const choice=(arr,rng=Math.random)=>arr[Math.floor(rng()*arr.length)];
function shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function initial(stage=0,hard=false,trophy=null){let c=CHAR[stage],pmax=c.p-(hard&&(stage===0||stage===1||stage===4)?1:0);return {stage,hard,cycle:0,history:[],queue:[],initialCounts:[0,0],turn:'p',winner:null,shots:0,spent:0,trophy,actor:{p:{hp:pmax,max:pmax,inv:[],shield:0,block:false,boost:false,know:[]},e:{hp:c.hp,max:c.hp,inv:[],shield:0,block:false,boost:false,know:[]}}}}
function addItem(a,id){if(a.inv.length>=cap)return false;a.inv.push(id);return true}
function replenish(s,rng=Math.random){let first=s.cycle===0;s.cycle++;s.history=[];const st=s.stage;let hot,blank;if(first){[hot,blank]=[[2,3],[3,3],[3,4],[4,3],[4,4]][st]}else{const total=4+Math.floor(rng()*(st>=2?4:3));hot=Math.min(total-1,Math.max(1,Math.round(total*(.35+rng()*.30))));blank=total-hot}
 s.queue=shuffle([...Array(hot).fill(1),...Array(blank).fill(0)],rng);s.initialCounts=[hot,blank];for(const k of ['p','e'])s.actor[k].know=s.queue.map(()=>null);
 const pa=s.actor.p,ea=s.actor.e,pool=CHAR[st].pool;
 if(first){addItem(pa,'lens');addItem(pa,'cuffs');addItem(pa,'power');if(st>=2)addItem(pa,'med');for(let id of pool)addItem(ea,id);if(st===2||st===3)addItem(ea,choice(pool,rng));if(s.hard&&st>0)addItem(ea,choice(pool,rng));}
 else{const cnt=st>=3?3:2;for(let i=0;i<cnt;i++)addItem(pa,choice(COMMON,rng));const enemyCnt=st===0?1:st===4?2:st===2?1:2;for(let i=0;i<enemyCnt+(s.hard&&st===3?1:0);i++)addItem(ea,choice(pool,rng));
 if(st===0&&pa.hp<=2&&!pa.inv.some(x=>ITEMS[x].kind==='heal'))addItem(pa,'med');}
 return {hot,blank};
}
function odds(s,a){let k=s.actor[a].know[0];return k!==null&&k!==undefined?k:s.queue.reduce((x,y)=>x+y,0)/Math.max(s.queue.length,1)}
function counts(s){let hot=s.queue.reduce((a,b)=>a+b,0);return {hot,blank:s.queue.length-hot}}
function take(s,fromEnd=false){const n=fromEnd?s.queue.pop():s.queue.shift();for(const a of ['p','e'])fromEnd?s.actor[a].know.pop():s.actor[a].know.shift();return n}
function usable(s,a,i){let me=s.actor[a],r=s.actor[other(a)],id=me.inv[i],d=ITEMS[id];if(!d||s.winner)return false;switch(d.kind){case 'scan':return s.queue.length>0&&me.know[0]===null;case 'scan2':return s.queue.length>0&&(me.know[0]===null||s.queue.length>1&&me.know[1]===null);case 'boost':return !me.boost&&s.queue.length>0;case 'block':return !r.block;case 'heal':return me.hp<me.max;case 'armor':return me.shield===0;case 'bag':return me.inv.length<=5;case 'eject':case 'last':case 'flip':return s.queue.length>0;case 'swap':return s.queue.length>1;case 'steal':return r.inv.length>0;case 'burger':return me.hp<me.max||me.shield===0;default:return true}}
function item(s,a,i,rng=Math.random){if(!usable(s,a,i))return null;const me=s.actor[a],r=s.actor[other(a)],id=me.inv.splice(i,1)[0],d=ITEMS[id];let msg='',reveals=[],changed=[];if(a==='p')s.spent++;
 switch(d.kind){
 case 'scan':me.know[0]=s.queue[0];reveals=[s.queue[0]];msg=a==='p'?'Первый патрон: '+(s.queue[0]?'БОЕВОЙ':'ХОЛОСТОЙ')+'.':'Соперник проверил первый патрон.';break;
 case 'scan2':for(let j=0;j<Math.min(2,s.queue.length);j++){me.know[j]=s.queue[j];reveals.push(s.queue[j])}msg=a==='p'?'Очередь: '+reveals.map(x=>x?'БОЕВОЙ':'ХОЛОСТОЙ').join(' → '):'Соперник проверил два патрона.';break;
 case 'boost':me.boost=true;msg='Следующий выстрел ×2.';break;
 case 'block':r.block=true;msg='Следующий ход соперника заблокирован.';break;
 case 'heal':me.hp=Math.min(me.max,me.hp+1);msg='+1 сердце.';break;
 case 'armor':me.shield=1;msg='Установлена защита на 1 урон.';break;
 case 'eject':{let v=take(s);changed=[v];s.history.push({v,kind:'eject'});msg='Извлечён '+(v?'боевой':'холостой')+' патрон.';break}
 case 'last':{let v=take(s,true);changed=[v];s.history.push({v,kind:'eject'});msg='Убран последний '+(v?'боевой':'холостой')+' патрон.';break}
 case 'flip':s.queue[0]^=1;for(const k of ['p','e'])if(s.actor[k].know[0]!==null)s.actor[k].know[0]^=1;msg='Тип первого патрона изменён.';break;
 case 'swap':{let j=s.queue.length-1;[s.queue[0],s.queue[j]]=[s.queue[j],s.queue[0]];for(const k of ['p','e']){let q=s.actor[k].know;[q[0],q[j]]=[q[j],q[0]]}msg='Первый и последний патроны поменялись местами.';break}
 case 'steal':{let j=Math.floor(rng()*r.inv.length),x=r.inv.splice(j,1)[0];changed=[j,x];msg='Лейла сбила со стола: '+ITEMS[x].name+'.';break}
 case 'bag':{let gained=[];for(let j=0;j<1;j++){let x=choice(a==='e'?['helmet','candy']:COMMON,rng);if(addItem(me,x)){gained.push(ITEMS[x].name);changed.push(x)}}msg='В рюкзаке: '+gained.join(', ')+'.';break}
 case 'slots':{let roll=rng();if(roll<.45&&me.hp<me.max){me.hp++;msg='139! +1 сердце.'}else if(roll<.80){const x=choice(a==='e'?['gpu','leyla']:COMMON,rng);addItem(me,x);changed=[x];msg='Слоты выдали: '+ITEMS[x].name+'.'}else msg='Ничего не выпало.';break}
 case 'burger':{let gained=me.hp<me.max;me.hp=Math.min(me.max,me.hp+1);me.shield=1;msg=(gained?'+1 сердце. ':'')+'Бургер дал защиту.';break}
 }
 return{id,msg,changed,reveals:a==='p'?reveals:[],empty:!s.queue.length};
}
function shot(s,a,target){if(!s.queue.length||s.winner||s.turn!==a)return null;const me=s.actor[a],t=s.actor[target];let v=take(s),power=me.boost?2:1,loss=0;me.boost=false;if(v){let block=Math.min(power,t.shield);t.shield-=block;loss=Math.min(t.hp,power-block);t.hp=Math.max(0,t.hp-loss)}s.history.push({v,kind:'shot',actor:a,target});if(a==='p')s.shots++;let kept=a===target&&!v,skipped=false;if(t.hp<=0)s.winner=other(target);if(!s.winner&&!kept){let next=other(a);if(s.actor[next].block){s.actor[next].block=false;skipped=true;s.turn=a}else s.turn=next}return{v,power,loss,target,actor:a,kept,skipped,winner:s.winner,empty:!s.queue.length}}
function aiItem(s,a,rng=Math.random,used=0,skill=null){const me=s.actor[a],r=s.actor[other(a)],p=odds(s,a),st=skill===null?s.stage:skill;let best=-1,score=0; if(used>=(st<2?2:3))return -1;
 for(let i=0;i<me.inv.length;i++){if(!usable(s,a,i))continue;let d=ITEMS[me.inv[i]],w=0;switch(d.kind){
 case 'heal':w=me.hp<=2?12:me.hp<me.max?6:0;break;
 case 'burger':w=me.hp<me.max?13:me.shield===0?7:0;break;
 case 'armor':w=me.shield===0&&p>=.35?6:1;break;
 case 'scan':case 'scan2':w=me.know[0]===null&&p>0&&p<1?10:0;break;
 case 'block':w=s.queue.length>1&&p>.38&&!me.boost?6.7:p>.7?5:1;break;
 case 'boost':w=p===1&&r.hp>1&&r.shield<2?10:p>.75&&r.hp>1?4:0;break;
 case 'steal':w=r.inv.length>=3?7:r.inv.length?4:0;break;
 case 'bag':w=me.inv.length<=4?8:3;break;
 case 'slots':w=me.hp<me.max?7:3;break;
 case 'flip':w=p===0&&s.queue.length>1?8:p<.35?4:0;break;
 case 'eject':w=p===1&&r.shield&&s.queue.length>1?4:0;break;
 case 'last':w=p<.35&&s.queue.length>2?3:0;break;
 case 'swap':w=me.know[0]===0&&me.know[s.queue.length-1]===1?8:me.know[0]===0&&s.queue.length>2?4:0;break;
 }if(st<1&&d.kind==='scan')w*=.7;if(st<2&&d.kind==='boost')w*=.8;w+=rng()*.7;if(w>score&&w>=3.1){score=w;best=i}}
 return best;
}
function aiTarget(s,a,rng=Math.random,skill=null){let p=odds(s,a),st=skill===null?s.stage:skill;const me=s.actor[a],r=s.actor[other(a)];if(p===1)return other(a);if(p===0)return a;if(me.hp<=1&&me.shield===0)return other(a);if(me.boost&&p>.38)return other(a);if(r.block)return other(a);let threshold=st<2?.37:st<4?.45:.49;if(me.shield)threshold+=.15;if(r.shield)threshold+=.07;if(r.hp===1)threshold-=.16;return rng()<.04&&st<2?(rng()<.5?a:other(a)):p<threshold?a:other(a)}

/* Original three-dimensional set and procedural props. No meshes from reference GLB are embedded. */
const $=id=>document.getElementById(id);
const T=THREE;
let renderer,scene,camera,room,opponent,headPivot,torso,leftArm,rightArm,weapon,weaponKind,monitorTexture,monitorCanvas,rootItems,targets,stage3d=-1;
let interact=[],itemModels=[],targetModels=[],effectGroup,sceneMode='idle',actorAnim=null,shotAnim=null,loadAnim=null,hoverObject=null,chosenObject=null,mouse=new T.Vector2(),raycaster=new T.Raycaster(),clock=new T.Clock(),pointer={x:0,y:0},visible=true,frameCount=0,animTime=0;
const ROOMDATA=[
 {accent:0xb9844d,wall:0x503a2c,light:0xffba78,sign:'БУФЕТ • 01',weapon:'shotgun',label:'ДРОБОВИК',sub:'Ночная смена',floor:0x403930},
 {accent:0xc87851,wall:0x432622,light:0xff8550,sign:'ГАЗЯВА • 02',weapon:'shotgun',label:'ДРОБОВИК',sub:'Дымовая комната',floor:0x35312d},
 {accent:0xd43a28,wall:0x482525,light:0xff684e,sign:'ПОСТ 139 • 03',weapon:'rifle',label:'КАЛАШ',sub:'Серверная',floor:0x373036},
 {accent:0x815bda,wall:0x332445,light:0x9861ff,sign:'АРЕНА • 04',weapon:'cannon',label:'ПУШКА',sub:'Королевский зал',floor:0x383044},
 {accent:0xce4b39,wall:0x3e2824,light:0xff7255,sign:'ОТДЕЛЕНИЕ 141 • 05',weapon:'shotgun',label:'ДРОБОВИК',sub:'Главный кабинет',floor:0x332a28}
];
const texCache={},matCache={},geocache={};
function srand(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function noiseTexture(kind,color){const key=kind+'-'+color;if(texCache[key])return texCache[key];let cn=document.createElement('canvas');cn.width=cn.height=256;let ctx=cn.getContext('2d'),r=srand(1738+color),c=new T.Color(color);const rgb=[c.r,c.g,c.b].map(x=>Math.max(0,Math.min(255,Math.round((x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055)*255))));ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.fillRect(0,0,256,256);
 let im=ctx.getImageData(0,0,256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){let i=(y*256+x)*4,v=(r()-.5)*35+Math.sin(y*.19)*3+Math.sin(x*.06+y*.07)*5;if(kind==='wood')v+=Math.sin(x*.22+Math.sin(y*.05)*1.5)*9+Math.sin(x*.065)*6;if(kind==='wall')v+=Math.sin(x*.016+y*.03)*5;for(let j=0;j<3;j++)im.data[i+j]=Math.max(0,Math.min(255,rgb[j]+v));}ctx.putImageData(im,0,0);
 for(let i=0;i<280;i++){let x=r()*256,y=r()*256;ctx.fillStyle=r()<.5?'rgba(0,0,0,.15)':'rgba(220,187,154,.09)';ctx.fillRect(x,y,kind==='wood'?1+r()*2:1+r()*8,kind==='wood'?5+r()*60:1+r()*4)}
 if(kind==='wall'){ctx.strokeStyle='rgba(0,0,0,.18)';for(let i=0;i<13;i++){let x=r()*256,y=r()*256;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=(r()-.5)*30;y+=r()*15;ctx.lineTo(x,y)}ctx.stroke()}}
 let tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;return texCache[key]=tx}
function mat(color,rough=.8,metal=.0,kind=''){let key=[color,rough,metal,kind].join('-');if(matCache[key])return matCache[key];return matCache[key]=new T.MeshStandardMaterial({color:kind?0xffffff:color,roughness:rough,metalness:metal,flatShading:true,map:kind?noiseTexture(kind,color):null})}
function glow(color,intensity=.9){return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.5})}
function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);if(p)p.add(g);return g}
function mesh(p,geometry,material,x=0,y=0,z=0,rx=0,ry=0,rz=0){let m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;if(p)p.add(m);return m}
function box(p,w,h,d,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){let k='b'+[w,h,d];return mesh(p,geocache[k]??=new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz)}
function cyl(p,r1,r2,h,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,n=12){let k='c'+[r1,r2,h,n];return mesh(p,geocache[k]??=new T.CylinderGeometry(r1,r2,h,n),m,x,y,z,rx,ry,rz)}
function ell(p,x,y,z,sx,sy,sz,m,seg=10,rings=7){let key='s'+seg+'-'+rings,o=mesh(p,geocache[key]??=new T.SphereGeometry(1,seg,rings),m,x,y,z);o.scale.set(sx,sy,sz);return o}
function ring(p,r,t,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,n=16){return mesh(p,new T.TorusGeometry(r,t,5,n),m,x,y,z,rx,ry,rz)}
function bevel(p,w,h,d,b,m,x=0,y=0,z=0){let shape=new T.Shape();shape.moveTo(-w/2+b,-h/2+b);shape.lineTo(w/2-b,-h/2+b);shape.lineTo(w/2-b,h/2-b);shape.lineTo(-w/2+b,h/2-b);shape.closePath();let geo=new T.ExtrudeGeometry(shape,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelSegments:1,steps:1,bevelThickness:b,bevelSize:b,curveSegments:2});geo.translate(0,0,-(d-2*b)/2);return mesh(p,geo,m,x,y,z)}
function link(p,a,b,r1,r2,m,n=10){let av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);let t=cyl(p,r1,r2,v.length(),m,...av.clone().add(bv).multiplyScalar(.5).toArray(),0,0,0,n);t.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return t}
function textTexture(txt,opts={}){let ca=document.createElement('canvas');ca.width=opts.w||512;ca.height=opts.h||128;let c=ca.getContext('2d');c.fillStyle=opts.bg||'#171313';c.fillRect(0,0,ca.width,ca.height);c.strokeStyle=opts.border||'#777266';c.lineWidth=4;c.strokeRect(4,4,ca.width-8,ca.height-8);c.fillStyle=opts.fg||'#b9aa89';c.textAlign='center';c.textBaseline='middle';c.font='bold '+(opts.size||38)+'px monospace';c.fillText(txt,ca.width/2,ca.height/2,ca.width-38);let t=new T.CanvasTexture(ca);t.colorSpace=T.SRGBColorSpace;return t}
function sign(p,text,w,h,x,y,z,opts={}){let m=new T.MeshStandardMaterial({map:textTexture(text,opts),roughness:.8,emissive:0xffffff,emissiveMap:textTexture(text,opts),emissiveIntensity:opts.emit||.07});return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)}
function mark(p,w,d,color,x,z,y=1.095){let o=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color,transparent:true,opacity:.35,depthWrite:false}),x,y,z,-Math.PI/2);o.castShadow=false;return o}
const METAL=()=>mat(0x302d2b,.58,.67,'metal'),RUST=()=>mat(0x554039,.83,.28,'metal'),BLACK=()=>mat(0x242126,.93,.05,'metal'),WOOD=()=>mat(0x705038,.79,.05,'wood'),BRASS=()=>mat(0x9d7642,.45,.6,'metal');
function screw(p,x,y,z,rot=0){cyl(p,.028,.028,.013,BRASS(),x,y,z,rot,0,0,6)}
function cable(p,points,color=0x26211f,r=.018){let curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));return mesh(p,new T.TubeGeometry(curve,24,r,5,false),mat(color,.86))}
// Merge opaque static geometry by material. Every moving joint and transparent surface stays separate.
function mergeGeometryUnder(root, deep=true){
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(),buckets=new Map();
 const collect=o=>{
  if(!o.isMesh||Array.isArray(o.material)||o.material.transparent||o.geometry.morphAttributes.position?.length||o.material.vertexColors)return;
  const key=o.material.uuid+':'+o.castShadow+':'+o.receiveShadow;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(o);
 };
 if(deep)root.traverse(collect);else root.children.forEach(collect);
 let removed=0;
 for(const arr of buckets.values()){
  if(arr.length<2)continue;
  const ps=[],ns=[],us=[],ix=[];let offset=0;
  for(const o of arr){
   const g=o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
   if(!g.attributes.normal)g.computeVertexNormals();
   const pos=g.attributes.position.array,nor=g.attributes.normal.array,uv=g.attributes.uv?.array;
   for(let i=0;i<pos.length;i++)ps.push(pos[i]);
   for(let i=0;i<nor.length;i++)ns.push(nor[i]);
   for(let i=0;i<pos.length/3*2;i++)us.push(uv?uv[i]:0);
   if(g.index){for(let i of g.index.array)ix.push(offset+i)}else{for(let i=0;i<pos.length/3;i++)ix.push(offset+i)}
   offset+=pos.length/3;g.dispose();
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3));geo.setAttribute('uv',new T.Float32BufferAttribute(us,2));geo.setIndex(ix);geo.computeBoundingSphere();geo.computeBoundingBox();
  let merged=new T.Mesh(geo,arr[0].material);merged.name='Batch';merged.castShadow=arr[0].castShadow;merged.receiveShadow=arr[0].receiveShadow;
  for(const o of arr)o.parent?.remove(o);
  root.add(merged);removed+=arr.length-1;
 }
 return removed;
}
function batchMovingGroups(root){for(const c of [...root.children])if(!c.isMesh)batchMovingGroups(c);return mergeGeometryUnder(root,false)}
const propTemplates={},weaponTemplates={};
function duplicateTemplate(template){let n=template.clone(true);n.traverse(o=>{if(o.isMesh)o.userData.sharedModel=true});return n}

function makeTable(p,accent){let g=group(p,0,0,0);let wood=mat(0x46352c,.92,.05,'wood'),trim=mat(0x573b2b,.8,.24,'metal');bevel(g,4.65,.18,3.46,.035,wood,0,.99,0);
 box(g,4.53,.045,3.34,mat(0x55453d,.93,0,'wood'),0,1.096,0);let frame=mat(0x252326,.65,.45,'metal');for(let x of [-2.32,2.32]){bevel(g,.105,.15,3.52,.02,trim,x,1.14,0);for(let z of [-1.62,-.65,.65,1.62])screw(g,x,1.23,z)}
 for(let z of [-1.73,1.73]){bevel(g,4.75,.15,.1,.02,trim,0,1.14,z);for(let x of [-2.15,-.7,.7,2.15])screw(g,x,1.23,z)}
 for(let x of [-2.05,2.05])for(let z of [-1.40,1.4]){box(g,.15,1,.15,frame,x,.5,z);box(g,.24,.055,.23,frame,x,.025,z)}
 // recessed inlays distinguish each player's strip
 for(let z of [-.97,.97]){mark(g,4.17,.012,0xbb8b69,0,z,1.123);mark(g,4.17,.013,0xbb8b69,0,z+(z>0?.51:-.51),1.123)}
 for(let x of [-1.95,-.85,.85,1.95]){mark(g,.012,1.1,0xa18b70,x,.99,1.123);mark(g,.012,1.1,0xa18b70,x,-.99,1.123)}
 let medallion=ring(g,.44,.009,mat(accent,.75,.3),0,1.124,0,-Math.PI/2);medallion.scale.set(1.25,1,1);return g}
function fixture(p,x,y,z,col){let g=group(p,x,y,z);box(g,.26,.45,.13,RUST());bevel(g,.20,.31,.16,.03,glow(col,1.5),0,0,.075);for(let q of [-1,1])box(g,.022,.38,.20,METAL(),q*.105,0,.08);for(let yy of [-.17,.17])box(g,.24,.03,.20,METAL(),0,yy,.08);let light=new T.PointLight(col,4,4.8,1.8);light.position.set(0,0,.22);g.add(light)}
function shelf(p,x,z,side=false){let g=group(p,x,0,z);if(side)g.rotation.y=Math.PI/2;let steel=mat(0x3d3836,.8,.45,'metal');for(let x of [-.77,.77])for(let z of [-.27,.27])box(g,.055,2.8,.055,steel,x,1.4,z);for(let y of [.15,.89,1.68,2.43])box(g,1.64,.072,.63,WOOD(),0,y,0);return g}
function crate(p,x,y,z,w=.43,h=.33,d=.45){let g=group(p,x,y,z);box(g,w,h,d,WOOD(),0,h/2,0);for(let a of [-1,1]){box(g,.045,h+.01,d+.01,RUST(),a*(w/2-.06),h/2,0);box(g,w+.01,.045,d+.01,RUST(),0,h*.5+a*(h/2-.035),0)}return g}
function cabinet(p,x,z,w=2.25){let g=group(p,x,0,z);bevel(g,w,.92,.65,.03,mat(0x4c4845,.75,.2,'metal'),0,.50,0);box(g,w+.08,.075,.7,WOOD(),0,1.0,0);for(let a of [-1,1])for(let j=0;j<2;j++){let xx=a*w*.245,yy=.29+j*.43;bevel(g,w*.47,.38,.04,.018,METAL(),xx,yy,.348);box(g,.24,.035,.06,BRASS(),xx,yy+.08,.385)}return g}
function pc(p,x,y,z){let g=group(p,x,y,z);bevel(g,.34,.64,.59,.025,BLACK(),0,.32,0);for(let yy of [.17,.46]){ring(g,.112,.018,glow(0xb72d1b,1.15),0,yy,.307);cyl(g,.09,.09,.015,BLACK(),0,yy,.31,Math.PI/2);for(let j=0;j<5;j++){let a=j*6.283/5;box(g,.075,.022,.017,METAL(),Math.cos(a)*.045,yy+Math.sin(a)*.045,.326,0,0,a)}}return g}
function screenProp(p,x,y,z,w=.8,h=.58,txt='SYS 141'){let g=group(p,x,y,z);bevel(g,w,h,.18,.035,BLACK());box(g,w*.84,h*.80,.022,glow(0x182b48,.35),0,0,.103);sign(g,txt,w*.78,h*.67,0,0,.119,{bg:'#101d24',fg:'#7aacae',border:'#132731',size:48,emit:.5});box(g,.12,.17,.1,METAL(),0,-h/2-.085,0);box(g,w*.6,.035,.28,BLACK(),0,-h/2-.17,0);return g}
function roomLights(d){let ambient=new T.HemisphereLight(0xa6a0ad,0x211010,.47);room.add(ambient);let key=new T.SpotLight(0xffcdac,24,12,Math.PI/5,.70,1.7);key.position.set(-1.0,3.9,1.85);key.target.position.set(0,1.35,-1);room.add(key,key.target);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0003;key.shadow.normalBias=.023;let rim=new T.PointLight(d.light,16,7,1.7);rim.position.set(1.85,2.7,-2.8);room.add(rim);let fill=new T.PointLight(0x9ca5c5,2.1,7,1.7);fill.position.set(-2.2,2.0,2.0);room.add(fill);let ceiling=group(room,0,3.62,-.6);cyl(ceiling,.27,.39,.2,METAL(),0,0,0,0,0,0,18);cyl(ceiling,.25,.25,.027,glow(0xffd0a6,1),0,-.116,0);cable(room,[[0,3.74,-.6],[0,4.25,-.6]],0x262523,.028)}
function buildRoom(i){clearBossReaction();for(let g of Object.values(equipped))g.parent?.remove(g);equipped={};if(room){scene.remove(room);room.traverse(o=>{if(o.isMesh&&!o.userData.sharedModel){if(!Object.values(geocache).includes(o.geometry))o.geometry.dispose();let arr=Array.isArray(o.material)?o.material:[o.material];for(let m of arr){if(!Object.values(matCache).includes(m))m.dispose()}}});}room=group(scene);let d=ROOMDATA[i];scene.background=new T.Color(0x0b0809);scene.fog=new T.FogExp2(new T.Color(0x0b0809),.041);
 let wall=mat(d.wall,.96,.03,'wall'),floor=mat(d.floor,.95,.07,'metal'),beam=mat(0x2a292b,.9,.22,'metal');
 box(room,9,.12,11,floor,0,-.07,-.2);box(room,9,4.2,.18,wall,0,2.05,-4.75);for(let x of [-4.47,4.47])box(room,.18,4.2,9.3,wall,x,2.05,-.2);box(room,9,.15,9.3,beam,0,4.2,-.2);
 for(let x of [-4.25,-2.4,2.4,4.25]){box(room,.17,4.1,.18,beam,x,2,-4.52);box(room,.20,.18,8.7,beam,x,3.99,-.1)}
 for(let z of [-4,-2,0,2])box(room,8.9,.13,.14,beam,0,4.03,z);
 for(let x of [-4.3,4.3]){box(room,.10,.18,9.1,RUST(),x,.22,-.1)}
 let door=group(room,3.07,0,-4.6);bevel(door,1.3,2.66,.14,.035,METAL(),0,1.33,0);bevel(door,1.13,2.49,.08,.02,mat(0x332e2a,.9,.4,'metal'),0,1.3,.09);box(door,.4,.34,.06,BLACK(),0,1.89,.145);box(door,.18,.047,.09,BRASS(),-.42,1.2,.18);box(door,.045,.04,.027,glow(i===4?0xcb3329:0x8e4828,1),-.48,1.55,.18);
 sign(room,d.sign,2.36,.40,0,3.04,-4.61,{bg:'#231d1c',fg:'#c0a08a',size:42,emit:.16});
 fixture(room,-3.3,2.65,-4.53,d.light);fixture(room,3.96,2.65,-4.53,d.light);
 cable(room,[[-4.3,3.55,-4.45],[-2.8,3.25,-4.4],[-1.3,3.72,-4.43],[.8,3.45,-4.45],[3.1,3.77,-4.42]],0x231e1f,.03);
 if(i===2){let cab=cabinet(room,0,-4.1,3.3);screenProp(room,-.6,1.48,-4.12,.98,.67,'ПОСТ 139');pc(room,.78,1.04,-4.08);let s=shelf(room,-3.08,-4.15);for(let a=0;a<3;a++)crate(s,-.5+a*.48,.94,0,.36,.28,.39);for(let xx of [-1.46,1.5]){box(room,.18,.35,.17,glow(0xff7037,1.2),xx,1.32,-3.92);let l=new T.PointLight(0xff6a33,2.6,3);l.position.set(xx,1.48,-3.8);room.add(l)}}
 else if(i===3){cabinet(room,0,-4.1,3.0);for(let a=0;a<6;a++){let x=-3.9+(a%2)*.47,y=1.72+Math.floor(a/2)*.49;let panel=cyl(room,.28,.28,.055,glow(0x8959e9,1.7),x,y,-4.5,Math.PI/2,0,Math.PI/6,6);panel.rotation.z=Math.PI/6;}screenProp(room,.52,1.46,-4.13,.77,.53,'АРЕНА');let trophy=makeProp('king');trophy.scale.setScalar(1.4);trophy.position.set(-1.05,1.06,-4.0);room.add(trophy)}
 else if(i===1){let s=shelf(room,-2.95,-4.17);for(let j=0;j<3;j++){let prop=makeProp('hookah');prop.scale.setScalar(.85);prop.position.set(-.45+j*.45,.93+j*.04,0);s.add(prop)}cabinet(room,.15,-4.1,2.5);screenProp(room,.64,1.36,-4.05,.63,.45,'NO SIGNAL');let doll=makeProp('doll');doll.position.set(-.4,1.07,-4.0);room.add(doll)}
 else if(i===0){let s=shelf(room,-2.65,-4.18);for(let j=0;j<3;j++)for(let k=0;k<2;k++)crate(s,-.43+k*.83,.2+j*.76,0,.56,.27,.43);cabinet(room,.35,-4.11,2.4);screenProp(room,.54,1.40,-4.08,.7,.5,'БУФЕТ');let burger=makeProp('burger');burger.position.set(-.55,1.05,-3.98);room.add(burger)}
 else{let s=shelf(room,-2.9,-4.18);for(let j=0;j<3;j++)crate(s,-.35+j*.38,1.72,0,.32,.29,.43);cabinet(room,0,-4.1,2.6);screenProp(room,.1,1.46,-4.1,.92,.65,'141');let bag=makeProp('bag');bag.position.set(-.8,1.08,-3.95);room.add(bag);sign(room,'ВЫХОД ЗАПЕРТ',1.25,.25,3.03,2.89,-4.48,{fg:'#f35e45',emit:.65,size:40})}
 // rails, vent and floor grime
 box(room,.94,.46,.075,BLACK(),-2.8,.46,-4.52);for(let j=0;j<7;j++)box(room,.83,.023,.04,RUST(),-2.8,.28+j*.06,-4.46);
 // The side walls are complete scenery, visible when the player turns their head.
 let sideSteel=mat(0x2d2726,.8,.42,'metal');
 for(let sx of [-1,1]){
  let x=sx*4.32;for(let y of [.48,2.89])link(room,[x,y,-3.9],[x,y,3.72],.055,.055,sideSteel,14);
  for(let z of [-3.6,-1.7,.3,2.6]){let pipe=ring(room,.067,.017,RUST(),x,2.89,z,0,0,0,12);box(room,.12,.17,.13,sideSteel,x,2.82,z)}
  let cab=group(room,sx*4.17,0,.8);cab.rotation.y=-sx*Math.PI/2;bevel(cab,.8,1.28,.25,.035,sideSteel,0,1.14,0);bevel(cab,.64,.48,.035,.02,BLACK(),0,1.39,.14);for(let n=0;n<5;n++)box(cab,.55,.033,.035,RUST(),0,1.20+n*.083,.167);for(let n=0;n<3;n++)cyl(cab,.035,.035,.03,glow(n===1?d.accent:0x49332b,n===1?.7:.15),-.18+n*.18,.88,.18,Math.PI/2);sign(cab,sx===1?'СЕКТОР 0'+(i+1):'НЕ ВХОДИТЬ',.59,.18,0,.66,.16,{size:35});
  let lamp=group(room,sx*4.22,2.2,-.55);lamp.rotation.y=-sx*Math.PI/2;fixture(lamp,0,0,0,d.light);
  for(let n=0;n<3;n++)crate(room,sx*3.84,.01,-1.2+n*.53,.52,.36,.48);
 }
 makeTable(room,d.accent);roomLights(d);mergeGeometryUnder(room,true);rootItems=group(room);effectGroup=group(room);targets=group(room);
 monitor(room,d.accent);opponent=makeOpponent(i);room.add(opponent);weaponKind=d.weapon;weapon=makeWeapon(weaponKind);weapon.position.set(0,1.16,.0);weapon.rotation.y=-.12;room.add(weapon);register(weapon,{type:'weapon'});
 targetModels=[];for(let j=0;j<2;j++){let obj=makeTarget(j===0?0xc38b58:d.accent);obj.position.set(j===0?-1.77:1.77,1.126,-.08);targets.add(obj);let plate=sign(obj,j===0?'ВЫ':'ОНИ',.30,.12,0,.088,.0,{bg:'#1e1815',fg:'#cbb498',border:'#6d6055',size:57,emit:.3});plate.rotation.x=-Math.PI/2;targetModels.push(obj);register(obj,{type:'target',target:j===0?'p':'e'})}
 stage3d=i;applyGraphics();
}
function monitor(p,accent){let g=group(p,2.32,1.58,-1.89);g.rotation.y=-.23;let m=mat(0x40322d,.77,.48,'metal');bevel(g,.99,.71,.30,.045,m);bevel(g,.88,.57,.035,.022,BLACK(),0,.01,.163);monitorCanvas=document.createElement('canvas');monitorCanvas.width=768;monitorCanvas.height=470;monitorTexture=new T.CanvasTexture(monitorCanvas);monitorTexture.colorSpace=T.SRGBColorSpace;let screen=new T.MeshBasicMaterial({map:monitorTexture});mesh(g,new T.PlaneGeometry(.81,.51),screen,0,.01,.185);for(let xx of [-.44,.44])for(let yy of [-.29,.29])screw(g,xx,yy,.177,Math.PI/2);ring(g,.028,.009,glow(accent,.9),.36,-.275,.18);box(g,.16,.48,.15,METAL(),0,-.59,0);box(g,.62,.06,.47,RUST(),0,-.82,0);cable(p,[[2.32,.81,-1.9],[2.5,.2,-1.9],[2.7,.08,-2.6],[3.2,.08,-4.4]],0x191718,.025)}
function updateMonitor(state){if(!monitorTexture||!state)return;let c=monitorCanvas.getContext('2d');c.fillStyle='#100808';c.fillRect(0,0,768,470);c.fillStyle='#4b1617';c.fillRect(18,19,732,2);c.fillRect(18,233,732,2);c.font='bold 34px monospace';c.textAlign='left';c.fillStyle='#f46b55';c.shadowColor='#db3c2b';c.shadowBlur=10;c.fillText('ИГРОК',36,70);c.fillText(CHAR[state.stage].name,36,284);
 for(let [k,y] of [['p',123],['e',337]]){let a=state.actor[k];c.fillStyle='#dca38e';c.font='bold 22px monospace';c.textAlign='right';c.fillText(a.hp+'/'+a.max,728,y-56);c.textAlign='left';for(let j=0;j<a.max;j++){let x=40+j*91;c.fillStyle=j<a.hp?'#fa5b47':'#502020';c.shadowBlur=j<a.hp?13:0;c.beginPath();c.moveTo(x+36,y+55);c.lineTo(x+2,y+22);c.lineTo(x+2,y+5);c.lineTo(x+19,y-5);c.lineTo(x+36,y+6);c.lineTo(x+53,y-5);c.lineTo(x+70,y+5);c.lineTo(x+70,y+22);c.closePath();c.fill()}c.font='22px monospace';c.fillStyle='#ce9370';c.shadowBlur=0;c.fillText([a.shield?'ЩИТ '+a.shield:'',a.boost?'×2':'',a.block?'БЛОК':''].filter(Boolean).join(' • '),36,y+89)}
 c.shadowBlur=0;c.fillStyle='#0005';for(let y=0;y<470;y+=5)c.fillRect(0,y,768,2);monitorTexture.needsUpdate=true}
function makePropBase(id){let g=group(null),metal=METAL(),black=BLACK(),brass=BRASS(),leather=mat(0x5d4334,.92,0,'wood'),red=mat(0xa23d32,.72,.24,'metal'),gold=mat(0xc69b53,.74,.15),tan=mat(0xb68b60,.86,0),blue=mat(0x39517c,.8,.2,'metal'),green=mat(0x55713c,.81),cream=mat(0xe4c49b,.8);
 switch(id){
 case 'lens':{ring(g,.142,.028,brass,0,.065,0,Math.PI/2);cyl(g,.128,.128,.021,new T.MeshStandardMaterial({color:0x9bc4bd,transparent:true,opacity:.37,roughness:.08,metalness:.1}),0,.066,0);link(g,[0,.06,.14],[.10,.06,.32],.034,.039,leather);break}
 case 'power':{bevel(g,.25,.13,.31,.025,red,0,.075,0);for(let x of [-.066,.066]){cyl(g,.052,.059,.13,metal,x,.19,0);for(let y of [.15,.21,.27])ring(g,.054,.013,brass,x,y,0,Math.PI/2,0,0,10)}cyl(g,.026,.026,.045,glow(0xf79c41,.8),0,.155,.105);break}
 case 'cuffs':{for(let x of [-.125,.125]){ring(g,.104,.021,metal,x,.049,0,Math.PI/2);bevel(g,.067,.053,.085,.013,metal,x,.051,.092)}for(let j of [-1,0,1])ring(g,.034,.009,brass,j*.057,.052,.0,Math.PI/2,0,0,8);break}
 case 'med':{bevel(g,.31,.13,.23,.022,red,0,.075,0);box(g,.036,.006,.116,cream,0,.145,0);box(g,.116,.006,.036,cream,0,.148,0);box(g,.085,.042,.026,black,0,.15,-.119);for(let x of [-.101,.101])box(g,.03,.046,.026,brass,x,.081,.121);break}
 case 'eject':{bevel(g,.26,.12,.33,.022,metal,0,.072,0);bevel(g,.16,.09,.19,.014,red,0,.16,.015);cyl(g,.055,.055,.026,brass,0,.215,.015);box(g,.15,.035,.035,black,0,.08,.17);break}
 case 'burger':{cyl(g,.168,.146,.066,tan,0,.036,0,0,0,0,14);cyl(g,.175,.174,.034,mat(0x553229,.8,0),0,.084,0,0,0,0,14);cyl(g,.178,.174,.023,green,0,.109,0,0,0,0,13);box(g,.22,.015,.22,gold,0,.128,0,0,.35,0);cyl(g,.168,.178,.046,red,0,.146,0);ell(g,0,.176,0,.177,.095,.173,tan,14,7);for(let j=0;j<10;j++){let a=j*2.39,r=.104*Math.sqrt((j+1)/10);let o=ell(g,Math.cos(a)*r,.251-.024*(r/.12),Math.sin(a)*r,.012,.004,.006,cream,5,4);o.rotation.y=a}break}
 case 'hookah':{cyl(g,.082,.125,.11,mat(0x64666a,.52,.33),0,.058,0,0,0,0,9);cyl(g,.032,.064,.125,brass,0,.165,0);cyl(g,.025,.025,.21,brass,0,.32,0);cyl(g,.11,.08,.027,brass,0,.43,0);cyl(g,.05,.034,.05,red,0,.468,0);cable(g,[[.045,.18,0],[.20,.12,.05],[.21,.04,.16],[.09,.025,.23],[-.07,.03,.18]],0x262225,.017);link(g,[-.07,.03,.18],[-.17,.03,.14],.016,.018,brass,7);break}
 case 'cookie':{cyl(g,.162,.151,.047,mat(0xb98144,.95,0),0,.028,0,0,0,0,12);for(let j=0;j<12;j++){let a=j*2.4,r=.12*Math.sqrt(j/12);ell(g,Math.cos(a)*r,.053,Math.sin(a)*r,.018,.008,.016,mat(0x61382b),6,4)}break}
 case 'doll':{ell(g,0,.17,0,.095,.109,.066,blue);ell(g,0,.31,0,.087,.089,.073,tan);ell(g,0,.355,-.013,.09,.068,.078,black);for(let x of [-1,1]){link(g,[x*.075,.21,0],[x*.125,.10,.018],.028,.035,blue);ell(g,x*.126,.095,.018,.027,.035,.025,tan);link(g,[x*.046,.12,0],[x*.075,.05,.07],.033,.036,blue);ell(g,x*.08,.039,.096,.043,.039,.062,tan);ell(g,x*.028,.32,.067,.012,.016,.009,blue)}for(let j=0;j<5;j++)box(g,.022,.021,.005,red,Math.sin(j*3)*.06,.12+j*.027,.06,0,0,j*.9);break}
 case 'gpu':{bevel(g,.39,.17,.052,.012,black,0,.095,0);box(g,.35,.025,.035,metal,0,.181,0);box(g,.35,.014,.035,brass,0,.016,0);for(let x of [-.125,0,.125]){ring(g,.057,.009,metal,x,.096,.034);cyl(g,.016,.016,.014,metal,x,.096,.045,Math.PI/2);for(let j=0;j<6;j++){let a=j*Math.PI/3;box(g,.042,.012,.009,metal,x+Math.cos(a)*.026,.096+Math.sin(a)*.026,.041,0,0,a)}}box(g,.018,.19,.087,metal,-.21,.1,0);break}
 case 'slots':{bevel(g,.25,.33,.21,.035,gold,0,.174,0);box(g,.198,.114,.022,black,0,.15,.116);for(let x of [-.061,0,.061]){box(g,.051,.091,.022,cream,x,.153,.134);sign(g,x<0?'1':x===0?'3':'9',.045,.076,x,.154,.15,{bg:'#cda986',fg:'#a92d22',size:57,border:'#ac7955'})}for(let x of [-.057,.057]){ring(g,.052,.018,metal,x,.302,.117);ell(g,x,.302,.135,.041,.042,.024,cream);ell(g,x,.302,.156,.016,.02,.009,black)}link(g,[.146,.10,.017],[.18,.27,.03],.014,.016,metal);ell(g,.18,.28,.03,.029,.03,.029,black);break}
 case 'leyla':{ell(g,0,.16,-.02,.083,.086,.16,tan,8,6);ell(g,0,.247,.11,.083,.089,.076,tan,9,6);ell(g,0,.217,.168,.056,.042,.045,cream);ell(g,0,.236,.195,.026,.018,.017,black);for(let x of [-1,1]){let ear=mesh(g,new T.ConeGeometry(.053,.133,5),tan,x*.056,.337,.099,0,0,x*-.27);ell(g,x*.042,.261,.169,.018,.02,.012,black);for(let z of [-.116,.069])link(g,[x*.054,.14,z],[x*.055,.034,z+.01],.026,.024,tan,7)}cable(g,[[0,.20,-.17],[0,.27,-.23],[.016,.32,-.22]],0xb38b62,.026);break}
 case 'uga':{ell(g,0,.13,0,.066,.088,.055,green);ell(g,0,.275,0,.077,.099,.063,green);bevel(g,.17,.20,.037,.018,leather,0,.275,.065);for(let x of [-.042,.042]){ring(g,.026,.007,metal,x,.303,.091);cyl(g,.018,.018,.013,glow(0xeb392b,1),x,.303,.099,Math.PI/2)}for(let x of [-1,1]){let a=mesh(g,new T.ConeGeometry(.056,.16,4),green,x*.04,.407,-.025,0,0,x*-.45);link(g,[x*.06,.17,0],[x*.095,.10,.03],.022,.025,green);ell(g,x*.04,.033,.02,.042,.036,.063,leather)}break}
 case 'king':{ell(g,0,.14,0,.104,.126,.075,blue);ell(g,0,.29,.01,.075,.082,.061,tan);ell(g,0,.25,.036,.068,.055,.052,black);cyl(g,.081,.074,.046,gold,0,.365,0,0,0,0,8);for(let j=0;j<6;j++){let a=j*6.283/6;box(g,.035,.05,.034,gold,Math.cos(a)*.069,.408,Math.sin(a)*.069,0,a,0)}box(g,.14,.026,.077,gold,0,.115,.049);for(let x of [-1,1]){link(g,[x*.09,.2,0],[x*.13,.09,.016],.033,.028,blue);ell(g,x*.13,.08,.023,.027,.032,.028,tan);ell(g,x*.049,.035,.02,.043,.034,.052,black)}break}
 case 'helmet':{let top=mesh(g,new T.SphereGeometry(.15,12,8,0,Math.PI*2,0,Math.PI*.56),mat(0x52473d,.7,.42,'metal'),0,.09,0);top.scale.set(1,.94,1.05);ring(g,.143,.019,metal,0,.073,0,Math.PI/2);bevel(g,.235,.093,.037,.015,metal,0,.065,.12);box(g,.163,.025,.018,black,0,.077,.148);break}
 case 'candy':{cyl(g,.145,.143,.062,red,0,.033,0,0,0,0,16);cyl(g,.13,.13,.009,cream,0,.069,0);let t=sign(g,'КОНФ.',.21,.12,0,.075,0,{bg:'#b99a7c',fg:'#72302c',size:45,border:'#923f34'});t.rotation.x=-Math.PI/2;break}
 case 'bag':{bevel(g,.27,.32,.20,.037,mat(0x766347,.92,0,'wood'),0,.169,0);bevel(g,.247,.119,.052,.024,leather,0,.269,.111);for(let x of [-.076,.076]){box(g,.041,.29,.026,leather,x,.16,.125);box(g,.051,.038,.028,metal,x,.17,.145)}ring(g,.052,.014,leather,0,.35,-.02);break}
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g
}
function makeWeaponBase(kind){let g=group(null),dark=METAL(),wood=WOOD(),iron=mat(0x42464a,.55,.72,'metal'),brass=BRASS();
 if(kind==='cannon'){let cradle=group(g);for(let x of [-.30,.30]){bevel(cradle,.13,.16,.64,.025,wood,x,.06,0);cyl(cradle,.158,.158,.071,iron,x,.15,-.19,0,0,Math.PI/2,14)}let barrel=group(g,0,.29,0);barrel.rotation.x=Math.PI/2;let b=mat(0x34446f,.64,.5,'metal');cyl(barrel,.19,.14,.78,b,0,0,0,0,0,0,12);for(let yy of [-.32,-.03,.31])cyl(barrel,yy===-.32?.202:.185,yy===-.32?.201:.184,.055,brass,0,yy,0,0,0,0,14);cyl(barrel,.144,.144,.006,BLACK(),0,-.394,0);ring(barrel,.166,.027,brass,0,-.406,0,Math.PI/2,0,0,14);box(barrel,.075,.065,.018,brass,0,.04,.183);for(let j of [-1,0,1])box(barrel,.053,.083,.017,brass,j*.057,.085,.182);g.scale.setScalar(1.13)}
 else if(kind==='rifle'){bevel(g,.14,.14,.60,.02,wood,0,.12,.60);bevel(g,.21,.18,.54,.025,iron,0,.15,.12);bevel(g,.18,.14,.46,.02,wood,0,.16,-.34);cyl(g,.043,.043,.55,iron,0,.17,-.76,Math.PI/2,0,0,10);cyl(g,.065,.065,.12,iron,0,.17,-1.03,Math.PI/2,0,0,10);let mag=group(g,.065,.15,.02);mag.rotation.z=-Math.PI/2;bevel(mag,.13,.26,.22,.02,dark,0,.12,0);bevel(mag,.13,.16,.21,.02,dark,0,.29,-.042).rotation.x=.20;box(g,.07,.07,.15,BLACK(),.09,.075,.33);for(let j=0;j<5;j++)box(g,.025,.026,.046,iron,.103,.16,-.44+j*.082);g.scale.setScalar(.85)}
 else{bevel(g,.19,.15,.55,.027,wood,0,.095,.58);bevel(g,.18,.15,.44,.021,iron,0,.116,.13);bevel(g,.22,.13,.43,.018,wood,0,.09,-.37);cyl(g,.055,.055,.85,iron,0,.14,-.59,Math.PI/2,0,0,12);cyl(g,.037,.039,.41,iron,0,.085,-.42,Math.PI/2,0,0,10);cyl(g,.064,.064,.045,BLACK(),0,.14,-1.028,Math.PI/2,0,0,12);for(let j=0;j<5;j++)box(g,.205,.013,.024,leatherMat(),0,.163,-.51+j*.066)}
 return g;
}
function leatherMat(){return mat(0x4c352a,.92,0,'wood')}
function makeTarget(col){let g=group(null);cyl(g,.228,.247,.065,METAL(),0,.032,0,0,0,0,20);ring(g,.182,.014,mat(col,.54,.45),0,.074,0,Math.PI/2);ring(g,.088,.012,mat(col,.55,.28),0,.074,0,Math.PI/2);cyl(g,.036,.036,.017,mat(col,.4,.4),0,.073,0);return g}
// Five individual character sculpts, front-projected from the user-approved artworks.
// Each contour row records source image height, two silhouette edges and the front depth.
// No cross-character texture or shape aliases are used.
const portraitTextures={};
const figWidth=1.18,figHeight=1.43,figBase=.945;
const actorLook=[
 {id:'vitya',hair:0x30231e,skin:0x9b6b56,cloth:0x342c28,hood:true,neck:.521,hairEnd:.25,eye:.254,nose:.305,mouth:.378,head:[
 [.012,.44,.55,.018],[.036,.376,.639,.105],[.066,.342,.690,.157],[.096,.295,.727,.188],[.13,.270,.759,.204],[.17,.239,.785,.209],[.210,.218,.801,.206],[.25,.236,.782,.210],[.285,.294,.730,.220],[.32,.314,.704,.232],[.355,.359,.658,.218],[.39,.369,.646,.206],[.428,.39,.627,.182],[.459,.407,.592,.142],[.481,.400,.602,.107],[.521,.45,.551,.078]],
 body:[[.327,.267,.737,.09],[.374,.199,.805,.17],[.44,.152,.850,.20],[.50,.14,.86,.216],[.57,.19,.81,.235],[.65,.23,.77,.24],[.77,.27,.73,.226],[.93,.31,.69,.205]]},
 {id:'rostik',hair:0x201c1a,skin:0x965c48,cloth:0x292527,hood:false,neck:.485,hairEnd:.325,eye:.283,nose:.322,mouth:.394,head:[
 [.009,.44,.56,.035],[.034,.353,.676,.121],[.065,.257,.761,.184],[.100,.22,.79,.209],[.14,.186,.781,.23],[.18,.175,.776,.239],[.211,.159,.787,.237],[.250,.194,.77,.218],[.293,.219,.719,.202],[.33,.293,.674,.207],[.356,.349,.643,.23],[.385,.360,.649,.23],[.414,.387,.644,.207],[.445,.410,.614,.161],[.47,.422,.598,.102],[.485,.43,.587,.081]],
 body:[[.356,.27,.743,.09],[.396,.178,.82,.16],[.451,.14,.86,.208],[.515,.16,.84,.231],[.60,.198,.80,.24],[.70,.226,.774,.25],[.82,.278,.722,.23],[.94,.317,.683,.20]]},
 {id:'helin',hair:0x75351c,skin:0xa1644b,cloth:0x3c2c26,hood:true,neck:.555,hairEnd:.25,eye:.274,nose:.331,mouth:.395,head:[
 [.010,.495,.565,.025],[.043,.415,.600,.092],[.072,.343,.605,.155],[.105,.320,.66,.179],[.14,.288,.719,.214],[.171,.235,.745,.228],[.21,.223,.759,.234],[.244,.215,.754,.218],[.27,.232,.724,.218],[.301,.283,.705,.228],[.336,.296,.708,.239],[.372,.294,.721,.242],[.413,.295,.713,.226],[.46,.31,.696,.20],[.505,.345,.651,.175],[.536,.392,.611,.123],[.555,.444,.574,.082]],
 body:[[.376,.24,.763,.10],[.425,.197,.784,.168],[.483,.136,.864,.20],[.54,.135,.865,.235],[.61,.17,.83,.249],[.70,.216,.784,.248],[.82,.257,.743,.235],[.94,.3,.70,.216]]},
 {id:'narek',hair:0x221b19,skin:0x985e49,cloth:0x302a29,hood:false,neck:.473,hairEnd:.15,eye:.231,nose:.295,mouth:.345,head:[
 [.007,.46,.54,.028],[.027,.399,.596,.106],[.056,.350,.652,.156],[.09,.322,.671,.180],[.125,.317,.683,.189],[.165,.306,.690,.200],[.20,.300,.698,.215],[.233,.312,.687,.217],[.269,.334,.671,.228],[.302,.351,.661,.22],[.335,.353,.647,.195],[.363,.373,.623,.169],[.399,.395,.607,.123],[.438,.402,.600,.092],[.473,.427,.574,.076]],
 body:[[.317,.33,.69,.08],[.36,.223,.76,.14],[.42,.133,.864,.203],[.48,.142,.858,.224],[.55,.19,.81,.237],[.66,.225,.775,.245],[.80,.28,.72,.23],[.94,.313,.687,.207]]},
 {id:'gleb',hair:0x30231f,skin:0x9a6756,cloth:0x30292a,hood:false,neck:.493,hairEnd:.12,eye:.235,nose:.294,mouth:.357,head:[
 [.024,.477,.548,.025],[.042,.415,.59,.109],[.07,.369,.64,.164],[.105,.34,.666,.186],[.14,.323,.673,.198],[.180,.334,.674,.204],[.22,.336,.682,.211],[.25,.341,.681,.220],[.29,.349,.672,.227],[.327,.374,.655,.213],[.363,.390,.644,.183],[.40,.405,.617,.144],[.441,.400,.606,.112],[.472,.408,.587,.095],[.493,.442,.565,.073]],
 body:[[.369,.318,.683,.076],[.41,.178,.814,.152],[.46,.135,.865,.204],[.51,.145,.855,.222],[.59,.195,.805,.244],[.69,.234,.766,.244],[.82,.280,.720,.228],[.94,.323,.677,.202]]}
];
function sampleContour(rows,v){if(v<=rows[0][0])return rows[0];if(v>=rows.at(-1)[0])return rows.at(-1);for(let i=0;i<rows.length-1;i++){let a=rows[i],b=rows[i+1];if(v>=a[0]&&v<=b[0]){let t=(v-a[0])/(b[0]-a[0]);return a.map((x,j)=>T.MathUtils.lerp(x,b[j],t))}}return rows.at(-1)}
const normalBell=(x,s)=>Math.exp(-((x/s)**2));
function faceRelief(d,u,v){
 let q=u-.5,abs=Math.abs(q);
 // Gentle facial relief under the exact painted eyebrows, eyes, cheeks, mouth and beard.
 let nose=d.id==='rostik'?.026:.067;
 return nose*normalBell(q,.055)*normalBell(v-d.nose,.052)
 +.022*normalBell(abs-.126,.050)*normalBell(v-d.nose+.009,.05)
 -.032*normalBell(abs-.081,.052)*normalBell(v-d.eye,.022)
 +.025*normalBell(abs-.082,.056)*normalBell(v-d.eye+.033,.026)
 -.022*normalBell(q,.13)*normalBell(v-d.mouth,.026)
 +.018*normalBell(q,.11)*normalBell(v-d.mouth-.048,.033)
 +(d.id==='helin'?.022*normalBell(q,.16)*normalBell(v-.46,.08):0);
}
function facePoint(d,u,v,offset=0){
 let r=sampleContour(d.head,v),a=(u-(r[1]+r[2])*.5)/Math.max(.001,(r[2]-r[1])*.5),cz=Math.sqrt(Math.max(0,1-a*a));
 return [(u-.5)*figWidth,(d.neck-v)*figHeight,.033+cz*r[3]+faceRelief(d,u,v)*cz+offset];
}
function coatPoint(d,u,v,offset=0){
 let r=sampleContour(d.body,v),a=(u-(r[1]+r[2])*.5)/Math.max(.001,(r[2]-r[1])*.5),cz=Math.sqrt(Math.max(0,1-a*a));
 return [(u-.5)*figWidth,(figBase-v)*figHeight,-.082+cz*r[3]+offset];
}
function sculptSection(d,texture,isHead,cloth,skin,hair){
 const rows=isHead?d.head:d.body,n=isHead?48:32,base=isHead?d.neck:figBase,frontZ=isHead?.033:-.082;
 let dense=[];
 for(let i=0;i<rows.length-1;i++){let a=rows[i],b=rows[i+1],steps=isHead?3:2;for(let j=0;j<steps;j++){let t=j/steps;dense.push(a.map((x,k)=>T.MathUtils.lerp(x,b[k],t)))}}dense.push(rows.at(-1));
 let pos=[],uv=[],color=[],frontIndices=[],hairIndices=[],skinIndices=[],clothIndices=[];
 for(let r of dense){let [v,l,rr,depth]=r,center=(l+rr)/2,half=(rr-l)/2;for(let j=0;j<=n;j++){
   let ang=-Math.PI/2+j*2*Math.PI/n,sx=Math.sin(ang),cz=Math.cos(ang),u=center+sx*half,x=(u-.5)*figWidth,y=(base-v)*figHeight;
   let z=frontZ+cz*(cz>=0?depth:(isHead?depth*.83:depth*.86));
   if(isHead&&cz>0)z+=faceRelief(d,u,v)*Math.pow(cz,.85);
   // A narrow neck, full skull and full back remain three-dimensional.
   pos.push(x,y,z);uv.push(u,1-v);
   // Vitya is brown-haired, not ginger; keep the original red rim light subtle.
   let brown=isHead&&d.id==='vitya'&&v<.278&&(v<.16||Math.abs(u-.5)>.14);
   color.push(brown?.72:1,brown?.85:1,brown?.91:1);
 }}
 for(let i=0;i<dense.length-1;i++)for(let j=0;j<n;j++){
   let a=i*(n+1)+j,b=a+n+1,tri=[a,b,a+1,b,b+1,a+1];
   if(j<n/2)frontIndices.push(...tri);
   else if(!isHead)clothIndices.push(...tri);
   else if(dense[i][0]<(d.id==='vitya'?.30:d.id==='rostik'?.335:d.id==='helin'?.30:d.hairEnd+.045))hairIndices.push(...tri);
   else skinIndices.push(...tri);
 }
 // Close the upper and lower boundaries with the corresponding back or cloth surface.
 for(let j=1;j<n-1;j++){
  const last=(dense.length-1)*(n+1);
  (isHead?hairIndices:clothIndices).push(0,j,j+1);
  (isHead?skinIndices:clothIndices).push(last,last+j+1,last+j);
 }
 let geo=new T.BufferGeometry(),indices=[...frontIndices,...hairIndices,...skinIndices,...clothIndices],at=0;
 for(let [i,list] of [frontIndices,hairIndices,skinIndices,clothIndices].entries()){if(list.length)geo.addGroup(at,list.length,i);at+=list.length}
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 if(isHead&&d.id==='helin'){
  let delta=new Float32Array(pos.length);
  for(let i=0;i<pos.length/3;i++){
   let v=1-uv[i*2+1],u=uv[i*2],front=Math.max(0,Math.min(1,(pos[i*3+2]-.01)/.16));
   let lift=T.MathUtils.smoothstep(v,d.mouth-.012,d.mouth+.064)*(1-T.MathUtils.smoothstep(v,d.neck-.025,d.neck+.004))*Math.exp(-(((u-.50)/.23)**2))*front;
   delta[i*3+1]=-.095*lift;delta[i*3+2]=.048*lift;
  }
  let shape=new T.Float32BufferAttribute(delta,3);shape.name='JawSnap';geo.morphAttributes.position=[shape];geo.morphTargetsRelative=true;
 }
 let front=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:.88,metalness:0,flatShading:false,side:T.DoubleSide,vertexColors:true,alphaTest:.07,emissive:0xffffff,emissiveMap:texture,emissiveIntensity:isHead?.20:.13});
 let o=new T.Mesh(geo,[front,hair,skin,cloth]);o.castShadow=o.receiveShadow=true;return o;
}
function surfaceStroke(parent,d,pts,material,thick=.006){
 let verts=pts.map(([u,v])=>facePoint(d,u,v,.013));
 for(let k=1;k<verts.length;k++)link(parent,verts[k-1],verts[k],thick,thick,material,5);
}
function addHeadFeatures(g,d,i,hair,skin){
 // Locks are modeled only around the silhouette and rear so they never conceal the painted face.
 let rng=srand(400+i*183),long=d.id==='vitya'||d.id==='rostik'||d.id==='helin';
 let total=long?(d.id==='rostik'?28:20):12;
 for(let j=0;j<total;j++){
   let a=Math.PI*.58+j/(total-1)*Math.PI*.84, v=.075+rng()*(long?.15:.06),row=sampleContour(d.head,v),half=(row[2]-row[1])*figWidth*.5;
   let mid=(d.neck-v)*figHeight,x=(row[1]+row[2]-1)*figWidth*.5+Math.sin(a)*half*.92,z=.033+Math.cos(a)*row[3]*.83;
   let shade=new T.Color(d.hair).multiplyScalar(.7+rng()*.55);
   let m=mat(shade.getHex(),.94,0);
   let len=long?.075+rng()*.045:.045+rng()*.03;
   let lock=ell(g,x,mid,z,long?.040:.025,len,long?.04:.024,m,5,4);
   lock.rotation.z=(rng()-.5)*.8;lock.rotation.x=(rng()-.5)*.65;
 }
 if(d.id==='helin'){
   let f=mat(0x161111,.65,.1);
   // Optical frames follow the exact brow and eye positions in the source art.
   const loops=[[[.343,.246],[.482,.247],[.494,.266],[.477,.315],[.363,.314],[.346,.294],[.343,.246]],
                [[.511,.249],[.669,.247],[.666,.293],[.649,.315],[.531,.315],[.515,.299],[.511,.249]]];
   for(let loop of loops)surfaceStroke(g,d,loop,f,.0065);
   surfaceStroke(g,d,[[.482,.260],[.5,.257],[.519,.261]],f,.006);
   // Straps of the glasses turn back toward the ears.
   for(let side of [-1,1]){let p=facePoint(d,side<0?.342:.668,.247,.012);link(g,p,[p[0]+side*.025,p[1]-.02,-.05],.006,.005,f,6)}
 }
 if(d.id==='rostik'){
   let seam=mat(0x181415,.99,0);
   // The mask is part of the curved facial surface; use subtle sewn edging and a fold.
   surfaceStroke(g,d,[[.363,.338],[.452,.324],[.514,.318],[.598,.307],[.639,.310]],seam,.004);
   surfaceStroke(g,d,[[.514,.320],[.526,.360],[.522,.405],[.511,.449]],seam,.003);
   for(let side of [-1,1]){let p=facePoint(d,side<0?.36:.64,.353,.006);link(g,p,[p[0]+side*.027,p[1]+.045,-.065],.006,.005,seam,5)}
 }
 if(d.id==='narek'||d.id==='gleb'){
   // Sculpt compact ears as a continuous curved helix and shallow concha, nestled into the skull.
   let v=d.eye+.014,row=sampleContour(d.head,v),cy=(d.neck-v)*figHeight;
   for(let q of [-1,1]){
    let x=((q<0?row[1]:row[2])-.5)*figWidth-q*.009;
    let ear=group(g,x,cy,-.008);ear.rotation.y=q*.35;ear.rotation.z=-q*.09;
    const rings=[[.12,.012],[.40,.010],[.70,.022],[.86,.034],[1,.015],[.88,-.012]],n=24,pos=[],col=[],idx=[];
    for(let [rad,z] of rings)for(let k=0;k<n;k++){
     let t=k*2*Math.PI/n,c=Math.cos(t),si=Math.sin(t),xx=.036*rad*c*(.83+.14*si)+.008*rad*si,yy=.062*rad*si;
     pos.push(q*xx,yy,z*(.92+.08*c));let shade=1-.26*Math.exp(-(((rad-.40)/.27)**2));let cc=new T.Color(d.skin).multiplyScalar(shade*(.91+.09*si));col.push(cc.r,cc.g,cc.b);
    }
    for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){let a=j*n+k,b=j*n+(k+1)%n,c=a+n,d=b+n;idx.push(a,b,c,b,d,c)}
    let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
    let m=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide});let o=mesh(ear,geo,m);o.name='EarHelix';
   }
 }
}
function makeOpponent(i){
 const d=actorLook[i],c=CHAR[i];
 if(d.id!==c.id)throw Error('Incorrect character art: '+c.id+' '+d.id);
 let root=group(null,0,1.10,-1.87);
 root.userData={character:c.id,art:d.id};
 let texture=portraitTextures[d.id]??=new T.TextureLoader().load(ASSETS[d.id]);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 let cloth=mat(d.cloth,.96,0,'wall'),skin=mat(d.skin,.89,0,'skin'),hair=mat(d.hair,.96,0,'wall');
 torso=group(root,0,0,0);
 torso.add(sculptSection(d,texture,false,cloth,skin,hair));
 // Neck is seated into the shoulder geometry instead of a floating cylinder.
 let neckY=(figBase-d.neck)*figHeight;
 ell(torso,0,neckY+.014,-.008,.109,.13,.113,skin,12,8);
 headPivot=group(torso,0,neckY,0);
 headPivot.scale.set(1.065,1.065,1.015);
 headPivot.add(sculptSection(d,texture,true,cloth,skin,hair));
 addHeadFeatures(headPivot,d,i,hair,skin);
 if(d.hood){
  // Raised back and side folds of the hood, unobtrusive cloth drawstrings.
  for(let q of [-1,1]){
   let fold=ell(torso,q*.225,neckY+.078,-.08,.145,.16,.145,cloth,8,6);fold.rotation.z=q*.42;
   if(d.id==='helin'){
    let pts=[[q*.15,neckY-.02,.13],[q*.156,neckY-.185,.167],[q*.155,neckY-.35,.16]];
    cable(torso,pts,0x64514a,.008);
   }
  }
  if(d.id==='vitya'){
   // Tiny physical pull tab matches the visible zipper on his black hoodie.
   let p=coatPoint(d,.502,.536,.012);bevel(torso,.025,.060,.015,.006,mat(0x62544b,.65,.4),...p);
  }
 }
 // Art-aligned shoulders, articulated sleeves and forearms. No visible doll joints.
 let shV=d.id==='helin'?.525:d.id==='vitya'?.485:d.id==='rostik'?.45:d.id==='narek'?.43:.47;
 let shY=(figBase-shV)*figHeight,shX=.418+ (d.id==='helin'?.025:0);
 function arm(side){
   let a=group(torso,side*shX,shY,.01),elbowY=shY-.32;
   let upper=link(a,[0,.02,0],[side*.12,-.32,.10],.111,.147,cloth,10);
   let shoulder=ell(a,side*.005,-.035,.005,.14,.145,.15,cloth,10,7);shoulder.rotation.z=side*-.20;
   let elbow=group(a,side*.12,-.32,.10),endY=.030-elbowY;
   if(d.hood){
    link(elbow,[0,0,0],[-side*.115,endY,.40],.088,.118,cloth,10);
    link(elbow,[-side*.10,endY+.024,.348],[-side*.115,endY,.414],.092,.092,mat(0x302827,.96,0,'wall'),10);
   }else{
    // Short sleeves finish cleanly around the upper forearm.
    link(elbow,[0,.025,-.025],[-side*.027,endY*.26,.10],.116,.116,cloth,10);
    link(elbow,[-side*.025,endY*.24,.09],[-side*.115,endY,.405],.075,.096,skin,10);
   }
   let h=makeHand(skin,side);h.position.set(-side*.115,endY,.405);h.scale.setScalar(1.09);h.rotation.y=side*.09;elbow.add(h);
   return {a,elbow,h};
 }
 leftArm=arm(-1);rightArm=arm(1);
 root.scale.set(1.62,1.48,1.14);
 let chair=group(root,0,-.23,-.35);bevel(chair,.98,1.24,.15,.07,BLACK(),0,.72,0);bevel(chair,.86,.13,.66,.035,BLACK(),0,.11,.22);
 batchMovingGroups(root);return root;
}

function register(o,data){o.userData.interaction=data;interact.push(o)}
function ancestor(o){while(o){if(o.userData.interaction)return o;o=o.parent}return null}
function clearItems(){interact=interact.filter(x=>x===weapon||targetModels.includes(x));while(rootItems.children.length)rootItems.remove(rootItems.children[0]);itemModels=[]}
let equipped={},blockVisualHold=null;
function updateEquipment(state,applyPose=true){
 if(!state||!opponent||!room||!leftArm||!rightArm)return;
 const e=state.actor.e,p=state.actor.p,blocked=e.block||blockVisualHold==='e',pb=p.block||blockVisualHold==='p';
 let create=(key,condition,f)=>{if(condition&&!equipped[key])equipped[key]=f();if(!condition&&equipped[key]){equipped[key].parent?.remove(equipped[key]);delete equipped[key]}};
 const steel=smoothMat(0x9b9b93,.36,.78);
 create('cuffs',blocked,()=>{let g=group(room);for(let i=0;i<2;i++)ring(g,.128,.021,steel,0,0,0,0,0,0,28);for(let j=0;j<24;j++)ring(g,.034,.010,steel,0,0,0,j%2?Math.PI/2:0,0,0,18);return g});
 if(blocked){if(applyPose){leftArm.a.rotation.z=.36;rightArm.a.rotation.z=-.36}opponent.updateWorldMatrix(true,true);let a=leftArm.h.localToWorld(new T.Vector3(0,0,-.035)),b=rightArm.h.localToWorld(new T.Vector3(0,0,-.035)),g=equipped.cuffs;g.children[0].position.copy(a);g.children[1].position.copy(b);let total=Math.max(3,Math.min(24,Math.ceil(a.distanceTo(b)/.052)));for(let j=0;j<24;j++){let t=(j+1)/(total+1),l=g.children[j+2];l.visible=j<total;l.position.copy(a).lerp(b,t);l.position.y-=.065*Math.sin(t*Math.PI);l.rotation.y=j%2?Math.PI/2:0}}
 else if(applyPose){leftArm.a.rotation.z=0;if(!actorAnim)rightArm.a.rotation.z=0}
 create('playerCuffs',pb,()=>{let g=group(viewRig,0,-.38,-.86);for(let q of [-1,1]){let h=makeHand(mat(0x99624d,.85,0,'skin'),q);h.position.set(q*.19,-.10,0);h.rotation.x=-.3;g.add(h);ring(h,.102,.017,steel,0,0,-.03,0,0,0,24)}for(let j=0;j<6;j++)ring(g,.032,.009,steel,-.14+j*.056,-.10,-.04,0,j%2?Math.PI/2:0,0,18);return g});
 create('helmet',e.shield>0,()=>{let g=makeProp('helmet');g.scale.setScalar(2.15);g.position.set(0,.485,.0);headPivot.add(g);return g});
 create('playerHelmet',p.shield>0,()=>{let g=makeProp('helmet');g.scale.setScalar(.85);g.position.set(-.70,1.123,1.54);room.add(g);return g});
 create('boost',e.boost||p.boost,()=>{let g=group(room,.48,1.13,.14);let body=makeProp('power');body.scale.setScalar(.68);g.add(body);let tag=sign(g,'×2',.13,.085,0,.24,.0,{bg:'#342622',fg:'#f0b781',size:64,emit:.35});tag.rotation.x=-.48;return g});
}
let secondaryFx=[];
const FX_MS={scan:950,scan2:1000,boost:800,block:800,heal:900,eject:900,last:1100,swap:1000,flip:850,steal:1200,bag:1100,slots:1250,armor:750};
function fxShell(parent,v){let p=group(parent);let body=v===1?0xa73d30:v===0?0x788791:0x51483e;cyl(p,.045,.045,.22,smoothMat(body,.65,.3),0,0,0,Math.PI/2,0,0,20);cyl(p,.047,.047,.044,BRASS(),0,0,.11,Math.PI/2,0,0,20);return p}
function fxSmokeTexture(){if(texCache.fxSmoke)return texCache.fxSmoke;let c=document.createElement('canvas');c.width=c.height=64;let x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(200,192,185,.72)');g.addColorStop(.38,'rgba(181,175,169,.36)');g.addColorStop(1,'rgba(155,146,141,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return texCache.fxSmoke=new T.CanvasTexture(c)}
function releaseObjectFx(f){f.g.parent?.remove(f.g);for(let m of f.owned||[]){if(m.map!==texCache.fxSmoke)m.map?.dispose();m.emissiveMap?.dispose();m.dispose?.()}}
function objectFx(side,r){if(!r||!effectGroup)return 0;let id=r.id,kind=ITEMS[id].kind,g=group(effectGroup,0,1.55,side==='p'?.36:-.48),duration=FX_MS[kind]||900;
 let f={g,kind,id,side,duration,start:performance.now(),parts:[],owned:[]};let p=f.parts,dir=side==='p'?1:-1;
 function prop(id,x=0,y=0,z=0){let a=makeProp(id);a.position.set(x,y,z);g.add(a);p.push(a);return a}
 function textPlate(label,x=0,y=.4,z=.08){let a=sign(g,label,.45,.115,x,y,z,{bg:'#211b19',fg:'#d9cbbb',size:48,emit:.28});a.material.map&&f.owned.push(a.material);return a}
 if(kind==='scan'||kind==='scan2'){
   f.tool=prop(id,0,-.10,.01);f.tool.rotation.x=.4;
   // Enemy inspections show only neutral metal shells, never its hidden knowledge.
   let n=kind==='scan2'?Math.min(2,s?.queue?.length||2):1;f.shells=[];for(let j=0;j<n;j++){let q=fxShell(g,side==='p'?(r.reveals?.[j]??null):null);q.position.set((j-(n-1)/2)*.24,.26,.08);f.shells.push(q)}
   if(side==='p'&&r.reveals?.length)f.label=textPlate(r.reveals.map(v=>v?'БОЕВОЙ':'ХОЛОСТОЙ').join(' / '),0,.45,.08);
 }else if(kind==='eject'||kind==='last'){
   f.shell=fxShell(g,r.changed?.[0]??null);f.shell.position.set(0,.1,0);if(kind==='last'){
    f.smoke=[];for(let i=0;i<9;i++){let m=new T.SpriteMaterial({map:fxSmokeTexture(),transparent:true,opacity:0,depthWrite:false}),q=new T.Sprite(m);g.add(q);f.owned.push(m);f.smoke.push(q)}
   }
 }else if(kind==='swap'||kind==='flip'){
   f.shells=[fxShell(g,null)];if(kind==='swap')f.shells.push(fxShell(g,null));f.tool=prop(id,0,-.18,.03);f.tool.scale.setScalar(.70);f.label=textPlate(kind==='swap'?'ПЕРВЫЙ ↔ ПОСЛЕДНИЙ':'ТИП ИЗМЕНЁН',0,.46,.05);
 }else if(kind==='heal'){
   g.position.set(0,side==='e'?2.05:1.75,side==='e'?-1.40:1.14);f.tool=prop(id,0,-.06,0);f.tool.scale.setScalar(.78);
   if(id!=='med'){f.crumbs=[];for(let j=0;j<9;j++){let a=box(g,.018,.018,.019,smoothMat(id==='candy'?0xbb9a7b:0xab7747,.87,0),0,.12,0);a.rotation.set(j,2*j,0);f.crumbs.push(a)}}else{f.bandage=box(g,.14,.030,.07,smoothMat(0xd0c3aa,.94,0),0,.20,.04)}
 }else if(kind==='armor'){f.tool=prop('helmet',0,0,0);f.tool.scale.setScalar(1.05);g.position.set(0,2.4,-1.7)}
 else if(kind==='boost'){f.tool=prop('power',.46,-.08,.04);f.label=textPlate('×2',.46,.31,.09);}
 else if(kind==='block'){f.tool=prop(id,0,-.1,.04);f.tool.rotation.x=Math.PI/4;f.label=textPlate(id==='king'?'ПРИКАЗ':'ЩЁЛК',0,.37,.09)}
 else if(kind==='steal'){
   let old=itemModels.find(o=>o.userData.interaction.side===other(side)&&o.userData.interaction.index===r.changed?.[0]);f.tool=prop('leyla');f.tool.scale.setScalar(1.1);f.victim=prop(r.changed?.[1]||'lens');f.victim.scale.setScalar(.85);
   f.victimStart=old?old.getWorldPosition(new T.Vector3()).sub(g.position):new T.Vector3(1.45,-.4,dir*-1.0);f.from=new T.Vector3(0,-.32,0);f.victim.position.copy(f.victimStart);
 }else if(kind==='bag'||kind==='slots'){
   f.tool=prop(id,0,-.22,.04);f.tool.scale.setScalar(.95);if(r.changed?.[0]){f.reward=prop(r.changed[0],0,-.1,.13);f.reward.scale.setScalar(.01)}
   if(kind==='slots'){f.reels=[];for(let j=0;j<3;j++){let reel=group(g,(j-1)*.063,-.075,.174);for(let k=0;k<4;k++){let a=sign(reel,['1','3','9','–'][k],.052,.07,0,.044*Math.sin(k*Math.PI/2),.044*Math.cos(k*Math.PI/2),{bg:'#c6b59b',fg:'#642f29',size:72});a.rotation.x=-k*Math.PI/2;f.owned.push(a.material);f.reels.push(a)}p.push(reel)}f.label=textPlate(r.changed?.length?'ПРЕДМЕТ':r.msg.includes('+1')?'139 • +1':'ПУСТО',0,.31,.1);f.label.visible=false}
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});secondaryFx.push(f);return duration;
}
function updateObjectFx(now){secondaryFx=secondaryFx.filter(f=>{let t=(now-f.start)/f.duration;if(t>=1){releaseObjectFx(f);return false}t=Math.max(0,t);let k=Math.sin(t*Math.PI),sm=T.MathUtils.smoothstep;
 if(f.kind==='scan'||f.kind==='scan2'){f.tool.rotation.y=.3*Math.sin(t*7);f.tool.position.y=-.10+.07*k;f.shells.forEach((q,i)=>{q.rotation.y=.6*Math.sin(t*5+i);q.position.y=.23+.08*k})}
 else if(f.kind==='eject'||f.kind==='last'){let u=sm(t,.10,.95);f.shell.position.set(.9*u,.05+.34*Math.sin(Math.PI*u),.10+.20*u);f.shell.rotation.set(u*4,u*6,u*2);if(f.smoke)f.smoke.forEach((q,i)=>{let a=Math.max(0,t-i*.028);q.position.set(.12*Math.sin(a*6+i),.04+a*.70,.04*Math.cos(i));q.scale.setScalar(.13+a*.43);q.material.opacity=Math.sin(Math.PI*Math.min(1,a))*.65})}
 else if(f.kind==='swap'||f.kind==='flip'){f.tool.rotation.y=k*.45;f.shells.forEach((q,i)=>{let dir=i===0?-1:1;q.position.set(f.kind==='swap'?dir*.28*Math.cos(Math.PI*t):0,.20+.16*k,f.kind==='swap'?dir*.15*Math.sin(Math.PI*t):0);q.rotation.y=(f.kind==='swap'?dir:1)*t*Math.PI})}
 else if(f.kind==='heal'){f.tool.position.set(0,.02+.12*k,0);f.tool.rotation.x=.5*k;f.tool.scale.setScalar(.78*(1-sm(t,.55,.92))+.001);f.crumbs?.forEach((q,i)=>{let u=sm(t,.4,1),a=i*2.39;q.visible=t>.4;q.position.set(Math.cos(a)*u*.27,.15+u*.16-u*u*.36,Math.sin(a)*u*.17);q.rotation.x+=.025});if(f.bandage){f.bandage.scale.x=1+.8*k;f.bandage.position.y=.20+.11*k}}
 else if(f.kind==='armor'){f.tool.position.y=.28*(1-t);f.tool.rotation.y=.3*k;f.tool.visible=t<.70}
 else if(f.kind==='boost'||f.kind==='block'){f.tool.rotation.z=.20*k;f.tool.position.y=-.10+.18*k;f.label.position.y=.32+.04*k}
 else if(f.kind==='steal'){let u=sm(t,0,.56),v=sm(t,.53,1);f.tool.position.copy(f.from).lerp(f.victimStart,u);f.tool.position.y+=Math.sin(Math.PI*u)*.24;f.tool.rotation.y=Math.atan2(f.victimStart.x,f.victimStart.z);f.tool.position.y+=v*.15;f.victim.position.copy(f.victimStart).add(new T.Vector3(Math.sign(f.victimStart.x||1)*v*1.6,.2*Math.sin(Math.PI*v)-v*v*1.1,v*.28));f.victim.rotation.set(v*5,0,v*7)}
 else if(f.kind==='bag'||f.kind==='slots'){f.tool.rotation.z=f.kind==='bag'?.18*k:0;if(f.reward){let u=sm(t,.43,.83);f.reward.position.set(.45*u,.04+.24*Math.sin(Math.PI*u),.09);f.reward.scale.setScalar(Math.max(.01,u*.8));f.reward.rotation.y=u*2.4}if(f.reels){for(let j=0;j<3;j++){let reel=f.reels[j*4].parent;reel.rotation.x=2*Math.PI*Math.round(3+j)*sm(t,0,.70+j*.05)}f.label.visible=t>.79}}
 return true})}
function syncScene(state){if(!state||!renderer)return;if(stage3d!==state.stage){interact=[];itemModels=[];targetModels=[];buildRoom(state.stage)}updateMonitor(state);updateEquipment(state);
 const signature=JSON.stringify([state.actor.p.inv,state.actor.e.inv]);if(rootItems.userData.signature===signature)return;rootItems.userData.signature=signature;clearItems();
 for(let side of ['p','e']){let items=state.actor[side].inv;items.forEach((id,index)=>{let o=makeProp(id);let bank=index%2===0?-1:1, row=Math.floor(index/2);let x=bank*1.48,z=(side==='p'?1:-1)*(.59+row*.43);o.rotation.y=side==='p'?.10:Math.PI-.10;rootItems.add(o);o.updateMatrixWorld(true);let bb=new T.Box3().setFromObject(o),size=bb.getSize(new T.Vector3()),scale=Math.min(1.22,.365/Math.max(size.x,size.z),.57/size.y);o.scale.multiplyScalar(scale);o.updateMatrixWorld(true);bb.setFromObject(o);let c=bb.getCenter(new T.Vector3());o.position.set(x-c.x,1.121-bb.min.y,z-c.z);o.userData.base=o.position.clone();o.userData.baseScale=o.scale.x;register(o,{type:'item',side,index,id});itemModels.push(o)})}

}
function chargeDisplay(hot,blank){if(!effectGroup)return;loadAnim={start:performance.now(),duration:1700};let tray=group(effectGroup,0,1.16,.0);tray.userData.temp=true;bevel(tray,1.45,.09,.43,.015,BLACK(),0,.035,0);let total=hot+blank;for(let j=0;j<total;j++){let v=j<hot,gg=group(tray,(j-(total-1)/2)*.15,.095,0);cyl(gg,.045,.045,.24,mat(v?0xb5332e:0x778387,.69,.15,'metal'),0,0,0,Math.PI/2,0,0,10);cyl(gg,.046,.046,.055,BRASS(),0,0,.11,Math.PI/2,0,0,10);gg.position.y+=.05*Math.sin(j);gg.userData.capsule=true;}loadAnim.tray=tray;weapon.visible=false}
function finishCharge(){if(loadAnim?.tray)effectGroup.remove(loadAnim.tray);loadAnim=null;if(weapon)weapon.visible=true}
function animateItem(side,id,index=-1){if(side==='p'){useHeld(id);return}actorAnim={type:'item',side,id,start:performance.now(),duration:1150,source:itemModels.find(o=>o.userData.interaction.side===side&&o.userData.interaction.index===index)};if(effectGroup){let o=makeProp(id);o.position.set(.17,1.18,-.6);effectGroup.add(o);actorAnim.prop=o;actorAnim.origin=actorAnim.source?actorAnim.source.getWorldPosition(new T.Vector3()):o.position.clone()}}
function animateShot(side,target,live){shotAnim={side,target,live,start:performance.now(),duration:950};if(weapon){weapon.userData.base=weapon.position.clone()}if(effectGroup){let casing=group(effectGroup,.14,1.3,.15);cyl(casing,.037,.037,.15,mat(live?0xa73d30:0x727d80,.54,.25,'metal'),0,0,0,Math.PI/2,0,0,10);cyl(casing,.039,.039,.037,BRASS(),0,0,.065,Math.PI/2,0,0,10);shotAnim.casing=casing;}if(live&&effectGroup){let light=new T.PointLight(0xff9a49,0,6);light.position.set(0,1.65,-.25);effectGroup.add(light);shotAnim.light=light;let dust=group(effectGroup);dust.position.copy(targetModels[target==='p'?0:1].position);dust.position.y+=.10;for(let j=0;j<7;j++){let q=box(dust,.019,.025,.014,glow(0xd5a36d,.5),Math.cos(j*2.39)*.07,.06,Math.sin(j*2.39)*.07);q.rotation.set(j,j*.7,0)}shotAnim.pulse=dust}}
function cleanAnim(){clearBossReaction();blockVisualHold=null;for(let f of secondaryFx)releaseObjectFx(f);secondaryFx=[];enemyAim=null;dropHeld(true);resetLook();if(shotAnim){if(shotAnim.light)effectGroup?.remove(shotAnim.light);if(shotAnim.pulse)effectGroup?.remove(shotAnim.pulse);if(shotAnim.casing)effectGroup?.remove(shotAnim.casing);shotAnim=null}if(actorAnim?.prop)effectGroup?.remove(actorAnim.prop);actorAnim=null;finishCharge()}
function chosen(side,index){chosenObject=itemModels.find(o=>o.userData.interaction.side===side&&o.userData.interaction.index===index)||null}
function applyGraphics(){if(!renderer)return;let q=settings.quality;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q==='low'?.78:q==='high'?1.5:1.05));renderer.shadowMap.enabled=q!=='low';renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMappingExposure=settings.brightness;renderer.setSize($('viewport').clientWidth,$('viewport').clientHeight,false);$('grain').style.opacity=settings.grain?.26:0;game.classList.toggle('no-motion',!settings.motion)}
function sizeScene(){if(!renderer)return;let w=$('viewport').clientWidth,h=$('viewport').clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.fov=w/h<.85?82:w/h<1.3?68:59;camera.updateProjectionMatrix()}
function initScene(){try{renderer=new T.WebGLRenderer({canvas:$('viewport'),antialias:true,alpha:false,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;scene=new T.Scene();camera=new T.PerspectiveCamera(47,1,.05,50);camera.position.set(0,2.15,3.05);camera.lookAt(0,1.57,-1.05);scene.add(camera);setupViewRig();clock.start();sizeScene();applyGraphics();window.addEventListener('resize',sizeScene);setupLook();renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();$('fatal').textContent='Графический контекст потерян. Перезагрузите страницу.';$('fatal').hidden=false});requestAnimationFrame(frame);return true}catch(err){console.error(err);$('fatal').hidden=false;$('fatal').textContent='WebGL недоступен. Откройте файл в Chrome/Firefox с аппаратным ускорением.';return false}}
function pick(event){let rect=$('viewport').getBoundingClientRect();mouse.x=(event.clientX-rect.left)/rect.width*2-1;mouse.y=-(event.clientY-rect.top)/rect.height*2+1;pointer.x=mouse.x;pointer.y=mouse.y;if(!scene||!camera)return null;raycaster.setFromCamera(mouse,camera);let hits=raycaster.intersectObjects(interact.filter(x=>x.visible),true);for(let h of hits){let o=ancestor(h.object);if(o)return o}return null}
function pickMove(event){let n=performance.now();if(n-lastPickAt<32)return;lastPickAt=n;if(mode!=='play'||busy){hoverObject=null;$('hoverlabel').hidden=true;return}hoverObject=pick(event);let h=$('hoverlabel');if(hoverObject&&settings.tooltip){let d=hoverObject.userData.interaction;h.textContent=d.type==='item'?ITEMS[d.id].name:d.type==='weapon'?'Взять '+ROOMDATA[s.stage].label.toLowerCase():d.target==='p'?'Своя мишень':'Мишень соперника';h.style.left=Math.min(event.clientX+13,window.innerWidth-142)+'px';h.style.top=Math.max(15,event.clientY-37)+'px';h.hidden=false;$('viewport').style.cursor='pointer'}else{h.hidden=true;$('viewport').style.cursor='default'}}
function pickClick(event){if(mode!=='play'||busy)return;let o=pick(event);if(!o)return;let d=o.userData.interaction;if(d.type==='weapon')arm();else if(d.type==='item')inspect(d.index,d.side==='e');else if(d.type==='target'&&armed&&active())actShot('p',d.target)}
// These are purely theatrical reactions to an actual score loss; they never alter gameplay.
const REACTION_MS=[1850,1800,1770,1850,2050];
const REACTION_NAMES=['Витя: пугающий рывок','Ростик: безумный смех','Альфредо: оскал','Нарек: ярость','Глеб: аплодисменты'];
let bossReaction=null;
const ease01=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
function captureArm(a){return {a:a.a.quaternion.clone(),elbow:a.elbow.quaternion.clone(),h:a.h.quaternion.clone(),p:a.a.position.clone()}}
function restoreArm(a,base){if(!a||!base)return;a.a.quaternion.copy(base.a);a.elbow.quaternion.copy(base.elbow);a.h.quaternion.copy(base.h);a.a.position.copy(base.p)}
function clearBossReaction(){
 let r=bossReaction;if(!r)return;
 if(torso){torso.position.copy(r.torsoPosition);torso.quaternion.copy(r.torsoQ)}
 if(headPivot)headPivot.quaternion.copy(r.headQ);
 restoreArm(leftArm,r.l);restoreArm(rightArm,r.r);
 if(r.jaw?.morphTargetInfluences)r.jaw.morphTargetInfluences[0]=0;
 if(r.paper)r.paper.parent?.remove(r.paper);
 if(r.words){r.words.parent?.remove(r.words);r.words.material.map?.dispose();r.words.material.dispose()}
 bossReaction=null;
}
function reactionAllowed(r){return !!r&&r.target==='p'&&r.v===1&&r.loss>0}
function beginBossReaction(stage,result,now=performance.now()){
 if(!reactionAllowed(result)||!opponent||!leftArm||!rightArm)return 0;
 clearBossReaction();
 let r={stage,start:now,duration:REACTION_MS[stage],torsoPosition:torso.position.clone(),torsoQ:torso.quaternion.clone(),headQ:headPivot.quaternion.clone(),l:captureArm(leftArm),r:captureArm(rightArm)};
 bossReaction=r;
 if(stage===2){headPivot.traverse(o=>{if(o.isMesh&&o.morphTargetInfluences?.length)r.jaw=o})}
 if(stage===3){
  let g=group(effectGroup);
  let paper=mat(0xcaaf90,.96,0,'wall');ell(g,0,0,0,.105,.08,.102,paper,8,6);for(let i=0;i<6;i++)ell(g,Math.sin(i*2.7)*.055,.03*Math.cos(i),Math.cos(i*2.7)*.052,.07,.045,.06,paper,6,5);
  r.paper=g;r.paper.visible=false;
  let tx=textTexture('ДА БЛ…!  #$@!',{bg:'#29150f',fg:'#ffd0a1',border:'#a65e37',size:57,w:512,h:110,emit:.7});
  let words=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,opacity:0,depthTest:true}));words.scale.set(1.35,.30,1);effectGroup.add(words);r.words=words;
 }
 return r.duration;
}
function solveClapArm(arm,base,side,wrist,amount){
 // 2-bone solution in torso coordinates, with palms facing one another.
 let S=base.p,upper=arm.elbow.position.clone(),lower=arm.h.position.clone(),L1=upper.length(),L2=lower.length(),D=wrist.clone().sub(S),dist=T.MathUtils.clamp(D.length(),Math.abs(L1-L2)+.002,L1+L2-.002);
 let dir=D.normalize(),along=(L1*L1-L2*L2+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,L1*L1-along*along));
 let pole=new T.Vector3(side,-.45,.02);pole.addScaledVector(dir,-pole.dot(dir)).normalize();let e=dir.clone().multiplyScalar(along).addScaledVector(pole,h);
 let q1=new T.Quaternion().setFromUnitVectors(upper.clone().normalize(),e.clone().normalize());
 let localEnd=dir.clone().multiplyScalar(dist).sub(e).applyQuaternion(q1.clone().invert()),q2=new T.Quaternion().setFromUnitVectors(lower.clone().normalize(),localEnd.normalize());
 let desiredHand=new T.Quaternion().setFromEuler(new T.Euler(-.08,0,-side*Math.PI/2)), qHand=q1.clone().multiply(q2).invert().multiply(desiredHand);
 arm.a.quaternion.copy(base.a).slerp(q1,amount);arm.elbow.quaternion.copy(base.elbow).slerp(q2,amount);arm.h.quaternion.copy(base.h).slerp(qHand,amount);
}
function tickBossReaction(now){
 let r=bossReaction;if(!r)return;
 let t=(now-r.start)/r.duration;if(t<0)return;if(t>=1){clearBossReaction();return}
 let envelope=ease01(0,.15,t)*(1-ease01(.82,1,t)), move=settings.motion?1:.70;
 let setArm=(a,base,x,y,z,ex=0)=>{a.a.quaternion.copy(base.a).multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));a.elbow.quaternion.copy(base.elbow).multiply(new T.Quaternion().setFromEuler(new T.Euler(ex,0,0)))};
 torso.position.copy(r.torsoPosition);torso.quaternion.copy(r.torsoQ);headPivot.quaternion.copy(r.headQ);restoreArm(leftArm,r.l);restoreArm(rightArm,r.r);
 if(r.stage===0){
  let rise=ease01(0,.18,t)*(1-ease01(.72,.98,t)),lunge=ease01(.14,.37,t)*(1-ease01(.62,.95,t));
  torso.position.y+=.30*rise-.30*lunge;torso.position.z+=2.10*lunge*move;torso.rotation.x+=.30*lunge;
  headPivot.rotation.x-=.19*lunge;headPivot.rotation.z+=.08*lunge;
  setArm(leftArm,r.l,-.65*lunge,0,.15*lunge,-.32*lunge);setArm(rightArm,r.r,-.7*lunge,0,-.15*lunge,-.35*lunge);
 }else if(r.stage===1){
  let laugh=Math.sin(t*Math.PI*13)*envelope,back=Math.sin(t*Math.PI*6)*envelope;
  torso.position.y+=.035*Math.abs(laugh);torso.rotation.x-=.10*envelope+.06*laugh;torso.rotation.z+=.055*back;
  headPivot.rotation.x-=.27*envelope+.16*laugh;headPivot.rotation.z+=.09*back;
  leftArm.a.position.y+=.045*Math.max(0,laugh);rightArm.a.position.y+=.045*Math.max(0,-laugh);
  setArm(leftArm,r.l,-.22*envelope-.10*laugh,0,.10*envelope);setArm(rightArm,r.r,-.22*envelope+.10*laugh,0,-.10*envelope);
 }else if(r.stage===2){
  let snap=Math.pow(Math.max(0,Math.sin(t*10*Math.PI)),.38)*envelope;
  torso.rotation.x+=.07*envelope;headPivot.rotation.x+=.12*envelope-.18*snap;headPivot.rotation.z+=.06*Math.sin(t*8*Math.PI)*envelope;
  if(r.jaw?.morphTargetInfluences)r.jaw.morphTargetInfluences[0]=snap;
  setArm(leftArm,r.l,-.16*envelope,0,.16*envelope,-.25*envelope);setArm(rightArm,r.r,-.16*envelope,0,-.16*envelope,-.25*envelope);
 }else if(r.stage===3){
  let wind=ease01(.08,.30,t)*(1-ease01(.31,.43,t)),throwAmt=ease01(.30,.46,t)*(1-ease01(.58,.93,t));
  torso.rotation.z-=.12*wind;torso.rotation.y+=.15*wind-.15*throwAmt;headPivot.rotation.x+=.10*envelope;headPivot.rotation.z-=.13*envelope;
  setArm(rightArm,r.r,.60*wind-1.10*throwAmt,-.24*wind,-.68*wind+.10*throwAmt,-.66*wind);setArm(leftArm,r.l,-.42*envelope,0,.24*envelope,-.22*envelope);
  if(r.paper){
   r.paper.visible=t>.12;opponent.updateWorldMatrix(true,true);
   const from=rightArm.h.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.07,.07));
   if(t<.45){r.paper.position.copy(from);r.paper.rotation.z=t*4;r.launch=from.clone()}
   else {let v=T.MathUtils.clamp((t-.45)/.42,0,1),start=r.launch||from,end=new T.Vector3(.58,.40,2.38);r.paper.position.copy(start).lerp(end,v);r.paper.position.y+=Math.sin(Math.PI*v)*.55;r.paper.rotation.set(v*11,v*9,v*8);r.paper.visible=v<.98}
   r.words.position.copy(headPivot.getWorldPosition(new T.Vector3())).add(new T.Vector3(-.25,.83,.15));r.words.material.opacity=ease01(.12,.22,t)*(1-ease01(.74,1,t));r.words.position.y+=.06*Math.sin(t*17);
  }
 }else{
  let phase=Math.max(0,(t-.15)/.70),clap=.5+.5*Math.cos(phase*Math.PI*6),gap=.060+.28*clap;
  solveClapArm(leftArm,r.l,-1,new T.Vector3(-gap,.42,.64),envelope);
  solveClapArm(rightArm,r.r,1,new T.Vector3(gap,.42,.64),envelope);
  headPivot.rotation.x-=.075*envelope;headPivot.rotation.z+=.04*Math.sin(phase*Math.PI*6)*envelope;torso.rotation.x+=.04*envelope;
 }
}

let lastRenderAt=0,lastShadowAt=0,lastPickAt=0;
function frame(now){requestAnimationFrame(frame);if(!renderer||!scene||document.hidden)return;let frameGap=settings.quality==="low"?1000/45:1000/60;if(now-lastRenderAt<frameGap-2)return;lastRenderAt=now;let dt=Math.min(.05,clock.getDelta());animTime+=dt;if(!room)return;let motion=settings.motion?1:0;let narrow=camera.aspect<.85;let z=narrow?3.75:camera.aspect<1.25?3.35:2.98;let cpos=new T.Vector3(Math.sin(animTime*.8)*.008*motion,narrow?2.36:2.16,z);let pitch=-.22+lookPitch-(loadAnim?.17*motion:0),yaw=lookYaw;let dir=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));if(loadAnim)cpos.y+=.10*motion;let look=cpos.clone().addScaledVector(dir,6);

 if(opponent){opponent.position.y=1.10+Math.sin(animTime*1.35)*.012*motion;opponent.rotation.y=Math.sin(animTime*.6)*.021*motion;headPivot.rotation.x=Math.sin(animTime*1.23)*.028*motion;headPivot.rotation.z=Math.sin(animTime*.69)*.025*motion;leftArm.a.rotation.x=rightArm.a.rotation.x=0;leftArm.elbow.rotation.x=rightArm.elbow.rotation.x=0;
 if(sceneMode==='enemy'){headPivot.rotation.x=-.10;opponent.rotation.x=.025}else opponent.rotation.x=0;
 if(actorAnim){let t=(now-actorAnim.start)/actorAnim.duration;let v=Math.sin(Math.PI*T.MathUtils.clamp(t,0,1));if(actorAnim.side==='e'){rightArm.a.rotation.x=-.57*v;rightArm.elbow.rotation.x=-.64*v;rightArm.a.rotation.z=-.11*v;headPivot.rotation.x=-.18*v;if(actorAnim.prop){scene.updateMatrixWorld(true);let point=rightArm.h.getWorldPosition(new T.Vector3());point.y+=.15;let grab=T.MathUtils.smoothstep(t,0,.30);actorAnim.prop.position.copy(actorAnim.origin).lerp(point,grab);actorAnim.prop.rotation.set(.24*v,-.2,.26*v);actorAnim.prop.scale.setScalar(1.04);if(['cookie','burger','candy'].includes(actorAnim.id)){actorAnim.prop.position.y+=.22*v;actorAnim.prop.rotation.x+=.6*v}if(actorAnim.id==='hookah')actorAnim.prop.rotation.z=-.12*v;}}if(t>=1){if(actorAnim.prop)effectGroup.remove(actorAnim.prop);actorAnim=null}}
 if(weapon&&!loadAnim){weapon.visible=!(held?.type==='weapon')&&!(shotAnim?.side==='p');weapon.position.set(0,1.16,0);weapon.rotation.set(0,-.12,0);if(enemyAim&&!shotAnim){let t=T.MathUtils.smoothstep(now-enemyAim.start,0,500);rightArm.a.rotation.x=-.5*t;leftArm.a.rotation.x=-.48*t;rightArm.elbow.rotation.x=leftArm.elbow.rotation.x=-.26*t;weapon.position.set(0,1.16+.44*t,-.79*t);weapon.rotation.set(-.10*t,Math.PI*t,.06*t);}}
 if(shotAnim){let t=(now-shotAnim.start)/shotAnim.duration,v=Math.sin(Math.PI*T.MathUtils.clamp(t*1.7,0,1)),hit=Math.max(0,1-Math.abs(t-.45)*5);if(weapon&&shotAnim.side==='e'){let lift=1-T.MathUtils.smoothstep(t,.42,1);weapon.position.y=1.16+.44*lift;weapon.position.z=-.79*lift;weapon.rotation.x=-.10*lift+.20*hit;weapon.rotation.y=Math.PI*lift}if(shotAnim.casing){let ct=T.MathUtils.clamp((t-.12)*1.6,0,1);shotAnim.casing.position.set(.13+ct*.77,1.28+Math.sin(ct*Math.PI)*.44,.15+ct*.31);shotAnim.casing.rotation.set(ct*7,ct*4,ct*6)}if(shotAnim.side==='e'){rightArm.a.rotation.x=-.55*v;rightArm.elbow.rotation.x=-.25*v}if(shotAnim.live){if(shotAnim.light)shotAnim.light.intensity=hit*17;if(shotAnim.pulse){shotAnim.pulse.scale.setScalar(.8+hit*.6);shotAnim.pulse.visible=hit>.08}cpos.x+=Math.sin(t*56)*hit*.045*motion;cpos.y+=Math.sin(t*48)*hit*.025*motion;headPivot.rotation.x+=hit*.14*motion}if(t>=1){enemyAim=null;if(shotAnim.light)effectGroup.remove(shotAnim.light);if(shotAnim.pulse)effectGroup.remove(shotAnim.pulse);if(shotAnim.casing)effectGroup.remove(shotAnim.casing);shotAnim=null}}
 }
 for(let o of itemModels){o.position.copy(o.userData.base);let d=o.userData.interaction;o.visible=!(held?.type==='item'&&held.side===d.side&&held.index===d.index);if(actorAnim?.side==='e'&&actorAnim.source===o)o.visible=false}
 camera.position.lerp(cpos,.16);camera.lookAt(camera.position.clone().addScaledVector(dir,6));camera.updateMatrixWorld(true);updateHeld(now);tickBossReaction(now);updateEquipment(s,!bossReaction);updateObjectFx(now);if(renderer.shadowMap.enabled){const gap=settings.quality==="high"?40:85;if(now-lastShadowAt>gap){renderer.shadowMap.needsUpdate=true;lastShadowAt=now}}renderer.render(scene,camera);frameCount++;
}

// Independently built solid props: worn surfaces, rounded bevels, manufactured details.
function smoothMat(color,rough=.63,metalness=.1){let k='smooth-'+color+'-'+rough+'-'+metalness;return matCache[k]??=new T.MeshStandardMaterial({color,roughness:rough,metalness})}
function makeHand(skin,side){
 let g=group(null),nail=smoothMat(0x9b7364,.72),joint=smoothMat(0x8b5747,.78);
 ell(g,0,0,.035,.092,.052,.113,skin,16,10);ell(g,side*.046,-.024,.018,.052,.038,.071,skin,12,8);
 for(let i=0;i<4;i++){let x=(i-1.5)*.043,L=[.102,.139,.145,.116][i],z=.107;ell(g,x,.006,z,.026,.026,.029,skin,12,8);link(g,[x,0,z],[x,-.017,z+L*.48],.025,.023,skin,12);ell(g,x,-.017,z+L*.48,.023,.024,.024,skin,12,8);link(g,[x,-.017,z+L*.48],[x,-.056,z+L*.82],.022,.019,skin,12);ell(g,x,-.061,z+L*.87,.020,.023,.028,skin,12,8);ell(g,x,-.045,z+L*.88,.013,.006,.018,nail,10,6);link(g,[x-.012,-.003,z+.022],[x+.013,-.003,z+.022],.002,.002,joint,6);}
 link(g,[side*.063,-.012,.00],[side*.12,-.025,.062],.033,.029,skin,12);ell(g,side*.12,-.025,.062,.032,.031,.034,skin,12,8);link(g,[side*.12,-.025,.062],[side*.105,-.061,.12],.027,.023,skin,12);ell(g,side*.105,-.061,.12,.026,.025,.031,skin,12,8);mergeGeometryUnder(g,true);return g
}
function details(id,g){
 const s=smoothMat(0x74716b,.46,.66),br= smoothMat(0x826245,.59,.65),dark=smoothMat(0x242125,.63,.4);
 if(id==='hookah'){for(let y of [.11,.23,.39])ring(g,.034,.006,s,0,y,0,Math.PI/2,0,0,24);for(let n=0;n<12;n++){let a=n*6.283/12;ring(g,.062,.003,br,0,.053+n*.002,0,Math.PI/2,0,a,20)}}
 if(id==='cuffs'){for(let x of [-.125,.125]){for(let j=0;j<9;j++){let a=j*.45;box(g,.012,.008,.015,s,x+Math.cos(a)*.10,.049,Math.sin(a)*.10,0,a,0)}box(g,.048,.009,.05,dark,x,.081,.09)}}
 if(id==='candy'){for(let j=0;j<44;j++){let a=j*6.283/44;box(g,.009,.035,.005,s,Math.cos(a)*.144,.034,Math.sin(a)*.144,0,-a,0)}}
 if(id==='burger'){for(let j=0;j<18;j++){let a=j*2.39,r=.14*Math.sqrt((j+1)/18);ell(g,Math.cos(a)*r,.251-.05*(r/.15),Math.sin(a)*r,.008,.004,.004,br,7,5)}}
 if(id==='doll'){for(let q of [-1,1])for(let j=0;j<3;j++){ell(g,q*(.053+j*.012),.36-j*.026,.025,.034,.038,.045,dark,8,7)}for(let j=0;j<4;j++)ell(g,0,.14+j*.035,.066,.007,.008,.007,br,8,6)}
 if(id==='leyla'){for(let q of [-1,1]){ell(g,q*.04,.26,.178,.009,.011,.007,br,9,7);for(let j=0;j<5;j++)ell(g,q*(.014+j*.009),.207,.202-j*.002,.006,.010,.005,mat(0xb9a68c),7,5)}}
 if(id==='uga'){for(let j=0;j<5;j++)box(g,.012,.19,.005,br,-.065+j*.032,.275,.086);for(let j=0;j<3;j++)ell(g,0,.402+j*.019,-.02,.04,.055,.025,mat(0x485c32),8,5)}
 if(id==='king'){for(let j=0;j<5;j++){let a=j*6.283/5;ell(g,Math.cos(a)*.074,.379,Math.sin(a)*.074,.011,.015,.011,mat(0x733c4b),8,6)}}
 if(id==='helmet'){for(let x of [-.08,.08])for(let j=0;j<3;j++)cyl(g,.008,.008,.007,s,x,.085+j*.016,.15,Math.PI/2,0,0,10)}
 if(id==='gpu'){for(let j=0;j<12;j++)box(g,.014,.025,.008,br,-.15+j*.025,.026,.034)}
 if(id==='slots'){for(let j=0;j<7;j++)box(g,.016,.009,.005,br,-.082+j*.027,.111,.14)}
 if(id==='power'||id==='eject'||id==='med'){for(let j=0;j<5;j++)box(g,.019,.006,.01,s,-.06+j*.03,.08,.17)}
 return g;
}

function buildPropModel(id){
 let g=makePropBase(id),steel=smoothMat(0x777b79,.38,.78),dull=smoothMat(0x373a38,.76,.53),gold=smoothMat(0xac8050,.45,.65),wood=WOOD(),b=BLACK();
 if(id==='lens'){
   // Nested circular brass frame and glass with a smooth, physical-looking rim.
   g.clear();ring(g,.134,.016,gold,0,.043,0,Math.PI/2,0,0,36);ring(g,.145,.009,steel,0,.047,0,Math.PI/2,0,0,36);ring(g,.121,.005,dull,0,.046,0,Math.PI/2,0,0,32);
   cyl(g,.12,.12,.009,new T.MeshPhysicalMaterial({color:0xb0ccce,transparent:true,opacity:.32,roughness:.08,metalness:.1,clearcoat:1,depthWrite:false}),0,.043,0,0,0,0,36);
   link(g,[0,.044,.136],[0,.044,.190],.030,.025,gold,16);link(g,[0,.044,.188],[0,.045,.340],.029,.025,wood,14);ring(g,.028,.007,steel,0,.044,.329,0,0,0,18);for(let z of [.205,.227,.249,.271,.293])ring(g,.026,.003,dull,0,.044,z,0,0,0,18);
 }else if(id==='med'){for(let x of [-.119,.119]){bevel(g,.037,.06,.034,.007,steel,x,.096,.119);screw(g,x,.127,.136,Math.PI/2)}box(g,.298,.012,.22,dull,0,.121,0);bevel(g,.19,.018,.04,.006,gold,0,.15,-.015)}
 else if(id==='power'){for(let x of [-.107,.107])for(let z of [-.13,.13])cyl(g,.014,.014,.013,steel,x,.143,z,0,0,0,10);for(let i=0;i<4;i++)box(g,.018,.016,.06,dull,-.078+i*.052,.142,-.10);cable(g,[[-.09,.12,-.135],[-.17,.145,-.12],[-.17,.17,.08],[-.09,.17,.105]],0x26202a,.012)}
 else if(id==='eject'){for(let x of [-.102,.102])for(let z of [-.13,.13])cyl(g,.016,.016,.01,steel,x,.137,z,0,0,0,10);for(let i=0;i<5;i++)box(g,.16,.012,.012,dull,0,.025,-.11+i*.045);ring(g,.047,.009,steel,0,.23,.015,Math.PI/2,0,0,20)}
 else if(id==='cuffs'){for(let x of [-.125,.125]){ring(g,.104,.007,steel,x,.075,0,Math.PI/2,0,0,24);cyl(g,.018,.018,.014,b,x,.073,.097,0,0,0,12)}}
 else if(id==='gpu'){for(let x of [-.125,0,.125]){ring(g,.059,.004,steel,x,.096,.046,0,0,0,24);cyl(g,.012,.012,.009,gold,x,.096,.055,Math.PI/2,0,0,12)}for(let i=0;i<16;i++)box(g,.007,.13,.012,dull,-.16+i*.021,.095,-.031)}
 else if(id==='bag'){for(let j=0;j<7;j++)for(let x of [-.105,.105])box(g,.008,.012,.008,gold,x,.07+j*.035,.124);bevel(g,.13,.075,.025,.008,leatherMat(),0,.105,.12);for(let i=0;i<6;i++)box(g,.014,.005,.01,gold,-.056+.022*i,.141,.138)}
 else if(id==='helmet'){ring(g,.146,.008,steel,0,.059,0,Math.PI/2,0,0,26);for(let x of [-.102,.102])cyl(g,.016,.016,.012,steel,x,.071,.151,Math.PI/2,0,0,12)}
 else if(id==='slots'){for(let x of [-.078,0,.078])cyl(g,.016,.016,.012,gold,x,.075,.121,Math.PI/2);bevel(g,.178,.035,.024,.009,dull,0,.047,.121)}
 else if(id==='cookie'){for(let i=0;i<22;i++){let a=i*2.399,r=.14*Math.sqrt(i/22);ell(g,Math.cos(a)*r,.052,Math.sin(a)*r,.010,.006,.012,smoothMat(i%2?0x69402c:0xd9a45b,.95),7,5)}}
 return details(id,g);
}
function buildWeaponModel(kind){
 let g=makeWeaponBase(kind),steel=smoothMat(0x50545a,.4,.72),black=smoothMat(0x22252a,.67,.55),brass=smoothMat(0xa98250,.4,.65);
 if(kind==='cannon'){
  let blue=smoothMat(0x354763,.6,.35);for(let z of [-.30,.32])ring(g,.195,.015,brass,0,.29,z,0,0,0,24);for(let x of [-.30,.30]){cyl(g,.133,.133,.012,black,x+(x>0?.043:-.043),.15,-.19,0,0,Math.PI/2,24);for(let j=0;j<8;j++){let a=j*Math.PI/4;cyl(g,.014,.014,.013,brass,x+(x>0?.055:-.055),.15+Math.cos(a)*.10,-.19+Math.sin(a)*.10,0,0,Math.PI/2,10)}}bevel(g,.21,.036,.13,.01,blue,0,.482,.065);
 }else{
   // Surface detailing is decorative; this is a fictional tabletop score-device prop.
   for(let side of [-1,1]){for(let z of [-.02,.16,.30])cyl(g,.022,.022,.011,steel,side*.105,.138,z,0,0,Math.PI/2,12);bevel(g,.025,.066,.31,.008,black,side*.094,.134,.10);for(let j=0;j<9;j++)box(g,.013,.034,.014,steel,side*.11,.135,.04+j*.027);bevel(g,.021,.027,.41,.007,steel,side*.074,.198,-.13)}
   for(let j=0;j<6;j++)box(g,.14,.012,.017,black,0,.207,-.05+j*.035);
   bevel(g,.184,.146,.055,.014,black,0,.115,.875);ring(g,.047,.008,steel,0,.17,-.87,0,0,0,22);ring(g,.058,.006,steel,0,.17,-1.012,0,0,0,22);
   if(kind==='rifle'){for(let i=0;i<5;i++)bevel(g,.025,.095,.07,.009,black,.16,.13-.017*i,-.04-.041*i);bevel(g,.11,.08,.105,.014,steel,0,.241,.15);}
   else{for(let j=0;j<6;j++)bevel(g,.21,.022,.019,.005,black,0,.147,-.53+j*.065);bevel(g,.11,.04,.11,.01,brass,0,.215,-.04);}
 }
 let finish=smoothMat(0x4c4946,.44,.74),wood=smoothMat(0x52382a,.65,.1);
 if(kind==='shotgun'){
  // Rounded faceted decorative body, stock and grip finishing; purely fictional game prop.
  ell(g,0,.094,.60,.095,.082,.25,WOOD(),20,11);
  for(let n=0;n<16;n++){let z=.39+n*.026;box(g,.145,.004,.007,wood,0,.171,z)}
  for(let q of [-1,1]){bevel(g,.014,.105,.32,.005,finish,q*.099,.13,.132);for(let j=0;j<6;j++)cyl(g,.009,.009,.006,finish,q*.109,.12,.02+j*.045,0,0,Math.PI/2,12)}
  ring(g,.061,.008,finish,0,.14,-1.053,0,0,0,32);
 }else if(kind==='rifle'){for(let j=0;j<12;j++)box(g,.012,.035,.012,finish,.121,.156,-.47+j*.025)}
 else{for(let j=0;j<12;j++){let a=j*6.283/12;ell(g,Math.cos(a)*.19,.29+Math.sin(a)*.19,-.32,.01,.01,.012,finish,8,6)}}

 return g
}


function makeProp(id){if(!propTemplates[id]){let g=buildPropModel(id);mergeGeometryUnder(g,true);propTemplates[id]=g}return duplicateTemplate(propTemplates[id])}
function makeWeapon(kind){if(!weaponTemplates[kind]){let g=buildWeaponModel(kind);mergeGeometryUnder(g,true);weaponTemplates[kind]=g}return duplicateTemplate(weaponTemplates[kind])}

// View rig: the same three-dimensional model is picked up into a camera-space grip.
let enemyAim=null;function prepareEnemyShot(target){enemyAim={start:performance.now(),target}}
let viewRig=null,held=null,lookYaw=0,lookPitch=0,drag=null,viewKeys=new Set();
function resetLook(){lookYaw=lookPitch=0}
function changeLook(x,y){lookYaw=T.MathUtils.clamp(lookYaw-x*.005,-1.24,1.24);lookPitch=T.MathUtils.clamp(lookPitch-y*.004,-.70,.57)}
function setupLook(){let el=$('viewport');el.style.cursor='grab';
 el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('pointerdown',e=>{if(mode!=='play')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:e.button===2};try{el.setPointerCapture(e.pointerId)}catch{}});
 el.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;if(drag.moved){changeLook(dx,dy);$('hoverlabel').hidden=true;el.style.cursor='grabbing';return}}pickMove(e)});
 el.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;let moved=drag.moved;drag=null;try{el.releasePointerCapture(e.pointerId)}catch{}if(!moved)pickClick(e);el.style.cursor='grab'});
 el.addEventListener('pointercancel',()=>{drag=null;el.style.cursor='grab'});el.addEventListener('pointerleave',()=>{if(!drag){hoverObject=null;$('hoverlabel').hidden=true}});
 window.addEventListener('keydown',e=>{if(mode!=='play')return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();changeLook(e.key==='ArrowLeft'?-18:e.key==='ArrowRight'?18:0,e.key==='ArrowUp'?-18:e.key==='ArrowDown'?18:0)}if(e.key.toLowerCase()==='r')resetLook()});
}
function setupViewRig(){viewRig=group(camera);let light=new T.PointLight(0xffdfbc,.36,2,1.5);light.position.set(-.3,.42,-.22);viewRig.add(light);}
function modelInGrip(type,id,source,side='p',index=-1){
 if(!viewRig||!camera)return;
 dropHeld(true);let rig=group(viewRig),obj=type==='weapon'?makeWeapon(id):makeProp(id);obj.updateMatrixWorld(true);let b=new T.Box3().setFromObject(obj),dim=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());obj.position.sub(center);let scale=type==='weapon'?.67/Math.max(dim.x,dim.z):.24/Math.max(dim.x,dim.y,dim.z);obj.scale.multiplyScalar(scale);obj.position.multiplyScalar(scale);rig.add(obj);
 let skin=smoothMat(0xb58062,.83),sleeve=mat(0x28272a,.97,0,'wall'),hand=makeHand(skin,1);hand.scale.setScalar(.78);hand.position.set(.107,-.038,.105);hand.rotation.set(.12,Math.PI+.25,-.40);rig.add(hand);let cuff=group(hand,0,0,-.21);ell(cuff,0,0,-.05,.10,.079,.18,sleeve,14,9);
 let lhand=null;if(type==='weapon'){lhand=makeHand(skin,-1);lhand.scale.setScalar(.68);lhand.position.set(-.095,-.06,-.10);lhand.rotation.set(.1,Math.PI-.35,.4);rig.add(lhand);ell(lhand,0,0,-.17,.106,.08,.19,sleeve,12,8);}
 if(type==='item'){hand.position.set(.065,-.058,.09);hand.rotation.set(-.4,Math.PI+.50,-.5)}
 rig.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 camera.updateMatrixWorld(true);let start=source?camera.worldToLocal(new T.Box3().setFromObject(source).getCenter(new T.Vector3())):new T.Vector3(.05,-.65,-1.25);if(start.z>-.3)start.set(.1,-.60,-1);
 let end=type==='weapon'?new T.Vector3(.175,-.165,-.81):new T.Vector3(.20,-.13,-.65);
 let rot=type==='weapon'?new T.Euler(-.08,-.14,-.07):new T.Euler(.8,-.35,.20);
 if(id==='lens'){rot.set(Math.PI*.5,-.05,.05);hand.scale.setScalar(.60);hand.position.set(.085,-.020,.105);hand.rotation.set(-.10,-Math.PI/2,.12)}
 rig.position.copy(start);rig.rotation.copy(rot);rig.scale.setScalar(.62);
 held={rig,obj,hand,lhand,type,id,side,index,source,start,end,rot,started:performance.now(),phase:'pick'};if(source)source.visible=false;
}
function holdWeapon(){if(held?.type==='weapon')return;modelInGrip('weapon',weaponKind,weapon)}
function holdItem(index){let source=itemModels.find(o=>o.userData.interaction.side==='p'&&o.userData.interaction.index===index);if(source)modelInGrip('item',source.userData.interaction.id,source,'p',index)}
function dropHeld(immediate=false){if(!held)return;if(immediate){if(held.source)held.source.visible=true;viewRig?.remove(held.rig);held=null;return}held.phase='return';held.started=performance.now();held.start=held.rig.position.clone()}
function useHeld(id){if(!held||held.id!==id)return;held.phase='use';held.started=performance.now();held.start=held.rig.position.clone();
 let fxg=group(held.rig);held.detail=fxg;
 if(id==='lens'){let hot=s?.queue?.[0]===1;let cc=hot?0xe45a43:0x92a6b0;let token=group(fxg,0,.025,.024);cyl(token,.022,.022,.094,smoothMat(cc,.43,.3),0,0,0,0,0,0,20);cyl(token,.023,.023,.022,BRASS(),0,-.045,0,0,0,0,20);ring(token,.025,.005,glow(cc,.9),0,.05,0,Math.PI/2,0,0,16);if(id==='lens'){token.position.set(0,.024,-.064);token.rotation.x=Math.PI/2}held.token=token;}
 else if(id==='med'){let green=glow(0xb6df9e,.9);box(fxg,.028,.092,.008,green,0,.13,.025);box(fxg,.092,.028,.008,green,0,.13,.026)}
 else if(id==='power'){box(fxg,.07,.028,.045,glow(0xa65231,.7),0,.12,.02)}
 else if(id==='cuffs'){/* physical cuffs remain visible on wrists after use */}
 fxg.visible=false;
}
function aimHeld(target){holdWeapon();if(held){held.phase='aim';held.started=performance.now();held.start=held.rig.position.clone();held.target=target}}
function recoilHeld(){if(held){held.phase='fire';held.started=performance.now();held.start=held.rig.position.clone()}}
function updateHeld(now){if(!held)return;let h=held,dt=(now-h.started),cl=T.MathUtils.clamp,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
 if(h.phase==='pick'){let t=sm(dt/330);h.rig.position.copy(h.start).lerp(h.end,t);h.rig.scale.setScalar(.65+.35*t);if(t>=1)h.phase='hold'}
 else if(h.phase==='hold'){h.rig.position.copy(h.end);if(settings.motion)h.rig.position.y+=Math.sin(animTime*2)*.003}
 else if(h.phase==='return'){let t=sm(dt/260),dest=h.source?camera.worldToLocal(new T.Box3().setFromObject(h.source).getCenter(new T.Vector3())):new T.Vector3(.1,-.6,-1.2);h.rig.position.copy(h.start).lerp(dest,t);h.rig.scale.setScalar(1-.38*t);if(t>=1)dropHeld(true)}
 else if(h.phase==='use'){let v=Math.sin(Math.PI*cl(dt/900,0,1));h.rig.position.copy(h.start);h.rig.position.y+=.18*v;h.rig.position.x-=.19*v;h.rig.position.z+=.15*v;h.rig.rotation.set(h.rot.x+.35*v,h.rot.y+.35*v,h.rot.z-.4*v);if(h.id==='lens'){h.rig.position.set(.20-.20*v,-.13+.14*v,-.65+.24*v);h.rig.rotation.set(Math.PI/2,0,0)}else if(h.id==='med'){h.rig.rotation.set(.22,-.12,-.16);h.rig.position.y+=.05*v}else if(h.id==='cuffs'){h.rig.rotation.y+=v*1.1}else if(h.id==='power'){h.rig.rotation.x-=.8*v;h.rig.position.z-=.16*v}else if(h.id==='eject'){h.rig.rotation.z+=.6*v}
 if(h.detail){h.detail.visible=dt>240&&dt<810;if(h.token&&h.id==='eject'){h.token.position.x=.17*cl((dt-260)/400,0,1);h.token.position.y=.12*Math.sin(Math.PI*cl((dt-260)/400,0,1));h.token.rotation.z=dt*.005}}
 if(dt>900){viewRig.remove(h.rig);held=null}}
 else if(h.phase==='aim'||h.phase==='fire'){let t=sm(dt/300),target=targetModels[h.target==='p'?0:1],pos=target?camera.worldToLocal(target.getWorldPosition(new T.Vector3())):new T.Vector3(0,-.2,-2);let angle=Math.atan2(-pos.x,-pos.z);h.rig.position.copy(h.end);h.rig.position.x+=Math.sign(pos.x)*.10;h.rig.rotation.set(Math.atan2(pos.y,Math.hypot(pos.x,pos.z))*.80,angle*.78,-.04);h.rig.scale.setScalar(1);if(h.phase==='fire'){let k=Math.exp(-dt/105);h.rig.position.z+=.12*k;h.rig.rotation.x+=.14*k;h.rig.position.y+=.04*k;if(dt>=650)dropHeld(false)}}
}

const game=$('game'),panel=$('panel'),overlay=$('overlay');
const defaults={master:.85,music:.52,effects:.75,quality:'medium',brightness:1.04,motion:true,grain:true,tooltip:true,shortcuts:false};
let settings={...defaults};try{Object.assign(settings,JSON.parse(localStorage.getItem('141-v4-settings')||'{}'))}catch{}
let s=null,busy=false,armed=false,selected=-1,epoch=0,mode='menu',hard=false,demo=false,returnPage='menu',checkpoint=null,menuPaused=false;
try{checkpoint=JSON.parse(localStorage.getItem('141-v4-checkpoint')||'null')}catch{}
let musicCtx,musicGain,musicSource,audioStarting=false,musicFallback=null;
const sounds={};for(let id of ['shot','click','load','item','door']){if(ASSETS.audio[id]){let a=new Audio(ASSETS.audio[id]);a.preload='auto';sounds[id]=a;}}
function volumes(){if(musicGain)musicGain.gain.setTargetAtTime(settings.master*settings.music,musicCtx.currentTime,.08);if(musicFallback)musicFallback.volume=settings.master*settings.music;for(let a of Object.values(sounds))a.volume=settings.master*settings.effects}
async function startMusic(){if(audioStarting||musicSource||musicFallback){try{if(musicCtx?.state==='suspended')await musicCtx.resume();if(musicFallback?.paused)await musicFallback.play()}catch{}return}audioStarting=true;try{let AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('audio context unavailable');musicCtx=new AC();await musicCtx.resume();musicGain=musicCtx.createGain();musicGain.gain.value=settings.master*settings.music;musicGain.connect(musicCtx.destination);let bytes=await(await fetch(ASSETS.music)).arrayBuffer();let buffer=await musicCtx.decodeAudioData(bytes);musicSource=musicCtx.createBufferSource();musicSource.buffer=buffer;musicSource.loop=true;musicSource.connect(musicGain);musicSource.start()}catch(e){try{musicFallback=new Audio(ASSETS.music);musicFallback.loop=true;musicFallback.volume=settings.master*settings.music;await musicFallback.play()}catch{}}finally{audioStarting=false}}
function sound(id){if(!settings.effects||!settings.master)return;let a=sounds[id];if(a)try{a.currentTime=0;a.playbackRate=id==='shot'&&s?(ROOMDATA[s.stage].weapon==='cannon'?.75:ROOMDATA[s.stage].weapon==='rifle'?1.22:1):1;a.volume=settings.master*settings.effects;a.play().catch(()=>{})}catch{}}
document.addEventListener('pointerdown',()=>{startMusic()},{once:true});
function saveSettings(){try{localStorage.setItem('141-v4-settings',JSON.stringify(settings))}catch{}volumes();applyGraphics();game.classList.toggle('show-shortcuts',settings.shortcuts)}
function delay(fn,ms){let e=epoch;setTimeout(()=>{if(e===epoch)fn()},ms)}
const heartSvg=on=>'<svg class="heart'+(on?'':' off')+'" viewBox="0 0 14 13" aria-hidden="true"><path d="M1 1h4v2h4V1h4v2h1v4h-2v2h-2v2H8v2H6v-2H4V9H2V7H0V3h1z"/></svg>';
function log(msg){$('log').textContent=msg}
function active(){return mode==='play'&&!busy&&s&&!s.winner&&s.turn==='p'}
function render(){if(!s)return;game.classList.toggle('show-shortcuts',settings.shortcuts);game.classList.toggle('armed',armed);game.classList.toggle('busy',busy);let p=s.actor.p,e=s.actor.e,c=CHAR[s.stage],ready=active(),rd=ROOMDATA[s.stage];
 if(renderer)syncScene(s);
 $('room-label').textContent=String(s.stage+1).padStart(2,'0')+' / 05 · '+rd.sub.toUpperCase();$('progress').innerHTML=CHAR.map((x,j)=>'<i title="'+x.title+'" class="'+(j<s.stage?'done':j===s.stage?'current':'')+'"></i>').join('');
 let hp=(a,n)=>'<h3><span>'+n+'</span><span>'+a.hp+'/'+a.max+'</span></h3><div class="hearts">'+Array.from({length:a.max},(_,i)=>heartSvg(i<a.hp)).join('')+'</div><div class="status">'+[a.shield?'ЩИТ '+a.shield:'',a.boost?'×2':'',a.block?'БЛОК':''].filter(Boolean).join(' · ')+'</div>';$('health').innerHTML=hp(p,'ИГРОК')+hp(e,c.name);
 let pair=s.hard?{hot:s.initialCounts[0],blank:s.initialCounts[1]}:counts(s);$('counts').innerHTML='<span class="red"><i class="shell"></i>'+pair.hot+'</span><span class="grey"><i class="shell blank"></i>'+pair.blank+'</span>';$('charge-sub').textContent=(s.hard?'Начальный расклад':'Осталось')+' · '+s.queue.length+' шт. · №'+s.cycle;
 let known=p.know.slice(0,2).map((v,i)=>v===null||v===undefined?'':(i+1)+': '+(v?'БОЕВОЙ':'ХОЛОСТОЙ')).filter(Boolean);$('known').textContent=known.length?known.join(' / '):'Порядок скрыт';$('history').innerHTML=s.history.slice(-12).map(h=>'<i class="shell '+(h.v?'':'blank')+'" title="'+(h.kind==='eject'?'Извлечён':'Использован')+' '+(h.v?'боевой':'холостой')+'"></i>').join('');
 $('turn').textContent=s.winner?(s.winner==='p'?'ПОБЕДА':'ПОРАЖЕНИЕ'):busy?(s.turn==='p'?'ОЖИДАЙТЕ':'ХОД · '+c.name):(s.turn==='p'?'ВАШ ХОД':'ХОД · '+c.name);$('turn').classList.toggle('enemy',s.turn==='e');
 $('items').innerHTML=p.inv.length?p.inv.map((id,i)=>'<button class="itemchip'+(selected===i?' chosen':'')+'" data-item="'+i+'" '+(!ready?'disabled':'')+' title="'+ITEMS[id].desc+'"><i>'+String(i+1).padStart(2,'0')+'</i><span>'+ITEMS[id].name+'</span></button>').join(''):'<span class="small">ПРЕДМЕТОВ НЕТ</span>';
 $('weapon').disabled=!ready||!s.queue.length;$('weapon').textContent=armed&&ready?'ВЫБЕРИТЕ МИШЕНЬ':(rd.label==='ПУШКА'?'ВЗЯТЬ ПУШКУ':'ВЗЯТЬ '+rd.label);for(let id of ['self','rival']){$(id).disabled=!ready||!armed;$(id).classList.toggle('target-active',ready&&armed)}sceneMode=s.turn==='e'?'enemy':'idle';
}
function closeHint(keep=false){if(!keep&&held?.type==='item')dropHeld();selected=-1;$('hint').hidden=true;$('hint').innerHTML='';chosenObject=null}
function inspect(i,enemy=false){if(!active())return;let a=s.actor[enemy?'e':'p'],id=a.inv[i];if(!id)return;let d=ITEMS[id];if(!enemy&&selected===i){closeHint();render();return}if(armed){armed=false;dropHeld(true)}if(!enemy)holdItem(i);selected=enemy?-1:i;let use=usable(s,'p',i)&&!enemy;$('hint').innerHTML='<b>'+d.name+(enemy?' · соперник':'')+'</b><p>'+d.desc+'</p><div class="hintfooter"><button class="btn" id="close-hint">УБРАТЬ</button>'+(enemy?'':'<button class="btn primary" id="use-item" '+(use?'':'disabled')+'>'+(use?'ПРИМЕНИТЬ':'НЕДОСТУПНО')+'</button>')+'</div>';$('hint').hidden=false;$('close-hint').onclick=()=>{closeHint();render()};if(!enemy)$('use-item').onclick=()=>playerItem(i);chosen(enemy?'e':'p',i);render()}
function cinematic(title,body='',description=''){$('cinema-body').innerHTML='<div class="cinema-title">'+title+'</div>'+body+(description?'<div class="cinema-text">'+description+'</div>':'');$('cinema').classList.add('show')}
function hideCinema(){$('cinema').classList.remove('show')}
function fx(name){if(!settings.motion)return;let el=$('flash');el.className='flash';void el.offsetWidth;el.classList.add(name);delay(()=>{el.className='flash'},600)}
function setModal(body,m){dropHeld(true);mode=m;overlay.hidden=false;panel.innerHTML=body;closeHint();armed=false;$('hoverlabel').hidden=true;render()}
function hideModal(){overlay.hidden=true;mode='play';render()}
function menuMarkup(paused=false){return '<div class="eyebrow">3D • ТАКТИЧЕСКИЙ ХОРРОР</div><h1>ОТДЕЛЕНИЕ<br>141</h1><div class="small" style="letter-spacing:.15em">ПОСЛЕДНИЙ СТОЛ · 6.0</div><p>Пять закрытых комнат. Пять хозяев. Победите каждого за игровым столом и откройте последний замок.</p><div class="section">СЛОЖНОСТЬ</div><div class="row"><button id="normal" class="btn '+(!hard?'selected':'')+'">ОБЫЧНАЯ</button><button id="hard" class="btn '+(hard?'selected':'')+'">ХАРДКОР</button></div><div class="row">'+(paused?'<button id="resume" class="btn primary">ПРОДОЛЖИТЬ</button><button id="start" class="btn">НОВАЯ ИГРА</button>':'<button id="start" class="btn primary">НАЧАТЬ ПОБЕГ</button>')+(checkpoint&&!paused?'<button id="continue" class="btn">КОНТРОЛЬНАЯ ТОЧКА</button>':'')+'<button id="settings-menu" class="btn">НАСТРОЙКИ</button><button id="rules" class="btn">ПРАВИЛА</button></div><div class="section">ВЫБОР СОПЕРНИКА · ДЕМО</div><div class="roster">'+CHAR.map((c,i)=>'<button data-stage="'+i+'"><img src="'+ASSETS[c.id]+'" alt=""><b>'+String(i+1).padStart(2,'0')+' '+c.name+'</b><small>'+ROOMDATA[i].label+'</small></button>').join('')+'</div>'}
function showMenu(pause=false){if(pause&&busy){log('Дождитесь окончания действия.');return}menuPaused=pause;setModal(menuMarkup(pause),'menu');$('normal').onclick=()=>{hard=false;showMenu(pause)};$('hard').onclick=()=>{hard=true;showMenu(pause)};$('start').onclick=()=>start(0,false);if($('resume'))$('resume').onclick=()=>{hard=s.hard;hideModal();route()};if($('continue'))$('continue').onclick=()=>{hard=!!checkpoint.hard;start(checkpoint.stage,false)};$('settings-menu').onclick=()=>settingsPage('menu');$('rules').onclick=()=>rules('menu');panel.querySelectorAll('[data-stage]').forEach(x=>x.onclick=()=>start(+x.dataset.stage,true))}
function rules(back='play'){if(mode==='play'&&busy){log('Дождитесь окончания действия.');return}setModal('<div class="eyebrow">КАК ИГРАТЬ</div><h2>Правила стола</h2><ul><li>В начале загрузки видны боевые (красные) и холостые (серые) патроны. Порядок случайный и скрытый.</li><li>Перетаскивайте мышью по сцене, чтобы осмотреть комнату. Нажмите на оружие, поднимите его, затем выберите игровую мишень. Боевой отнимает сердце у выбранной стороны. Холостой по своей мишени сохраняет ход.</li><li>Лупа показывает первый патрон, усилитель даёт ×2 урон, наручники блокируют следующий ход, аптечка восстанавливает сердце, экстрактор убирает первый патрон.</li><li>Предметы соперников уникальны и не попадают к игроку. Нажмите на них на столе, чтобы прочитать описание. Свои предметы можно поднять и использовать клавишей F.</li><li>После победы открывается следующая комната. Сердца и инвентарь обновляются. В хардкоре нужно запоминать расклад самостоятельно.</li><li>Выстрелы воздействуют только на условные игровые мишени.</li></ul><div class="row"><button id="back" class="btn primary">НАЗАД</button></div>','rules');$('back').onclick=()=>back==='menu'?showMenu(menuPaused):(hideModal(),route())}
function settingsPage(back='play'){if(mode==='play'&&busy){log('Дождитесь окончания действия.');return}returnPage=back;let sliders=[['master','Общая громкость','Все звуки'],['music','Музыка','Фоновый трек'],['effects','Эффекты','Выстрелы и предметы'],['brightness','Яркость','Экспозиция сцены']];setModal('<div class="eyebrow">ПАРАМЕТРЫ</div><h2>Настройки</h2><div class="section">ЗВУК И ИЗОБРАЖЕНИЕ</div>'+sliders.map(([key,title,desc])=>'<div class="field"><label for="cfg-'+key+'">'+title+'<small>'+desc+'</small></label><div><input id="cfg-'+key+'" type="range" min="'+(key==='brightness'?.65:0)+'" max="'+(key==='brightness'?1.65:1)+'" step=".01" value="'+settings[key]+'"><div class="val" id="val-'+key+'">'+Math.round(settings[key]*100)+'%</div></div></div>').join('')+'<div class="field"><label for="cfg-quality">Качество 3D<small>Тени и разрешение рендера</small></label><select id="cfg-quality"><option value="low">Низкое</option><option value="medium">Среднее</option><option value="high">Высокое</option></select></div>'+[['motion','Движение камеры','Тряска и вспышки'],['grain','Зерно','Ретро-эффект'],['tooltip','Подсказки','Название при наведении'],['shortcuts','Панель быстрого доступа','Дополнительные кнопки предметов']].map(([key,title,desc])=>'<div class="field"><label for="cfg-'+key+'">'+title+'<small>'+desc+'</small></label><input id="cfg-'+key+'" type="checkbox" '+(settings[key]?'checked':'')+'></div>').join('')+'<div class="row"><button id="cfg-full" class="btn">ПОЛНЫЙ ЭКРАН</button><button id="cfg-reset" class="btn">СБРОСИТЬ</button><button id="back" class="btn primary">НАЗАД</button></div><div class="small">Настройки автоматически сохраняются в браузере.</div>','settings');
 sliders.forEach(([key])=>{$('cfg-'+key).oninput=e=>{settings[key]=+e.target.value;$('val-'+key).textContent=Math.round(settings[key]*100)+'%';saveSettings()}});$('cfg-quality').value=settings.quality;$('cfg-quality').onchange=e=>{settings.quality=e.target.value;saveSettings()};for(let key of ['motion','grain','tooltip','shortcuts'])$('cfg-'+key).onchange=e=>{settings[key]=e.target.checked;saveSettings()};$('cfg-full').onclick=()=>{try{if(!document.fullscreenElement)game.requestFullscreen().catch(()=>{});else document.exitFullscreen().catch(()=>{})}catch{}};$('cfg-reset').onclick=()=>{settings={...defaults};saveSettings();settingsPage(back)};$('back').onclick=()=>back==='menu'?showMenu(menuPaused):(hideModal(),route())}
function start(stage,isDemo=false){epoch++;cleanAnim();hideCinema();closeHint();demo=isDemo;s=initial(stage,hard,null);busy=true;armed=false;hideModal();if(!demo){checkpoint={stage,hard};try{localStorage.setItem('141-v4-checkpoint',JSON.stringify(checkpoint))}catch{}}
 log(CHAR[stage].line);startMusic();sound('door');render();cinematic('КОМНАТА '+(stage+1)+' / 5','<div class="cinema-text" style="font-size:27px">'+CHAR[stage].name+'</div>',ROOMDATA[stage].sub+' · '+ROOMDATA[stage].label);delay(()=>{hideCinema();loadRound()},950)}
function loadRound(){if(s.winner)return finish();busy=true;armed=false;dropHeld(true);closeHint();const {hot,blank}=replenish(s);render();log('Запомните расклад. Порядок будет скрыт.');sound('load');chargeDisplay(hot,blank);let types=[...Array(hot).fill(1),...Array(blank).fill(0)];cinematic('НОВАЯ ЗАГРУЗКА · '+s.cycle,'<div class="cinema-shells">'+types.map((v,i)=>'<i class="shell '+(v?'':'blank')+'" style="--i:'+i+'"></i>').join('')+'</div>',hot+' боевых · '+blank+' холостых');delay(()=>{hideCinema();finishCharge();sound('click');busy=false;log('Порядок патронов скрыт.');route()},1800)}
function route(){if(mode!=='play')return;if(s.winner){finish();return}if(!s.queue.length){loadRound();return}armed=false;dropHeld(true);busy=false;render();if(s.turn==='e'){busy=true;render();delay(()=>enemyTurn(0),560)}else render()}
function playerItem(i){if(!active()||!usable(s,'p',i))return;if(held?.type!=='item'||held.index!==i)holdItem(i);busy=true;armed=false;closeHint(true);let id=s.actor.p.inv[i];log('Используем: '+ITEMS[id].name);animateItem('p',id,i);sound('item');render();delay(()=>{let r=item(s,'p',i);if(!r){busy=false;route();return}let fxms=typeof objectFx==='function'?objectFx('p',r):0;dropHeld(true);render();log(ITEMS[r.id].name+' · '+r.msg);let done=()=>{if(r.empty)loadRound();else{busy=false;render()}};if(fxms)delay(done,fxms);else done()},980)}
function enemyTurn(used){if(mode!=='play'||s.winner)return;let i=aiItem(s,'e',Math.random,used);if(i>=0&&usable(s,'e',i)){let id=s.actor.e.inv[i];log(CHAR[s.stage].name+' берёт '+ITEMS[id].name);animateItem('e',id,i);sound('item');delay(()=>{let r=item(s,'e',i);if(r){if(typeof objectFx==='function')objectFx('e',r);render();log(CHAR[s.stage].name+' · '+ITEMS[id].name+'. '+r.msg)}if(r?.empty)loadRound();else delay(()=>enemyTurn(used+1),390)},1200);return}actShot('e',aiTarget(s,'e'))}
function arm(){if(!active())return;closeHint();armed=!armed;if(armed)holdWeapon();else dropHeld();sound('click');log(armed?'Выберите свою или чужую мишень на столе.':'Выберите предмет или оружие.');render()}
function actShot(a,target){if(mode!=='play'||s.winner||s.turn!==a||!s.queue.length)return;if(a==='p'&&!active())return;busy=true;armed=false;closeHint(true);if(a==='p')aimHeld(target);else prepareEnemyShot(target);render();log((a==='p'?'Вы':CHAR[s.stage].name)+' → '+(target===a?'своя мишень':'мишень соперника'));sound('click');delay(()=>{let r=shot(s,a,target);if(r?.skipped&&typeof blockVisualHold!=='undefined')blockVisualHold=other(a);if(!r){busy=false;route();return}if(a==='p')recoilHeld();animateShot(a,target,r.v);let text=r.v?'БОЕВОЙ · '+(r.loss?'−'+r.loss+' ♥':'ЗАЩИТА'):'ХОЛОСТОЙ';if(r.kept)text+=' · ход сохранён';if(r.skipped)text+=' · ход соперника пропущен';log(text);sound(r.v?'shot':'click');if(r.v)fx(r.target==='p'&&r.loss?'damage':'live');render();delay(()=>{if(typeof blockVisualHold!=='undefined')blockVisualHold=null;dropHeld(true);let ms=typeof beginBossReaction==='function'?beginBossReaction(s.stage,r):0;let next=()=>{if(typeof clearBossReaction==='function')clearBossReaction();busy=false;if(r.winner)finish();else if(r.empty)loadRound();else route()};if(ms>0)delay(next,ms+60);else next()},950)},a==='p'?470:650)}
function finish(){if(!s||!s.winner)return;busy=false;armed=false;closeHint();render();sound('door');let c=CHAR[s.stage];
 if(s.winner==='e'){setModal('<div class="eyebrow">КОМНАТА '+(s.stage+1)+'</div><h2>Побег сорван</h2><p>'+c.name+' победил. Можно попробовать с начала этой комнаты.</p><div class="row"><button id="retry" class="btn primary">ПОВТОРИТЬ</button><button id="home" class="btn">МЕНЮ</button></div>','loss');$('retry').onclick=()=>start(s.stage,demo);$('home').onclick=()=>showMenu(false);return}
 if(demo||s.stage===4){if(!demo){checkpoint=null;try{localStorage.removeItem('141-v4-checkpoint')}catch{}}setModal('<div class="eyebrow">'+(demo?'ДУЭЛЬ ЗАКОНЧЕНА':'ВСЕ ПЯТЬ ЗАМКОВ ОТКРЫТЫ')+'</div><h2>'+(demo?'Соперник побеждён':'ВЫ НА СВОБОДЕ')+'</h2><p>'+c.win+'</p><div class="row"><button id="home" class="btn primary">В МЕНЮ</button></div>','win');$('home').onclick=()=>showMenu(false);return}
 setModal('<div class="eyebrow">ЗАМОК '+(s.stage+1)+' ОТКРЫТ</div><h2>'+c.name+' побеждён</h2><p>'+c.win+' В следующей комнате вы получите только стандартные игровые предметы.</p><div class="row"><button id="next" class="btn primary">СЛЕДУЮЩАЯ КОМНАТА → '+CHAR[s.stage+1].name+'</button></div>','win');$('next').onclick=()=>start(s.stage+1,false)}
$('look-reset').onclick=resetLook;$('items').onclick=e=>{let b=e.target.closest('[data-item]');if(b)inspect(+b.dataset.item)};$('weapon').onclick=arm;$('self').onclick=()=>{if(armed)actShot('p','p')};$('rival').onclick=()=>{if(armed)actShot('p','e')};$('menu').onclick=()=>{if(mode==='play')showMenu(true);else if(mode==='settings'||mode==='rules')showMenu(!!s&&!s.winner)};$('help').onclick=()=>{if(mode==='play')rules('play');else if(mode==='menu')rules('menu')};$('settings-btn').onclick=()=>{if(mode==='play')settingsPage('play');else if(mode==='menu')settingsPage('menu')};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(mode==='play'&&!busy&&(armed||selected>=0)){armed=false;closeHint();dropHeld();render();return}if(mode==='play')showMenu(true);else if(mode==='menu'&&menuPaused&&s&&!s.winner){hard=s.hard;hideModal();route()}else if(mode==='settings')returnPage==='menu'?showMenu(menuPaused):(hideModal(),route());return}if(!active()||e.repeat)return;let k=e.key.toLowerCase();if(k==='q'||k==='e'){e.preventDefault();actShot('p',k==='q'?'p':'e')}else if(k==='f'&&selected>=0){playerItem(selected)}else if(/^[1-6]$/.test(k))inspect(+k-1);else if(k===' '){e.preventDefault();arm()}});
if(initScene()){s=initial(0,false);syncScene(s);render();showMenu(false);volumes()}
