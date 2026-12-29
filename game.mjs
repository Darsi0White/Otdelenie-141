import {newVent,turnBolt,ventOpen,newSector,sectorAction,sectorAI,remaining,CELLS,SIZE} from './sector-7537.mjs';
import {createPlaylist,MUSIC_MODES} from './playlist.mjs?v=7.5.37';
import {ROSTIK_PORTRAIT} from './rostik-portrait.mjs?v=7.5.11';
import {BEER_DATA} from './beer.mjs?v=7.4.10';
import * as THREE from "./lib/three.module.mjs";
import {createFinale,FINALE_TIMING,createStreamPrologue,STREAM_CUES,HALL_DOORS,createStreamClock,roomHandoff} from "./story-7536.mjs";
import {createVoicePlayer,characterVoiceCue,voiceMusicVolume,createPhoneSpeaker,phoneCallText,ROSTIK_PHONE_INTRO_MS,createVoiceGate} from "./voice-7535.mjs";
const ASSETS={"vitya": "./assets/vitya.webp", "rostik": "./assets/rostik.webp", "helin": "./assets/helin.webp", "narek": "./assets/narek.webp", "gleb": "./assets/gleb.webp", "audio": {"shot": "./assets/shot.mp3", "shot-rifle": "./assets/shot-rifle.mp3", "shot-mortar": "./assets/shot-mortar.mp3", "shot-sniper": "./assets/shot-sniper.mp3", "click": "./assets/click.mp3", "dry": "./assets/dry.wav", "load": "./assets/load.mp3", "item": "./assets/item.mp3", "door": "./assets/door.mp3", "phone": "./assets/phone-ring.wav", "bark": "./assets/leyla-bark.mp3", "slavik-hit": "./assets/slavik-hit.mp3", "story-step": "./assets/story-step.mp3", "story-wake": "./assets/story-wake.mp3", "story-static": "./assets/story-static.mp3", "story-grab": "./assets/story-grab.mp3", "story-comms": "./assets/story-comms.mp3", "story-prep": "./assets/story-prep.mp3", "story-forest-ambience": "./assets/story-forest-ambience.mp3"}, "music": "./assets/music.ogg"};
"use strict";
import {COMMON,CHAR,ITEMS,cap,other,initial,replenish,usable,item,shot,aiItem,aiTarget,ammoSummary,ammoSnapshot,validShot,validItem,validLoad,validAmmoView,checkedAction,slavikEligible,slavikHelp,validSlavik,seatCharacter,isFrozen,sparkReady,sparkyStrike,validSpark,BUILD_VERSION,AMMO_PROTOCOL,shellName,isShell,certainShellAt,inspectionProof,proofCurrent,sameAmmo} from './rules.mjs?v=7.5.37';
if(BUILD_VERSION!=='7.4.12'||AMMO_PROTOCOL!==6)throw Error('Ammo rules version mismatch; reload the page');
// Presentation alias: preserve the deployed server's stable item ID and rules checksum.
ITEMS.vape.name='Айфон';ITEMS.vape.desc='Позвоните: собеседник назовёт номер и тип случайного патрона. Очередь не меняется.';
/* Original three-dimensional set and procedural props. No meshes from reference GLB are embedded. */
const $=id=>document.getElementById(id);
const T=THREE;
let renderer,scene,camera,room,opponent,headPivot,torso,leftArm,rightArm,weapon,weaponKind,weaponHomeY=1.17,monitorTexture,monitorCanvas,rootItems,targets,stage3d=-1;
let entryDoor=null,exitDoor=null,leylaPet=null,leylaPets=[],opponentChair=null,playerChair=null,transitionAnim=null,opponentFallen=false,playerFallen=false;
let prologue=null,finale=null,freedomComplete=false,endingSilence=false;
let interact=[],itemModels=[],targetModels=[],effectGroup,monitorRig,monitorMount,monitorSignature='',lastShotVisual=null,sceneMode='idle',actorAnim=null,shotAnim=null,loadAnim=null,hoverObject=null,chosenObject=null,mouse=new T.Vector2(),raycaster=new T.Raycaster(),clock=new T.Clock(),pointer={x:0,y:0},visible=true,frameCount=0,animTime=0;
const ROOMDATA=[
 {accent:0xb9844d,wall:0x503a2c,light:0xffba78,sign:'БУФЕТ • 01',weapon:'pump',label:'ПОМПА',sub:'БУФЕТ',floor:0x403930},
 {accent:0xc87851,wall:0x695048,light:0xd98677,sign:'ГАЗЯВА • 02',weapon:'sniper',label:'СНАЙПЕРСКОЕ РУЖЬЁ',sub:'ГАЗЯВА',floor:0x35312d},
 {accent:0x4ea950,wall:0x263e27,light:0x76f36a,sign:'ПОСТ 139 • 03',weapon:'rifle',label:'КАЛАШ',sub:'ПОСТ 139',floor:0x303d31},
 {accent:0x815bda,wall:0x332445,light:0x9861ff,sign:'АРЕНА • 04',weapon:'cannon',label:'ПУШКА',sub:'АРЕНА',floor:0x383044},
 {accent:0xce4b39,wall:0x4e201d,light:0xff694c,sign:'ОТДЕЛЕНИЕ 141 • 05',weapon:'shotgun',label:'ДРОБОВИК',sub:'ОТДЕЛЕНИЕ 141',floor:0x332a28}
];
// The server still selects the shared weapon/ammo profile. Online decor is never
// derived from that profile, the local character, or the opponent.
const ONLINE_ROOM=Object.freeze({accent:0xb38554,wall:0x41484a,light:0xbfb5a3,sign:'ОТДЕЛЕНИЕ 141 · ДУЭЛЬ',sub:'СЕКТОР ДУЭЛЕЙ',floor:0x343b3c,neutral:true});
function roomPresentation(state){const profile=ROOMDATA[state.roomStage??state.stage];return state.online?{...ONLINE_ROOM,weapon:profile.weapon,label:profile.label}:profile}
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
function textTexture(txt,opts={}){let ca=document.createElement('canvas');ca.width=opts.w||512;ca.height=opts.h||128;let c=ca.getContext('2d');c.fillStyle=opts.bg||'#171313';c.fillRect(0,0,ca.width,ca.height);c.strokeStyle=opts.border||'#777266';c.lineWidth=4;c.strokeRect(4,4,ca.width-8,ca.height-8);c.fillStyle=opts.fg||'#b9aa89';c.textAlign='center';c.textBaseline='middle';c.font='bold '+(opts.size||38)+'px '+(opts.font||'monospace');c.fillText(txt,ca.width/2,ca.height/2,ca.width-38);let t=new T.CanvasTexture(ca);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;return t}
function sign(p,text,w,h,x,y,z,opts={}){let tx=textTexture(text,opts),m=opts.crisp?new T.MeshBasicMaterial({map:tx,toneMapped:false}):new T.MeshStandardMaterial({map:tx,roughness:.8,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:opts.emit||.07});let o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.castShadow=false;return o}
function mark(p,w,d,color,x,z,y=1.095){let o=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color,transparent:true,opacity:.35,depthWrite:false}),x,y,z,-Math.PI/2);o.castShadow=false;return o}
const METAL=()=>mat(0x302d2b,.58,.67,'metal'),RUST=()=>mat(0x554039,.83,.28,'metal'),BLACK=()=>mat(0x242126,.93,.05,'metal'),WOOD=()=>mat(0x705038,.79,.05,'wood'),BRASS=()=>mat(0x9d7642,.45,.6,'metal');
function screw(p,x,y,z,rot=0){cyl(p,.028,.028,.013,BRASS(),x,y,z,rot,0,0,6)}
function cable(p,points,color=0x26211f,r=.018){let curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));return mesh(p,new T.TubeGeometry(curve,24,r,5,false),mat(color,.86))}
// Merge opaque static geometry by material. Every moving joint and transparent surface stays separate.
function mergeGeometryUnder(root, deep=true){
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(),buckets=new Map();
 const collect=o=>{
  if(!o.isMesh||o.userData.lanternPart||Array.isArray(o.material)||o.material.transparent||o.geometry.morphAttributes.position?.length||o.material.vertexColors)return;
  const key=o.material.uuid+':'+o.castShadow+':'+o.receiveShadow;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(o);
 };
 if(deep)root.traverse(collect);else root.children.forEach(collect);
 let removed=0;
 for(const arr of buckets.values()){
  if(arr.length<2)continue;
  const vertices=arr.reduce((n,o)=>n+o.geometry.attributes.position.count,0),indices=arr.reduce((n,o)=>n+(o.geometry.index?.count||o.geometry.attributes.position.count),0);
  const ps=new Float32Array(vertices*3),ns=new Float32Array(vertices*3),us=new Float32Array(vertices*2),ix=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);let offset=0,at=0;
  for(const o of arr){
   const g=o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
   if(!g.attributes.normal)g.computeVertexNormals();
   const pos=g.attributes.position.array,nor=g.attributes.normal.array,uv=g.attributes.uv?.array;
   ps.set(pos,offset*3);ns.set(nor,offset*3);if(uv)us.set(uv,offset*2);
   if(g.index){for(const i of g.index.array)ix[at++]=offset+i}else{for(let i=0;i<pos.length/3;i++)ix[at++]=offset+i}
   offset+=pos.length/3;g.dispose();
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3));geo.setAttribute('uv',new T.Float32BufferAttribute(us,2));geo.setIndex(new T.BufferAttribute(ix,1));geo.computeBoundingSphere();geo.computeBoundingBox();
  let merged=new T.Mesh(geo,arr[0].material);merged.name='Batch';merged.castShadow=arr[0].castShadow;merged.receiveShadow=arr[0].receiveShadow;
  for(const o of arr)o.parent?.remove(o);
  root.add(merged);removed+=arr.length-1;
 }
 return removed;
}
function batchMovingGroups(root){for(const c of [...root.children])if(!c.isMesh)batchMovingGroups(c);return mergeGeometryUnder(root,false)}
const propTemplates={},weaponTemplates={};
function duplicateTemplate(template){let n=template.clone(true);n.traverse(o=>{if(o.isMesh)o.userData.sharedModel=true});return n}

// Hand-painted procedural surface treatments, kept separate from the item pads.
function tableSurface(stage){
 let key='table-surface-'+stage;if(matCache[key])return matCache[key];
 let cn=document.createElement('canvas');cn.width=1536;cn.height=1152;let ctx=cn.getContext('2d'),rng=srand(913+stage);
 let base=noiseTexture(stage===5?'metal':'wood',stage===5?0x484548:stage===0?0x79604a:stage===4?0x67493c:0x49302e).image;
 for(let x=0;x<cn.width;x+=384)for(let y=0;y<cn.height;y+=384)ctx.drawImage(base,x,y,384,384);
 for(let i=0;i<1800;i++){let x=rng()*cn.width,y=rng()*cn.height;ctx.fillStyle=rng()<.5?'rgba(26,13,9,.16)':'rgba(220,180,144,.11)';ctx.fillRect(x,y,1+rng()*3,3+rng()*45)}
 if(stage===5){
  // Identical worn industrial plate, with no coloured team advantage or item hints.
  ctx.strokeStyle='rgba(180,172,151,.23)';ctx.lineWidth=3;
  for(let y of [cn.height*.13,cn.height*.5,cn.height*.87]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(cn.width,y);ctx.stroke()}
  for(let j=0;j<90;j++){const x=rng()*cn.width,y=rng()*cn.height;ctx.strokeStyle='rgba(201,195,181,.10)';ctx.lineWidth=1+rng()*2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+20+rng()*65,y+(rng()-.5)*8);ctx.stroke()}
 }
 if(stage===1||stage===4){
  ctx.strokeStyle=stage===4?'rgba(211,171,139,.55)':'rgba(201,154,132,.57)';ctx.lineWidth=stage===4?2:3;for(let x=0;x<=6;x++){let xx=cn.width*x/6;ctx.beginPath();ctx.moveTo(xx,0);ctx.lineTo(xx,cn.height);ctx.stroke();}for(let y=0;y<=4;y++){let yy=cn.height*y/4;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(cn.width,yy);ctx.stroke();}
 }
 if(stage===0){
  // Rough hand-scrawled numbers, paint smears and tally marks; original artwork.
  const marks=[[.15,.22,-.23,170],[.51,.27,.12,245],[.81,.20,-.18,205],[.24,.70,.19,220],[.60,.79,-.08,240],[.88,.80,.24,100],[.48,.57,.11,89],[.12,.91,-.12,102]];
  for(let [x,y,a,size] of marks){
   if(y<.3&&x>.4&&x<.6)continue;
   ctx.save();ctx.translate(x*cn.width,y*cn.height);ctx.rotate(a);ctx.font='bold '+size+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.globalAlpha=.73;ctx.strokeStyle='#632a23';ctx.lineWidth=7;ctx.strokeText('67',0,0);ctx.fillStyle='#733127';ctx.globalAlpha=.47;ctx.fillText('67',0,0);ctx.globalAlpha=1;
   for(let j=0;j<20;j++){ctx.strokeStyle='rgba(81,31,24,.30)';ctx.lineWidth=1+rng()*3;let xx=(rng()-.5)*size*1.35,yy=(rng()-.5)*size*.75;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+(rng()-.5)*size*.35,yy+(rng()-.5)*size*.45);ctx.stroke()}ctx.restore();
  }
  for(let j=0;j<90;j++){let x=rng()*cn.width,y=rng()*cn.height;ctx.strokeStyle='rgba(89,34,26,.22)';ctx.lineWidth=1+rng()*3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+20+rng()*105,y+(rng()-.5)*45);ctx.stroke()}
 }
 let tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
 return matCache[key]=new T.MeshStandardMaterial({map:tx,roughness:.95,metalness:0});
}
function makeTable(p,accent,stage){let g=group(p,0,0,0);let wood=stage===5?mat(0x343638,.83,.36,'metal'):mat(0x46352c,.92,.05,'wood'),trim=stage===5?mat(0x494447,.76,.55,'metal'):mat(0x573b2b,.8,.24,'metal');bevel(g,4.65,.18,3.46,.035,wood,0,.99,0);
 box(g,4.53,.045,3.34,mat(0x55453d,.93,0,'wood'),0,1.096,0);if(stage===0||stage===1||stage===4||stage===5){let top=mesh(g,new T.PlaneGeometry(4.529,3.339),tableSurface(stage),0,1.1195,0,-Math.PI/2);top.castShadow=false;top.name='RoomTableSurface'}let frame=mat(0x252326,.65,.45,'metal');for(let x of [-2.32,2.32]){bevel(g,.105,.15,3.52,.02,trim,x,1.14,0);for(let z of [-1.62,-.65,.65,1.62])screw(g,x,1.23,z)}
 for(let z of [-1.73,1.73]){bevel(g,4.75,.15,.1,.02,trim,0,1.14,z);for(let x of [-2.15,-.7,.7,2.15])screw(g,x,1.23,z)}
 for(let x of [-2.05,2.05])for(let z of [-1.40,1.4]){box(g,.15,1,.15,frame,x,.5,z);box(g,.24,.055,.23,frame,x,.025,z)}
 // recessed inlays distinguish each player's strip
 if(stage!==1&&stage!==4)for(let z of [-.97,.97]){mark(g,4.17,.012,0xbb8b69,0,z,1.123);mark(g,4.17,.013,0xbb8b69,0,z+(z>0?.51:-.51),1.123)}
 if(stage!==1&&stage!==4)for(let x of [-1.95,-.85,.85,1.95]){mark(g,.012,1.1,0xa18b70,x,.99,1.123);mark(g,.012,1.1,0xa18b70,x,-.99,1.123)}
 return g}
function fixture(p,x,y,z,col,glassColor=col){
 const g=group(p,x,y,z);g.name='WallLantern';g.userData.lantern=true;
 box(g,.26,.45,.085,RUST(),0,0,-.013);
 // One hollow rectangular frame, not four intersecting coplanar metal boxes.
 const frame=new T.Shape();frame.moveTo(-.12,-.20);frame.lineTo(.12,-.20);frame.lineTo(.12,.20);frame.lineTo(-.12,.20);frame.closePath();
 const hole=new T.Path();hole.moveTo(-.090,-.164);hole.lineTo(-.090,.164);hole.lineTo(.090,.164);hole.lineTo(.090,-.164);hole.closePath();frame.holes.push(hole);
 const rim=mesh(g,new T.ExtrudeGeometry(frame,{depth:.105,bevelEnabled:false,steps:1}),METAL(),0,0,.035);rim.name='LanternContinuousFrame';
 const glass=bevel(g,.174,.322,.032,.009,glow(glassColor,1.5),0,0,.108);glass.name='LanternGlass';
 // Avoid moving self-shadow acne next to very bright emissive glass.
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.userData.lanternPart=true}});
 const light=new T.PointLight(col,4,4.8,1.8);light.position.set(0,0,.22);g.add(light);
}
function shelf(p,x,z,side=false){let g=group(p,x,0,z);if(side)g.rotation.y=Math.PI/2;let steel=mat(0x3d3836,.8,.45,'metal');for(let x of [-.77,.77])for(let z of [-.27,.27])box(g,.055,2.8,.055,steel,x,1.4,z);for(let y of [.15,.89,1.68,2.43])box(g,1.64,.072,.63,WOOD(),0,y,0);return g}
function crate(p,x,y,z,w=.43,h=.33,d=.45){let g=group(p,x,y,z);box(g,w,h,d,WOOD(),0,h/2,0);for(let a of [-1,1]){box(g,.045,h+.01,d+.01,RUST(),a*(w/2-.06),h/2,0);box(g,w+.01,.045,d+.01,RUST(),0,h*.5+a*(h/2-.035),0)}return g}
function cabinet(p,x,z,w=2.25){let g=group(p,x,0,z);bevel(g,w,.92,.65,.03,mat(0x4c4845,.75,.2,'metal'),0,.50,0);box(g,w+.08,.075,.7,WOOD(),0,1.0,0);for(let a of [-1,1])for(let j=0;j<2;j++){let xx=a*w*.245,yy=.29+j*.43;bevel(g,w*.47,.38,.04,.018,METAL(),xx,yy,.348);box(g,.24,.035,.06,BRASS(),xx,yy+.08,.385)}return g}
function pc(p,x,y,z,col=0xb72d1b){let g=group(p,x,y,z);bevel(g,.34,.64,.59,.025,BLACK(),0,.32,0);for(let yy of [.17,.46]){ring(g,.112,.018,glow(col,1.15),0,yy,.307);cyl(g,.09,.09,.015,BLACK(),0,yy,.31,Math.PI/2);for(let j=0;j<5;j++){let a=j*6.283/5;box(g,.075,.022,.017,METAL(),Math.cos(a)*.045,yy+Math.sin(a)*.045,.326,0,0,a)}}return g}
function screenProp(p,x,y,z,w=.8,h=.58,txt='SYS 141'){let g=group(p,x,y,z);bevel(g,w,h,.18,.035,BLACK());box(g,w*.84,h*.80,.022,glow(0x182b48,.35),0,0,.103);sign(g,txt,w*.78,h*.67,0,0,.119,{bg:'#101d24',fg:'#7aacae',border:'#132731',size:48,emit:.5});box(g,.12,.17,.1,METAL(),0,-h/2-.085,0);box(g,w*.6,.035,.28,BLACK(),0,-h/2-.17,0);return g}
function roomLights(d){let green=!d.neutral&&d.weapon==='rifle';let ambient=new T.HemisphereLight(green?0x8dbd83:d.neutral?0xa9b8c0:0xa6a0ad,green?0x12251a:d.neutral?0x222729:0x211010,.47);room.add(ambient);let key=new T.SpotLight(green?0xd4f4bb:0xffcdac,24,12,Math.PI/5,.70,1.7);key.position.set(0,3.9,1.85);key.target.position.set(0,1.35,-1);room.add(key,key.target);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0003;key.shadow.normalBias=.023;let rim=new T.PointLight(d.light,16,7,1.7);rim.position.set(0,2.7,-2.8);room.add(rim);let fill=new T.PointLight(0x9ca5c5,2.1,7,1.7);fill.position.set(0,2.0,2.0);room.add(fill);let itemLight=new T.PointLight(green?0xb7e6a3:0xffe6c8,4.2,4.5,1.8);itemLight.position.set(0,2.65,.55);room.add(itemLight);let ceiling=group(room,0,3.62,-.6);cyl(ceiling,.27,.39,.2,METAL(),0,0,0,0,0,0,18);cyl(ceiling,.25,.25,.027,glow(green?0x88fa72:0xffd0a6,1),0,-.116,0);cable(room,[[0,3.74,-.6],[0,4.25,-.6]],0x262523,.028)}
// A seamless high-resolution plaster finish, with uniform physical texel density.
function roomWallMaterial(color,distressed=false){
 const key='room-plaster-'+color+'-'+distressed;if(matCache[key])return matCache[key];
 const size=1024,cn=document.createElement('canvas');cn.width=cn.height=size;
 const ctx=cn.getContext('2d'),rng=srand(9261),rgb=[(color>>16)&255,(color>>8)&255,color&255].map(c=>c+25);
 const octaves=[8,32,128,256].map(n=>({n,a:Float32Array.from({length:n*n},()=>rng()-.5)}));
 function sample(o,x,y){const n=o.n,u=x*n/size,v=y*n/size,ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,tx=fx*fx*(3-2*fx),ty=fy*fy*(3-2*fy),get=(a,b)=>o.a[(b%n)*n+a%n];return T.MathUtils.lerp(T.MathUtils.lerp(get(ix,iy),get(ix+1,iy),tx),T.MathUtils.lerp(get(ix,iy+1),get(ix+1,iy+1),tx),ty)}
 const im=ctx.createImageData(size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let q=(y*size+x)*4,v=sample(octaves[0],x,y)*13+sample(octaves[1],x,y)*13+sample(octaves[2],x,y)*15+sample(octaves[3],x,y)*9+(rng()-.5)*12;for(let j=0;j<3;j++)im.data[q+j]=rgb[j]+v;im.data[q+3]=255}
 ctx.putImageData(im,0,0);
 if(distressed){
  // Irregular old plaster loss, exposed brown undercoat, scratches and damp streaks.
  for(let k=0;k<22;k++){let x=rng()*size,y=rng()*size,r=15+rng()*70,aspect=.5+rng()*1.25;
   for(let layer=0;layer<3;layer++){ctx.beginPath();for(let j=0;j<26;j++){let a=j*6.283/26,v=r*(1-layer*.12)*(.53+rng()*.47),xx=x+Math.cos(a)*v,yy=y+Math.sin(a)*v*aspect;j?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.closePath();ctx.fillStyle=['rgba(205,167,142,.15)','rgba(55,31,26,.42)','rgba(40,23,22,.20)'][layer];ctx.fill()}
   for(let j=0;j<8;j++){ctx.fillStyle='rgba(65,32,28,.15)';ctx.fillRect(x+(rng()-.5)*r,y+rng()*r,1+rng()*4,rng()*r*1.1)}
  }
  ctx.strokeStyle='rgba(47,25,24,.25)';for(let j=0;j<23;j++){let x=rng()*size,y=rng()*size;ctx.beginPath();ctx.moveTo(x,y);for(let n=0;n<6;n++){x+=(rng()-.5)*22;y+=rng()*17;ctx.lineTo(x,y)}ctx.lineWidth=1+rng()*1.7;ctx.stroke()}
 }
 const tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;tx.wrapS=tx.wrapT=T.RepeatWrapping;
 return matCache[key]=new T.MeshStandardMaterial({map:tx,bumpMap:tx,bumpScale:.014,roughness:.96,metalness:0});
}
function wallBox(p,w,h,d,m,x,y,z){
 const geo=new T.BoxGeometry(w,h,d),uv=geo.attributes.uv;
 // UVs scale with the world dimensions instead of stretching one tile across a long wall.
 for(let face=0;face<6;face++){const ww=face<2?d:w,hh=face<2?h:face<4?d:h;for(let i=face*4;i<face*4+4;i++)uv.setXY(i,uv.getX(i)*ww/2.4,uv.getY(i)*hh/2.4)}
 return mesh(p,geo,m,x,y,z)
}
function roomPanels(p,i,wall,beam){
 // Vertical wall bays use the same material on both sides, with physical wooden framing.
 let trim=i===5?mat(0x333739,.87,.40,'metal'):mat(i===1?0x413332:0x503b2e,.92,.06,'wood');
 for(let sx of [-1,1]){
  let x=sx*4.352;
  for(let j=0;j<3;j++){let z=-3.05+j*2.99;wallBox(p,.045,3.91,2.92,wall,x,2.04,z)}
  for(let z of [-4.47,-1.56,1.43,4.34])box(p,.19,4.05,.14,trim,sx*4.26,2.02,z);
  for(let y of [.22,3.91])box(p,.16,.12,8.85,trim,sx*4.28,y,-.07);
 }
 // Framed rear wall, preserving the exit opening and a clear sign above the character.
 for(let x of [-3.34,-1.1,1.12])wallBox(p,2.13,3.87,.026,wall,x,2.04,-4.636);
 for(let x of [-4.39,-2.26,0,2.28,3.83,4.37])if(Math.abs(x)>1e-3&&(i!==1||Math.abs(x)>3.8))box(p,.13,4.01,.16,trim,x,2.02,-4.54);
 for(let y of [.22,3.94]){box(p,6.65,.115,.14,trim,-1.03,y,-4.55);box(p,.64,.115,.14,trim,4.15,y,-4.55)}
 // The entry wall uses identical visible inset panels, not an unexplained stack of boxes.
 for(let x of [-3.34,-1.10,1.12])wallBox(p,2.13,3.87,.026,wall,x,2.04,4.237);
 for(let x of [-4.39,-2.26,0,2.26,3.84,4.36])box(p,.14,4.0,.13,trim,x,2.02,4.20);
}
function wallArt(p,txt,w,h,x,y,z,angle=0,opts={}){
 let g=group(p,x,y,z);g.rotation.z=angle;bevel(g,w+.075,h+.075,.065,.016,WOOD());let a=sign(g,txt,w,h,0,0,.042,{w:1024,h:512,size:116,crisp:true,...opts});a.name='DecorativeArtwork';return g
}
// Decorative bakery stock is independent of the interactive inventory.
function bakeryPastry(p,x,y,z,type,seed){
 let g=group(p,x,y,z),rng=srand(seed),crust=mat(0xc08a42,.91,0,'wood'),gold=mat(0xe4b46a,.87),toast=mat(0x87502b,.95),flour=mat(0xe8cda3,.96),jam=mat(0x7b3022,.67);
 g.name='BakeryPastry';g.rotation.y=(rng()-.5)*.8;
 if(type===0){ // Round glazed buns, seeds and a scored top.
  ell(g,0,.065,0,.135,.077,.122,crust,12,8);ell(g,0,.101,0,.122,.066,.108,gold,12,8);
  for(let k=0;k<7;k++){let a=rng()*6.28,r=.073*Math.sqrt(rng());let q=ell(g,r*Math.cos(a),.148+rng()*.004,r*Math.sin(a),.014,.004,.006,flour,6,4);q.rotation.y=a}
 }else if(type===1){ // Oval pinched hand pies.
  ell(g,0,.063,0,.18,.071,.104,crust,14,8);ell(g,0,.092,0,.164,.055,.092,gold,12,8);
  for(let k=0;k<9;k++){let x=(k-4)*.035;ell(g,x,.125- Math.abs(x)*.12,.025*Math.sin(k*1.2),.027,.013,.022,toast,6,4)}
 }else if(type===2){ // Layered crescent pastries.
  for(let k=0;k<7;k++){let a=-1.03+k*.343,r=.107;let v=1-Math.abs(k-3)*.10;let q=ell(g,Math.sin(a)*r,.062,Math.cos(a)*r-.08,.063*v,.064*v,.074*v,k%2?gold:crust,10,7);q.rotation.y=a}
 }else{ // Small jam tarts.
  cyl(g,.117,.090,.065,crust,0,.034,0,0,0,0,12);cyl(g,.083,.086,.02,jam,0,.078,0,0,0,0,12);
  for(let k=0;k<3;k++)box(g,.025,.014,.15,gold,(k-1)*.056,.095,0,0,.18,0);box(g,.16,.014,.022,gold,0,.106,0,0,.18,0)
 }
 return g
}
function buffetDecor(p){
 let buffet=group(p,-2.62,0,-4.08);buffet.name='VityaBakeryBuffet';
 let dark=mat(0x553624,.84,0,'wood'),trim=mat(0x956637,.85,0,'wood'),tray=mat(0x3c3028,.73,.28,'metal'),back=mat(0x413128,.95,0,'wood');
 bevel(buffet,2.50,.96,.80,.045,dark,0,.49,0);bevel(buffet,2.64,.10,.91,.022,trim,0,1.00,0);
 for(let x of [-.80,0,.80]){bevel(buffet,.74,.66,.05,.024,back,x,.48,.42);bevel(buffet,.58,.49,.032,.016,dark,x,.48,.45);box(buffet,.19,.035,.065,BRASS(),x,.68,.49)}
 // Open, lit pastry case, two shelves with individual trays and baked goods.
 box(buffet,2.42,1.53,.08,back,0,1.83,-.35);for(let x of [-1.22,1.22])box(buffet,.095,1.58,.79,trim,x,1.84,0);
 for(let y of [1.12,1.73,2.35]){
  bevel(buffet,2.45,.075,.80,.018,trim,0,y,0);
  for(let side of [-1,1]){let t=group(buffet,side*.62,y+.052,.055);bevel(t,1.12,.027,.61,.009,tray);for(let x of [-.49,.49])box(t,.04,.05,.59,tray,x,.03,0);for(let z of [-.28,.28])box(t,1,.05,.035,tray,0,.03,z);
   for(let n=0;n<6;n++)bakeryPastry(t,(n%3-1)*.32,.035,(Math.floor(n/3)-.5)*.235,(Math.round(y*3)+(side>0?1:0))%4,701+n+Math.round(y*9));}
  box(buffet,2.19,.028,.05,glow(0xffcc88,.85),0,y+.031,.36);
 }
 bevel(buffet,2.62,.105,.85,.025,trim,0,2.71,0);
 sign(buffet,'СВЕЖАЯ ВЫПЕЧКА',2.10,.28,0,2.91,.37,{bg:'#32241b',fg:'#e2bc84',size:64,w:1024,h:160,crisp:true});
 for(let [x,label] of [[-.61,'БУЛОЧКИ'],[.61,'ПИРОЖКИ']])sign(buffet,label,.85,.11,x,1.69,.418,{bg:'#3d2c20',fg:'#e6c8a5',size:48,crisp:true});
 // Side display with wicker bread baskets, paper bags, and the original mascot.
 let side=group(p,-4.02,0,-.72);side.rotation.y=Math.PI/2;side.name='VityaBreadCounter';
 bevel(side,1.83,.92,.57,.035,dark,0,.46,0);bevel(side,1.97,.085,.67,.023,trim,0,.96,0);
 for(let x of [-.49,.49]){let basket=group(side,x,1.02,0),woven=mat(0x9b7041,.96,0,'wood');cyl(basket,.33,.23,.17,woven,0,.085,0,0,0,0,16);ring(basket,.315,.026,trim,0,.17,0,Math.PI/2);for(let k=0;k<6;k++)bakeryPastry(basket,Math.cos(k*1.05)*.19,.17,Math.sin(k*1.05)*.17,(k+x>2?1:2),921+k);}
 wallArt(side,'БУФЕТ 141',1.64,.48,0,2.50,-.05,-.015,{bg:'#4a3022',fg:'#ebc58b',size:95,emit:.2});
 let pet=makeProp('chipmunk');pet.scale.setScalar(1.05);pet.position.set(.9,2.77,-.03);buffet.add(pet);
 // Full-sized worn framed mirror, leaning against the left wall.
 let mirror=group(p,-3.93,0,-2.93);mirror.rotation.y=Math.PI/2-.36;mirror.rotation.x=.025;
 bevel(mirror,.95,2.43,.115,.045,WOOD(),0,1.25,0);
 bevel(mirror,.73,1.83,.038,.045,mat(0x564f49,.48,.48,'metal'),0,1.43,.075);
 bevel(mirror,.73,.23,.04,.027,mat(0x51392b,.9,.03,'wood'),0,.39,.082);
 for(let x of [-.395,.395])bevel(mirror,.038,2.29,.033,.009,BRASS(),x,1.25,.085);
 let rack=group(p,-3.81,0,-3.66);let iron=METAL(),coat=mat(0x3e4543,.97,0,'wall');
 cyl(rack,.046,.054,2.44,iron,0,1.22,0);for(let n=0;n<3;n++){let a=n*2.094;link(rack,[0,.15,0],[.28*Math.cos(a),.024,.28*Math.sin(a)],.034,.022,iron);link(rack,[0,2.12,0],[.32*Math.cos(a),2.29,.32*Math.sin(a)],.018,.032,iron)}
 let garment=group(rack,.23,1.51,.07);ell(garment,0,.18,0,.18,.13,.12,coat,8,6);bevel(garment,.28,.96,.15,.035,coat,0,-.31,0);for(let q of [-1,1])link(garment,[q*.13,.09,0],[q*.20,-.72,.035],.065,.09,coat,8);
}
function rostikDecor(p){
 // This backdrop is built as a real separate living room, not a texture overlay.
 let g=group(p);g.name='RostikInterior';
 let sofa=group(g,-.63,0,-3.69);sofa.name='RostikSofa';
 let fabric=mat(0x3c302b,.98,0,'wall'),seat=mat(0x59403a,.94,0,'wall'),seam=mat(0x89695b,.95);
 bevel(sofa,5.08,.54,1.08,.10,fabric,0,.78,0);
 bevel(sofa,4.87,1.27,.39,.12,fabric,0,1.57,-.39);
 for(let x of [-1.57,0,1.57]){bevel(sofa,1.5,.27,.87,.10,seat,x,1.10,.04);bevel(sofa,1.52,1.0,.37,.11,seat,x,1.72,-.27);box(sofa,1.37,.014,.026,seam,x,1.22,.47)}
 for(let x of [-2.4,2.4]){bevel(sofa,.42,.76,1.08,.095,fabric,x,1.15,.04);bevel(sofa,.39,.105,.95,.048,seat,x,1.52,.04)}
 for(let x of [-2.15,2.15])for(let z of [-.38,.33])box(sofa,.14,.24,.14,WOOD(),x,.39,z);
 const cream=mat(0xc3b19d,.97,0,'wall'),red=mat(0xb67869,.93,0,'wall');
 // The cushions are high enough to remain visible above the rear table rail.
 function cushion(x,y,z,rot,mt,art){
  let q=group(sofa,x,y,z);q.rotation.z=rot;
  bevel(q,.74,.66,.23,.10,mt);bevel(q,.69,.61,.09,.08,mt,0,0,.095);
  if(art){let tex=portraitTexture(art);let m=new T.MeshBasicMaterial({map:tex,color:0xbb9a90,toneMapped:false});mesh(q,new T.PlaneGeometry(.53,.46),m,0,0,.148)}
  for(let xx of [-.31,.31])box(q,.021,.5,.015,cream,xx,0,.146);
  for(let yy of [-.28,.28])box(q,.54,.021,.015,cream,0,yy,.146);
  return q;
 }
 let a=cushion(-1.72,1.66,.35,-.10,cream,'helin');a.name='RostikPortraitLeft';
 let b=cushion(-.90,1.66,.34,.09,cream,'narek');b.name='RostikPortraitRight';
 for(let x of [-1.65,-.76]){let q=group(sofa,x,2.31,-.27);q.rotation.z=x< -1.5?-.08:.07;ell(q,0,0,0,.48,.137,.29,cream,16,10);for(let t of [-1,1])ell(q,t*.37,-.014,0,.105,.064,.23,cream,10,6)}
 // Curled original fox-shaped plush on the right seat.
 let plush=group(sofa,2.01,1.47,.31);plush.name='RostikPlush';
 const fur=mat(0xb27b43,.91,0,'wall'),dark=mat(0x58402d,.95,0,'wall'),ivory=mat(0xd7b494,.95,0,'wall');
 ell(plush,-.13,.05,0,.37,.20,.25,fur,16,10);ell(plush,.22,.02,.08,.19,.16,.17,fur,12,8);ell(plush,.31,-.02,.16,.13,.087,.10,ivory,12,8);ell(plush,.39,.01,.222,.045,.032,.035,dark);
 for(let q of [-1,1]){let ear=ell(plush,.23+q*.10,.16,.025,.064,.11,.045,fur,8,6);ear.rotation.z=-q*.35;ell(plush,.28+q*.07,.05,.22,.029,.012,.014,dark,8,6)}
 for(let j=0;j<7;j++){let t=j/6;ell(plush,-.30+.48*t,.015,.22+.08*Math.sin(t*Math.PI),.105,.075,.096,j===6?ivory:fur,12,8)}
 let sh=shelf(g,-3.51,-2.16,true);sh.name='RostikBookshelf';sh.scale.set(1.27,1.25,1.1);let bookColors=[0x6a3833,0x92725a,0x42565b,0x30292b];for(let x of [-.8,.8])box(sh,.075,2.8,.68,mat(0x573a30,.91,0,'wood'),x,1.4,0);box(sh,1.64,2.8,.055,mat(0x372b29,.95,0,'wood'),0,1.4,-.31);
 for(let j of [0,1,3])for(let k=0;k<6;k++){let x=-.61+k*.2,height=.26+(k%3)*.06;let y=.2+j*.76+height/2;box(sh,.15,height,.31,mat(bookColors[(j+k)%4],.94,0,'wall'),x,y,.06,0,0,(k===3?.12:0));for(let n of [-1,1])box(sh,.12,.018,.012,seam,x,y+n*height*.3,.222);}
 let bear=group(sh,-.37,1.74,.18),bearFur=mat(0x6f4840,.99,0,'wall'),snout=mat(0xc09b7e,.92);
 ell(bear,0,.20,0,.14,.20,.10,bearFur,10,7);ell(bear,0,.43,.01,.16,.14,.13,bearFur,12,8);
 for(let q of [-1,1]){ell(bear,q*.125,.54,0,.061,.071,.04,bearFur,8,6);ell(bear,q*.07,.45,.117,.016,.018,.009,BLACK(),8,6);ell(bear,q*.16,.18,.015,.065,.11,.06,bearFur,8,6);ell(bear,q*.085,.055,.05,.077,.055,.075,bearFur,8,6)}
 ell(bear,0,.39,.132,.068,.043,.027,snout,10,6);ell(bear,0,.405,.156,.024,.016,.012,BLACK(),8,6);
 let figurine=makeProp('doll');figurine.scale.setScalar(.85);figurine.position.set(.36,1.72,.15);sh.add(figurine);
 // Hand-drawn original graphic, deliberately distinct from the reference artwork.
 let poster=group(g,-2.37,3.02,-4.40);poster.name='RostikPoster';poster.rotation.z=.10;
 bevel(poster,1.83,1.16,.06,.021,mat(0x312526,.82,0,'wood'));
 let cn=document.createElement('canvas');cn.width=1024;cn.height=640;let c=cn.getContext('2d');
 c.fillStyle='#181216';c.fillRect(0,0,1024,640);
 c.strokeStyle='#d3a18a';c.lineWidth=17;c.lineJoin='round';c.beginPath();c.moveTo(379,230);c.lineTo(356,105);c.lineTo(445,166);c.lineTo(512,64);c.lineTo(580,166);c.lineTo(668,105);c.lineTo(645,230);c.closePath();c.stroke();
 c.fillStyle='#d7a499';c.font='italic bold 188px sans-serif';c.textAlign='center';c.fillText('ROSTIK',512,471,923);let pr=srand(119);for(let n=0;n<220;n++){c.fillStyle='rgba(24,18,22,.21)';c.fillRect(pr()*1024,pr()*640,2+pr()*13,1+pr()*7)}
 let tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace;mesh(poster,new T.PlaneGeometry(1.77,1.10),new T.MeshBasicMaterial({map:tex,toneMapped:false}),0,0,.037);
 let artwork=group(g,-.72,3.04,-4.40);artwork.rotation.z=-.14;artwork.name='RostikPicture';
 bevel(artwork,.91,.68,.075,.019,mat(0x8c6e57,.88,0,'wood'));
 let img=portraitTexture('rostik');
 mesh(artwork,new T.PlaneGeometry(.79,.56),new T.MeshStandardMaterial({map:img,color:0x7d6a64,roughness:.8}),0,0,.046);
 // Old black sunburst wall clock and a dim red strip beside the bookcase.
 let clock=group(g,.56,3.38,-4.39);clock.name='RostikWallClock';let metal=mat(0x262021,.9,.2);
 cyl(clock,.15,.15,.05,metal,0,0,0,Math.PI/2,0,0,20);
 for(let n=0;n<12;n++){let a=n*Math.PI/6;link(clock,[Math.cos(a)*.12,Math.sin(a)*.12,.01],[Math.cos(a)*(.25+(n%2)*.08),Math.sin(a)*(.25+(n%2)*.08),.01],.008,.022,metal,6)}
 for(let [a,len] of [[1.14,.095],[2.65,.066]])link(clock,[0,0,.04],[Math.cos(a)*len,Math.sin(a)*len,.04],.008,.009,BRASS(),6);
 // Right-hand window and heavy blackout curtains have real fabric folds and depth.
 let window=group(g,4.17,0,-2.98);window.rotation.y=-Math.PI/2;window.name='RostikCurtains';
 bevel(window,2.18,2.76,.10,.045,WOOD(),0,2.10,0);box(window,1.95,2.53,.025,glow(0x222836,.3),0,2.10,.062);
 for(let y of [1.50,2.70])box(window,2.0,.063,.055,WOOD(),0,y,.10);box(window,.055,2.53,.055,WOOD(),0,2.10,.10);
 let cloth=mat(0x201c21,.99,0,'wall');for(let side of [-1,1])for(let k=0;k<8;k++){let x=side*(.52+k*.10);bevel(window,.135,3.23,.10+(k%2)*.10,.036,cloth,x,1.90,.17)}
 link(window,[-1.40,3.58,.15],[1.40,3.58,.15],.035,.035,METAL(),12);
 for(let x of [-2.4,2.4]){let l=new T.PointLight(0xe94b3b,7.8,5.5,1.6);l.position.set(x,2.42,-2.85);g.add(l)}
 // Batch each model on its own so named groups remain intact for visibility checks.
 for(let obj of [...sofa.children.filter(o=>o.isGroup),...sh.children.filter(o=>o.isGroup)])mergeGeometryUnder(obj,true);
 for(let obj of [sofa,sh,window])mergeGeometryUnder(obj,false);
 return g;
}
function arenaDecor(p){
 const g=group(p);g.name='NarekArenaDecor';
 const slate=mat(0x696171,.92,0,'wall'),stone=mat(0x85808c,.93,0,'wall'),blue=mat(0x263e72,.89,0,'wall'),red=mat(0x76343f,.89,0,'wall'),gold=mat(0xc39a4e,.55,.44),dark=mat(0x352c40,.92,0,'wood');
 // Heraldic fabric pennants, crown motifs, mounted behind the miniature arena.
 function banner(x,y,z,mt,side){
  let b=group(g,x,y,z);b.name='ArenaBanner'+side;
  link(b,[-.57,.54,0],[.57,.54,0],.035,.035,gold,10);
  let shape=new T.Shape();shape.moveTo(-.45,.47);shape.lineTo(.45,.47);shape.lineTo(.45,-.58);shape.lineTo(0,-.84);shape.lineTo(-.45,-.58);shape.closePath();
  mesh(b,new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:false}),mt);
  for(let x of [-.41,.41])box(b,.025,.99,.025,gold,x,-.03,.057);
  sign(b,'♛',.59,.48,0,.03,.065,{bg:side==='Blue'?'#263e72':'#76343f',fg:'#daba71',border:side==='Blue'?'#263e72':'#76343f',size:210,w:384,h:384,crisp:true});
 }
 banner(-3.10,2.91,-4.40,blue,'Blue');banner(1.46,2.91,-4.40,red,'Red');
 let shelf=group(g,-2.03,0,-4.02);shelf.name='ArenaMiniature';
 bevel(shelf,3.20,.94,.87,.045,dark,0,.47,0);bevel(shelf,3.27,.09,.93,.025,WOOD(),0,.98,0);
 let arena=group(shelf,0,1.04,0);bevel(arena,2.95,.075,.74,.022,slate);
 box(arena,2.85,.024,.20,mat(0x355d7a,.55,.15),0,.052,0);
 for(let x of [-.78,.78]){box(arena,.31,.06,.36,WOOD(),x,.09,0);for(let z of [-.18,.18])box(arena,.34,.07,.032,gold,x,.115,z)}
 function tower(x,z,team,h){
  let t=group(arena,x,.08,z);t.name='ArenaTower';let base=team?red:blue;t.rotation.y=.08;
  bevel(t,.41,h,.40,.028,stone,0,h/2,0);
  for(let y of [.11,.24,.37])if(y<h-.07)box(t,.42,.015,.42,slate,0,y,0);
  bevel(t,.49,.14,.49,.02,base,0,h,0);
  for(let xx of [-.18,.18])for(let zz of [-.18,.18])box(t,.12,.17,.12,stone,xx,h+.105,zz);
  bevel(t,.12,.18,.025,.018,BLACK(),0,h*.6,.209);
  link(t,[0,h+.1,0],[0,h+.35,0],.015,.014,gold,8);box(t,.18,.10,.022,base,.09,h+.29,.01);
 }
 for(let side of [-1,1]){tower(side*1.14,-.27,side===1,.55);tower(side*.47,-.25,side===1,.34)}
 // Loot chest with gold hardware and purple glass elixir on top of rear cabinet.
 let chest=group(g,.75,1.02,-4.16);chest.name='ArenaChest';
 bevel(chest,.79,.43,.53,.06,dark,0,.24,0);bevel(chest,.81,.19,.56,.07,blue,0,.49,0);
 for(let x of [-.27,.27]){box(chest,.065,.51,.047,gold,x,.30,.29);box(chest,.065,.055,.49,gold,x,.59,0)}
 bevel(chest,.18,.16,.055,.018,gold,0,.34,.303);box(chest,.035,.055,.02,BLACK(),0,.34,.339);
 cabinet(g,1.12,-4.08,1.62);
 for(let n=0;n<3;n++){let q=group(g,1.30+n*.19,1.05,-3.95);q.name='ArenaElixir'+n;ell(q,0,.15,0,.10,.14,.09,mat(0xaf6ed0,.43,.13),12,8);cyl(q,.04,.057,.12,mat(0x815b99,.36,.3),0,.285,0);cyl(q,.052,.052,.04,gold,0,.36,0);ell(q,-.031,.20,.075,.018,.048,.01,glow(0xedbcff,.4),8,5)}
 // Side-wall original collectible cards and a ranking medal display.
 // Center the card board inside a wall bay and raise it clear of the vertical trims.
 let board=group(g,-4.06,2.10,-2.65);board.rotation.y=Math.PI/2;board.name='ArenaCardCollection';
 for(let x of [-.69,.69])box(board,.10,1.13,.24,METAL(),x,0,-.15);
 bevel(board,1.86,1.49,.095,.03,dark);const cardTitle=sign(board,'КОЛОДА',1.45,.22,0,.56,.065,{bg:'#302639',fg:'#ddc28f',size:72,crisp:true});cardTitle.name='ArenaCardTitle';
 const symbols=['♜','⚔','♛','◆','✦','♞'];
 for(let n=0;n<6;n++){let x=(n%3-1)*.53,y=.11-Math.floor(n/3)*.60,card=group(board,x,y,.08);bevel(card,.43,.51,.037,.014,gold);const face=sign(card,symbols[n],.37,.43,0,0,.029,{bg:n%2?'#663743':'#294571',fg:'#e7d29d',size:152,w:256,h:320,crisp:true});face.name='ArenaCardFace'+n;}
 let trophy=group(g,-3.36,.98,-3.10);trophy.name='ArenaTrophy';
 bevel(trophy,.44,.085,.38,.017,dark,0,.05,0);cyl(trophy,.095,.16,.06,gold,0,.12,0);cyl(trophy,.045,.045,.19,gold,0,.24,0);cyl(trophy,.19,.075,.24,gold,0,.43,0);ring(trophy,.18,.020,gold,0,.56,0,Math.PI/2);
 for(let x of [-1,1])ring(trophy,.11,.025,gold,x*.18,.45,0,0,0,0,16);
 let podium=group(g,-3.36,0,-3.10);bevel(podium,.55,.94,.54,.035,dark,0,.49,0);sign(podium,'I',.28,.26,0,.56,.29,{fg:'#e2bd76',size:100,crisp:true});
 return g
}
// Final-room ambient creatures. They are scenery only and cannot affect a turn.
let glebFishRig=null,tolikRig=null;
function bettaFin(parent,name,outline,colorSeed){
 const p=[0,0,0],c=new T.Color(0x9b192d).toArray(),idx=[];
 const reds=[0x9d1528,0xe04446,0xab2352,0xd53548],blues=[0x575bd4,0x829cfa,0x4141b2];
 // Two intermediate bands give each scalloped fin red radial rays and iridescent blue tips.
 const n=outline.length;for(let band=1;band<=3;band++)for(let j=0;j<n;j++){
  const [x,y,z=0]=outline[j],f=[.40,.77,1][band-1];p.push(x*f,y*f,z*f+.004*Math.sin(j*1.6+colorSeed)*f);
  c.push(...new T.Color(band===3?blues[(j+colorSeed)%3]:reds[(j+colorSeed+band)%4]).toArray());
 }
 for(let j=0;j<n-1;j++){idx.push(0,1+j,2+j);for(let b=0;b<2;b++){const a=1+b*n+j,d=a+n;idx.push(a,d,a+1,a+1,d,d+1)}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();
 const m=mesh(parent,geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.12,emissive:0x241038,emissiveIntensity:.23,flatShading:true}));m.name=name;m.castShadow=false;return m;
}
function makeBetta(tank){
 const root=group(tank);root.name='GlebBetta';const body=group(root);body.name='BettaBody';
 const geo=new T.SphereGeometry(1,20,12),pos=geo.attributes.position,cols=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),color=new T.Color(y<-.22?0xb02235:0x4c46bd);
  color.lerp(new T.Color(0x8592ef),Math.max(0,Math.sin(x*31+y*21)*.19+.13));
  if(x>.56)color.lerp(new T.Color(0x422033),(x-.56)/.44);
  cols.push(color.r,color.g,color.b);pos.setXYZ(i,x*.081,y*.033*(1-.12*x),z*.024);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
 mesh(body,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.22,emissive:0x37214d,emissiveIntensity:.22,flatShading:true})).castShadow=false;
 for(const side of [-1,1]){
  ell(body,.055,.009,side*.018,.008,.009,.006,mat(0x12121c,.33),10,7);
  ell(body,.057,.011,side*.023,.0025,.0025,.0015,glow(0xd0d5ff,.3),6,5);
  const gill=ell(body,.028,-.005,side*.022,.010,.020,.002,mat(0x682544,.56),8,5);gill.rotation.z=.24;
  // Sparse staggered scale highlights keep the bright violet body readable.
  for(let row=0;row<3;row++)for(let col=0;col<6;col++){
   let x=-.048+col*.013+(row%2)*.005,y=.016-row*.014;
   const z=.024*Math.sqrt(Math.max(.02,1-(x/.081)**2-(y/.033)**2));
   const scale=ell(body,x,y,side*z,.007,.004,.0017,mat((row+col)%3===0?0x8586df:0x6256b1,.52,.14),7,5);scale.rotation.z=.12;
  }
 }
 const tail=group(root,-.060,0,0);tail.name='BettaTailPivot';
 const outline=[];for(let j=0;j<=16;j++){let a=-1.24+j*2.48/16,r=.098+(.008*Math.sin(j*2.1));outline.push([-r*Math.cos(a)-.024,r*.68*Math.sin(a),0])}
 bettaFin(tail,'BettaTailFin',outline,0);
 const dorsal=group(root,-.005,.024,0),anal=group(root,.013,-.024,0);
 bettaFin(dorsal,'BettaDorsalFin',[[.028,.002],[.018,.027],[-.002,.048],[-.021,.052],[-.046,.044],[-.063,.025],[-.067,.006]],1);
 bettaFin(anal,'BettaAnalFin',[[.008,-.006],[-.008,-.038],[-.032,-.052],[-.057,-.054],[-.077,-.033],[-.085,-.004]],2);
 const fins=[];for(const side of [-1,1]){const fin=group(root,.018,-.012,side*.02);fin.name='BettaPectoral';bettaFin(fin,'BettaPectoralFin',[[-.002,-.009],[-.024,-.027,side*.016],[-.038,-.014,side*.015],[-.028,.013,side*.011],[-.010,.012]],side+1);fins.push(fin)}
 const rig={root,tail,dorsal,anal,fins};poseBetta(rig,0);return rig;
}
function poseBetta(rig,t){
 const a=t*.66,sw=Math.sin(t*7);
 rig.root.position.set(.085*Math.cos(a),.205+.009*Math.sin(a*2),.082*Math.sin(a));
 rig.root.rotation.set(0,Math.atan2(-.082*Math.cos(a),-.085*Math.sin(a))+.065*sw,.055*Math.cos(a*2));
 rig.tail.rotation.y=.27*sw;rig.dorsal.rotation.x=.14*Math.sin(t*7+.7);rig.anal.rotation.x=-.19*Math.sin(t*7+.4);
 for(let i=0;i<2;i++)rig.fins[i].rotation.y=(i===0?-1:1)*(.35+.42*Math.sin(t*10+i*.6));
}
const TOLIK_ROUTE=new T.CatmullRomCurve3([
 [-2.83,0,1.92],[-2.65,0,.88],[-1.28,0,.60],[0,0,.46],[1.33,0,.61],[2.65,0,.83],[3.14,0,1.73],
 [2.67,0,2.38],[1.3,0,2.24],[0,0,2.14],[-1.28,0,2.24],[-2.60,0,2.35]
].map(v=>new T.Vector3(...v)),true,'centripetal');
TOLIK_ROUTE.arcLengthDivisions=256;
function makeTolik(p){
 const root=group(p);root.name='Tolik';const body=group(root,0,.30,0);body.name='TolikBody';
 // Original squat cave amphibian: mottled olive-grey skin, broad grinning jaw, uneven eyes,
 // short forelimbs and large webbed runner feet. Deliberately distinct from the reference game model.
 const skin=mat(0x887b91,.80,0,'wall'),back=mat(0x5d506f,.92,0,'wall'),belly=mat(0xc9baa9,.82,0,'wall'),lip=mat(0x846d67,.86),mouth=mat(0x291e23,.94),tooth=mat(0xd8cda4,.69);
 ell(body,0,-.015,-.03,.153,.151,.185,skin,14,9);
 ell(body,0,-.047,.082,.121,.112,.102,belly,13,9);
 // A flattened triangular snout projects over a dark, shallow grin with irregular little teeth.
 const head=group(body,0,.094,.084);head.name='TolikHead';
 ell(head,0,.022,-.025,.166,.126,.159,skin,16,10);
 ell(head,0,-.067,.105,.153,.088,.089,lip,16,8);
 ell(head,0,-.057,.154,.135,.078,.034,mouth,15,8);
 ell(head,0,.033,.116,.129,.054,.104,skin,16,8);
 for(const side of [-1,1]){
  ell(head,side*.046,.035,.203,.014,.010,.006,mouth,8,6);
  const eye=group(head,side*.103,side<0?.132:.143,.060);
  ell(eye,0,0,0,.059,.059,.052,back,12,8);
  ell(eye,side*.008,.009,.025,side<0?.043:.049,.043,.039,mat(0xe3dbc1,.58),12,8);
  ell(eye,side*.006,.004,.059,.021,.029,.012,mat(0x201e1a,.27),10,7);
  ell(eye,side*.002,.016,.069,.007,.007,.003,glow(0xd5dfe6,.2),7,5);
  ell(head,side*.10,-.005,.131,.034,.024,.027,lip,10,7);
  for(let i=0;i<3;i++){let x=side*(.028+i*.038);let o=ell(head,x,-.108+Math.abs(x)*.04,.178-Math.abs(x)*.12,.016,.027-(i%2)*.005,.014,tooth,8,6);o.rotation.z=side*.16;ell(head,x,.004-Math.abs(x)*.12,.183-Math.abs(x)*.13,.013,.018,.012,tooth,8,6)}
 }
 const tail=group(body,0,-.039,-.17);ell(tail,0,-.015,-.045,.055,.048,.095,back,10,7);
 const arms=[],legs=[];for(const side of [-1,1]){
  const arm=group(body,side*.125,-.012,.025);link(arm,[0,0,0],[side*.044,-.070,.043],.033,.026,skin,9);link(arm,[side*.044,-.070,.043],[side*.024,-.095,.079],.026,.018,skin,9);ell(arm,side*.025,-.091,.084,.036,.019,.036,lip,9,6);arms.push(arm);
  const hip=group(root,side*.092,.19,-.045);hip.name='TolikLeg';ell(hip,0,-.035,-.020,.070,.075,.069,back,11,8);
  const shin=group(hip,0,-.082,-.030);link(shin,[0,0,0],[side*.015,-.070,.034],.034,.024,skin,9);
  const foot=group(shin,side*.015,-.075,.035);ell(foot,0,0,.025,.060,.022,.086,lip,10,6);for(let j=-1;j<=1;j++)ell(foot,j*.033,0,.091-Math.abs(j)*.019,.018,.017,.041,lip,9,6);
  legs.push({hip,shin,foot});
 }
 const rig={root,body,head,tail,arms,legs};batchMovingGroups(root);poseTolik(rig,0);return rig;
}
function poseTolik(rig,t){
 const u=((t%16)+16)%16/16,point=TOLIK_ROUTE.getPointAt(u),dir=TOLIK_ROUTE.getTangentAt(u),phase=t*17;
 rig.root.position.copy(point);rig.root.position.y=.008;
 rig.root.rotation.y=Math.atan2(dir.x,dir.z);rig.body.position.y=.30+.018*Math.sin(phase*2);rig.body.rotation.x=.10+.045*Math.cos(phase*2);rig.head.rotation.y=.085*Math.sin(phase*.5);rig.tail.rotation.y=.27*Math.sin(phase);
 for(let i=0;i<2;i++){
  const a=phase+i*Math.PI,leg=rig.legs[i];leg.hip.rotation.x=.54*Math.sin(a);leg.shin.rotation.x=.55*Math.max(0,Math.cos(a));leg.foot.rotation.x=-leg.hip.rotation.x-leg.shin.rotation.x;rig.arms[i].rotation.x=-.43*Math.sin(a);
 }
 // Keep both animated soles above floor level; no sliding vertically through floorboards.
 rig.root.updateWorldMatrix(true,true);let low=Infinity;for(const l of rig.legs)low=Math.min(low,new T.Box3().setFromObject(l.foot).min.y);
 if(low<.009)rig.root.position.y+=.009-low;
}
function tickGlebPets(t){
 if(glebFishRig)poseBetta(glebFishRig,t);
 if(tolikRig){
  // The pets are not collidable game targets. Keep the player and major boss events' walkways clear.
  tolikRig.root.visible=mode==='play'&&!transitionAnim&&!horror&&!slavikEvent&&!s?.winner;
  if(tolikRig.root.visible)poseTolik(tolikRig,t);
 }
}

// Final room: every shelf object is independent, three-dimensional scenery.
// The empty right-hand aisle and the character's space are kept free of furniture.
function facetedStrand(p,points,widths,material){
 const rows=points.map((a,i)=>[...a,widths[i]]),positions=[],indices=[];
 for(let i=0;i<rows.length;i++){
  const [x,y,z,w]=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],t=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
  let u=new T.Vector3(0,0,1);u.addScaledVector(t,-u.dot(t));if(u.lengthSq()<.01)u.set(1,0,0).addScaledVector(t,-t.x);u.normalize();let v=t.clone().cross(u).normalize();
  for(let n=0;n<6;n++){const q=n*Math.PI/3;positions.push(x+w*(u.x*Math.cos(q)*.65+v.x*Math.sin(q)),y+w*(u.y*Math.cos(q)*.65+v.y*Math.sin(q)),z+w*(u.z*Math.cos(q)*.65+v.z*Math.sin(q)))}
 }
 for(let i=0;i<rows.length-1;i++)for(let n=0;n<6;n++){let a=i*6+n,b=i*6+(n+1)%6;indices.push(a,b,a+6,b,b+6,a+6)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();return mesh(p,geo,material)
}
function alfredoShelf(parent){
 const s=shelf(parent,-3.08,-4.15);s.name='AlfredoDisplayShelf';
 for(let a=0;a<3;a++)crate(s,-.5+a*.48,.94,0,.36,.28,.39);
 const wood=mat(0xb38852,.94,0,'wood'),shade=mat(0x916540,.94),blue=mat(0x1385bd,.71),bright=mat(0x39b6e5,.75),deep=mat(0x0e659d,.81);
 const wig=group(s,-.36,1.719,.035);wig.name='AlfredoBlueWig';wig.rotation.y=.23;
 cyl(wig,.155,.187,.055,shade,0,.028,0,0,0,0,10);cyl(wig,.054,.072,.062,wood,0,.084,0,0,0,0,10);
 ell(wig,0,.151,0,.16,.09,.092,wood,8,5);cyl(wig,.044,.058,.10,wood,0,.231,0,0,0,0,10);ell(wig,0,.34,.007,.105,.135,.095,wood,10,7);
 ell(wig,0,.405,-.025,.128,.116,.107,blue,11,7);
 // Individually tapered, swept locks surround a single scalp, with a wooden face visible from the front.
 for(let k=0;k<11;k++){const a=k*2*Math.PI/11,xx=Math.sin(a),zz=Math.cos(a);if(zz>.70)continue;facetedStrand(wig,[[xx*.044,.493,zz*.023-.012],[xx*.112,.428,zz*.098],[xx*.135,.343,zz*.107],[xx*.112+.018*Math.sin(k),.278,zz*.107],[xx*.166,.284+(.015*Math.cos(k)),zz*.098]], [.028,.058,.064,.043,.001],k%3===0?bright:k%3===1?blue:deep)}
 for(const q of [-1,1]){facetedStrand(wig,[[q*.01,.492,.007],[q*.060,.459,.084],[q*.093,.411,.109],[q*.145,.383,.082],[q*.17,.407,.071]], [.027,.063,.068,.035,.001],bright);facetedStrand(wig,[[q*.035,.453,.078],[q*.089,.391,.103],[q*.115,.318,.08],[q*.085,.284,.10],[q*.158,.293,.059]], [.025,.050,.052,.034,.001],blue)}
 facetedStrand(wig,[[-.018,.493,.045],[-.046,.452,.116],[-.069,.408,.132],[-.113,.384,.115],[-.138,.392,.082]],[.018,.052,.050,.027,.001],bright);
 const toy=group(s,.40,1.722,.065);toy.name='AlfredoGoldenMechanic';toy.rotation.y=-.12;
 const ochre=mat(0xe4bc3e,.96,0,'skin'),denim=mat(0x385d87,.96,0,'wall'),black=mat(0x252326,.91),silver=mat(0x99938c,.53,.42,'metal'),cream=mat(0xeae0ba,.85),pupil=mat(0x302722,.6);
 for(let q of [-1,1]){ell(toy,q*.063,.038,.018,.053,.035,.067,black,14,10);link(toy,[q*.107,.24,0],[q*.151,.138,.016],.039,.028,ochre,10);ell(toy,q*.151,.126,.026,.034,.033,.033,black,12,8)}
 ell(toy,0,.26,0,.129,.205,.112,ochre,18,14);ell(toy,0,.145,.005,.126,.087,.109,denim,18,10);bevel(toy,.17,.125,.027,.014,denim,0,.202,.101);bevel(toy,.076,.057,.012,.008,denim,0,.191,.121);
 for(let q of [-1,1]){link(toy,[q*.108,.238,.052],[q*.072,.263,.093],.016,.016,denim,8);ell(toy,q*.071,.244,.117,.012,.012,.005,silver,10,7);for(let i=0;i<6;i++)box(toy,.008,.003,.004,cream,q*.034,.169+i*.008,.13)}
 bevel(toy,.246,.096,.054,.018,black,0,.339,.09);bevel(toy,.224,.083,.027,.016,silver,0,.339,.121);
 for(let q of [-1,1]){ell(toy,q*.051,.34,.143,.040,.034,.015,cream,16,12);ell(toy,q*.052,.34,.158,.017,.019,.006,pupil,12,9);ell(toy,q*.048,.349,.165,.006,.006,.003,cream,8,6)}
 ell(toy,0,.272,.106,.056,.024,.012,pupil,16,10);ell(toy,0,.266,.117,.040,.009,.006,mat(0xbc7768,.9),12,8);ell(toy,0,.282,.115,.045,.008,.006,cream,12,8);
 for(let j=0;j<3;j++)link(toy,[-.025+j*.023,.445,-.003],[-.047+j*.032,.485,.013],.006,.002,black,7);
 const award=group(s,.10,2.469,.045);award.name='AlfredoCinemaAward';award.rotation.y=-.15;let gold=mat(0xc69a40,.41,.72,'metal'),base=mat(0x252326,.65,.3);
 cyl(award,.138,.152,.062,base,0,.032,0,0,0,0,12);cyl(award,.101,.115,.033,gold,0,.077,0,0,0,0,12);sign(award,'КИНО',.14,.033,0,.033,.146,{bg:'#211b13',fg:'#edcb80',size:50,crisp:true});
 for(let q of [-1,1]){link(award,[q*.032,.099,0],[q*.030,.226,0],.025,.032,gold,7);link(award,[q*.049,.326,0],[q*.085,.363,.016],.025,.021,gold,8);link(award,[q*.085,.363,.016],[q*.021,.405,.047],.021,.017,gold,8)}
 ell(award,0,.273,0,.070,.075,.040,gold,10,8);ell(award,0,.368,0,.038,.045,.034,gold,9,7);
 const star=new T.Shape();for(let j=0;j<10;j++){let a=Math.PI/2+j*Math.PI/5,r=j%2?.028:.062,x=Math.cos(a)*r,y=Math.sin(a)*r;if(j===0)star.moveTo(x,y);else star.lineTo(x,y)}star.closePath();mesh(award,new T.ExtrudeGeometry(star,{depth:.014,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1}),gold,0,.451,.025);
 batchMovingGroups(s);
}
function slayTrophy(p,x,y,z){
 const g=group(p,x,y,z);g.name='GlebSlayKingTrophy';const steel=mat(0xaca8a9,.31,.8,'metal'),dark=mat(0x312c31,.38,.7),red=mat(0xc51e10,.28,.43),ruby=mat(0xf44913,.23,.49);
 cyl(g,.15,.17,.074,steel,0,.037,0,0,0,0,10);sign(g,'SLAY KING',.22,.041,0,.039,.159,{bg:'#30252a',fg:'#e6d3bf',size:44,crisp:true});
 cyl(g,.039,.112,.12,dark,0,.137,0,0,0,0,7);cyl(g,.067,.039,.115,steel,0,.247,0,0,0,0,6);
 const heart=[[-.135,.038],[-.112,.112],[-.073,.143],[-.015,.11],[0,.077],[.04,.133],[.095,.139],[.142,.081],[.132,.019],[.076,-.049],[0,-.116],[-.068,-.055]];
 const verts=[0,.025,.076];for(const q of heart)verts.push(q[0],q[1],0);verts.push(0,.025,-.054);let indices=[];for(let i=0;i<heart.length;i++){const a=i+1,b=(i+1)%heart.length+1;indices.push(0,b,a,heart.length+1,a,b)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();for(let i=0;i<heart.length;i++)geo.addGroup(i*6,6,i%3===0?1:0);mesh(g,geo,[red,ruby],0,.365,.035);
 for(let i=0;i<9;i++){let a=i*Math.PI*2/9;let r=.15+(i%2?.044:.075),v=[Math.cos(a)*r,.365+Math.sin(a)*r,-.025];link(g,[Math.cos(a)*.075,.365+Math.sin(a)*.075,-.015],v,.028,.001,steel,4)}
 g.scale.setScalar(.84);batchMovingGroups(g)
}
function makeVeraPeek(){
 const g=group(exitDoor.parent,-.47,1.32,-.59);g.name='VeraDoorPeek';
 const hoodie=mat(0x83546b,.94,0,'wall'),hair=mat(0x49332d,.92,0,'wood'),hair2=mat(0x77594b,.89,0,'wood'),skin=mat(0xc69b86,.88,0,'skin'),dark=mat(0x392722,.97),white=mat(0xc2b1a3,.9);
 // A full upper-body figure, with a hood and long hair, leans into the actual door opening.
 ell(g,0,-.02,-.025,.185,.29,.12,hoodie,10,7);ell(g,0,.12,-.042,.195,.16,.116,hoodie,10,7);
 cyl(g,.046,.054,.108,skin,0,.26,.012,0,0,0,9);
 let head=group(g,.027,.414,.022);head.name='VeraFace';
 ell(head,0,.01,-.043,.121,.155,.112,hair,18,12);ell(head,0,-.007,.016,.088,.119,.081,skin,22,16);ell(head,0,-.07,.024,.071,.056,.061,skin,16,12);
 // Stylized features modeled in relief; the supplied portrait is not published as a raw photo.
 const iris=mat(0x675342,.64),lip=mat(0x8e514a,.87),brow=mat(0x50342b,.94);
 for(let q of [-1,1]){ell(head,q*.039,.020,.083,.027,.014,.009,dark,10,7);ell(head,q*.038,.021,.089,.023,.010,.007,white,12,7);ell(head,q*.039,.020,.096,.009,.010,.004,iris,10,7);ell(head,q*.039,.021,.099,.004,.006,.003,dark,8,6);let br=ell(head,q*.040,.047,.085,.029,.006,.006,brow,9,5);br.rotation.z=q*.10;}
 ell(head,0,-.013,.083,.017,.031,.017,skin,10,7);ell(head,0,-.033,.099,.020,.013,.012,skin,10,7);ell(head,0,-.061,.080,.030,.008,.008,lip,10,6);ell(head,0,-.064,.084,.023,.003,.004,dark,10,5);
 ell(head,0,.091,-.007,.105,.057,.095,hair,18,12);for(const q of [-1,1])for(let i=0;i<5;i++){let dx=i*.008;facetedStrand(head,[[q*(.008+dx),.137,-.002],[q*(.061+dx),.10,.049],[q*(.074+dx),.025,.07],[q*(.09+dx),-.13,.064],[q*(.082+dx),-.26,.076],[q*(.09+dx),-.40,.055]],[.015,.022,.021,.02,.014,.001],i%3===0?hair2:hair)}
 for(let q of [-1,1]){facetedStrand(head,[[q*.031,.127,.013],[q*.084,.066,.059],[q*.096,-.09,.053],[q*.083,-.22,.068],[q*.115,-.34,.039]], [.034,.049,.043,.035,.002],hair);facetedStrand(head,[[q*.058,.101,.05],[q*.095,-.02,.087],[q*.106,-.16,.089],[q*.087,-.29,.085],[q*.112,-.35,.04]], [.014,.026,.027,.026,.001],hair2);link(g,[q*.14,.12,-.018],[q*.16,-.13,.02],.052,.044,hoodie,9);link(g,[q*.032,.17,.104],[q*.04,-.085,.11],.004,.003,white,6)}
 return {root:g,hand:head}
}
function alfredoRifle(){
 const g=group(null),steel=mat(0x51545e,.56,.58,'metal'),dark=mat(0x252931,.71,.46,'metal'),wood=mat(0xbc7343,.86,.06,'wood'),woodSide=mat(0x8c4e31,.86,.06,'wood'),rubber=mat(0x25262c,.87,.13);
 // Original low-poly game prop, wooden stock and fore-end; all parts remain attached.
 loft(g,[[.31,.14,.058,.058],[.46,.126,.075,.066],[.62,.105,.092,.094],[.84,.086,.093,.112],[.89,.086,.085,.105]],wood,6);
 loft(g,[[.875,.086,.087,.108],[.932,.086,.087,.111],[.95,.086,.079,.102]],rubber,6);
 loft(g,[[-.29,.146,.083,.086],[-.22,.148,.098,.101],[.20,.148,.098,.101],[.33,.142,.083,.082]],dark,8);
 loft(g,[[-.23,.238,.083,.038],[-.13,.25,.095,.041],[.22,.25,.095,.041],[.31,.227,.072,.040]],steel,6);
 loft(g,[[-.69,.13,.066,.066],[-.65,.133,.100,.071],[-.34,.134,.103,.08],[-.28,.14,.083,.079]],wood,6);
 for(let q of [-1,1]){loft(g,[[-.66,.196,.075,.033],[-.59,.208,.082,.043],[-.34,.211,.085,.042],[-.29,.2,.075,.033]],woodSide,6);break}
 cyl(g,.039,.042,.46,dark,0,.19,-.84,Math.PI/2,0,0,10);cyl(g,.053,.053,.07,steel,0,.19,-1.035,Math.PI/2,0,0,10);cyl(g,.031,.031,.006,rubber,0,.19,-1.072,Math.PI/2,0,0,12);
 bevel(g,.098,.065,.09,.009,steel,0,.19,-.72);bevel(g,.085,.07,.07,.009,dark,0,.215,-.92);bevel(g,.050,.07,.05,.007,steel,0,.262,-.94);
 let guard=ring(g,.072,.012,steel,0,.035,.215,0,Math.PI/2,0,16);guard.scale.set(.9,1.25,1);
 let grip=link(g,[0,.111,.275],[0,-.117,.384],.055,.061,wood,7);bevel(g,.116,.04,.085,.008,woodSide,0,-.116,.38);
 const mag=group(g);mag.name='RifleMagazine';
 // A curved faceted decorative magazine profile, tucked securely into the receiver.
 const profile=[[-.18,.114],[.067,.114],[.045,-.065],[-.015,-.165],[-.10,-.263],[-.19,-.302],[-.30,-.208],[-.225,-.139],[-.17,-.045]];
 const sh=new T.Shape();profile.forEach(([z,y],i)=>{if(!i)sh.moveTo(z,y);else sh.lineTo(z,y)});sh.closePath();const mg=new T.ExtrudeGeometry(sh,{depth:.117,bevelEnabled:true,bevelThickness:.009,bevelSize:.009,bevelSegments:1});mg.translate(0,0,-.0585);mg.rotateY(-Math.PI/2);mesh(mag,mg,dark); // profile x -> positive z
 for(let q of [-1,1])for(let i=0;i<2;i++){const a=.035+i*.047;link(mag,[q*.071,.055,-.13+a],[q*.071,-.105,-.145+a],.009,.008,steel,5);link(mag,[q*.071,-.105,-.145+a],[q*.071,-.240,-.258+a],.008,.005,steel,5)}
 for(let q of [-1,1]){bevel(g,.011,.078,.35,.004,steel,q*.097,.145,.025);for(let z of [-.12,.025,.17])cyl(g,.013,.013,.008,dark,q*.107,.148,z,0,0,Math.PI/2,10)}
 g.userData.muzzle=[0,.19,-1.08];g.userData.grips=[[-.10,.11,-.46],[.10,.086,.28]];g.scale.setScalar(.88);return g;
}

function glebDecor(p){
 const g=group(p);g.name='GlebInterior';
 const iron=mat(0x282226,.88,.34,'metal'),walnut=mat(0x664238,.91,.05,'wood'),edge=mat(0x9a6e50,.86,.04,'wood'),cream=mat(0xc0ad95,.86,0,'wall'),black=mat(0x201c1c,.89,.1),gold=BRASS();
 const shelf=group(g,-2.62,0,-3.93);shelf.name='GlebDisplayShelf';
 // Broad sturdy shelves beneath a steel frame; contents never touch the posts or the shelf above.
 for(const x of [-.90,.90])for(const z of [-.32,.32])box(shelf,.065,2.77,.065,iron,x,1.385,z);
 for(const y of [.22,.83,1.44,2.04,2.68]){bevel(shelf,1.84,.075,.73,.015,walnut,0,y,0);box(shelf,1.77,.03,.021,edge,0,y-.012,.369)}
 for(const x of [-.88,.88])box(shelf,.035,2.45,.036,iron,x,1.44,-.38);
 // Stock car, metallic paint, sculpted cabin, separate wheels and transparent-looking windows.
 const car=group(shelf,-.21,2.735,.015);car.name='GlebModelCar';car.rotation.y=-.12;
 const paint=mat(0x9a9da0,.4,.58,'metal'),rubber=mat(0x222020,.96,.02),glass=mat(0x253644,.21,.6),chrome=mat(0xa6a6a0,.28,.8);
 bevel(car,1.19,.145,.41,.035,paint,0,.138,0);bevel(car,1.22,.055,.424,.016,iron,0,.085,0);bevel(car,.51,.125,.36,.025,paint,-.08,.262,0);
 // A sloped window band follows the roof rather than floating over it.
 bevel(car,.48,.079,.367,.014,glass,-.08,.261,0);
 for(const x of [-.35,.20]){let win=box(car,.017,.108,.335,glass,x,.244,0,0,0,x<0?-.49:.53);win.name='ModelCarWindshield'}
 bevel(car,.45,.045,.36,.012,paint,-.08,.322,0);for(const x of [-.08,.04])for(const z of [-.187,.187])box(car,.018,.081,.013,paint,x,.261,z);
 for(const x of [-.39,.38])for(const z of [-.22,.22]){cyl(car,.108,.108,.058,rubber,x,.108,z,Math.PI/2,0,0,18);cyl(car,.069,.069,.011,chrome,x,.108,z+Math.sign(z)*.033,Math.PI/2,0,0,14);for(let n=0;n<6;n++){let a=n*Math.PI/3;box(car,.048,.009,.009,iron,x+.032*Math.cos(a),.108+.032*Math.sin(a),z+Math.sign(z)*.040,0,0,a)}}
 for(const z of [-.135,.135]){box(car,.022,.038,.088,mat(0xe4d5b9,.35,.3),.599,.158,z);box(car,.023,.042,.087,mat(0xaa2f23,.45,.2),-.598,.159,z)}
 box(car,.02,.067,.17,iron,.609,.117,0);for(const z of [-.19,.19])bevel(car,.34,.018,.012,.003,chrome,-.03,.168,z);
 // Potted trailing ivy, arranged outside the car's silhouette.
 const ivy=group(shelf,.67,2.72,.085);ivy.name='GlebIvy';const leaf=mat(0x395b28,.92),leafLight=mat(0x6a8240,.94),pot=mat(0x826550,.95,0,'wall');
 cyl(ivy,.122,.091,.205,pot,0,.102,0,0,0,0,14);cyl(ivy,.112,.112,.015,black,0,.205,0);ring(ivy,.116,.016,pot,0,.207,0,Math.PI/2);
 const r=srand(14105);for(let j=0;j<4;j++){let points=[[0,.20,0]];for(let n=0;n<7;n++){let x=.05+j*.035+.04*Math.sin(n*.8+j),y=.26-n*.108,z=.05+.035*j+.043*n+.018*Math.cos(n);points.push([x,y,z]);let l=ell(ivy,x+(n%2?-.048:.05),y,z+.035,.064,.03,.035,n%2?leaf:leafLight,8,6);l.rotation.z=(n%2?1:-1)*.65}cable(ivy,points,0x40572b,.008)}
 // Two original little collectible figures on the open central shelf.
 function collectible(name,x,red){
  const q=group(shelf,x,2.084,.11);q.name=name;const skin=mat(red?0xc29976:0xefc69a,.95),shirt=mat(red?0xb83c25:0x315e8b,.9),trousers=mat(red?0x30546f:0x4a4240,.92),hair=mat(red?0x6e3d21:0x49382a,.94);
  for(const a of [-1,1]){bevel(q,.09,.06,.12,.016,black,a*.070,.03,.014);bevel(q,.08,.105,.08,.013,trousers,a*.069,.104,0)}
  bevel(q,.205,.157,.128,.03,shirt,0,.225,0);
  for(const a of [-1,1]){let arm=link(q,[a*.105,.278,0],[a*.155,.186,.035],.040,.033,shirt,9);ell(q,a*.157,.18,.043,.039,.037,.036,skin,9,6)}
  ell(q,0,.386,0,.139,.144,.123,skin,13,9);ell(q,0,.455,-.016,.14,.083,.12,hair,12,8);
  for(const a of [-1,1]){ell(q,a*.13,.390,0,.027,.039,.025,skin,8,6);ell(q,a*.049,.39,.112,.022,.023,.011,black,9,6);ell(q,a*.045,.397,.121,.006,.007,.004,cream,6,5)}
  ell(q,0,.352,.121,.034,.010,.008,mat(0x6a463c,.85),8,5);
  if(red){for(let i=0;i<5;i++){let f=ell(q,(i-2)*.049,.493+(.04*(1-Math.abs(i-2)/2)),.006,.044,.069,.048,hair,8,6);f.rotation.z=(i-2)*-.3}box(q,.14,.031,.023,gold,0,.254,.071)}
  else{ell(q,-.058,.44,.067,.086,.049,.067,hair,10,7);ell(q,.075,.441,.047,.067,.055,.075,hair,10,7);box(q,.092,.032,.019,cream,0,.247,.067)}
 }
 collectible('GlebFigureRed',-.48,true);collectible('GlebFigureBlue',.19,false);
 const can=group(shelf,.64,2.084,.04);cyl(can,.068,.068,.25,mat(0x802620,.6,.22,'metal'),0,.125,0);cyl(can,.069,.069,.012,chrome,0,.255,0);ring(can,.050,.007,chrome,0,.264,0,Math.PI/2);sign(can,'141',.12,.08,0,.14,.069,{bg:'#5b2523',fg:'#dbbba0',size:48,crisp:true});
 // Glass fish bowl: gravel, aquatic plants, an animated red-blue betta and a real transparent shell.
 const tank=group(shelf,-.33,1.49,.08);tank.name='GlebFishBowl';tank.scale.setScalar(1.23);
 const gravel=mat(0x8e7252,.97,0,'wall'),water=new T.MeshPhysicalMaterial({color:0x4e8c82,transparent:true,opacity:.22,roughness:.17,metalness:.1,depthWrite:false}),shell=new T.MeshPhysicalMaterial({color:0xc2e0d9,transparent:true,opacity:.23,roughness:.09,metalness:.14,depthWrite:false,side:T.DoubleSide});
 let profile=[new T.Vector2(.03,0),new T.Vector2(.17,.007),new T.Vector2(.224,.055),new T.Vector2(.262,.145),new T.Vector2(.244,.265),new T.Vector2(.182,.355),new T.Vector2(.147,.385)];
 cyl(tank,.174,.164,.027,gravel,0,.028,0,0,0,0,22);for(let n=0;n<26;n++){let a=r()*6.28,rad=Math.sqrt(r())*.15;ell(tank,Math.cos(a)*rad,.05,Math.sin(a)*rad,.028,.018,.025,n%3?gravel:cream,7,5)}
 for(let i=0;i<5;i++){let x=(i-2)*.055,z=-.086;for(let j=0;j<3;j++){let l=ell(tank,x+.014*Math.sin(j),.056+j*.021,z,.018,.032,.015,j%2?leaf:leafLight,7,5);l.rotation.z=(i-2)*.21+j*.12}}
 glebFishRig=makeBetta(tank);
 cyl(tank,.221,.218,.006,water,0,.295,0,0,0,0,32).castShadow=false;
 let bowl=mesh(tank,new T.LatheGeometry(profile,32),shell);bowl.castShadow=false;bowl.receiveShadow=false;bowl.renderOrder=2;
 ring(tank,.147,.009,cream,0,.385,0,Math.PI/2,0,0,28);ring(tank,.165,.009,chrome,0,.017,0,Math.PI/2,0,0,26);
 // An original framed portrait on the little shelf shares the game's character art.
 const snapshot=group(shelf,.48,1.66,.08);snapshot.name='GlebShelfPhoto';snapshot.rotation.z=-.09;
 bevel(snapshot,.33,.365,.05,.01,edge);mesh(snapshot,new T.PlaneGeometry(.275,.30),new T.MeshStandardMaterial({map:portraitTexture('gleb'),color:0xa99a8f,roughness:.86}),0,0,.031);
 box(snapshot,.075,.20,.035,iron,0,-.08,-.09,.38,0,0);
 for(let i=0;i<3;i++){bevel(shelf,.37,.075,.39,.009,mat([0x665145,0x3c3934,0x7d483a][i],.94,0,'wood'),.12+i*.07,.904+i*.08,-.04)}
 slayTrophy(shelf,-.50,.872,.09);
 // Low wall-mounted, open cubby cabinet on the left side, with books and cups.
 const cubby=group(g,-4.10,2.03,-1.82);cubby.name='GlebWallCabinet';cubby.rotation.y=Math.PI/2;
 const pale=mat(0x93806a,.94,0,'wood'),inside=mat(0x59483c,.94,0,'wood');
 box(cubby,1.54,.99,.053,inside,0,0,-.193);for(const x of [-.77,.77])bevel(cubby,.075,1.04,.43,.012,pale,x,0,0);for(const y of [-.52,0,.52])bevel(cubby,1.53,.061,.43,.009,pale,0,y,0);box(cubby,.054,.99,.41,pale,0,0,0);for(const a of [-1,1])for(const y of [-.54,.54])screw(cubby,a*.61,y,.224,Math.PI/2);
 for(let i=0;i<4;i++){let h=.25+(i%3)*.06;box(cubby,.115,h,.21,mat([0x6c2d27,0x423e39,0x88735b,0x514b44][i],.93,0,'wall'),-.65+i*.147,.035+h/2,-.01,0,0,i===3?.10:0);for(let k of [.1,.83])box(cubby,.10,.018,.012,cream,-.65+i*.147,.035+h*k,.101)}
 for(let i=0;i<3;i++){let x=.22+i*.18;cyl(cubby,.069,.066,.235,mat([0x746c5d,0x6c3128,0x777b76][i],.74,.22,'metal'),x,.148,.025);cyl(cubby,.071,.071,.017,chrome,x,.27,.025)}
 for(let i=0;i<3;i++)bevel(cubby,.43,.067,.27,.012,mat([0x8b7b62,0x654b3e,0x456064][i],.95,0,'wood'),.35,-.455+i*.07,.014);
 cyl(cubby,.09,.07,.17,cream,-.40,-.40,.035);ring(cubby,.060,.012,cream,-.307,-.40,.035,0,0,0,16);
 // A distinct, original vintage crime-poster, in the same position and tone as the reference.
 const poster=group(g,1.68,2.56,-4.40);poster.name='GlebNoirPoster';poster.rotation.z=-.026;
 bevel(poster,.99,1.35,.065,.016,walnut);
 const cn=document.createElement('canvas');cn.width=640;cn.height=900;const c=cn.getContext('2d');
 c.fillStyle='#be9a71';c.fillRect(0,0,640,900);const grad=c.createLinearGradient(0,0,640,900);grad.addColorStop(0,'#e1c49b');grad.addColorStop(.58,'#b49575');grad.addColorStop(1,'#634438');c.fillStyle=grad;c.fillRect(21,21,598,858);
 for(let n=0;n<1900;n++){c.fillStyle=n%2?'rgba(75,35,25,.07)':'rgba(250,220,165,.10)';c.fillRect(r()*640,r()*900,2+r()*22,2+r()*9)}
 c.fillStyle='#6b251d';c.font='bold 100px serif';c.textAlign='center';c.fillText('СЕМЬЯ',320,160,554);c.font='bold 30px monospace';c.fillText('ОТДЕЛЕНИЕ 141',320,211);
 // Hand-drawn suited figure and distant city, not a copied TV-series graphic.
 for(let n=0;n<11;n++){let x=30+n*55,h=80+r()*180;c.fillStyle='#8c6954';c.fillRect(x,680-h,38,h);for(let j=0;j<4;j++){c.fillStyle='#c29d6e';c.fillRect(x+8,680-h+16+j*25,6,9)}}
 c.fillStyle='#302423';c.beginPath();c.moveTo(117,797);c.lineTo(156,540);c.lineTo(229,428);c.lineTo(246,405);c.lineTo(394,405);c.lineTo(445,450);c.lineTo(497,544);c.lineTo(533,797);c.closePath();c.fill();
 c.fillStyle='#744b36';c.beginPath();c.ellipse(319,339,79,112,-.055,0,6.283);c.fill();c.fillStyle='#2d211b';c.beginPath();c.ellipse(319,300,85,73,-.12,3.0,6.4);c.fill();c.fillRect(257,330,118,22);c.fillStyle='#b59577';c.beginPath();c.moveTo(256,437);c.lineTo(320,587);c.lineTo(383,437);c.lineTo(320,475);c.closePath();c.fill();c.fillStyle='#71362a';c.beginPath();c.moveTo(310,470);c.lineTo(331,470);c.lineTo(345,569);c.lineTo(320,601);c.lineTo(299,568);c.closePath();c.fill();
 c.fillStyle='#dfb78a';c.font='bold 30px serif';c.fillText('НИКТО НЕ УХОДИТ ПРОСТО ТАК',320,835,550);
 const tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
 const art=mesh(poster,new T.PlaneGeometry(.935,1.29),new T.MeshStandardMaterial({map:tx,roughness:.88}),0,0,.04);art.name='GlebNoirPosterFace';art.castShadow=false;
 // No loose crates on the floor, no decorative objects on item pads.
 // Batch static material groups without flattening named props or transparent glass.
 batchMovingGroups(g);return g;
}

// Slavik: original articulated low-poly robot based on the supplied drawing.
// Rounded cyan shells, dark face, pale eyes, pink heart and antenna.
const SLAVIK_HOME=new T.Vector3(-3.22,0,-2.46),SLAVIK_STRIKE=new T.Vector3(-3.02,0,.28);
let slavikRig=null,slavikEvent=null,tableRig=null,onlineSlaviks={},onlineSlavikEvent=null,localLeylaPets=[];
function makeSlavik(p){
 const root=group(p,...SLAVIK_HOME.toArray());root.name='SlavikRobot';
 const cyan=mat(0x9ed4d7,.67,.15,'metal'),edge=mat(0x6a969d,.73,.28,'metal'),navy=mat(0x243b4c,.52,.33,'metal'),joint=mat(0x293438,.68,.46,'metal'),pink=glow(0xf79db8,.35),white=glow(0xeaffff,.95);
 // Extrude rounded rectangular industrial panels, not an image pasted on a box.
 function rounded(parent,w,h,d,r,m,x,y,z){
  const q=new T.Shape(),a=w/2,b=h/2;
  q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b);
  const bvl=Math.min(.012,d*.22),dep=Math.max(.001,d-2*bvl);const geo=new T.ExtrudeGeometry(q,{depth:dep,bevelEnabled:true,bevelSize:bvl,bevelThickness:bvl,bevelSegments:1,curveSegments:4,steps:1});geo.translate(0,0,-dep/2);
  return mesh(parent,geo,m,x,y,z)
 }
 const body=group(root,0,.91,0);body.name='SlavikTorso';
 rounded(body,.74,.81,.45,.20,cyan,0,.40,0);rounded(body,.60,.21,.43,.075,edge,0,.08,0);
 // recessed service badge, sculpted pink heart in the centre of the chest.
 cyl(body,.205,.205,.033,navy,0,.45,.235,Math.PI/2,0,0,24);
 const heart=new T.Shape();heart.moveTo(0,-.116);heart.bezierCurveTo(-.055,-.065,-.153,.008,-.138,.077);heart.bezierCurveTo(-.126,.148,-.042,.144,0,.087);heart.bezierCurveTo(.042,.144,.126,.148,.138,.077);heart.bezierCurveTo(.153,.008,.055,-.065,0,-.116);
 const hg=new T.ExtrudeGeometry(heart,{depth:.014,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1,curveSegments:5});
 const badge=mesh(body,hg,pink,0,.45,.253);badge.name='SlavikHeart';
 for(const x of [-.245,.245]){rounded(body,.032,.24,.011,.014,edge,x,.53,.222);for(let z of [-1,1])cyl(body,.019,.019,.010,joint,x,.18+.08*z,.235,Math.PI/2,0,0,8)}
 cyl(body,.158,.158,.14,navy,0,.845,0);cyl(body,.133,.133,.10,edge,0,.91,0);
 const head=group(body,0,1.22,0);head.name='SlavikHead';
 rounded(head,.91,.86,.61,.255,cyan,0,0,0);rounded(head,.745,.50,.078,.15,edge,0,-.008,.300);
 const face=rounded(head,.687,.456,.063,.133,navy,0,-.008,.340);face.name='SlavikFace';
 for(const x of [-.145,.145]){
  const eye=ell(head,x,.033,.377,.058,.081,.013,white,12,8);eye.name='SlavikEye';
  rounded(head,.126,.25,.25,.05,navy,x<0?-.469:.469,-.006,-.025);
  cyl(head,.078,.078,.025,edge,x<0?-.538:.538,-.006,-.025,0,0,Math.PI/2,16);
 }
 // The ears are a pair; the white smile is a thin curved raised light.
 cable(head,[[-.115,-.075,.382],[-.074,-.105,.384],[0,-.117,.385],[.074,-.105,.384],[.115,-.075,.382]],0xe5faff,.009);
 cyl(head,.023,.023,.18,joint,0,.50,0,0,0,0,8);
 ell(head,0,.613,0,.068,.071,.068,pink,9,6);
 rounded(head,.18,.077,.20,.034,edge,0,.418,0);
 // The drawing has no legs; add original compact jointed legs and feet.
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const shoulder=group(root,side*.42,1.58,0);ell(shoulder,0,0,0,.125,.129,.125,navy,12,8);cyl(shoulder,.089,.089,.056,edge,side*.09,0,0,0,0,Math.PI/2,12);
  const upper=group(root),lower=group(root),elbow=group(root),fist=group(root);
  rounded(upper,.188,.35,.21,.066,cyan,0,0,0);rounded(lower,.205,.35,.22,.07,cyan,0,0,0);
  ell(elbow,0,0,0,.099,.098,.099,joint,10,7);ring(elbow,.078,.014,edge,0,0,0,0,Math.PI/2,0,12);
  rounded(fist,.23,.17,.22,.058,cyan);for(let k=-1;k<=1;k++)rounded(fist,.016,.09,.013,.007,edge,k*.055,-.01,.108);
  fist.name='SlavikFist';arms.push({side,shoulder,upper,lower,elbow,fist});
  const hip=group(root,side*.215,.91,0),shin=group(hip,0,-.405,0),foot=group(shin,0,-.385,.045);
  ell(hip,0,0,0,.135,.11,.13,navy,10,7);rounded(hip,.24,.34,.25,.062,cyan,0,-.20,0);
  ell(shin,0,0,0,.118,.10,.118,joint,10,7);rounded(shin,.245,.31,.25,.06,cyan,0,-.18,0);rounded(foot,.275,.17,.38,.052,edge,0,-.02,.045);rounded(foot,.257,.038,.37,.017,navy,0,-.109,.045);
  legs.push({side,hip,shin,foot});
 }
 const rig={root,body,head,arms,legs};poseSlavik(rig,SLAVIK_HOME,.27,0,0,0);return rig;
}
function poseSlavik(rig,pos,yaw,gait,strike,lean){
 const {root,body,head,arms,legs}=rig;root.position.copy(pos);root.rotation.set(0,yaw,0);
 body.rotation.x=.12*lean;head.rotation.x=-.07*lean;head.rotation.y=.05*Math.sin(gait);
 for(const leg of legs){
  const f=Math.sin(gait)*leg.side;leg.hip.rotation.x=.30*f*(1-lean);leg.shin.rotation.x=Math.max(0,-f)*.40*(1-lean);leg.foot.rotation.x=-leg.hip.rotation.x-leg.shin.rotation.x;
  leg.hip.position.y=.91+.015*Math.abs(Math.sin(gait))* (1-lean);
 }
 const seg=(g,a,b)=>{g.position.copy(a).lerp(b,.5);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());g.scale.y=Math.max(.6,a.distanceTo(b)/.35)};
 for(const a of arms){
  const side=a.side,A=a.shoulder.position.clone(),walking=Math.sin(gait)*side*.16;
  const B=new T.Vector3(side*.43,1.23,walking),C=new T.Vector3(side*.43,.94+.015*Math.abs(walking),walking+.04);
  if(side===1){
   // Lift, then extend the forearm to hit the clear left-center edge of the tabletop.
   const raised=new T.Vector3(.43,1.81,.20),raisedFist=new T.Vector3(.40,2.01,.43);
   const elbowHit=new T.Vector3(.42,1.53,.39),fistHit=new T.Vector3(.40,1.226,.94);
   const w=Math.min(1,strike*2),hit=Math.max(0,strike*2-1);
   B.lerp(raised,w).lerp(elbowHit,hit);C.lerp(raisedFist,w).lerp(fistHit,hit);if(hit>0)C.z=T.MathUtils.lerp(raisedFist.z,fistHit.z,Math.min(1,hit*1.65));
  }
  seg(a.upper,A,B);seg(a.lower,B,C);a.elbow.position.copy(B);a.fist.position.copy(C);a.fist.quaternion.copy(a.lower.quaternion);
  // On contact, the flat underside of the fist meets the felt, not the table interior.
  if(side===1&&strike>.5)a.fist.quaternion.slerp(new T.Quaternion(),Math.max(0,strike*2-1));
 }
}
function resetSlavikPose(){
 if(slavikRig)poseSlavik(slavikRig,slavikRig.home||SLAVIK_HOME,slavikRig.homeYaw??.27,0,0,0);
 for(const rig of Object.values(onlineSlaviks))poseSlavik(rig,rig.home,rig.homeYaw,0,0,0);
 for(const g of [tableRig,rootItems])if(g)g.position.set(0,0,0);
}
function clearSlavik(){slavikEvent=null;const f=onlineSlavikEvent;onlineSlavikEvent=null;resetSlavikPose();f?.resolve(false)}
function buildOnlineSlaviks(state){
 for(const side of ['p','e'])if(seatCharacter(state,side)===4){
  const rig=makeSlavik(room),q=side==='p'?1:-1;rig.root.name='OnlineSlavik-'+side;
  rig.home=new T.Vector3(3.21,0,q*2.35);rig.homeYaw=-Math.PI/2;rig.strike=new T.Vector3(3.02,0,q*.97);
  onlineSlaviks[side]=rig;poseSlavik(rig,rig.home,rig.homeYaw,0,0,0);register(rig.root,{type:'slavik',side});
 }
}
function onlineSlavikPoseAt(rig,t){
 const sm=T.MathUtils.smoothstep,going=sm(t,0,1.65),back=sm(t,3.55,5.25),travel=going*(1-back),base=slavikPoseAt(t);
 // Walk down the right aisle on the owner's half, turning towards the table only to hit.
 const q=Math.sign(rig.home.z),pos=rig.home.clone().lerp(rig.strike,travel);
 const approach=q===1?Math.PI:-0,retreat=q===1?0:Math.PI;
 const yaw=t<1.65?T.MathUtils.lerp(approach,-Math.PI/2,sm(t,1.15,1.65)):t<3.55?-Math.PI/2:T.MathUtils.lerp(T.MathUtils.lerp(-Math.PI/2,retreat,sm(t,3.55,3.9)),-Math.PI/2,sm(t,4.85,5.25));
 return {...base,pos,yaw};
}
async function replayOnlineSlavik(side,after,result,valid,onImpact){
 if(!validSlavik(s,after,result,side)||!onlineSlaviks[side])throw Error('Slavik event mismatch');
 armed=false;dropHeld(true);closeHint();log('ГЛЕБ: Славик, помоги!');phoneSpeaker.reset();voices.setVolume(settings.master*settings.voices);voices.play('gleb-slavik');
 await waitGameplay(180);if(!valid())return false;
 return new Promise(resolve=>{onlineSlavikEvent={side,after,valid,onImpact,resolve,room,ms:0,last:null,hit:false}});
}
function tickOnlineSlavik(now,cpos=null,dir=null){
 const f=onlineSlavikEvent;if(!f)return;
 if(f.room!==room||!f.valid()){clearSlavik();return}
 f.ms+=f.last===null?16:T.MathUtils.clamp(now-f.last,0,65);f.last=now;const t=f.ms/1000,rig=onlineSlaviks[f.side],pose=onlineSlavikPoseAt(rig,t);
 poseSlavik(rig,pose.pos,pose.yaw,pose.gait,pose.strike,pose.lean);
 if(t>=2.6&&!f.hit){
  f.hit=true;s=f.after;lastShotVisual=null;discardStaleAmmoFx();dropHeld(true);closeHint();sound('slavik-hit');render();f.onImpact?.();
  log('СЛАВИК · Предметы заменены. Патроны перемешаны. Все прежние проверки сброшены.');
 }
 if(f.hit&&t<3.35&&settings.motion){
  const d=t-2.6,k=Math.max(0,1-d/.75)*Math.exp(-d*3),x=Math.sin(d*82)*.038*k,z=Math.sin(d*65)*.025*k;
  tableRig.position.set(x,0,z);rootItems.position.set(x,0,z);weapon.position.x+=x;weapon.position.z+=z;
 }else for(const g of [tableRig,rootItems])g?.position.set(0,0,0);
 if(cpos&&dir&&settings.motion)horrorAim(cpos,dir,pose.pos.clone().add(new T.Vector3(0,1.48,0)),.80*T.MathUtils.smoothstep(t,0,.7)*(1-T.MathUtils.smoothstep(t,4.35,5.25)));
 if(t>=5.35){onlineSlavikEvent=null;resetSlavikPose();render();f.resolve(true)}
}
function slavikPoseAt(t){
 const sm=T.MathUtils.smoothstep;
 // Travel entirely in the left-hand aisle. The strike's target is between item rows.
 const going=sm(t,0,1.65),back=sm(t,3.55,5.25),travel=going*(1-back);
 const pos=SLAVIK_HOME.clone().lerp(SLAVIK_STRIKE,travel);pos.x=T.MathUtils.lerp(SLAVIK_HOME.x,SLAVIK_STRIKE.x,sm(t,1.92,2.16)*(1-sm(t,3.04,3.40)));
 const yaw=T.MathUtils.lerp(.27,0.06,sm(t,0,.35)) + (Math.PI/2-.06)*sm(t,1.25,1.9);
 const returning=sm(t,3.35,3.9),turnHome=sm(t,4.85,5.25);
 const finalYaw=T.MathUtils.lerp(T.MathUtils.lerp(yaw,Math.PI,returning),.27,turnHome);
 const gait=t<1.65?Math.sin(going*Math.PI)*t*11: t>3.55&&t<5.25?Math.sin(back*Math.PI)*(t-3.55)*11:0;
 const strike=t<2.30?.5*sm(t,1.80,2.30):t<2.60?.5+.5*sm(t,2.30,2.60):1-sm(t,2.63,3.30);
 return {pos,yaw:finalYaw,gait,strike,lean:sm(t,1.8,2.6)*(1-sm(t,2.67,3.35))};
}
function tickSlavik(now,cpos,dir){
 const f=slavikEvent;
 if(!f||f.start==null)return;
 if(f.room!==room||mode!=='play'||s!==f.state||s.winner||s.online){clearSlavik();return}
 const t=Math.max(0,(now-f.start)/1000),pose=slavikPoseAt(t);
 poseSlavik(slavikRig,pose.pos,pose.yaw,pose.gait,pose.strike,pose.lean);
 if(t>=2.60&&!f.hit){
  // Exactly one transaction, at impact. Never draw/predict a shell in the renderer.
  f.hit=true;const tx=slavikHelp(s);
  if(tx){s=f.state=tx.state;lastShotVisual=null;discardStaleAmmoFx();dropHeld(true);closeHint();sound('slavik-hit');render();log('СЛАВИК · Предметы заменены. Патроны перемешаны. Все прежние проверки сброшены.')}
 }
 if(f.hit&&t<3.35&&settings.motion){
  const d=t-2.60,k=Math.max(0,1-d/.75)*Math.exp(-d*3),x=Math.sin(d*82)*.038*k,z=Math.sin(d*65)*.025*k;
  tableRig.position.set(x,0,z);rootItems.position.set(x,0,z);weapon.position.x+=x;weapon.position.z+=z;
  for(const [i,o] of itemModels.entries())o.position.y+=Math.abs(Math.sin(d*22+i*.45))*.085*k;
  cpos.x+=x*.65;cpos.y+=k*.017*Math.sin(d*60);
 }else for(const g of [tableRig,rootItems])g?.position.set(0,0,0);
 // Camera gently follows the robot, then smoothly returns to the player view.
 if(settings.motion)horrorAim(cpos,dir,pose.pos.clone().add(new T.Vector3(0,1.60,0)),.72*T.MathUtils.smoothstep(t,0,.6)*(1-T.MathUtils.smoothstep(t,4.4,5.25)));
 if(t>=5.35){clearSlavik();render();delay(enemyTurn,220)}
}
function startSlavikHelp(){
 if(!slavikRig||slavikEvent||!slavikEligible(s))return false;
 busy=true;armed=false;lastShotVisual=null;closeHint();const f=slavikEvent={state:s,room,start:null,hit:false};
 log('ГЛЕБ: Славик, помоги!');phoneSpeaker.reset();voices.setVolume(settings.master*settings.voices);voices.play('gleb-slavik');render();
 delayAfterVoice(()=>{if(slavikEvent===f&&s===f.state&&slavikEligible(s)){f.start=performance.now()}else if(slavikEvent===f){clearSlavik();route()}},900);
 return true;
}

function onlineDuelDecor(p,spectating=false){
 const decor=group(p);decor.name='OnlineNeutralDecor';
 const steel=mat(0x43484a,.80,.41,'metal'),edge=mat(0x67696a,.69,.55,'metal'),dark=mat(0x272d2e,.95,.12,'metal'),paper=mat(0xaaa18e,.96);
 // A single rigid archive frame with non-coplanar surfaces and separate cubbies.
 // Do not batch the cached display props a second time; their materials/UVs
 // are shared with the playable inventory and must survive scene rebuilds.
 const cabinet=group(decor,-3.04,0,-4.075);cabinet.name='OnlineEvidenceArchive';
 const frame=group(cabinet);frame.name='OnlineShelfFrame';
 bevel(frame,1.90,.32,.72,.024,steel,0,.177,0);
 box(frame,1.79,2.13,.052,dark,0,1.475,-.324);
 for(const x of [-.905,.905])bevel(frame,.074,2.14,.694,.012,edge,x,1.424,0);
 const boards=[.40,1.09,1.78,2.47];
 for(let j=0;j<boards.length;j++){
  const y=boards[j],board=bevel(frame,1.726,.064,.686,.009,steel,0,y,0);
  board.name='OnlineShelfBoard-'+j;
  // Front lip sits ahead of the board instead of sharing its front plane.
  box(frame,1.72,.035,.027,edge,0,y,.354);
  if(j<boards.length-1)bevel(frame,.052,.615,.648,.008,dark,0,y+.345,-.006);
 }
 for(const x of [-.70,.70]){box(frame,.16,.13,.47,dark,x,.063,0);for(const y of [.44,2.43])screw(frame,x,y,.370,Math.PI/2)}
 sign(cabinet,'АРХИВ • 141',1.80,.24,0,2.65,.365,{bg:'#1a2021',fg:'#c0bba9',border:'#62645b',size:54,w:768,h:138,crisp:true});
 mergeGeometryUnder(frame,true);
 // Every display object is bounded inside its own cubby; labels are mounted
 // just under the upper board, never passing through a prop or a shelf.
 const exhibits=[['67','burger'],['ГАЗЯВА','vape'],['139','slots'],['АРЕНА','king'],['141','helmet']];
 exhibits.forEach(([label,id],n)=>{
  const x=n%2===0?-.455:.455,y=boards[Math.floor(n/2)]+.035;
  const slot=group(cabinet,x,y,0);slot.name='OnlineExhibit-'+label;
  const pedestal=bevel(slot,.57,.036,.47,.008,dark,0,.019,-.015);
  pedestal.name='ExhibitBase';
  const o=makeProp(id);o.name='ExhibitObject';o.rotation.y=.22;o.updateMatrixWorld(true);
  let b=new T.Box3().setFromObject(o),size=b.getSize(new T.Vector3());
  o.scale.multiplyScalar(Math.min(.46/Math.max(size.x,size.z),.39/size.y));
  o.updateMatrixWorld(true);b.setFromObject(o);const c=b.getCenter(new T.Vector3());
  o.position.set(-c.x,.039-b.min.y,-.014-c.z);slot.add(o);
  sign(slot,label,.62,.106,0,.507,.349,{bg:'#272c2a',fg:'#cebea0',border:'#625c50',size:42,w:512,h:104,crisp:true});
 });
 const file=group(cabinet,.455,boards[2]+.035,0);file.name='OnlineProtocolFile';
 bevel(file,.57,.036,.47,.008,dark,0,.019,-.015);
 for(let j=0;j<4;j++){bevel(file,.29,.035,.39,.006,j===3?paper:dark,.035*j-.055,.056+j*.038,-.01,0,-.045*j)}
 sign(file,'ДЕЛО 141',.62,.106,0,.507,.349,{bg:'#34352d',fg:'#dcc9a4',size:36,crisp:true});
 // Side observation blind: tightly shut, no NPC, no jumpscare prop and no
 // obstruction in the left aisle used by the spectator camera.
 if(!spectating){
 const wall=group(decor,4.23,2.03,.43);wall.rotation.y=-Math.PI/2;wall.name='OnlineObservationPanel';
 bevel(wall,2.28,1.01,.14,.026,steel);
 bevel(wall,2.12,.82,.055,.018,dark,0,0,.10);
 for(let j=0;j<8;j++){box(wall,1.98,.058,.075,edge,0,-.31+j*.09,.15,.23,0,0)}
 for(const x of [-1.04,1.04])for(const y of [-.4,.4])screw(wall,x,y,.16,Math.PI/2);
 sign(wall,'НАБЛЮДЕНИЕ',1.84,.22,0,.68,.10,{w:1024,h:154,fg:'#c5bca8',bg:'#1b2022',border:'#64594d',size:84,crisp:true});
 for(const x of [-.82,.82]){box(wall,.18,.11,.08,dark,x,.44,.12);cyl(wall,.032,.032,.023,glow(0xb64937,.8),x,.44,.18,Math.PI/2)}
 mergeGeometryUnder(wall,true);
 }
 const doorSign=sign(decor,'СЕКТОР 141',1.24,.24,3.07,2.88,-4.40,{fg:'#d2bca4',bg:'#262825',border:'#6b5b4b',size:55,crisp:true});doorSign.name='OnlineExitSign';
 // Recessed red emergency indicators keep the dark setting without tinting
 // the playing surface or confusing live and blank ammunition colors.
 for(const x of [-3.94,3.94]){
  box(decor,.18,.24,.13,dark,x,3.65,-4.36);
  box(decor,.105,.14,.07,glow(0xae3b2d,.72),x,3.65,-4.26);
 }
 return decor;
}
function buildRoom(i,enemyIndex=i,neutral=false,spectatorDetail=false){securityRig=null;ventRig=null;clearDeckFx();clearSlavik();slavikRig=null;onlineSlaviks={};for(const pet of localLeylaPets)pet.parent?.remove(pet);localLeylaPets=[];tableRig=null;glebFishRig=null;tolikRig=null;clearHorror();leylaPet=null;leylaPets=[];clearBossReaction();for(let g of Object.values(equipped))g.parent?.remove(g);equipped={};if(room){
 scene.remove(room);const cachedGeo=new Set(Object.values(geocache)),cachedMat=new Set(Object.values(matCache)),geo=new Set(),mats=new Set();
 room.traverse(o=>{if(o.isMesh&&!o.userData.sharedModel){if(!cachedGeo.has(o.geometry))geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(!cachedMat.has(m))mats.add(m)}});
 for(const g of geo)g.dispose();for(const m of mats)m.dispose();
 }room=group(scene);const weaponStage=i;let d=neutral?{...ONLINE_ROOM,weapon:ROOMDATA[i].weapon,label:ROOMDATA[i].label}:ROOMDATA[i];if(neutral)i=5;room.name=neutral?'OnlineDuelRoom':'CampaignRoom-'+i;room.userData.theme=neutral?'online-neutral':i;scene.background=new T.Color(0x0b0809);scene.fog=new T.FogExp2(new T.Color(0x0b0809),.041);
 let wall=roomWallMaterial(d.wall,i===1||i===5),floor=mat(d.floor,.95,.07,'metal'),beam=mat(0x2a292b,.9,.22,'metal');
 box(room,9,.12,13,floor,0,-.07,.6);wallBox(room,6.9,4.2,.18,wall,-1.05,2.05,-4.75);wallBox(room,.69,4.2,.18,wall,4.15,2.05,-4.75);wallBox(room,1.42,1.45,.18,wall,3.07,3.47,-4.75);for(let x of [-4.47,4.47])wallBox(room,.18,4.2,9.3,wall,x,2.05,-.2);box(room,9,.15,9.3,beam,0,4.2,-.2);
 for(let x of [-4.25,-2.4,2.4,4.25]){if(i!==1||Math.abs(x)>4)box(room,.17,4.1,.18,beam,x,2,-4.52);box(room,.20,.18,8.7,beam,x,3.99,-.1)}
 for(let z of [-4,-2,0,2])box(room,8.9,.13,.14,beam,0,4.03,z);
 for(let x of [-4.3,4.3]){box(room,.10,.18,9.1,RUST(),x,.22,-.1)}
 // Door leaves remain in movable groups, separate from the static scene batch.
 function doorway(x,z,rot){let g=group(null,x,0,z);g.rotation.y=rot;
 for(let q of [-1,1])box(g,.12,2.72,.19,METAL(),q*.69,1.36,0);
 box(g,1.5,.14,.19,METAL(),0,2.65,0);let leaf=group(g,.62,0,.03);
 bevel(leaf,1.24,2.53,.10,.018,mat(0x332e2a,.9,.4,'metal'),-.62,1.28,0);
 for(let y of [.36,2.2])box(leaf,.065,.19,.12,BRASS(),-.03,y,.02);
 box(leaf,.38,.31,.06,BLACK(),-.62,1.92,.075);box(leaf,.18,.047,.09,BRASS(),-1.10,1.2,.09);
 box(leaf,.085,.065,.028,BLACK(),-1.15,1.55,.09);
 batchMovingGroups(g);return {g,leaf};}
 let ex=doorway(3.07,-4.63,0),en=doorway(3.07,4.32,Math.PI);
 wallBox(room,6.8,4.2,.18,wall,-1.08,2.05,4.36);wallBox(room,.71,4.2,.18,wall,4.15,2.05,4.36);wallBox(room,1.42,1.45,.18,wall,3.07,3.47,4.36);
 box(room,9,.12,3,floor,0,-.07,5.75);wallBox(room,9,4.2,.18,wall,0,2.05,6.7);for(let x of [-4.47,4.47])wallBox(room,.18,4.2,2.45,wall,x,2.05,5.55);box(room,9,.15,2.45,beam,0,4.2,5.55);
 
 roomPanels(room,i,wall,beam);
 // Suspend the room name in the clear gap above the character, forward of the wall trims.
 const header=group(room,0,3.49,-1.86);header.name='RoomHeader';
 bevel(header,2.88,.32,.075,.014,mat(0x302722,.9,.15,'wood'));
 for(let x of [-1.12,1.12])link(header,[x,.14,-.02],[x,.65,-.02],.012,.012,METAL(),8);
 const label=sign(header,d.sign,2.78,.26,0,0,.048,{w:2048,h:224,bg:'#29211d',fg:'#f0dcc1',border:'#92755f',size:146,font:'Arial, sans-serif',crisp:true});label.name='RoomSign';
 fixture(room,-4.06,3.28,-4.43,d.light,i===4?0xffd3aa:d.light);fixture(room,4.06,3.28,-4.43,d.light,i===4?0xffd3aa:d.light);
 cable(room,[[-4.3,3.96,-4.45],[-2.8,4.06,-4.4],[-1.3,4.08,-4.43],[.8,4.08,-4.45],[3.1,4.06,-4.42]],0x231e1f,.03);
 if(i===2){let cab=cabinet(room,0,-4.1,3.3);screenProp(room,-.6,1.48,-4.12,.98,.67,'ПОСТ 139');pc(room,.78,1.04,-4.08,0x63dc55);for(let xx of [-1.46,1.5]){box(room,.18,.35,.17,glow(0x71ed5b,1.2),xx,1.32,-3.92);let l=new T.PointLight(0x66ee58,2.6,3);l.position.set(xx,1.48,-3.8);room.add(l)}}
 else if(i===3){/* custom scene after common batching */}
 else if(i===1){/* Scene attached after common room batching. */}
 else if(i===0){/* custom scene after common batching */}
 else if(i===4){sign(room,'ВЫХОД ЗАПЕРТ',1.22,.24,3.07,2.87,-4.43,{fg:'#f35e45',emit:.65,size:40,crisp:true})}
 // rails, vent and floor grime
 box(room,.94,.46,.075,BLACK(),-2.8,.46,-4.52);for(let j=0;j<7;j++)box(room,.83,.023,.04,RUST(),-2.8,.28+j*.06,-4.46);
 // The side walls are complete scenery, visible when the player turns their head.
 let sideSteel=mat(0x2d2726,.8,.42,'metal');
 for(let sx of [-1,1]){
  let x=sx*4.32;if(i!==1&&i!==5){for(let y of [.48,2.89])link(room,[x,y,-3.9],[x,y,3.72],.055,.055,sideSteel,14);
  for(let z of [-3.6,-1.7,.3,2.6]){let pipe=ring(room,.067,.017,RUST(),x,2.89,z,0,0,0,12);box(room,.12,.17,.13,sideSteel,x,2.82,z)}
  let cab=group(room,sx*4.17,0,.8);cab.rotation.y=-sx*Math.PI/2;bevel(cab,.8,1.28,.25,.035,sideSteel,0,1.14,0);bevel(cab,.64,.48,.035,.02,BLACK(),0,1.39,.14);for(let n=0;n<5;n++)box(cab,.55,.033,.035,RUST(),0,1.20+n*.083,.167);for(let n=0;n<3;n++)cyl(cab,.035,.035,.03,glow(n===1?d.accent:0x49332b,n===1?.7:.15),-.18+n*.18,.88,.18,Math.PI/2);sign(cab,sx===1?'СЕКТОР 0'+(i+1):'НЕ ВХОДИТЬ',.59,.18,0,.66,.16,{size:35});}
  let lamp=group(room,sx*4.22,3.28,3.55);lamp.rotation.y=-sx*Math.PI/2;fixture(lamp,0,0,0,d.light,i===4?0xffd3aa:d.light);
  // Keep the entire walk-in / walk-out route free of loose crates.
 }
 roomLights(d);mergeGeometryUnder(room,true);tableRig=makeTable(room,d.accent,i);tableRig.name="RoomTableRig";mergeGeometryUnder(tableRig,true);if(i===5)onlineDuelDecor(room,spectatorDetail);if(i===1)rostikDecor(room);if(i===2)alfredoShelf(room);if(i===4){glebDecor(room);slavikRig=makeSlavik(room);register(slavikRig.root,{type:'slavik'});tolikRig=makeTolik(room)}if(i===0||i===3){let decor=group(room);decor.name=i===0?'BuffetInterior':'NarekInterior';if(i===0)buffetDecor(decor);else arenaDecor(decor);batchMovingGroups(decor)}room.add(ex.g,en.g);exitDoor=ex.leaf;entryDoor=en.leaf;rootItems=group(room);effectGroup=group(room);targets=group(room);
 monitor(room,d.accent,i,neutral&&spectatorDetail);makePlayerChair(room);opponent=makeOpponent(enemyIndex,spectatorDetail||neutral);room.add(opponent);weaponKind=d.weapon;weapon=makeWeapon(weaponKind);weaponHomeY=1.142-new T.Box3().setFromObject(weapon).min.y;weapon.position.set(0,weaponHomeY,0);weapon.rotation.y=weaponKind==='cannon'?Math.PI-.28:-.12;room.add(weapon);register(weapon,{type:'weapon'});
 targetModels=[];register(opponent,{type:'opponent'});
 securityRig=surveillance(room);if(i===0&&!neutral){ventRig=buildVent(room,4.24,1.20,-.65,-Math.PI/2);register(ventRig.root,{type:'vent'});if(ventState)paintVent(ventRig,ventState,false)}
 stage3d=neutral?'online:'+weaponStage+':'+enemyIndex:i===enemyIndex?i:i+':'+enemyIndex;applyGraphics();
 prepareShotResources(weaponKind);

}
// Security fixtures and optional campaign detour. The online room only gets the camera.
let securityRig=null,ventRig=null,ventState=null,secretFlow=null,secretDuct=null,sectorDisplay=null;
function surveillance(p){
 const mount=group(p,-3.62,3.77,-4.47);mount.name='SecurityCamera';
 const steel=mat(0x454746,.63,.55,'metal'),ivory=mat(0xaaa49a,.7,.25,'metal');
 bevel(mount,.34,.30,.11,.025,steel,0,0,0);
 link(mount,[0,0,.03],[0,-.13,.37],.055,.052,steel,10);
 const pivot=group(mount,0,-.13,.37);pivot.name='SecurityCameraPan';
 const body=group(pivot);body.rotation.x=.19;
 bevel(body,.33,.23,.49,.032,ivory,0,0,.07);
 box(body,.37,.045,.58,steel,0,.133,.085);
 bevel(body,.29,.19,.055,.018,BLACK(),0,0,.323);
 cyl(body,.078,.078,.045,METAL(),0,0,.363,Math.PI/2,0,0,16);
 cyl(body,.052,.052,.021,mat(0x213c3f,.23,.7),0,0,.393,Math.PI/2,0,0,16);
 const led=ell(body,-.107,-.052,.365,.019,.019,.012,glow(0xff4630,1.3),8,6);
 cable(mount,[[0,.13,-.04],[0,.27,-.04],[.58,.27,-.04]],0x262625,.015);
 return {pivot,led}
}
function tickSecurity(t){if(securityRig)securityRig.pivot.rotation.y=.27+Math.sin(t*.31)*.63}
function buildVent(p,x,y,z,yaw=0){
 const g=group(p,x,y,z);g.rotation.y=yaw;g.name='ServiceVent';
 const steel=mat(0x595951,.84,.46,'metal'),edge=mat(0x363734,.78,.62,'metal');
 box(g,1.37,.99,.085,BLACK(),0,0,-.06);
 for(let q of [-1,1]){bevel(g,.105,1.13,.14,.018,edge,q*.735,0,0);bevel(g,1.57,.105,.14,.018,edge,0,q*.535,0);}
 const panel=group(g,0,0,.07);panel.name='RemovableVentGrille';
 for(let q of [-1,1]){box(panel,.10,1.03,.07,steel,q*.655,0,0);box(panel,1.4,.09,.07,steel,0,q*.48,0)}
 for(let j=0;j<9;j++){const slat=bevel(panel,1.30,.073,.12,.012,steel,0,-.39+j*.097,.012);slat.rotation.x=-.48;}
 const bolts=[];
 for(const y of [.435,-.435])for(const x of [-.61,.61]){
  const b=group(panel,x,y,.095);b.name='VentBolt'+bolts.length;
  cyl(b,.043,.043,.029,edge,0,0,0,Math.PI/2,0,0,12);
  cyl(b,.032,.032,.022,BRASS(),0,0,.022,Math.PI/2,0,0,6);
  box(b,.045,.011,.009,BLACK(),0,0,.036);
  bolts.push(b);
 }
 return {root:g,panel,bolts}
}
function paintVent(rig,v,opening=false){if(!rig||!v)return;rig.bolts.forEach((b,i)=>{const n=v.bolts[i];b.userData.turnTarget=n*1.35;b.userData.depthTarget=.095+n*.028;if(n<3)b.visible=true});rig.panel.userData.openTarget=opening?1:0;}
function tickVentRig(rig){if(!rig)return;for(const b of rig.bolts){b.rotation.z=T.MathUtils.lerp(b.rotation.z,b.userData.turnTarget??0,.19);b.position.z=T.MathUtils.lerp(b.position.z,b.userData.depthTarget??.095,.19);b.visible=(b.userData.turnTarget??0)<4.04||b.position.z<.177}const panel=rig.panel,u=panel.userData.openTarget??0;panel.position.x=T.MathUtils.lerp(panel.position.x,u*.94,.11);panel.position.y=T.MathUtils.lerp(panel.position.y,-u*.48,.11);panel.rotation.z=T.MathUtils.lerp(panel.rotation.z,u*.39,.11);panel.visible=u===0||panel.position.x<.935;}
function secretPickBolt(event){const f=secretFlow;if(!f||!['vent','duct-exit'].includes(f.phase))return;const rig=f.phase==='vent'?ventRig:secretDuct?.vent,cam=f.phase==='vent'?camera:secretDuct?.cam;if(!rig||!cam)return;const rect=$('viewport').getBoundingClientRect();const v=new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(v,cam);const hit=raycaster.intersectObjects(rig.bolts.filter(b=>b.visible),true)[0];if(hit){let o=hit.object;while(o&&!rig.bolts.includes(o))o=o.parent;if(o)secretTurnBolt(rig.bolts.indexOf(o))}}

function secretButton(id,txt,cls=''){return '<button id="'+id+'" class="'+cls+'">'+txt+'</button>'}
function secretMarkup(body,cls=''){const el=$('secret-route');el.hidden=false;el.innerHTML='<section class="secret-panel '+cls+'">'+body+'</section>';game.classList.add('secret-active');$('vent-access').hidden=true;}
function secretClose(){if(headPivot)headPivot.rotation.y=0;secretFlow=null;game.classList.remove('secret-active');$('secret-route').hidden=true;$('secret-route').replaceChildren();$('cut-fade').style.opacity='0';if(secretDuct){secretDuct.scene.traverse(o=>{if(o.isMesh&&!Object.values(geocache).includes(o.geometry))o.geometry.dispose()});secretDuct=null}sectorDisplay=null;}
function secretExitToMenu(){const changed=secretFlow&&['duel','sector-result'].includes(secretFlow.phase);secretClose();epoch++;busy=false;if(changed)stage3d=-1;showMenu(false);}
function openVentInteraction(after=false){if(secretFlow||s?.online||s?.stage!==0||!ventRig||(!after&&!active()))return;
 if(!ventState)ventState=newVent();clearHorror();resetLook();dropHeld(true);armed=false;closeHint();busy=true;
 secretFlow={phase:'vent',after,start:performance.now(),from:camera.position.clone(),dir:camera.getWorldDirection(new T.Vector3()),v:ventState};
 paintVent(ventRig,ventState,after&&ventOpen(ventState));showVentUI();
}
function showVentUI(msg=''){
 const f=secretFlow;if(!f)return;const v=f.v,open=ventOpen(v),guarded=f.phase==='vent'&&!f.after;
 const names=['Верхний левый','Верхний правый','Нижний левый','Нижний правый'];
 secretMarkup('<h2>'+(f.phase==='duct-exit'?'Выход из шахты':'Вентиляционная решётка')+'</h2><p>'+(guarded?'Витя не должен заметить. Между поворотами выдерживайте паузу примерно в секунду.':'Ослабьте все четыре болта, не торопитесь.')+'</p>'+
 (guarded?'<div class="vent-meter">Шум <meter min="0" max="3" value="'+v.noise+'"></meter><span>'+v.noise+'/3</span></div>':'')+
 '<div class="vent-bolts">'+v.bolts.map((n,i)=>'<button data-vent-bolt="'+i+'" '+(n>=3?'disabled':'')+' aria-label="'+names[i]+', '+n+' из 3">Болт '+(i+1)+'<small>'+(n===3?'Снят':n+'/3')+'</small></button>').join('')+'</div><p role="status" class="'+(v.noise?'danger':'clear')+'">'+(msg||(open?(guarded?'Все болты ослаблены. Сейчас не время уходить.':'Решётка снята.'):'')||' ')+'</p><div class="secret-buttons">'+
 (open&&!guarded?secretButton('vent-forward',f.phase==='duct-exit'?'Войти в комнату':'Пролезть в шахту','selected'):'')+
 (f.phase==='vent'?secretButton('vent-back',f.after?'Вернуться к выбору':'Назад к столу'):'')+secretButton('secret-menu','В меню')+'</div>');
 document.querySelectorAll('[data-vent-bolt]').forEach(b=>b.onclick=()=>secretTurnBolt(+b.dataset.ventBolt));
 if($('vent-back'))$('vent-back').onclick=()=>{if(f.after)showVentChoice();else{secretClose();busy=false;render()}};
 if($('vent-forward'))$('vent-forward').onclick=()=>{if(f.phase==='duct-exit')openSectorRoom();else beginDuct()};
 $('secret-menu').onclick=secretExitToMenu;
}
function secretTurnBolt(i){const f=secretFlow;if(!f||!['vent','duct-exit'].includes(f.phase))return;const guarded=f.phase==='vent'&&!f.after;
 const result=turnBolt(f.v,i,performance.now(),guarded);if(result==='ignored')return;sound('click');
 if(result==='caught'){secretCaught();return}
 paintVent(f.phase==='vent'?ventRig:secretDuct.vent,f.v,!guarded&&ventOpen(f.v));
 showVentUI(result==='noise'?'Слишком громко! Витя повернул голову.':result==='jam'?'Болт заедает. Подождите.':result==='turn'?'Щелчок.':'');
}
function secretCaught(){const f=secretFlow;f.phase='attack';f.start=performance.now();f.from=camera.position.clone();f.dir=camera.getWorldDirection(new T.Vector3());f.attackFrom=opponent.position.clone();f.legs=makeGlebStanding();secretMarkup('<h2 class="danger">Витя услышал шум</h2><p>Он резко поднимается из-за стола…</p>');sound('story-step');const e=epoch;setTimeout(()=>{if(epoch!==e||secretFlow!==f)return;sound('shot');fx('damage');s.actor.p.hp=0;s.winner='e';secretClose();stage3d=-1;runTransition('playerFall',finishResults)},1700)}
function showVentChoice(){secretFlow={phase:'choice',start:performance.now()};busy=true;secretMarkup('<h2>Витя побеждён</h2><p>Замок двери открыт. Справа — техническая вентиляция. Какой путь выбрать?</p><div class="secret-buttons">'+secretButton('normal-exit','Через дверь','selected')+secretButton('vent-exit','Через вентиляцию')+secretButton('secret-menu','В меню')+'</div>');
 $('normal-exit').onclick=()=>{secretClose();runTransition('exit',()=>start(1,demo))};$('vent-exit').onclick=()=>{secretClose();openVentInteraction(true)};$('secret-menu').onclick=secretExitToMenu;
}
function makeDuct(){
 const sc=new T.Scene();sc.background=new T.Color(0x111515);sc.fog=new T.FogExp2(0x101414,.105);
 const steel=mat(0x4c504b,.83,.5,'metal'),dark=mat(0x242a28,.87,.4,'metal');
 box(sc,1.7,.12,7.4,steel,0,-.06,-3.3);box(sc,1.7,.12,7.4,steel,0,1.20,-3.3);
 for(let q of [-1,1])box(sc,.12,1.22,7.4,steel,q*.84,.6,-3.3);
 for(let z=0;z>-7;z-=.86){for(let q of [-1,1])box(sc,.10,1.2,.09,dark,q*.74,.6,z);for(let y of [.02,1.12])box(sc,1.47,.07,.07,dark,0,y,z)}
 for(let z of [-1.6,-4.1,-6.2]){box(sc,.22,.07,.32,glow(0x9ca88f,.8),0,1.09,z);const l=new T.PointLight(0xc8d4a9,2.4,2.8);l.position.set(0,.94,z);sc.add(l)}
 sc.add(new T.HemisphereLight(0xb4c0af,0x382a20,.66));
 const vent=buildVent(sc,0,.59,-6.68,0);const cam=new T.PerspectiveCamera(73,camera.aspect,.035,20);return {scene:sc,cam,vent};
}
function beginDuct(){secretFlow={phase:'crawl',start:performance.now(),step:0};secretDuct=makeDuct();secretMarkup('<h2>Техническая шахта</h2><p>Вы пробираетесь вперёд. В конце виден слабый свет.</p>');sound('door');}
function openSectorRoom(){
 if(secretDuct){secretDuct.scene.traverse(o=>{if(o.isMesh&&!Object.values(geocache).includes(o.geometry))o.geometry.dispose()});secretDuct=null}
 interact=[];itemModels=[];targetModels=[];buildRoom(0,0,true,false);stage3d='secret-sector';weapon.visible=false;
 room.getObjectByName('RoomHeader')?.removeFromParent();
 const h=group(room,0,3.47,-2.0);bevel(h,2.8,.33,.10,.018,METAL());sign(h,'СЕКТОР · 141',2.65,.24,0,0,.065,{fg:'#a9bf99',bg:'#202922',size:66,crisp:true});
 const rig=group(room,0,1.16,.60);rig.name='RelayControlTerminal';
 bevel(rig,2.06,.22,1.13,.035,mat(0x333e35,.74,.5,'metal'),0,.10,0);
 const face=group(rig,0,.235,-.05);face.rotation.x=-Math.PI/2-.14;
 const c=document.createElement('canvas');c.width=1024;c.height=512;const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 bevel(face,1.87,.90,.10,.033,BLACK());mesh(face,new T.PlaneGeometry(1.69,.75),new T.MeshBasicMaterial({map:tex}),0,0,.065);
 for(let x of [-.82,.82]){for(let j=0;j<5;j++)box(rig,.10,.045,.075,mat(0x8c8172,.7,.25),x,.25,.33-j*.12)}
 for(let x of [-.40,0,.40])cyl(rig,.065,.065,.045,glow(x===0?0xc38b44:0x52855a,.9),x,.26,.48);
 sectorDisplay={canvas:c,texture:tex};
 secretFlow={phase:'duel',start:performance.now(),sector:newSector(),action:'scan',message:'Выберите клетку сектора Вити.',thinking:false};
 opponentFallen=false;playerFallen=false;sound('door');updateSectorUI();
}
function sectorCellName(i){return String.fromCharCode(65+i%SIZE)+(Math.floor(i/SIZE)+1)}
function drawSectorScreen(st){if(!sectorDisplay)return;const c=sectorDisplay.canvas.getContext('2d');c.fillStyle='#111b16';c.fillRect(0,0,1024,512);c.font='bold 34px monospace';c.fillStyle='#b9db9d';c.fillText('СЕКТОР 141 / СВЯЗЬ',35,58);c.font='25px monospace';c.fillText('ВЫ '+remaining(st.p)+'   ВИТЯ '+remaining(st.e)+'   ЦИКЛ '+st.round,35,102);
 for(let k=0;k<2;k++)for(let i=0;i<CELLS;i++){const x=55+k*510+(i%SIZE)*47,y=132+Math.floor(i/SIZE)*43;let a=k===0?st.p:st.e,m=k===0?(a.disabled.has(i)?'hit':a.relays.has(i)?'relay':''):(st.p.marks.get(i)||'');
 c.fillStyle=m==='hit'?'#ad5342':m==='relay'?'#699a65':m==='miss'?'#303b32':k&&st.p.probes.has(i)?'#8b793f':'#283a2b';c.fillRect(x,y,42,38)}
 sectorDisplay.texture.needsUpdate=true;
 if(monitorCanvas){const m=monitorCanvas.getContext('2d');m.fillStyle='#101b17';m.fillRect(0,0,768,470);m.fillStyle='#a5d19c';m.font='bold 48px monospace';m.fillText('СЕКТОР 141',55,90);m.font='bold 42px monospace';m.fillText('ВЫ: '+remaining(st.p)+' / 8',55,205);m.fillText('ВИТЯ: '+remaining(st.e)+' / 8',55,300);m.font='25px monospace';m.fillText(st.turn==='p'?'ВАША ОЧЕРЕДЬ':'ОЧЕРЕДЬ ВИТИ',55,415);monitorTexture.needsUpdate=true}
}
function updateSectorUI(){const f=secretFlow;if(!f||!f.sector)return;const st=f.sector,locked=st.turn!=='p'||f.thinking||!!st.winner;
 drawSectorScreen(st);
 let board=(enemy)=>'<div><div class="sector-board-label">'+(enemy?'СЕКТОР ВИТИ':'ВАШ СЕКТОР')+'</div><div class="sector-board">'+Array.from({length:CELLS},(_,i)=>{
 const coord=sectorCellName(i);if(!enemy){const dead=st.p.disabled.has(i),relay=st.p.relays.has(i);return '<span class="'+(dead?'hit':relay?'relay':st.e.marks.has(i)?'miss':'')+'" title="'+coord+'">'+(dead?'×':relay?'◆':st.e.marks.has(i)?'·':'')+'</span>'}
 const mark=st.p.marks.get(i),n=st.p.probes.get(i),disabled=locked||(f.action==='scan'?n!==undefined:!!mark);
 return '<button data-sector-cell="'+i+'" class="'+(mark|| (n!==undefined?'probe':'unknown'))+(mark&&n!==undefined?' scanned':'')+'" data-probe="'+(n??'')+'" '+(disabled?'disabled':'')+' aria-label="'+coord+(mark?' '+(mark==='hit'?'отключён':'пусто'):'')+(n!==undefined?' скан '+n:'')+'">'+(mark==='hit'?'×':mark==='miss'?'·':n??coord)+'</button>'
 }).join('')+'</div></div>';
 secretMarkup('<div class="sector-top"><h2>Сектор 141</h2><div class="sector-scores"><b>Вы '+remaining(st.p)+'/8</b><b>Витя '+remaining(st.e)+'/8</b><span>Цикл '+st.round+'</span></div></div><p>Отключите 8 скрытых узлов соперника. Скан показывает число активных узлов в кресте из 5 клеток. Импульс отключает узел в выбранной клетке. Два действия за ход.</p><div class="secret-buttons">'+secretButton('sector-scan','Скан',f.action==='scan'?'selected':'')+secretButton('sector-pulse','Импульс',f.action==='pulse'?'selected':'')+'<span style="align-self:center;font-size:12px">'+(locked?'ХОД ВИТИ':'Действий: '+st.energy)+'</span></div><div class="sector-boards">'+board(false)+board(true)+'</div><div class="sector-status" role="status">'+f.message+'</div><div class="secret-buttons">'+(st.winner?(st.winner==='p'?secretButton('sector-next','Продолжить к Ростику','selected'):secretButton('sector-retry','Повторить испытание','selected')+secretButton('sector-next','Вернуться к обычному маршруту')):'')+secretButton('secret-menu','В меню')+'</div>','sector-panel');
 $('sector-scan').disabled=$('sector-pulse').disabled=locked;$('sector-scan').onclick=()=>{f.action='scan';updateSectorUI()};$('sector-pulse').onclick=()=>{f.action='pulse';updateSectorUI()};
 document.querySelectorAll('[data-sector-cell]').forEach(b=>b.onclick=()=>sectorTurn(+b.dataset.sectorCell));
 $('secret-menu').onclick=secretExitToMenu;if($('sector-next'))$('sector-next').onclick=()=>{secretClose();stage3d=-1;start(1,demo)};if($('sector-retry'))$('sector-retry').onclick=()=>{f.sector=newSector();f.thinking=false;f.action='scan';f.message='Новая конфигурация узлов.';updateSectorUI()};
}
function sectorTurn(i){const f=secretFlow;if(!f||f.phase!=='duel'||f.thinking)return;const st=f.sector,e=sectorAction(st,'p',f.action,i);if(!e)return;f.message=sectorCellName(i)+': '+(e.kind==='scan'?'узлов в зоне '+e.result:e.result?'узел отключён':'нет узла');sound(e.kind==='pulse'&&e.result?'item':'click');if(st.winner){sectorEnd(f);return}updateSectorUI();if(st.turn==='e')sectorEnemy(f)}
function sectorEnemy(f){if(secretFlow!==f||f.sector.winner||f.sector.turn!=='e')return;f.thinking=true;updateSectorUI();setTimeout(()=>{if(secretFlow!==f)return;const st=f.sector,a=sectorAI(st),e=a&&sectorAction(st,'e',a.kind,a.i);if(!e)return;f.message='Витя: '+(e.kind==='scan'?'сканирует сектор':e.result?'отключил ваш узел':'импульс мимо');sound('click');if(st.winner){sectorEnd(f);return}f.thinking=st.turn==='e';updateSectorUI();if(f.thinking)sectorEnemy(f)},800)}
function sectorEnd(f){f.thinking=false;f.phase='sector-result';f.message=f.sector.winner==='p'?'Связь Вити отключена. Испытание пройдено.':'Ваш сектор отключён. Испытание не пройдено.';sound('door');updateSectorUI()}
function tickSecret(now){const f=secretFlow;if(!f)return false;const elapsed=now-f.start,sm=T.MathUtils.smoothstep;
 if(f.phase==='crawl'||f.phase==='duct-exit'){
  const d=secretDuct;tickVentRig(d.vent);const t=f.phase==='crawl'?sm(elapsed,0,4400):1;d.cam.aspect=camera.aspect;d.cam.updateProjectionMatrix();d.cam.position.set(.025*Math.sin(t*21),.55+.025*Math.sin(t*33),-.1-5.22*t);d.cam.lookAt(0,.57,-6.68);
  if(f.phase==='crawl'&&elapsed-f.step>750){f.step=elapsed;sound('story-step')}
  if(f.phase==='crawl'&&elapsed>=4400){f.phase='duct-exit';f.v=newVent();showVentUI()}
  renderer.render(d.scene,d.cam);return true
 }
 if(f.phase==='vent'){
  const u=sm(elapsed,0,650),end=new T.Vector3(2.50,1.22,-.65),target=new T.Vector3(4.23,1.20,-.65);camera.position.copy(f.from).lerp(end,u);const dir=target.clone().sub(camera.position).normalize();camera.lookAt(camera.position.clone().add(f.dir.clone().lerp(dir,u).normalize()));
  if(!f.after)headPivot.rotation.y=Math.sin(now*.001)*.04+Math.min(f.v.noise,2)*.27;
 }else if(f.phase==='choice'){camera.position.lerp(new T.Vector3(0,2.29,camera.aspect<.85?3.75:3.15),.13);camera.lookAt(0,1.22,-2)}
 else if(f.phase==='attack'){const t=sm(elapsed,0,1350);opponent.position.copy(f.attackFrom).lerp(new T.Vector3(.36,1.65,2.05),t);opponent.rotation.y=.10;headPivot.rotation.y=0;camera.position.copy(f.from);camera.lookAt(opponent.position.clone().add(new T.Vector3(0,.7,0)));}
 else {camera.position.lerp(new T.Vector3(0,2.18,camera.aspect<.85?4.05:3.58),.16);camera.lookAt(0,1.72,-1.85);headPivot.rotation.x=Math.sin(now*.0012)*.027+(f.thinking?.12:0);opponent.rotation.y=Math.sin(now*.0008)*.04;}
 if(renderer.shadowMap.enabled&&now-lastShadowAt>85){renderer.shadowMap.needsUpdate=true;lastShadowAt=now}
 renderer.render(scene,camera);return true;
}

function makePlayerChair(p){
 const g=playerChair=group(p,0,0,3.15);g.name='PlayerStationaryChair';
 const cloth=mat(0x302a2b,.97,0,'wall'),metal=METAL();
 bevel(g,.76,.14,.67,.045,cloth,0,.72,0);
 bevel(g,.76,.91,.15,.06,cloth,0,1.24,.32);
 for(let x of [-.30,.30])for(let z of [-.24,.24])link(g,[x,.66,z],[x*.99,.03,z*1.10],.038,.033,metal,10);
 for(let x of [-.30,.30])link(g,[x,.73,.30],[x,1.60,.32],.034,.034,metal,10);
 batchMovingGroups(g);
}
function monitor(p,accent,stage,watchWall=false){
 // Lower the rear-wall monitor in Rostik's room so the suspended sign cannot hide its upper row.
 const rostik=stage===1,gleb=stage===4||stage===5,rx=2.16,ry=2.94,sideY=gleb?2.45:2.14,sideZ=gleb?-2.04:-1.72,g=monitorRig=group(p,rostik?rx:gleb?2.85:2.96,rostik?ry:sideY,rostik?-4.25:sideZ);
 g.rotation.y=rostik?-.04:gleb?-.66:-.75;g.scale.setScalar(rostik?2.04:gleb?1.70:1.68);g.userData.wallMount='right';monitorSignature='';
 g.name='HealthMonitor';
 if(watchWall){g.position.set(3.96,2.72,0);g.rotation.y=-Math.PI/2;g.scale.setScalar(2.20);g.userData.wallMount='spectator-opposite';}
 let m=mat(0x40322d,.77,.48,'metal');bevel(g,.99,.71,.30,.045,m);bevel(g,.88,.57,.035,.022,BLACK(),0,.01,.163);
 monitorCanvas=document.createElement('canvas');monitorCanvas.width=768;monitorCanvas.height=470;monitorTexture=new T.CanvasTexture(monitorCanvas);monitorTexture.colorSpace=T.SRGBColorSpace;
 let screen=new T.MeshBasicMaterial({map:monitorTexture});mesh(g,new T.PlaneGeometry(.81,.51),screen,0,.01,.209);
 for(let xx of [-.44,.44])for(let yy of [-.29,.29])screw(g,xx,yy,.177,Math.PI/2);
 box(g,.48,.42,.09,METAL(),0,0,-.19);for(let x of [-.19,.19])box(g,.055,.52,.11,RUST(),x,0,-.17);
 if(watchWall){
  // Spectators stand in the left aisle: fixed TV directly across the table,
  // flush to the opposite wall, no player-view retracting arm or side blind.
  const mount=group(p);mount.name='SpectatorWallTVMount';
  box(mount,.12,.76,.98,METAL(),4.25,2.72,0);
  cable(p,[[4.30,2.16,-.19],[4.30,.45,-.19],[4.30,.45,-1.34]],0x191718,.022);
  monitorMount={fixed:true,home:g.position.clone(),homeYaw:g.rotation.y,homeScale:g.scale.x,progress:0};
  g.updateWorldMatrix(true,true);return;
 }
 const mount=group(p);mount.name='RetractingTVMount';
 const anchor=rostik?new T.Vector3(rx,ry,-4.58):new T.Vector3(4.23,sideY,sideZ);
 if(rostik)box(mount,1.35,.17,.10,METAL(),rx-.36,ry,-4.60);
 else box(mount,.13,.47,.42,METAL(),4.25,sideY,sideZ);
 const rods=[cyl(mount,.057,.063,1,RUST(),0,0,0,0,0,0,12),cyl(mount,.051,.056,1,METAL(),0,0,0,0,0,0,12)];
 const joint=ell(mount,0,0,0,.083,.083,.083,METAL(),12,8),cords=[cyl(mount,.021,.021,1,BLACK(),0,0,0,0,0,0,8),cyl(mount,.021,.021,1,BLACK(),0,0,0,0,0,0,8)];
 monitorMount={rostik,gleb,anchor,rods,joint,cords,home:g.position.clone(),homeYaw:g.rotation.y,homeScale:g.scale.x,park:rostik?new T.Vector3(1.40,ry,-4.30):new T.Vector3(3.96,sideY,sideZ),parkYaw:rostik?0:-Math.PI/2};
 if(rostik)cable(p,[[rx,ry-.26,-4.54],[rx,2.37,-4.54],[rx,1.2,-4.53]],0x191718,.025);
 else cable(p,[[4.30,sideY-.24,sideZ],[4.32,.48,sideZ],[4.32,.48,-3.85]],0x191718,.025);
 setMonitorPark(0);
}
function setMonitorPark(t){
 if(!monitorRig||!monitorMount||monitorMount.fixed)return;
 const m=monitorMount,g=monitorRig,u=T.MathUtils.clamp(t,0,1);m.progress=u;
 // Portrait screens have less horizontal space: fold the TV farther back, not over the opponent.
 const narrow=m.gleb?1-T.MathUtils.smoothstep(camera.aspect,.52,.76):0;
 const home=m.home.clone().lerp(new T.Vector3(2.62,2.52,-3.70),narrow);
 const yaw=T.MathUtils.lerp(m.homeYaw,-.43,narrow);
 g.scale.setScalar(T.MathUtils.lerp(m.homeScale,1.40,narrow));
 g.position.copy(home).lerp(m.park,u);g.rotation.y=T.MathUtils.lerp(yaw,m.parkYaw,u);g.updateWorldMatrix(true,true);
 const end=g.localToWorld(new T.Vector3(0,0,m.rostik?-.12:-.22)),anchor=m.anchor.clone();
 // The wall bracket folds with the screen, rather than leaving a fixed rod in the hallway.
 const elbow=anchor.clone().lerp(end,.5);if(m.rostik)elbow.z+=.08;else elbow.z+=.22*(1-u)+.06;
 const rod=(o,a,b)=>{let v=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=Math.max(.001,v.length());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())};
 rod(m.rods[0],anchor,elbow);rod(m.rods[1],elbow,end);m.joint.position.copy(elbow);
 const offset=new T.Vector3(0,-.14,.02),low=elbow.clone().add(offset);
 rod(m.cords[0],anchor.clone().add(offset),low);rod(m.cords[1],low,end.clone().add(offset));
}
function shotNotice(r,state,compact=false){
 const name=r.target==='p'?(state.localChar==null?'ИГРОК':CHAR[state.localChar].name):CHAR[state.stage].name;
 const type=shellName(r.v),delta=(r.blocked?'ЩИТ · ':'')+(r.loss?'−'+r.loss+' HP':'0 HP');
 return (r.v===0?'ПРОШЛЫЙ ВЫСТРЕЛ: ЩЕЛЧОК · ':'ПРОШЛЫЙ ВЫСТРЕЛ: ')+type+' · '+name+' · '+delta+(compact?'':(r.kept?' · ход сохранён':'')+(r.skipped?' · ход соперника пропущен':''));
}
// The HUD and monitor share the same current chamber reading, never a previous shot.
function currentChamber(state){if(!ammoSummary(state).total)return null;const known=state.actor.p.know[0];return isShell(known)?known:null}
function displayedChamber(state){const direct=currentChamber(state);return direct??(state.actor.p.know.some(isShell)?certainShellAt(state,0):null)}
function currentChamberText(state){return (currentChamber(state)!=null?'СЛЕДУЮЩИЙ (ПРОВЕРЕН): ':'СЛЕДУЮЩИЙ (ПО СОСТАВУ): ')+shellName(displayedChamber(state))}
function visibleChamber(state,waiting=false,result=null){return waiting||result||state.turn!=='p'?null:displayedChamber(state)}
function visibleLast(state,waiting=false,result=null){return waiting||result||state.turn!=='p'||state.queue.length<2?null:state.actor.p.know.at(-1)??null}
function inspectionPositionsText(state){return state.actor.p.know.map((v,i)=>isShell(v)&&i>0&&i<state.queue.length-1?'№'+(i+1)+' '+shellName(v):'').filter(Boolean).join(' · ')}
function validInspection(before,after,r,side){return validItem(before,after,r,side)}
function ammoItemNotice(state,side,r){
 const kind=ITEMS[r.id].kind;
 if(['scan','scan2','mirror','randomScan'].includes(kind)){
  if(side!=='p')return 'Соперник проверил патрон.';
  const proof=inspectionProof(state,r);if(!proof)return 'Проверка устарела.';
  if(kind==='mirror')return (proof.ammo.total===1?'Последний и следующий: ':'Последний (№'+proof.positions[0]+', не следующий): ')+shellName(proof.values[0])+'.';
  if(kind==='scan')return 'Следующий патрон: '+shellName(proof.values[0])+'.';
  if(kind==='randomScan')return phoneCallText(side,r);
  return proof.values.map((v,i)=>'№'+proof.positions[i]+': '+shellName(v)).join(' · ');
 }
 if(kind==='eject'||kind==='last')return 'Извлечён '+(kind==='last'?'последний':'первый')+' патрон: '+shellName(r.changed[0])+' (уже вне оружия).';
 if(kind==='swap')return 'Первый и последний поменялись местами. Показания обновлены.';
 if(kind==='flip')return 'Тип первого патрона изменён. Состав обновлён.';
 return r.msg;
}

function ammoStatusText(state,shotVisual=null,shuffled=false){
 const ammo=ammoSummary(state);
 return (ammo.total?((shotVisual?'ПОСЛЕ ВЫСТРЕЛА: ':'ОСТАЛОСЬ: ')+(state.hard?ammo.total:ammo.hot+' БОЕВ. · '+ammo.blank+' ХОЛ.')):'ПУСТО')+(shuffled?' · ПЕРЕМЕШАНЫ':'');
}
function updateMonitor(state){
 if(!monitorTexture||!state)return;const ammo=ammoSummary(state),known=visibleChamber(state,busy,lastShotVisual),last=visibleLast(state,busy,lastShotVisual);
 const shuffled=!!(slavikEvent?.hit||onlineSlavikEvent?.hit);
 const sig=JSON.stringify([state.stage,state.localChar,ammo,state.hard,known,last,inspectionPositionsText(state),lastShotVisual,shuffled,...['p','e'].map(k=>{let a=state.actor[k];return [a.hp,a.max,a.shield,a.boost,a.block,a.usedItem,a.usedLens]})]);
 if(sig===monitorSignature)return;monitorSignature=sig;let c=monitorCanvas.getContext('2d');c.fillStyle='#100808';c.fillRect(0,0,768,470);c.fillStyle='#4b1617';for(let y of [16,176,336])c.fillRect(18,y,732,2);
 for(let [k,y] of [['p',82],['e',242]]){
  let a=state.actor[k],name=k==='p'?(state.localChar==null?'ИГРОК':CHAR[state.localChar].name):CHAR[state.stage].name;
  c.font='bold 34px monospace';c.textAlign='left';c.fillStyle='#f46b55';c.shadowColor='#db3c2b';c.shadowBlur=6;c.fillText(name,36,y-25);
  c.fillStyle='#dca38e';c.font='bold 28px monospace';c.textAlign='right';c.fillText(a.hp+'/'+a.max,728,y-25);c.textAlign='left';
  for(let j=0;j<a.max;j++){let x=40+j*91;c.fillStyle=j<a.hp?'#fa5b47':'#502020';c.shadowBlur=j<a.hp?10:0;c.beginPath();c.moveTo(x+36,y+55);c.lineTo(x+2,y+22);c.lineTo(x+2,y+5);c.lineTo(x+19,y-5);c.lineTo(x+36,y+6);c.lineTo(x+53,y-5);c.lineTo(x+70,y+5);c.lineTo(x+70,y+22);c.closePath();c.fill()}
  c.font='22px monospace';c.fillStyle='#ce9370';c.shadowBlur=0;c.fillText([a.shield?'БРОНЯ '+a.shield:'',a.boost?'×2':'',a.block?'БЛОК':'',a.usedItem?'ПРЕДМЕТ ✓':a.usedLens?'ЛУПА ✓':''].filter(Boolean).join(' • '),36,y+82)
 }
 c.font='bold 27px monospace';c.fillStyle='#e3d3bd';c.fillText(!ammo.total?'ПУСТО • ПЕРЕЗАРЯДКА':(lastShotVisual?'ПОСЛЕ: ':'ОСТАЛОСЬ: ')+(state.hard?ammo.total+' ПАТР.':ammo.hot+' БОЕВ. / '+ammo.blank+' ХОЛ.'),36,371,696);
 c.font='bold 25px monospace';c.fillStyle=known===1?'#ff8b67':known===0?'#84cfff':'#b0a49a';if(shuffled){c.fillStyle='#ffcb84';c.fillText('ПАТРОНЫ ПЕРЕМЕШАНЫ',36,408,696);c.font='20px monospace';c.fillText('ПРЕЖНИЕ ПРОВЕРКИ СБРОШЕНЫ',36,447,696)}else if(isShell(known))c.fillText(currentChamberText(state),36,408,696);
 if(!shuffled&&isShell(last)){c.font='bold 23px monospace';c.fillStyle=last===1?'#ff8b67':'#84cfff';c.fillText('ПОСЛЕДНИЙ: '+shellName(last),36,447,696)}
 if(!shuffled&&lastShotVisual){c.font='20px monospace';c.fillStyle=lastShotVisual.v===1?'#ff8b67':'#84cfff';c.fillText(shotNotice(lastShotVisual,state,true),36,447,696)}
 c.shadowBlur=0;c.fillStyle='#0003';for(let y=0;y<470;y+=6)c.fillRect(0,y,768,1);monitorTexture.needsUpdate=true
}
// Original arena deck. Every card is a physical object, kept separate from its summoned model.
const narekNew=new Set(['fireball','sparky','duplicate','iceSpirit','elite']);
const narekColors={uga:0xd9a244,king:0xbba16c,fireball:0xff6935,sparky:0x79cfff,duplicate:0xb78af2,iceSpirit:0x8be4f3,elite:0xb7d77e};
const narekGlyph={uga:'↯',king:'♛',fireball:'✹',sparky:'ϟ',duplicate:'⧉',iceSpirit:'❄',elite:'Ⅱ'};
const cardTextureCache=new Map();
let deckFx=[],sparkRigs={};
function isNarekSeat(state,side){return !!state&&seatCharacter(state,side)===3}
function deckMaterial(id){
 if(cardTextureCache.has(id))return cardTextureCache.get(id);
 const c=document.createElement('canvas');c.width=384;c.height=512;const x=c.getContext('2d'),accent='#'+(narekColors[id]||0xc7ab83).toString(16).padStart(6,'0');
 let bg=x.createLinearGradient(0,0,384,512);bg.addColorStop(0,'#2c251e');bg.addColorStop(.55,'#151616');bg.addColorStop(1,'#080a0b');x.fillStyle=bg;x.fillRect(0,0,384,512);
 x.strokeStyle=accent;x.lineWidth=7;x.strokeRect(12,12,360,488);x.strokeStyle='#8c7657';x.lineWidth=2;x.strokeRect(24,24,336,464);
 let glow=x.createRadialGradient(192,225,10,192,225,172);glow.addColorStop(0,accent+'aa');glow.addColorStop(1,'#17151500');x.fillStyle=glow;x.fillRect(27,45,330,350);
 x.strokeStyle=accent;x.globalAlpha=.55;x.lineWidth=2;for(let i=0;i<3;i++){x.beginPath();x.arc(192,218,87+i*23,0,Math.PI*2);x.stroke()}x.globalAlpha=1;
 x.textAlign='center';x.textBaseline='middle';
 const poly=(points,color)=>{x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=color;x.fill()};
 const disk=(a,b,r,color)=>{x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fillStyle=color;x.fill()};
 if(id==='fireball'){
  poly([[80,303],[102,192],[160,142],[168,199],[239,76],[231,196],[304,155],[280,280],[221,333],[144,336]],'#9e2e22');
  poly([[98,285],[132,196],[154,237],[237,126],[221,233],[281,190],[263,287],[212,326],[151,313]],'#ed6b24');
  poly([[132,283],[169,219],[189,257],[228,197],[248,278],[211,313],[163,307]],'#ffd184');disk(192,274,33,'#fff0bb');
 }else if(id==='sparky'){
  poly([[81,278],[102,244],[279,244],[303,279],[287,317],[97,317]],'#515d63');
  for(const a of [104,280]){disk(a,286,29,'#253038');disk(a,286,18,'#bf905a')}
  poly([[120,242],[135,176],[249,176],[265,242]],'#7a827f');
  for(const a of [147,236]){x.fillStyle='#b17b42';x.fillRect(a-10,127,20,104);for(let i=0;i<5;i++){x.fillStyle='#e7ae65';x.fillRect(a-21,133+i*18,42,7)}}
  disk(192,202,48,'#323b43');disk(192,202,33,'#8fdfff');disk(192,202,18,'#edffff');
  poly([[128,116],[188,145],[176,116],[219,93],[202,132],[257,120],[198,165],[207,145]],'#adf5ff');
 }else if(id==='iceSpirit'){
  for(let i=0;i<7;i++){const a=i*2.399,px=192+82*Math.cos(a),py=218+70*Math.sin(a);poly([[px,py-48],[px+29,py+22],[px-18,py+41]],i%2?'#80d4f1':'#bdeeff')}
  poly([[192,123],[267,178],[253,269],[192,312],[124,268],[118,180]],'#aaddec');poly([[192,123],[267,178],[192,204],[118,180]],'#e4faff');poly([[192,204],[253,269],[192,312],[124,268]],'#68a8c8');
  disk(161,212,15,'#174554');disk(225,212,15,'#174554');poly([[159,252],[225,252],[206,273],[180,271]],'#295c6b');
 }else if(id==='duplicate'){
  for(const [a,b] of [[144,235],[235,190]]){poly([[a,b-81],[a+62,b],[a,b+81],[a-62,b]],'#ad83e2');poly([[a,b-81],[a,b+81],[a-62,b]],'#5a497b');poly([[a,b-81],[a+62,b],[a,b+9]],'#e6c9ff');poly([[a,b-20],[a+20,b],[a,b+24],[a-20,b]],'#f6e4ff')}
 }else if(id==='elite'){
  for(const a of [132,250]){poly([[a-55,272],[a-35,236],[a+35,236],[a+55,272],[a+32,312],[a-32,312]],'#bb855f');poly([[a-37,248],[a-4,252],[a-5,278],[a-40,271]],'#d59c71');poly([[a+37,248],[a+4,252],[a+5,278],[a+40,271]],'#cc9268');poly([[a-22,279],[a+22,279],[a+28,297],[a-28,297]],'#a56b51');poly([[a-46,219],[a-35,164],[a+35,164],[a+46,219],[a+27,248],[a-27,248]],'#b98869');poly([[a-47,211],[a-41,160],[a,138],[a+41,160],[a+47,211]],'#465955');poly([[a-10,144],[a+10,144],[a+10,185],[a-10,185]],'#ac895a');x.fillStyle='#1b2725';x.fillRect(a-26,204,17,5);x.fillRect(a+9,204,17,5);x.fillStyle='#6c5540';x.fillRect(a-42,279,84,20)}
 }else{x.font='bold 142px sans-serif';x.fillStyle='#f6e5c4';x.fillText(narekGlyph[id]||'◇',192,218)}
 x.font='bold 24px sans-serif';x.fillStyle=accent;x.fillText('141  /  АРЕНА',192,57);
 x.fillStyle='#efe3d0';const words=ITEMS[id].name.toUpperCase().split(' ');x.font='bold 32px sans-serif';if(words.length>1){x.fillText(words.slice(0,-1).join(' '),192,414,320);x.fillText(words.at(-1),192,455,320)}else x.fillText(words[0],192,434,320);
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const material=new T.MeshBasicMaterial({map:tx,toneMapped:false});cardTextureCache.set(id,material);return material;
}
function makeArenaCard(id){
 const g=group(null);g.name='ArenaCard:'+id;bevel(g,.34,.018,.48,.005,mat(0x30291f,.8,.15),0,0,0);
 const face=mesh(g,new T.PlaneGeometry(.326,.463),deckMaterial(id),0,.012,0,-Math.PI/2);face.castShadow=false;face.receiveShadow=false;g.userData.card=true;return g;
}
function deckGlow(color){return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.55,roughness:.36,metalness:.15})}
// Original twin arena guardians. Physical silhouettes, open-faced forged
// helmets, a continuous anatomically shaded bare torso and articulated waist.
const eliteTemplates=[];
function eliteTorso(p,skinColor){
 const rows=[[0,.112,.083],[.055,.128,.088],[.12,.139,.096],[.19,.166,.106],[.245,.201,.105],[.295,.183,.092],[.342,.094,.069],[.378,.066,.059]];
 const n=48,pos=[],colors=[],idx=[],bell=(x,w)=>Math.exp(-((x/w)**2)),skin=new T.Color(skinColor);
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<(i===rows.length-2?6:5);j++){
  const [y,rx,rz]=rows[i].map((v,k)=>T.MathUtils.lerp(v,rows[i+1][k],j/5));
  for(let k=0;k<=n;k++){let a=k*2*Math.PI/n,sx=Math.sin(a),cz=Math.cos(a),x=rx*sx,front=Math.max(0,cz),back=Math.max(0,-cz);
   const pectoral=.041*bell(Math.abs(x)-.087,.077)*bell(y-.246,.054);
   const abs=.018*bell(Math.abs(x)-.043,.038)*(bell(y-.163,.024)+bell(y-.108,.024)+bell(y-.055,.026));
   const sternum=-.009*bell(x,.015)*bell(y-.214,.13);
   const scapula=.025*bell(Math.abs(x)-.090,.061)*bell(y-.234,.080);
   const z=rz*cz+(pectoral+abs+sternum)*front*front-scapula*back*back;
   pos.push(x,y,z);
   const shade=1+.075*front*bell(y-.28,.10)-.09*front*bell(x,.022)*bell(y-.17,.13)-.07*front*bell(y-.199,.019);
   const c=skin.clone().multiplyScalar(shade*(.96+.04*Math.cos(a*2)));colors.push(c.r,c.g,c.b);
  }
 }
 const count=pos.length/3/(n+1);for(let i=0;i<count-1;i++)for(let k=0;k<n;k++){let a=i*(n+1)+k,b=a+n+1;idx.push(a,a+1,b,b,a+1,b+1)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide});
 const torso=mesh(p,geo,material);torso.name='EliteBareTorso';return torso;
}
function makeEliteGuardian(variant=0){
 if(eliteTemplates[variant])return duplicateTemplate(eliteTemplates[variant]);
 const g=group(null);g.name='ArenaSummon:elite';
 const skinColor=variant?0xc68b69:0xbb7d5c,skin=smoothMat(skinColor,.79,0),warm=smoothMat(variant?0x9c5d48:0x9b5942,.87,0),lip=smoothMat(0x925044,.76,0);
 const leather=mat(0x392821,.91,0,'wood'),sole=mat(0x211c1a,.9),cloth=mat(variant?0x584953:0x405d62,.93,0,'wall');
 const steel=mat(variant?0x454954:0x39464a,.49,.73,'metal'),edge=mat(0xaa8552,.45,.67,'metal'),shadow=mat(0x252326,.79,.25),hair=smoothMat(variant?0x4a2d22:0x755036,.92,0);
 // Sandals/boots, calf wrappings, leather battle skirt with individual overlapping strips.
 for(const q of [-1,1]){
  const leg=group(g,q*.087,0,0);leg.name='EliteLeg'+q;
  ell(leg,0,.048,.042,.062,.047,.108,leather,16,10);bevel(leg,.123,.022,.184,.01,sole,0,.018,.042);
  link(leg,[0,.06,0],[q*.012,.20,-.009],.057,.069,skin,14);
  for(let i=0;i<3;i++){let wrap=cyl(leg,.061-i*.001,.063-i*.001,.026,leather,q*.006,.071+i*.031,-.003,0,0,q*.08,14);if(i===2)ring(leg,.059,.006,edge,0,.14,0,Math.PI/2,0,0,20)}
  ell(leg,q*.013,.208,.011,.061,.071,.064,skin,16,10);
  link(leg,[q*.012,.20,0],[-q*.006,.36,0],.083,.062,skin,14);
 }
 const hips=group(g,0,.333,0);
 ell(hips,0,.002,0,.138,.079,.094,cloth,18,12);
 for(let j=0;j<12;j++){let a=j*Math.PI/6;const panel=group(hips,Math.sin(a)*.12,-.056,Math.cos(a)*.088);panel.rotation.y=a;
  bevel(panel,.069,.168,.026,.008,j%3===0?cloth:leather,0,0,.009).rotation.x=.20;
  bevel(panel,.058,.022,.029,.004,edge,0,-.071,.016);
  ell(panel,0,.059,.027,.009,.009,.005,edge,8,6);
 }
 const belt=mesh(hips,new T.CylinderGeometry(.137,.132,.047,28,1,true),leather,0,.057,0);belt.scale.z=.72;
 bevel(hips,.081,.055,.021,.007,edge,0,.057,.105);bevel(hips,.043,.027,.013,.004,shadow,0,.057,.119);
 const upper=group(g,0,.374,0);upper.name='EliteUpper';
 eliteTorso(upper,skinColor);
 ell(upper,0,.35,-.004,.074,.095,.07,skin,18,10);
 for(const q of [-1,1]){
  const arm=group(upper,q*.185,.251,0);arm.name='EliteArm'+q;
  let shoulder=ell(arm,q*.023,-.01,0,.090,.105,.093,skin,20,12);shoulder.rotation.z=q*.2;
  link(arm,[q*.045,-.027,0],[q*.083,-.145,.01],.067,.083,skin,16);
  ell(arm,q*.059,-.079,.035,.067,.088,.061,skin,18,12).rotation.z=q*.2;
  ell(arm,q*.083,-.145,.01,.055,.052,.054,skin,16,10);
  const fore=group(arm,q*.083,-.145,.01);fore.name='EliteForearm'+q;
  link(fore,[0,0,0],[-q*.036,-.104,.038],.038,.052,skin,16);
  let cuff=link(fore,[-q*.017,-.068,.022],[-q*.034,-.110,.039],.047,.048,leather,16);
  for(const yy of [-.075,-.104])ring(fore,.046,.005,edge,-q*.027,yy,.031,Math.PI/2,0,0,20);
  for(let i=0;i<3;i++)ell(fore,-q*.05+i*.021,-.088,.071,.006,.007,.005,edge,8,6);
  const hand=makeHand(skin,-q,.56);hand.scale.setScalar(.55);hand.rotation.set(.85,0,q*.2);hand.position.set(-q*.037,-.131,.046);fore.add(hand);
  // Tiny chest and nipple details follow, rather than cover, the bare torso.
  ell(upper,q*.110,.223,.126,.012,.008,.004,warm,12,8);
 }
 const head=group(upper,0,.425,0);head.name='EliteHead';
 const skull=ell(head,0,.031,-.006,.108,.118,.098,skin,24,16);
 ell(head,0,-.042,.016,.093,.069,.090,skin,24,14);
 for(const q of [-1,1]){
  ell(head,q*.103,.014,-.011,.023,.037,.021,skin,16,10);
  ell(head,q*.116,.014,.003,.009,.023,.008,warm,12,8);
  ell(head,q*.071,-.011,.060,.036,.035,.035,skin,18,12);
  ell(head,q*.042,.038,.078,.028,.018,.022,warm,16,10);
  ell(head,q*.043,.040,.092,.021,.011,.010,smoothMat(0xdac6a0,.62,0),16,10);
  ell(head,q*.042,.040,.102,.008,.009,.004,smoothMat(0x292121,.38,0),12,8);
  let brow=ell(head,q*.045,.059,.092,.030,.009,.009,hair,16,8);brow.rotation.z=q*.18;
  // Short, asymmetrical beard/sideburns give the twins distinct faces.
  ell(head,q*.072,-.056,.060,.025,.040,.029,hair,14,10).rotation.z=q*.25;
 }
 ell(head,0,.004,.094,.025,.040,.028,skin,20,12);
 ell(head,0,-.015,.113,.029,.016,.024,skin,18,10);
 ell(head,0,-.066,.045,.066,.029,.056,hair,20,12);
 // Puckered lips, exposed under the open helmet, anchored for exact cheek contact.
 ell(head,0,-.040,.106,.022,.012,.018,lip,18,12);
 ell(head,0,-.048,.119,.013,.005,.009,shadow,14,8);
 const kissPoint=group(head,0,-.043,.128);kissPoint.name='EliteKissPoint';
 const helmet=group(head,0,.046,-.012);helmet.name='EliteHelmet';
 const crown=mesh(helmet,new T.SphereGeometry(1,28,16,0,Math.PI*2,0,Math.PI*.56),steel,0,.005,0);crown.scale.set(.127,.128,.125);
 const trim=ring(helmet,.124,.009,edge,0,.009,0,Math.PI/2,0,0,32);trim.scale.y=1.02;
 // Distinct forged brow shield and narrow longitudinal crest, not the reference game's helmet.
 bevel(helmet,.182,.027,.028,.006,steel,0,.019,.118);
 bevel(helmet,.046,.041,.018,.005,edge,0,.036,.132);
 for(let j=0;j<9;j++){let a=-1.38+j*.345;ell(helmet,Math.sin(a)*.124,.016,Math.cos(a)*.124,.007,.007,.006,edge,10,7)}
 for(let j=0;j<8;j++){let a=-1.2+j*.345;let plate=bevel(helmet,.025,.013,.047,.004,edge,0,.126*Math.cos(a),.116*Math.sin(a));plate.rotation.x=a;}
 for(const q of [-1,1]){
  const plate=bevel(helmet,.048,.085,.045,.011,steel,q*.111,-.032,-.004);plate.rotation.z=-q*.24;
  ell(helmet,q*.129,.000,.017,.007,.008,.007,edge,10,8);
  bevel(helmet,.021,.065,.015,.004,edge,q*.107,-.032,.024).rotation.z=-q*.24;
 }
 const heart=group(head,0,.205,.015);heart.name='EliteHeartAnchor';
 batchMovingGroups(g);eliteTemplates[variant]=g;return duplicateTemplate(g);
}
let eliteHeartTexture=null;
function makeEliteHeart(root){
 if(!eliteHeartTexture){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.beginPath();x.moveTo(64,112);x.bezierCurveTo(51,97,9,71,9,42);x.bezierCurveTo(9,8,49,7,64,35);x.bezierCurveTo(79,7,119,8,119,42);x.bezierCurveTo(119,71,77,97,64,112);x.closePath();
  const grad=x.createLinearGradient(0,12,0,114);grad.addColorStop(0,'#ffb0ac');grad.addColorStop(.38,'#ff5372');grad.addColorStop(1,'#c22949');x.fillStyle=grad;x.fill();x.strokeStyle='#ffdad2';x.lineWidth=3;x.stroke();
  x.beginPath();x.ellipse(32,32,12,6,-.6,0,Math.PI*2);x.fillStyle='#ffefea';x.fill();
  eliteHeartTexture=new T.CanvasTexture(c);eliteHeartTexture.colorSpace=T.SRGBColorSpace;
 }
 const m=new T.SpriteMaterial({map:eliteHeartTexture,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
 const sprite=new T.Sprite(m);sprite.name='EliteHealingHeart';sprite.visible=false;root.add(sprite);return sprite;
}
function eliteCheek(side,q){
 const pivot=watchRig&&mode==='spectate'?watchRig[side].head:side==='e'?headPivot:null;
 if(pivot){const mesh=pivot.getObjectByName('CharacterHead'),d=actorLook[3];return {point:mesh.localToWorld(new T.Vector3(...facePoint(d,q<0?.364:.636,.277,.012))),away:new T.Vector3(q,0,-.12).applyQuaternion(mesh.getWorldQuaternion(new T.Quaternion())).setY(0).normalize()}}
 // For the first-person seat, keep the summoned faces in front of the camera,
 // not behind its near plane where a model of the local player would be.
 return {point:new T.Vector3(-q*.22,2.13,1.52),away:new T.Vector3(-q,0,.04).normalize()};
}
function tickElite(f,t){
 const sm=T.MathUtils.smoothstep,approach=sm(t,.13,.48)*(1-sm(t,.68,.89)),appearance=sm(t,0,.16)*(1-sm(t,.85,1));
 for(let i=0;i<2;i++){
  const q=i===0?-1:1,m=f.models[i],target=eliteCheek(f.side,q),upper=m.getObjectByName('EliteUpper'),head=m.getObjectByName('EliteHead'),mouth=m.getObjectByName('EliteKissPoint');
  // A planted stance and forward waist bend reach the actual rotating cheek.
  m.visible=appearance>.01;m.position.set(0,0,0);m.rotation.set(0,Math.atan2(-target.away.x,-target.away.z),0);m.scale.setScalar(1);
  upper.rotation.x=.40*approach;head.rotation.x=-.19*approach;
  for(const a of [-1,1]){m.getObjectByName('EliteArm'+a).rotation.x=-.17*approach+.08*Math.sin(t*20+a)*((1-approach)*appearance);m.getObjectByName('EliteForearm'+a).rotation.x=-.23*approach}
  m.updateWorldMatrix(true,true);
  const anchor=mouth.getWorldPosition(new T.Vector3()),fullScale=target.point.y/Math.max(.20,anchor.y),scale=fullScale*Math.max(.015,appearance);
  m.scale.setScalar(scale);const gap=.45*(1-approach)+.15*(1-appearance);
  m.position.set(target.point.x-anchor.x*scale+target.away.x*gap,0,target.point.z-anchor.z*scale+target.away.z*gap);m.updateWorldMatrix(true,true);
  const base=m.getObjectByName('EliteHeartAnchor').getWorldPosition(new T.Vector3());
  for(let j=0;j<3;j++){const h=f.hearts[i*3+j],u=T.MathUtils.clamp((t-.45-j*.045)/.36,0,1),alpha=sm(t,.45+j*.045,.52+j*.045)*(1-sm(u,.60,1));h.visible=alpha>.01;h.material.opacity=alpha;h.position.copy(base).add(new T.Vector3((j-1)*.12+.05*Math.sin(u*5+i),.02+.31*u+(j===0?.05:0),.02*(j-1)));h.scale.setScalar((j===0?.24:.12)*(.65+.35*sm(u,0,.22)));}
 }
}

function makeNarekModel(id,variant=0){
 if(id==='elite')return makeEliteGuardian(variant);
 const g=group(null);g.name='ArenaSummon:'+id;const steel=mat(0x343b40,.46,.7),bronze=mat(0xa7743a,.46,.7),dark=mat(0x202129,.85,.25);
 const glow=deckGlow(narekColors[id]||0xffc478);
 if(id==='fireball'){
  mesh(g,new T.IcosahedronGeometry(.17,1),glow,0,.2,0);
  for(let i=0;i<9;i++){const a=i*2.399;let p=mesh(g,new T.ConeGeometry(.045,.18,5),deckGlow(i%2?0xffbe55:0xd93e14),Math.cos(a)*.12,.16+(i%3)*.075,Math.sin(a)*.12);p.rotation.set(Math.sin(a),a,-Math.cos(a)*.9)}
 }else if(id==='sparky'){
  bevel(g,.48,.14,.53,.025,steel,0,.09,0);for(const q of [-1,1]){bevel(g,.12,.17,.48,.025,dark,q*.22,.085,0);for(let i=0;i<3;i++)cyl(g,.065,.065,.028,bronze,q*.285,.078,-.15+i*.15,0,0,Math.PI/2,10)}
  bevel(g,.29,.26,.34,.03,steel,0,.23,0);for(const q of [-1,1]){cyl(g,.055,.055,.23,bronze,q*.11,.41,0);for(let i=0;i<4;i++)mesh(g,new T.TorusGeometry(.065,.012,6,12),bronze,q*.11,.32+i*.06,0,Math.PI/2);}
  cyl(g,.09,.07,.29,steel,0,.31,.16,Math.PI/2);cyl(g,.075,.075,.024,glow,0,.31,.315,Math.PI/2,0,0,10);
 }else if(id==='duplicate'){
  for(const q of [-1,1]){let gem=mesh(g,new T.OctahedronGeometry(.145),glow,q*.09,.24+q*.035,0,0,.3,q*.34);gem.scale.set(.65,1.3,.65);mesh(g,new T.TorusGeometry(.092,.012,5,12),bronze,q*.09,.24+q*.035,0,0,0,q*.34)}
 }else if(id==='iceSpirit'){
  let core=mesh(g,new T.IcosahedronGeometry(.13,1),mat(0xa8e9ff,.25,.22),0,.20,0);core.scale.set(.8,1.18,.88);
  for(let i=0;i<7;i++){let a=i*2.4,cr=mesh(g,new T.OctahedronGeometry(.095),glow,.105*Math.sin(a),.18+.075*(i%3),.105*Math.cos(a));cr.scale.set(.45,1.7,.45);cr.rotation.set(.5*Math.sin(a),a,-.55*Math.cos(a))}
  for(const q of [-1,1])ell(g,q*.045,.23,.103,.025,.02,.012,dark,8,6);
 }
 return g;
}
function clearDeckFx(){for(const f of deckFx){f.root.parent?.remove(f.root);for(const m of f.owned||[])m.dispose();if(f.source)f.source.visible=true}deckFx=[];for(const rig of Object.values(sparkRigs))rig.parent?.remove(rig);sparkRigs={}}
function deckParticles(f,color,count=24){const m=new T.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false});f.owned.push(m);f.particles=Array.from({length:count},(_,i)=>mesh(f.root,geocache['deckParticle'+i%4]??=new T.OctahedronGeometry(.014+(i%4)*.005),m));f.particleMat=m}
function deckCast(side,id,index){
 if(!effectGroup)return;const source=itemModels.find(o=>o.userData.interaction.side===side&&o.userData.interaction.index===index),origin=source?new T.Box3().setFromObject(source).getCenter(new T.Vector3()):new T.Vector3(0,1.16,side==='p'?.6:-.6);
 const root=group(effectGroup);const model=makeArenaCard(id);root.add(model);const f={root,model,origin,source,type:'cast',side,start:performance.now(),duration:CARD_CAST_MS,owned:[]};model.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;f.owned.push(o.material)}});deckParticles(f,narekColors[id]||0xd8b37e,28);deckFx.push(f);return f;
}
function deckHead(side){if(watchRig&&mode==='spectate')return new T.Box3().setFromObject(watchRig[side].head).getCenter(new T.Vector3());if(side==='e'&&headPivot)return new T.Box3().setFromObject(headPivot).getCenter(new T.Vector3());return new T.Vector3(0,2.1,1.93)}
function deckEffect(side,id,r={}){
 if(!effectGroup)return 0;const root=group(effectGroup),duration=id==='elite'?3500:id==='med'?2850:id==='duplicate'?2380:id==='iceSpirit'?2380:2100;
 const f={root,type:id,side,origin:new T.Vector3(0,1.72,side==='p'?.80:-.80),start:performance.now(),duration,owned:[],models:[]};deckFx.push(f);if(mode==='spectate'&&watchAction?.ev.item===id)f.replay=watchAction;
 if(id==='elite'){for(let i=0;i<2;i++){const m=makeNarekModel('elite',i);root.add(m);m.visible=false;f.models.push(m)}f.origin=deckHead(side);f.hearts=Array.from({length:6},()=>makeEliteHeart(root));f.owned.push(...f.hearts.map(h=>h.material));}
 else if(id==='duplicate'){const m=makeNarekModel(id);root.add(m);f.models.push(m);if(ITEMS[r.changed?.[0]]){const copy=makeProp(r.changed[0]);root.add(copy);let sz=new T.Box3().setFromObject(copy).getSize(new T.Vector3());copy.scale.setScalar(.39/Math.max(sz.x,sz.y,sz.z));f.models.push(copy)}}
 else {const m=narekNew.has(id)?makeNarekModel(id):makeProp(id);root.add(m);let sz=new T.Box3().setFromObject(m).getSize(new T.Vector3());m.scale.setScalar((id==='sparky'?.56:.43)/Math.max(sz.x,sz.y,sz.z));f.models.push(m)}
 if(id==='iceSpirit'){const o=itemModels.find(o=>o.userData.interaction.side===other(side)&&o.userData.interaction.slot===r.changed?.[0]);f.target=o?new T.Box3().setFromObject(o).getCenter(new T.Vector3()):new T.Vector3(0,1.3,side==='p'?-.8:.8)}
 if(id==='fireball')f.target=new T.Vector3(0,1.48,0);
 deckParticles(f,narekColors[id]||0xe4c38d,32);return duration;
}
function syncSparkRigs(state){
 if(!effectGroup)return;
 for(const side of ['p','e']){
  let r=sparkRigs[side],charge=state.actor[side].sparkCharge;
  if(charge==null){r?.parent?.remove(r);delete sparkRigs[side];continue}
  if(!r){r=makeNarekModel('sparky');r.scale.setScalar(.9);r.position.set(2.26,1.14,side==='p'?.85:-.85);r.rotation.y=side==='p'?Math.PI:0;effectGroup.add(r);sparkRigs[side]=r}
 }
}
function deckStrike(side){if(!effectGroup)return 0;const root=group(effectGroup),origin=sparkRigs[side]?.position.clone().add(new T.Vector3(0,.35,0))||new T.Vector3(2.18,1.5,side==='p'?.85:-.85),target=deckHead(other(side));
 const f={root,type:'strike',side,origin,target,start:performance.now(),duration:1150,owned:[]};deckFx.push(f);deckParticles(f,0x9fe5ff,32);
 const pts=Array.from({length:13},(_,i)=>{let p=origin.clone().lerp(target,i/12);if(i&&i<12){p.x+=Math.sin(i*7.1)*.14;p.y+=Math.cos(i*5.7)*.14;}return p});let m=new T.LineBasicMaterial({color:0xb9edff,transparent:true,opacity:1});f.owned.push(m);f.arc=new T.Line(new T.BufferGeometry().setFromPoints(pts),m);root.add(f.arc);const rayMat=new T.MeshBasicMaterial({color:0xb9edff,transparent:true,opacity:1,depthWrite:false});f.owned.push(rayMat);f.rayMat=rayMat;for(let i=1;i<pts.length;i++){const dir=pts[i].clone().sub(pts[i-1]),seg=mesh(root,new T.CylinderGeometry(.010,.010,dir.length(),5),rayMat);seg.position.copy(pts[i-1]).lerp(pts[i],.5);seg.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());seg.castShadow=false;}return f.duration}
function tickDeckFx(now){
 for(let j=deckFx.length-1;j>=0;j--){
  const f=deckFx[j],t=T.MathUtils.clamp((f.replay?f.replay.visualMs-f.replay.commitAt:f.progress??(now-f.start))/f.duration,0,1),sm=T.MathUtils.smoothstep;
  if(t>=1){f.root.parent?.remove(f.root);for(const m of f.owned)m.dispose();deckFx.splice(j,1);continue}
  let point=f.origin.clone(),env=sm(t,0,.15)*(1-sm(t,.76,1));
  if(f.type==='cast'){if(f.source)f.source.visible=false;point.y+=.60*sm(t,0,.42);f.model.position.copy(point);f.model.rotation.set(.15+1.15*sm(t,.08,.42),.85*sm(t,.08,.52),0);const a=1-sm(t,.60,.99);f.model.scale.setScalar(Math.max(.02,a));f.model.traverse(o=>{if(o.isMesh)o.material.opacity=a});env=sm(t,.35,.65)*(1-sm(t,.8,1))}
  else if(f.type==='strike'){point.lerp(f.target,sm(t,.06,.44));f.arc.material.opacity=(.54+.46*Math.sin(t*90)**2)*(1-sm(t,.65,1));f.rayMat.opacity=f.arc.material.opacity;env=1-sm(t,.55,1)}
  else if(f.type==='elite'){point.copy(deckHead(f.side));tickElite(f,t)}
  else {if(f.target)point.lerp(f.target,sm(t,.25,.75));else point.y+=.13*Math.sin(t*Math.PI);for(let i=0;i<f.models.length;i++){let m=f.models[i];m.position.copy(point).add(new T.Vector3(i*.36,-.10,0));m.rotation.y=t*4.5+i;const k=sm(t,0,.15)*(1-sm(t,.78,1));if(!m.userData.deckScale)m.userData.deckScale=m.scale.x;m.scale.setScalar(Math.max(.01,m.userData.deckScale*k));if(f.type==='med')poseMedKit(m,t*MED_ACTION_MS)}}
  f.particleMat.opacity=env*.92;for(let i=0;i<f.particles.length;i++){let p=f.particles[i],a=i*2.399+t*5,rad=.08+(.32+.09*(i%5))*t;p.position.copy(point).add(new T.Vector3(Math.cos(a)*rad,Math.sin(a*1.6)*rad*.76,Math.sin(a)*rad));p.rotation.set(a,a*.9,t*8);p.scale.setScalar(Math.max(.01,env))}
 }
 for(const r of Object.values(sparkRigs))r.rotation.z=.018*Math.sin(now*.023);
}

// A small, temporary framing adjustment keeps the heads and rising hearts
// below the HUD in landscape and portrait, including a first-person heal.
function frameEliteCamera(now){
 if(!camera)return;
 const aspect=camera.aspect,base=mode==='spectate'?spectatorCameraPose(aspect).fov:aspect<.85?82:aspect<1.3?68:59;
 const f=deckFx.find(f=>f.type==='elite'),sm=T.MathUtils.smoothstep;
 if(!f){if(camera.fov!==base){camera.fov=base;camera.updateProjectionMatrix()}return}
 const t=T.MathUtils.clamp((f.replay?f.replay.visualMs-f.replay.commitAt:f.progress??(now-f.start))/f.duration,0,1),k=sm(t,0,.24)*(1-sm(t,.82,1)),own=mode!=='spectate'&&f.side==='p',watch=mode==='spectate';
 const targetFov=Math.min(145,base+k*(aspect<.85?4:watch?16:own?20:8));
 if(camera.fov!==targetFov){camera.fov=targetFov;camera.updateProjectionMatrix()}
 const aim=camera.getWorldDirection(new T.Vector3());aim.y+=k*(own?.26:watch?.16:.09);camera.lookAt(camera.position.clone().add(aim));camera.updateMatrixWorld(true);
}

function freezeCardModel(o){const m=new T.MeshStandardMaterial({color:0x82e0ff,transparent:true,opacity:.46,roughness:.22,metalness:.17,depthWrite:false});const b=new T.Box3().setFromObject(o),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());for(let i=0;i<5;i++){const q=mesh(o,new T.OctahedronGeometry(.045),m,center.x+(i-2)*size.x*.16,center.y+size.y*.4+.04,center.z+(i%2-.5)*size.z*.65);q.scale.set(.7,1.6,.7);q.castShadow=false;}o.userData.frozen=true}
function highDpiRatio(w,h,q,dpr){const limit=q==='low'?1:q==='high'?3:2.5,pixels=q==='low'?1200000:q==='high'?6500000:4200000;return Math.min(dpr||1,limit,Math.sqrt(pixels/Math.max(1,w*h)))}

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
const portraitTextures={},portraitReady={},sculptCache=new Map();
function portraitTexture(id){
 if(portraitTextures[id])return portraitTextures[id];
 const d=actorLook.find(d=>d.id===id)||actorLook[0],source=id==='rostik'?ROSTIK_PORTRAIT:ASSETS[id];
 // Allocate a fully opaque GPU-ready texture immediately, before decoding.
 // Every room and both spectator rigs share this exact persistent texture.
 const canvas=document.createElement('canvas');canvas.width=825;canvas.height=1100;
 const ctx=canvas.getContext('2d',{alpha:false}),hex=c=>'#'+c.toString(16).padStart(6,'0');
 ctx.fillStyle=hex(d.cloth);ctx.fillRect(0,0,825,1100);
 const silhouette=(rows,col)=>{ctx.beginPath();rows.forEach(([v,l],i)=>i?ctx.lineTo(l*825,v*1100):ctx.moveTo(l*825,v*1100));for(const [v,,r] of [...rows].reverse())ctx.lineTo(r*825,v*1100);ctx.closePath();ctx.fillStyle=hex(col);ctx.fill()};
 silhouette(d.body,d.cloth);silhouette(d.head,d.skin);silhouette(d.head.filter(row=>row[0]<d.hairEnd+.03),d.hair);
 // Readable, opaque fallback face even if the portrait request is delayed or fails.
 for(const q of [-1,1]){ctx.beginPath();ctx.ellipse(825*(.5+q*.079),1100*d.eye,25,11,0,0,Math.PI*2);ctx.fillStyle='#241b17';ctx.fill();ctx.beginPath();ctx.ellipse(825*(.5+q*.075),1100*d.eye,8,7,0,0,Math.PI*2);ctx.fillStyle='#b8a89b';ctx.fill()}
 ctx.fillStyle='#6b4236';ctx.fillRect(405,1100*d.nose,13,22);
 ctx.beginPath();ctx.ellipse(412,1100*d.mouth,44,12,0,0,Math.PI*2);ctx.fillStyle='#442821';ctx.fill();
 if(id==='rostik'){ctx.fillStyle='#241e1e';ctx.beginPath();ctx.moveTo(285,330);ctx.lineTo(537,330);ctx.lineTo(515,490);ctx.lineTo(326,490);ctx.closePath();ctx.fill()}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.userData.file=source;tex.userData.opaquePortrait=true;portraitTextures[id]=tex;
 portraitReady[id]=new Promise(resolve=>{
  let finished=false;const finish=()=>{if(!finished){finished=true;resolve(tex)}};
  const paint=img=>{try{
   // Keep the already-painted underlying face where the original art has alpha.
   // Source art is never allowed to make the geometry transparent.
   ctx.drawImage(img.image,0,0,825,1100);tex.needsUpdate=true;tex.userData.decoded=true;
  }catch(err){console.warn('Portrait fallback:',id,err)}finally{img.dispose();finish()}};
  const loader=new T.TextureLoader();
  loader.load(source,paint,undefined,()=>{if(id==='rostik')loader.load(ASSETS.rostik,paint,undefined,finish);else finish()});
 });
 return tex;
}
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
function sculptSection(d,texture,isHead,cloth,skin,hair,detail=false){
 const cacheKey=d.id+":"+isHead+":"+detail;
 if(sculptCache.has(cacheKey)){const o=sculptCache.get(cacheKey).clone(false);o.userData.sharedModel=true;return o}
 const rows=isHead?d.head:d.body,n=detail?(isHead?72:44):(isHead?48:32),base=isHead?d.neck:figBase,frontZ=isHead?.033:-.082;
 let dense=[];
 for(let i=0;i<rows.length-1;i++){let a=rows[i],b=rows[i+1],steps=detail?(isHead?4:3):(isHead?3:2);for(let j=0;j<steps;j++){let t=j/steps;dense.push(a.map((x,k)=>T.MathUtils.lerp(x,b[k],t)))}}dense.push(rows.at(-1));
 let pos=[],uv=[],color=[],frontIndices=[],hairIndices=[],skinIndices=[],clothIndices=[];
 for(let r of dense){let [v,l,rr,depth]=r,center=(l+rr)/2,half=(rr-l)/2;for(let j=0;j<=n;j++){
   let ang=-Math.PI/2+j*2*Math.PI/n,sx=Math.sin(ang),cz=Math.cos(ang),u=center+sx*half,x=(u-.5)*figWidth,y=(base-v)*figHeight;
   let z=frontZ+cz*(cz>=0?depth:(isHead?depth*(detail?1.12:.83):depth*(detail?1.16:.86)));
   if(isHead&&cz>0)z+=faceRelief(d,u,v)*Math.pow(cz,.85)*(detail?1.14:1);
   if(detail){
    // Fuller temple, occiput and jaw contours rather than a flat extruded portrait.
    const flank=Math.pow(1-Math.max(0,cz),2);
    if(isHead){
     x+=Math.sign(sx)*flank*(.023*normalBell(v-d.eye+.055,.105)-.012*normalBell(v-d.mouth,.061));
     z-=Math.max(0,-cz)*(.027*normalBell(v-d.eye+.08,.13)+.012*normalBell(v-d.neck+.045,.065));
     const hairline=d.hairEnd+.042+.027*Math.abs(sx);
     if(v<hairline&&cz<.07){const ripple=(d.id==='rostik'?.011:.004)*Math.sin(ang*19+v*75)*Math.sin(v*53);x+=sx*ripple;z+=cz*ripple;}
    }else{
     // Shoulder and flank folds follow the continuous fabric surface.
     const fold=.009*Math.sin(v*52+Math.abs(sx)*4)*normalBell(v-.69,.20)*flank;
     x+=sx*fold;z+=cz*fold;
    }
   }
   // A narrow neck, full skull and full back remain three-dimensional.
   pos.push(x,y,z);uv.push(u,1-v);
   // Vitya is brown-haired, not ginger; keep the original red rim light subtle.
   let brown=isHead&&d.id==='vitya'&&v<.278&&(v<.16||Math.abs(u-.5)>.14);
   const shade=detail?1-.12*Math.max(0,-cz)-.035*Math.abs(sx)*Math.sin(v*76+ang*13):1;
   color.push((brown?.72:1)*shade,(brown?.85:1)*shade,(brown?.91:1)*shade);
 }}
 for(let i=0;i<dense.length-1;i++)for(let j=0;j<n;j++){
   let a=i*(n+1)+j,b=a+n+1,tri=[a,b,a+1,b,b+1,a+1];
   if(j<n/2)frontIndices.push(...tri);
   else if(!isHead)clothIndices.push(...tri);
   else if(detail&&d.id==='rostik'&&dense[i][0]>.335&&dense[i][0]<.45&&Math.abs(Math.sin(-Math.PI/2+(j+.5)*2*Math.PI/n))>.64)clothIndices.push(...tri);
   else if(dense[i][0]<((d.id==='vitya'?.30:d.id==='rostik'?.335:d.id==='helin'?.30:d.hairEnd+.045)+(detail?.035*Math.max(0,-Math.cos(-Math.PI/2+(j+.5)*2*Math.PI/n)):0)))hairIndices.push(...tri);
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
 let front=!isHead&&d.id==='gleb'?cloth:new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:.88,metalness:0,flatShading:false,side:T.DoubleSide,vertexColors:true,alphaTest:0,transparent:false,opacity:1,depthWrite:true,emissive:0xffffff,emissiveMap:texture,emissiveIntensity:isHead?.20:.13});
 let o=new T.Mesh(geo,[front,...(detail?[hair,skin,cloth].map(m=>{const c=m.clone();c.vertexColors=true;return c}):[hair,skin,cloth])]);o.castShadow=o.receiveShadow=true;
 if(detail)o.userData.profileDetail=true;
 if(isHead){
  o.name='CharacterHead';geo.computeBoundingBox();geo.computeBoundingSphere();
  // This small articulated mesh must not disappear due to a stale culling bound.
  o.frustumCulled=false;
 }
 o.userData.sharedModel=true;sculptCache.set(cacheKey,o.clone(false));
 return o;
}
function surfaceStroke(parent,d,pts,material,thick=.006){
 let verts=pts.map(([u,v])=>facePoint(d,u,v,.013));
 for(let k=1;k<verts.length;k++)link(parent,verts[k-1],verts[k],thick,thick,material,5);
}
function addHeadFeatures(g,d,i,hair,skin,detail=false){
 // Hair stays on the sculpted head silhouette. No separate protruding facets.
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
 if(d.id==='narek'||d.id==='gleb'||detail&&['vitya','helin'].includes(d.id)){
   // Sculpt compact ears as a continuous curved helix and shallow concha, nestled into the skull.
   let v=d.eye+.014,row=sampleContour(d.head,v),cy=(d.neck-v)*figHeight;
   for(let q of [-1,1]){
    let x=((q<0?row[1]:row[2])-.5)*figWidth-q*.009;
    let ear=group(g,x,cy,-.008);ear.rotation.y=q*(detail?.78:.35);ear.rotation.z=-q*.09;if(detail&&d.hood)ear.scale.setScalar(.78);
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
function makeOpponent(i,detail=false){
 const d=actorLook[i],c=CHAR[i];
 if(d.id!==c.id)throw Error('Incorrect character art: '+c.id+' '+d.id);
 let root=group(null,0,1.10,-1.87);
 root.userData={character:c.id,art:d.id};
 let texture=portraitTexture(d.id);
 const profileMaterial=(color,rough,kind)=>{
  const base=mat(color,rough,0,kind);
  if(!detail)return base;
  const key='profile:'+color+':'+rough+':'+kind;
  if(!matCache[key]){const m=base.clone();m.flatShading=false;matCache[key]=m;}
  return matCache[key];
 };
 let cloth=profileMaterial(d.cloth,.96,'wall'),skin=profileMaterial(d.skin,.89,'skin'),hair=profileMaterial(d.hair,.96,'wall');
 torso=group(root,0,0,0);
 torso.add(sculptSection(d,texture,false,cloth,skin,hair,detail));
 // Neck is seated into the shoulder geometry instead of a floating cylinder.
 let neckY=(figBase-d.neck)*figHeight;
 ell(torso,0,neckY+.014,-.008,.109,.13,.113,skin,12,8);
 headPivot=group(torso,0,neckY,0);headPivot.name='CharacterHeadPivot';
 headPivot.scale.set(1.065,1.065,1.015);
 headPivot.add(sculptSection(d,texture,true,cloth,skin,hair,detail));
 addHeadFeatures(headPivot,d,i,hair,skin,detail);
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
   let upper=link(a,[0,.02,0],[side*.12,-.32,.10],.111,.147,cloth,detail?18:10);
   let shoulder=ell(a,side*.005,-.035,.005,.14,.145,.15,cloth,detail?18:10,detail?12:7);shoulder.rotation.z=side*-.20;
   let elbow=group(a,side*.12,-.32,.10),endY=.062-elbowY;
   if(d.hood){
    link(elbow,[0,0,0],[-side*.115,endY,.40],.088,.118,cloth,10);
    link(elbow,[-side*.10,endY+.024,.348],[-side*.115,endY,.414],.092,.092,mat(0x302827,.96,0,'wall'),10);
   }else{
    // Short sleeves finish cleanly around the upper forearm.
    link(elbow,[0,.025,-.025],[-side*.027,endY*.26,.10],.116,.116,cloth,10);
    link(elbow,[-side*.025,endY*.24,.09],[-side*.115,endY,.405],.075,.096,skin,10);
   }
   let h=makeHand(skin,-side);h.position.set(-side*.115,endY,.405);h.scale.setScalar(1.04);h.rotation.y=side*.09;elbow.add(h);
   const arm={a,elbow,h};arm.rest=captureArm(arm);return arm;
 }
 leftArm=arm(-1);rightArm=arm(1);
 root.scale.set(1.62,1.48,1.14);
 let chair=group(room,0,1.10-.23*root.scale.y,-1.87-.35*root.scale.z);chair.scale.copy(root.scale);chair.name='StationaryChair';opponentChair=chair;
 bevel(chair,.98,1.24,.15,.07,BLACK(),0,.72,0);bevel(chair,.86,.13,.66,.035,BLACK(),0,.11,.22);
 for(let x of [-.35,.35])for(let z of [-.02,.40])box(chair,.075,.64,.08,METAL(),x,-.26,z);
 batchMovingGroups(chair);
 batchMovingGroups(root);
 if(i===2){leylaPets=[1,-1].map(q=>{const pet=group(torso,q*(shX+.028),shY+.105,-.035);pet.name=q>0?'LeylaLeftShoulder':'LeylaRightShoulder';let dog=makeProp('leyla');dog.scale.set(.92,.98,1.0);dog.rotation.y=-q*.28;pet.add(dog);pet.visible=false;return pet});leylaPet=leylaPets[0];}
 return root;
}

function register(o,data){o.userData.interaction=data;interact.push(o)}
function ancestor(o){while(o){if(o.userData.interaction)return o;o=o.parent}return null}
function clearItems(){interact=interact.filter(x=>x===weapon||x===opponent||x.userData.interaction?.type==='slavik');while(rootItems.children.length)rootItems.remove(rootItems.children[0]);itemModels=[]}
let equipped={},blockVisualHold=null;
let wornHelmetTemplate=null;
function makeWornHelmet(){
 if(!wornHelmetTemplate){
  let g=wornHelmetTemplate=group(null),olive=mat(0x52564a,.91,.23,'metal'),rim=mat(0x252d2a,.79,.25,'metal'),strap=mat(0x554e3e,.97,0,'wall'),steel=mat(0x77796c,.64,.39,'metal');
  // Sculpted cap fitted to Gleb's head envelope; back sits lower while brow remains visible.
  let verts=[],inds=[],uv=[],n=48,rows=14;
  for(let j=0;j<=rows;j++)for(let k=0;k<=n;k++){let a=k*Math.PI*2/n,front=Math.cos(a),end=1.53+.16*Math.max(0,-front),t=(j/rows)*end;
   verts.push(.244*Math.sin(t)*Math.sin(a),.515+.194*Math.cos(t),-.005+.221*Math.sin(t)*Math.cos(a));uv.push(k/n,1-j/rows);}
  for(let j=0;j<rows;j++)for(let k=0;k<n;k++){let a=j*(n+1)+k,b=a+n+1;inds.push(a,b,a+1,b,b+1,a+1)}
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(inds);geo.computeVertexNormals();let shell=mesh(g,geo,olive);shell.material.side=T.DoubleSide;
  let points=[];for(let k=0;k<=n;k++){let a=k*Math.PI*2/n,t=1.53+.16*Math.max(0,-Math.cos(a));points.push([.245*Math.sin(t)*Math.sin(a),.515+.194*Math.cos(t),-.005+.221*Math.sin(t)*Math.cos(a)])}
  cable(g,points,0x272d29,.014);
  for(let q of [-1,1]){link(g,[q*.221,.51,.038],[q*.185,.385,.066],.014,.016,strap,8);bevel(g,.021,.051,.035,.005,steel,q*.191,.402,.067);ell(g,q*.232,.509,.086,.013,.013,.013,steel,10,6)}
  bevel(g,.105,.043,.035,.006,rim,0,.53,.215);box(g,.056,.014,.006,steel,0,.53,.236);
  mergeGeometryUnder(g,true);
 }
 return duplicateTemplate(wornHelmetTemplate);
}
let armorCarrierTemplate=null;
function makeArmorCarrier(){
 if(!armorCarrierTemplate){
  const g=armorCarrierTemplate=group(null),fabric=mat(0x45473b,.98,0,'wall'),trim=mat(0x222821,.94,0,'wall'),web=mat(0x686249,.93,0,'wall'),steel=mat(0x44494a,.70,.25,'metal'),edge=mat(0x868579,.65,.36,'metal'),buck=mat(0x2a2b28,.71,.22,'metal');
  // Shaped vest with arm cutouts, neck notch, faceted ceramic panels and sewn webbing.
  const contour=[[-.29,-.23],[-.31,-.07],[-.28,.13],[-.21,.20],[-.18,.27],[-.095,.27],[-.075,.18],[.075,.18],[.095,.27],[.18,.27],[.21,.20],[.28,.13],[.31,-.07],[.29,-.23],[.21,-.27],[-.21,-.27]];
  const shape=(pts,thick,bevelSize,m,z)=>{let sh=new T.Shape();pts.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();let geo=new T.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:true,bevelSize,bevelThickness:bevelSize,bevelSegments:1,steps:1});geo.translate(0,0,-thick/2);return mesh(g,geo,m,0,0,z)};
  shape(contour,.055,.013,trim,.205);shape(contour.map(([x,y])=>[x*.94,y*.95]),.037,.011,fabric,.248);
  shape(contour.map(([x,y])=>[x*.93,y*.98]),.045,.012,fabric,-.205);
  const ceramic=[[-.215,-.16],[-.226,.075],[-.145,.145],[.145,.145],[.226,.075],[.215,-.16],[.14,-.207],[-.14,-.207]];
  shape(ceramic,.043,.012,steel,.287);
  for(let q of [-1,1]){
   let sidePanel=bevel(g,.105,.28,.048,.012,steel,q*.23,-.025,.260);sidePanel.rotation.y=q*.40;
   let shoulder=box(g,.090,.042,.41,web,q*.147,.274,.006,0,0,q*.03);
   box(g,.088,.035,.43,trim,q*.147,.254,.006);
   for(let y of [-.14,-.044,.052]){box(g,.105,.051,.365,web,q*.27,y,-.002,0,0,q*.02);box(g,.053,.041,.013,buck,q*.258,y,.206);box(g,.031,.023,.014,edge,q*.258,y,.216)}
   for(let y of [-.176,.10])cyl(g,.012,.012,.010,edge,q*.16,y,.324,Math.PI/2,0,0,8);
  }
  for(let y of [-.101,-.025,.05])box(g,.31,.025,.013,web,0,y,.322);
  // High-contrast shield patch on the actual chest, rather than a floating rectangle.
  const patch=[[-.067,.064],[.067,.064],[.067,.008],[.045,-.034],[0,-.068],[-.045,-.034],[-.067,.008]];
  const shield=shape(patch,.014,.003,mat(0xb7a06a,.68,.23),.342);shield.position.y=.045;
  const inner=shape(patch.map(([x,y])=>[x*.78,y*.78]),.008,.002,mat(0x35463c,.83,.06),.354);inner.position.y=.045;
  box(g,.020,.073,.008,edge,0,.048,.362);box(g,.063,.020,.008,edge,0,.06,.364);
  mergeGeometryUnder(g,true);g.name='ArmorCarrier';
 }
 return duplicateTemplate(armorCarrierTemplate);
}
function wornArmorPlate(){const g=makeArmorCarrier();g.position.set(0,.29,.012);return g}
function armorTableItem(){const root=group(null),vest=makeArmorCarrier();vest.rotation.x=-Math.PI/2;vest.scale.setScalar(.68);root.add(vest);root.name='ArmorPlateItem';return root}
function updateEquipment(state,applyPose=true){
 if(!state||!opponent||!room||!leftArm||!rightArm)return;
 const e=state.actor.e,p=state.actor.p,blocked=e.block||blockVisualHold==='e',pb=p.block||blockVisualHold==='p';
 let create=(key,condition,f)=>{if(condition&&!equipped[key])equipped[key]=f();if(!condition&&equipped[key]){equipped[key].parent?.remove(equipped[key]);delete equipped[key]}};
 const steel=smoothMat(0x9b9b93,.36,.78);
 create('cuffs',blocked,()=>{let g=group(room);for(let i=0;i<2;i++)ring(g,.128,.021,steel,0,0,0,0,0,0,28);for(let j=0;j<24;j++)ring(g,.034,.010,steel,0,0,0,j%2?Math.PI/2:0,0,0,18);return g});
 if(blocked){if(applyPose){leftArm.a.rotation.z=.36;rightArm.a.rotation.z=-.36}opponent.updateWorldMatrix(true,true);let a=leftArm.h.localToWorld(new T.Vector3(0,0,-.035)),b=rightArm.h.localToWorld(new T.Vector3(0,0,-.035)),g=equipped.cuffs;g.children[0].position.copy(a);g.children[1].position.copy(b);let total=Math.max(3,Math.min(24,Math.ceil(a.distanceTo(b)/.052)));for(let j=0;j<24;j++){let t=(j+1)/(total+1),l=g.children[j+2];l.visible=j<total;l.position.copy(a).lerp(b,t);l.position.y-=.065*Math.sin(t*Math.PI);l.rotation.y=j%2?Math.PI/2:0}}
 else if(applyPose){leftArm.a.rotation.z=0;if(!actorAnim)rightArm.a.rotation.z=0}
 create('playerCuffs',pb,()=>{let g=group(viewRig,0,-.38,-.86);for(let q of [-1,1]){let h=makeHand(mat(0x99624d,.85,0,'skin'),q);h.position.set(q*.19,-.10,0);h.rotation.x=-.3;g.add(h);ring(h,.102,.017,steel,0,0,-.03,0,0,0,24)}for(let j=0;j<6;j++)ring(g,.032,.009,steel,-.14+j*.056,-.10,-.04,0,j%2?Math.PI/2:0,0,18);return g});
 create('helmet',e.shield>0&&e.armorId==='helmet',()=>{let g=makeWornHelmet();headPivot.add(g);return g});
 create('enemyPlate',e.shield>0&&e.armorId==='plate',()=>{const g=wornArmorPlate();torso.add(g);return g});
 // A first-person wearer sees the equip animation and the protective status; no fake armor on the table.
 create('boost',e.boost||p.boost,()=>{let g=group(room,.48,1.13,.14);let body=makeProp(e.boostId==='rocket'||p.boostId==='rocket'?'rocket':'power');body.scale.setScalar(.68);g.add(body);let tag=sign(g,'×2',.13,.085,0,.24,.0,{bg:'#342622',fg:'#f0b781',size:64,emit:.35});tag.rotation.x=-.48;return g});
}
let secondaryFx=[];
const FX_MS={scan:2580,scan2:1650,mirror:2850,randomScan:1650,boost:1260,block:1360,heal:1480,eject:1600,last:1810,swap:1660,flip:1460,steal:3300,bag:1940,slots:2280,armor:1240};
const shellTemplates=new Map();
function fxShell(parent,v,kind=weaponKind){
 const key=kind+':'+String(v);let cached=shellTemplates.get(key);if(!cached){cached=buildShell(null,v,kind);shellTemplates.set(key,cached)}
 const fresh=duplicateTemplate(cached);if(parent)parent.add(fresh);return fresh;
}
function buildShell(parent,v,kind){
 let p=group(parent);p.userData.shellType=v;p.userData.ammoVisualKind=kind;
 const body=v===1?0xde362f:v===0?0x6ab8ed:0x51483e,paint=v==null?smoothMat(body,.65,.3):(matCache['shell-'+v]??=new T.MeshBasicMaterial({color:body}));
 if(kind==='cannon'){ell(p,0,0,0,.088,.088,.088,paint,16,12);return p}
 if(kind==='sniper'){loft(p,[[-.215,0,.003,.003],[-.182,0,.014,.014],[-.118,0,.023,.023],[-.065,0,.023,.023]],paint,14);loft(p,[[-.067,0,.026,.026],[-.034,0,.027,.027],[.010,0,.042,.042],[.158,0,.043,.043],[.179,0,.039,.039]],BRASS(),14);cyl(p,.027,.027,.028,paint,0,0,-.055,Math.PI/2,0,0,14);cyl(p,.045,.045,.022,BRASS(),0,0,.181,Math.PI/2,0,0,14);return p}
 if(kind==='rifle'){loft(p,[[-.135,0,.006,.006],[-.103,0,.021,.021],[-.056,0,.023,.023]],paint,12);cyl(p,.028,.028,.15,BRASS(),0,0,.022,Math.PI/2,0,0,12);cyl(p,.031,.031,.020,paint,0,0,-.045,Math.PI/2,0,0,12);cyl(p,.032,.032,.018,BRASS(),0,0,.106,Math.PI/2,0,0,12);return p}
 cyl(p,.045,.045,.22,paint,0,0,0,Math.PI/2,0,0,20);cyl(p,.047,.047,.044,BRASS(),0,0,.11,Math.PI/2,0,0,20);return p
}
function ammoIcon(v,i,kind=weaponKind){return '<i class="shell '+(v==null?'unknown':v?'':'blank')+' '+(kind==='cannon'?'ammo-mortar':kind==='rifle'?'ammo-rifle':kind==='sniper'?'ammo-sniper':'')+'" style="--i:'+i+'"></i>'}
function fxSmokeTexture(){if(texCache.fxSmoke)return texCache.fxSmoke;let c=document.createElement('canvas');c.width=c.height=64;let x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(200,192,185,.72)');g.addColorStop(.38,'rgba(181,175,169,.36)');g.addColorStop(1,'rgba(155,146,141,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return texCache.fxSmoke=new T.CanvasTexture(c)}
function releaseObjectFx(f){if(f.phoneHeld&&held===f.phoneHeld)dropHeld(true);if(f.phoneActor&&actorAnim===f.phoneActor)finishPhoneActor(f.phoneActor);if(f.gestureRig){f.gestureRig.parent?.remove(f.gestureRig);for(const a of f.gestureArms||[])a.h.traverse(o=>{if(o.isMesh)o.geometry.dispose()})}if(f.sixSeven&&f.side==='e'&&leftArm&&rightArm){restoreArm(leftArm,leftArm.rest);restoreArm(rightArm,rightArm.rest)}if(f.cameraHeld&&held===f.cameraHeld)dropHeld(true);if(f.video&&!f.cameraHeld)disposeVideoLCD(f.video);if(f.pet){f.pet.rotation.z=0;}f.g.parent?.remove(f.g);for(let m of f.owned||[]){if(m.map!==texCache.fxSmoke)m.map?.dispose();m.emissiveMap?.dispose();m.dispose?.()}}
function discardStaleAmmoFx(){secondaryFx=secondaryFx.filter(f=>{if(f.ammoStamp&&(!s||s.cycle!==f.ammoStamp.cycle||!sameAmmo(ammoSummary(s),f.ammoStamp.ammo))||f.proof&&!proofCurrent(s,f.proof)){releaseObjectFx(f);return false}return true})}
function objectFx(side,r){if(!r||!effectGroup)return 0;if(isNarekSeat(s,side)&&narekNew.has(r.id))return deckEffect(side,r.id,r);if(r.id==='mirror'&&side==='e')return 0;let id=r.id,kind=ITEMS[id].kind;
 const inspection=side==='p'&&['scan','scan2','mirror','randomScan'].includes(kind),proof=inspection?inspectionProof(s,r):null;
 if(inspection&&!proof){dropHeld(true);return 0}
 let g=group(effectGroup,0,1.55,side==='p'?.36:-.48),duration=FX_MS[kind]||900;
 if(id==='chipmunk')duration=3400;
 if(id==='med')duration=isNarekSeat(s,side)?2850:MED_ACTION_MS-MED_IMPACT_MS;
 if(id==='vape')duration=PHONE_REPLY_MS+phoneIntroOffset(side);
 let f={g,kind,id,side,proof,ammoStamp:['scan','scan2','mirror','randomScan','eject','last','swap','flip'].includes(kind)&&r.ammoAfter?{cycle:s.cycle,ammo:{...r.ammoAfter}}:null,duration,start:performance.now(),parts:[],owned:[]};let p=f.parts,dir=side==='p'?1:-1;
 if(id==='chipmunk'){f.sixSeven=true;if(side==='p'&&viewRig)makeSixSevenView(f)}
 function prop(id,x=0,y=0,z=0){let a=makeProp(id);a.position.set(x,y,z);g.add(a);p.push(a);return a}
 function textPlate(label,x=0,y=.4,z=.08){let a=sign(g,label,.45,.115,x,y,z,{bg:'#211b19',fg:'#d9cbbb',size:48,emit:.28});a.material.map&&f.owned.push(a.material);return a}
 if(id==='lens'&&side==='p'){
   // Only the confirmed rules result sets shell color. Keep the weapon at its table position.
   f.chamber=true;weapon.updateWorldMatrix(true,true);
   const bounds=new T.Box3().setFromObject(weapon);
   const anchor=weapon.localToWorld(weaponKind==='cannon'?new T.Vector3(...weapon.userData.muzzle):new T.Vector3(weaponKind==='sniper'?.12:0,.24,.12));g.position.copy(anchor);g.rotation.y=weaponKind==='cannon'?0:weapon.rotation.y;
   f.shell=fxShell(g,r.reveals?.[0]??null);f.shell.scale.setScalar(.85);f.shell.position.y=-.045;
   f.tool=prop('lens',.25,.04,.05);f.tool.rotation.set(-.35,0,0);f.tool.scale.setScalar(.82);
   f.label=textPlate('СЛЕДУЮЩИЙ: '+shellName(r.reveals?.[0]),0,.33,.09);
   f.label.scale.setScalar(1.35);f.label.visible=false;
 }else if(id==='mirror'){
   // Keep the SAME held prop open; no duplicate model, no floating loose cartridge.
   f.camcorder=true;
   if(held?.id==='mirror'&&held.phase==='video-scan'){
    f.cameraHeld=held;f.tool=held.obj;f.video=held.video;
   }else{
    viewRig.add(g);g.position.set(.20,-.08,-.59);f.tool=prop(id);f.tool.scale.setScalar(.78);videoHinge(f.tool,1);f.video=createVideoLCD(f.tool);
   }
   if(f.video&&isShell(r.reveals?.[0])&&Number.isInteger(r.positions?.[0])){f.video.proof=proof;f.video.v=proof.values[0];f.video.pos=proof.positions[0];f.video.confirmedAt=f.start;f.video.frame=-1;}
 }else if(id==='vape'){
   f.phone=true;
   if(side==='p'&&held?.id==='vape'&&held.phase==='phone-call'){f.phoneHeld=held;f.tool=held.obj;held.phoneConfirmedAt=f.start;held.phoneIntroOffset=phoneIntroOffset(side);setPhoneScreen(f.tool,'connected');}
   if(side==='e'&&actorAnim?.id==='vape'){f.phoneActor=actorAnim;f.tool=actorAnim.prop;actorAnim.phoneConfirmedAt=f.start;actorAnim.phoneIntroOffset=phoneIntroOffset(side);setPhoneScreen(f.tool,'connected');}
   // A neutral status only: no floating colored cartridge and no readable opponent result.
   if(!f.tool){f.tool=prop('vape');setPhoneScreen(f.tool,'connected');f.tool.rotation.set(Math.PI/2,0,0);f.tool.scale.setScalar(.85)}
 }else if(['scan','scan2','randomScan'].includes(kind)){
   f.tool=prop(id,0,-.10,.01);f.tool.rotation.x=.4;
   // Enemy inspections show only neutral metal shells, never its hidden knowledge.
   let n=side==='p'?(r.reveals?.length||0):0;f.shells=[];for(let j=0;j<n;j++){let q=fxShell(g,side==='p'?(r.reveals?.[j]??null):null);q.position.set((j-(n-1)/2)*.24,.26,.08);f.shells.push(q)}
   if(side==='p'&&r.reveals?.length)f.label=textPlate(r.reveals.map((v,i)=>(r.positions?.[i]?'№'+r.positions[i]+' ':'')+shellName(v)).join(' / '),0,.45,.08);
 }else if(kind==='eject'||kind==='last'){
   f.shell=fxShell(g,r.changed?.[0]??null);f.shell.position.set(0,.1,0);f.label=textPlate('ИЗВЛЕЧЁН: '+shellName(r.changed?.[0]),0,.44,.08);if(kind==='last'){
    f.smoke=[];for(let i=0;i<9;i++){let m=new T.SpriteMaterial({map:fxSmokeTexture(),transparent:true,opacity:0,depthWrite:false}),q=new T.Sprite(m);g.add(q);f.owned.push(m);f.smoke.push(q)}
   }
 }else if(kind==='swap'||kind==='flip'){
   f.shells=[fxShell(g,null)];if(kind==='swap')f.shells.push(fxShell(g,null));f.tool=prop(id,0,-.18,.03);f.tool.scale.setScalar(.70);f.label=textPlate(kind==='swap'?'ПЕРВЫЙ ↔ ПОСЛЕДНИЙ':'ТИП ИЗМЕНЁН',0,.46,.05);
 }else if(kind==='heal'){
   if(side==='p'&&viewRig){
   // Healing belongs exclusively to the local player: camera-space foreground, away from the rival.
   viewRig.add(g);g.position.set(.22,-.28,-.67);g.rotation.set(.04,-.16,-.12);
   }else{g.position.set(0,2.05,-1.40);}
   if(id==='med'){
    f.medical=true;f.tool=side==='p'?held?.obj:actorAnim?.prop;if(!f.tool){f.medicalSummon=true;f.tool=prop('med',0,-.08,0);f.tool.scale.setScalar(.78)}
    f.label=textPlate('+1 СЕРДЦЕ',side==='p'?-.12:0,.34,.08);f.label.scale.setScalar(.82);
   }else{
    f.tool=prop(id,0,-.06,0);f.tool.scale.setScalar(.78);
    f.crumbs=[];for(let j=0;j<9;j++){let a=box(g,.018,.018,.019,smoothMat(id==='candy'?0xbb9a7b:0xab7747,.87,0),0,.12,0);a.rotation.set(j,2*j,0);f.crumbs.push(a)}
   }

 }else if(kind==='armor'){
   if(id==='plate'){if(side==='p'&&viewRig){viewRig.add(g);g.position.set(0,-.12,-.76)}else g.position.set(0,2.13,-1.45);f.label=textPlate('БРОНЯ +1',0,.12,.02)}
   else{f.tool=prop(id,0,0,0);f.tool.scale.setScalar(1.05);g.position.set(0,2.4,side==='p'?1.65:-1.7);f.label=textPlate('БРОНЯ +1',0,.22,.07)}
 }
 else if(kind==='boost'){f.tool=prop(id,.46,-.08,.04);f.label=textPlate(id==='rocket'?'РПГ ×2':'×2',.46,.31,.09);}
 else if(kind==='block'){f.tool=prop(id,0,-.1,.04);f.tool.rotation.x=Math.PI/4;f.label=textPlate(id==='king'?'ПРИКАЗ':'ЩЁЛК',0,.37,.09)}
 else if(kind==='steal'){
   let old=itemModels.find(o=>o.userData.interaction.side===other(side)&&o.userData.interaction.index===r.changed?.[0]);f.tool=prop(id);f.tool.scale.setScalar(1.1);f.victim=prop(r.changed?.[1]||'lens');f.victim.scale.setScalar(.85);
   f.victimStart=old?old.getWorldPosition(new T.Vector3()).sub(g.position):new T.Vector3(1.45,-.4,dir*-1.0);f.from=new T.Vector3(0,-.32,0);f.victim.position.copy(f.victimStart);
   if(id==='leyla'||id==='chipmunk'){f.dog=true;f.pet=id==='leyla'?(side==='e'?leylaPets.filter(p=>p.visible).at(-1)||leylaPet:localLeylaPets.filter(p=>p.visible).at(-1)):null;f.from=f.pet?f.pet.getWorldPosition(new T.Vector3()).sub(g.position):new T.Vector3(-1.6,.08,1.35);if(f.pet)f.pet.visible=false;
    f.landing=new T.Vector3(f.from.x*.72,1.143-g.position.y,side==='e'?-.18:.75);f.victimStart.y=1.145-g.position.y;f.tool.scale.setScalar(1.1);f.tool.position.copy(f.from);f.victim.visible=true;
   }
 }else if(kind==='bag'||kind==='slots'){
   f.tool=prop(id,0,-.22,.04);f.tool.scale.setScalar(.95);if(r.changed?.[0]){f.reward=prop(r.changed[0],0,-.1,.13);f.reward.scale.setScalar(.01)}
   if(kind==='slots'){f.slotOutcome=r.changed?.length?1:r.msg.includes('+1')?0:3;f.reels=[];for(let j=0;j<3;j++){let reel=group(g,(j-1)*.072,-.018,.169);for(let k=0;k<4;k++){let a=sign(reel,[String([1,3,9][j]),'7','×','–'][k],.05,.069,0,.044*Math.sin(k*Math.PI/2),.044*Math.cos(k*Math.PI/2),{bg:'#c6b59b',fg:'#642f29',size:72});a.rotation.x=-k*Math.PI/2;f.owned.push(a.material);f.reels.push(a)}p.push(reel)}f.label=textPlate(r.changed?.length?'ПРЕДМЕТ':r.msg.includes('+1')?'139 • +1':'ПУСТО',0,.31,.1);f.label.visible=false}
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});secondaryFx.push(f);return duration;
}
function updateObjectFx(now){discardStaleAmmoFx();secondaryFx=secondaryFx.filter(f=>{let t=(now-f.start)/f.duration;if(t>=1){releaseObjectFx(f);return false}t=Math.max(0,t);let k=Math.sin(t*Math.PI),sm=T.MathUtils.smoothstep;
 if(f.chamber){let lift=sm(t,.10,.32)*(1-sm(t,.72,.96));f.shell.position.y=-.045+.25*lift;f.shell.rotation.x=.52*lift;f.tool.position.set(.25-.11*lift,.04+.16*lift,.05);f.tool.rotation.z=-.20*lift;f.label.visible=t>.24&&t<.90;f.label.position.y=.30+.12*lift;}
 else if(f.camcorder){if(!f.cameraHeld){videoHinge(f.tool,1-sm(t,.82,1));drawVideoLCD(f.video,now-f.start,t>.08);}}
 else if(f.phone){/* call pose is driven by the original held phone */}
 else if(['scan','scan2','randomScan'].includes(f.kind)){f.tool.rotation.y=.3*Math.sin(t*7);f.tool.position.y=-.10+.07*k;f.shells.forEach((q,i)=>{q.rotation.y=.6*Math.sin(t*5+i);q.position.y=.23+.08*k});if(f.smoke)f.smoke.forEach((q,i)=>{let a=Math.max(0,t-i*.045);q.position.set(.13*Math.sin(a*5+i),.16+a*.65,.05*Math.cos(i));q.scale.setScalar(.12+a*.38);q.material.opacity=Math.sin(Math.PI*a)*.53})}
 else if(f.kind==='eject'||f.kind==='last'){let u=sm(t,.10,.95);f.shell.position.set(.9*u,.05+.34*Math.sin(Math.PI*u),.10+.20*u);f.shell.rotation.set(u*4,u*6,u*2);if(f.smoke)f.smoke.forEach((q,i)=>{let a=Math.max(0,t-i*.028);q.position.set(.12*Math.sin(a*6+i),.04+a*.70,.04*Math.cos(i));q.scale.setScalar(.13+a*.43);q.material.opacity=Math.sin(Math.PI*Math.min(1,a))*.65})}
 else if(f.kind==='swap'||f.kind==='flip'){f.tool.rotation.y=k*.45;f.shells.forEach((q,i)=>{let dir=i===0?-1:1;q.position.set(f.kind==='swap'?dir*.28*Math.cos(Math.PI*t):0,.20+.16*k,f.kind==='swap'?dir*.15*Math.sin(Math.PI*t):0);q.rotation.y=(f.kind==='swap'?dir:1)*t*Math.PI})}
 else if(f.medical){if(f.medicalSummon){poseMedKit(f.tool,t*MED_ACTION_MS);f.tool.scale.setScalar(.78*Math.max(.02,sm(t,0,.12)*(1-sm(t,.82,1))))}f.label.position.y=.30+.12*sm(t,0,.85);f.label.scale.setScalar(.82* Math.max(.02,sm(t,0,.14)*(1-sm(t,.76,1))))}
 else if(f.kind==='heal'){f.tool.position.set(0,.02+.12*k,0);f.tool.rotation.x=.5*k;f.tool.scale.setScalar(.78*(1-sm(t,.55,.92))+.001);f.crumbs?.forEach((q,i)=>{let u=sm(t,.4,1),a=i*2.39;q.visible=t>.4;q.position.set(Math.cos(a)*u*.27,.15+u*.16-u*u*.36,Math.sin(a)*u*.17);q.rotation.x+=.025});if(f.bandage){f.bandage.scale.x=1+.8*k;f.bandage.position.y=.20+.11*k}}
 else if(f.kind==='armor'){if(f.tool){f.tool.position.y=.28*(1-t);f.tool.rotation.y=.3*k;f.tool.visible=t<.70}if(f.label){f.label.position.y=.12+.08*sm(t,0,.8);f.label.scale.setScalar(Math.max(.02,sm(t,0,.12)*(1-sm(t,.76,1))))}}
 else if(f.kind==='boost'||f.kind==='block'){f.tool.rotation.z=.20*k;f.tool.position.y=-.10+.18*k;if(f.kind==='block'){let u=sm(t,0,.65);f.tool.position.z=-1.24*u;f.tool.position.y=-.16-.24*u;f.tool.rotation.x=Math.PI*.5*(1-u)}f.label.position.y=.32+.04*k}
 else if(f.dog){let q=f.tool.position;
   if(t<.30){let u=sm(t,0,.30);q.copy(f.from).lerp(f.landing,u);q.y+=.31*Math.sin(Math.PI*u);}
   else if(t<.60){let u=sm(t,.30,.60);q.copy(f.landing).lerp(f.victimStart,u);q.y+=.035*Math.abs(Math.sin(u*19));}
   else{let u=sm(t,.60,1);q.copy(f.victimStart).lerp(f.from,u);q.y+=.30*Math.sin(Math.PI*u);}
   let dest=t<.30?f.landing:t<.60?f.victimStart:f.from,delta=dest.clone().sub(q);f.tool.rotation.y=Math.atan2(delta.x,delta.z);f.tool.rotation.x=.12*Math.sin(t*37);
   f.victim.visible=true;if(t<.60)f.victim.position.copy(f.victimStart);else f.victim.position.copy(q).add(new T.Vector3(Math.sin(f.tool.rotation.y)*.17,.23,Math.cos(f.tool.rotation.y)*.17));f.victim.scale.setScalar(.85*(1-sm(t,.86,.99)));
 }
 else if(f.kind==='steal'){let u=sm(t,0,.56),v=sm(t,.53,1);f.tool.position.copy(f.from).lerp(f.victimStart,u);f.tool.position.y+=Math.sin(Math.PI*u)*.24;f.tool.rotation.y=Math.atan2(f.victimStart.x,f.victimStart.z);f.tool.position.y+=v*.15;f.victim.position.copy(f.victimStart).add(new T.Vector3(Math.sign(f.victimStart.x||1)*v*1.6,.2*Math.sin(Math.PI*v)-v*v*1.1,v*.28));f.victim.rotation.set(v*5,0,v*7)}
 else if(f.kind==='bag'||f.kind==='slots'){f.tool.rotation.z=f.kind==='bag'?.12*k:0;let flap=f.tool.getObjectByName('bagFlap');if(flap)flap.rotation.x=-1.05*sm(t,.12,.43)*(1-sm(t,.78,1));if(f.reward){let u=sm(t,.43,.83);f.reward.position.set(.36*u,.12+.30*Math.sin(Math.PI*u),.09);f.reward.scale.setScalar(Math.max(.01,u*.8));f.reward.rotation.y=u*2.4}if(f.reels){for(let j=0;j<3;j++){let reel=f.reels[j*4].parent;reel.rotation.x=(2*Math.PI*(3+j)+f.slotOutcome*Math.PI/2)*sm(t,0,.70+j*.05)}f.label.visible=t>.79}}
 if(f.sixSeven)tickSixSeven(f,t);
 return true});syncLeylaPets(s)}
function makeSixSevenView(f){
 const rig=f.gestureRig=group(viewRig),skin=smoothMat(0xb58062,.83),sleeve=mat(0x28272a,.97,0,'wall');
 rig.name='SixSevenFirstPerson';f.gestureArms=[];
 for(const side of [-1,1]){
  const h=makeHand(skin,side,0);h.scale.setScalar(.78);rig.add(h);
  const a=cyl(rig,.075,.09,.43,sleeve,0,0,0,0,0,0,14),b=cyl(rig,.062,.075,.44,sleeve,0,0,0,0,0,0,14);
  f.gestureArms.push({side,h,a,b,shoulder:new T.Vector3(side*.32,-.59,-.12)});
 }
 rig.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false}});
}
// The hand mesh has fingers in +Z and the palm on -Y. Build a frame along
// the forearm, then supinate the WHOLE forearm rather than twisting the wrist.
function gestureFrame(forward,roll=0){
 const z=forward.clone().normalize(),y=new T.Vector3(0,1,0);
 y.addScaledVector(z,-y.dot(z)).normalize().applyAxisAngle(z,roll);
 const x=y.clone().cross(z).normalize();
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
}
function gestureIK(shoulder,wrist,L1,L2,pole){
 const d=wrist.clone().sub(shoulder),l=T.MathUtils.clamp(d.length(),Math.abs(L1-L2)+.002,L1+L2-.002),dir=d.normalize();
 const along=(L1*L1-L2*L2+l*l)/(2*l),height=Math.sqrt(Math.max(0,L1*L1-along*along));
 const bend=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize();
 const elbow=shoulder.clone().addScaledVector(dir,along).addScaledVector(bend,height),end=shoulder.clone().addScaledVector(dir,l);
 return {elbow,end,forward:end.clone().sub(elbow).normalize()};
}
function poseSixSevenArm(arm,side,lift,roll,wave){
 const base=arm.rest,S=base.p,upper=arm.elbow.position,lower=arm.h.position;
 const E=S.clone().add(upper.clone().applyQuaternion(base.a));
 const W=E.clone().add(lower.clone().applyQuaternion(base.a.clone().multiply(base.elbow)));
 const target=new T.Vector3(side*.53,.35-side*.105*wave,.54);
 // Lift first, supinate second; reverse that order when lowering the hands.
 const pole=E.clone().sub(S).lerp(new T.Vector3(side*.36,-1,-.10),lift);
 const wrist=W.clone().lerp(target,lift),localFrame=gestureFrame(lower);
 for(let pass=0;pass<5;pass++){
  const pose=gestureIK(S,wrist,upper.length(),lower.length(),pole);
  const q1=new T.Quaternion().setFromUnitVectors(upper.clone().normalize(),pose.elbow.clone().sub(S).normalize());
  const forearmFrame=gestureFrame(pose.forward,-side*Math.PI*roll);
  arm.a.quaternion.copy(q1);
  arm.elbow.quaternion.copy(q1.clone().invert().multiply(forearmFrame).multiply(localFrame.clone().invert()));
  // This local rotation is small: the wrist never needs a half-turn.
  arm.h.quaternion.copy(base.h).slerp(localFrame,lift);
  setHandGrip(arm.h,.08*lift);
  torso.updateWorldMatrix(true,true);
  const broad=new T.Box3().setFromObject(arm.h);
   if(broad.min.y>=1.222||broad.max.z< -1.78||broad.min.z>1.78||broad.max.x< -2.37||broad.min.x>2.37)break;
   const bb=new T.Box3().setFromObject(arm.h,true);
  if(bb.max.z< -1.78||bb.min.z>1.78)break;
  const top=bb.min.z< -1.67||bb.max.z>1.67?1.222:1.123;
  if(bb.min.y>=top)break;
  // Clearance within the same forearm IK, never the generic wrist solver.
  const actual=arm.h.getWorldPosition(new T.Vector3());actual.y+=top-bb.min.y+.008;
  wrist.copy(torso.worldToLocal(actual));
 }
}
function tickSixSeven(f,t){
 const sm=T.MathUtils.smoothstep,amount=sm(t,0,.13)*(1-sm(t,.87,1)),roll=sm(t,.06,.22)*(1-sm(t,.78,.94)),wave=Math.sin((t-.12)*Math.PI*4.4);
 if(f.side==='e'){
  if(!leftArm||!rightArm||opponentFallen)return;
  for(const [arm,side] of [[leftArm,-1],[rightArm,1]])poseSixSevenArm(arm,side,amount,roll,wave);
  headPivot.rotation.z+=.025*wave*amount;
 }else if(f.gestureRig){
  for(const {side,h,a,b,shoulder} of f.gestureArms){
   const wrist=new T.Vector3(side*.32,-.38-side*.075*wave,-.78).lerp(new T.Vector3(side*.36,-.76,-.38),1-amount);
   const {elbow,end,forward}=gestureIK(shoulder,wrist,.43,.44,new T.Vector3(side*.85,-.28,.04));
   h.position.copy(end);h.quaternion.copy(gestureFrame(forward,Math.PI));setHandGrip(h,.08);
   for(const [m,p,q] of [[a,shoulder,elbow],[b,elbow,end]]){m.position.copy(p).lerp(q,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize())}
  }
 }
}
function leylaTag(){
 const g=group(null),leather=mat(0x8e372a,.83,0,'skin'),lining=mat(0x39211c,.91),gold=BRASS();g.name='LeylaCollar';
 // A full upright leather band laid flat on the felt, adjustable buckle and hanging ID tag.
 const band=new T.CylinderGeometry(.112,.112,.058,28,1,true);const strap=mesh(g,band,leather,0,.035,0);strap.material.side=T.DoubleSide;
 ring(g,.112,.010,lining,0,.010,0,Math.PI/2,0,0,28);ring(g,.112,.010,lining,0,.063,0,Math.PI/2,0,0,28);
 for(let j=0;j<9;j++){let a=j*.30+1.30;cyl(g,.008,.008,.008,gold,.113*Math.cos(a),.035,.113*Math.sin(a),Math.PI/2,-a,0,7)}
 let buckle=group(g,0,.037,.119);for(let x of [-.025,.025])box(buckle,.009,.048,.014,gold,x,0,0);for(let y of [-.022,.022])box(buckle,.055,.009,.014,gold,0,y,0);box(buckle,.009,.030,.018,gold,0,0,0);
 ring(g,.021,.006,gold,0,.018,.137,Math.PI/2);let tag=cyl(g,.044,.044,.015,gold,0,.012,.188,0,0,0,16);ell(g,0,.022,.188,.025,.004,.025,mat(0xa84633),12,6);return g
}
let retirementFx=[];
let tablePadGeometry=null;
function tableItemKey(o){const d=o.userData.interaction;return d.side+':'+d.slot+':'+d.id}
function clearRetirementFx(){for(const f of retirementFx){f.o.parent?.remove(f.o);for(const m of f.mats)m.dispose()}retirementFx=[];for(const o of itemModels){delete o.userData.arrivalAt;o.scale.setScalar(o.userData.baseScale||1);if(o.userData.base)o.position.copy(o.userData.base)}}
function retireItem(o,now){
 if(!effectGroup||!o.visible||held?.source===o||actorAnim?.source===o||watchAction?.source===o||deckFx.some(f=>f.source===o))return;
 const mats=[];o.traverse(m=>{if(m.isMesh&&!Array.isArray(m.material)){m.material=m.material.clone();m.material.transparent=true;m.material.depthWrite=false;mats.push(m.material)}});
 effectGroup.add(o);retirementFx.push({o,mats,start:now,scale:o.scale.x,base:o.position.clone()});
}
function tickTableMotion(o,now){
 const at=o.userData.arrivalAt;if(at==null)return;const t=T.MathUtils.smoothstep(now,at,at+680);
 o.scale.setScalar(o.userData.baseScale*Math.max(.015,t));o.position.y+=.19*(1-t);if(t<.025)o.visible=false;if(t>=1)delete o.userData.arrivalAt;
}
function tickRetirementFx(now){retirementFx=retirementFx.filter(f=>{const t=T.MathUtils.smoothstep(now,f.start,f.start+650);f.o.scale.setScalar(f.scale*Math.max(.01,1-t));f.o.position.copy(f.base);f.o.position.y+=.22*t;for(const m of f.mats)m.opacity=1-t;if(t<1)return true;f.o.parent?.remove(f.o);for(const m of f.mats)m.dispose();return false})}
function syncScene(state){if(!state||!renderer)return;let rs=state.roomStage??state.stage,baseKey=state.online?'online:'+rs+':'+state.stage+':'+state.localChar:rs===state.stage?rs:rs+':'+state.stage,key=mode==='spectate'?baseKey+':watch:'+state.localChar:baseKey;if(stage3d!==key){clearRetirementFx();resetLook();sizeScene();clearSpectatorScene();interact=[];itemModels=[];targetModels=[];buildRoom(rs,state.stage,!!state.online,mode==='spectate');if(state.online)buildOnlineSlaviks(state);if(mode==='spectate')buildSpectatorScene(state);else if(state.online&&state.localChar===2)buildLocalLeylaPets();stage3d=key}updateMonitor(state);if(mode==='spectate')syncSpectatorEquipment(state);else{updateEquipment(state);syncLeylaPets(state)}
 syncSparkRigs(state);const signature=JSON.stringify(['p','e'].map(k=>[state.actor[k].inv,state.actor[k].slots,state.actor[k].frozenSlot]));if(rootItems.userData.signature===signature)return;
 const prior=!!rootItems.userData.signature,prev=new Map(itemModels.map(o=>[tableItemKey(o),o])),next=new Set(['p','e'].flatMap(side=>state.actor[side].inv.map((id,i)=>side+':'+state.actor[side].slots[i]+':'+id))),now=performance.now();
 const changed=prior&&(busy||mode==='spectate'),effect=secondaryFx.at(-1),cast=deckFx.at(-1),reward=effect&&['bag','slots','steal'].includes(effect.kind)||cast?.type==='duplicate',watchReward=mode==='spectate'&&watchAction&&['bag','slots','steal','duplicate'].includes(ITEMS[watchAction.ev.item]?.kind==='steal'?'steal':watchAction.ev.item);
 if(changed)for(const [key,o] of prev)if(!next.has(key))retireItem(o,now);
 rootItems.userData.signature=signature;clearItems();hoverObject=null;chosenObject=null;
 const positions=[[-.95,.57],[.95,.57],[-.95,1.19],[.95,1.19],[-1.57,.88],[1.57,.88]],enemyPositions=[[-1.33,.55],[1.33,.55],[-1.33,1.19],[1.33,1.19],[-1.99,.87],[1.99,.87]];
 for(let side of ['p','e']){let items=state.actor[side].inv;items.forEach((id,index)=>{let slot=state.actor[side].slots[index],old=prev.get(side+':'+slot+':'+id),frozen=isFrozen(state,side,index),reuse=old&&!!old.userData.frozen===!!frozen,o=reuse?old:isNarekSeat(state,side)?makeArenaCard(id):id==='leyla'?leylaTag():makeProp(id),xy=(side==='p'?positions:enemyPositions)[slot]||(side==='p'?positions:enemyPositions)[index];let x=xy[0],z=xy[1]*(side==='p'?1:-1);if(!reuse&&frozen)freezeCardModel(o);if(!reuse){o.rotation.y=(side==='p'?.15:Math.PI-.15)+Math.sin(slot*2.7)*.15;rootItems.add(o);o.updateMatrixWorld(true);let bb=new T.Box3().setFromObject(o),size=bb.getSize(new T.Vector3()),scale=Math.min(1.60,.475/Math.max(size.x,size.z),.59/size.y);o.scale.multiplyScalar(scale);o.updateMatrixWorld(true);bb.setFromObject(o);let c=bb.getCenter(new T.Vector3());o.position.set(x-c.x,1.141-bb.min.y,z-c.z);o.userData.base=o.position.clone();o.userData.baseScale=o.scale.x;}else{rootItems.add(o);o.position.copy(o.userData.base);o.scale.setScalar(o.userData.baseScale)}
 // A subtle rectangular worn felt pad makes each object legible even in darker rooms.
 const padMat=mat(side==='p'?0x544d40:0x493a32,.96,0,'wall');
 if(!tablePadGeometry)tablePadGeometry=bevel(null,.49,.018,.49,.008,padMat).geometry;
 let pad=mesh(rootItems,tablePadGeometry,padMat,x,1.129,z);pad.userData.sharedModel=true;
 register(o,{type:'item',side,index,id,slot});if(old?.userData.arrivalAt!=null)o.userData.arrivalAt=old.userData.arrivalAt;else if(changed&&!old)o.userData.arrivalAt=now+(watchReward?Math.max(0,watchAction.duration-watchAction.visualMs-780):reward?Math.max(0,(effect?.duration||cast?.duration||1300)-850):0);register(pad,{type:'item',side,index,id,slot});itemModels.push(o)})}
}

function chargeDisplay(hot,blank){if(!effectGroup)return;loadAnim={start:performance.now(),duration:1700};if(weaponKind==='cannon'){weapon.visible=true;const root=group(effectGroup);const total=hot+blank;loadAnim.mortar={root,balls:Array.from({length:total},(_,j)=>fxShell(root,s.hard?null:j<hot?1:0,'cannon'))};loadAnim.mortar.balls.forEach(b=>b.visible=false);game.classList.add('rifle-reload');tickMortarReload(loadAnim.start);return}if(weaponKind==='rifle'){weapon.visible=true;loadAnim.rifle={model:weapon,mag:weapon.getObjectByName('RifleMagazine')};game.classList.add('rifle-reload');return}let tray=group(effectGroup,0,1.16,.0);tray.userData.temp=true;bevel(tray,1.45,.09,.43,.015,BLACK(),0,.035,0);let total=hot+blank;for(let j=0;j<total;j++){let v=s.hard?null:j<hot?1:0,gg=fxShell(tray,v);gg.position.set((j-(total-1)/2)*.15,.095+.05*Math.sin(j),0);gg.userData.capsule=true;}loadAnim.tray=tray;weapon.visible=false}
function tickRifleReload(now){const f=loadAnim?.rifle;if(!f)return;const t=T.MathUtils.clamp((now-loadAnim.start)/loadAnim.duration,0,1),arc=settings.motion?Math.sin(Math.PI*t):0,press=T.MathUtils.smoothstep(t,.23,.47)*(1-T.MathUtils.smoothstep(t,.52,.79));f.model.rotation.set(0,-.12-.72*arc,-.12*arc);if(f.mag)f.mag.position.y=-.063*press;f.model.position.y=0;f.model.updateMatrixWorld(true);f.model.position.y=1.145-new T.Box3().setFromObject(f.model).min.y;}
function tickMortarReload(now){const f=loadAnim?.mortar;if(!f)return;const t=T.MathUtils.clamp((now-loadAnim.start)/loadAnim.duration,0,1),m=weapon.localToWorld(new T.Vector3(...weapon.userData.muzzle)),axis=new T.Vector3(...weapon.userData.ammoAxis).applyQuaternion(weapon.getWorldQuaternion(new T.Quaternion()));for(let i=0;i<f.balls.length;i++){const u=t*f.balls.length-i,b=f.balls[i];b.visible=u>=0&&u<.96;b.position.copy(effectGroup.worldToLocal(m.clone().addScaledVector(axis,.48-.65*T.MathUtils.smoothstep(u,0,.94))))}}
function finishCharge(){if(loadAnim?.mortar)effectGroup.remove(loadAnim.mortar.root);if(loadAnim?.rifle||loadAnim?.mortar)game.classList.remove('rifle-reload');if(loadAnim?.tray)effectGroup.remove(loadAnim.tray);if(loadAnim?.rifle?.mag)loadAnim.rifle.mag.position.y=0;loadAnim=null;if(weapon){weapon.visible=true;weapon.rotation.set(0,weaponKind==='cannon'?Math.PI-.28:-.12,0);weapon.position.set(0,weaponHomeY,0)}}
function animateItem(side,id,index=-1){
 if(isNarekSeat(s,side)){dropHeld(true);deckCast(side,id,index);return}
 if(side==='p'){useHeld(id);return}
 if(id==='leyla'){leylaPet=leylaPets.filter(p=>p.visible).at(-1)||leylaPet;if(leylaPet)leylaPet.rotation.z=-.12;return}
 let origin=itemModels.find(o=>o.userData.interaction.side===side&&o.userData.interaction.index===index);
 actorAnim={type:'item',side,id,start:performance.now(),duration:id==='med'?MED_ACTION_MS:itemCommitMs(side,id),source:origin,l:captureArm(leftArm),r:captureArm(rightArm)};
 if(id==='vape')actorAnim.duration=1200+PHONE_REPLY_MS+phoneIntroOffset(side);
 if(id==='rocket'&&origin){actorAnim.prop=origin;actorAnim.button=true;actorAnim.origin=origin.getWorldPosition(new T.Vector3());return}
 if(effectGroup){let o=makeProp(id);effectGroup.add(o);actorAnim.prop=o;actorAnim.origin=origin?new T.Box3().setFromObject(origin).getCenter(new T.Vector3()):new T.Vector3(.17,1.32,-.6);
 let b=new T.Box3().setFromObject(o),size=b.getSize(new T.Vector3());actorAnim.center=b.getCenter(new T.Vector3()).divideScalar(o.scale.x);
 // Preserve the actual physical size of the table model when it becomes a hand prop.
 actorAnim.scale=(id==='beer'||id==='med')&&origin?origin.userData.baseScale:id==='vape'?.295/Math.max(size.x,size.y,size.z):(o.scale.x*.32/Math.max(size.x,size.y,size.z));
 o.scale.setScalar(actorAnim.scale);o.position.copy(actorAnim.origin).sub(actorAnim.center.clone().multiplyScalar(actorAnim.scale));o.visible=false}
}
function finishPhoneActor(a){
 if(actorAnim!==a)return;
 restoreArm(leftArm,a.l);restoreArm(rightArm,a.r);
 a.prop?.parent?.remove(a.prop);actorAnim=null;
}
function updateEnemyPhone(a,now){
 const dt=now-a.start,sm=T.MathUtils.smoothstep,confirmed=a.phoneConfirmedAt;
 const elapsed=confirmed==null?0:Math.max(0,now-confirmed-(a.phoneIntroOffset||0));
 if(confirmed!=null&&elapsed>=PHONE_REPLY_MS){finishPhoneActor(a);return}
 const reach=sm(dt,0,300),lift=sm(dt,220,900),windup=sm(elapsed,PHONE_THROW_START,PHONE_THROW_RELEASE);
 const flight=T.MathUtils.clamp((elapsed-PHONE_THROW_RELEASE)/(PHONE_REPLY_MS-PHONE_THROW_RELEASE),0,1),recover=sm(flight,0,.82);
 if(!a.prop)return;
 const head=new T.Box3().setFromObject(headPivot,true),headCenter=head.getCenter(new T.Vector3());
 const ear=new T.Vector3(head.max.x+.073,head.min.y+(head.max.y-head.min.y)*.45,headCenter.z+.035);
 const contact=ear.clone().add(new T.Vector3(.025,-.065,.01));
 const launch=contact.clone().add(new T.Vector3(.10,.12,.12));
 const point=a.origin.clone().lerp(contact,lift);point.y+=.10*Math.sin(Math.PI*lift);point.lerp(launch,windup);
 const raised=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,-Math.PI/2+.24,-.10,'YXZ'));
 const throwQ=raised.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.38,.20,.2)));
 const table=new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI,0));
 const gripQ=table.clone().slerp(raised,lift).slerp(throwQ,windup);
 // Once the fingers release, the same phone follows its own arc behind the shoulder.
 const phonePoint=point.clone(),phoneQ=gripQ.clone();
 if(flight>0){
  phonePoint.copy(launch).add(new T.Vector3(.19*flight,.65*flight-2.05*flight*flight,-1.30*flight));
  phoneQ.multiply(new T.Quaternion().setFromEuler(new T.Euler(3.8*flight,1.4*flight,-5.7*flight)));
 }
 a.prop.quaternion.copy(phoneQ);a.prop.scale.setScalar(a.scale);
 a.prop.position.copy(phonePoint).sub(a.center.clone().multiplyScalar(a.scale).applyQuaternion(phoneQ));
 a.prop.visible=dt>220&&flight<.99;if(a.source&&dt>220)a.source.visible=false;
 setPhoneScreen(a.prop,flight>0?'idle':confirmed==null?'dial':'connected');
 torso.updateWorldMatrix(true,true);
 const relativeGrip=new T.Quaternion().setFromEuler(new T.Euler(.04,Math.PI+.20,Math.PI-.25));
 const worldGrip=gripQ.clone().multiply(relativeGrip),localGrip=torso.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldGrip);
 const wrist=point.clone().add(new T.Vector3(.048,-.040,.085).applyQuaternion(gripQ));
 solveClapArm(rightArm,a.r,1,torso.worldToLocal(wrist),reach*(1-recover),localGrip,.56*(1-sm(flight,0,.20)));
 headPivot.rotation.z=-.035*lift*(1-windup);
}
function poseMedicalActor(f,a,ms){
 const e=medEnvelope(ms),o=f.prop,body=a.body||torso,left=a.left||leftArm,right=a.right||rightArm;
 const dest=body.localToWorld(new T.Vector3(-.12,.28,.59)),point=f.origin.clone().lerp(dest,e.pickup);
 point.y+=.10*Math.sin(Math.PI*e.pickup);point.lerp(body.localToWorld(new T.Vector3(-.39,.10,.46)),e.lower);
 const q=body.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.18,0,.08)));
 o.quaternion.copy(q);o.scale.setScalar(f.scale);o.position.copy(point).sub(f.center.clone().multiplyScalar(f.scale).applyQuaternion(q));
 o.visible=ms>150&&ms<MED_ACTION_MS-120;if(f.source&&ms>150)f.source.visible=false;
 const roll=poseMedKit(o,ms);o.updateWorldMatrix(true,true);
 const own=f.a?left.rest:f.l,otherBase=f.a?right.rest:f.r;
 const support=o.localToWorld(new T.Vector3(-.17,.035,.07)),grab=roll.getWorldPosition(new T.Vector3()).add(new T.Vector3(.025,-.012,.025));
 const pick=o.localToWorld(new T.Vector3(.16,.115,.08)).lerp(grab,T.MathUtils.smoothstep(ms,1050,1550));
 solveClapArm(left,own,-1,body.worldToLocal(support),e.reach,null,.72);
 solveClapArm(right,otherBase,1,body.worldToLocal(pick),e.reach,null,.62);
 (a.head||headPivot).rotation.x-=.10*e.use;
}
function poseArmorActor(f,a,ms,total){
 const body=a.body||torso,L=a.left||leftArm,R=a.right||rightArm,sm=T.MathUtils.smoothstep,t=T.MathUtils.clamp(ms/total,0,1);
 const lift=sm(t,.16,.48),fit=sm(t,.51,.86),reach=sm(t,0,.25)*(1-sm(t,.83,1));
 body.updateWorldMatrix(true,false);
 const preview=body.localToWorld(new T.Vector3(0,.44,.53)),chest=body.localToWorld(new T.Vector3(0,.29,.02));
 const point=f.origin.clone().lerp(preview,lift).lerp(chest,fit);point.y+=.12*Math.sin(Math.PI*lift);
 const q=body.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2*lift,0,.06*Math.sin(t*Math.PI))));
 let scale=T.MathUtils.lerp(f.scale,1/.68,fit);
 f.prop.visible=t>.12&&t<.995;f.prop.scale.setScalar(scale);f.prop.quaternion.copy(q);f.prop.position.copy(point).sub(f.center.clone().multiplyScalar(scale).applyQuaternion(q));
 if(f.source&&t>.12)f.source.visible=false;
 for(const [arm,side] of [[L,-1],[R,1]]){const wrist=point.clone().add(new T.Vector3(.20*side,-.06,.02).applyQuaternion(body.getWorldQuaternion(new T.Quaternion())));solveClapArm(arm,side<0?(f.l||L.rest):(f.r||R.rest),side,body.worldToLocal(wrist),reach)}
}
function updateEnemyItem(now){
 let a=actorAnim;if(!a)return;if(a.id==='vape'){updateEnemyPhone(a,now);return}let t=T.MathUtils.clamp((now-a.start)/a.duration,0,1),smooth=T.MathUtils.smoothstep;
 if(t>=1){restoreArm(leftArm,a.l);restoreArm(rightArm,a.r);if(a.button){let cap=a.prop.getObjectByName('rocketButtonCap');if(cap)cap.position.y=.159;}else a.prop?.parent?.remove(a.prop);actorAnim=null;return}
 if(a.id==='med'&&a.prop){poseMedicalActor(a,{},now-a.start);return}
 if(a.id==='plate'&&a.prop){poseArmorActor(a,{},now-a.start,a.duration);return}
 if(a.button){
  const reach=smooth(t,0,.28)*(1-smooth(t,.69,1)),slam=smooth(t,.32,.43)*(1-smooth(t,.53,.73));
  const cap=a.prop.getObjectByName('rocketButtonCap');if(cap)cap.position.y=.159-.034*slam;
  const point=a.origin.clone().add(new T.Vector3(0,.35-.17*slam,0));
  torso.updateWorldMatrix(true,true);const side=point.x<0?-1:1,arm=side<0?leftArm:rightArm,base=side<0?a.l:a.r;
  solveClapArm(arm,base,side,torso.worldToLocal(point),reach);headPivot.rotation.x=-.11*reach;return;
 }
 const kind=ITEMS[a.id].kind,food=kind==='heal'||a.id==='hookah'||a.id==='beer',both=['bag','slots','gpu','helmet','doll','plate'].includes(a.id);
 let head=headPivot.getWorldPosition(new T.Vector3()),target=new T.Vector3(.21,1.91,-1.23);
 if(food)target.copy(head).add(new T.Vector3(.11,.12,.19));else if(kind==='armor')target.copy(head).add(new T.Vector3(0,.35,.08));else if(kind==='steal')target.set(.05,1.46,-.65);else if(kind==='swap'||kind==='flip')target.set(.04,1.62,-.80);else if(kind==='scan'||kind==='scan2'||kind==='mirror')target.copy(head).add(new T.Vector3(.12,.06,.36));
 let reach=smooth(t,0,.24),lift=smooth(t,.23,.55),relax=smooth(t,.83,1),act=Math.sin(Math.PI*smooth(t,.46,.88));
 let point=a.origin.clone().lerp(target,lift);point.y+=.11*Math.sin(Math.PI*lift);point.z+=kind==='steal'?.32*act:0;
 if(a.prop){
  if(a.source&&t>.20)a.source.visible=false;
  a.prop.visible=t>.20&&t<.96;
  a.prop.rotation.set(food?-.55*act:.13*act,Math.PI+.35*act,kind==='swap'?.72*act:kind==='slots'?.10*act:-.15*act);
  if(a.id==='mirror'){
   const dest=weapon?weapon.localToWorld(new T.Vector3(0,.14,0)):new T.Vector3(0,1.3,0);
   a.prop.quaternion.copy(uprightAim(new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI,0)),dest.sub(point),1));
   videoHinge(a.prop,smooth(t,.23,.49)*(1-smooth(t,.80,.96)));
  }
  const scale=a.scale*Math.max(.04,1-.94*relax);a.prop.scale.setScalar(scale);a.prop.position.copy(point).sub(a.center.clone().multiplyScalar(scale).applyQuaternion(a.prop.quaternion))
 }
 torso.updateWorldMatrix(true,true);const wrist=torso.worldToLocal(point.clone().add(new T.Vector3(.07,-.08,-.035)));
 solveClapArm(rightArm,a.r,1,wrist,reach*(1-relax));if(both)solveClapArm(leftArm,a.l,-1,torso.worldToLocal(point.clone().add(new T.Vector3(-.12,-.07,0))),reach*(1-relax));
 headPivot.rotation.x-=.10*lift*(1-relax);headPivot.rotation.z+=.05*act;
}
function flashMap(){
 if(texCache.flash141)return texCache.flash141;let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,1,64,64,62);g.addColorStop(0,'rgba(255,255,235,1)');g.addColorStop(.15,'rgba(255,231,152,.95)');g.addColorStop(.45,'rgba(250,123,48,.65)');g.addColorStop(1,'rgba(202,60,8,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return texCache.flash141=new T.CanvasTexture(c)
}
const ROCKET_FLIGHT_MS=420,MORTAR_FLIGHT_MS=780;
let rocketVisualTemplate=null;
function makeRocketVisual(){
 if(!rocketVisualTemplate){let g=rocketVisualTemplate=group(null),steel=mat(0x5e6250,.82,.16),nose=mat(0xa98250,.60,.25);cyl(g,.045,.045,.23,steel,0,0,.05,Math.PI/2,0,0,10);ell(g,0,0,-.10,.061,.061,.095,nose,10,7);for(let n=0;n<4;n++){let fin=box(g,.018,.13,.09,steel,0,0,.16);fin.rotation.z=n*Math.PI/2;fin.position.set(Math.sin(n*Math.PI/2)*.034,Math.cos(n*Math.PI/2)*.034,.16)}mergeGeometryUnder(g,true);}
 const g=duplicateTemplate(rocketVisualTemplate);g.name='FlyingRocket';return g;
}
let shotLight=null,shotPool=null;
function prepareShotResources(kind){
 // Zero-intensity light remains in room: a shot must not change shader light counts.
 if(!shotLight)shotLight=new T.PointLight(0xff9a49,0,6);
 shotLight.intensity=0;shotLight.position.set(0,0,0);effectGroup.add(shotLight);
 if(!shotPool){
  const sprite=(map,add=false)=>new T.Sprite(new T.SpriteMaterial({map,transparent:true,opacity:0,depthWrite:false,...(add?{blending:T.AdditiveBlending}:{})}));
  const flash=flashMap(),smoke=fxSmokeTexture();
  shotPool={flash:sprite(flash,true),trail:sprite(flash,true),impact:sprite(flash,true),smoke:Array.from({length:12},()=>sprite(smoke)),sparks:Array.from({length:18},()=>sprite(flash,true))};
 }
 for(const v of [0,1,null])fxShell(null,v,kind);
 if(renderer?.initTexture){const idle=fn=>window.requestIdleCallback?window.requestIdleCallback(fn):setTimeout(fn,100);idle(()=>{try{renderer.initTexture(flashMap());renderer.initTexture(fxSmokeTexture())}catch{}})}
}
function shotSprite(q,opacity=0){q.visible=true;q.material.opacity=opacity;q.position.set(0,0,0);q.scale.setScalar(1);effectGroup.add(q);return q}
function releaseShotFx(a){if(!a)return;if(a.light){a.light.intensity=0;a.light.position.set(0,0,0)}for(let o of [a.casing,a.flash,a.projectile,a.trail,a.impact,a.watchTrace,...(a.smoke||[]),...(a.sparks||[])])o?.parent?.remove(o);for(let m of a.owned||[])m.dispose();a.completed=true;for(const m of a.waiters||[])m.resolve();a.waiters=[]}
function animateShot(side,target,live,rocket=false,override=null){
 if(!isShell(live))throw Error('Shot type must be confirmed');
 if(shotAnim)releaseShotFx(shotAnim);
 let a=shotAnim={side,target,live,start:performance.now(),duration:950,rocket:rocket&&live===1,watch:!!override?.watch,owned:[],smoke:[],sparks:[]};if(!effectGroup)return;if(!shotPool||shotLight?.parent!==effectGroup)prepareShotResources(weaponKind);
 let model=override?.model||(side==='p'&&held?.obj?held.obj:enemyAim?.launcher||weapon);model?.updateWorldMatrix(true,false);
 let muzzle=model?.userData.muzzle||[0,.29,-.47];a.muzzle=model?model.localToWorld(new T.Vector3(...muzzle)):new T.Vector3(0,1.65,-.25);
 a.direction=new T.Vector3(...(weaponKind==='cannon'&&model?.userData.ammoAxis?model.userData.ammoAxis:[0,0,-1])).transformDirection(model?.matrixWorld||new T.Matrix4());
 if(a.rocket){
  a.projectile=makeRocketVisual();effectGroup.add(a.projectile);a.projectile.position.copy(a.muzzle);a.projectile.quaternion.copy(uprightAim(new T.Quaternion(),a.direction));
  const targetPoint=override?.targetPoint?.clone()||(target==='p'?camera.position.clone():headPivot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.10,.03)));
  // Stop just short of the near plane so even a first-person rocket remains visible.
  const v=targetPoint.clone().sub(a.muzzle);a.flightEnd=targetPoint.clone().addScaledVector(v.clone().normalize(),!override&&target==='p'?-.34:-.07);
  if(v.length()<.40)a.flightEnd.copy(a.muzzle).addScaledVector(a.direction,.26);
  a.projectile.quaternion.copy(uprightAim(new T.Quaternion(),a.flightEnd.clone().sub(a.muzzle)));
  a.trail=shotSprite(shotPool.trail,.9);a.trail.scale.setScalar(.18);
  a.impact=shotSprite(shotPool.impact);a.impact.position.copy(a.flightEnd);a.impact.visible=false;
 }
 if(weaponKind==='cannon'&&!rocket){
  a.mortar=true;a.duration=MORTAR_FLIGHT_MS+260;a.projectile=fxShell(effectGroup,live,'cannon');a.projectile.name='FlyingMortarBall';a.projectile.scale.setScalar(live===0?1.32:1.10);a.projectile.position.copy(a.muzzle);
  const targetPoint=override?.targetPoint?.clone()||(target==='p'?camera.position.clone():headPivot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.06,.02)));
  const d=targetPoint.clone().sub(a.muzzle),dist=d.length();a.flightEnd=targetPoint.addScaledVector(d.normalize(),-Math.min(dist*.35,live===1?(!override&&target==='p'?.36:.16):.36));
  if(dist<.30)a.flightEnd.copy(a.muzzle).addScaledVector(a.direction,.46);
  const launch=a.muzzle.clone().addScaledVector(a.direction,.56),high=a.muzzle.clone().lerp(a.flightEnd,.42).add(new T.Vector3(0,live===0?.60:.45,0));
  a.mortarPath=new T.CubicBezierCurve3(a.muzzle.clone(),launch,high,a.flightEnd.clone());
 }
 if(weaponKind!=='cannon'){a.casing=fxShell(effectGroup,live);a.casing.scale.setScalar(.54);a.casingOrigin=model?model.localToWorld(new T.Vector3(.13,.14,.08)):new T.Vector3(.13,1.28,.15);a.casing.position.copy(a.casingOrigin);a.casing.visible=false;}
 for(let i=0;live===1&&i<(a.rocket?12:5);i++)a.smoke.push(shotSprite(shotPool.smoke[i]));
 if(a.watch&&live&&!a.rocket&&!a.mortar&&override?.targetPoint){
  const end=override.targetPoint.clone(),dir=end.clone().sub(a.muzzle),len=dir.length();
  if(len>.16){
   end.addScaledVector(dir.normalize(),-.12);
   const m=new T.MeshBasicMaterial({color:0xffc583,transparent:true,opacity:.78,depthWrite:false});
   a.watchTrace=link(effectGroup,a.muzzle.toArray(),end.toArray(),.012,.020,m,8);a.watchTrace.castShadow=a.watchTrace.receiveShadow=false;a.owned.push(m);
  }
 }
 if(live){
  a.light=shotLight;a.light.intensity=0;a.light.position.copy(a.muzzle).addScaledVector(a.direction,a.rocket?.10:0);
  a.flash=shotSprite(shotPool.flash,1);a.flash.material.depthTest=!a.watch;a.flash.renderOrder=a.watch?10:0;a.flash.position.copy(a.muzzle).addScaledVector(a.direction,a.rocket?.10:.08);
  for(let i=0;i<(a.rocket?18:7);i++)a.sparks.push(shotSprite(shotPool.sparks[i]));
 }
}
function tickShotVisual(now){
 const a=shotAnim;if(!a)return 0;
 // GPU stalls used to skip the first flash/projectile frames entirely.
 if(a.lastFrame==null){a.lastFrame=now;a.visualMs=0}else{a.visualMs+=T.MathUtils.clamp(now-a.lastFrame,0,115);a.lastFrame=now}
 return updateShotFx(a.start+a.visualMs);
}
function waitShotVisual(a,at=a?.duration||0){
 if(!a||a.completed||a.visualMs>=at||document.hidden)return Promise.resolve();
 // Backstop for tab switches/suspended graphics; never leave an online turn blocked.
 return new Promise(resolve=>{const entry={at,resolve};(a.waiters??=[]).push(entry);setTimeout(()=>{if(a.waiters?.includes(entry)){a.waiters.splice(a.waiters.indexOf(entry),1);resolve()}},Math.max(1800,at+1700))});
}
function updateShotFx(now){let a=shotAnim;if(!a)return 0;
 for(const entry of [...(a.waiters||[])])if(now-a.start>=entry.at){a.waiters.splice(a.waiters.indexOf(entry),1);entry.resolve()}
 let t=Math.max(0,(now-a.start)/a.duration),hit=a.live?(a.watch?Math.max(0,1-Math.max(0,now-a.start-145)/145):Math.exp(-t*18)):0;
 if(t>=1){clearEnemyAim();releaseShotFx(a);shotAnim=null;return 0}
 if(a.mortar){const u=T.MathUtils.clamp((now-a.start)/MORTAR_FLIGHT_MS,0,1);a.projectile.position.copy(a.mortarPath.getPoint(u));a.projectile.visible=u<1;}
 else if(a.projectile){const ms=now-a.start,u=T.MathUtils.clamp(ms/ROCKET_FLIGHT_MS,0,1),impact=Math.max(0,ms-ROCKET_FLIGHT_MS);a.projectile.position.copy(a.muzzle).lerp(a.flightEnd,u);a.projectile.visible=u<1;a.trail.visible=u<1;a.trail.position.copy(a.projectile.position).addScaledVector(a.flightEnd.clone().sub(a.muzzle).normalize(),-.22);a.trail.material.opacity=.7+.2*Math.sin(ms*.08);a.impact.visible=u===1&&impact<300;a.impact.material.opacity=a.impact.visible?Math.exp(-impact/95):0;a.impact.scale.setScalar(.85+1.6*Math.min(impact/300,1));if(a.light&&u===1)a.light.position.copy(a.flightEnd);}
 if(a.light)a.light.intensity=a.rocket&&now-a.start>=ROCKET_FLIGHT_MS?45*Math.exp(-(now-a.start-ROCKET_FLIGHT_MS)/95):hit*(a.rocket?20:weaponKind==='cannon'?28:19);if(a.flash){a.flash.material.opacity=hit;a.flash.scale.setScalar((a.rocket?.32:weaponKind==='cannon'?.85:.55)*(1+.5*t));a.flash.visible=a.watch?hit>.02:t<(a.rocket?.32:.18)}
 if(a.watchTrace){a.watchTrace.material.opacity=.8*Math.max(0,1-(now-a.start)/190);a.watchTrace.visible=a.watchTrace.material.opacity>.02;}
 if(a.casing){let u=T.MathUtils.clamp((t-.12)/.65,0,1),dest=new T.Vector3(a.casingOrigin.x+(a.side==='p'?.63:-.58),1.22,a.casingOrigin.z-.18);a.casing.visible=weaponKind!=='cannon'&&t>.12;a.casing.position.copy(a.casingOrigin).lerp(dest,u);a.casing.position.y+=.31*Math.sin(Math.PI*u)+(u>.82?.045*Math.sin((u-.82)*Math.PI/.18):0);a.casing.rotation.set(u*8,u*6,u*10)}
 a.smoke.forEach((q,i)=>{let u=T.MathUtils.clamp(t-i*.05,0,1);q.position.copy(a.muzzle).addScaledVector(a.direction,.17+.25*u).add(new T.Vector3(Math.sin(i*2.3)*u*.17,.65*u,Math.cos(i)*u*.12));q.scale.setScalar(a.rocket?.18+u*.85:.07+u*.36);q.material.opacity=Math.sin(Math.PI*u)*(a.live?.49:.18)});
 a.sparks.forEach((q,i)=>{let u=t*4,alpha=Math.max(0,1-u),angle=i*2.4;q.position.copy(a.muzzle).addScaledVector(a.direction,.11+u*.45).add(new T.Vector3(Math.cos(angle)*u*.22,Math.sin(angle)*u*.3-u*u*.08,0));q.scale.setScalar((a.rocket?.09:.043)*alpha);q.material.opacity=alpha;q.visible=alpha>0});
 return hit
}

function cleanAnim(keepVoice=false){clearRetirementFx();clearDeckFx();clearSlavik();clearHorror();resetHorrorTiming();phoneSpeaker.reset();if(!keepVoice)voices.reset();clearStory();opponentFallen=false;playerFallen=false;setMonitorPark(0);lastShotVisual=null;transitionAnim=null;clearBossReaction();blockVisualHold=null;for(let f of secondaryFx)releaseObjectFx(f);secondaryFx=[];clearEnemyAim();dropHeld(true);resetLook();if(shotAnim){releaseShotFx(shotAnim);shotAnim=null}if(actorAnim?.prop&&!actorAnim.button)effectGroup?.remove(actorAnim.prop);actorAnim=null;for(const o of itemModels)o.visible=true;finishCharge()}
function chosen(side,index){chosenObject=itemModels.find(o=>o.userData.interaction.side===side&&o.userData.interaction.index===index)||null}
let adaptiveRatio=1,perfWindow=0,perfFrames=0,perfSlow=0,perfFast=0;
function adaptRenderBudget(now,frameDt){
 if(settings.quality!=='medium'||!room||document.hidden||frameDt<=0||frameDt>1500)return;
 if(!perfWindow)perfWindow=now;perfFrames++;if(now-perfWindow<2200)return;
 const fps=1000*perfFrames/Math.max(1,now-perfWindow);perfWindow=now;perfFrames=0;
 perfSlow=fps<27?perfSlow+1:0;perfFast=fps>45?perfFast+1:0;
 const old=adaptiveRatio;if(perfSlow>=2){adaptiveRatio=Math.max(.72,adaptiveRatio*.88);perfSlow=0}
 else if(perfFast>=3){adaptiveRatio=Math.min(1,adaptiveRatio*1.10);perfFast=0}
 if(Math.abs(old-adaptiveRatio)>.015)sizeScene();
}
function applyGraphics(){if(!renderer)return;let q=settings.quality;if(q!=='medium')adaptiveRatio=1;renderer.setPixelRatio(highDpiRatio($('viewport').clientWidth,$('viewport').clientHeight,q,window.devicePixelRatio)*(q==='medium'?adaptiveRatio:1));renderer.shadowMap.enabled=q!=='low';renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMappingExposure=settings.brightness;sizeScene();$('grain').style.opacity=settings.grain?.26:0;game.classList.toggle('no-motion',!settings.motion)}
function sizeScene(){if(!renderer)return;let w=Math.max(1,$('viewport').clientWidth),h=Math.max(1,$('viewport').clientHeight);renderer.setPixelRatio(highDpiRatio(w,h,settings.quality,window.devicePixelRatio)*(settings.quality==='medium'?adaptiveRatio:1));renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.fov=mode==='spectate'?spectatorCameraPose(camera.aspect).fov:w/h<.85?82:w/h<1.3?68:59;camera.updateProjectionMatrix();if(monitorMount?.gleb)setMonitorPark(monitorMount.progress??0)}
let graphicsFailed=false;
function ensureGameScene(){if(graphicsFailed)return false;if(renderer)return true;const ok=initScene();graphicsFailed=!ok;return ok}
function initScene(){try{renderer=new T.WebGLRenderer({canvas:$('viewport'),antialias:true,alpha:false,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;scene=new T.Scene();camera=new T.PerspectiveCamera(47,1,.12,40);camera.position.set(0,2.15,3.05);camera.lookAt(0,1.57,-1.05);scene.add(camera);setupViewRig();clock.start();sizeScene();applyGraphics();window.addEventListener('resize',sizeScene);window.visualViewport?.addEventListener('resize',sizeScene);document.addEventListener('fullscreenchange',sizeScene);if(typeof ResizeObserver!=='undefined')new ResizeObserver(sizeScene).observe($('viewport'));setupLook();renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();$('fatal').textContent='Графический контекст потерян. Перезагрузите страницу.';$('fatal').hidden=false});requestAnimationFrame(frame);return true}catch(err){console.error(err);$('fatal').hidden=false;$('fatal').textContent='WebGL недоступен. Откройте файл в Chrome/Firefox с аппаратным ускорением.';return false}}
function pick(event){let rect=$('viewport').getBoundingClientRect();mouse.x=(event.clientX-rect.left)/rect.width*2-1;mouse.y=-(event.clientY-rect.top)/rect.height*2+1;pointer.x=mouse.x;pointer.y=mouse.y;if(!scene||!camera)return null;raycaster.setFromCamera(mouse,camera);let hits=raycaster.intersectObjects(interact.filter(x=>x.visible),true);for(let h of hits){let o=ancestor(h.object);if(o)return o}return null}
function interactionLabel(d){
 if(d.type==='vent')return 'Вентиляция · можно аккуратно ослабить болты';
 if(d.type==='slavik'){
 const base='Славик: по просьбе Глеба Славик приходит на помощь и меняет предметы и патроны в дробовике.';
 if(!s?.online)return base;
 return base+' '+(d.side==='p'?'Ваш Славик.':'Славик соперника.')+' '+(s.actor[d.side]?.slavikUsed?'Помощь уже использована.':d.side==='p'&&active()&&slavikEligible(s,'p')?'Нажмите, чтобы вызвать помощь.':'Один раз за дуэль в свой ход при 3 HP или меньше.');
 }
 if(d.type==='item')return ITEMS[d.id].name;
 return d.type==='weapon'?'Взять '+ROOMDATA[s.roomStage??s.stage].label.toLowerCase():CHAR[s.stage].title;
}
function showHoverLabel(event,o){
 const h=$('hoverlabel'),d=o.userData.interaction,slavik=d.type==='slavik';
 h.textContent=interactionLabel(d);h.classList.toggle('robot-tip',slavik);h.hidden=false;
 const w=h.offsetWidth||Math.min(300,window.innerWidth-24),height=h.offsetHeight||38;
 h.style.left=Math.max(8,Math.min(event.clientX+13,window.innerWidth-w-12))+'px';h.style.top=Math.max(8,event.clientY-height-12)+'px';
 $('viewport').style.cursor=slavik?'help':'pointer';
}
function pickMove(event){let n=performance.now();if(n-lastPickAt<32)return;lastPickAt=n;if(mode!=='play'){hoverObject=null;$('hoverlabel').hidden=true;return}hoverObject=pick(event);if(hoverObject&&settings.tooltip&&(!busy||hoverObject.userData.interaction.type==='slavik'))showHoverLabel(event,hoverObject);else{hoverObject=null;$('hoverlabel').hidden=true;$('viewport').style.cursor='default'}}
function pickClick(event){if(mode!=='play'||secretFlow)return;let o=pick(event);if(!o)return;let d=o.userData.interaction;if(d.type==='vent'){openVentInteraction();return}if(d.type==='slavik'){if(s?.online&&d.side==='p'&&active()&&slavikEligible(s,'p'))sendOnlineAction('slavik',{});else if(settings.tooltip)showHoverLabel(event,o);return}if(busy)return;if(d.type==='weapon')arm();else if(d.type==='item')inspect(d.index,d.side==='e');else if(d.type==='opponent'&&armed&&active())actShot('p','e')}
// These are purely theatrical reactions to an actual score loss; they never alter gameplay.
const REACTION_MS=[1850,1800,1770,1850,2400];
const REACTION_NAMES=['Витя: пугающий рывок','Ростик: безумный смех','Альфредо: оскал','Нарек: ярость','Глеб: аплодисменты'];
let bossReaction=null;
const ease01=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
function captureArm(a){return {a:a.a.quaternion.clone(),elbow:a.elbow.quaternion.clone(),h:a.h.quaternion.clone(),p:a.a.position.clone()}}
function restoreArm(a,base){if(!a||!base)return;a.a.quaternion.copy(base.a);a.elbow.quaternion.copy(base.elbow);a.h.quaternion.copy(base.h);a.a.position.copy(base.p);setHandGrip(a.h,0)}
function clearBossReaction(){
 let r=bossReaction;if(!r)return;
 if(torso){torso.position.copy(r.torsoPosition);torso.quaternion.copy(r.torsoQ)}
 if(headPivot)headPivot.quaternion.copy(r.headQ);
 restoreArm(leftArm,r.l);restoreArm(rightArm,r.r);
 if(r.jaw?.morphTargetInfluences)r.jaw.morphTargetInfluences[0]=0;
 if(r.paper)r.paper.parent?.remove(r.paper);if(r.launcher)r.launcher.parent?.remove(r.launcher);
 if(r.words){r.words.parent?.remove(r.words);r.words.material.map?.dispose();r.words.material.dispose()}
 bossReaction=null;
}
function reactionAllowed(stage,r){return !!r&&r.actor==='e'&&r.target==='p'&&(stage===3?r.v===0&&r.loss===0:r.v===1&&r.loss>0)}
function beginBossReaction(stage,result,now=performance.now()){
 if(!reactionAllowed(stage,result)||!opponent||!leftArm||!rightArm||result?.winner==='p')return 0;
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
function solveClapArm(arm,base,side,wrist,amount,handOrientation=null,grip=.65){
 // 2-bone solution in torso coordinates, with palms facing one another.
 let S=base.p,upper=arm.elbow.position.clone(),lower=arm.h.position.clone(),L1=upper.length(),L2=lower.length(),D=wrist.clone().sub(S),dist=T.MathUtils.clamp(D.length(),Math.abs(L1-L2)+.002,L1+L2-.002);
 let dir=D.normalize(),along=(L1*L1-L2*L2+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,L1*L1-along*along));
 let pole=new T.Vector3(side,-.45,.02);pole.addScaledVector(dir,-pole.dot(dir)).normalize();let e=dir.clone().multiplyScalar(along).addScaledVector(pole,h);
 let q1=new T.Quaternion().setFromUnitVectors(upper.clone().normalize(),e.clone().normalize());
 let localEnd=dir.clone().multiplyScalar(dist).sub(e).applyQuaternion(q1.clone().invert()),q2=new T.Quaternion().setFromUnitVectors(lower.clone().normalize(),localEnd.normalize());
 let desiredHand=handOrientation||new T.Quaternion().setFromEuler(new T.Euler(-.08,0,-side*Math.PI/2)), qHand=q1.clone().multiply(q2).invert().multiply(desiredHand);
 arm.a.quaternion.copy(base.a).slerp(q1,amount);arm.elbow.quaternion.copy(base.elbow).slerp(q2,amount);arm.h.quaternion.copy(base.h).slerp(qHand,amount);setHandGrip(arm.h,grip*amount);
}
function ensureHandClearance(){
 if(!opponent||opponentFallen||transitionAnim?.type==='fall'||!leftArm||!rightArm)return;
 torso.updateWorldMatrix(true,true);
 for(const [arm,side] of [[leftArm,-1],[rightArm,1]]){
  for(let pass=0;pass<4;pass++){
   const bb=new T.Box3().setFromObject(arm.h,true);
   if(bb.max.z< -1.78||bb.min.z>1.78||bb.max.x< -2.37||bb.min.x>2.37)break;
   const top=(bb.min.z< -1.67&&bb.max.z> -1.78)||bb.min.z<1.78&&bb.max.z>1.67?1.222:1.123;
   if(bb.min.y>=top)break;
   const w=arm.h.getWorldPosition(new T.Vector3());w.y+=top-bb.min.y+.005;
   const current=arm.a.quaternion.clone().multiply(arm.elbow.quaternion).multiply(arm.h.quaternion);
   solveClapArm(arm,arm.rest,side,torso.worldToLocal(w),1,current,arm.h.userData.grip||0);
   torso.updateWorldMatrix(true,true);
  }
 }
}
let launcherTemplate=null;
function makeLauncher(){
 if(!launcherTemplate){
  let g=launcherTemplate=group(null),olive=mat(0x67634d,.86,.22,'metal'),black=METAL(),brass=BRASS(),burgundy=mat(0x733a31,.8,.25,'metal');
  // Fictional battered heavy weapon silhouette, designed for the game's stylized props.
  cyl(g,.072,.077,.87,olive,0,0,0,Math.PI/2,0,0,12);
  for(let z of [-.39,-.25,.27,.41])cyl(g,.092,.092,.055,black,0,0,z,Math.PI/2,0,0,12);
  cyl(g,.099,.156,.22,olive,0,0,-.53,Math.PI/2,0,0,10);
  cyl(g,.156,.116,.16,burgundy,0,0,-.72,Math.PI/2,0,0,10);
  cyl(g,.117,.03,.10,black,0,0,-.85,Math.PI/2,0,0,10);
  bevel(g,.14,.085,.24,.013,black,0,-.087,.10);bevel(g,.07,.14,.09,.014,mat(0x684737,.8,0,'wood'),0,-.16,.17);
  for(let x of [-.074,.074])for(let z of [-.12,.04,.20])box(g,.012,.075,.035,brass,x,0,z);
  for(let z of [.06,.12,.18])ring(g,.078,.007,brass,0,0,z,0,0,0,12);
  bevel(g,.12,.051,.17,.011,black,0,.095,-.18);bevel(g,.053,.041,.045,.009,burgundy,0,.133,-.22);
  g.userData.muzzle=[0,0,-.90];g.userData.grips=[[0,-.08,-.24],[0,-.16,.17]];mergeGeometryUnder(g,true);
 }
 return duplicateTemplate(launcherTemplate);
}
function tickBossReaction(now){
 let r=bossReaction;if(!r)return;
 let t=(now-r.start)/r.duration;if(t<0)return;if(t>=1){clearBossReaction();return}
 let envelope=ease01(0,.15,t)*(1-ease01(.82,1,t)), move=settings.motion?1:.70;
 let setArm=(a,base,x,y,z,ex=0)=>{a.a.quaternion.copy(base.a).multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));a.elbow.quaternion.copy(base.elbow).multiply(new T.Quaternion().setFromEuler(new T.Euler(ex,0,0)))};
 torso.position.copy(r.torsoPosition);torso.quaternion.copy(r.torsoQ);headPivot.quaternion.copy(r.headQ);restoreArm(leftArm,r.l);restoreArm(rightArm,r.r);
 if(r.stage===0){
  let rise=ease01(0,.18,t)*(1-ease01(.72,.98,t)),lunge=ease01(.14,.37,t)*(1-ease01(.62,.95,t));
  torso.position.y+=.30*rise-.30*lunge;torso.position.z+=1.36*lunge*move;torso.rotation.x+=.21*lunge;
  headPivot.rotation.x-=.19*lunge;headPivot.rotation.z+=.08*lunge;
  for(const [arm,base,side] of [[leftArm,r.l,-1],[rightArm,r.r,1]]){const palm=new T.Quaternion().setFromEuler(new T.Euler(.12*lunge,side*.09,side*.09));solveClapArm(arm,base,side,new T.Vector3(side*.43,.08+.17*lunge,.48+.14*lunge),lunge,palm,0)}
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
  solveClapArm(leftArm,r.l,-1,new T.Vector3(-gap,.42,.64),envelope,null,0);
  solveClapArm(rightArm,r.r,1,new T.Vector3(gap,.42,.64),envelope,null,0);
  headPivot.rotation.x-=.075*envelope;headPivot.rotation.z+=.04*Math.sin(phase*Math.PI*6)*envelope;torso.rotation.x+=.04*envelope;
 }
}

let lastRenderAt=0,lastShadowAt=0,lastPickAt=0;
// First-person camera choreography, independently animated doors and a physical fall.
function nextRoomAfterVictory(state){return state?.winner==='p'&&!state.online&&state.stage<CHAR.length-1?state.stage+1:null}
function transitionPose(type,t,seatZ=3.04,seatY=2.16){
 const frames=type==='entry'?[
 [0,[3.07,2.28,5.85],[3.07,1.55,4.32]],
 [.26,[3.07,2.28,4.75],[3.07,1.65,2.8]],
 [.50,[2.75,2.22,3.65],[.1,1.55,-1.4]],
 [.76,[.45,2.30,seatZ+.18],[0,1.75,-1.85]],
 [1,[0,seatY,seatZ],[0,seatY-1.28,seatZ-6]]
 ]:[
 [0,[0,seatY,seatZ],[0,1.25,-1.87]],
 [.20,[.25,2.52,seatZ+.10],[2.65,1.7,-2.5]],
 [.40,[2.74,2.32,2.35],[3.07,1.6,-4.63]],
 [.76,[2.90,2.28,-2.55],[3.07,1.65,-4.63]],
 [1,[3.07,2.25,-4.95],[3.07,1.75,-6.2]]
 ];
 let i=frames.findIndex(x=>x[0]>=t);i=Math.max(1,i<0?frames.length-1:i);let a=frames[i-1],b=frames[i],u=T.MathUtils.smoothstep(t,a[0],b[0]);return {pos:new T.Vector3(...a[1]).lerp(new T.Vector3(...b[1]),u),look:new T.Vector3(...a[2]).lerp(new T.Vector3(...b[2]),u)}
}
function playerFallPose(t,seatZ=3.04,seatY=2.16){
 const frames=[
 [0,[0,seatY,seatZ],[0,seatY-1.10,-1.87],0],
 [.16,[-.10,seatY-.06,seatZ+.08],[-.16,1.25,-1.87],-.08],
 [.39,[-.60,seatY-.55,seatZ+.18],[-.35,1.00,-.5],-.49],
 [.68,[-1.16,.27,seatZ+.28],[.40,.64,1.25],-1.36],
 [.77,[-1.20,.34,seatZ+.30],[.45,.66,1.34],-1.28],
 [1,[-1.23,.25,seatZ+.31],[.48,.65,1.40],-1.38]
 ];
 let i=Math.max(1,frames.findIndex(x=>x[0]>=t)),a=frames[i-1],b=frames[i],u=T.MathUtils.smoothstep(t,a[0],b[0]);
 return {pos:new T.Vector3(...a[1]).lerp(new T.Vector3(...b[1]),u),look:new T.Vector3(...a[2]).lerp(new T.Vector3(...b[2]),u),roll:T.MathUtils.lerp(a[3],b[3],u)};
}
function settleEntryCamera(){
 if(!camera)return;
 let narrow=camera.aspect<.85,z=narrow?3.75:camera.aspect<1.25?3.45:camera.aspect<1.65?3.20:3.04,y=narrow?2.36:2.16;
 const pose=transitionPose('entry',1,z,y);camera.position.copy(pose.pos);camera.lookAt(pose.look);camera.updateMatrixWorld(true);if(entryDoor)entryDoor.rotation.y=0;
}
function tickTransition(now,cpos,dir){
 let a=transitionAnim;if(!a)return;let t=T.MathUtils.clamp((now-a.start)/a.duration,0,1),sm=T.MathUtils.smoothstep;
 if(a.type==='playerFall'){
  let p=playerFallPose(t,cpos.z,cpos.y),d=p.look.clone().sub(p.pos).normalize();
  if(a.cameraStart){const u=sm(t,0,.24);p.pos.copy(a.cameraStart.clone().lerp(p.pos,u));d.copy(a.cameraDirection.clone().lerp(d,u).normalize());}
  cpos.copy(p.pos);dir.copy(d);return p.roll;
 }
 if(a.type==='fall'){opponent.position.x=-.88*sm(t,0,.75);opponent.position.y=1.10-1.8*sm(t,0,.91);opponent.position.z=-1.87-.18*sm(t,.1,.9);opponent.rotation.z=1.08*sm(t,.05,.80);opponent.rotation.x=-.25*sm(t,.15,.9);return}
 if(a.type==='freedom'){
  const ms=now-a.start,walk=sm(ms,2200,FINALE_TIMING.room-400),p=transitionPose('exit',walk,cpos.z,cpos.y);
  cpos.copy(p.pos);
  const look=ms<2200?new T.Vector3(-.72,.60,-2.05).lerp(new T.Vector3(3.07,1.65,-4.63),sm(ms,1400,2200)):p.look;
  dir.copy(look).sub(cpos).normalize();setMonitorPark(sm(ms,2200,4200));
  if(exitDoor)exitDoor.rotation.y=-1.55*sm(ms,5250,6500);
  if(!a.unlocked&&ms>=5250){a.unlocked=true;sound('click');sound('door')}
  if(ms>3100&&ms<FINALE_TIMING.room-500&&ms-(a.lastStep||0)>620){a.lastStep=ms;sound('story-step')}
  $('cut-fade').style.opacity=String(sm(ms,FINALE_TIMING.room-550,FINALE_TIMING.room));
  return;
 }
 if(a.type==='exit'&&a.handoff){
  const h=a.handoff,ms=Math.max(0,now-a.start),walk=sm(ms,h.walk,h.duration-350),leave=transitionPose('exit',walk,cpos.z,cpos.y);
  cpos.copy(leave.pos);const doorLook=new T.Vector3(3.07,1.65,-4.63);
  const look=ms<h.walk?new T.Vector3(0,1.65,-1.7).lerp(doorLook,sm(ms,400,h.unlock+500)):doorLook.lerp(leave.look,sm(walk,.42,.95));
  dir.copy(look).sub(cpos).normalize();setMonitorPark(sm(ms,h.walk,h.walk+800));
  if(exitDoor)exitDoor.rotation.y=-1.55*sm(ms,h.unlock,h.openEnd);
  if(!a.unlocked&&ms>=h.unlock){a.unlocked=true;sound('click');sound('door')}
  if(!a.cued&&ms>=h.cueAt){a.cued=true;if(h.cue){if(h.effects){sound('item');sound('load')}voices.reset();voices.setVolume(settings.master*settings.voices);voices.play(h.cue,{gain:.84})}}
  $('story-subtitle').textContent=ms>=h.cueAt&&ms<h.cueEnd?h.subtitle:'';
  $('cut-fade').style.opacity=String(sm(ms,h.duration-650,h.duration));return;
 }
 let p=transitionPose(a.type,t,cpos.z,cpos.y);cpos.copy(p.pos);dir.copy(p.look).sub(cpos).normalize();
 if(a.type==='entry'&&entryDoor){entryDoor.rotation.y=-1.55*sm(t,.04,.30)*(1-sm(t,.65,.93));}
 if(a.type==='exit'){setMonitorPark(sm(t,0,.30));if(exitDoor)exitDoor.rotation.y=-1.55*sm(t,.62,.85);}
 if(typeof document!=='undefined'){let el=$('cut-fade');if(el)el.style.opacity=a.type==='entry'?String(1-sm(t,0,.15)):String(sm(t,.83,1));}
}
// Cosmetic, local-only encounters; no call into the ammunition or item rules.
// The clock counts only playable, unarmed time, so nothing interrupts a shot or voice line.
let horror=null,horrorTiming=null;
function resetHorrorTiming(){horrorTiming={idle:0,specialAt:16+Math.random()*110,doorAt:22+Math.random()*140,specialDone:false,doorDone:false,nextTry:0}}
function horrorReady(){return settings.motion&&mode==='play'&&s&&!s.online&&!s.winner&&!busy&&!voiceGate.busy&&!liveSettingsOpen()&&s.turn==='p'&&s.queue.length&&!armed&&!held&&!actorAnim&&!shotAnim&&!loadAnim&&!enemyAim&&!bossReaction&&!secondaryFx.length&&!transitionAnim&&!prologue&&!drag&&$('hint').hidden}
function disposeHorrorMesh(root){if(!root)return;root.removeFromParent();root.traverse(o=>{if(o.isMesh&&!o.userData.sharedModel&&!Object.values(geocache).includes(o.geometry))o.geometry.dispose()})}
function makeGlebStanding(){
 const g=group(opponent),cloth=mat(0x28272a,.96,0,'wall'),shoe=mat(0x181719,.9,0,'metal');
 g.name='GlebStandingLowerBody';bevel(g,.62,.22,.33,.045,cloth,0,-.045,0);
 for(let q of [-1,1]){link(g,[q*.16,-.09,0],[q*.165,-.43,.015],.115,.13,cloth,12);link(g,[q*.165,-.41,.015],[q*.17,-.66,-.018],.078,.102,cloth,12);bevel(g,.19,.12,.33,.04,shoe,q*.17,-.68,.058)}
 return g;
}
function makeDoorHand(){
 let g=group(exitDoor.parent,-.51,1.32,-.87);g.name='BloodyDoorHand';
 const wet=mat(0x69211b,.64,0,'skin'),dark=mat(0x391411,.70,0),skin=mat(0x97624e,.82,0,'skin');
 link(g,[0,-.025,-.67],[0,0,-.04],.077,.113,wet,12);
 const h=makeHand(skin,1,.42);h.scale.setScalar(1.05);h.rotation.z=-Math.PI*.45;h.position.z=-.015;g.add(h);
 // Dark red smears following the palm and knuckles, rather than a detached chunk.
 for(let j=0;j<7;j++){let x=(j%3-1)*.040,z=.027+j*.027;ell(h,x,.037,z,.021,.006,.034,j%2?wet:dark,8,5)}
 return {root:g,hand:h};
}
function buildLocalLeylaPets(){
 if(!viewRig)return;
 localLeylaPets=[-1,1].map(q=>{
  const pet=group(viewRig);pet.name=q<0?'LocalLeylaLeftShoulder':'LocalLeylaRightShoulder';pet.userData.shoulder=q;
  const dog=makeProp('leyla');dog.rotation.y=q*.68;dog.scale.setScalar(.66);dog.position.y=-.09;pet.add(dog);pet.visible=false;return pet;
 });
}
function syncLeylaPets(state){
 if(!state)return;
 const count=Math.min(2,state.actor.e.inv.filter(id=>id==='leyla').length);
 leylaPets.forEach((pet,i)=>{pet.visible=i<count&&!secondaryFx.some(f=>f.pet===pet)&&horror?.pet!==pet;if(pet.visible)pet.rotation.z=0});
 leylaPet=leylaPets[Math.max(0,count-1)];
 const n=Math.min(2,state.actor.p.inv.filter(id=>id==='leyla').length),depth=.92,halfY=Math.tan(T.MathUtils.degToRad(camera.fov*.5))*depth,halfX=halfY*camera.aspect;
 for(const [i,pet] of localLeylaPets.entries()){
  pet.visible=mode==='play'&&state.online&&!transitionAnim&&!state.winner&&i<n&&!secondaryFx.some(f=>f.pet===pet);
  pet.position.set(pet.userData.shoulder*halfX*.75,-halfY*.69,-depth);
  pet.scale.setScalar(Math.min(1,halfX/.49));pet.rotation.z=0;
 }
}
function horrorBlack(f,black){
 if(f.black===black)return;f.black=black;
 $('horror-black').style.opacity=black?'1':'0';
 for(const [l,n] of f.lights)l.intensity=black?0:n;
 if(renderer?.shadowMap)renderer.shadowMap.needsUpdate=true;
}
function beginHorror(kind,now){
 if(horror||!room||!opponent)return false;
 const pet=kind==='leyla'?leylaPets.find(p=>p.visible):null;
 if(kind==='leyla'&&!pet||kind==='gleb'&&opponent.userData.character!=='gleb'||kind==='door'&&(!exitDoor||stage3d===4||s?.stage===4||s?.roomStage===4))return false;
 const f=horror={kind,start:now,room,opponent,pet,black:null,lights:[],baseYaw:lookYaw,basePitch:lookPitch,door:exitDoor,doorRotation:exitDoor?.rotation.y??0,playerState:s,barked:false};
 room.traverse(l=>{if(l.isLight)f.lights.push([l,l.intensity])});
 if(kind==='gleb'){f.legs=makeGlebStanding();f.legs.visible=false;sound('click');horrorBlack(f,true)}
 else if(kind==='leyla'){
  f.shoulder=pet.getWorldPosition(new T.Vector3());f.dog=makeProp('leyla');f.dog.name='LeylaUnderTable';room.add(f.dog);f.dog.scale.setScalar(1.47);f.dog.position.copy(f.shoulder);pet.visible=false;f.dogLight=new T.PointLight(0x9dbf8c,.45,2,2);f.dogLight.position.set(.35,.52,1.56);room.add(f.dogLight);
 }else{f.vera=s.stage===2;const a=f.vera?makeVeraPeek():makeDoorHand();f.hand=a.root;f.fingers=a.hand;f.hand.visible=false;sound('door')}
 busy=true;hoverObject=null;$('hoverlabel').hidden=true;game.classList.add('horror-event');render();return true;
}
function clearHorror(){
 const f=horror;if(!f)return;horror=null;
 horrorBlack(f,false);
 if(f.door)f.door.rotation.y=f.doorRotation;
 if(f.legs)disposeHorrorMesh(f.legs);
 if(f.dog)f.dog.removeFromParent();if(f.dogLight)f.dogLight.removeFromParent();
 if(f.hand)disposeHorrorMesh(f.hand);
 if(f.opponent){f.opponent.position.set(0,1.10,-1.87);f.opponent.rotation.set(0,0,0)}
 lookYaw=f.baseYaw;lookPitch=f.basePitch;
 if(s===f.playerState){busy=false;syncLeylaPets(s)}
 if(sounds.bark){sounds.bark.pause();sounds.bark.currentTime=0}
 game.classList.remove('horror-event');$('horror-black').style.opacity='0';
}
function horrorAim(cpos,dir,target,amount){if(amount>0)dir.lerp(target.clone().sub(cpos).normalize(),amount).normalize()}
function tickHorror(now,cpos,dir,dt){
 if(!horror){
  if(mode!=='play'||!s||s.online||s.winner)return;
  if(!horrorTiming)resetHorrorTiming();const h=horrorTiming;h.idle+=Math.min(.1,dt);if(!horrorReady())return;
  // Elapsed active duel time includes every turn; scenes wait for a safe input window.
  if(h.idle<h.nextTry)return;
  if(!h.specialDone&&h.idle>=h.specialAt){let k=s.stage===4?'gleb':s.stage===2&&leylaPets.some(p=>p.visible)?'leyla':null;if(k&&beginHorror(k,now)){h.specialDone=true;h.nextTry=h.idle+25+Math.random()*35;return}if(s.stage===2&&!k)h.specialAt=h.idle+8+Math.random()*25}
  if(s.stage!==4&&!h.doorDone&&h.idle>=h.doorAt&&beginHorror('door',now)){h.doorDone=true;h.nextTry=h.idle+25+Math.random()*35;return}
  return;
 }
 const f=horror;if(f.room!==room||f.playerState!==s||mode!=='play'||s.winner||s.online||transitionAnim||!settings.motion){clearHorror();return}
 let t=(now-f.start)/1000,sm=T.MathUtils.smoothstep;
 if(f.kind==='gleb'){
  // Two seconds fully unlit; the model moves only while covered by darkness.
  const beside=t>=.12&&t<4.30,black=t<2||t>=3.98&&t<4.57;
  if(black!==f.black)sound('click');horrorBlack(f,black);
  if(beside){
   opponent.position.set(1.86,1.10,cpos.z-.32);
   opponent.rotation.set(0,Math.atan2(-1.86,.32),0);f.legs.visible=true;
   // Hands hang by his sides, not in the old seated/table pose.
   for(const [a,q] of [[leftArm,-1],[rightArm,1]]){a.a.rotation.set(-.18,0,q*-.24);a.elbow.rotation.x=.72;a.h.rotation.set(0,q*.18,q*.08)}
   opponent.updateWorldMatrix(true,true);
   const target=headPivot.localToWorld(new T.Vector3(0,.27,.12));horrorAim(cpos,dir,target,sm(t,.30,1.85));
  }else f.legs.visible=false;
  if(t>=5.05){clearHorror();render()}
 }else if(f.kind==='leyla'){
  const side=Math.sign(f.shoulder.x)||1,back=new T.Vector3(1.27*side,.04,-2.35),under=new T.Vector3(.62*side,.035,1.05);
  let move=t<1.10?sm(t,0,1.10):t<2.10?sm(t,1.10,2.10):t<4.05?1:t<5.12?1-sm(t,4.05,5.12):1-sm(t,5.12,6.20);
  if(t<1.10||t>=5.12){f.dog.position.copy(f.shoulder).lerp(back,move);f.dog.rotation.y=t<1.10?Math.PI:Math.PI*.5*side}
  else {f.dog.position.copy(back).lerp(under,move);f.dog.position.y+=.036*Math.abs(Math.sin(t*21));f.dog.rotation.y=t<4.05?0:Math.PI}
  if(t>=2.10&&t<4.05){f.dog.position.copy(under);f.dog.rotation.x=.085*Math.sin(t*16);if(!f.barked){f.barked=true;sound('bark')}}
  const down=sm(t,1.00,2.15)*(1-sm(t,4.25,5.75));cpos.y=T.MathUtils.lerp(cpos.y,.74,down);
  horrorAim(cpos,dir,new T.Vector3(under.x,.28,under.z),down);
  if(t>=6.20){clearHorror();render()}
 }else{
  const open=sm(t,0,.95)*(1-sm(t,3.8,4.8)),reach=sm(t,.85,1.75)*(1-sm(t,2.85,3.8));
  f.door.rotation.y=f.doorRotation-(f.vera?1.0:.70)*open;f.hand.visible=reach>.015;
  if(f.vera){f.hand.position.set(-.47+.06*reach,1.32,-.59+.60*reach);f.hand.rotation.set(0,-.17*(1-reach),-.09*reach)}
  else{f.hand.position.set(-.51+.16*reach,1.32+.045*Math.sin(t*7)*reach,-.87+1.24*reach);
  f.hand.rotation.set(.05*Math.sin(t*5),-.12*reach,.12*Math.sin(t*6)*reach);
  setHandGrip(f.fingers,.36+.28*Math.sin(t*8)*reach);}
  const attention=sm(t,.10,.95)*(1-sm(t,3.8,4.8));horrorAim(cpos,dir,new T.Vector3(2.70,f.vera?1.87:1.42,-4.47),attention*.86);
  if(t>=3.85&&!f.closing){f.closing=true;sound('door')}
  if(t>=4.8){clearHorror();render()}
 }
}

// Spectators have two independent third-person rigs. The original opponent
// rig remains intact; no first-person player hands are reused or duplicated.
let watchRig=null,watchAction=null;
function spectatorCameraPose(aspect){
 // On narrow screens the field of view still contains both seats and their faces.
 const fov=T.MathUtils.clamp(T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(76/2))/Math.max(.32,aspect))),48,137);
 return {position:new T.Vector3(-3.94,2.52,0),look:new T.Vector3(.08,1.66,0),fov};
}
function buildSpectatorScene(state){
 const enemy={root:opponent,body:torso,head:headPivot,left:leftArm,right:rightArm,chair:opponentChair,pets:leylaPets};
 const saved={torso,headPivot,leftArm,rightArm,opponentChair,leylaPet,leylaPets};let player;
 try{
  leylaPets=[];leylaPet=null;const root=makeOpponent(state.localChar,true);
  player={root,body:torso,head:headPivot,left:leftArm,right:rightArm,chair:opponentChair,pets:leylaPets};
  room.add(root);root.position.z=1.87;root.rotation.y=Math.PI;
  player.chair.position.z*=-1;player.chair.rotation.y=Math.PI;
 }finally{({torso,headPivot,leftArm,rightArm,opponentChair,leylaPet,leylaPets}=saved)}
 playerChair.visible=false;
 for(const [side,a] of Object.entries({e:enemy,p:player})){
  a.root.name='SpectatorActor-'+side;a.yaw=side==='p'?Math.PI:0;a.seat=side==='p'?1.87:-1.87;a.equipment={};
  // Original seated lower-body geometry: visible from the side, not floating above a chair.
  const legs=group(room,0,0,a.seat);legs.rotation.y=a.yaw;a.legs=legs;const cloth=mat(actorLook[side==='p'?state.localChar:state.stage].cloth,.92,0,'wall');
  for(const q of [-1,1]){
   link(legs,[q*.26,.91,-.08],[q*.33,.78,.48],.17,.145,cloth,18);
   ell(legs,q*.33,.775,.47,.147,.145,.157,cloth,16,10);
   link(legs,[q*.33,.78,.48],[q*.34,.17,.50],.14,.11,cloth,18);
   const footwear=mat(0x282320,.87,0,'wall'),sole=mat(0x171516,.9,0);
   bevel(legs,.27,.055,.47,.025,sole,q*.34,.035,.61);
   bevel(legs,.255,.145,.43,.045,footwear,q*.34,.125,.61);
   bevel(legs,.22,.11,.21,.03,footwear,q*.34,.19,.47);
   for(let j=0;j<3;j++)link(legs,[q*.34-.075,.206,.60+j*.04],[q*.34+.075,.206,.60+j*.04],.006,.006,mat(0x574b43,.91,0),6);
  }
 }
 // Dedicated subtle fill from spectator aisle; both faces remain readable.
 const fill=new T.PointLight(0xffd5bd,10,9,1.7);fill.position.set(-2.95,2.92,0);room.add(fill);
 watchRig={e:enemy,p:player,fill};watchAction=null;
 const pose=spectatorCameraPose(camera.aspect);camera.position.copy(pose.position);camera.fov=pose.fov;camera.updateProjectionMatrix();camera.lookAt(pose.look);camera.updateMatrixWorld(true);
}
function clearSpectatorScene(){
 if(!watchRig)return;finishWatchAction();for(const a of Object.values({e:watchRig.e,p:watchRig.p})){a.legs.parent?.remove(a.legs);for(const g of Object.values(a.equipment))g.parent?.remove(g)}
 const p=watchRig.p;p.root.parent?.remove(p.root);p.chair.parent?.remove(p.chair);watchRig.fill.parent?.remove(watchRig.fill);watchRig=null;
 if(playerChair)playerChair.visible=true;
 if(camera){const a=camera.aspect;camera.fov=a<.85?82:a<1.3?68:59;camera.updateProjectionMatrix()}
}
function syncSpectatorEquipment(state){
 if(!watchRig)return;
 for(const side of ['p','e']){
  const a=watchRig[side],v=state.actor[side],eq=a.equipment;
  const set=(key,on,parent,make)=>{if(on&&!eq[key]){eq[key]=make();parent.add(eq[key])}else if(!on&&eq[key]){eq[key].parent?.remove(eq[key]);delete eq[key]}};
  set('helmet',v.shield>0&&v.armorId==='helmet',a.head,()=>makeWornHelmet());
  set('plate',v.shield>0&&v.armorId==='plate',a.body,wornArmorPlate);
  set('cuffs',v.block,room,()=>{const g=group(null),steel=smoothMat(0x9b9b93,.36,.78);for(let i=0;i<2;i++)ring(g,.128,.021,steel,0,0,0,0,0,0,24);for(let i=0;i<9;i++)ring(g,.039,.012,steel,0,0,0,Math.PI/2,0,0,10);return g});
  const n=v.inv.filter(id=>id==='leyla').length;a.pets.forEach((p,i)=>{p.visible=i<n&&!(watchAction?.pet===p&&watchAction.visualMs>200);p.rotation.z=0});
 }
}
function watchAimHand(a,arm,side,model,socket,t,grip=.8){
 const saved=torso;try{torso=a.body;poseWeaponHand(arm,arm.rest,side,model,socket,t,grip)}finally{torso=saved}
}
function startWatchAction(ev,now=performance.now()){
 if(!watchRig||!['p','e'].includes(ev.actor))return null;
 finishWatchAction();const a=watchRig[ev.actor],f={ev,a,start:now,visualMs:0,lastFrame:null,waiters:[],shot:ev.kind==='shot',item:ev.kind==='item',fired:false};
 if(f.shot){
  f.model=ev.boostId==='rocket'?makeLauncher():weapon;
  f.launcher=f.model!==weapon;if(f.launcher){effectGroup.add(f.model);f.model.scale.setScalar(.78);f.model.visible=false}
  f.fireAt=740;f.impactAt=f.fireAt+(ev.boostId==='rocket'&&ev.v===1?ROCKET_FLIGHT_MS:weaponKind==='cannon'?MORTAR_FLIGHT_MS:145);f.returnAt=Math.max(f.fireAt+430,f.impactAt+100);f.returnEnd=f.returnAt+580;f.duration=f.returnEnd;
  const char=ev.actor==='p'?s.localChar:s.stage,normalized={...ev,actor:'e',target:ev.actor===ev.target?'e':'p'};
  if(!ev.winner&&reactionAllowed(char,normalized)){f.reaction=char;f.duration+=REACTION_MS[char];
   if(char===3){f.paper=group(effectGroup);const paper=mat(0xcaaf90,.96,0,'wall');ell(f.paper,0,0,0,.105,.08,.102,paper,8,6);for(let i=0;i<5;i++)ell(f.paper,Math.sin(i*2.7)*.055,.03*Math.cos(i),Math.cos(i*2.7)*.052,.07,.045,.06,paper,6,5);f.paper.visible=false}
  }
 }else if(f.item&&ITEMS[ev.item]){
  const i=Number.isInteger(ev.itemIndex)?ev.itemIndex:s.actor[ev.actor].inv.indexOf(ev.item);
  if(isNarekSeat(s,ev.actor)){f.card=deckCast(ev.actor,ev.item,i);f.source=f.card?.source;f.commitAt=CARD_CAST_MS;f.duration=f.commitAt+(ev.item==='elite'?3500:ev.item==='med'?2850:['duplicate','iceSpirit'].includes(ev.item)?2380:2100)+100;watchAction=f;return f}
  f.source=itemModels.find(o=>o.userData.interaction.side===ev.actor&&o.userData.interaction.index===i&&o.userData.interaction.id===ev.item);
  f.origin=f.source?new T.Box3().setFromObject(f.source).getCenter(new T.Vector3()):new T.Vector3(-.72,1.36,a.seat*.56);
  f.button=ev.item==='rocket'&&!!f.source;f.dog=ev.item==='leyla';
  if(f.dog){f.pet=a.pets.filter(p=>p.visible).at(-1);f.prop=makeProp('leyla');effectGroup.add(f.prop);f.prop.visible=false;f.dogOrigin=f.pet?.getWorldPosition(new T.Vector3())||a.head.getWorldPosition(new T.Vector3());f.dogTarget=new T.Vector3(0,1.17,-a.seat*.48);const next=ev.publicAfter?.actor[other(ev.actor)];const prior=s.actor[other(ev.actor)];const removed=prior.slots.findIndex(slot=>!next?.slots.includes(slot));const victim=itemModels.find(o=>o.userData.interaction.side===other(ev.actor)&&o.userData.interaction.index===removed);if(victim)f.dogTarget.copy(victim.position).add(new T.Vector3(0,.04,0));}
  if(!f.button&&!f.dog){f.prop=makeProp(ev.item);effectGroup.add(f.prop);const b=new T.Box3().setFromObject(f.prop),sz=b.getSize(new T.Vector3());f.center=b.getCenter(new T.Vector3()).divideScalar(f.prop.scale.x);f.scale=f.source?.userData.baseScale||(.29/Math.max(sz.x,sz.y,sz.z));f.prop.visible=false;}
  f.motionScale=ev.item==='vape'?1.15:1.55;f.duration=(ev.item==='vape'?2100:ev.item==='chipmunk'?2300:1450)*f.motionScale;f.commitAt=(ev.item==='vape'?1390:ev.item==='chipmunk'?1820:1120)*f.motionScale;if(ev.item==='med'){f.duration=MED_ACTION_MS;f.commitAt=MED_IMPACT_MS;}if(ev.item==='plate'){f.commitAt=2350;f.duration=2700;}
 }else return null;
 watchAction=f;return f;
}
function finishWatchAction(){
 if(!watchAction)return;const f=watchAction;f.prop?.parent?.remove(f.prop);f.paper?.parent?.remove(f.paper);if(f.launcher)f.model.parent?.remove(f.model);if(f.source){f.source.visible=true;const c=f.source.getObjectByName('rocketButtonCap');if(c)c.position.y=.159;}
 if(shotAnim){releaseShotFx(shotAnim);shotAnim=null}watchAction=null;if(s?.online&&watchRig)syncSpectatorEquipment(s);for(const w of f.waiters.splice(0))w.resolve(false);$('watch-event').hidden=true;
 if(weapon){weapon.visible=true;weapon.position.set(0,weaponHomeY,0);weapon.rotation.set(0,weaponKind==='cannon'?Math.PI-.28:-.12,0)}
}
function tickWatchEmotion(f,ms){
 if(f.reaction==null||ms<f.returnEnd)return;
 const t=T.MathUtils.clamp((ms-f.returnEnd)/REACTION_MS[f.reaction],0,1),a=f.a,sm=T.MathUtils.smoothstep,env=sm(t,0,.16)*(1-sm(t,.80,1)),wave=Math.sin(t*Math.PI*10);
 const hands=(gap,y,z,grip=0)=>{solveClapArm(a.left,a.left.rest,-1,new T.Vector3(-gap,y,z),env,null,grip);solveClapArm(a.right,a.right.rest,1,new T.Vector3(gap,y,z),env,null,grip)};
 if(f.reaction===0){a.root.rotation.x+=.12*env;a.head.rotation.x-=.22*env;hands(.40,.28,.59)}
 else if(f.reaction===1){a.root.rotation.z+=.045*wave*env;a.head.rotation.x-=.28*env+.12*wave*env;hands(.40,.30+.05*wave,.51)}
 else if(f.reaction===2){a.head.rotation.x+=.10*env-.11*wave*env;a.head.rotation.z+=.07*wave*env;hands(.37,.25,.58)}
 else if(f.reaction===3){
  const wind=sm(t,.03,.30)*(1-sm(t,.34,.48)),toss=sm(t,.30,.48)*(1-sm(t,.64,.92));
  solveClapArm(a.right,a.right.rest,1,new T.Vector3(.36+.07*wind,.34+.21*wind,.43+.28*toss),env,null,.60*wind);
  a.head.rotation.z-=.12*env;a.root.updateMatrixWorld(true);
  if(f.paper){const hand=a.right.h.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.07,0));f.paper.visible=t>.12&&t<.94;if(t<.46){f.paper.position.copy(hand);f.paperLaunch=hand.clone()}else {const u=sm(t,.46,.94);f.paper.position.copy(f.paperLaunch||hand).lerp(new T.Vector3(.65,1.22,-a.seat*.65),u);f.paper.position.y+=Math.sin(Math.PI*u)*.43;f.paper.rotation.set(u*10,u*8,u*12)}}
  const label=$('watch-event');label.textContent='НАРЕК · ДА БЛ…!';label.hidden=false;
 }else {const gap=.06+.27*(.5+.5*Math.cos(t*Math.PI*7));hands(gap,.42,.64);a.head.rotation.x-=.09*env;a.head.rotation.z+=.045*wave*env;}
}
function tickWatchAction(now){
 const f=watchAction;if(!f)return;const {a,ev}=f,elapsed=Math.max(0,now-f.start),ms=f.item&&!f.card&&ev.item!=='med'?elapsed/(f.motionScale||1):elapsed,sm=T.MathUtils.smoothstep;if(f.card){f.card.progress=ms;a.head.rotation.x-=.10*Math.sin(Math.PI*Math.min(1,ms/CARD_CAST_MS));return;}
 if(f.shot){
  const reach=sm(ms,0,420)*(1-sm(ms,f.returnAt,f.returnEnd)),lift=sm(ms,150,650)*(1-sm(ms,f.returnAt,f.returnEnd)),self=ev.actor===ev.target,side=ev.actor==='p'?-1:1;
  const home=new T.Vector3(0,weaponHomeY,0),grip=a.body.localToWorld(new T.Vector3(self?.24:.08,.40,.73));
  const pos=home.clone().lerp(grip,lift),target=watchRig[ev.target].head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.13,0)),dir=target.clone().sub(grip).normalize();
  const base=new T.Quaternion().setFromEuler(new T.Euler(0,weaponKind==='cannon'?Math.PI-.28:-.12,0));
  const aim=weaponKind==='cannon'&&!f.launcher?new T.Quaternion().setFromEuler(new T.Euler(0,Math.atan2(-dir.x,-dir.z),0)):uprightAim(base,dir,1);
  if(f.launcher){const outside=a.body.localToWorld(new T.Vector3(.71,.43,.64));pos.copy(outside).lerp(grip,lift);f.model.visible=reach>.05;weapon.visible=reach<.05}
  f.model.position.copy(pos);f.model.quaternion.copy(base).slerp(aim,lift);if(f.fired&&ev.v===1)f.model.position.addScaledVector(dir,-.07*Math.exp(-Math.max(0,ms-f.fireAt)/100));f.model.updateWorldMatrix(true,true);
  const sockets=f.model.userData.grips||[[-.15,.22,-.12],[.15,.18,.26]];
  // Choose the closest proper socket on each side in the actor's own coordinate system.
  const pts=sockets.map((p,i)=>({p,i,x:a.body.worldToLocal(f.model.localToWorld(new T.Vector3(...p))).x})).sort((x,y)=>x.x-y.x);
  watchAimHand(a,a.left,-1,f.model,pts[0].p,reach);watchAimHand(a,a.right,1,f.model,pts.at(-1).p,reach);
  if(f.fired&&ev.v===1&&ms>=f.impactAt&&ms-f.impactAt<320)watchRig[ev.target].head.rotation.x-=.14*Math.exp(-(ms-f.impactAt)/200);tickWatchEmotion(f,ms);
 }else{
  if(ev.item==='med'&&f.prop){poseMedicalActor(f,a,elapsed);return}
  if(ev.item==='plate'&&f.prop){poseArmorActor(f,a,elapsed,f.commitAt);return}
  const reach=sm(ms,0,300)*(1-sm(ms,1100,1450)),lift=sm(ms,270,650),ease=sm(ms,1050,1450),kind=ITEMS[ev.item].kind,food=kind==='heal'||ev.item==='hookah'||ev.item==='beer';
  const face=a.head.getWorldPosition(new T.Vector3()),dest=a.body.localToWorld(new T.Vector3(.16,.42,.67));
  if(food)dest.copy(a.head.localToWorld(new T.Vector3(.08,.02,.22)));
  else if(kind==='armor')dest.copy(a.head.localToWorld(new T.Vector3(0,.26,.12)));
  else if(['scan','scan2','mirror'].includes(kind))dest.copy(a.head.localToWorld(new T.Vector3(.13,.04,.32)));
  else if(ev.item==='vape')dest.copy(a.head.localToWorld(new T.Vector3(.24,.09,.04)));
  if(f.button)dest.copy(f.origin).add(new T.Vector3(0,.15,0));
  if(f.dog)dest.copy(a.head.localToWorld(new T.Vector3(.35,-.18,.03)));
  const point=f.origin.clone().lerp(dest,lift);point.y+=.13*Math.sin(Math.PI*lift);
  if(f.button){const c=f.source.getObjectByName('rocketButtonCap');if(c)c.position.y=.159-.034*Math.sin(Math.PI*sm(ms,420,950));point.copy(dest);}
  if(f.dog){
   const u=sm(ms,220,850),v=sm(ms,900,1440);f.prop.visible=ms>220&&ms<1440;
   if(ms>220){if(f.pet)f.pet.visible=false;if(f.source)f.source.visible=false;}
   f.prop.position.copy(f.dogOrigin).lerp(f.dogTarget,u).lerp(f.dogOrigin,v);
   f.prop.position.y+=.32*Math.sin(Math.PI*(v>0?v:u));const d=(v>0?f.dogOrigin:f.dogTarget).clone().sub(f.prop.position);f.prop.rotation.y=Math.atan2(d.x,d.z);f.prop.rotation.x=.12*Math.sin(ms*.035);point.copy(dest);
  }
  const useLeft=a.body.worldToLocal(f.origin.clone()).x<0,arm=useLeft?a.left:a.right,side=useLeft?-1:1;
  if(f.prop&&!f.dog){f.prop.visible=ms>260&&elapsed<f.commitAt;f.prop.scale.setScalar(f.scale*Math.max(.04,1-.94*sm(elapsed,f.commitAt-260,f.commitAt)));const q=new T.Quaternion().setFromEuler(new T.Euler(food?-.55*Math.sin(Math.PI*lift):.10,a.yaw,.12*Math.sin(ms*.01)));f.prop.quaternion.copy(q);
   let place=point.clone();if(ev.item==='vape'&&ms>1060){const u=sm(ms,1060,1390);place.add(new T.Vector3(.35*u,.44*Math.sin(Math.PI*u),a.seat*.50*u));}
   f.prop.position.copy(place).sub(f.center.clone().multiplyScalar(f.scale).applyQuaternion(q));if(f.source&&ms>260)f.source.visible=false;
  }
  solveClapArm(arm,arm.rest,side,a.body.worldToLocal(point.clone().add(new T.Vector3(0,-.08,0))),reach);
  if(['bag','slots','gpu','helmet','doll','plate'].includes(ev.item)){const other=useLeft?a.right:a.left;solveClapArm(other,other.rest,-side,a.body.worldToLocal(point.clone().add(new T.Vector3(.16,-.08,0))),reach)}
  a.head.rotation.x-=.07*lift*(1-ease);
  if(ev.item==='chipmunk'&&ms>950){
   const amount=sm(ms,950,1270)*(1-sm(ms,1860,2300)),roll=sm(ms,1120,1370)*(1-sm(ms,1830,2160)),wave=Math.sin((ms-1200)*.013)*amount;
   poseSixSevenArm(a.left,-1,amount,roll,wave);poseSixSevenArm(a.right,1,amount,roll,wave);
  }
 }
}
// Drive replay by rendered frames, not a wall-clock timeout: a background
// tab or a slow phone cannot skip the firing/impact frames.
function waitWatchMilestone(f,at){
 if(watchAction!==f)return Promise.resolve(false);
 if(f.visualMs>=at)return Promise.resolve(true);
 return new Promise(resolve=>f.waiters.push({at,resolve}));
}
function tickWatchTimeline(now){
 const f=watchAction;if(!f)return;
 const dt=f.lastFrame===null?16:T.MathUtils.clamp(now-f.lastFrame,0,65);
 f.lastFrame=now;f.visualMs=Math.min(f.duration,f.visualMs+dt);
 tickWatchAction(f.start+f.visualMs);
 if(f.shot&&!f.fired&&f.visualMs>=f.fireAt){
  f.fired=true;f.firedAt=f.visualMs;
  const ev=f.ev,targetPoint=watchRig[ev.target].head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.13,0));
  animateShot(ev.actor,ev.target,ev.v,ev.boostId==='rocket',{model:f.model,targetPoint,watch:true});
  f.fxStart=shotAnim?.start;sound(ev.v===1?'shot':'dry',ev.boostId==='rocket');
  const label=$('watch-event');label.textContent=(ev.v===1?'БОЕВОЙ':'ХОЛОСТОЙ')+' · '+(ev.actor===ev.target?'В СЕБЯ':'В СОПЕРНИКА');label.dataset.live=String(ev.v);label.hidden=false;
 }
 if(f.shot&&shotAnim&&f.fxStart!==undefined)updateShotFx(f.fxStart+f.visualMs-f.firedAt);
 // Wait until the projectile actually arrives (including a frame crossing
 // fireAt late); never update health before the visible flight completes.
 const arrival=f.fired?Math.max(f.impactAt,f.firedAt+(f.impactAt-f.fireAt)):f.impactAt;
 for(let i=f.waiters.length-1;i>=0;i--){
  const w=f.waiters[i],at=f.shot&&w.at===f.impactAt?arrival:w.at;
  if(f.visualMs>=at){f.waiters.splice(i,1);w.resolve(true)}
 }
}
function tickSpectatorScene(now){
 const pose=spectatorCameraPose(camera.aspect);if(camera.fov!==pose.fov){camera.fov=pose.fov;camera.updateProjectionMatrix()}camera.position.copy(pose.position);camera.lookAt(pose.look);camera.updateMatrixWorld(true);
 for(const side of ['e','p']){
  const a=watchRig[side];a.root.position.set(0,1.10+Math.sin(animTime*1.35+(side==='e'?0:2))*.009,a.seat);a.root.rotation.set(0,a.yaw,0);a.head.rotation.set(.025*Math.sin(animTime*1.23),side==='p'?.62:-.62,.012*Math.cos(animTime*.7));restoreArm(a.left,a.left.rest);restoreArm(a.right,a.right.rest);
  if(s?.winner===side)a.head.rotation.x=-.08;
  if(s?.winner&&s.winner!==side){a.root.rotation.z=side==='p'?.14:-.14;a.head.rotation.x=.25}
  if(s?.actor[side]?.block&&!(watchAction?.a===a)){a.left.a.rotation.z=.36;a.right.a.rotation.z=-.36}
 }
 for(const o of itemModels){o.position.copy(o.userData.base);o.visible=true;tickTableMotion(o,now)}tickRetirementFx(now)
 if(!watchAction&&!loadAnim&&weapon){weapon.position.set(0,weaponHomeY,0);weapon.rotation.set(0,weaponKind==='cannon'?Math.PI-.28:-.12,0);weapon.visible=true}
 if(loadAnim?.rifle)tickRifleReload(now);if(loadAnim?.mortar)tickMortarReload(now);
 tickWatchTimeline(now);tickOnlineSlavik(now);
 for(const side of ['p','e']){const a=watchRig[side],g=a.equipment.cuffs;if(g){const l=a.left.h.getWorldPosition(new T.Vector3()),r=a.right.h.getWorldPosition(new T.Vector3());g.children[0].position.copy(l);g.children[1].position.copy(r);for(let i=0;i<9;i++)g.children[i+2].position.copy(l).lerp(r,(i+1)/10)}}
 tickGlebPets(animTime);if(renderer.shadowMap.enabled&&now-lastShadowAt>85){renderer.shadowMap.needsUpdate=true;lastShadowAt=now}
}
function frame(now){requestAnimationFrame(frame);if(!renderer||!scene||document.hidden)return;if(mode!=='play'&&mode!=='spectate'&&!freedomComplete)return;if(mode==='spectate'&&!watchRig)return;let frameGap=freedomComplete?1000/12:settings.quality==='low'?1000/40:1000/60;if(now-lastRenderAt<frameGap-2)return;const frameDt=now-lastRenderAt;lastRenderAt=now;if(!freedomComplete)adaptRenderBudget(now,frameDt);let dt=Math.min(.05,clock.getDelta());animTime+=dt;if(prologue){tickPrologue(now);return}if(finale&&(freedomComplete||(transitionAnim?.type==='freedom'&&now-transitionAnim.start>=FINALE_TIMING.room))){tickFinale(now);return}if(!room)return;tickSecurity(animTime);tickVentRig(ventRig);if(secretFlow&&tickSecret(now)){frameCount++;return}if(mode==='spectate'&&watchRig){tickSpectatorScene(now);tickDeckFx(now);frameEliteCamera(now);renderer.render(scene,camera);frameCount++;return}let motion=settings.motion?1:0;let narrow=camera.aspect<.85;let z=narrow?3.75:camera.aspect<1.25?3.45:camera.aspect<1.65?3.20:3.04;let cpos=new T.Vector3(Math.sin(animTime*.8)*.008*motion,narrow?2.36:2.16,z);let pitch=-.22+lookPitch-(loadAnim?.17*motion:0),yaw=lookYaw;let dir=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));if(loadAnim)cpos.y+=.10*motion;let look=cpos.clone().addScaledVector(dir,6);

 if(playerChair)playerChair.position.z=z+.12;
 if(opponent){opponent.position.x=0;opponent.position.z=-1.87;opponent.rotation.z=0;opponent.position.y=1.10+Math.sin(animTime*1.35)*.012*motion;opponent.rotation.y=Math.sin(animTime*.6)*.021*motion;headPivot.rotation.x=Math.sin(animTime*1.23)*.028*motion;headPivot.rotation.z=Math.sin(animTime*.69)*.025*motion;restoreArm(leftArm,leftArm.rest);restoreArm(rightArm,rightArm.rest);
 if(sceneMode==='enemy'){headPivot.rotation.x=-.10;opponent.rotation.x=.025}else opponent.rotation.x=0;
 updateEnemyItem(now);
 if(weapon&&!loadAnim){weapon.visible=!(held?.type==='weapon')&&!(shotAnim?.side==='p');weapon.position.set(0,weaponHomeY,0);weapon.rotation.set(0,weaponKind==='cannon'?Math.PI-.28:-.12,0);}

 if(loadAnim?.rifle)tickRifleReload(now);if(loadAnim?.mortar)tickMortarReload(now);
 if(shotAnim){let hit=tickShotVisual(now);if(hit){cpos.x+=Math.sin(now*.067)*hit*.045*motion;cpos.y+=hit*.026*motion;if(shotAnim?.target==='e')headPivot.rotation.x+=hit*.14*motion}}
 }
 for(let o of itemModels){o.position.copy(o.userData.base);let d=o.userData.interaction;if(active()&&(hoverObject===o||hoverObject?.userData.interaction?.side===d.side&&hoverObject?.userData.interaction?.index===d.index))o.position.y+=.035;o.visible=!(held?.type==='item'&&held.source===o);if(actorAnim?.side==='e'&&!actorAnim.button&&actorAnim.source===o&&now-actorAnim.start>(actorAnim.id==='med'?150:actorAnim.duration*.20))o.visible=false;tickTableMotion(o,now)}tickRetirementFx(now)
 if(opponentFallen){opponent.position.x=-.88;opponent.position.y=-.70;opponent.position.z=-2.05;opponent.rotation.z=1.08;opponent.rotation.x=-.25;}if(!transitionAnim&&secondaryFx.some(f=>f.chamber)&&settings.motion){cpos.z-=.19;cpos.y+=.10;dir.set(0,-.34,-1).normalize();}tickHorror(now,cpos,dir,dt);tickSlavik(now,cpos,dir);tickOnlineSlavik(now,cpos,dir);tickGlebPets(animTime);let roll=tickTransition(now,cpos,dir)||0;if(playerFallen&&!transitionAnim){let pose=playerFallPose(1,z,narrow?2.36:2.16);cpos.copy(pose.pos);dir.copy(pose.look).sub(cpos).normalize();roll=pose.roll;}camera.position.lerp(cpos,transitionAnim&&['entry','exit','playerFall','freedom'].includes(transitionAnim.type)||playerFallen||freedomComplete?1:.16);camera.lookAt(camera.position.clone().addScaledVector(dir,6));if(roll)camera.rotateZ(roll);camera.updateMatrixWorld(true);updateHeld(now);tickBossReaction(now);updateEquipment(s,!bossReaction&&!enemyAim);tickEnemyAim(now);updateObjectFx(now);tickDeckFx(now);frameEliteCamera(now);ensureHandClearance();if(renderer.shadowMap.enabled){const gap=settings.quality==="high"?40:85;if(now-lastShadowAt>gap){renderer.shadowMap.needsUpdate=true;lastShadowAt=now}}renderer.render(scene,camera);frameCount++;
}

// Independently built solid props: worn surfaces, rounded bevels, manufactured details.
function smoothMat(color,rough=.63,metalness=.1){let k='smooth-'+color+'-'+rough+'-'+metalness;return matCache[k]??=new T.MeshStandardMaterial({color,roughness:rough,metalness})}
function handMaterial(skin){
 const key='hand-'+skin.uuid;if(!matCache[key]){const m=skin.clone();m.flatShading=false;m.vertexColors=true;m.roughness=.91;matCache[key]=m}
 return matCache[key];
}
// Swept closed surface, continuous from each finger root to its rounded tip.
// Matching open/curled topology lets the same hand articulate without detached joints.
function handStrip(parent,rest,curled,material,nail=false){
 const n=14,pos=[],morph=[],col=[],uv=[],ix=[];
 function rowsToVertices(rows,dst,colors=false){
  for(let j=0;j<rows.length;j++){
   const [x,y,z,rx,ry]=rows[j],before=rows[Math.max(0,j-1)],after=rows[Math.min(rows.length-1,j+1)];
   const tangent=new T.Vector3(after[0]-before[0],after[1]-before[1],after[2]-before[2]).normalize();
   let u=new T.Vector3(1,0,0);u.addScaledVector(tangent,-u.dot(tangent)).normalize();
   const v=tangent.clone().cross(u).normalize();
   for(let k=0;k<=n;k++){let a=k*2*Math.PI/n,c=Math.cos(a),si=Math.sin(a);
    dst.push(x+rx*c*u.x+ry*si*v.x,y+rx*c*u.y+ry*si*v.y,z+rx*c*u.z+ry*si*v.z);
    if(colors){let shade=1-.055*Math.max(0,-si);const tip=nail&&j>=rows.length-4&&j<rows.length-1&&si>.67&&Math.abs(c)<.76;
     col.push(shade*(tip?1.13:1),shade*(tip?1.15:1),shade*(tip?1.16:1));uv.push(k/n,j/(rows.length-1));}
   }
  }
 }
 rowsToVertices(rest,pos,true);rowsToVertices(curled||rest,morph);
 for(let j=0;j<rest.length-1;j++)for(let k=0;k<n;k++){let a=j*(n+1)+k,b=a+n+1;ix.push(a,a+1,b,b,a+1,b+1)}
 for(let k=1;k<n-1;k++){let last=(rest.length-1)*(n+1);ix.push(0,k+1,k,last,last+k,last+k+1)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(ix);geo.computeVertexNormals();
 if(curled){
  const target=geo.clone();target.setAttribute('position',new T.Float32BufferAttribute(morph,3));target.computeVertexNormals();
  geo.morphAttributes.position=[target.attributes.position];geo.morphAttributes.normal=[target.attributes.normal];target.dispose();
 }
 return mesh(parent,geo,material);
}
function setHandGrip(hand,amount){if(!hand)return;hand.traverse(o=>{if(o.morphTargetInfluences?.length)o.morphTargetInfluences[0]=T.MathUtils.clamp(amount,0,1)});hand.userData.grip=amount}
function makeHand(skin,side,grip=0){
 const g=group(null),m=handMaterial(skin);g.name='ArticulatedHand';g.userData.thumbSide=side;
 const palm=[[-.060,0,.043,.031],[-.037,0,.056,.034],[-.006,.002,.071,.037],[.030,.006,.085,.039],[.060,.008,.089,.034],[.091,.008,.082,.025],[.115,.005,.066,.013],[.122,.004,.046,.006]].map(([z,y,w,h])=>[side*.006,y,z,w,h]);
 handStrip(g,palm,null,m);
 for(let i=0;i<4;i++){
  const k=side>0?3-i:i,L=[.116,.138,.128,.096][k],x=(i-1.5)*.043,z=.086-.010*(k===3?1:0),spread=(i-1.5)*.009;
  const rest=[],closed=[],profile=[0,.13,.30,.48,.64,.78,.89,.96,1];
  for(let j=0;j<profile.length;j++){
   const t=profile[j],r=(k===3?.017:.0205)*[.87,1,.97,.92,.89,.86,.75,.48,.08][j];
   rest.push([x+spread*t,.006-.011*t-.012*t*t,z+L*t,r,r*.79]);
   const bend=t*1.54;
   closed.push([x+spread*t*.35,.006-L*(1-Math.cos(bend))*.73,z+L*Math.sin(bend)*.72,r,r*.82]);
  }
  const finger=handStrip(g,rest,closed,m,true);finger.name='AnatomicalFinger'+i;
 }
 const thumb=[[side*.055,-.005,-.004,.027,.028],[side*.079,-.004,.020,.027,.024],[side*.098,-.007,.043,.023,.021],[side*.114,-.013,.064,.021,.019],[side*.124,-.020,.088,.019,.016],[side*.124,-.024,.107,.016,.014],[side*.120,-.026,.117,.009,.009],[side*.116,-.027,.121,.002,.002]];
 const grasp=thumb.map(([x,y,z,w,h],j)=>[x-side*.039*(j/7)**2,y-.027*(j/7)**2,z-.009*(j/7),w,h]);
 const digit=handStrip(g,thumb,grasp,m,true);digit.name='AnatomicalThumb';setHandGrip(g,grip);return g;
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

// Original faceted silhouettes. UVs follow the long axis for worn wood and stamped metal.
function loft(p,rows,m,n=8){
 let pos=[],uv=[],ix=[];
 for(let [z,y,w,h] of rows)for(let i=0;i<n;i++){let a=(i+.5)*Math.PI*2/n;pos.push(Math.sin(a)*w,y+Math.cos(a)*h,z);uv.push(i/n,(z-rows[0][0])/(rows.at(-1)[0]-rows[0][0]));}
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}
 for(let i=1;i<n-1;i++){ix.push(0,i+1,i);let o=(rows.length-1)*n;ix.push(o,o+i,o+i+1)}
 for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return mesh(p,g,m)
}
function stitch(p,a,b,m){return link(p,a,b,.0028,.0028,m,5)}
function detailedProp(id){
 const g=group(null),steel=mat(0x655f59,.56,.52,'metal'),edge=mat(0xa18b69,.52,.45,'metal'),black=mat(0x1d2022,.84,.12,'metal'),bronze=mat(0x997039,.65,.38,'metal'),fabric=mat(0x70614d,.98,0,'wall'),thread=mat(0xbda991,.96);
 if(id==='doll'){
  let linen=mat(0xb69b77,.96,0,'wall'),patch=mat(0x4c6765,.96,0,'wall'),seam=mat(0x493a2e,.94);
  ell(g,0,.202,0,.084,.103,.057,patch,12,8);ell(g,0,.369,.007,.093,.092,.064,linen,12,10);
  for(let side of [-1,1]){
   link(g,[side*.063,.25,0],[side*.12,.177,.024],.034,.025,linen,10);ell(g,side*.125,.168,.026,.032,.039,.028,linen);
   link(g,[side*.042,.131,0],[side*.058,.049,.015],.031,.026,fabric,10);ell(g,side*.061,.032,.026,.038,.026,.049,patch);
   cyl(g,.025,.025,.012,black,side*.035,.385,.066,Math.PI/2,0,0,16);ring(g,.021,.005,edge,side*.035,.385,.074,0,0,0,20);
   for(let j=0;j<2;j++)box(g,.006,.012,.007,thread,side*.035,.385,.083,0,0,(j?1:-1)*.7);
   for(let j=0;j<5;j++)stitch(g,[side*.043,.152+j*.016,.055],[side*.060,.147+j*.016,.045],thread);
  }
  for(let i=0;i<8;i++){let x=-.047+i*.013,y=.338+Math.abs(x)*.20;stitch(g,[x,y-.008,.066],[x+.009,y+.009,.069],seam)}
  bevel(g,.061,.071,.011,.006,mat(0x9b5143,.9,0,'wall'),-.028,.22,.059).rotation.z=.22;
  for(let i=0;i<5;i++){stitch(g,[-.06,.192+i*.013,.067],[-.045,.197+i*.013,.067],thread);stitch(g,[.001,.192+i*.013,.06],[.014,.197+i*.013,.06],thread)}
  for(let j=0;j<9;j++){let a=j*6.28/9;link(g,[Math.sin(a)*.06,.416,Math.cos(a)*.04],[Math.sin(a)*.099,.451+(j%3)*.008,Math.cos(a)*.075],.009,.004,seam,6)}
 }else if(id==='slots'){
  let cabinet=mat(0x916038,.83,.33,'metal'),cream=mat(0xcbb78c,.8,.05,'wall'),rust=mat(0x5e3a32,.82,.34,'metal');
  bevel(g,.31,.392,.216,.022,cabinet,0,.207,0);bevel(g,.344,.043,.249,.013,steel,0,.028,0);bevel(g,.325,.055,.23,.012,bronze,0,.414,0);
  bevel(g,.278,.215,.024,.01,black,0,.244,.117);bevel(g,.27,.11,.015,.006,edge,0,.212,.133);
  for(let j=0;j<3;j++){let x=(j-1)*.076;bevel(g,.065,.09,.009,.005,black,x,.212,.143);sign(g,['1','3','9'][j],.05,.072,x,.212,.151,{bg:'#cfba92',fg:'#742b24',size:80,border:'#7c5e40'});for(let y of [.158,.268])ell(g,x,y,.148,.008,.008,.004,glow(j===1?0x9c5e33:0xd9a85d,.4),8,5)}
  bevel(g,.254,.088,.024,.01,rust,0,.339,.121);sign(g,'139',.234,.065,0,.339,.137,{bg:'#30221a',fg:'#efc982',size:90,border:'#b48548',emit:.32});
  bevel(g,.238,.066,.049,.01,black,0,.085,.133);bevel(g,.25,.016,.067,.006,edge,0,.055,.145);
  for(let x of [-.137,.137])for(let y of [.075,.296,.386])cyl(g,.008,.008,.009,steel,x,y,.122,Math.PI/2,0,0,8);
  link(g,[.162,.125,.012],[.183,.274,.035],.011,.011,steel,10);ell(g,.185,.282,.035,.026,.027,.026,mat(0xa33f31,.68,.2,'metal'),12,8);
  for(let side of [-1,1])for(let j=0;j<5;j++)box(g,.009,.018,.12,black,side*.159,.17+j*.028,0);
 }else if(id==='helmet'){
  let olive=mat(0x57594c,.83,.31,'metal'),rim=mat(0x353934,.65,.33,'metal'),cloth=mat(0x655948,.94,0,'wall');
  let dome=mesh(g,new T.SphereGeometry(.154,20,12,0,Math.PI*2,0,Math.PI*.55),olive,0,.105,0);dome.scale.set(1.02,.91,1.10);
  let inner=mesh(g,new T.SphereGeometry(.148,20,10,0,Math.PI*2,0,Math.PI*.55),mat(0x292a28,.92),0,.105,0);inner.material.side=T.BackSide;inner.scale.set(1,.89,1.10);
  let trim=ring(g,.155,.014,rim,0,.083,0,Math.PI/2,0,0,32);trim.scale.set(1,1.1,1);
  let ridge=mesh(g,new T.SphereGeometry(.158,16,10,0,.28,0,Math.PI*.52),steel,0,.105,0);ridge.rotation.y=-.14;ridge.scale.set(1.01,.92,1.1);
  bevel(g,.186,.047,.03,.008,steel,0,.115,.152);bevel(g,.112,.019,.012,.004,rim,0,.115,.173);
  for(let a of [-1,1]){cyl(g,.013,.013,.014,edge,a*.144,.106,.045,0,0,Math.PI/2,12);box(g,.012,.075,.033,cloth,a*.127,.046,.039,0,0,a*.26);bevel(g,.019,.029,.032,.004,steel,a*.119,.018,.041)}
  for(let j=0;j<9;j++){let a=j*6.28/9;ell(g,Math.sin(a)*.149,.104,Math.cos(a)*.165,.008,.008,.008,edge,8,6)}
 }else if(id==='bag'){
  let cloth=mat(0x77705a,.98,0,'wall'),dark=mat(0x4c4a3e,.96,0,'wall'),leather=mat(0x574033,.88,0,'wood');
  bevel(g,.282,.332,.215,.041,cloth,0,.178,0);bevel(g,.272,.075,.225,.025,dark,0,.047,0);
  bevel(g,.237,.147,.068,.025,dark,0,.135,.12);let flap=group(g,0,.337,.103);flap.name='bagFlap';bevel(flap,.247,.118,.053,.024,cloth,0,-.057,.014);
  for(let x of [-.081,.081]){bevel(g,.036,.235,.018,.004,leather,x,.193,.166);bevel(g,.052,.045,.02,.005,steel,x,.183,.182);box(g,.029,.021,.008,black,x,.183,.196);let strap=group(g,x,.17,-.13);ring(strap,.091,.014,leather,0,0,0,0,Math.PI/2,0,20).scale.set(.8,1.4,1);}
  for(let j=0;j<13;j++){let x=-.108+j*.018;box(g,.010,.008,.008,edge,x,.208,.16);stitch(g,[x,.07,.155],[x+.008,.075,.157],thread)}
  for(let j=0;j<10;j++)for(let a of [-1,1])stitch(g,[a*.125,.086+j*.023,.09],[a*.125,.098+j*.023,.095],thread);
  cable(g,[[-.063,.329,-.02],[-.05,.391,-.02],[.052,.391,-.02],[.063,.329,-.02]],0x625441,.011);
  sign(g,'141',.091,.045,0,.133,.16,{bg:'#46504a',fg:'#d8c6a4',size:62,border:'#828475'});
 }
 return g
}
function detailedWeapon(kind){
 let g=group(null),steel=mat(0x515258,.48,.60,'metal'),gunmetal=mat(0x303439,.62,.56,'metal'),rubber=mat(0x262525,.91,.05,'wall'),wood=mat(kind==='sniper'?0x795337:kind==='pump'?0x745a41:0x83563c,.81,.04,'wood'),brass=mat(0xa78750,.58,.48,'metal'),dark=mat(0x171b20,.73,.19,'metal');
 const sniper=kind==='sniper',ak=kind==='rifle',pump=kind==='pump',shot=kind==='shotgun',front=sniper?-1.27:ak?-1.02:pump?-.98:-.93,top=sniper?.24:.19;
 // Front and rear mesh profiles are entirely original, tapering the wood and beveling all corners.
 loft(g,[[.30,.135,.068,.066],[.43,.123,.082,.084],[.62,.10,.092,.104],[.83,.095,.105,.118],[.89,.095,.099,.111]],wood,10);
 loft(g,[[.87,.095,.107,.116],[.93,.095,.108,.116],[.95,.095,.098,.106]],rubber,10);
 for(let j=0;j<6;j++)box(g,.173,.013,.008,steel,0,.02+j*.028,.949);
 loft(g,[[-.33,.142,.077,.081],[-.25,.148,.107,.09],[.20,.145,.11,.091],[.31,.13,.087,.078],[.41,.148,.066,.067]],gunmetal,8);
 // Distinct front silhouette & surface trim.
 let start=-.27,gripEnd=sniper?-.81:ak?-.62:-.61;
 loft(g,[[gripEnd-.04,.126,.069,.056],[gripEnd,.119,.10,.082],[(gripEnd+start)/2,.118,.105,.086],[start,.13,.094,.069]],wood,10);
 cyl(g,sniper?.045:.048,sniper?.054:.053,Math.abs(front-start),steel,0,top,(front+start)/2,Math.PI/2,0,0,18);
 let tipR=sniper?.074:ak?.058:.066;cyl(g,tipR,tipR,.068,gunmetal,0,top,front+.032,Math.PI/2,0,0,18);ring(g,tipR-.008,.008,steel,0,top,front-.002,0,0,0,28);cyl(g,tipR-.019,tipR-.019,.003,dark,0,top,front-.007,Math.PI/2,0,0,28);
 for(let z of [gripEnd+.06,start+.018]){ring(g,.059,.009,brass,0,top,z,0,0,0,18)}
 for(let q of [-1,1]){
  bevel(g,.014,.101,.33,.004,steel,q*.098,.145,.07);
  for(let z of [-.079,.07,.207]){cyl(g,.011,.011,.009,brass,q*.109,.151,z,0,0,Math.PI/2,10);box(g,.006,.004,.015,dark,q*.114,.151,z)}
  for(let j=0;j<6;j++)box(g,.008,.030,.012,dark,q*.106,.115,gripEnd+.08+j*.047,0,0,.12*q);
  let name=sign(g,['sniper','rifle','pump','shotgun'].includes(kind)?({sniper:'02 • GAZ',rifle:'139',pump:'01 • P',shotgun:'141'}[kind]):'141',.19,.038,q*.116,.18,.075,{bg:'#414041',fg:'#b7a381',size:44,border:'#7d6a53'});name.rotation.y=q*Math.PI/2;
 }
 let guard=ring(g,.083,.012,steel,0,.012,.235,0,Math.PI/2,0,24);guard.scale.set(.93,1.23,1);
 if(pump||shot){cyl(g,.039,.042,.55,gunmetal,0,.071,-.45,Math.PI/2,0,0,14);for(let j=0;j<8;j++){let z=gripEnd+.021+j*.043;let r=ring(g,.086,.009,shot?rubber:steel,0,.126,z,0,0,0,20);r.scale.set(1.18,.78,1)}}
 if(ak){
  loft(g,[[.02,-.04,.071,.08],[.055,-.105,.073,.105],[.125,-.172,.07,.104],[.224,-.22,.065,.089],[.29,-.245,.062,.047]],gunmetal,8);
  for(let q of [-1,1])for(let j=0;j<5;j++)bevel(g,.012,.046,.095,.005,steel,q*.067,-.10-j*.031,.058+j*.04).rotation.x=.20*j;
  link(g,[0,.085,.26],[0,-.078,.36],.053,.066,wood,10);bevel(g,.192,.055,.36,.011,steel,0,.235,.027);box(g,.065,.064,.07,gunmetal,0,.272,front+.11);
 }else if(sniper){
  for(let z of [-.16,.19])bevel(g,.12,.075,.079,.014,gunmetal,0,.302,z);
  cyl(g,.049,.055,.56,gunmetal,0,.379,.015,Math.PI/2,0,0,20);
  for(let z of [-.285,.291]){cyl(g,.076,.076,.145,brass,0,.379,z,Math.PI/2,0,0,18);ring(g,.059,.010,gunmetal,0,.379,z+(z>0?.078:-.078),0,0,0,24);cyl(g,.052,.052,.006,mat(0x7b9d9c,.2,.3),0,.379,z+(z>0?.08:-.08),Math.PI/2,0,0,24)}
  cyl(g,.033,.033,.039,steel,0,.45,.04,0,0,0,16);for(let i=0;i<6;i++)box(g,.008,.022,.005,brass,.032*Math.cos(i*1.047),.456,.04+.032*Math.sin(i*1.047));
  for(let z of [-.72,-.55,-.4])bevel(g,.21,.023,.044,.006,brass,0,.183,z);
 }else{
  bevel(g,.13,.035,.26,.007,steel,0,.246,.05);for(let j=0;j<6;j++)box(g,.13,.013,.017,gunmetal,0,.269,-.055+j*.04);bevel(g,.055,.055,.055,.008,steel,0,.245,front+.09);
  if(shot){for(let q of [-1,1])bevel(g,.013,.066,.29,.004,brass,q*.107,.145,.062);ring(g,.052,.008,brass,0,top,front+.17,0,0,0,24)}
 }
 g.userData.muzzle=[0,top,front-.06];g.userData.grips=[[-.10,.11,(gripEnd+start)/2],[.10,.086,.28]];g.scale.setScalar(sniper?.90:ak?.88:1);
 return g
}

function makeBeer(){
 let g=group(null),body=group(g);const decode=(v,C)=>new C(Uint8Array.from(atob(v),c=>c.charCodeAt(0)).buffer);
 for(const d of BEER_DATA){
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(decode(d.position,Float32Array),3));geo.setAttribute('normal',new T.BufferAttribute(decode(d.normal,Float32Array),3));geo.setAttribute('uv',new T.BufferAttribute(decode(d.uv,Float32Array),2));geo.setIndex(new T.BufferAttribute(decode(d.index,Uint16Array),1));
  let tx=new T.TextureLoader().load(d.map);tx.flipY=false;tx.colorSpace=T.SRGBColorSpace;
  let glass=d.name==='стекло',liquid=d.name==='пиво';
  let material=new T.MeshStandardMaterial({map:tx,color:glass?0x779052:liquid?0xb98030:0xffffff,roughness:glass?.26:.62,metalness:d.name==='крышка'?.55:.04,transparent:d.blend,opacity:glass?.42:liquid?.90:d.alpha,depthWrite:!d.blend,side:T.DoubleSide});
  let o=mesh(body,geo,material);o.renderOrder=glass?3:liquid?1:2;o.castShadow=!glass;
 }
 // Imported geometry is normalized inside its root, not on the animated root itself.
 body.rotation.y=-Math.PI/2;body.scale.setScalar(.112);return g;
}
function makeChipmunk(){
 // Original low-poly woodland scavenger, no film likeness.
 let g=group(null),fur=mat(0x8d5734,.93,0,'wood'),cream=mat(0xd0b18a,.94),dark=mat(0x382820,.96),eye=mat(0x161310,.45),scarf=mat(0x325d58,.91,0,'wall');
 ell(g,0,.16,0,.105,.15,.082,fur,11,8);ell(g,0,.16,.052,.072,.10,.045,cream,10,7);
 ell(g,0,.30,.02,.102,.093,.092,fur,12,8);ell(g,0,.268,.095,.063,.048,.045,cream,10,7);ell(g,0,.285,.136,.021,.015,.013,dark,8,6);
 for(let x of [-1,1]){ell(g,x*.074,.372,.002,.033,.036,.027,fur,10,6);ell(g,x*.074,.374,.019,.019,.022,.010,cream,8,6);ell(g,x*.045,.32,.086,.016,.018,.012,eye,9,6);ell(g,x*.047,.326,.095,.006,.006,.004,cream,6,5);ell(g,x*.066,.041,.045,.045,.034,.057,fur,10,6);link(g,[x*.075,.21,.03],[x*.11,.12,.08],.028,.023,fur,9);ell(g,x*.11,.116,.085,.028,.025,.032,cream,8,6)}
 ell(g,0,.02,-.10,.04,.045,.12,dark,9,7);let tail=ell(g,0,.19,-.17,.063,.19,.075,fur,10,8);tail.rotation.x=-.30;ell(g,0,.28,-.20,.024,.10,.058,cream,9,6);
 for(let x of [-.037,.037])ell(g,x,.17,-.071,.013,.105,.019,dark,9,6);ring(g,.079,.014,scarf,0,.244,.004,Math.PI/2,0,0,12);box(g,.056,.078,.016,scarf,.044,.204,.077,0,0,-.3);
 return g;
}
// Fictional compact tape camcorder. The LCD hinge is a real articulated 3D part.
function buildCamcorder(){
 const g=group(null),body=mat(0x343b3c,.74,.35,'metal'),dark=mat(0x171d20,.88,.12,'metal'),edge=mat(0x83837b,.56,.52,'metal'),rubber=mat(0x20201f,.96,.02,'wall'),warm=mat(0x594e41,.88,.15,'metal');
 bevel(g,.170,.172,.315,.026,body,0,.098,.012);
 bevel(g,.165,.142,.078,.018,dark,0,.092,.183);bevel(g,.137,.107,.012,.007,edge,0,.090,.226);
 // Raised battery, tape hatch, viewfinder, buttons, speaker grille, woven hand strap.
 bevel(g,.120,.082,.132,.014,rubber,0,.047,.093);
 bevel(g,.024,.113,.198,.011,warm,.090,.094,.035);
 for(let j=0;j<7;j++)box(g,.004,.007,.084,dark,.104,.060+j*.011,.024);
 for(let z of [-.088,.123])for(let x of [-.059,.059])cyl(g,.008,.008,.008,edge,x,.184,z,0,0,0,10);
 bevel(g,.064,.041,.092,.008,dark,.028,.199,.084);
 bevel(g,.065,.044,.035,.008,rubber,.028,.202,.142);
 box(g,.030,.023,.005,new T.MeshBasicMaterial({color:0x344c50}),.028,.202,.162);
 bevel(g,.075,.013,.081,.006,edge,.035,.184,-.028);
 for(let z of [-.052,-.014,.028])bevel(g,.026,.008,.018,.003,dark,.034,.195,z);
 cyl(g,.014,.014,.011,mat(0x8e302b,.57,.15),.066,.188,.115,0,0,0,12);
 const grip=group(g,.111,.105,.032);bevel(grip,.029,.105,.163,.012,rubber,.007,0,0);for(let z of [-.088,.088])box(grip,.031,.064,.019,warm,0,.004,z);
 for(let j=0;j<11;j++)box(grip,.004,.061,.006,edge,.025,.004,-.074+j*.014);
 // Multi-ring recessed objective, green-blue glass, light scuffed metal.
 cyl(g,.081,.081,.072,dark,0,.099,-.164,Math.PI/2,0,0,24);
 cyl(g,.073,.073,.045,edge,0,.099,-.205,Math.PI/2,0,0,24);
 cyl(g,.066,.066,.037,dark,0,.099,-.234,Math.PI/2,0,0,24);
 for(let j=0;j<22;j++){let a=j*Math.PI/11;box(g,.009,.012,.022,body,Math.cos(a)*.069,.099+Math.sin(a)*.069,-.228,0,0,a);}
 ring(g,.056,.006,edge,0,.099,-.255,0,0,0,32);cyl(g,.051,.051,.006,mat(0x294f52,.16,.68),0,.099,-.259,Math.PI/2,0,0,32);
 ring(g,.040,.002,new T.MeshBasicMaterial({color:0x789794}),0,.099,-.263,0,0,0,24);ell(g,-.017,.119,-.265,.015,.007,.002,new T.MeshBasicMaterial({color:0xa2c2b9}),10,5);
 const branding=sign(g,'141  /  VIDEO',.125,.029,-.001,.188,.074,{bg:'#353a39',fg:'#b7b9aa',border:'#62645b',size:50});branding.rotation.x=-Math.PI/2;
 // Hinged screen folds flush with the body; opens to the left, its face toward the holder.
 const hinge=group(g,-.092,.105,-.121);hinge.name='videoHinge';hinge.rotation.y=Math.PI/2;
 cyl(g,.015,.015,.133,edge,-.092,.105,-.121,0,0,0,14);
 bevel(hinge,.232,.145,.024,.009,dark,-.116,0,0);
 bevel(hinge,.218,.133,.008,.004,body,-.116,0,-.013);
 box(hinge,.184,.102,.008,edge,-.118,.009,.014);
 const screen=mesh(hinge,new T.PlaneGeometry(.181,.100),new T.MeshBasicMaterial({color:0x1e2728,toneMapped:false}),-.118,.009,.019);screen.name='videoLCD';screen.castShadow=screen.receiveShadow=false;
 for(let j=0;j<3;j++)bevel(hinge,.026,.013,.006,.003,edge,-.075-j*.041,-.052,.016);
 const logo=sign(hinge,'VHS • 141',.139,.034,-.116,0,-.019,{bg:'#292c2d',fg:'#b3ada0',border:'#555653',size:55});logo.rotation.y=Math.PI;
 return g;
}
function videoHinge(model,amount){const h=model.getObjectByName('videoHinge');if(h)h.rotation.y=(1-T.MathUtils.clamp(amount,0,1))*Math.PI/2;}
function createVideoLCD(model){
 const screen=model.getObjectByName('videoLCD');if(!screen)return null;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=284;
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;
 const material=new T.MeshBasicMaterial({map:texture,toneMapped:false});const original=screen.material;screen.material=material;
 const video={screen,canvas,texture,material,original,v:null,pos:null,frame:-1,confirmedAt:null};drawVideoLCD(video,0,false);return video;
}
function disposeVideoLCD(video){if(!video||video.disposed)return;video.screen.material=video.original;video.texture.dispose();video.material.dispose();video.disposed=true;}
function drawVideoLCD(video,ms,confirmed){
 if(!video||video.disposed)return;const frame=Math.floor(Math.max(0,ms)/75),valid=proofCurrent(s,video.proof),has=confirmed&&valid,stale=confirmed&&!!video.proof&&!valid,key=frame*3+(has?1:stale?2:0);if(video.frame===key)return;video.frame=key;
 video.displayed=has?video.proof.values[0]:null;
 const c=video.canvas.getContext('2d'),w=512,h=284,random=srand(7153+frame*31);
 c.fillStyle='#101719';c.fillRect(0,0,w,h);
 // Reticle and tape-style scanline/noise. No random shell result is ever drawn.
 c.strokeStyle='#66807b';c.lineWidth=2;c.strokeRect(14,14,w-28,h-28);
 c.fillStyle='#a5babb';c.font='bold 20px monospace';c.textAlign='left';c.fillText('VHS  •  141',24,39);
 c.textAlign='right';c.fillStyle='#e48163';c.fillText('● REC',488,39);
 if(has){
  c.textAlign='center';c.fillStyle='#d2dbca';c.font='bold 27px monospace';c.fillText('ПОСЛЕДНИЙ  №'+video.proof.positions[0],w/2,76);
  // Large colored shell on the LCD, derived only from the server-validated reveal.
  const col=video.displayed===1?'#e35348':'#70c3fa';c.fillStyle=col;if(weaponKind==='cannon'){c.beginPath();c.arc(256,137,47,0,Math.PI*2);c.fill();c.strokeStyle='#101719';c.lineWidth=4;c.stroke();c.fillStyle='#fffa';c.beginPath();c.arc(240,118,9,0,Math.PI*2);c.fill()}else if(weaponKind==='sniper'){c.fillStyle='#d2b077';c.beginPath();c.moveTo(98,110);c.lineTo(265,110);c.lineTo(304,122);c.lineTo(331,122);c.lineTo(331,151);c.lineTo(304,151);c.lineTo(265,164);c.lineTo(98,164);c.closePath();c.fill();c.fillStyle=col;c.beginPath();c.moveTo(321,122);c.lineTo(345,122);c.quadraticCurveTo(394,124,424,137);c.quadraticCurveTo(394,151,345,151);c.lineTo(321,151);c.closePath();c.fill();c.fillStyle='#e7d19a';c.fillRect(94,108,13,58);}else if(weaponKind==='rifle'){c.fillStyle='#c9a56c';c.fillRect(141,113,160,50);c.fillStyle=col;c.beginPath();c.moveTo(298,114);c.lineTo(345,119);c.lineTo(378,138);c.lineTo(345,157);c.lineTo(298,162);c.closePath();c.fill();c.fillStyle=col;c.fillRect(280,113,20,50);c.fillStyle='#eee0a7';c.fillRect(143,110,14,56)}else{c.fillRect(146,98,220,72);
  c.fillStyle=video.displayed===1?'#ac2c29':'#377bb6';c.fillRect(146,154,220,16);c.fillStyle='#c1a06b';c.fillRect(146,98,37,72);c.fillStyle='#efd4a1';c.fillRect(146,98,8,72);
  c.fillStyle='#d0d6cb';c.fillRect(348,98,18,72);c.strokeStyle='#171d1d';c.lineWidth=4;c.strokeRect(145,97,222,74);}
  c.font='bold 40px monospace';c.fillStyle=col;c.fillText(shellName(video.displayed),w/2,218,460);
  const next=displayedChamber(s);if(isShell(next)&&s.queue.length>1){c.font='bold 20px monospace';c.fillStyle=next===1?'#ff8b67':'#a7d9ff';c.fillText('СЛЕДУЮЩИЙ: '+shellName(next),w/2,252,460)}
 }else{
  c.strokeStyle='#65817b';c.lineWidth=2;c.beginPath();c.moveTo(205,130);c.lineTo(244,130);c.moveTo(268,130);c.lineTo(307,130);c.moveTo(256,91);c.lineTo(256,118);c.moveTo(256,142);c.lineTo(256,169);c.stroke();
  c.fillStyle='#96a9a4';c.textAlign='center';c.font='bold 29px monospace';c.fillText(stale?'ПРОВЕРКА УСТАРЕЛА':'ПОИСК СИГНАЛА',w/2,226,460);
 }
 for(let y=0;y<h;y+=4){c.fillStyle='rgba(0,0,0,.20)';c.fillRect(0,y,w,1);}
 for(let j=0;j<(has?65:165);j++){let x=random()*w,y=random()*h,a=(has?.06:.10)+random()*(has?.08:.36);c.fillStyle='rgba(177,211,197,'+a+')';c.fillRect(x,y,4+random()*(has?27:90),1+random()*3);}
 if(!has){for(let j=0;j<3;j++){c.fillStyle='rgba(185,205,192,.16)';c.fillRect(0,(frame*19+j*89)%h,w,2+random()*5);}}
 // Respect readability after reveal: interference remains mild, never shows a false color.
 video.texture.needsUpdate=true;
}
const PHONE_REPLY_MS=4800,PHONE_THROW_START=3650,PHONE_THROW_RELEASE=4050;
function phoneIntroOffset(side){return characterVoiceCue(s,'item',side,'vape')==='rostik-phone'?ROSTIK_PHONE_INTRO_MS:0}

function phoneDisplay(phase){
 const key='phoneLCD-'+phase;if(texCache[key])return texCache[key];
 const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');
 x.fillStyle='#11191b';x.fillRect(0,0,256,512);
 const g=x.createLinearGradient(0,0,256,512);g.addColorStop(0,'#2c3435');g.addColorStop(1,'#0c1012');x.fillStyle=g;x.fillRect(0,0,256,512);
 x.fillStyle='#b9c9c4';x.font='bold 18px monospace';x.fillText('141',15,30);x.fillRect(205,19,32,12);
 x.fillStyle='#060809';x.beginPath();x.roundRect(92,11,72,16,8);x.fill();
 x.textAlign='center';x.fillStyle='#d5dbcd';
 if(phase==='idle'){x.font='bold 44px monospace';x.fillText('23:61',128,143);x.font='14px monospace';x.fillText('ВХОДЯЩИЕ',128,182);x.fillStyle='#6d837c';x.fillRect(105,478,46,5)}
 else{
  x.fillStyle='#455a54';x.beginPath();x.arc(128,136,39,0,Math.PI*2);x.fill();
  x.fillStyle='#c9d4c9';x.font='bold 40px monospace';x.fillText('?',128,149);
  x.font='bold 24px monospace';x.fillText('НЕИЗВЕСТНЫЙ',128,221,238);
  x.font='18px monospace';x.fillStyle=phase==='dial'?'#d8bd8c':'#a2d4b8';x.fillText(phase==='dial'?'ВЫЗОВ…':'СВЯЗЬ УСТАНОВЛЕНА',128,254,232);
  for(let i=0;i<5;i++){x.fillStyle=phase==='dial'?'#6a716c':'#89aa94';x.fillRect(62+i*30,324-(i%3)*6,8,12+(i%3)*12)}
  x.fillStyle='#b34c43';x.beginPath();x.arc(128,425,29,0,Math.PI*2);x.fill();x.fillStyle='#f0ded0';x.font='bold 28px sans-serif';x.fillText('×',128,435);
 }
 for(let i=0;i<7;i++){x.strokeStyle='rgba(190,221,210,.16)';x.lineWidth=1.5;x.beginPath();x.moveTo(244,65);x.lineTo(209-i*11,122+i*16);x.lineTo(192-i*12,140+i*18);x.stroke()}
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;return texCache[key]=texture;
}
function setPhoneScreen(model,phase){
 const screen=model?.getObjectByName('PhoneScreen');if(!screen)return;
 // Shared immutable materials: changing one phone never lights another phone.
 screen.material=matCache['phoneLCD-'+phase]??=new T.MeshBasicMaterial({map:phoneDisplay(phase),toneMapped:false});
}
function buildPhone(){
 const g=group(null),frame=smoothMat(0x7d817e,.34,.82),back=mat(0x343d3a,.60,.25,'metal'),glass=smoothMat(0x101517,.20,.25),lens=smoothMat(0x172b32,.16,.55),black=BLACK();
 g.name='CallPhone';
 const body=bevel(g,.186,.368,.031,.013,frame,0,.032,0,-Math.PI/2);body.rotation.x=-Math.PI/2;
 const front=bevel(g,.177,.359,.009,.004,glass,0,.051,0);front.rotation.x=-Math.PI/2;
 const rear=bevel(g,.179,.36,.009,.004,back,0,.014,0);rear.rotation.x=-Math.PI/2;
 const screen=mesh(g,new T.PlaneGeometry(.164,.338),new T.MeshBasicMaterial({map:phoneDisplay('idle'),toneMapped:false}),0,.056,0,-Math.PI/2);screen.name='PhoneScreen';screen.castShadow=screen.receiveShadow=false;
 // Triple rear cameras, brushed metal rim, power/volume keys and speaker perforations.
 const bump=bevel(g,.080,.086,.013,.008,back,-.042,.006,-.126);bump.rotation.x=Math.PI/2;
 for(const [x,z] of [[-.063,-.147],[-.021,-.131],[-.063,-.106]]){
  cyl(g,.019,.019,.009,frame,x,-.004,z,0,0,0,20);cyl(g,.014,.014,.006,black,x,-.009,z,0,0,0,20);cyl(g,.011,.011,.002,lens,x,-.013,z,0,0,0,20);ell(g,x-.004,-.014,z-.003,.004,.001,.003,smoothMat(0x9abdb9,.22,.5),8,5)
 }
 cyl(g,.006,.006,.004,smoothMat(0xe4ccb0,.50),-.022,-.005,-.098,0,0,0,12);
 for(const z of [-.08,-.035])bevel(g,.008,.014,.032,.003,frame,-.097,.032,z);
 bevel(g,.008,.014,.052,.003,frame,.097,.032,-.041);
 for(let i=0;i<8;i++)cyl(g,.0025,.0025,.002,black,(i<4?-1:1)*(.037+(i%4)*.009),.031,.186,Math.PI/2,0,0,8);
 bevel(g,.037,.009,.004,.002,black,0,.031,.187);
 return g;
}
// Medical kit: hollow case, hinged lid and a separate roll with a winding strip.
const MED_IMPACT_MS=2750,MED_ACTION_MS=4050,CARD_CAST_MS=1450;
function itemCommitMs(side,id){if(isNarekSeat(s,side))return CARD_CAST_MS;if(id==='med')return MED_IMPACT_MS;if(id==='plate')return side==='p'?2200:2350;if(id==='vape')return side==='p'?980:1200;return side==='p'?1500:1750}
function medicalKit(){
 const g=group(null),red=mat(0x9b3d34,.76,.22,'metal'),edge=mat(0x5c2925,.72,.24,'metal'),cream=mat(0xdbd1b4,.91,0,'wall'),steel=smoothMat(0x918b7e,.5,.55),dark=mat(0x292321,.91),wrap=mat(0xdacdb2,.96,0,'wall');
 g.name='MedicalKit';
 bevel(g,.36,.025,.27,.01,edge,0,.017,0);box(g,.336,.012,.242,cream,0,.037,0);
 for(let x of [-.169,.169])bevel(g,.022,.092,.266,.009,red,x,.071,0);
 for(let z of [-.122,.122])bevel(g,.337,.092,.021,.009,red,0,.071,z);
 for(let x of [-.143,.143])for(let z of [-.111,.111])box(g,.028,.092,.028,edge,x,.071,z);
 const lid=group(g,0,.122,-.126);lid.name='medLid';
 bevel(lid,.36,.040,.266,.015,red,0,.025,.126);box(lid,.327,.005,.235,edge,0,.004,.126);
 box(lid,.040,.006,.136,cream,0,.049,.126);box(lid,.136,.006,.040,cream,0,.049,.126);
 for(let x of [-.105,.105]){cyl(g,.014,.014,.055,steel,x,.119,-.134,0,0,Math.PI/2,12);const latch=group(g,x,.106,.141);latch.name='medLatch'+(x<0?'L':'R');bevel(latch,.037,.053,.012,.005,steel,0,0,0);box(latch,.024,.017,.016,dark,0,-.013,.011)}
 const handle=group(g,0,.073,.139);for(const x of [-.058,.058])box(handle,.021,.024,.030,steel,x,0,.019);box(handle,.108,.022,.025,steel,0,0,.042);
 for(let j=0;j<2;j++){bevel(g,.067,.028,.093,.006,cream,-.106,.054+j*.023,-.01);box(g,.055,.003,.020,mat(0x688273,.8),-.106,.070+j*.023,-.018)}
 const roll=group(g,.065,.067,.023);roll.name='medRoll';
 const drum=group(roll);drum.name='medDrum';
 cyl(drum,.048,.048,.086,wrap,0,0,0,0,0,Math.PI/2,24);for(const x of [-.044,.044]){ring(drum,.032,.006,cream,x,0,0,0,Math.PI/2,0,24);cyl(drum,.016,.016,.004,dark,x,0,0,0,0,Math.PI/2,14)}
 const tail=group(roll,0,-.045,.014);tail.name='medStrip';
 box(tail,.079,.006,.126,wrap,0,0,.063);for(let z of [.026,.052,.078,.104])box(tail,.078,.002,.001,cream,0,.004,z);tail.scale.z=.02;tail.visible=false;
 return g;
}
function poseMedKit(o,ms){
 const sm=T.MathUtils.smoothstep,open=sm(ms,570,1150),close=sm(ms,3030,3620),extract=sm(ms,1200,1760),wrap=sm(ms,1790,2580),lower=sm(ms,2780,3200);
 const lid=o.getObjectByName('medLid'),roll=o.getObjectByName('medRoll'),tail=o.getObjectByName('medStrip'),drum=o.getObjectByName('medDrum');
 if(!lid||!roll)return null;
 lid.rotation.x=-1.87*open*(1-close);for(const name of ['medLatchL','medLatchR'])o.getObjectByName(name).rotation.x=.85*sm(ms,410,690)*(1-close);
 roll.position.set(.065+.13*extract-.10*lower,.067+.225*extract-.17*lower,.023+.075*extract+.07*wrap);
 roll.rotation.z=-.42*extract+.36*wrap;roll.visible=ms<3280;roll.scale.setScalar(Math.max(.01,1-.94*lower));
 drum.rotation.x=wrap*8.4;tail.visible=extract>.60&&ms<3120;tail.scale.z=Math.max(.02,(.12+wrap*1.35)*(1-lower));tail.rotation.x=-.30-.36*wrap;
 return roll;
}
function medEnvelope(ms){const sm=T.MathUtils.smoothstep;return {pickup:sm(ms,0,540),reach:sm(ms,0,460)*(1-sm(ms,3360,MED_ACTION_MS)),lower:sm(ms,3430,MED_ACTION_MS),use:sm(ms,570,1220)*(1-sm(ms,3030,3640))}}

function buildPropModel(id){
 if(narekNew.has(id))return makeNarekModel(id);
 if(id==='beer')return makeBeer();
 if(id==='vape')return buildPhone();
 if(id==='med')return medicalKit();
 if(id==='rocket'){
  const g=group(null),steel=mat(0x444143,.76,.44,'metal'),red=mat(0xa92420,.36,.15,'metal'),yellow=mat(0xb28949,.8);
  bevel(g,.36,.115,.34,.025,BLACK(),0,.06,0);bevel(g,.32,.036,.30,.012,steel,0,.126,0);
  for(let x of [-.135,.135])for(let z of [-.125,.125])cyl(g,.014,.014,.014,BRASS(),x,.154,z,0,0,0,6);
  cyl(g,.117,.117,.025,BLACK(),0,.158,-.025,0,0,0,20);
  let cap=group(g,0,.159,-.025);cap.name='rocketButtonCap';
  cyl(cap,.103,.08,.048,red,0,.027,0,0,0,0,20);ell(cap,0,.047,0,.105,.032,.105,red,20,10);ring(cap,.096,.008,glow(0xe63c26,.6),0,.047,0,Math.PI/2,0,0,20);
  for(let x of [-.108,.108])box(g,.044,.008,.072,yellow,x,.146,.075,0,.45,0);
  let tag=sign(g,'×2  •  РПГ',.215,.065,0,.151,.105,{bg:'#201b18',fg:'#f5d399',size:55,crisp:true});tag.rotation.x=-Math.PI/2;
  return g;
 }
 if(id==='chipmunk')return makeChipmunk();
 if(id==='mirror')return buildCamcorder();
 if(['doll','slots','helmet','bag'].includes(id))return detailedProp(id);
 let g=makePropBase(id),steel=smoothMat(0x777b79,.38,.78),dull=smoothMat(0x373a38,.76,.53),gold=smoothMat(0xac8050,.45,.65),wood=WOOD(),b=BLACK();
 if(id==='plate')return armorTableItem();
 else if(id==='token'){
   cyl(g,.147,.147,.045,mat(0x855b36,.64,.63,'metal'),0,.035,0,0,0,0,36);cyl(g,.121,.121,.013,gold,0,.064,0,0,0,0,32);
   ring(g,.12,.008,steel,0,.074,0,Math.PI/2,0,0,32);
   for(let j=0;j<36;j++){let a=j*Math.PI/18;box(g,.01,.025,.012,steel,Math.cos(a)*.147,.034,Math.sin(a)*.147,0,-a,0)}
   let mark=sign(g,'141  •  ↗',.18,.095,0,.078,0,{bg:'#98703d',fg:'#251a12',border:'#d6ba7c',size:46});mark.rotation.x=-Math.PI/2;
 }else if(id==='lens'){
   // Nested circular brass frame and glass with a smooth, physical-looking rim.
   g.clear();ring(g,.134,.016,gold,0,.043,0,Math.PI/2,0,0,36);ring(g,.145,.012,smoothMat(0xc3b88f,.38,.55),0,.047,0,Math.PI/2,0,0,36);ring(g,.121,.005,dull,0,.046,0,Math.PI/2,0,0,32);
   cyl(g,.12,.12,.009,new T.MeshPhysicalMaterial({color:0xb0ccce,transparent:true,opacity:.32,roughness:.08,metalness:.1,clearcoat:1,depthWrite:false}),0,.043,0,0,0,0,36);
   link(g,[0,.044,.136],[0,.044,.190],.030,.025,gold,16);link(g,[0,.044,.188],[0,.045,.340],.029,.025,wood,14);ring(g,.028,.007,steel,0,.044,.329,0,0,0,18);for(let z of [.205,.227,.249,.271,.293])ring(g,.026,.003,dull,0,.044,z,0,0,0,18);
 }else if(id==='med'){for(let x of [-.119,.119]){bevel(g,.037,.06,.034,.007,steel,x,.096,.119);screw(g,x,.127,.136,Math.PI/2)}box(g,.298,.012,.22,mat(0x873a30,.65,.25,'metal'),0,.137,0);box(g,.04,.009,.118,mat(0xe4ddbb),0,.151,0);box(g,.118,.009,.04,mat(0xe4ddbb),0,.152,0);bevel(g,.19,.018,.04,.006,gold,0,.15,-.105)}
 else if(id==='power'){for(let x of [-.107,.107])for(let z of [-.13,.13])cyl(g,.014,.014,.013,steel,x,.143,z,0,0,0,10);for(let i=0;i<4;i++)box(g,.018,.016,.06,dull,-.078+i*.052,.142,-.10);cable(g,[[-.09,.12,-.135],[-.17,.145,-.12],[-.17,.17,.08],[-.09,.17,.105]],0x26202a,.012)}
 else if(id==='eject'){for(let x of [-.102,.102])for(let z of [-.13,.13])cyl(g,.016,.016,.01,steel,x,.137,z,0,0,0,10);for(let i=0;i<5;i++)box(g,.16,.012,.012,dull,0,.025,-.11+i*.045);ring(g,.047,.009,steel,0,.23,.015,Math.PI/2,0,0,20)}
 else if(id==='cuffs'){for(let x of [-.125,.125]){ring(g,.104,.007,steel,x,.075,0,Math.PI/2,0,0,24);cyl(g,.018,.018,.014,b,x,.073,.097,0,0,0,12)}}
 else if(id==='gpu'){for(let x of [-.125,0,.125]){ring(g,.059,.004,steel,x,.096,.046,0,0,0,24);cyl(g,.012,.012,.009,gold,x,.096,.055,Math.PI/2,0,0,12)}for(let i=0;i<16;i++)box(g,.007,.13,.012,dull,-.16+i*.021,.095,-.031)}
 else if(id==='bag'){for(let j=0;j<7;j++)for(let x of [-.105,.105])box(g,.008,.012,.008,gold,x,.07+j*.035,.124);bevel(g,.13,.075,.025,.008,leatherMat(),0,.105,.12);for(let i=0;i<6;i++)box(g,.014,.005,.01,gold,-.056+.022*i,.141,.138)}
 else if(id==='helmet'){ring(g,.146,.008,steel,0,.059,0,Math.PI/2,0,0,26);for(let x of [-.102,.102])cyl(g,.016,.016,.012,steel,x,.071,.151,Math.PI/2,0,0,12)}
 else if(id==='slots'){for(let x of [-.078,0,.078])cyl(g,.016,.016,.012,gold,x,.075,.121,Math.PI/2);bevel(g,.178,.035,.024,.009,dull,0,.047,.121)}
 else if(id==='cookie'){for(let i=0;i<22;i++){let a=i*2.399,r=.14*Math.sqrt(i/22);ell(g,Math.cos(a)*r,.052,Math.sin(a)*r,.010,.006,.012,smoothMat(i%2?0x69402c:0xd9a45b,.95),7,5)}}
 if(id==='power'){let tag=sign(g,'×2',.13,.08,0,.15,.07,{bg:'#583221',fg:'#f4d0a0',size:72,emit:.22});tag.rotation.x=-Math.PI/2}
 if(id==='doll'){for(let i=0;i<8;i++){let x=(i%2?1:-1)*.025,y=.11+Math.floor(i/2)*.034;box(g,.027,.02,.008,mat([0xa59465,0x557c7b,0x9e5850][i%3]),x,y,.068,0,0,i*.7)}}
 if(id==='helmet'){bevel(g,.195,.034,.025,.007,mat(0xb0a28e,.63,.3,'metal'),0,.108,.139);box(g,.148,.018,.01,BLACK(),0,.091,.156)}
 if(id==='bag'){for(let j=0;j<6;j++)box(g,.036,.009,.038,mat(j%2?0xa64634:0x9f8052),-.09+j*.034,.334,.012)}
 if(id==='slots'){let label=sign(g,'139',.16,.045,0,.108,.138,{bg:'#50371d',fg:'#e2bc76',size:48});}
 return details(id,g);
}
function narekMortar(){
 const g=group(null),steel=mat(0x85888c,.66,.30,'metal'),edge=mat(0xb4b5b1,.56,.35,'metal'),dark=mat(0x46484c,.76,.22,'metal'),blue=mat(0x367cd5,.61,.18,'metal'),blueEdge=mat(0x579eef,.58,.20,'metal'),orange=mat(0xe17b22,.72,.08,'metal'),orangeShade=mat(0x9c461a,.74,.12,'metal'),gold=mat(0xc8bc85,.64,.27,'metal');
 // Octagonal foundation and raised cradle: a solid game prop, not functional hardware.
 const plate=cyl(g,.378,.405,.075,dark,0,.043,0,0,Math.PI/8,0,8);plate.scale.z=.88;
 const upper=cyl(g,.35,.365,.035,steel,0,.10,0,0,Math.PI/8,0,8);upper.scale.z=.86;
 bevel(g,.36,.15,.37,.025,dark,0,.158,.075);
 for(const x of [-.24,.24])for(const z of [-.19,.19]){
  bevel(g,.18,.075,.22,.022,steel,x,.056,z);
  bevel(g,.149,.12,.17,.019,orange,x,.135,z);
 }
 for(const q of [-1,1]){
  // Angular orange armor flanked by taller silver braces.
  const sh=group(g,q*.243,.095,.055);
  const shape=new T.Shape();shape.moveTo(-.225,0);shape.lineTo(.215,0);shape.lineTo(.145,.26);shape.lineTo(-.07,.29);shape.lineTo(-.225,.115);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.125,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,steps:1});geo.translate(0,0,-.0625);
  mesh(sh,geo,orange,0,0,0,0,Math.PI/2,0);
  bevel(g,.105,.35,.255,.021,steel,q*.30,.22,.065);
  bevel(g,.022,.22,.18,.006,edge,q*.36,.25,.065);
  bevel(g,.14,.12,.13,.017,orangeShade,q*.25,.145,-.20);
  cyl(g,.129,.129,.046,dark,q*.374,.222,.075,0,0,Math.PI/2,12);
  cyl(g,.102,.107,.026,steel,q*.402,.222,.075,0,0,Math.PI/2,12);
  cyl(g,.049,.049,.017,edge,q*.423,.222,.075,0,0,Math.PI/2,6);
  // Squared loops are deliberately chunky to match the low-poly furniture.
  cable(g,[[q*.26,.34,.15],[q*.26,.43,.15],[q*.26,.44,.066],[q*.26,.36,.066]],0xbcb185,.022);
 }
 const tube=group(g,0,.185,.07);tube.rotation.x=-.48;
 const profile=(points,m,name)=>{const o=mesh(tube,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),12),m);o.name=name;return o};
 // Profile folds inward at the mouth, leaving a visible recessed bore.
 profile([[.141,.00],[.163,.035],[.181,.27],[.204,.47],[.210,.526],[.174,.526],[.163,.46],[.150,.30]],dark,'MortarBarrel');
 profile([[.202,.365],[.235,.386],[.241,.425],[.229,.492],[.215,.509],[.203,.492]],blue,'MortarBlueCollar');
 profile([[.231,.392],[.242,.405],[.241,.421],[.232,.429]],blueEdge,'MortarCollarEdge');
 profile([[.212,.499],[.222,.518],[.220,.556],[.200,.574],[.168,.574],[.158,.553],[.158,.505]],steel,'MortarSilverRim');
 profile([[.203,.572],[.194,.584],[.176,.584],[.168,.574]],edge,'MortarMouthBevel');
 cyl(tube,.152,.145,.008,BLACK(),0,.300,0,0,0,0,12);
 for(let i=0;i<6;i++){const a=i*Math.PI/3;bevel(tube,.025,.069,.012,.004,dark,Math.sin(a)*.234,.458,Math.cos(a)*.234,0,a,0)}
 g.userData.muzzle=[0,.185+.584*Math.cos(.48),.07-.584*Math.sin(.48)];
 g.userData.ammoAxis=[0,Math.cos(.48),-Math.sin(.48)];g.userData.grips=[[-.30,.22,.065],[.30,.22,.065]];
 g.scale.setScalar(1.13);return g;
}
function glebDoubleBarrel(){
 const g=group(null),iron=mat(0x67696a,.58,.63,'metal'),dark=mat(0x34363b,.69,.49,'metal'),wood=mat(0xb17943,.83,.08,'wood'),shade=mat(0x7d4a2b,.87,.04,'wood');
 loft(g,[[.13,.14,.105,.102],[.24,.137,.093,.092],[.39,.105,.081,.090],[.57,.026,.069,.101],[.69,-.02,.058,.075]],wood,9);
 loft(g,[[.665,-.018,.064,.08],[.715,-.028,.058,.065]],shade,9);
 bevel(g,.226,.183,.35,.026,iron,0,.161,-.05);bevel(g,.209,.118,.63,.03,wood,0,.084,-.49);
 for(const q of [-1,1]){
  cyl(g,.052,.054,.87,iron,q*.061,.212,-.54,Math.PI/2,0,0,16);
  ring(g,.043,.010,iron,q*.061,.212,-.98,0,0,0,18);cyl(g,.033,.033,.005,BLACK(),q*.061,.212,-.984,Math.PI/2,0,0,18);
  bevel(g,.014,.1,.20,.004,dark,q*.116,.155,-.06);cyl(g,.013,.013,.009,iron,q*.123,.16,-.02,0,0,Math.PI/2,10)
 }
 bevel(g,.027,.025,.79,.004,dark,0,.266,-.51);bevel(g,.035,.038,.03,.004,iron,0,.282,-.893);
 const guard=ring(g,.066,.012,dark,0,.035,.19,0,Math.PI/2,0,16);guard.scale.set(.86,1.3,1);
 g.userData.muzzle=[0,.212,-.985];g.userData.grips=[[-.10,.10,-.44],[.10,.083,.30]];return g;
}
function buildWeaponModel(kind){
 if(kind==='rifle')return alfredoRifle();
 if(kind==='cannon')return narekMortar();
 if(kind==='shotgun')return glebDoubleBarrel();
 return detailedWeapon(kind);
}


function makeProp(id){if(!propTemplates[id]){let g=buildPropModel(id);if(id==='bag'||id==='mirror'||id==='rocket'||id==='med')batchMovingGroups(g);else mergeGeometryUnder(g,true);propTemplates[id]=g}return duplicateTemplate(propTemplates[id])}
function makeWeapon(kind){if(!weaponTemplates[kind]){let g=buildWeaponModel(kind);if(kind==='rifle')batchMovingGroups(g);else mergeGeometryUnder(g,true);weaponTemplates[kind]=g}return duplicateTemplate(weaponTemplates[kind])}

// View rig: the same three-dimensional model is picked up into a camera-space grip.
function uprightAim(from,direction,t=1){
 const d=direction.clone().normalize(),e=new T.Euler().setFromQuaternion(from,'YXZ');
 const yaw=Math.atan2(-d.x,-d.z),pitch=Math.asin(T.MathUtils.clamp(d.y,-1,1));
 const delta=Math.atan2(Math.sin(yaw-e.y),Math.cos(yaw-e.y));
 return new T.Quaternion().setFromEuler(new T.Euler(T.MathUtils.lerp(e.x,pitch,t),e.y+delta*t,e.z*(1-t),'YXZ'));
}
let enemyAim=null;
function clearEnemyAim(){
 if(!enemyAim)return;
 if(enemyAim.launcher)enemyAim.launcher.parent?.remove(enemyAim.launcher);
 restoreArm(leftArm,enemyAim.l);restoreArm(rightArm,enemyAim.r);
 if(enemyAim.launcher&&!opponentFallen&&opponent)opponent.position.y=1.10;
 if(weapon)weapon.visible=true;enemyAim=null;
}
function prepareEnemyShot(target,rocket=false){
 clearEnemyAim();enemyAim={start:performance.now(),target,l:captureArm(leftArm),r:captureArm(rightArm)};
 if(rocket){enemyAim.launcher=makeLauncher();effectGroup.add(enemyAim.launcher);enemyAim.launcher.visible=false;}
}
// The hand's +Z axis points from wrist to fingertips. Build a stable grip basis
// in torso space; do not twist the wrist with a lookAt quaternion.
function poseWeaponHand(arm,base,side,model,socket,amount,grip=.88){
 const palm=torso.worldToLocal(model.localToWorld(new T.Vector3(...socket)));
 const restQ=base.a.clone().multiply(base.elbow).multiply(base.h);
 const shoulder=base.p,forward=palm.clone().sub(shoulder).normalize();
 // Fingers reach the grip from the shoulder; palm faces the prop, not the camera.
 const inward=torso.worldToLocal(model.localToWorld(new T.Vector3(0,socket[1]+.045,socket[2]))).sub(palm);
 const up=inward.negate().addScaledVector(forward,-inward.dot(forward)).normalize();
 if(up.lengthSq()<.0001)up.set(0,1,0).addScaledVector(forward,-forward.y).normalize();
 const across=up.clone().cross(forward).normalize();up.copy(forward).cross(across).normalize();
 const handQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across,up,forward));
 const restW=arm.elbow.position.clone().applyQuaternion(base.a).add(base.p).add(arm.h.position.clone().applyQuaternion(base.elbow).applyQuaternion(base.a));
 const wrist=palm.clone().addScaledVector(forward,-.083);
 solveClapArm(arm,base,side,restW.lerp(wrist,amount),1,restQ.slerp(handQ,amount),grip*amount);
}
function tickRocketAim(a,now){
 const elapsed=now-a.start,up=ease01(0,320,elapsed),draw=ease01(190,550,elapsed),aim=ease01(590,1030,elapsed),back=shotAnim?ease01(440,940,now-shotAnim.start):0,blend=up*(1-back);
 if(!opponentFallen&&transitionAnim?.type!=='fall')opponent.position.y=1.10+.42*blend;
 torso.updateWorldMatrix(true,true);
 // Raise the prop upright outside the right shoulder, sweep it around the
 // side, then rotate it only once it is in clear space in front of the chest.
 const sideBack=new T.Vector3(.73,.35,-.32),sideFront=new T.Vector3(.73,.51,.86);
 const front=a.target==='p'?new T.Vector3(.10,.48,.88):new T.Vector3(.18,.37,1.10);
 const travel=sideBack.clone().lerp(sideFront,draw).lerp(front,aim);
 if(back>0){const retreat=ease01(0,.55,back),stow=ease01(.55,1,back);travel.copy(front).lerp(sideFront,retreat).lerp(sideBack,stow)}
 const pos=torso.localToWorld(travel),destination=a.target==='p'?camera.position.clone():headPivot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.18,.04));
 const direction=destination.sub(pos).normalize(),model=a.launcher;
 const vertical=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0)),turn=aim*(1-ease01(0,.55,back));
 model.scale.setScalar(.78);model.position.copy(pos);model.quaternion.copy(vertical).slerp(uprightAim(vertical,direction,1),turn);
 if(shotAnim?.live===1)model.position.addScaledVector(direction,-.06*Math.exp(-Math.max(0,now-shotAnim.start)/100));
 model.visible=elapsed>190&&back<.96;weapon.visible=back>.96||elapsed<190;
 model.updateWorldMatrix(true,true);
 const grasp=ease01(0,190,elapsed)*(1-ease01(.94,1,back));
 poseWeaponHand(rightArm,a.r,1,model,[a.target==='p'?-.08:.08,-.13,a.target==='p'?.14:-.16],grasp);
 if(a.target==='p')poseWeaponHand(leftArm,a.l,-1,model,[.08,-.08,.055],grasp*turn);
 else restoreArm(leftArm,a.l);
}
function tickEnemyAim(now){
 if(!enemyAim||!weapon||!leftArm||!rightArm)return;
 const a=enemyAim;if(a.launcher){tickRocketAim(a,now);return}const elapsed=now-a.start,up=T.MathUtils.smoothstep(elapsed,0,480),back=shotAnim?1-T.MathUtils.smoothstep(now-shotAnim.start,420,940):1,t=up*back;
 const recoil=shotAnim?Math.exp(-(now-shotAnim.start)/100)*(shotAnim.live===1?.092:0):0,home=new T.Vector3(0,weaponHomeY,0),pos=new T.Vector3(.08,1.74,-1.14);
 const gleb=opponent?.userData.character==='gleb';
 if(a.target==='e')pos.set(gleb?.25:.13,gleb?1.77:1.68,gleb?-.89:-1.03);
 else if(gleb)pos.set(.10,1.74,-1.17);
 weapon.position.copy(home).lerp(pos,t);
 const destination=a.target==='p'?camera.position.clone():headPivot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.22,.02));
 const direction=destination.sub(pos).normalize();
 weapon.quaternion.copy(uprightAim(new T.Quaternion().setFromEuler(new T.Euler(0,-.12,0)),direction,t));
 weapon.position.addScaledVector(direction,-recoil);
 weapon.updateWorldMatrix(true,true);torso.updateWorldMatrix(true,true);
 // Hands reach actual solid model locations; both follow the weapon as it moves.
 if(gleb){
  if(a.target==='e'){
   poseWeaponHand(rightArm,a.r,1,weapon,[.105,.075,-.12],t);
   restoreArm(leftArm,a.l);
  }else{
   poseWeaponHand(rightArm,a.r,1,weapon,[-.105,.075,.19],t);
   poseWeaponHand(leftArm,a.l,-1,weapon,[.105,.08,-.19],t);
  }
  return;
 }
 const points=weapon.userData.grips||[[-.15,.22,-.12],[.15,.18,.26]];
 const grips=points.map(pt=>torso.worldToLocal(weapon.localToWorld(new T.Vector3(...pt))));
 // The actor faces the camera; use the opposite hand assignment when the weapon faces the player.
 for(let [arm,base,side,i] of [[leftArm,a.l,-1,a.target==='p'?1:0],[rightArm,a.r,1,a.target==='p'?0:1]]){
  const grip=grips[i],wrist=grip.clone().add(new T.Vector3(side*.065,-.045,0));
  solveClapArm(arm,base,side,wrist,t);
  torso.updateWorldMatrix(true,true);
  // Palm follows the grip rather than retaining the unrelated clapping rotation.
  if(t>.001){let d=grip.clone().sub(torso.worldToLocal(arm.h.getWorldPosition(new T.Vector3())));
   if(d.lengthSq()>.00001){let targetQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),d.negate(),new T.Vector3(0,1,0)));
    let q=arm.a.quaternion.clone().multiply(arm.elbow.quaternion).invert().multiply(targetQ);
    arm.h.quaternion.slerp(q,t);
   }
  }
 }
}
let viewRig=null,held=null,lookYaw=0,lookPitch=0,drag=null,viewKeys=new Set();
function resetLook(){lookYaw=lookPitch=0;if(drag){try{$('viewport').releasePointerCapture(drag.id)}catch{}drag=null}}
function changeLook(x,y){lookYaw=T.MathUtils.clamp(lookYaw-x*.005,-1.24,1.24);lookPitch=T.MathUtils.clamp(lookPitch-y*.004,-.70,.57)}
function setupLook(){let el=$('viewport');el.style.cursor='grab';
 el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('pointerdown',e=>{if(secretFlow){secretPickBolt(e);return}if(mode!=='play'||secretFlow||horror||prologue||transitionAnim)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:e.button===2};try{el.setPointerCapture(e.pointerId)}catch{}});
 el.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;if(drag.moved){changeLook(dx,dy);$('hoverlabel').hidden=true;el.style.cursor='grabbing';return}}pickMove(e)});
 el.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;let moved=drag.moved;drag=null;try{el.releasePointerCapture(e.pointerId)}catch{}if(!moved)pickClick(e);el.style.cursor='grab'});
 el.addEventListener('pointercancel',()=>{drag=null;el.style.cursor='grab'});el.addEventListener('pointerleave',()=>{if(!drag){hoverObject=null;$('hoverlabel').hidden=true}});
 window.addEventListener('keydown',e=>{if(mode!=='play'||secretFlow||horror||prologue||transitionAnim||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();changeLook(e.key==='ArrowLeft'?-18:e.key==='ArrowRight'?18:0,e.key==='ArrowUp'?-18:e.key==='ArrowDown'?18:0)}if(e.key.toLowerCase()==='r')resetLook()});
}
function setupViewRig(){viewRig=group(camera);let light=new T.PointLight(0xffdfbc,.36,2,1.5);light.position.set(-.3,.42,-.22);viewRig.add(light);}
function modelInGrip(type,id,source,side='p',index=-1){
 if(!viewRig||!camera)return;
 dropHeld(true);let rig=group(viewRig),obj=type==='weapon'?(id==='launcher'?makeLauncher():makeWeapon(id)):(isNarekSeat(s,side)?makeArenaCard(id):id==='leyla'?leylaTag():makeProp(id));obj.updateMatrixWorld(true);let b=new T.Box3().setFromObject(obj),dim=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());obj.position.sub(center);let scale=type==='weapon'?.67/Math.max(dim.x,dim.z):(id==='plate'?.38:id==='mirror'||id==='med'?.31:.24)/Math.max(dim.x,dim.y,dim.z);obj.scale.multiplyScalar(scale);obj.position.multiplyScalar(scale);rig.add(obj);
 let skin=smoothMat(0xb58062,.83),sleeve=mat(0x28272a,.97,0,'wall'),hand=makeHand(skin,1,.92);hand.scale.setScalar(.78);hand.position.set(.107,-.038,.105);hand.rotation.set(.12,Math.PI+.25,-.40);rig.add(hand);
 let lhand=null;if(type==='weapon'||id==='mirror'||id==='med'||id==='plate'){lhand=makeHand(skin,-1,.87);lhand.scale.setScalar(.68);lhand.position.set(-.095,-.06,-.10);lhand.rotation.set(.1,Math.PI-.35,.4);rig.add(lhand);}
 if(type==='item'){hand.position.set(.065,-.058,.09);hand.rotation.set(-.4,Math.PI+.50,-.5)}
 if(type==='weapon'&&obj.userData.grips){for(let [h,i] of [[lhand,0],[hand,1]]){h.position.copy(new T.Vector3(...obj.userData.grips[i]).multiply(obj.scale).add(obj.position));h.position.x+=i===0?-.025:.018;h.position.y-=.022;h.scale.setScalar(.68)}}
 let armGroup=group(viewRig),arms=[];for(let [h,side] of [[hand,1],[lhand,-1]])if(h){
  let upper=cyl(armGroup,.083,.101,.43,sleeve,0,0,0,0,0,0,12),a=cyl(armGroup,.065,.084,.44,sleeve,0,0,0,0,0,0,12),c=cyl(armGroup,.069,.069,.045,mat(0x343135,.97,0,'wall'),0,0,0,0,0,0,12);
  arms.push({h,side,upper,a,c,shoulder:new T.Vector3(side*.31,-.50,-.13)});
 }
 armGroup.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 rig.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 camera.updateMatrixWorld(true);let start=source?camera.worldToLocal(new T.Box3().setFromObject(source).getCenter(new T.Vector3())):new T.Vector3(.05,-.65,-1.25);start=reachablePickup(start);
 let end=type==='weapon'?new T.Vector3(.23,-.27,-.78):new T.Vector3(.18,-.16,-.59);
 let rot=type==='weapon'?new T.Euler(.03,-.20,-.11):new T.Euler(.8,-.35,.20);
 if(id==='lens'){rot.set(Math.PI*.5,-.05,.05);hand.scale.setScalar(.60);hand.position.set(.085,-.020,.105);hand.rotation.set(-.10,-Math.PI/2,.12)}
 if(id==='vape'){rot.set(Math.PI/2,-.12,.08);end.set(.21,-.19,-.59);hand.scale.setScalar(.72);hand.position.set(.058,-.044,.065);hand.rotation.set(.04,Math.PI+.20,Math.PI-.25);setHandGrip(hand,.56);}
 if(id==='plate'){rot.set(Math.PI*.5,0,0);end.set(0,-.23,-.72);hand.position.set(.165,-.035,.035);lhand.position.set(-.165,-.035,.035);hand.scale.setScalar(.67);lhand.scale.setScalar(.67);hand.rotation.set(.16,Math.PI+.2,-.25);lhand.rotation.set(.16,Math.PI-.2,.25)}
 if(id==='med'){rot.set(.10,.02,-.06);end.set(.02,-.18,-.71);hand.scale.setScalar(.68);lhand.scale.setScalar(.68);lhand.position.set(-.12,-.07,.05);lhand.rotation.set(.15,Math.PI-.3,.4)}
 if(id==='mirror'){rot.set(-.12,-.08,.04);end.set(.22,-.15,-.58);hand.scale.setScalar(.68);hand.position.set(.10,-.065,.044);hand.rotation.set(.04,Math.PI+.20,-.28);lhand.scale.setScalar(.64);lhand.position.set(-.14,-.17,.08);lhand.rotation.set(.05,Math.PI-.3,.38)}
 rig.position.copy(start);rig.rotation.copy(rot);rig.scale.setScalar(.62);
 held={rig,obj,hand,lhand,arms,armGroup,type,id,side,index,source,start,end,rot,started:performance.now(),phase:'pick',grips:arms.map(a=>({h:a.h,pos:a.h.position.clone(),q:a.h.quaternion.clone(),side:a.side})),selfBlend:0};if(source)source.visible=false;updateViewArms(held);
}
function holdWeapon(){if(held?.type==='weapon'&&held.phase!=='return')return;modelInGrip('weapon',s?.actor.p.boostId==='rocket'?'launcher':weaponKind,weapon)}
function holdItem(index){if(isNarekSeat(s,'p'))return;let source=itemModels.find(o=>o.userData.interaction.side==='p'&&o.userData.interaction.index===index);if(source)modelInGrip('item',source.userData.interaction.id,source,'p',index)}
function dropHeld(immediate=false){if(!held)return;if(immediate){held.phoneThrown?.parent?.remove(held.phoneThrown);disposeVideoLCD(held.video);if(held.source)held.source.visible=true;viewRig?.remove(held.rig);viewRig?.remove(held.armGroup);held=null;return}held.phase='return';held.started=performance.now();held.start=held.rig.position.clone()}
function useHeld(id){if(!held||held.id!==id)return;
 if(id==='vape'){held.phase='phone-call';held.started=performance.now();held.start=held.rig.position.clone();held.rig.scale.setScalar(1);held.phoneConfirmedAt=null;setPhoneScreen(held.obj,'dial');return;}
 if(id==='mirror'){held.phase='video-scan';held.started=performance.now();held.start=held.rig.position.clone();held.rig.scale.setScalar(1);held.video=createVideoLCD(held.obj);held.videoDuration=FX_MS.mirror;return;}
 held.phase='use';held.started=performance.now();held.start=held.rig.position.clone();held.startScale=held.rig.scale.x;
 let fxg=group(held.rig);held.detail=fxg;
 if(id==='lens'){/* The confirmed reveal is rendered once, directly from the rules result. */}
 else if(id==='med'){/* The medical kit already contains the hinged lid and roll. */}
 else if(id==='power'){box(fxg,.07,.028,.045,glow(0xa65231,.7),0,.12,.02)}
 else if(id==='token'){held.token=fxShell(fxg,null);held.token.scale.setScalar(.60);held.token.position.set(0,.13,-.055)}else if(id==='cuffs'){/* physical cuffs remain visible on wrists after use */}
 fxg.visible=false;
}
function aimHeld(target){if(held?.type==='weapon'){held.phase='aim';held.started=performance.now();held.start=held.rig.position.clone();held.target=target;held.fromQ=held.rig.quaternion.clone();held.selfBlend=0}}
function recoilHeld(live=true){if(held){held.phase='fire';held.live=live;held.started=performance.now();held.start=held.rig.position.clone()}}
function updateHeld(now){if(!held)return;let h=held,dt=(now-h.started),cl=T.MathUtils.clamp,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
 if(h.phase==='pick'){let t=sm(dt/(h.type==='item'?620:410));h.rig.position.copy(h.start).lerp(h.end,t);h.rig.position.y+=.07*Math.sin(Math.PI*t);h.rig.rotation.set(h.rot.x+.40*(1-t),h.rot.y-.35*(1-t),h.rot.z+.12*(1-t));h.rig.scale.setScalar(.65+.35*t);if(t>=1)h.phase='hold'}
 else if(h.phase==='hold'){h.rig.position.copy(h.end);if(settings.motion)h.rig.position.y+=Math.sin(animTime*2)*.003}
 else if(h.phase==='return'){let t=sm(dt/(h.type==='item'?450:260)),dest=h.source?camera.worldToLocal(new T.Box3().setFromObject(h.source).getCenter(new T.Vector3())):new T.Vector3(.1,-.6,-1.2);h.rig.position.copy(h.start).lerp(reachablePickup(dest),t);h.rig.scale.setScalar(1-.38*t);if(t>=1)dropHeld(true)}
 else if(h.phase==='phone-call'){
  const ready=sm(dt/560),toEar=sm((dt-280)/590),elapsed=h.phoneConfirmedAt==null?0:Math.max(0,now-h.phoneConfirmedAt-(h.phoneIntroOffset||0));
  const windup=sm((elapsed-PHONE_THROW_START)/(PHONE_THROW_RELEASE-PHONE_THROW_START)),flight=cl((elapsed-PHONE_THROW_RELEASE)/(PHONE_REPLY_MS-PHONE_THROW_RELEASE),0,1);
  const look=new T.Vector3(.20,-.13,-.54),ear=new T.Vector3(.34,-.065,-.38),launch=new T.Vector3(.38,.09,-.32);
  h.rig.position.copy(h.start).lerp(look,ready).lerp(ear,toEar).lerp(launch,windup);
  h.rig.quaternion.setFromEuler(h.rot).slerp(new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,-Math.PI/2+.23,-.14,'YXZ')),toEar);
  h.rig.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(-.38*windup,.20*windup,.2*windup)));
  if(flight>0){
   if(!h.phoneThrown){
    viewRig.updateWorldMatrix(true,true);viewRig.attach(h.obj);h.phoneThrown=h.obj;h.throwOrigin=h.obj.position.clone();h.throwQ=h.obj.quaternion.clone();setPhoneScreen(h.obj,'idle');
   }
   h.phoneThrown.position.copy(h.throwOrigin).add(new T.Vector3(.35*flight,.42*flight-1.10*flight*flight,.85*flight));
   h.phoneThrown.quaternion.copy(h.throwQ).multiply(new T.Quaternion().setFromEuler(new T.Euler(3.8*flight,1.4*flight,-5.7*flight)));
   h.rig.position.lerp(new T.Vector3(.33,-.74,-.30),sm(flight/.85));setHandGrip(h.hand,.56*(1-sm(flight/.2)));
  }
  if(h.phoneConfirmedAt!=null&&elapsed>=PHONE_REPLY_MS){dropHeld(true);return}
 }
 else if(h.phase==='video-scan'){
  const ready=sm(dt/600),opening=sm((dt-180)/470),nowResult=h.video?.confirmedAt,elapsed=nowResult==null?0:Math.max(0,now-nowResult),closing=nowResult==null?0:sm((elapsed-(h.videoDuration-420))/420);
  const position=new T.Vector3(.18,-.075,-.52),low=new T.Vector3(.26,-.37,-.63);
  h.rig.position.copy(h.start).lerp(position,ready).lerp(low,closing);
  const aimTarget=weapon?camera.worldToLocal(weapon.localToWorld(new T.Vector3(0,.14,0))):new T.Vector3(0,-.4,-3);
  const initialQ=new T.Quaternion().setFromEuler(h.rot);h.rig.quaternion.copy(uprightAim(initialQ,aimTarget.sub(h.rig.position),ready*(1-closing)));
  videoHinge(h.obj,opening*(1-closing));
  // Left hand flips the LCD open, then settles below the display; wrists remain fixed length.
  const reach=sm((dt-100)/230)*(1-sm((dt-530)/300));
  h.lhand.position.set(-.14-.045*reach,-.17+.16*reach,.08-.09*reach);
  drawVideoLCD(h.video,dt,nowResult!=null&&elapsed>=180);if(nowResult!=null&&elapsed>=h.videoDuration){dropHeld(true);return;}
 }
 else if(h.phase==='use'&&h.id==='plate'){
  const total=itemCommitMs('p','plate'),t=cl(dt/total,0,1),lift=sm(t/.30),fit=sm((t-.49)/.48),spread=sm((t-.29)/.20)*(1-sm((t-.70)/.25));
  h.rig.position.copy(h.start).lerp(new T.Vector3(0,-.16,-.68),lift).lerp(new T.Vector3(0,-.54,-.27),fit);
  h.rig.rotation.set(Math.PI*.5+.20*spread-.28*fit,0,.08*spread);h.rig.scale.setScalar((h.startScale||1)+(1-(h.startScale||1))*lift);
  h.hand.position.set(.16+.025*spread,-.035,.04);h.lhand.position.set(-.16-.025*spread,-.035,.04);setHandGrip(h.hand,.70-.18*spread);setHandGrip(h.lhand,.70-.18*spread);
  if(dt>=total){dropHeld(true);return}
 }
 else if(h.phase==='use'&&h.id==='med'){
  const e=medEnvelope(dt),roll=poseMedKit(h.obj,dt),focus=new T.Vector3(.025,-.19,-.68);
  h.rig.position.copy(h.start).lerp(focus,e.pickup).lerp(new T.Vector3(.12,-.69,-.61),e.lower);
  h.rig.rotation.set(.09-.16*e.use,.08,-.13*e.use);h.rig.scale.setScalar((h.startScale||1)+(1-(h.startScale||1))*e.pickup);
  h.rig.updateWorldMatrix(true,true);
  h.lhand.position.set(-.13,-.09,.055);h.lhand.rotation.set(.12,Math.PI-.25,.36);
  const grab=h.rig.worldToLocal(roll.getWorldPosition(new T.Vector3())),move=sm((dt-950)/470)*(1-sm((dt-3100)/400));
  h.hand.position.set(.105,-.055,.084).lerp(grab.add(new T.Vector3(.04,-.045,.03)),move);
  h.hand.rotation.set(-.18,Math.PI+.25,-.40+.40*move);setHandGrip(h.hand,.75-.30*move);
  if(dt>=MED_ACTION_MS){dropHeld(true);return}
 }
 else if(h.phase==='use'){let total=itemCommitMs('p',h.id),t=cl(dt/total,0,1),v=sm(t/.30)*(1-sm((t-.72)/.28));h.rig.position.copy(h.start).lerp(h.end,sm(t/.18));h.rig.position.y+=.18*v;h.rig.position.x-=.19*v;h.rig.position.z+=.15*v;h.rig.scale.setScalar((h.startScale||1)+(1-(h.startScale||1))*sm(t/.25));h.rig.position.y-=.50*sm((t-.78)/.22);h.rig.rotation.set(h.rot.x+.35*v,h.rot.y+.35*v,h.rot.z-.4*v);if(h.id==='lens'){h.rig.position.set(.20-.20*v,-.13+.14*v,-.65+.24*v);h.rig.rotation.set(Math.PI/2,0,0)}else if(h.id==='med'){h.rig.rotation.set(.22,-.12,-.16);h.rig.position.y+=.05*v}else if(h.id==='cuffs'){h.rig.position.set(.06,-.16+.12*v,-.65-.19*v);h.rig.rotation.set(.55*v,0,-.40*v)}else if(h.id==='power'){h.rig.rotation.x-=.8*v;h.rig.position.z-=.16*v}else if(h.id==='token'){h.rig.rotation.z+=.9*v;h.rig.position.z-=.21*v;h.rig.position.x-=.08*v}else if(h.id==='plate'){h.rig.rotation.set(.15,0,0);h.rig.position.set(.05,-.27-.18*v,-.65+.19*v)}
 if(h.detail){h.detail.visible=t>.20&&t<.84;if(h.bandageTail){let u=sm((dt-260)/370);h.bandageTail.scale.z=.25+u*.85;h.bandageTail.position.z=.07+.085*u;h.bandage.rotation.z=3*u;}if(h.token&&h.id==='token'){h.token.position.x=.17*cl((dt-260)/400,0,1);h.token.position.y=.12*Math.sin(Math.PI*cl((dt-260)/400,0,1));h.token.rotation.z=dt*.005}}
 if(dt>=total){dropHeld(true)}}
 else if(h.phase==='aim'||h.phase==='fire'){
  let t=h.phase==='fire'?1:sm(dt/330),self=h.target==='p',end=self?new T.Vector3(.24,-.27,-.76):new T.Vector3(.12,-.22,-.78);
  h.rig.position.copy(h.start).lerp(end,t);
  let dest=self?new T.Vector3(0,0,0):camera.worldToLocal(headPivot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.20,.09)));
  let dir=dest.sub(end).normalize();
  h.rig.quaternion.copy(uprightAim(h.fromQ,dir,t));h.selfBlend=self?t:0;h.aimComplete=t>=1;h.rig.scale.setScalar(1);
  if(h.phase==='fire'){let k=Math.exp(-dt/105);h.rig.position.addScaledVector(dir,-(h.live===1?.115:0)*k);h.rig.rotateX(-(h.live===1?.11:0)*k);if(dt>=650)dropHeld(false)}
 }
 if(held===h&&h.arms){if(h.phase==='return')h.selfBlend*=1-sm(dt/(h.type==='item'?450:260));updateViewArms(h);}
}
function reachablePickup(v){return v.clone().clamp(new T.Vector3(-.34,-.51,-.85),new T.Vector3(.34,-.13,-.52))}
function poseSelfHands(h){
 if(!h.grips||h.type!=='weapon')return;
 const t=h.selfBlend||0,qInv=h.rig.quaternion.clone().invert();
 for(let b of h.grips){
  b.h.position.copy(b.pos);b.h.quaternion.copy(b.q);setHandGrip(b.h,b.side===1?.92:.87);
  if(!t)continue;
  // Right hand grips the side facing its shoulder; the support hand releases and lowers.
  let p=b.side===1?b.pos.clone():new T.Vector3(-.34,-.68,-.38).sub(h.rig.position).applyQuaternion(qInv).divideScalar(h.rig.scale.x);
  if(b.side===1)p.x=-Math.abs(b.pos.x)-.025;
  b.h.position.lerp(p,t);setHandGrip(b.h,b.side===1?.92:.87*(1-t));
  let neutral=h.fromQ.clone().multiply(b.q),natural=new T.Quaternion().setFromEuler(new T.Euler(b.side===1?-.10:.12,b.side===1?Math.PI+.25:Math.PI-.45,b.side===1?-.32:.20));
  b.h.quaternion.copy(qInv.clone().multiply(neutral.slerp(natural,t)));
 }
}
function updateViewArms(h){
 // Fixed-length two-bone sleeve geometry in camera coordinates. No scaling along the arm.
 const U=.43,F=.44,max=U+F-.009;
 const wristOf=arm=>viewRig.worldToLocal(arm.h.localToWorld(new T.Vector3(0,0,-.055)));
 // A small grip correction keeps both wrists in range even during item animations.
 for(let pass=0;pass<6;pass++){
  poseSelfHands(h);h.rig.updateWorldMatrix(true,true);
  let move=new T.Vector3(),n=0;
  for(let arm of h.arms){let w=wristOf(arm),d=w.sub(arm.shoulder),l=d.length();if(l>max){move.addScaledVector(d,(max-l)/l);n++}}
  if(!n)break;h.rig.position.addScaledVector(move,1/n);
 }
 // If an aim grip moved, rebuild the final orientation using the corrected origin.
 if(h.phase==='aim'&&h.aimComplete){
  const dest=h.target==='p'?new T.Vector3():camera.worldToLocal(headPivot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.20,.09)));
  h.rig.quaternion.copy(uprightAim(h.fromQ,dest.sub(h.rig.position),1));
 }
 poseSelfHands(h);h.rig.updateWorldMatrix(true,true);
 for(let arm of h.arms){
  let {shoulder,side,upper,a,c}=arm,w=wristOf(arm),d=w.clone().sub(shoulder),l=T.MathUtils.clamp(d.length(),.018,max),dir=d.normalize();
  const along=(U*U-F*F+l*l)/(2*l),height=Math.sqrt(Math.max(0,U*U-along*along));
  const pole=new T.Vector3(side*.7,-1,.12);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  const elbow=shoulder.clone().addScaledVector(dir,along).addScaledVector(pole,height);
  const end=shoulder.clone().addScaledVector(dir,l);
  const sleeve=(m,p,q)=>{m.position.copy(p).lerp(q,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize());};
  sleeve(upper,shoulder,elbow);sleeve(a,elbow,end);
  c.position.copy(end).addScaledVector(elbow.clone().sub(end).normalize(),.018);c.quaternion.copy(a.quaternion);
 }
}
function readyToShoot(){return active()&&armed&&held?.type==='weapon'&&held.phase!=='return'}

const game=$('game'),panel=$('panel'),overlay=$('overlay');
const defaults={master:.50,music:.30,effects:.75,voices:.80,quality:'medium',brightness:1.04,motion:true,grain:true,tooltip:true,shortcuts:false};
let settings={...defaults};try{Object.assign(settings,JSON.parse(localStorage.getItem('141-v4-settings')||'{}'))}catch{}
let s=null,busy=false,armed=false,selected=-1,epoch=0,mode='menu',hard=false,demo=false,returnPage='menu',checkpoint=null,menuPaused=false;
try{checkpoint=JSON.parse(localStorage.getItem('141-v4-checkpoint')||'null')}catch{}
let online=null,campaignCleared=[];
try{campaignCleared=JSON.parse(localStorage.getItem('141-cleared')||'[]');if(!Array.isArray(campaignCleared))campaignCleared=[];if(checkpoint)for(let i=0;i<checkpoint.stage;i++)if(!campaignCleared.includes(i))campaignCleared.push(i)}catch{}
function markCleared(){if(demo||s?.online||campaignCleared.includes(s.stage))return;campaignCleared.push(s.stage);try{localStorage.setItem('141-cleared',JSON.stringify(campaignCleared))}catch{}}
function lensAllowance(state,ready){
 if(!state||state.winner||state.turn!=='p'||!state.actor.p.usedLens||state.actor.p.usedItem)return '';
 return ready?'ПОСЛЕ ЛУПЫ · ЕЩЁ 1 ПРЕДМЕТ':'ПОСЛЕ АНИМАЦИИ · ЕЩЁ 1 ПРЕДМЕТ';
}
function itemUnavailable(i){if(isFrozen(s,'p',i))return 'Предмет заморожен до конца хода.';if(!s?.actor.p.inv[i])return 'Предмет отсутствует.';if(s.actor.p.usedItem)return 'Лимит предметов на этот ход исчерпан.';if(s.actor.p.inv[i]==='lens'&&s.actor.p.usedLens)return 'Лупа уже использована в этот ход.';let d=ITEMS[s.actor.p.inv[i]];if(d.kind==='heal'&&s.actor.p.hp>=s.actor.p.max)return 'Здоровье уже полное. Аптечка не расходуется.';if(d.kind==='steal'&&s.actor.e.inv.length<2)return 'Последний предмет соперника защищён.';return 'Сейчас недоступен.'}

let musicCtx=null,musicDucked=false,streamSpeaking=false;
const playlist=createPlaylist({storage:localStorage,change:updateMusicControls});
const MUSIC_LABELS={sequence:'По порядку',repeat:'Повтор одного трека',shuffle:'Перемешать'};
function musicLevel(){return endingSilence?0:voiceMusicVolume(settings.master,settings.music,musicDucked||streamSpeaking)}
function applyMusicLevel(){playlist.setVolume(musicLevel())}
function musicMarkup(){return '<div class="music-controls" data-music-controls><button type="button" data-music="prev" title="Предыдущий трек" aria-label="Предыдущий трек">⏮</button><button type="button" data-music="toggle" title="Воспроизвести" aria-label="Воспроизвести">▶</button><button type="button" data-music="next" title="Следующий трек" aria-label="Следующий трек">⏭</button><button type="button" data-music="options" title="Режим музыки" aria-label="Режим музыки" aria-expanded="false">⋯</button><div class="music-popover" hidden><div class="music-track"></div>'+MUSIC_MODES.map(m=>'<button type="button" data-music-mode="'+m+'" aria-pressed="false">'+MUSIC_LABELS[m]+'</button>').join('')+'</div></div>'}
function updateMusicControls(state=playlist.state()){
 for(const root of document.querySelectorAll('[data-music-controls]')){
  let b=root.querySelector('[data-music="toggle"]'),label=state.playing?'Пауза':'Воспроизвести';b.textContent=state.playing?'Ⅱ':'▶';b.title=label;b.setAttribute('aria-label',label);
  root.querySelector('.music-track').textContent=state.title+(state.failed?' · нажмите ▶ для повтора':'');
  for(const opt of root.querySelectorAll('[data-music-mode]'))opt.setAttribute('aria-pressed',String(opt.dataset.musicMode===state.mode));
 }
}
function closeMusicMenus(){for(const root of document.querySelectorAll('[data-music-controls]')){root.querySelector('.music-popover').hidden=true;root.querySelector('[data-music="options"]').setAttribute('aria-expanded','false')}}
for(const mount of document.querySelectorAll('[data-music-mount]'))mount.innerHTML=musicMarkup();
document.addEventListener('click',e=>{
 const root=e.target.closest('[data-music-controls]');if(!root){closeMusicMenus();return}
 const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.musicMode){playlist.setMode(btn.dataset.musicMode);closeMusicMenus();return}
 const action=btn.dataset.music;
 if(action==='options'){const pop=root.querySelector('.music-popover'),open=pop.hidden;closeMusicMenus();pop.hidden=!open;btn.setAttribute('aria-expanded',String(open))}
 else if(action==='toggle'){void playlist.toggle();ensureMusicContext()}
 else if(action==='next')playlist.next();else if(action==='prev')playlist.prev();
});
updateMusicControls();
const sounds={};for(let id of Object.keys(ASSETS.audio)){if(ASSETS.audio[id]){let a=new Audio(ASSETS.audio[id]);a.preload='auto';sounds[id]=a;}}
let characterSpeaking=false,phoneSpeaking=false;
const voiceGate=createVoiceGate();
const voices=createVoicePlayer(undefined,speaking=>{musicDucked=speaking;characterSpeaking=speaking;voiceGate.set('character',speaking);musicDucked=characterSpeaking||phoneSpeaking;applyMusicLevel()});
const phoneSpeaker=createPhoneSpeaker(undefined,speaking=>{phoneSpeaking=speaking;voiceGate.set('phone',speaking);musicDucked=characterSpeaking||phoneSpeaking;applyMusicLevel()});
function speakPhone(side,r){if(r?.id!=='vape'||side==='p'&&!inspectionProof(s,r))return;phoneSpeaker.setVolume(settings.master*settings.voices);phoneSpeaker.play(phoneCallText(side,r),!!phoneIntroOffset(side));voices.stop();}
function seatCharacterCue(state,event,side,result,rng=Math.random){
 if(!state||!['p','e'].includes(side))return null;
 const char=side==='p'?state.localChar:state.stage;
 if(!CHAR[char])return null;
 const mirror=v=>v==null?v:side==='p'?other(v):v;
 const view={stage:char,winner:mirror(state.winner),online:false};
 const r=result?{...result,actor:mirror(result.actor),target:mirror(result.target),winner:mirror(result.winner)}:undefined;
 return characterVoiceCue(view,event,'e',null,r,rng);
}
function playSeatCharacter(event,side,result){
 const cue=seatCharacterCue(s,event,side,result);if(!cue)return false;
 voices.setVolume(settings.master*settings.voices);phoneSpeaker.reset();if(event==='outcome')voices.reset();return voices.play(cue);
}
async function playSeatOutcomes(current,order=['e','p']){
 for(const side of order){if(!current())return;playSeatCharacter('outcome',side);await waitGameplay()}
}
function playCharacterVoice(event,side,id,result){const cue=characterVoiceCue(s,event,side,id,result);if(cue&&cue!=='rostik-phone'){voices.setVolume(settings.master*settings.voices);voices.play(cue);phoneSpeaker.reset();if(voiceGate.busy&&mode==='play'&&!s.winner)$('turn').textContent='РЕПЛИКА…'}}
function volumes(){prologue?.narration?.setVolume(settings.master*settings.voices);voices.setVolume(settings.master*settings.voices);phoneSpeaker.setVolume(settings.master*settings.voices);applyMusicLevel();for(let a of Object.values(sounds))a.volume=settings.master*settings.effects}
function ensureMusicContext(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&!musicCtx)musicCtx=new AC();if(musicCtx?.state==='suspended')void musicCtx.resume().catch(()=>{})}catch{}}
function startMusic(){applyMusicLevel();void playlist.play();ensureMusicContext()}
function shotSoundKey(id,kind,rocket=false){if(id!=='shot'||rocket)return id;return {cannon:'shot-mortar',rifle:'shot-rifle',sniper:'shot-sniper'}[kind]||id}
function sound(id,rocket=false,generic=false){if(!settings.effects||!settings.master)return;let key=generic?id:shotSoundKey(id,weaponKind,rocket),a=sounds[key]||sounds[id];if(a)try{a.currentTime=0;a.playbackRate=rocket&&id==='shot'?.56:1;a.volume=settings.master*settings.effects;a.play().catch(()=>{})}catch{}}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-music-controls]'))startMusic()},{once:true});
document.addEventListener('visibilitychange',()=>{prologue?.narration?.visibility(document.hidden,performance.now());if(document.hidden&&horror){clearHorror();render()}});
function saveSettings(){try{localStorage.setItem('141-v4-settings',JSON.stringify(settings))}catch{}volumes();applyGraphics();game.classList.toggle('show-shortcuts',settings.shortcuts)}
function delay(fn,ms){let e=epoch;setTimeout(()=>{if(e===epoch)fn()},ms)}
// Preserve the existing animation time, then await the actual end of speech.
// Epoch prevents a completed recording from continuing an abandoned match.
async function waitGameplay(ms=0){if(ms>0)await wait(ms);await voiceGate.wait()}
function delayAfterVoice(fn,ms=0){const e=epoch;void waitGameplay(ms).then(()=>{if(e===epoch&&mode==='play')fn()})}
const heartSvg=on=>'<svg class="heart'+(on?'':' off')+'" viewBox="0 0 14 13" aria-hidden="true"><path d="M1 1h4v2h4V1h4v2h1v4h-2v2h-2v2H8v2H6v-2H4V9H2V7H0V3h1z"/></svg>';
function log(msg){$('log').textContent=msg}
function clearShotNotice(){lastShotVisual=null;if($('log').textContent.startsWith('ПРОШЛЫЙ ВЫСТРЕЛ:'))log('')}
function localAction(a,kind,arg,expected){
 try{
  if(expected!=null){
   const current=ammoSnapshot(s);
   if(typeof expected==='number'?current.ammo.revision!==expected:current.cycle!==expected.cycle||!sameAmmo(current.ammo,expected.ammo)||current.certain!==expected.certain||current.known!==expected.known)throw Error('Stale chamber revision');
  }
  const tx=checkedAction(s,a,kind,arg);
  if(!tx)return null;s=tx.state;discardStaleAmmoFx();return tx.result;
 }catch(e){console.error('Ammo transaction stopped',e);dropHeld(true);armed=false;busy=true;render();setModal('<h2>Проверка патронов</h2><p>Действие отменено до выстрела. Начните комнату заново.</p><div class="row"><button id="restart-ammo" class="btn primary">ПОВТОРИТЬ КОМНАТУ</button></div>','ammo-error');$('restart-ammo').onclick=()=>start(s.stage,demo);return null;}
}
function active(){return !secretFlow&&mode==='play'&&!sparkReady(s)&&!busy&&!voiceGate.busy&&s&&!s.winner&&s.queue.length>0&&s.turn==='p'&&(!s.online||!!online?.matched)}
function render(){if(!s||secretFlow)return;game.classList.toggle('online-live',mode==='play'&&!!online?.matched);const chatEnabled=mode==='play'&&s.online&&!!online?.matched;$('chat-toggle').hidden=!chatEnabled;if(!chatEnabled)$('online-chat').hidden=true;game.classList.toggle('show-shortcuts',settings.shortcuts);game.classList.toggle('armed',armed);game.classList.toggle('busy',busy||voiceGate.busy);let p=s.actor.p,e=s.actor.e,c=CHAR[s.stage],ready=active(),rd=roomPresentation(s);$('vent-access').hidden=!(mode==='play'&&!s.online&&s.stage===0&&ready);
 discardStaleAmmoFx();if(mode==='play'||mode==='spectate'){if(!ensureGameScene())return;syncScene(s);}
 $('game-title').textContent=rd.sub;$('room-label').textContent=s.online?'ОНЛАЙН · '+rd.sub.toUpperCase():String(s.stage+1).padStart(2,'0')+' / 05';$('progress').innerHTML=s.online?'':CHAR.map((x,j)=>'<i title="'+x.title+'" class="'+(j<s.stage?'done':j===s.stage?'current':'')+'"></i>').join('');
 $('health').textContent='Игрок '+p.hp+' из '+p.max+'; '+c.name+' '+e.hp+' из '+e.max;
 $('hud').textContent='';const ammo=ammoSummary(s),known=visibleChamber(s,busy,lastShotVisual);let status=$('ammo-status');
 status.textContent=ammoStatusText(s,lastShotVisual,!!(slavikEvent?.hit||onlineSlavikEvent?.hit));const next=$('next-shell');next.textContent=currentChamberText(s);next.dataset.known=isShell(known)?String(known):'';next.hidden=!isShell(known)||s.winner!=null;
 const last=visibleLast(s,busy,lastShotVisual),lastEl=$('last-shell');lastEl.textContent='ПОСЛЕДНИЙ: '+shellName(last);lastEl.dataset.known=isShell(last)?String(last):'';lastEl.hidden=!isShell(last)||s.winner!=null;
 const positions=$('checked-shells');positions.textContent=inspectionPositionsText(s);positions.hidden=busy||!!lastShotVisual||s.turn!=='p'||!!s.winner||!positions.textContent;
 const armorStatus=$('armor-status');if(armorStatus){armorStatus.textContent=[p.shield?'◇ ВЫ · БРОНЯ '+p.shield:'',e.shield?'◇ '+c.name.toUpperCase()+' · БРОНЯ '+e.shield:''].filter(Boolean).join('   |   ');armorStatus.hidden=mode==='spectate'||!!s.winner||(!p.shield&&!e.shield)}
 status.dataset.known='';status.dataset.shuffled=(slavikEvent?.hit||onlineSlavikEvent?.hit)?'true':'false';status.dataset.revision=String(ammo.revision);status.hidden=!ammo.total||s.winner!=null;const allowance=$('lens-allowance');allowance.textContent=lensAllowance(s,ready);allowance.hidden=!allowance.textContent;
 const cardStatus=$('card-status');if(cardStatus){cardStatus.textContent=['p','e'].map(k=>{const a=s.actor[k],label=k==='p'?(s.online?CHAR[s.localChar]?.name:'ВЫ'):CHAR[s.stage]?.name;return [a.sparkCharge!=null?label+' · СПАРКИ '+(3-a.sparkCharge)+'/3':'',a.frozenSlot!=null?label+' · ❄ ЗАМОРОЖЕН ПРЕДМЕТ':''].filter(Boolean).join(' · ')}).filter(Boolean).join('  |  ');cardStatus.hidden=!cardStatus.textContent||!!s.winner;}
 const helpRobot=$('slavik-call');helpRobot.hidden=!(mode==='play'&&s.online&&s.localChar===4&&!p.slavikUsed&&p.hp<=3&&!s.winner);helpRobot.disabled=!ready||!slavikEligible(s,'p');
 $('turn').textContent=s.winner?(s.winner==='p'?'ПОБЕДА':'ПОРАЖЕНИЕ' ):voiceGate.busy?'РЕПЛИКА…':busy?(s.turn==='p'?'ОЖИДАЙТЕ':'ХОД · '+c.name):(s.turn==='p'?'ВАШ ХОД':'ХОД · '+c.name);$('turn').classList.toggle('enemy',s.turn==='e');
 $('items').innerHTML=p.inv.length?p.inv.map((id,i)=>'<button class="itemchip'+(selected===i?' chosen':'')+'" data-item="'+i+'" '+(!ready||isFrozen(s,'p',i)?'disabled':'')+' title="'+ITEMS[id].desc+'"><i>'+String(i+1).padStart(2,'0')+'</i><span>'+ITEMS[id].name+'</span></button>').join(''):'<span class="small">ПРЕДМЕТОВ НЕТ</span>';
 $('weapon').hidden=!ready||armed||!$('hint').hidden;$('weapon').textContent='ВЗЯТЬ '+rd.label;$('weapon').disabled=!ready||armed||!$('hint').hidden;for(let id of ['self','rival']){$(id).hidden=!armed;$(id).disabled=!readyToShoot();$(id).classList.toggle('target-active',readyToShoot())}if(mode==='spectate'){$('turn').textContent=s.winner?'ДУЭЛЬ ЗАКОНЧЕНА':'НАБЛЮДЕНИЕ';$('next-shell').hidden=$('last-shell').hidden=$('checked-shells').hidden=$('lens-allowance').hidden=true}sceneMode=s.turn==='e'?'enemy':'idle';
}
function closeHint(keep=false){if(!keep&&held?.type==='item')dropHeld();selected=-1;$('hint').hidden=true;$('hint').innerHTML='';chosenObject=null}
function inspect(i,enemy=false){if(!active())return;let a=s.actor[enemy?'e':'p'],id=a.inv[i];if(!id)return;let d=ITEMS[id];if(!enemy&&selected===i){closeHint();render();return}if(armed){armed=false;dropHeld(true)}if(!enemy)holdItem(i);selected=enemy?-1:i;let use=usable(s,'p',i)&&!enemy;$('hint').innerHTML='<b>'+d.name+(enemy?' · соперник':'')+'</b><p>'+d.desc+(!enemy&&!use?'<br><span class="small">'+itemUnavailable(i)+'</span>':'')+'</p><div class="hintfooter"><button class="btn" id="close-hint">УБРАТЬ</button>'+(enemy?'':'<button class="btn primary" id="use-item" '+(use?'':'disabled')+'>'+(use?'ПРИМЕНИТЬ':'НЕДОСТУПНО')+'</button>')+'</div>';$('hint').hidden=false;$('close-hint').onclick=()=>{closeHint();render()};if(!enemy)$('use-item').onclick=()=>playerItem(i);chosen(enemy?'e':'p',i);render()}
function cinematic(title,body='',description=''){$('cinema-body').innerHTML='<div class="cinema-title">'+title+'</div>'+body+(description?'<div class="cinema-text">'+description+'</div>':'');$('cinema').classList.add('show')}
function hideCinema(){$('cinema').classList.remove('show')}
function fx(name){if(!settings.motion)return;let el=$('flash');el.className='flash';void el.offsetWidth;el.classList.add(name);delay(()=>{el.className='flash'},600)}
let menuChatTimer=null,menuFollowed=false;
function stopMenuChat(){if(menuChatTimer!==null){clearInterval(menuChatTimer);menuChatTimer=null}}
function setModal(body,m){stopMenuChat();if(mode==='online-select'&&m!=='online-select')stopLobbyPresence();overlay.classList.toggle('stream-home',['menu','settings','rules','online-select','online-wait','online-error','online-end'].includes(m));clearSlavik();clearHorror();dropHeld(true);mode=m;perfWindow=perfFrames=perfSlow=perfFast=0;overlay.hidden=false;panel.innerHTML=['settings','rules','online-select','online-wait','online-error','online-end'].includes(m)?portalMarkup(body,m):body;panel.scrollTop=0;updateMusicControls();if(panel.querySelector('[data-portal]'))bindPortalNav(m==='settings'||m==='rules'?returnPage:'menu');closeHint();armed=false;$('hoverlabel').hidden=true;render()}
function hideModal(){if(mode==='online-select')stopLobbyPresence();stopMenuChat();overlay.classList.remove('stream-home');overlay.hidden=true;mode='play';render()}
function portalMarkup(body,page){
 const selected=page.startsWith('online')?'online':page;
 const nav=(id,key,icon,label)=>'<button data-portal="'+key+'" class="stream-nav '+(selected===key?'portal-selected':'')+'" id="'+id+'"><span>'+icon+'</span>'+label+'</button>';
 return '<div class="stream-shell"><header class="stream-header"><div class="stream-brand"><button class="stream-symbol theme-switch" id="theme-switch" type="button" aria-label="Сменить цвет меню" title="Сменить цвет меню">◈</button><strong>141<span> / ЭФИР</span></strong></div>'+musicMarkup()+'<span class="stream-online-label"><i></i> ПРЯМОЙ ЭФИР</span><span class="stream-build">7.5.37</span></header><div class="stream-body stream-subbody"><aside class="stream-side">'+nav('portal-online','online','◎','Онлайн')+nav('portal-settings','settings','⚙','Настройки')+nav('portal-rules','rules','ⓘ','Об игре')+nav('portal-home','home','↩','Главное меню')+'<div class="stream-side-label">Комнаты · демо</div><div class="roster">'+CHAR.map((c,i)=>'<button data-portal-stage="'+i+'"><img src="'+ASSETS[c.id]+'" alt=""><div><b>'+c.name+'</b><small>'+ROOMDATA[i].label+'</small></div></button>').join('')+'</div></aside><main class="stream-main portal-main">'+body+'</main></div></div>';
}
const PORTAL_THEMES=[['amber','Тёмный / янтарь'],['violet','Фиолетовый'],['white','Белый'],['crimson','Бордовый'],['teal','Бирюзовый'],['steel','Стальной синий']];
function bindThemeSwitch(){
 const el=$('theme-switch');if(!el)return;
 const root=document.documentElement;
 const update=()=>{const name=PORTAL_THEMES.find(t=>t[0]===root.dataset.uiTheme)?.[1]||PORTAL_THEMES[0][1];el.title='Сменить цвет · '+name;el.setAttribute('aria-label',el.title)};
 el.onclick=()=>{const i=Math.max(0,PORTAL_THEMES.findIndex(t=>t[0]===root.dataset.uiTheme));const name=PORTAL_THEMES[(i+1)%PORTAL_THEMES.length][0];root.dataset.uiTheme=name;try{localStorage.setItem('141-portal-theme',name)}catch{}update()};update();
}
function bindPortalNav(back='menu'){
 bindThemeSwitch();
 const nav=page=>{if(mode==='online-wait'&&online&&page!=='settings')leaveOnline();if(page==='online')onlineMenu();else if(page==='settings')settingsPage(back);else if(page==='rules')rules(back);else showMenu(back==='play'||menuPaused)};
 panel.querySelectorAll('[data-portal]').forEach(x=>x.onclick=()=>nav(x.dataset.portal));
 panel.querySelectorAll('[data-portal-stage]').forEach(x=>x.onclick=()=>start(+x.dataset.portalStage,true));
}
function menuMarkup(paused=false){return `<div class="stream-shell">
<header class="stream-header"><div class="stream-brand"><button class="stream-symbol theme-switch" id="theme-switch" type="button" aria-label="Сменить цвет меню" title="Сменить цвет меню">◈</button><strong>141<span> / ЭФИР</span></strong></div>${musicMarkup()}<span class="stream-online-label"><i></i> ПРЯМОЙ ЭФИР</span><span class="stream-build">7.5.37</span></header>
<div class="stream-body">
<aside class="stream-side"><button id="online-btn" class="stream-nav"><span>◎</span> Онлайн</button><button id="settings-menu" class="stream-nav"><span>⚙</span> Настройки</button><button id="rules" class="stream-nav"><span>ⓘ</span> Об игре</button>
${paused?'<button id="resume" class="stream-nav stream-resume">▶ Продолжить</button>':''}
${checkpoint&&!paused?'<button id="continue" class="stream-nav stream-resume">↪ Контрольная точка</button>':''}
<div class="stream-side-label">Комнаты · демо</div><div class="roster">${CHAR.map((c,i)=>'<button data-stage="'+i+'" class="'+(campaignCleared.includes(i)?'cleared':'')+'">'+(campaignCleared.includes(i)?'<span class="victory-skull" aria-label="Побеждён">☠</span><strong class="victory-num">'+(i+1)+'</strong>':'')+'<img src="'+ASSETS[c.id]+'" alt=""><div><b>'+c.name+'</b><small>'+ROOMDATA[i].label+'</small></div></button>').join('')}</div></aside>
<main class="stream-main"><div class="stream-monitor"><div class="stream-preview" id="stream-preview"><div class="stream-preview-portrait" style="background-image:url('${ASSETS.gleb}')"></div><div class="stream-preview-grid"></div><div class="stream-preview-status"><i></i> SASAVOT <span>● REC</span></div><div class="stream-preview-center"><div class="stream-preview-title">ОТДЕЛЕНИЕ<br><em>141</em></div><button id="start" class="stream-watch"><span>▶</span> Смотреть трансляцию</button></div><img class="stream-scare-face" src="${ASSETS.gleb}" alt=""></div></div>
<div class="stream-channel"><div class="stream-avatar" style="background-image:url('${ASSETS.gleb}')"></div><div class="stream-channel-details"><strong>sasavot <span>◆</span></strong><p>Глеб тестирует новую игру с ИИ!</p><small>Залетайте, сегодня играем вместе со зрителями.</small></div><button id="stream-follow" class="stream-follow" aria-pressed="false">♡ Подписаться</button></div>
<div class="stream-options"><div><strong>Сложность</strong><small> ${hard?'Только общий счётчик патронов':'Видно количество боевых и холостых'}</small></div><div class="stream-mode"><button id="normal" aria-pressed="${!hard}" class="${!hard?'selected':''}">Обычный</button><button id="hard" aria-pressed="${hard}" class="${hard?'selected':''}">Хардкор</button></div></div></main>
<aside class="stream-chat"><header><strong>Чат эфира</strong><span>Сюжетный</span></header><div id="stream-feed" class="stream-feed" role="log" aria-live="off"></div><footer><i></i> Зрители подключаются…</footer></aside>
</div></div>`}
const STREAM_CHAT_NAMES=['Darsi0_','sympt0mode','Fen_nixs','nekit_nekit01','arrrrrrrrimchik','Forgot2name','yankevich_cv','milleferound','oteua','Kawalicy','ila1in','GGJJI','jojablack','iki','brasovv','joopaa4ka','Amanakuemchik','dunduk112','getsspirit','depressedmode'];
const STREAM_CHAT_TEXT=['👋','141','Глеб, запускай!','Что за игра?','Погнали','Я готов','Есть кто прошёл?','👋','Всем привет','Ну давай','Проверяем','Жду катсцену','Страшно уже','👋','Смотрим','Когда элден ринг?','139','лулумбочка придет?','газява','Лера Морфи','давай кукинг','додеп в кс ждем','бк в доте будет?'];
function shuffledStreamText(rng=Math.random){const a=[...STREAM_CHAT_TEXT];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function shuffledStreamNames(rng=Math.random){const a=[...STREAM_CHAT_NAMES];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function startMenuChat(){
 const feed=$('stream-feed');if(!feed)return;let names=shuffledStreamNames(),messages=shuffledStreamText();
 const add=()=>{if(mode!=='menu'||!feed.isConnected){stopMenuChat();return}if(!names.length)names=shuffledStreamNames();if(!messages.length)messages=shuffledStreamText();
 const line=document.createElement('div'),nick=document.createElement('b'),msg=document.createElement('span'),name=names.shift();nick.textContent=name+':';nick.style.color=['#bb9aff','#78cba5','#f0b575','#92b5e9','#e494bd'][STREAM_CHAT_NAMES.indexOf(name)%5];msg.textContent=messages.shift();line.append(nick,msg);feed.append(line);while(feed.children.length>24)feed.firstElementChild.remove();feed.scrollTop=feed.scrollHeight};
 for(let i=0;i<13;i++)add();menuChatTimer=setInterval(add,760)
}
function bindStreamFollow(){const btn=$('stream-follow'),preview=$('stream-preview');const update=()=>{btn.textContent=menuFollowed?'✓ Отписаться':'♡ Подписаться';btn.setAttribute('aria-pressed',String(menuFollowed))};update();btn.onclick=()=>{menuFollowed=!menuFollowed;update();if(!menuFollowed){preview.classList.remove('unfollow-scare');void preview.offsetWidth;preview.classList.add('unfollow-scare');setTimeout(()=>preview.classList.remove('unfollow-scare'),1680);sound('story-static');}else preview.classList.remove('unfollow-scare')}}
function showMenu(pause=false){if(online){if(online.matched&&!online.finished&&!confirm('Покинуть онлайн-дуэль?'))return;leaveOnline();pause=false;}if(pause&&busy){log('Дождитесь окончания действия.');return}voices.reset();menuPaused=pause;if(!pause){clearStory();playerFallen=false;opponentFallen=false;setMonitorPark(0)}setModal(menuMarkup(pause),'menu');$('normal').onclick=()=>{hard=false;showMenu(pause)};$('hard').onclick=()=>{hard=true;showMenu(pause)};$('start').onclick=()=>start(0,false,true);if($('resume'))$('resume').onclick=()=>{hard=s.hard;hideModal();route()};if($('continue'))$('continue').onclick=()=>{hard=!!checkpoint.hard;start(checkpoint.stage,false)};$('settings-menu').onclick=()=>settingsPage('menu');$('rules').onclick=()=>rules('menu');panel.querySelectorAll('[data-stage]').forEach(x=>x.onclick=()=>start(+x.dataset.stage,true));$('online-btn').onclick=onlineMenu;bindStreamFollow();bindThemeSwitch();startMenuChat()}
function rulesMarkup(){
 const itemList=ids=>'<ul class="rules-items">'+ids.map(id=>'<li><b>'+ITEMS[id].name+'</b> — '+ITEMS[id].desc+'</li>').join('')+'</ul>';
 const heroItems=CHAR.map((c,i)=>'<section class="rules-hero rules-pane" data-rule-pane="'+(i+1)+'" hidden><h3>'+c.name+' · '+c.room+'</h3>'+itemList(c.pool)+(c.id==='gleb'?'<p><b>Славик:</b> один раз за одиночную дуэль, когда у Глеба 3 сердца или меньше, заменяет оставшиеся предметы с обеих сторон и перемешивает патроны. Их количество не меняется. Результаты всех прежних проверок патронов сбрасываются. Это занимает использование предмета Глебом за ход.</p>':'')+'</section>').join('');
 return '<div class="rules-heading"><div><div class="eyebrow">КАК ИГРАТЬ</div><h2>Правила стола</h2></div><button id="rules-back-top" class="btn">НАЗАД</button></div>'+
 '<ul><li>В начале каждой загрузки показано количество боевых и холостых патронов. В хардкоре — только общее количество. Порядок патронов скрыт.</li>'+
 '<li>Нажмите на оружие на столе или кнопку «Взять». Затем выберите «В себя» или «В соперника». Холостой по себе сохраняет ход и усилитель.</li>'+
 '<li>Здоровье, броня и блок отображаются на телевизоре. Осматривайтесь мышью или перетягиванием экрана.</li>'+
 '<li>Начало дуэли: по четыре предмета. При перезарядке каждой стороне независимо выдаётся один или два (50/50), максимум пять предметов на столе. При выдаче — не больше двух предметов прямого лечения одновременно.</li>'+
 '<li>Один предмет за ход. Лупа — исключение: сначала можно применить лупу, затем ещё один предмет. Холостой по себе не обновляет лимит предметов. Изучите предмет нажатием, примените кнопкой или F.</li>'+
 '<li>У каждого противника свой набор. Последний предмет защищён от уничтожения. В онлайне оба игрока имеют по 5 HP и получают предметы выбранного персонажа. Глеб может один раз за дуэль вызвать своего Славика нажатием на робота при 3 HP или меньше в свой ход. Славик заменяет предметы обеих сторон и перемешивает патроны, сбрасывая проверки; обычный предмет можно использовать отдельно. Все онлайн-дуэли проходят в общем секторе; тип оружия и набор предметов сохраняются.</li></ul>'+
 '<div class="rules-tabs" role="tablist">'+['игрока','Вити','Ростика','Альфредо','Нарека','Глеба'].map((name,i)=>'<button type="button" role="tab" aria-selected="'+(i===0)+'" data-rule-tab="'+i+'" class="btn '+(i===0?'primary':'')+'">Предметы '+name+'</button>').join('')+'</div><section class="rules-pane" data-rule-pane="0"><h3 class="section rules-label">ПРЕДМЕТЫ ИГРОКА</h3>'+itemList(COMMON)+'</section>'+heroItems+
 '<div class="row"><button id="back" class="btn primary">НАЗАД</button></div>';
}
function rules(back='play'){
 if(online?.matched){log('Правила доступны в меню.');return}
 if(mode==='play'&&busy){log('Дождитесь окончания действия.');return}
 returnPage=back;setModal(rulesMarkup(),'rules');panel.querySelectorAll('[data-rule-tab]').forEach(btn=>btn.onclick=()=>{const i=btn.dataset.ruleTab;panel.querySelectorAll('[data-rule-tab]').forEach(t=>{const on=t.dataset.ruleTab===i;t.classList.toggle('primary',on);t.setAttribute('aria-selected',String(on))});panel.querySelectorAll('[data-rule-pane]').forEach(p=>p.hidden=p.dataset.rulePane!==i)})
 const goBack=()=>back==='menu'?showMenu(menuPaused):(hideModal(),route());
 $('back').onclick=$('rules-back-top').onclick=goBack;
}
 
function liveSettingsOpen(){return !$('live-settings').hidden}
function closeLiveSettings(){const el=$('live-settings');if(el.hidden)return;el.hidden=true;$('live-settings-panel').replaceChildren();render()}
function settingsPage(back='play'){
 const live=!!online?.matched||mode.startsWith('online')||mode==='spectate';
 if(!live&&mode==='play'&&busy){log('Дождитесь окончания действия.');return}
 if(!live)returnPage=back;let sliders=[['master','Общая громкость','Все звуки'],['music','Музыка','Фоновый трек'],['effects','Эффекты','Выстрелы и предметы'],['voices','Реплики','Голос персонажей'],['brightness','Яркость','Экспозиция сцены']];const html='<div class="eyebrow">ПАРАМЕТРЫ</div><h2>Настройки</h2><div class="portal-settings-grid"><section class="portal-card"><div class="section">ЗВУК И ИЗОБРАЖЕНИЕ</div>'+sliders.map(([key,title,desc])=>'<div class="field"><label for="cfg-'+key+'">'+title+'<small>'+desc+'</small></label><div><input id="cfg-'+key+'" type="range" min="'+(key==='brightness'?.65:0)+'" max="'+(key==='brightness'?1.65:1)+'" step=".01" value="'+settings[key]+'"><div class="val" id="val-'+key+'">'+Math.round(settings[key]*100)+'%</div></div></div>').join('')+'</section><section class="portal-card"><div class="section">ГРАФИКА И УПРАВЛЕНИЕ</div><div class="field"><label for="cfg-quality">Качество 3D<small>Тени и разрешение рендера</small></label><select id="cfg-quality"><option value="low">Низкое</option><option value="medium">Среднее</option><option value="high">Высокое</option></select></div>'+[['motion','Движение камеры','Тряска и вспышки'],['grain','Зерно','Ретро-эффект'],['tooltip','Подсказки','Название при наведении'],['shortcuts','Панель быстрого доступа','Дополнительные кнопки предметов']].map(([key,title,desc])=>'<div class="field"><label for="cfg-'+key+'">'+title+'<small>'+desc+'</small></label><input id="cfg-'+key+'" type="checkbox" '+(settings[key]?'checked':'')+'></div>').join('')+'</section></div><div class="row"><button id="cfg-full" class="btn">ПОЛНЫЙ ЭКРАН</button><button id="cfg-reset" class="btn">СБРОСИТЬ</button><button id="back" class="btn primary">НАЗАД</button></div><div class="small">Настройки автоматически сохраняются в браузере.</div>';
 if(live){$('live-settings-panel').innerHTML=html;$('live-settings').hidden=false;render()}else setModal(html,'settings');
 const controls=live?$('live-settings-panel'):panel;const cfg=id=>controls.querySelector('#'+id);
 sliders.forEach(([key])=>{cfg('cfg-'+key).oninput=e=>{settings[key]=+e.target.value;cfg('val-'+key).textContent=Math.round(settings[key]*100)+'%';saveSettings()}});cfg('cfg-quality').value=settings.quality;cfg('cfg-quality').onchange=e=>{settings.quality=e.target.value;saveSettings()};for(let key of ['motion','grain','tooltip','shortcuts'])cfg('cfg-'+key).onchange=e=>{settings[key]=e.target.checked;saveSettings()};cfg('cfg-full').onclick=()=>{try{if(!document.fullscreenElement)game.requestFullscreen().catch(()=>{});else document.exitFullscreen().catch(()=>{})}catch{}};cfg('cfg-reset').onclick=()=>{settings={...defaults};saveSettings();settingsPage(back)};cfg('back').onclick=()=>live?closeLiveSettings():back==='menu'?showMenu(menuPaused):(hideModal(),route());
}
function makeStreamHost(){
 const saved={room,torso,headPivot,leftArm,rightArm,opponentChair,leylaPet,leylaPets};
 const container=group(null);let root,chair,body,head,l,r;
 try{room=container;root=makeOpponent(4);chair=opponentChair;body=torso;head=headPivot;l=leftArm;r=rightArm}
 finally{({room,torso,headPivot,leftArm,rightArm,opponentChair,leylaPet,leylaPets}=saved)}
 const ownedGeometry=new Set(),ownedMaterial=new Set(),geometries=new Map(),materials=new Map();
 for(const object of [root,chair])object.traverse(o=>{
  if(!o.isMesh)return;
  if(!geometries.has(o.geometry)){const copy=o.geometry.clone();geometries.set(o.geometry,copy);ownedGeometry.add(copy)}
  o.geometry=geometries.get(o.geometry);
  const own=m=>{if(!materials.has(m)){const copy=m.clone();materials.set(m,copy);ownedMaterial.add(copy)}return materials.get(m)};
  o.material=Array.isArray(o.material)?o.material.map(own):own(o.material);
 });
 const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
 function sample(t,motion){
  const m=motion?1:.40;restoreArm(l,l.rest);restoreArm(r,r.rest);
  const chatLook=(ease(12.1,13.1,t)*(1-ease(15.2,16.9,t))+ease(17.5,18.3,t)*(1-ease(19.9,20.9,t))+ease(27.2,28.0,t)*(1-ease(33.3,34.1,t))+ease(52.4,53.0,t)*(1-ease(54.7,55.4,t)));
  head.rotation.set(.022*Math.sin(t*2.7)*m-.055*chatLook,.065*Math.sin(t*1.35)*m+.42*chatLook,.032*Math.sin(t*1.8)*m);
  body.rotation.y=.028*Math.sin(t*.8)*m;
  const greet=ease(0.45,1.05,t)*(1-ease(2.2,3.05,t));
  const explain=ease(4.0,4.6,t)*(1-ease(15.5,17.2,t))*.77;
  const chat=Math.max(ease(21.0,21.8,t)*(1-ease(26.0,26.7,t)),ease(29.0,29.6,t)*(1-ease(30.9,31.7,t)))*.76;
  const react=Math.max(ease(34.1,34.8,t)*(1-ease(36.8,37.6,t)),ease(53.4,54.0,t)*(1-ease(56.4,57.0,t)))*.70;
  const lift=Math.max(greet,explain,chat,react);
  if(lift>.001){
   const q=new T.Quaternion().setFromEuler(new T.Euler(-.18,0,-.82));
   solveClapArm(r,r.rest,1,new T.Vector3(.37+.045*Math.sin(t*5)*greet,.37+.05*Math.sin(t*4)*greet,.38),lift,q,.13);
   if(explain>.01||chat>.01)solveClapArm(l,l.rest,-1,new T.Vector3(-.39,.24,.43),Math.max(explain,chat)*.65,new T.Quaternion().setFromEuler(new T.Euler(.1,0,.65)),.16);
  }
 }
 return {root,chair,sample,dispose(){root.removeFromParent();chair.removeFromParent();for(const g of ownedGeometry)g.dispose();for(const m of ownedMaterial)m.dispose()}};
}
let streamOverlaySignature='';
function updateStreamOverlay(state,fade=0){
 const el=$('stream-overlay');if(!el)return;
 if(!state){el.hidden=true;el.removeAttribute('data-phase');streamOverlaySignature='';return}
 el.hidden=false;el.dataset.phase=state.phase;el.dataset.glitch=String(!!state.glitch);el.style.opacity=String(1-fade);
 const sig=state.phase+'|'+state.chat.length+'|'+state.selected+'|'+state.connected+'|'+state.invited;
 if(sig===streamOverlaySignature)return;streamOverlaySignature=sig;
 $('stream-start-word').hidden=!state.invited;
 const list=$('stream-chat-list');list.replaceChildren(...state.chat.slice(-6).map((m,i)=>{
  const div=document.createElement('div'),name=document.createElement('b'),msg=document.createElement('span');
  div.className='stream-msg';name.textContent=m.name;name.style.color=['#e3a06a','#a7bcca','#b7c68b','#d3a9bc'][m.name.length%4];msg.textContent=m.text;div.append(name,msg);return div;
 }));
 $('stream-chat-box').hidden=!state.chat.length;
 const pick=$('stream-selection');pick.hidden=!state.selected;
 if(state.selected){$('stream-selected-name').textContent=state.selected;$('stream-status').textContent=state.connected?'ИГРОК ПОДКЛЮЧЁН':'ПОДКЛЮЧЕНИЕ ИГРОКА…';pick.classList.toggle('connected',state.connected)}
}
function storyControls(show){
 const ui=$('story-ui');if(ui)ui.hidden=!show;
 game.classList.toggle('story',show);
 if(!show){updateStreamOverlay(null);const line=$('story-subtitle'),glare=$('story-glare');if(line)line.textContent='';if(glare)glare.style.opacity='0'}
}
function stopStreamEffects(){for(const [id,a] of Object.entries(sounds))if(id.startsWith('story-')){a.pause();a.currentTime=0}}
function clearStory(){
 if(prologue){prologue.narration?.dispose();if(prologue.recordingPlayed)voices.stop();stopStreamEffects();prologue.visual.dispose();prologue=null}
 if(finale){stopStreamEffects();finale.dispose();finale=null;voices.stop()}
 if(endingSilence){endingSilence=false;applyMusicLevel()}
 if(camera&&camera.far!==40){camera.far=40;camera.updateProjectionMatrix()}
 freedomComplete=false;storyControls(false);game.classList.remove('outdoors','finale-complete');
}
function beginPrologue(done){
 const visual=createStreamPrologue(camera.aspect,makeStreamHost(),Math.random,{scene,entryDoor,playerChair});
 prologue={visual,start:performance.now(),done,nextCue:0};
 const idle=fn=>window.requestIdleCallback?window.requestIdleCallback(fn,{timeout:4000}):setTimeout(fn,1200);
 const warm=()=>{if(prologue?.visual!==visual)return;if(visual.prepareNext())idle(warm)};idle(warm);
 prologue.narration=createStreamClock({
  now:prologue.start,volume:settings.master*settings.voices,context:musicCtx,
  onSpeaking(value){streamSpeaking=value;applyMusicLevel()}
 });
 busy=true;armed=false;game.classList.add('cutscene');storyControls(true);$('cut-fade').style.opacity='1';render();
}
function endPrologue(){
 const p=prologue;if(!p)return;prologue=null;p.narration?.dispose();if(p.recordingPlayed)voices.stop();stopStreamEffects();p.visual.dispose();storyControls(false);$('cut-fade').style.opacity='0';p.done();
}
function hallVoiceGain(door,z){return .27+.73*Math.exp(-(((z-door.z)/2.8)**2))}
function tickPrologue(now){
 const p=prologue;if(!p)return;const elapsed=p.narration?.tick(now)??Math.max(0,now-p.start);
 if(elapsed>=p.visual.duration){endPrologue();return}
 const shot=p.visual.sample(elapsed,camera.aspect,settings.motion);
 $('cut-fade').style.opacity=String(shot.fade);$('story-glare').style.opacity=String(shot.glare);
 const line=$('story-subtitle');if(line.textContent!==shot.subtitle)line.textContent=shot.subtitle;
 // Reuse the game's own atmospheric sound cues rather than changing the soundtrack.
 updateStreamOverlay(shot.stream||null,shot.fade);
 while(p.nextCue<STREAM_CUES.length&&STREAM_CUES[p.nextCue].at<=elapsed){const cue=STREAM_CUES[p.nextCue++];if(elapsed-cue.at<450){if(cue.recorded){p.recordingPlayed=true;voices.setVolume(settings.master*settings.voices);voices.play(cue.id,{gain:cue.door?hallVoiceGain(cue.door,shot.camera.position.z):1});p.doorLine=cue.door?{door:cue.door,at:cue.at}:null}else sound(cue.id)}}
 if(p.doorLine&&elapsed-p.doorLine.at<5000)voices.setGain(hallVoiceGain(p.doorLine.door,shot.camera.position.z));
 if(renderer.shadowMap.enabled&&now-lastShadowAt>100){renderer.shadowMap.needsUpdate=true;lastShadowAt=now}
 renderer.render(shot.scene,shot.camera);
}
function tickFinale(now){
 const a=transitionAnim,F=FINALE_TIMING,ms=freedomComplete?F.end:Math.max(F.room,now-a.start);
 const shot=finale.sample(ms,camera.aspect,settings.motion);
 game.classList.toggle('outdoors',shot.phase==='forest');
 if(!freedomComplete){
  $('cut-fade').style.opacity=String(shot.fade);$('story-glare').style.opacity=String(shot.glare);
  $('story-subtitle').textContent=shot.subtitle;
  if(ms>=F.door&&!a.lastDoor){a.lastDoor=true;sound('door')}
  if(ms>=F.outside&&!a.birds){a.birds=true;sound('story-forest-ambience')}
  if(ms<F.outside&&ms<F.door-1200&&ms-(a.lastStep||0)>630){a.lastStep=ms;sound('story-step')}
  if(ms>=F.voice&&!a.wakeVoice){a.wakeVoice=true;voices.reset();voices.setVolume(settings.master*settings.voices);voices.play('story-finale-wake')}
  const ambience=sounds['story-forest-ambience'];
  if(a.birds&&ambience){ambience.volume=settings.master*settings.effects*(1-T.MathUtils.smoothstep(ms,F.desk-1000,F.desk));if(ms>=F.desk&&!ambience.paused){ambience.pause();ambience.currentTime=0}}
 }
 renderer.render(shot.scene,shot.camera);frameCount++;
}
function skipStory(){if(prologue){endPrologue();return true}if(transitionAnim?.type==='freedom'||transitionAnim?.handoff){completeTransition(transitionAnim);return true}return false}
function start(stage,isDemo=false,withStory=false){if(!ensureGameScene())return;if(secretFlow)secretClose();ventState=null;if(stage===0)stage3d=-1;if(online)leaveOnline();epoch++;cleanAnim();game.classList.remove('cutscene');$('cut-fade').style.opacity='0';hideCinema();closeHint();demo=isDemo;s=initial(stage,hard,null);busy=true;armed=false;hideModal();if(!demo){checkpoint={stage,hard};try{localStorage.setItem('141-v4-checkpoint',JSON.stringify(checkpoint))}catch{}}
 log(CHAR[stage].line);startMusic();render();
 const enter=()=>{sound('door');runTransition('entry',()=>{cinematic('КОМНАТА '+(stage+1)+' / 5','<div class="cinema-text" style="font-size:27px">'+CHAR[stage].name+'</div>',ROOMDATA[stage].sub+' · '+ROOMDATA[stage].label);delayAfterVoice(()=>{hideCinema();loadRound()},650)})};
 if(withStory&&stage===0&&!isDemo)beginPrologue(()=>{settleEntryCamera();game.classList.remove('cutscene');$('cut-fade').style.opacity='0';playCharacterVoice('entry');delayAfterVoice(loadRound,350)});else enter();
}
function completeTransition(a){
 if(transitionAnim!==a)return;
 const {type,done}=a;
 if(type==='fall'){opponentFallen=true;dropHeld(true)}
 if(type==='playerFall'){playerFallen=true;dropHeld(true)}
 if(type==='entry')settleEntryCamera();
 if(type==='exit'&&a.handoff){storyControls(false);voices.stop();}
 if(type==='freedom'){
  freedomComplete=true;stopStreamEffects();voices.stop();game.classList.remove('outdoors');game.classList.add('finale-complete');storyControls(false);
 }
 transitionAnim=null;game.classList.remove('cutscene');if(type!=='exit')$('cut-fade').style.opacity='0';done();
}
function runTransition(type,done){busy=true;armed=false;if(type!=='fall')dropHeld(true);resetLook();let duration=type==='fall'?1250:type==='playerFall'?1800:type==='entry'?3600:type==='freedom'?FINALE_TIMING.end:4200;const handoff=type==='exit'&&!s.online?roomHandoff(s.stage):null;if(handoff)duration=handoff.duration;else if(!settings.motion&&type!=='freedom')duration=Math.round(duration*.56);let a=transitionAnim={type,start:performance.now(),duration,done,handoff};if(handoff){voices.reset();storyControls(true);}if(type==='playerFall'&&camera){a.cameraStart=camera.position.clone();a.cameraDirection=camera.getWorldDirection(new T.Vector3());}game.classList.add('cutscene');
 if(type==='entry'){$('cut-fade').style.opacity='1';let p=transitionPose('entry',0);camera.position.copy(p.pos);camera.lookAt(p.look);delay(()=>{if(transitionAnim===a)playCharacterVoice('entry')},Math.round(duration*.42));}
 if(type==='freedom'){finale=createFinale(camera.aspect);endingSilence=true;applyMusicLevel();voices.reset();storyControls(true);$('cut-fade').style.opacity='0';}
 render();delay(()=>completeTransition(a),duration)
}

function loadRound(){if(sparkReady(s))return route();if(voiceGate.busy){busy=true;delayAfterVoice(loadRound);return}if(s.winner)return finish();if(s.queue.length)return route();lastShotVisual=null;busy=true;armed=false;dropHeld(true);closeHint();const before=ammoSnapshot(s),loaded=replenish(s);if(!validLoad(before,s,loaded))throw Error('Invalid load');const {hot,blank,total}=loaded;render();
 log(s.hard?'Известно только количество патронов.':'Показан состав, НЕ порядок патронов.');sound('load');chargeDisplay(hot,blank);
 let types=s.hard?Array(total).fill(null):[...Array(hot).fill(1),...Array(blank).fill(0)];
 cinematic('ЗАГРУЗКА '+s.cycle,'<div class="cinema-shells">'+types.map((v,i)=>ammoIcon(v,i)).join('')+'</div>',s.hard?total+' патронов · типы неизвестны':hot+' боевых · '+blank+' холостых');
 delay(()=>{hideCinema();finishCharge();sound('click');busy=false;log('');route()},2200)}
function route(){if(mode!=='play')return;if(voiceGate.busy){busy=true;render();delayAfterVoice(route);return}if(s.online){busy=s.turn!=='p'||!!online?.processing;if(!busy)clearShotNotice();render();return}if(s.winner){finish();return}if(sparkReady(s)){busy=true;const tx=sparkyStrike(s),run=epoch;replayDeckStrike(tx.result.actor,tx.state,tx.result,()=>mode==='play'&&epoch===run).then(ok=>{if(ok)route()});return}if(!s.queue.length){loadRound();return}armed=false;dropHeld(true);busy=false;clearShotNotice();
 if(s.turn==='e'){busy=true;render();delay(()=>enemyTurn(),560)}else{render()}}
function playerItem(i){if(!active())return;clearShotNotice();if(!usable(s,'p',i)){log(itemUnavailable(i));return}if(s.online){sendOnlineAction('item',{index:i});return;}if(held?.type!=='item'||held.index!==i)holdItem(i);busy=true;armed=false;closeHint(true);let id=s.actor.p.inv[i],expected=ammoSummary(s).revision;log('Используем: '+ITEMS[id].name);animateItem('p',id,i);sound(id==='vape'?'phone':'item');render();delay(()=>{let before=ammoSnapshot(s),r=localAction('p','item',i,expected);lastShotVisual=null;if(r&&!validInspection(before,s,r,'p')){dropHeld(true);busy=false;log('Не удалось подтвердить проверку патрона.');render();return}if(!r){if(mode==='play'){busy=false;route()}return}let fxms=objectFx('p',r);playCharacterVoice('item','p',r.id);speakPhone('p',r);if(!['mirror','vape','med'].includes(r.id))dropHeld(true);render();log(r.id==='mirror'?'Видеокамера · поиск сигнала…':'Вы · '+ITEMS[r.id].name+' · '+ammoItemNotice(s,'p',r));delayAfterVoice(()=>{if(r.id==='mirror'){dropHeld(true);log(inspectionProof(s,r)?'Вы · '+ITEMS[r.id].name+' · '+ammoItemNotice(s,'p',r):'Проверка устарела.')}if(r.empty)loadRound();else{busy=false;render()}},fxms)},itemCommitMs('p',id))}
function enemyTurn(){if(mode!=='play'||s.winner)return;if(voiceGate.busy){busy=true;delayAfterVoice(enemyTurn);return}if(startSlavikHelp())return;let i=aiItem(s,'e');if(i>=0&&usable(s,'e',i)){let id=s.actor.e.inv[i],expected=ammoSummary(s).revision;log(CHAR[s.stage].name+' берёт '+ITEMS[id].name);animateItem('e',id,i);sound(id==='vape'?'phone':'item');delay(()=>{let r=localAction('e','item',i,expected),ms=0;if(!r&&mode!=='play')return;lastShotVisual=null;if(r){ms=objectFx('e',r);playCharacterVoice('item','e',r.id);speakPhone('e',r);render();log(CHAR[s.stage].name+' · '+ITEMS[id].name+'. '+ammoItemNotice(s,'e',r))}if(r?.empty)delayAfterVoice(loadRound,ms);else delayAfterVoice(()=>r?.id==='lens'?enemyTurn():actShot('e',aiTarget(s,'e')),Math.max(390,ms))},itemCommitMs('e',id));return}actShot('e',aiTarget(s,'e'))}
function arm(){if(!active())return;clearShotNotice();log('');closeHint();if(armed&&held?.type==='weapon'){dropHeld(false);armed=false}else{holdWeapon();armed=held?.type==='weapon';}sound('click');render()}

function actShot(a,target){if(mode!=='play'||voiceGate.busy||s.winner||s.turn!==a||!s.queue.length)return;if(a==='p'&&!readyToShoot())return;if(s.online){if(a==='p')sendOnlineAction('shot',{target});return;}const expected=ammoSnapshot(s);busy=true;armed=false;lastShotVisual=null;closeHint(true);if(a==='p')aimHeld(target);else prepareEnemyShot(target,s.actor[a].boostId==='rocket');render();log((a==='p'?'Вы':CHAR[s.stage].name)+' → '+(target===a?'своя мишень':'мишень соперника'));sound('click');delay(()=>{const before=ammoSnapshot(s);let r=localAction(a,'shot',target,expected);if(r?.skipped&&typeof blockVisualHold!=='undefined')blockVisualHold=other(a);if(!r){if(mode==='play'){busy=false;route()}return}if(!validShot(before,ammoSnapshot(s),r)){console.error('Ammo state mismatch');busy=false;dropHeld(true);log('Ошибка синхронизации патронов.');render();return}if(a==='p'&&held){updateHeld(held.started+500);recoilHeld(r.v)}else if(enemyAim)tickEnemyAim(enemyAim.start+(enemyAim.launcher?1080:600));animateShot(a,target,r.v,r.boostId==='rocket');const shotDisplay=shotAnim,shotEpoch=epoch;lastShotVisual=r;log(shotNotice(r,s));sound(r.v===1?'shot':'dry',r.boostId==='rocket');if(r.v){if(r.boostId==='rocket'||weaponKind==='cannon')void waitShotVisual(shotDisplay,r.boostId==='rocket'?ROCKET_FLIGHT_MS:MORTAR_FLIGHT_MS).then(()=>{if(epoch===shotEpoch)fx(r.target==='p'&&r.loss?'damage':'live')});else fx(r.target==='p'&&r.loss?'damage':'live')}render();if(r.winner){if((r.boostId==='rocket'||weaponKind==='cannon')&&r.v)void waitShotVisual(shotDisplay,r.boostId==='rocket'?ROCKET_FLIGHT_MS:MORTAR_FLIGHT_MS).then(()=>{if(epoch!==shotEpoch)return;if(r.target==='e')clearEnemyAim();finish()});else void waitShotVisual(shotDisplay,160).then(()=>{if(epoch===shotEpoch)finish()});return}playCharacterVoice('damage',a,null,r);void waitShotVisual(shotDisplay).then(()=>{if(epoch!==shotEpoch)return;if(typeof blockVisualHold!=='undefined')blockVisualHold=null;dropHeld(true);let ms=typeof beginBossReaction==='function'?beginBossReaction(s.stage,r):0;if(ms>0)playCharacterVoice('emotion','e',null,r);let next=()=>{if(typeof clearBossReaction==='function')clearBossReaction();busy=false;if(r.winner)finish();else if(r.empty)loadRound();else route()};delayAfterVoice(next,ms>0?ms+60:0)})},a==='p'?490:enemyAim?.launcher?1130:650)}
function finish(){if(!s||!s.winner)return;playCharacterVoice('outcome');if(s.winner==='p'){markCleared();let next=nextRoomAfterVictory(s),wasDemo=demo;runTransition('fall',()=>delayAfterVoice(()=>{if(next!==null){if(s.stage===0)showVentChoice();else runTransition('exit',()=>start(next,wasDemo))}else if(s.stage===CHAR.length-1&&!s.online){runTransition('freedom',finishResults)}else finishResults()}));return}runTransition('playerFall',()=>delayAfterVoice(finishResults))}
function finishResults(){if(!s||!s.winner)return;busy=false;armed=false;closeHint();render();if(s.winner==='p'&&!freedomComplete)sound('door');let c=CHAR[s.stage];
 if(s.winner==='e'){setModal('<div class="eyebrow">КОМНАТА '+(s.stage+1)+'</div><h2>Побег сорван</h2><p>'+c.name+' победил. Можно попробовать с начала этой комнаты.</p><div class="row"><button id="retry" class="btn primary">ПОВТОРИТЬ</button><button id="home" class="btn">МЕНЮ</button></div>','loss');$('retry').onclick=()=>start(s.stage,demo);$('home').onclick=()=>showMenu(false);return}
 if(demo||s.stage===4){if(!demo){checkpoint=null;try{localStorage.removeItem('141-v4-checkpoint')}catch{}}setModal('<div class="eyebrow">'+(demo?'ДУЭЛЬ ЗАКОНЧЕНА':'СЮЖЕТ ЗАВЕРШЁН')+'</div><h2>'+(demo?'Соперник побеждён':'ВЫ УСПЕШНО ПРОШЛИ ИГРУ')+'</h2><p>'+(freedomComplete?'Трансляция завершена.':c.win)+'</p><div class="row"><button id="home" class="btn primary">В МЕНЮ</button></div>','win');$('home').onclick=()=>showMenu(false);return}
 setModal('<div class="eyebrow">ЗАМОК '+(s.stage+1)+' ОТКРЫТ</div><h2>'+c.name+' побеждён</h2><p>'+c.win+' В следующей комнате вы получите только стандартные игровые предметы.</p><div class="row"><button id="next" class="btn primary">СЛЕДУЮЩАЯ КОМНАТА → '+CHAR[s.stage+1].name+'</button></div>','win');$('next').onclick=()=>start(s.stage+1,false)}
const ONLINE_API=location.hostname==='localhost'||location.hostname==='127.0.0.1'?'http://'+location.hostname+':8080':'https://otdelenie-141-online.onrender.com';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function net(path,ctx,body,options={}){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),options.timeout??65_000);
 try{let res=await fetch(ONLINE_API+path,{method:body===undefined?'GET':'POST',cache:'no-store',headers:{...(ctx?.token?{Authorization:'Bearer '+ctx.token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify({...body,protocol:AMMO_PROTOCOL}),signal:ctrl.signal});let value=await res.json();return {...value,http:res.status}}
 finally{clearTimeout(timer)}
}
const sessionKey='141-online-session';
let onlinePresenceId=null,lobbyPresenceEpoch=0,onlineLeavePending=null;
function presenceId(){
 if(onlinePresenceId)return onlinePresenceId;
 try{onlinePresenceId=sessionStorage.getItem('141-online-presence')}catch{}
 if(!/^[a-f0-9]{32}$/.test(onlinePresenceId||'')){onlinePresenceId=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');try{sessionStorage.setItem('141-online-presence',onlinePresenceId)}catch{}}
 return onlinePresenceId;
}
function showOnlineCount(value){
 let el=$('online-count');if(!el)return;
 el.textContent=Number.isInteger(value)&&value>=0?'В онлайне сейчас: '+value:'В онлайне сейчас: —';
}
function validLobbySnapshot(v){return v?.http===200&&Number.isInteger(v.onlineCount)&&v.onlineCount>=0&&Array.isArray(v.players)&&Array.isArray(v.rooms)}
// GET is intentionally independent of POST/preflight. Even if presence fails
// or a legacy server returns only the heartbeat count, the public list works.
async function requestLobbySnapshot(identity,request=net){
 const checked=async(path,body)=>{
  const r=await request(path,null,body,{timeout:22_000});
  if(!validLobbySnapshot(r))throw Error('invalid lobby response');
  return r;
 };
 return Promise.any([checked('/api/lobby'),checked('/api/presence',{...identity,lobby:true})]);
}
let lobbyRefreshTimer=null,lobbyLoading=false,lobbyLastSuccess=0,lobbyFailures=0;
function lobbyConnectionStatus(state){
 const el=$('lobby-connection');if(!el)return;
 el.dataset.state=state;
 el.textContent=state==='ready'?'Данные обновляются автоматически':state==='stale'?(lobbyData?'Связь прервана. Показаны последние полученные данные; повторяем подключение…':'Сервер пока не ответил. Повторяем подключение…'):'Подключение к серверу… Если сервер спал, запуск может занять до минуты.';
 const btn=$('lobby-retry');if(btn)btn.disabled=state==='loading';
}
async function refreshLobby(stamp){
 if(mode!=='online-select'||stamp!==lobbyPresenceEpoch||lobbyLoading)return;
 lobbyLoading=true;if(!lobbyData)lobbyConnectionStatus('loading');
 const current=()=>mode==='online-select'&&stamp===lobbyPresenceEpoch;
 try{
  const snapshot=await requestLobbySnapshot({id:presenceId(),profileKey:onlineProfile().key});
  if(!current())return;
  paintLobby(snapshot);showOnlineCount(snapshot.onlineCount);lobbyLastSuccess=Date.now();lobbyFailures=0;lobbyConnectionStatus('ready');
 }catch{
  if(!current())return;
  lobbyFailures++;
  // Do not erase players and open matches on a transient connection failure.
  // Never invent a count or present a failed response as an empty list.
  if(!lobbyData){showOnlineCount(null);paintLobby(null);}
  lobbyConnectionStatus('stale');
 }finally{
  if(current()){
   lobbyLoading=false;
   // A bounded retry recovers an idle/free server without a page reload.
   lobbyRefreshTimer=setTimeout(()=>refreshLobby(stamp),lobbyFailures?Math.min(7000,1800*lobbyFailures):7000);
  }
 }
}
function trackLobbyPresence(){
 const stamp=++lobbyPresenceEpoch;
 clearTimeout(lobbyRefreshTimer);lobbyLoading=false;lobbyLastSuccess=0;lobbyFailures=0;
 const btn=$('lobby-retry');if(btn)btn.onclick=()=>{clearTimeout(lobbyRefreshTimer);refreshLobby(stamp)};
 refreshLobby(stamp);
}
function stopLobbyPresence(){++lobbyPresenceEpoch;clearTimeout(lobbyRefreshTimer);lobbyRefreshTimer=null;lobbyLoading=false;if(onlinePresenceId)net('/api/presence',null,{id:onlinePresenceId,leave:true}).catch(()=>{})}
function storeOnline(ctx){if(!ctx.token)return;try{sessionStorage.setItem(sessionKey,JSON.stringify({token:ctx.token,char:ctx.char,chatSeq:ctx.chatSeq||0,chatUnread:ctx.chatUnread||0,round:ctx.round||0,kind:ctx.kind||'public',code:ctx.code||null}))}catch{}}
function clearOnlineSession(){try{sessionStorage.removeItem(sessionKey)}catch{}}
function newOnlineContext(char,token=null){return {char,token,round:0,kind:'public',matched:false,received:0,applied:0,events:[],pending:false,processing:false,failures:0,chat:[],chatSeq:0,chatUnread:0}}
function countUnreadChat(chat,after,open){return open?0:chat.filter(m=>m.id>after&&m.side==='e').length}
function paintChatUnread(){
 const count=online?.chatUnread||0,btn=$('chat-toggle');btn.classList.toggle('chat-unread',count>0);btn.textContent=count?'Чат ('+count+')':'Чат';btn.setAttribute('aria-label',count?'Чат: '+count+' непрочитанных':'Чат');
}
function renderChat(ctx,chat){
 if(online!==ctx||!Array.isArray(chat))return;
 const last=chat.at(-1)?.id||0;if(last<ctx.chatSeq)return;ctx.chatUnread=(ctx.chatUnread||0)+countUnreadChat(chat,ctx.chatSeq,!$('online-chat').hidden);ctx.chatSeq=last;ctx.chat=chat;storeOnline(ctx);paintChatUnread();
 const list=$('chat-log');if(!list)return;let follow=list.scrollHeight-list.scrollTop-list.clientHeight<45;
 list.replaceChildren();for(const m of chat){let el=document.createElement('div'),name=document.createElement('b'),msg=document.createElement('span');el.className=m.side==='p'?'chat-own':'chat-rival';name.textContent=m.side==='p'?(ctx.playerName||'Вы')+': ':(ctx.opponentName||'Игрок')+': ';msg.textContent=m.text;el.append(name,msg);list.append(el)}
 if(follow)list.scrollTop=list.scrollHeight;
}
function toggleChat(open){$('online-chat').hidden=!open;$('chat-toggle').setAttribute('aria-expanded',String(open));if(open){if(online){online.chatUnread=0;storeOnline(online)}$('chat-input').focus()}paintChatUnread()}
async function sendChat(event){event.preventDefault();let ctx=online,input=$('chat-input'),text=input.value.trim();if(!ctx?.matched||!text||ctx.chatPending)return;ctx.chatPending=true;
 try{const res=await net('/api/chat',ctx,{text,after:ctx.received,round:ctx.round});if(online!==ctx)return;if(res.http===200){input.value='';receiveOnline(ctx,res);$('chat-note').textContent=''}else $('chat-note').textContent=res.http===429?'Подождите секунду.':'Сообщение не отправлено.'}catch{$('chat-note').textContent='Нет связи. Повторите отправку.'}finally{ctx.chatPending=false}}
function paintRematch(ctx){
 const b=$('rematch'),note=$('rematch-note');if(!b||!note)return;
 const r=ctx.rematch;
 b.disabled=ctx.rematchPending||!r?.available||r.me==='offer'||r.me==='decline'||r.peer==='decline';
 b.textContent=r?.me==='offer'?'РЕВАНШ ПРЕДЛОЖЕН':r?.peer==='offer'?'ПРИНЯТЬ РЕВАНШ':'ПРЕДЛОЖИТЬ РЕВАНШ';
 note.textContent=!r?.available?'Соперник вышел или сессия завершена.':r.peer==='decline'?'Соперник отказался от реванша.':r.me==='decline'?'Вы отказались от реванша.':r.me==='offer'?'Ждём согласия соперника…':r.peer==='offer'?'Соперник предлагает реванш!':'Реванш — с теми же персонажами.';
 if($('decline-rematch'))$('decline-rematch').disabled=ctx.rematchPending||!r?.available||!!r.me||r.peer==='decline';
}
async function requestRematch(ctx,choice){
 if(online!==ctx||!ctx.finished||ctx.rematchPending)return;
 ctx.rematchPending=true;paintRematch(ctx);
 try{const res=await net('/api/rematch',ctx,{round:ctx.round,choice});if(online===ctx)receiveOnline(ctx,res)}
 catch{if($('rematch-note'))$('rematch-note').textContent='Нет связи. Попробуйте ещё раз.'}
 finally{ctx.rematchPending=false;if(online===ctx)paintRematch(ctx)}
}
function onlineResult(ctx){
 if(online!==ctx)return;
 closeLiveSettings();const won=s.winner==='p';ctx.processing=false;ctx.finished=true;ctx.matched=true;busy=true;storeOnline(ctx);
 opponentFallen=won;playerFallen=!won;setModal('<div class="eyebrow">ОНЛАЙН · ДУЭЛЬ ЗАКОНЧЕНА</div><h2>'+(won?'Вы победили':'Вы проиграли')+'</h2><p id="rematch-note" aria-live="polite"></p><div class="row"><button id="rematch" class="btn primary">ПРЕДЛОЖИТЬ РЕВАНШ</button><button id="decline-rematch" class="btn">ОТКАЗАТЬСЯ</button></div><div class="row"><button id="back" class="btn">В МЕНЮ</button><button id="again" class="btn">НОВАЯ ДУЭЛЬ</button></div>','online-end');$('back').onclick=()=>{leaveOnline();showMenu(false)};$('again').onclick=onlineMenu;$('rematch').onclick=()=>requestRematch(ctx,'offer');$('decline-rematch').onclick=()=>requestRematch(ctx,'decline');paintRematch(ctx);
}
function showOnlineWaiting(ctx,reconnect=false){
 const priv=ctx.kind==='create'||ctx.kind==='invite';
 setModal('<div class="eyebrow">ОНЛАЙН • '+CHAR[ctx.char].name+'</div><h2>'+(reconnect?'Восстановление дуэли':priv?'Закрытая комната':'Поиск соперника')+'</h2><p id="online-count" class="presence-count" aria-live="polite">В онлайне сейчас: —</p><div id="invite-box" class="invite-box" hidden><span>КОД ПРИГЛАШЕНИЯ</span><strong id="invite-display"></strong><button id="copy-invite" class="btn">КОПИРОВАТЬ</button></div><p id="online-status">Подключение к серверу…</p><div class="row"><button id="cancel-online" class="btn">ОТМЕНИТЬ</button></div>','online-wait');
 $('cancel-online').onclick=()=>{leaveOnline();onlineMenu()};
 $('copy-invite').onclick=async()=>{if(!ctx.code)return;try{await navigator.clipboard.writeText(ctx.code);$('copy-invite').textContent='СКОПИРОВАНО'}catch{$('online-status').textContent='Передайте код '+ctx.code+' другу.'}};
}
function resumeOnline(){
 let saved;try{saved=JSON.parse(sessionStorage.getItem(sessionKey)||'null')}catch{}
 if(!saved||!CHAR[saved.char]||typeof saved.token!=='string')return false;
 let ctx=online=newOnlineContext(saved.char,saved.token);ctx.round=Number.isSafeInteger(saved.round)?saved.round:0;ctx.kind=saved.kind||'public';ctx.code=saved.code||null;ctx.chatSeq=Number.isSafeInteger(saved.chatSeq)?saved.chatSeq:0;ctx.chatUnread=Number.isSafeInteger(saved.chatUnread)?saved.chatUnread:0;ctx.restoring=true;showOnlineWaiting(ctx,true);pollOnline(ctx);return true;
}
function leaveOnline(keepVoice=false){
 let ctx=online;closeLiveSettings();clearOnlineSession();if(!ctx)return;online=null;toggleChat(false);$('chat-log').replaceChildren();$('chat-note').textContent='';epoch++;cleanAnim(keepVoice);hideCinema();game.classList.remove('cutscene');$('cut-fade').style.opacity='0';busy=false;armed=false;
 if(ctx.token)onlineLeavePending=net('/api/leave',ctx,{}).catch(()=>{});
}
let onlineProfileCache=null,onlineKind='public';
function onlineProfile(){
 if(onlineProfileCache)return onlineProfileCache;
 let saved;try{saved=JSON.parse(localStorage.getItem('141-online-profile')||'null')}catch{}
 if(!saved||!(/^[a-f0-9]{64}$/.test(saved.key||''))){
  const key=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  saved={key};
 }
 // Keep the existing identity key and discard any locally stored custom nickname.
 onlineProfileCache={key:saved.key};
 try{localStorage.setItem('141-online-profile',JSON.stringify(onlineProfileCache))}catch{}
 return onlineProfileCache;
}
async function onlineProfileName(){
 const {key}=onlineProfile();
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)));
 const prefix=Array.from(digest.subarray(0,8),b=>b.toString(16).padStart(2,'0')).join('');
 return 'Игрок '+String(BigInt('0x'+prefix)%10000000000n).padStart(10,'0');
}
function safeOnlineName(value){return typeof value==='string'&&/^Игрок \d{10}$/.test(value)?value:'Игрок'}
function paintLobby(data){
 const players=$('lobby-players'),rooms=$('lobby-rooms');if(!players||!rooms)return;
 if(!Array.isArray(data?.players)||!Array.isArray(data?.rooms)){if(lobbyData)return;players.textContent='Ожидаем ответ сервера…';rooms.textContent='Ожидаем список открытых дуэлей…';return}
 const filter=$('lobby-filter')?.value||'all';const visible=data.players.filter(p=>filter==='all'||p.status===filter);
 players.replaceChildren();if(!visible.length)players.textContent='Нет игроков с таким статусом.';
 for(const p of visible){
  const row=document.createElement('div');row.className='lobby-player';const name=document.createElement('b'),status=document.createElement('span'),room=document.createElement('small');
  name.textContent=safeOnlineName(p.name);status.textContent=p.status==='playing'?'В игре':p.status==='waiting'?'Ожидает':'В сети';status.className='presence-status '+p.status;room.textContent=p.room?'Комната #'+p.room.slice(0,8):'—';row.append(name,status,room);players.append(row)
 }
 rooms.replaceChildren();if(!data.rooms.length)rooms.textContent='Сейчас нет открытых дуэлей.';
 for(const r of data.rooms){if(!/^[a-f0-9]{16}$/.test(r.id)||!CHAR[r.stage]||!Array.isArray(r.players)||r.players.length!==2)continue;const row=document.createElement('div');row.className='lobby-room';const info=document.createElement('div'),title=document.createElement('b'),sub=document.createElement('small'),btn=document.createElement('button');title.textContent=ONLINE_ROOM.sub+' · #'+r.label;sub.textContent=r.players.map(p=>safeOnlineName(p.name)+' ('+(CHAR[p.char]?.name||'Игрок')+')').join(' — ');btn.className='btn primary';btn.textContent='▶ Смотреть';btn.onclick=()=>watchRoom(r.id);info.append(title,sub);row.append(info,btn);rooms.append(row)}
 lobbyData=data;
}
let lobbyData=null,spectator=null;
function validSpectatorState(v){return validAmmoView(v)&&v.online&&v.queue.every(x=>x===null)&&['p','e'].every(k=>v.actor[k].know.every(x=>x===null))&&!!CHAR[v.stage]&&!!CHAR[v.localChar]&&!!ROOMDATA[v.roomStage]}
function paintSpectator(ctx){
 if(!s||!ctx.players)return;
 const sideLabel=side=>ctx.players[side==='p'?0:1].name;
 $('spectator-status').textContent=s.winner?'Победил '+sideLabel(s.winner):'Ход: '+sideLabel(s.turn);
 for(const [side,id] of [['e','watch-left'],['p','watch-right']]){
  const v=s.actor[side],p=ctx.players[side==='p'?0:1],el=$(id);
  el.querySelector('b').textContent=p.name;el.querySelector('small').textContent=CHAR[p.char].name+' · '+v.hp+'/'+v.max+' HP';el.querySelector('.watch-hearts').innerHTML=Array.from({length:v.max},(_,i)=>heartSvg(i<v.hp)).join('');el.querySelector('.watch-buffs').textContent=[v.shield?'Броня '+v.shield:'',v.block?'Наручники':'',v.boost?'×2':'',v.sparkCharge!=null?'Спарки '+(3-v.sparkCharge)+'/3':'',v.frozenSlot!=null?'❄ Заморозка':''].filter(Boolean).join(' · ');
  el.classList.toggle('watch-turn',!s.winner&&s.turn===side);
 }
}
async function replayDeckStrike(side,after,r,valid,onImpact){if(!validSpark(s,after,r))throw Error('Spark replay mismatch');log('СПАРКИ · РАЗРЯД');deckStrike(side);sound('item');await wait(460);if(!valid())return false;s=after;lastShotVisual=null;render();onImpact?.();sound('shot',false,true);log('СПАРКИ · −'+r.loss+' HP');if(mode!=='spectate')fx(r.target==='p'&&r.loss?'damage':'live');await waitGameplay(720);return valid()}
async function replaySpectatorEvent(ctx,ev){
 const after=ev.publicAfter;if(!validSpectatorState(after))throw Error('spectator event snapshot');const name=ev.actor?ctx.players[ev.actor==='p'?0:1].name:'';
 if(ev.kind==='load'){
  s=after;render();paintSpectator(ctx);const a=ammoSummary(s);log('Перезарядка · '+a.hot+' боевых · '+a.blank+' холостых');sound('load');chargeDisplay(a.hot,a.blank);await wait(1800);if(spectator!==ctx)return;finishCharge();
 }else if(ev.kind==='slavik'){
  await replayOnlineSlavik(ev.actor,after,ev.result,()=>spectator===ctx,()=>paintSpectator(ctx));
 }else if(ev.kind==='spark'){
  await replayDeckStrike(ev.actor,after,ev.result,()=>spectator===ctx,()=>paintSpectator(ctx));if(after.winner&&spectator===ctx)await playSeatOutcomes(()=>spectator===ctx,[ev.actor,other(ev.actor)]);
 }else if(ev.kind==='shot'&&isShell(ev.v)&&['p','e'].includes(ev.target)){
  log(name+' · берёт оружие');sound('click');const f=startWatchAction(ev);if(!f)throw Error('spectator missing actors');if(!await waitWatchMilestone(f,f.impactAt)||spectator!==ctx)return;
  log(name+' · '+shellName(ev.v)+(ev.loss?' · −'+ev.loss+' HP':''));if(ev.blocked){const label=$('watch-event');label.textContent='БОЕВОЙ · БРОНЯ −'+ev.blocked+(ev.loss?' · −'+ev.loss+' HP':' · УРОН ЗАБЛОКИРОВАН')}s=after;render();paintSpectator(ctx);
  if(!ev.winner)playCharacterVoice('damage',ev.actor,null,ev);
  if(f.reaction!=null){if(!await waitWatchMilestone(f,f.returnEnd)||spectator!==ctx)return;await waitGameplay();if(spectator!==ctx)return;playSeatCharacter('emotion',ev.actor,ev)}
  if(!await waitWatchMilestone(f,f.duration)||spectator!==ctx)return;finishWatchAction();await waitGameplay();if(spectator!==ctx)return;
  if(ev.winner)await playSeatOutcomes(()=>spectator===ctx,[ev.actor,other(ev.actor)]);
 }else if(ev.kind==='item'&&ITEMS[ev.item]){
  log(name+' · '+ITEMS[ev.item].name);sound(ev.item==='vape'?'phone':'item');const f=startWatchAction(ev);if(!f)throw Error('spectator missing item actor');if(!await waitWatchMilestone(f,f.commitAt)||spectator!==ctx)return;
  const previous=s,own=previous.actor[ev.actor],next=after.actor[ev.actor],op=previous.actor[other(ev.actor)],opNext=after.actor[other(ev.actor)],notes=[];
  if(next.hp>own.hp)notes.push('+'+(next.hp-own.hp)+' HP');if(next.shield>own.shield)notes.push('БРОНЯ +'+(next.shield-own.shield));if(next.boost&&!own.boost)notes.push('УСИЛЕНИЕ ×2');if(opNext.block&&!op.block)notes.push('БЛОКИРОВКА');
  if(opNext.frozenSlot!=null&&op.frozenSlot!==opNext.frozenSlot)notes.push('ЗАМОРОЗКА');
  if(next.inv.length>=own.inv.length&&ITEMS[ev.item].kind!=='scan')notes.push('НОВЫЙ ПРЕДМЕТ');
  if(opNext.inv.length<op.inv.length)notes.push('ПРЕДМЕТ УБРАН');
  const label=$('watch-event');label.dataset.live='0';label.textContent=ITEMS[ev.item].name.toUpperCase()+(notes.length?' · '+notes.join(' · '):' · ИСПОЛЬЗОВАНО');label.hidden=false;
  s=after;if(f.card)deckEffect(ev.actor,ev.item,{changed:ev.cardChanged||[]});
  render();paintSpectator(ctx);
  if(ev.item==='vape'){phoneSpeaker.setVolume(settings.master*settings.voices);phoneSpeaker.play(phoneCallText('e',{id:'vape'}),!!phoneIntroOffset(ev.actor));voices.stop()}
  else playCharacterVoice('item',ev.actor,ev.item);
  if(ev.item==='leyla')sound('bark');
  if(!await waitWatchMilestone(f,f.duration)||spectator!==ctx)return;finishWatchAction();await waitGameplay();
 }else{s=after;render();paintSpectator(ctx)}
}
async function watchRoom(id){
 if(spectator||online||!/^([a-f0-9]{16})$/.test(id))return;
 const ctx=spectator={id,revision:0,first:true,presenceAt:0,players:null};startMusic();stopLobbyPresence();epoch++;cleanAnim();busy=true;armed=false;hideCinema();overlay.hidden=true;mode='spectate';game.classList.add('spectating');$('spectator-info').hidden=false;$('watch-scores').hidden=false;$('spectator-status').textContent='Подключение к дуэли…';$('spectator-back').onclick=stopSpectating;$('watch-settings').onclick=()=>settingsPage('menu');
 while(spectator===ctx){
  try{
   if(Date.now()-ctx.presenceAt>=7000){ctx.presenceAt=Date.now();net('/api/presence',null,{id:presenceId(),profileKey:onlineProfile().key}).catch(()=>{})}
   const r=await net('/api/watch?room='+id+'&after='+ctx.revision,null);
   if(spectator!==ctx)return;
   if(r.http===404||r.status==='closed'){stopSpectating();if($('online-form-error'))$('online-form-error').textContent='Дуэль завершена или недоступна.';return}
   if(r.http!==200||!validSpectatorState(r.state)||!Array.isArray(r.players)||r.players.length!==2)throw Error('spectator snapshot');
   ctx.players=r.players.map(p=>({name:safeOnlineName(p.name),char:p.char}));
   if(ctx.first){s=r.state;ctx.revision=r.revision;ctx.first=false;render();paintSpectator(ctx)}
   else{
    for(const ev of r.events||[]){
     if(ev.revision<=ctx.revision)continue;if(ev.revision!==ctx.revision+1)throw Error('spectator revision gap');
     await replaySpectatorEvent(ctx,ev);if(spectator!==ctx)return;ctx.revision=ev.revision;
    }
    if(ctx.revision===r.revision){s=r.state;render();paintSpectator(ctx)}
   }
   if(s.winner){await wait(7000);continue;}
  }catch{if(spectator===ctx){finishWatchAction();finishCharge();ctx.first=true;$('spectator-status').textContent='Связь потеряна · повторное подключение…'}}
  await wait(650);
 }
}
function stopSpectating(){if(!spectator)return;clearDeckFx();closeLiveSettings();voices.reset();phoneSpeaker.reset();spectator=null;$('watch-event').hidden=true;finishWatchAction();finishCharge();clearSpectatorScene();stage3d=-1;stopLobbyPresence();game.classList.remove('spectating');$('spectator-info').hidden=true;$('watch-scores').hidden=true;log('');onlineMenu()}
function onlineMenu(){
 if(online)leaveOnline();menuPaused=false;epoch++;cleanAnim();busy=false;armed=false;hideCinema();lobbyData=null;
 setModal('<div class="eyebrow">ОНЛАЙН • ДУЭЛЬ</div><h2>Выберите своего персонажа</h2><p id="online-count" class="presence-count" aria-live="polite">В онлайне сейчас: —</p><div class="lobby-connection-row"><small id="lobby-connection" aria-live="polite" data-state="loading">Подключение к серверу…</small><button id="lobby-retry" class="btn" type="button">↻ Обновить</button></div><p class="online-profile">ВАШЕ ИМЯ: <strong id="online-name">Назначается автоматически</strong></p><div class="row online-modes"><button class="btn" data-kind="public">ОБЩАЯ ОЧЕРЕДЬ</button><button class="btn" data-kind="create">СОЗДАТЬ КОМНАТУ</button><button class="btn" data-kind="invite">ПО КОДУ</button></div><div id="join-code-box" class="online-profile" hidden><label for="join-code">КОД КОМНАТЫ</label><input id="join-code" maxlength="6" inputmode="numeric" pattern="[0-9]{6}" placeholder="000000" autocomplete="off"></div><p id="online-mode-note"></p><p id="online-form-error" class="online-error" aria-live="polite"></p><div class="roster online-roster">'+CHAR.map((c,i)=>'<button data-online-char="'+i+'"><img src="'+ASSETS[c.id]+'" alt=""><b>'+c.name+'</b><small>'+c.pool.map(id=>ITEMS[id].name).join(' · ')+'</small></button>').join('')+'</div><div class="lobby-grid"><section class="portal-card"><div class="lobby-heading"><h3>Игроки онлайн</h3><select id="lobby-filter" aria-label="Фильтр игроков"><option value="all">Все</option><option value="online">В сети</option><option value="playing">В игре</option><option value="waiting">Ожидают</option></select></div><div id="lobby-players" class="lobby-list">Подключение…</div></section><section class="portal-card"><h3>Открытые дуэли</h3><p class="small">Можно смотреть, не участвуя. Закрытые комнаты недоступны наблюдателям.</p><div id="lobby-rooms" class="lobby-list">Подключение…</div></section></div><div class="row"><button id="back" class="btn">НАЗАД</button></div>','online-select');
 onlineProfile();onlineProfileName().then(name=>{if(mode==='online-select'&&$('online-name'))$('online-name').textContent=name}).catch(()=>{});
 function selectKind(kind){onlineKind=kind;panel.querySelectorAll('[data-kind]').forEach(x=>x.classList.toggle('selected',x.dataset.kind===kind));$('join-code-box').hidden=kind!=='invite';$('online-mode-note').textContent=kind==='public'?'Случайный соперник · 5 сердец.':kind==='create'?'Выберите героя и отправьте другу код приглашения.':'Введите шестизначный код друга, затем выберите своего героя.';$('online-form-error').textContent=''}
 selectKind(onlineKind);panel.querySelectorAll('[data-kind]').forEach(x=>x.onclick=()=>selectKind(x.dataset.kind));
 panel.querySelectorAll('[data-online-char]').forEach(x=>x.onclick=()=>{const code=$('join-code').value.trim();if(onlineKind==='invite'&&!/^\d{6}$/.test(code)){$('online-form-error').textContent='Введите код из шести цифр.';return}joinOnline(+x.dataset.onlineChar,onlineKind,code)});
 $('lobby-filter').onchange=()=>paintLobby(lobbyData);$('back').onclick=()=>{stopLobbyPresence();showMenu(false)};trackLobbyPresence();
}
async function joinOnline(char,kind='public',code=''){
 if(online)return;
 const ctx=online=newOnlineContext(char);ctx.kind=kind;ctx.code=kind==='invite'?code:null;startMusic();
 showOnlineWaiting(ctx);
 try{
  if(onlineLeavePending){await onlineLeavePending;onlineLeavePending=null;if(online!==ctx)return;}
  const p=onlineProfile();
  let res=await net('/api/join',ctx,{char,kind,code,profileKey:p.key,presenceId:presenceId()});if(online!==ctx){if(res.token)net('/api/leave',{token:res.token},{}).catch(()=>{});return}
  if(res.http===426){receiveOnline(ctx,res);return}
  if(res.token&&res.onlineVersion!==2){net('/api/leave',{token:res.token},{}).catch(()=>{});throw Error('Сервер обновляется. Повторите вход чуть позже.')}
  if(!res.token){const msgs={'room-not-found':'Комната не найдена, уже заполнена или срок кода истёк.','profile-in-use':'Этот профиль уже участвует в матче. Закройте другую дуэль или дождитесь истечения сессии.','profile':'Не удалось получить профиль игрока. Обновите страницу.','capacity':'Сервер заполнен. Попробуйте позже.'};throw Error(msgs[res.error]||'Сервер пока недоступен. Попробуйте ещё раз.')}
  ctx.token=res.token;storeOnline(ctx);receiveOnline(ctx,res);pollOnline(ctx)
 }catch(e){if(online===ctx){leaveOnline();setModal('<h2>Не удалось подключиться</h2><p id="join-error-text"></p><div class="row"><button id="back" class="btn">НАЗАД</button></div>','online-error');$('join-error-text').textContent=e.message==='Failed to fetch'?'Сервер пока недоступен. Попробуйте ещё раз.':e.message;$('back').onclick=onlineMenu}}
}
function receiveOnline(ctx,res){
 if(online!==ctx)return;showOnlineCount(res.onlineCount);
 if(res.playerName)ctx.playerName=safeOnlineName(res.playerName);if(res.opponentName)ctx.opponentName=safeOnlineName(res.opponentName);
 if(res.status==='closed'||res.http===401){
  leaveOnline();setModal('<h2>Соединение завершено</h2><p>Соперник вышел, или сессия истекла.</p><div class="row"><button id="back" class="btn">В МЕНЮ</button></div>','online-end');$('back').onclick=()=>showMenu(false);return
 }
 if(res.status==='waiting'){ctx.restoring=false;if(res.code){ctx.code=res.code;ctx.kind='create';storeOnline(ctx);if($('invite-box')){$('invite-box').hidden=false;$('invite-display').textContent=res.code}}if($('online-status'))$('online-status').textContent=res.private?'Передайте код другу. Ждём подключения…':'Вы в очереди. Ждём второго игрока…';return}
 if(res.http===426||(res.status==='matched'&&res.protocol!==AMMO_PROTOCOL)){leaveOnline();setModal('<h2>Требуется обновление игры</h2><p>Обновите страницу для синхронизации версии клиента и сервера.</p><div class="row"><button id="reload-ammo" class="btn primary">ОБНОВИТЬ</button></div>','online-error');$('reload-ammo').onclick=()=>location.reload();return}
 if(res.status!=='matched')return;
 const round=res.round||1;if(ctx.round&&round<ctx.round)return;
 if(ctx.round&&round>ctx.round){ctx.received=ctx.applied=0;ctx.events=[];ctx.matched=false;ctx.finished=false;ctx.processing=false;ctx.pending=false;ctx.restoring=false;ctx.chat=[];ctx.chatSeq=0;ctx.chatUnread=0;ctx.rematch=null;opponentFallen=playerFallen=false;setMonitorPark(0);toggleChat(false);lastShotVisual=null;}
 ctx.round=round;ctx.rematch=res.rematch;storeOnline(ctx);
 if(ctx.finished){paintRematch(ctx);return}
 if(!ctx.matched){ctx.matched=true;demo=true;hard=false;busy=true;armed=false;epoch++;cleanAnim();hideCinema();overlay.hidden=true;mode='play';}
 if(ctx.restoring&&res.state){if(!validAmmoView(res.state))throw Error('Invalid restored ammo state');ctx.restoring=false;cleanAnim();s=res.state;ctx.received=ctx.applied=res.revision;ctx.events=[];busy=s.turn!=='p';opponentFallen=s.winner==='p';playerFallen=s.winner==='e';render();renderChat(ctx,res.chat);if(s.winner){onlineResult(ctx);return}log('Соединение восстановлено.');return}
 if(ctx.restoring&&!res.state){ctx.restoring=false}
 renderChat(ctx,res.chat);
 for(let ev of res.events||[]){if(ev.revision>ctx.received){ctx.events.push(ev);ctx.received=ev.revision}}
 if(!ctx.processing&&ctx.events.length)drainOnline(ctx);
}
async function pollOnline(ctx){
 while(online===ctx){
  await wait(ctx.failures?Math.min(8000,1000*ctx.failures):ctx.matched?750:1250);if(online!==ctx)return;
  try{const res=await net('/api/state?after='+ctx.received+'&round='+ctx.round,ctx);if(online!==ctx)return;ctx.failures=0;receiveOnline(ctx,res)}
  catch(e){if(online!==ctx)return;ctx.failures++;if(!ctx.matched&&$('online-status'))$('online-status').textContent='Повторное подключение…';if(ctx.matched&&ctx.failures>2)log('Связь прервана. Переподключение…');}
 }
}
async function drainOnline(ctx){
 if(ctx.processing)return;ctx.processing=true;busy=true;render();
 try{
  while(online===ctx&&ctx.events.length){
   const ev=ctx.events.shift(),r=ev.result,side=ev.actor;
   if(ev.revision!==ctx.applied+1)throw Error('Online event sequence mismatch');
   if(ev.kind==='load'){
    let first=ev.revision===1;if(!validLoad(first?null:ammoSnapshot(s),ev.state,r))throw Error('Online load mismatch');lastShotVisual=null;s=ev.state;armed=false;dropHeld(true);render();
    if(first){sound('door');await new Promise(resolve=>runTransition('entry',resolve));await waitGameplay();if(online!==ctx)return;playSeatCharacter('entry','p');await waitGameplay();if(online!==ctx)return}
    log('Показан состав, НЕ порядок патронов.');sound('load');chargeDisplay(r.hot,r.blank);
    let types=[...Array(r.hot).fill(1),...Array(r.blank).fill(0)];
    cinematic('ЗАГРУЗКА '+s.cycle,'<div class="cinema-shells">'+types.map((v,i)=>ammoIcon(v,i)).join('')+'</div>',r.hot+' боевых · '+r.blank+' холостых');
    await wait(2200);if(online!==ctx)return;hideCinema();finishCharge();sound('click');log('');
   }else if(ev.kind==='item'){
    if(side==='p'&&(held?.id!==r.id||held?.index!==ev.index||held?.type!=='item'))holdItem(ev.index);
    armed=false;closeHint(true);animateItem(side,r.id,ev.index);sound(r.id==='vape'?'phone':'item');log((side==='p'?'Вы':CHAR[s.stage].name)+' · '+ITEMS[r.id].name);
    await wait(itemCommitMs(side,r.id));if(online!==ctx)return;
    lastShotVisual=null;if(!validInspection(ammoSnapshot(s),ev.state,r,side))throw Error('Online inspection state mismatch');s=ev.state;discardStaleAmmoFx();const duration=objectFx(side,r),cameraUse=side==='p'&&r.id==='mirror';if(!cameraUse&&!['vape','med'].includes(r.id))dropHeld(true);playCharacterVoice('item',side,r.id);speakPhone(side,r);render();let notice=(side==='p'?'Вы':CHAR[s.stage].name)+' · '+ITEMS[r.id].name+' · '+ammoItemNotice(s,side,r).replaceAll('Кальян','Калик').replaceAll('Печенька','Хрумка');log(cameraUse?'Видеокамера · поиск сигнала…':notice);await waitGameplay(duration);if(online!==ctx)return;if(cameraUse){dropHeld(true);log(inspectionProof(s,r)?notice:'Проверка устарела.')}
   }else if(ev.kind==='slavik'){
    if(!await replayOnlineSlavik(side,ev.state,r,()=>online===ctx&&mode==='play')||online!==ctx)return;
   }else if(ev.kind==='spark'){
    if(!await replayDeckStrike(side,ev.state,r,()=>online===ctx))return;
    if(s.winner){playSeatCharacter('outcome','e');await waitGameplay();if(online!==ctx)return;playSeatCharacter('outcome','p');await waitGameplay()}
   }else if(ev.kind==='shot'){
    if(!validAmmoView(ev.state)||!validShot(ammoSnapshot(s),ammoSnapshot(ev.state),r))throw Error('Online ammo state mismatch');
    if(side==='p'){if(held?.type!=='weapon')holdWeapon();aimHeld(r.target)}else prepareEnemyShot(r.target,r.boostId==='rocket');
    armed=false;lastShotVisual=null;closeHint(true);log('Прицеливание…');sound('click');render();await wait(side==='p'?490:r.boostId==='rocket'?1130:650);if(online!==ctx)return;
    if(r.skipped)blockVisualHold=other(side);if(side==='p'){if(held)updateHeld(held.started+500);recoilHeld(r.v)}else if(enemyAim)tickEnemyAim(enemyAim.start+(enemyAim.launcher?1080:600));animateShot(side,r.target,r.v,r.boostId==='rocket');const shotDisplay=shotAnim;s=ev.state;lastShotVisual=r;render();
    log(shotNotice(r,s));
    sound(r.v===1?'shot':'dry',r.boostId==='rocket');if(r.v){if(r.boostId==='rocket'||weaponKind==='cannon')void waitShotVisual(shotDisplay,r.boostId==='rocket'?ROCKET_FLIGHT_MS:MORTAR_FLIGHT_MS).then(()=>{if(online===ctx)fx(r.target==='p'&&r.loss?'damage':'live')});else fx(r.target==='p'&&r.loss?'damage':'live')}
    if(!r.winner)playCharacterVoice('damage',side,null,r);
    if(r.winner){if((r.boostId==='rocket'||weaponKind==='cannon')&&r.v){await waitShotVisual(shotDisplay,r.boostId==='rocket'?ROCKET_FLIGHT_MS:MORTAR_FLIGHT_MS);if(online!==ctx)return;if(r.target==='e')clearEnemyAim()}playSeatCharacter('outcome','e');await new Promise(resolve=>runTransition(r.winner==='p'?'fall':'playerFall',resolve));await waitGameplay();if(online!==ctx)return;playSeatCharacter('outcome','p');await waitGameplay();if(online!==ctx)return}else await waitShotVisual(shotDisplay);if(online!==ctx)return;blockVisualHold=null;dropHeld(true);let ms=r.winner?0:beginBossReaction(s.stage,r);if(ms)playCharacterVoice('emotion','e',null,r);else if(!r.winner&&side==='p')playSeatCharacter('emotion','p',r);await waitGameplay(ms?ms+60:0);if(online!==ctx)return;clearBossReaction();
   }
   ctx.applied=ev.revision;
   if(s.winner){onlineResult(ctx);return}
  }
 }catch(e){console.error('Online scene:',e);if(online===ctx){cleanAnim();ctx.processing=false;ctx.restoring=true;ctx.matched=false;ctx.received=0;ctx.events=[];showOnlineWaiting(ctx,true)}return}
 if(online===ctx){ctx.processing=false;busy=s.turn!=='p'||ctx.pending;if(!busy)clearShotNotice();render()}
}
async function sendOnlineAction(kind,fields){
 let ctx=online;if(!ctx?.matched||ctx.finished||ctx.processing||ctx.pending||voiceGate.busy||liveSettingsOpen()||s.turn!=='p')return;
 ctx.pending=true;busy=true;render();const action={kind,...fields,round:ctx.round,revision:ctx.applied,ammoRevision:ammoSummary(s).revision,knownChamber:currentChamber(s),actionId:crypto.randomUUID?.()||String(Date.now())+Math.random()};
 try{
  let res;
  for(let n=0;n<3;n++){try{res=await net('/api/action',ctx,action);break}catch(e){if(online!==ctx)return;await wait(850)}}
  if(online!==ctx)return;
  if(ctx.round!==action.round)return;
  if(res){if(res.http===409&&res.status==='matched'&&res.state&&!ctx.processing&&!(res.events||[]).length&&res.revision>=ctx.applied){ctx.restoring=true;receiveOnline(ctx,res);log('Патроны синхронизированы. Повторите действие.')}else receiveOnline(ctx,res)}else log('Нет связи. Проверьте соединение.');
  if(res?.error&&res.status!=='matched')log('Действие недоступно. Дождитесь синхронизации.');
 }finally{if(online===ctx){ctx.pending=false;busy=ctx.finished||ctx.processing||s.turn!=='p';if(!busy)clearShotNotice();render()}}
}
$('vent-access').onclick=()=>openVentInteraction();
$('story-skip').onclick=()=>skipStory();
$('chat-toggle').onclick=()=>toggleChat($('online-chat').hidden);$('chat-close').onclick=()=>toggleChat(false);$('chat-form').onsubmit=sendChat;
// Do not leave on reload/pagehide: the seat and match remain reserved until server timeout or explicit exit.

$('slavik-call').onclick=()=>{if(active()&&slavikEligible(s,'p'))sendOnlineAction('slavik',{})};
$('look-reset').onclick=resetLook;$('items').onclick=e=>{let b=e.target.closest('[data-item]');if(b)inspect(+b.dataset.item)};$('weapon').onclick=arm;$('self').onclick=()=>actShot('p','p');$('rival').onclick=()=>actShot('p','e');$('menu').onclick=()=>{if(mode==='spectate')stopSpectating();else if(mode==='play')showMenu(true);else if(mode==='settings'||mode==='rules')showMenu(!!s&&!s.winner)};$('help').onclick=()=>{if(mode==='play')rules('play');else if(mode==='menu')rules('menu')};$('settings-btn').onclick=()=>{if(mode==='play')settingsPage('play');else if(mode==='menu')settingsPage('menu')};
window.addEventListener('keydown',e=>{if(secretFlow){if(e.key==='Escape'&&secretFlow.phase==='vent'&&!secretFlow.after){e.preventDefault();secretClose();busy=false;render()}return}if(e.key==='Escape'&&liveSettingsOpen()){e.preventDefault();closeLiveSettings();return}if(e.key==='Escape'&&mode==='spectate'){stopSpectating();return}if(e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;if(e.key==='Escape'){if(skipStory()){e.preventDefault();return}if(mode==='play'&&!busy&&selected>=0){closeHint();render();return}if(mode==='play')showMenu(true);else if(mode==='menu'&&menuPaused&&s&&!s.winner){hard=s.hard;hideModal();route()}else if(mode==='settings')returnPage==='menu'?showMenu(menuPaused):(hideModal(),route());return}if(!active()||e.repeat)return;let k=e.key.toLowerCase();if(k==='q'||k==='e'){e.preventDefault();actShot('p',k==='q'?'p':'e')}else if(k==='f'&&selected>=0){playerItem(selected)}else if(/^[1-5]$/.test(k))inspect(+k-1);else if(k===' '){e.preventDefault();arm()}});
async function bootGame(){
 window.setBootProgress?.(30,'Игровые модули загружены…');
 await new Promise(resolve=>requestAnimationFrame(resolve));
 // The portal is HTML: do not create WebGL, room geometry or wait for all portraits
 // just to show the menu. The first active scene initializes the renderer.
 s=initial(0,false);if(!resumeOnline())showMenu(false);volumes();
 window.setBootProgress?.(100,'Готово');requestAnimationFrame(()=>{$('boot').hidden=true});
 // Decode portraits opportunistically without blocking the menu.
 const idle=fn=>window.requestIdleCallback?window.requestIdleCallback(fn):setTimeout(fn,80);
 const list=['vitya','rostik','helin','narek','gleb'];
 const warm=()=>{const key=list.shift();if(!key)return;portraitTexture(key);if(list.length)idle(warm)};
 idle(warm);
}
bootGame().catch(err=>{console.error(err);window.bootFailed?.()});
