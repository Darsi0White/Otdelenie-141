import test from 'node:test';
import assert from 'node:assert/strict';
import {newVent,turnBolt,ventOpen,SECRET_STAGE,ventVictoryRoute,ventActionAllowed,VITYA_WALL_LAYOUT} from '../vent-rules.mjs';
import {initial,replenish,CHAR,aiItem,aiTarget,validAmmoView,shot,ITEMS} from '../public-staging/rules-vent.mjs';
import {readFileSync} from 'node:fs';
test('four bolts with deliberate intervals, no alarm',()=>{
 const v=newVent();let n=0;
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){assert.equal(turnBolt(v,i,n,true),i===3&&j===2?'open':'turn');n+=900}
 assert(ventOpen(v));assert.equal(v.failed,false);
});
test('repeated rapid press across bolts warns twice then catches',()=>{
 const v=newVent();assert.equal(turnBolt(v,0,0,true),'turn');
 assert.equal(turnBolt(v,0,100,true),'warning');assert.equal(turnBolt(v,1,200,true),'warning');
 assert.equal(turnBolt(v,2,300,true),'caught');assert(v.failed);assert.equal(turnBolt(v,3,2000,true),'ignored');
});
test('slow down after warning; in duct cannot be killed by noise',()=>{
 const v=newVent();turnBolt(v,0,0,true);turnBolt(v,1,100,true);assert.equal(turnBolt(v,1,2400,true),'turn');assert.equal(v.impatience,0);
 const d=newVent();turnBolt(d,0,0,false);for(let n=1;n<12;n++)assert.equal(turnBolt(d,1,n*30,false),'jam');
 assert.equal(d.failed,false);assert.equal(turnBolt(d,1,1400,false),'turn');
});
test('Poisonika uses ordinary ammunition and AI, never receives any inventory items',()=>{
 assert.equal(CHAR[SECRET_STAGE].id,'poisonika');assert.deepEqual(CHAR[SECRET_STAGE].pool,[]);
 for(let g=0;g<30;g++){const s=initial(SECRET_STAGE,false);let rounds=0;for(let i=0;i<100&&!s.winner;i++){
 if(!s.queue.length){replenish(s);rounds++;assert(validAmmoView(s));assert.equal(s.actor.e.inv.length,0);assert(s.actor.p.inv.length>0);}
 assert.equal(aiItem(s,'e'),-1);const r=shot(s,s.turn,aiTarget(s,s.turn));assert(r);assert(validAmmoView(s));
 }assert(rounds>0);assert(s.winner);}
});
test('test site alone includes direct 3D bolts, no modal or noise meter',()=>{
 const s=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 assert.match(s,/register\(b,\{type:'vent-bolt'/);assert.match(s,/ductPick\(e\)/);assert.match(s,/start\(SECRET_STAGE,wasDemo\)/);assert.doesNotMatch(s,/vent-meter|secret-panel|sector-board/);
 assert.match(s,/start\(next,wasDemo\)/);assert.match(s,/state.stage===SECRET_STAGE\)return demo\?null:1/);
});

test('Poisonika hair uses the continuous sculpt only; no extra rear or temple clumps',()=>{
 const s=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 const features=s.slice(s.indexOf('function addHeadFeatures('),s.indexOf('function makeOpponent('));
 const actor=s.slice(s.indexOf('function makeOpponent('),s.indexOf('// Neck is seated into the shoulder geometry'));
 assert.doesNotMatch(features,/d.id==='poisonika'/);
 assert.doesNotMatch(actor,/d.id==='poisonika'/);
 assert.match(s,/d.id==='poisonika'&&dense\[i\]\[0\]<\.445/);
 assert.match(readFileSync(new URL('../public-staging/index.html',import.meta.url),'utf8'),/game-vent\.mjs\?v=veronika6/);
});

test('Trial balance: Rostik has 6 HP, Narek still 6 HP and all seven cards; strongest draws are rarer',()=>{
 assert.equal(initial(1).actor.e.max,6);
 assert.equal(initial(1).actor.p.max,5);
 assert.equal(initial(3).actor.e.max,6);
 assert.equal(ITEMS.elite.heal,2);
 assert.equal(CHAR[3].pool.length,7);
 let seed=21731,counts={};
 const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
 for(let i=0;i<2000;i++){
  const s=initial(3);replenish(s,rng);
  assert.equal(s.actor.e.inv.length,4);
  for(const id of s.actor.e.inv)counts[id]=(counts[id]||0)+1;
 }
 for(const id of CHAR[3].pool)assert(counts[id]>0);
 const share=(counts.sparky+counts.elite)/8000;
 assert(share>.17&&share<.24, 'Expected moderate reduction; got '+share);
 const src=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 assert.match(src,/poisonika\.webp\?v=approved3/);
 const portrait=readFileSync(new URL('../public-staging/assets/poisonika.webp',import.meta.url));
 assert(portrait.equals(Buffer.from(readFileSync(new URL('../poisonika-art.b64',import.meta.url),'utf8').trim(),'base64')));
});

test('room grate must be completely opened before victory; only the duct exit bolts remain independent',()=>{
 const v=newVent();
 assert.equal(ventVictoryRoute(v),'door');
 assert.equal(ventActionAllowed('vent-bolt',v,{duel:true}),true);
 for(let i=0;i<11;i++)turnBolt(v,Math.floor(i/3),i*900,true);
 assert.equal(ventVictoryRoute(v),'door');
 for(const type of ['vent-bolt','vent-grille','vent-door'])assert.equal(ventActionAllowed(type,v,{choice:true}),false);
 turnBolt(v,3,9900,true);
 assert.equal(ventVictoryRoute(v),'choice');
 assert.equal(ventActionAllowed('vent-bolt',v,{choice:true}),false);
 assert.equal(ventActionAllowed('vent-grille',v,{duel:true}),false);
 assert.equal(ventActionAllowed('vent-grille',v,{choice:true}),true);
 assert.equal(ventActionAllowed('vent-door',v,{choice:true}),true);
});

test('actual client victory and choice handlers replay the original exit cutscene, never allow room bolts post-win',async()=>{
 const {runInNewContext}=await import('node:vm');
 const src=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 function section(name,next){return src.slice(src.indexOf('function '+name+'('),src.indexOf('function '+next+'('))}
 const handlers=[
 section('nextRoomAfterVictory','transitionPose'),section('ventContext','ventHit'),
 section('ventVictory','ductPick'),section('finish','finishResults')
 ].join('\n');
 function scenario(v,isDemo=false){
  const events=[],els={},c={
   s:{stage:0,winner:'p'},demo:isDemo,mode:'play',ventRig:{},ventState:v,ventFlow:null,transitionAnim:null,prologue:null,horror:null,hoverObject:null,ventWarning:0,armed:false,held:null,busy:false,SECRET_STAGE,
   newVent,ventOpen,ventVictoryRoute,ventActionAllowed,performance:{now:()=>1},
   $:id=>els[id]??={hidden:false,style:{}},active:()=>false,closeHint:()=>{},paintVent:(rig,state,open)=>events.push(['grate',open]),clearHorror:()=>{},resetHorrorTiming:()=>{},dropHeld:()=>{},render:()=>{},log:x=>events.push(['log',x]),clearVentFlow:()=>{c.ventFlow=null},
   playCharacterVoice:()=>{},markCleared:()=>{},runTransition:(type,done)=>{events.push(['transition',type]);done()},delayAfterVoice:done=>done(),start:(stage,demo)=>events.push(['start',stage,demo]),finishResults:()=>events.push(['results'])
  };
  runInNewContext(handlers,c);c.finish();return {c,events,els};
 }
 const partial=newVent();turnBolt(partial,0,0,true);
 for(const demo of [false,true]){
  const {c,events,els}=scenario(partial,demo);
  assert.deepEqual(events,[['grate',false],['transition','fall'],['transition','exit'],['start',1,demo]]);
  assert.deepEqual(c.ventState.bolts,[0,0,0,0]);assert.equal(els.hoverlabel.hidden,true);
  assert.equal(c.ventCanInteract('vent-bolt'),false);
 }
 const opened=newVent();for(let i=0;i<12;i++)turnBolt(opened,Math.floor(i/3),i*900,true);
 for(const demo of [false,true]){
  const {c,events}=scenario(opened,demo);
  assert.equal(c.ventFlow.phase,'choice');assert.equal(c.ventCanInteract('vent-bolt'),false);
  assert.equal(c.ventCanInteract('vent-grille'),true);
  assert.deepEqual(events,[['transition','fall'],['grate',true],['log','']]);
  c.ventChoiceAction({type:'vent-door'});
  assert.deepEqual(events.slice(-2),[['transition','exit'],['start',1,demo]]);
 }
 assert.match(src,/if\(d.type==='vent-grille'\)return ventCanInteract\('vent-grille'\)\?'Пройти через вентиляцию':''/);
 assert.doesNotMatch(src,/Можно идти дальше или исследовать решётку/);
});

test('Vitya wall fittings and animated grille clear the wooden upright and each other',async()=>{
 const T=await import('../lib/three.module.mjs');
 const {runInNewContext}=await import('node:vm');
 const src=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 const material=new T.MeshBasicMaterial();
 const context={T,VITYA_WALL_LAYOUT,geocache:{},mat:()=>material,BLACK:()=>material,BRASS:()=>material,RUST:()=>material,glow:()=>material,
  room:new T.Group(),ventRig:null,ventState:null,exitDoor:new T.Group(),newVent,register:()=>{},sideSteel:material,i:0,sx:1,d:{accent:0},sign:()=>{}};
 const helpers=src.slice(src.indexOf('function group('),src.indexOf('function link('));
 const vent=src.slice(src.indexOf('function buildVent('),src.indexOf('function makeDuct('));
 const attach=src.slice(src.indexOf('function attachVent('),src.indexOf('function clearVentFlow('));
 const cabinet=src.slice(src.indexOf('let cab=group(room,i===0&&sx===1'),src.indexOf("sign(cab,sx===1?'СЕКТОР") );
 runInNewContext(helpers+'\n'+vent+'\n'+attach+'\n'+cabinet+'\nattachVent();globalThis.sector=cab;',context);
 const {room,ventRig,sector}=context;
 const bounds=o=>{room.updateMatrixWorld(true);return new T.Box3().setFromObject(o)};
 const upright=new T.Box3(new T.Vector3(4.165,-.005,1.36),new T.Vector3(4.355,4.045,1.50));
 const cabinetBounds=bounds(sector),ventBounds=bounds(ventRig.root);
 assert(ventBounds.max.z<1.36,'closed grate clears upright');
 assert(cabinetBounds.min.z>ventBounds.max.z+1,'box separated from grate');
 assert(!cabinetBounds.intersectsBox(upright));
 // Actual slat geometry: each tilted blade has a clear gap to its neighbour.
 const slats=ventRig.panel.children.slice(4,13);
 for(let i=1;i<slats.length;i++)assert(!bounds(slats[i-1]).intersectsBox(bounds(slats[i])),'slat faces cannot overlap');
 context.ventRig.panel.userData.openTarget=1;
 for(let f=0;f<80;f++){
  context.tickVentRig(ventRig);
  if(!ventRig.panel.visible)continue;
  const panelBounds=bounds(ventRig.panel);
  assert(!panelBounds.intersectsBox(upright),'opening panel intersects wood at frame '+f);
  assert(!panelBounds.intersectsBox(cabinetBounds),'opening panel intersects sector at frame '+f);
 }
 assert.equal(ventRig.panel.visible,false);
 assert.match(src,/if\(d.type==='vent-bolt'\)return ''/);
 assert.match(src,/if\(!h.textContent\)\{h.hidden=true;\$\('viewport'\).style.cursor='pointer';return\}/);
});

test('Veronichka sign, embedded shoulder joints, sleeve continuity and clean torso texture',async()=>{
 const T=await import('../lib/three.module.mjs');
 const {runInNewContext}=await import('node:vm');
 const src=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
 const material=new T.MeshStandardMaterial({color:0x292426});
 const c={T,CHAR,SECRET_STAGE,room:new T.Group(),geocache:{},matCache:{},sculptCache:new Map(),mat:()=>material,BLACK:()=>material,METAL:()=>material,BRASS:()=>material,portraitTexture:()=>new T.Texture(),torso:null,headPivot:null,leftArm:null,rightArm:null,opponentChair:null,batchMovingGroups:()=>{},addHeadFeatures:()=>{}};
 const code=[
  section('function group(','function textTexture('),
  section('const figWidth=','function surfaceStroke('),
  section('function makeOpponent(','function register('),
  section('function handMaterial(','function details('),
  section('function captureArm(','function clearBossReaction('),
  section('function solveClapArm(','function ensureHandClearance('),
  section('function makePoisonikaArm(','function buildVent(')
 ].join('\n');
 runInNewContext(code+"\n globalThis.actor=makeOpponent(SECRET_STAGE);globalThis.contour=sampleContour(actorLook[SECRET_STAGE].body,.49);",c);
 const {actor,torso,contour,leftArm,rightArm}=c;
 actor.updateWorldMatrix(true,true);
 assert.equal(CHAR[SECRET_STAGE].room,'ВЕРОНИЧКА');
 assert.match(src,/sign:'ВЕРОНИЧКА',weapon:'shotgun'/);
 const uv=torso.children.find(o=>o.isMesh&&Array.isArray(o.material)).geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)if(uv.getY(i)<.09){
  assert(uv.getX(i)>.33&&uv.getX(i)<.67,'portrait hands must not be sampled on lower torso');
 }
 const bounds=o=>{actor.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true)};
 for(const [arm,side] of [[leftArm,-1],[rightArm,1]]){
  // Shoulder centre is seated inside the actual elliptical torso at shoulder height.
  const half=(contour[2]-contour[1])*.5*1.18,depth=contour[3];
  assert((arm.a.position.x/half)**2+((arm.a.position.z+.082)/depth)**2<.8);
  const upper=arm.a.getObjectByName('PoisonikaUpperSleeve'),joint=arm.elbow.getObjectByName('PoisonikaElbowFabric'),fore=arm.elbow.getObjectByName('PoisonikaForeSleeve'),cuff=arm.elbow.getObjectByName('PoisonikaCuff'),wrist=arm.h.getObjectByName('PoisonikaWrist');
  assert(upper&&joint&&fore&&cuff&&wrist);
  for(const [x,y,z] of [[0,0,0],[.45,.2,side*.35],[-.65,-.3,side*.7],[1.1,0,side*.3]]){
   arm.a.rotation.set(x,y,z);arm.elbow.rotation.x=-x;
   assert(bounds(upper).intersectsBox(bounds(joint)),'upper sleeve separates at elbow');
   assert(bounds(joint).intersectsBox(bounds(fore)),'forearm separates at elbow');
   assert(bounds(fore).intersectsBox(bounds(cuff)),'cuff separates');
   assert(bounds(cuff).intersectsBox(bounds(wrist)),'wrist separates from cuff');
   for(const node of [upper,joint,fore,cuff,wrist])assert(node.geometry.attributes.position.array.every(Number.isFinite));
  }
 }
});

test('route hover labels appear only for the unlocked post-victory choice; bolt labels stay hidden',async()=>{
 const {runInNewContext}=await import('node:vm');
 const src=readFileSync(new URL('../public-staging/game-vent.mjs',import.meta.url),'utf8');
 const code=src.slice(src.indexOf('function interactionLabel('),src.indexOf('function pickClick('));
 const els={},c={s:{winner:null},ventFlow:null,settings:{tooltip:false},mode:'play',busy:false,hoverObject:null,lastPickAt:0,performance:{now:()=>1000},$:id=>els[id]??={hidden:true,style:{},classList:{toggle(){}}},window:{innerWidth:1000,innerHeight:800},ventCanInteract:type=>type==='vent-grille'&&c.ventFlow?.phase==='choice'};
 runInNewContext(code,c);
 assert.equal(c.interactionLabel({type:'vent-bolt'}),'');
 assert.equal(c.interactionLabel({type:'vent-grille'}),'');
 c.s.winner='p';c.ventFlow={phase:'choice'};
 assert.equal(c.interactionLabel({type:'vent-grille'}),'Пройти через вентиляцию');
 c.pick=()=>({userData:{interaction:{type:'vent-grille'}}});
 c.pickMove({clientX:500,clientY:500});
 assert.equal(els.hoverlabel.hidden,false);assert.equal(els.hoverlabel.textContent,'Пройти через вентиляцию');
 assert.equal(c.interactionLabel({type:'vent-door'}),'Следующая комната');
 assert.equal(c.interactionLabel({type:'vent-bolt'}),'');
});
