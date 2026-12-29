import * as THREE from '../lib/three.module.mjs';
import * as rules from '../rules.mjs';
import {ROSTIK_PORTRAIT} from '../rostik-portrait.mjs';
import {BEER_DATA} from '../beer.mjs';
import {freedomPose} from '../story.mjs';
import {characterVoiceCue,ROSTIK_PHONE_INTRO_MS} from '../voice.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const portraitImage=await loadImage(Buffer.from(ROSTIK_PORTRAIT.split(',')[1],'base64'));
if(portraitImage.width!==825||portraitImage.height!==1100)throw Error('Rostik texture decoding failed');
const portraitCanvas=createCanvas(825,1100),portraitContext=portraitCanvas.getContext('2d');
portraitContext.drawImage(portraitImage,0,0);
const pixels=portraitContext.getImageData(0,0,825,1100).data;
for(let i=3;i<pixels.length;i+=4)if(pixels[i]!==255)throw Error('Rostik texture must be fully opaque');
const els=new Map();
const get=id=>{if(!els.has(id))els.set(id,{clientWidth:1366,clientHeight:768,style:{},dataset:{},classList:{toggle(){}}});return els.get(id)};
globalThis.document={createElement(){return createCanvas(256,256)},getElementById:get};
globalThis.window={devicePixelRatio:1};
const pendingPortraits=new Map();
THREE.TextureLoader.prototype.load=function(url,onLoad){let tex=new THREE.Texture();tex.userData.file=url;if(onLoad)pendingPortraits.set(url,[tex,onLoad]);return tex};
const fullCode=fs.readFileSync(new URL('../game.mjs',import.meta.url),'utf8');
const hostSrc=fullCode.slice(fullCode.indexOf('function makeStreamHost('),fullCode.indexOf('let streamOverlaySignature='));
const code=fullCode.split('const game=$(\'game\')')[0].replace(/^import .*$/gm,'');
const test=`
const settings={quality:'medium',brightness:1.04,motion:true,grain:true,tooltip:true};const game={classList:{toggle(){},add(){},remove(){}}};let s=null,armed=false,mode='play',busy=false,demo=false;const sounds={},voiceGate={busy:false};let soundCalls=[];function sound(id){soundCalls.push(id)}function render(){if(s)syncScene(s)}
function active(){return true}
renderer={setPixelRatio(){},shadowMap:{},setSize(){},toneMappingExposure:1};scene=new T.Scene();camera=new T.PerspectiveCamera(59,1366/768,.05,50);camera.position.set(0,2.16,2.98);camera.lookAt(0,.82,-3.02);scene.add(camera);setupViewRig();camera.updateMatrixWorld(true);
const assert=(v,msg)=>{if(!v)throw Error(msg)};
function finite(o){o.traverse(x=>{assert([...x.position.toArray(),...x.quaternion.toArray(),...x.scale.toArray()].every(Number.isFinite),'invalid transform')})}
let models=0,poses=0,shots=0;
for(let stage=0;stage<5;stage++){
 assert(reactionAllowed(stage,{actor:'e',target:'p',v:1,loss:1})===(stage!==3),'live damage reaction room '+stage);
 assert(reactionAllowed(stage,{actor:'e',target:'p',v:0,loss:0})===(stage===3),'blank shot reaction room '+stage);
 for(let v of [0,1])for(let r of [{actor:'p',target:'p',v,loss:v},{actor:'p',target:'e',v,loss:v},{actor:'e',target:'e',v,loss:v},{actor:'e',target:'p',v:1,loss:0},null])assert(!reactionAllowed(stage,r),'incorrect boss reaction room '+stage);
}
for(let stage=0;stage<5;stage++){
 s=initial(stage,false);replenish(s);syncScene(s);scene.updateMatrixWorld(true);
 assert(itemModels.length===8,'initial item count');
 // All five rooms: non-overlapping lamp frames and no self-shadowed emissive parts.
 const lanterns=[];room.traverse(o=>{if(o.userData.lantern)lanterns.push(o)});
 assert(lanterns.length===4,'four wall lanterns room '+stage);
 for(const l of lanterns){
  const ring=l.getObjectByName('LanternContinuousFrame'),glass=l.getObjectByName('LanternGlass');
  assert(ring&&glass&&ring.geometry.parameters.shapes.holes.length===1,'continuous frame');
  assert(l.children.filter(o=>o.isMesh).length===3,'no overlapping separate trim');
  assert(l.children.filter(o=>o.isMesh).every(o=>!o.receiveShadow&&!o.castShadow),'no lantern shadow acne');
  assert(new T.Box3().setFromObject(glass).getSize(new T.Vector3()).length()>0,'solid lens');
 }
 for(const a of [leftArm,rightArm]){
  const h=a.h;assert(h.getObjectByName('AnatomicalThumb'),'one sculpted thumb');
  for(let i=0;i<4;i++){const f=h.getObjectByName('AnatomicalFinger'+i);assert(f&&f.geometry.morphAttributes.position.length===1&&!f.material.flatShading,'continuous sculpted finger')}
 }
 if(stage===2){
  const shelf=room.getObjectByName('AlfredoDisplayShelf'),names=['AlfredoBlueWig','AlfredoGoldenMechanic','AlfredoCinemaAward'];const props=names.map(n=>shelf.getObjectByName(n));assert(props.every(Boolean),'new single shelf props');
  const bounds=props.map(o=>new T.Box3().setFromObject(o));for(let n=0;n<bounds.length;n++)for(let j=n+1;j<bounds.length;j++)assert(!bounds[n].intersectsBox(bounds[j]),'shelf props overlap');
  for(let n=0;n<2;n++){assert(bounds[n].min.y>=1.708&&bounds[n].max.y<2.39,'wig/mechanic fits shelf');assert(bounds[n].min.x>-3.85&&bounds[n].max.x<-2.31,'prop inside shelf posts')}
  assert(bounds[2].min.y>=2.46&&bounds[2].max.y<3.19,'cinema trophy on upper shelf');
  const mag=weapon.getObjectByName('RifleMagazine');assert(mag&&mag.parent===weapon,'attached rifle magazine');chargeDisplay(2,2);
  for(let j=0;j<=32;j++){tickRifleReload(loadAnim.start+j/32*loadAnim.duration);assert(Math.abs(new T.Box3().setFromObject(weapon).min.y-1.145)<.004,'rifle grounded through reload');assert(mag.position.y>=-.064&&mag.position.y<=0,'mag stays attached');finite(weapon)}
  finishCharge();assert(mag.position.y===0&&weapon.visible,'reload resets');
 }
 if(stage===3){
  for(const hard of [false,true]){s.hard=hard;chargeDisplay(2,3);const f=loadAnim.mortar;assert(f&&f.balls.length===5,'mortar uses five projectiles');assert(f.balls.every((b,i)=>b.userData.ammoVisualKind==='cannon'&&b.userData.shellType===(hard?null:i<2?1:0)),'mortar load shows composition only, neutral hardcore');
   if(!hard)assert(f.balls.every((b,i)=>b.children[0].material.color.getHex()===(i<2?0xde362f:0x6ab8ed)),'two red and three blue visible mesh colors');
   for(let j=0;j<64;j++){tickMortarReload(loadAnim.start+j/64*loadAnim.duration);assert(f.balls.filter(b=>b.visible).length<=1,'one cannonball enters mortar at once');finite(f.root)}
   finishCharge();assert(weapon.visible&&!f.root.parent,'mortar animation cleanup')
  }s.hard=false;
 }
 for(const v of [0,1,null]){const a=fxShell(null,v);assert(a.userData.ammoVisualKind===weaponKind&&a.userData.shellType===v,'weapon-specific inspection prop');let b=new T.Box3().setFromObject(a).getSize(new T.Vector3());if(stage===3)assert(Math.abs(b.x-b.z)<.01&&Math.abs(b.x-b.y)<.01,'spherical cannonball');if(stage===2)assert(b.z>b.x*3,'slender rifle cartridge');if(stage===1)assert(b.z>.39&&b.z>b.x*4,'long distinct sniper cartridge')}
 if(stage===4){const award=room.getObjectByName('GlebSlayKingTrophy');assert(award,'Slay King trophy');let b=new T.Box3().setFromObject(award);assert(b.min.y>=.864&&b.max.y<1.402,'trophy fit shelf');assert(!torso.children.find(o=>o.isMesh&&Array.isArray(o.material))?.material[0].map||torso.children.find(o=>o.isMesh&&Array.isArray(o.material))?.material[0].map!==portraitTexture('gleb'),'no duplicated portrait hands on shirt')}
 const head=headPivot.getObjectByName('CharacterHead');
 assert(head&&head.parent===headPivot&&head.visible&&!head.frustumCulled,'persistent head geometry '+stage);
 assert(head.geometry.boundingBox&&head.geometry.boundingSphere&&head.geometry.boundingSphere.radius>0,'explicit head bounds '+stage);
 assert(head.geometry.attributes.position.array.every(Number.isFinite),'finite head geometry '+stage);
 const frontMap=head.material[0].map;assert(head.material[0].alphaTest===0&&!head.material[0].transparent&&frontMap.userData.opaquePortrait,'all heads opaque before decode');
 const data=frontMap.image.getContext('2d').getImageData(0,0,825,1100).data;assert(data.filter((v,i)=>i%4===3).every(v=>v===255),'fully opaque fallback '+stage);
 if(stage===1){
  assert(head.material[0].alphaTest===0&&head.material[0].map===portraitTexture('rostik'),'Rostik head stays opaque even while texture loads');
  assert(head.material[0].map.userData.file===ROSTIK_PORTRAIT,'Rostik uses embedded opaque portrait');
  const picture=room.getObjectByName('RostikPicture');assert(picture.children.some(o=>o.isMesh&&o.material.map===head.material[0].map),'wall art shares safe portrait');
  const prevPos=camera.position.clone(),prevQ=camera.quaternion.clone(),prevAspect=camera.aspect,prevFov=camera.fov;
  for(const aspect of [.52,.75,1.77]){
   const narrow=aspect<.85;camera.aspect=aspect;camera.fov=narrow?82:59;camera.updateProjectionMatrix();
   camera.position.set(0,narrow?2.36:2.16,narrow?3.75:3.04);
   camera.lookAt(camera.position.clone().add(new T.Vector3(0,Math.sin(-.22),-Math.cos(-.22))));camera.updateMatrixWorld(true);
   for(const pitch of [-.10,0,.14]){
    headPivot.rotation.x=pitch;scene.updateMatrixWorld(true);
    const face=head.localToWorld(new T.Vector3(...facePoint(actorLook[1],.50,.24)));
    const ndc=face.clone().project(camera);
    assert(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1,'Rostik head is in view '+aspect);
    const ray=new T.Raycaster(camera.position,face.clone().sub(camera.position).normalize());
    const hit=ray.intersectObjects(room.children,true).find(h=>h.object.visible);
    assert(hit?.object===head,'Rostik head must be visible from seat '+aspect+' '+pitch+' '+hit?.object?.name);
   }
  }
  headPivot.rotation.x=0;camera.position.copy(prevPos);camera.quaternion.copy(prevQ);camera.aspect=prevAspect;camera.fov=prevFov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 }
 // Hairstyle is part of the continuous portrait; no protruding detached lock meshes.
 headPivot.traverse(o=>{if(o.isMesh)assert(o.geometry.type!=='SphereGeometry','detached hair geometry room '+stage)});
 for(let frame=0;frame<24;frame++){
  opponent.position.y=1.10+.012*Math.sin(frame*.5);opponent.rotation.set(frame%2?.025:0,.021*Math.sin(frame*.3),0);
  restoreArm(leftArm,leftArm.rest);restoreArm(rightArm,rightArm.rest);
  if(frame%3===0){leftArm.a.rotation.z=.36;rightArm.a.rotation.z=-.36}
  ensureHandClearance();scene.updateMatrixWorld(true);
  for(const a of [leftArm,rightArm]){
   const b=new T.Box3().setFromObject(a.h,true);
   assert(b.min.y>=1.121,'hand penetrates table room '+stage+' '+frame+' '+b.min.y);
   assert(b.min.y<1.38,'idle hand floats room '+stage+' '+b.min.y);
   assert(a.elbow.position.equals(a.elbow.position.clone())&&a.a.scale.y===1&&a.elbow.scale.y===1,'arm not stretched');
  }
 }
 opponent.position.set(0,1.10,-1.87);opponent.rotation.set(0,0,0);
 restoreArm(leftArm,leftArm.rest);restoreArm(rightArm,rightArm.rest);ensureHandClearance();scene.updateMatrixWorld(true);

 assert(targetModels.length===0,'round targets should not exist');
 assert(weaponKind===['pump','sniper','rifle','cannon','shotgun'][stage],'weapon mismatch');
 const signMesh=room.getObjectByName('RoomSign');assert(signMesh?.material.map.image.width===2048&&signMesh.material.isMeshBasicMaterial,'sharp room sign');
 const wallTextures=[];room.traverse(o=>{if(o.isMesh&&o.material.bumpMap)wallTextures.push(o.material.bumpMap)});assert(wallTextures.length&&wallTextures.every(t=>t.image.width===1024),'high-res continuous plaster');
 for(const aspect of [1.777,1.46,.75]){const original=camera.aspect;camera.aspect=aspect;camera.updateProjectionMatrix();for(let x of [-1.33,0,1.33])for(let y of [-.10,.10]){let p=signMesh.localToWorld(new T.Vector3(x,y,0)),ndc=p.clone().project(camera);assert(Math.abs(ndc.x)<1.02&&Math.abs(ndc.y)<1.02,'room sign outside view '+stage+' '+aspect+' '+ndc.toArray());let hit=new T.Raycaster(camera.position,p.clone().sub(camera.position).normalize()).intersectObjects(room.children,true).find(h=>h.object.visible);assert(hit?.object===signMesh,'room sign occluded '+stage+' '+aspect+' '+x+','+y+' '+hit?.object?.name+' '+hit?.object?.parent?.name+' '+hit?.point?.toArray()+' target '+p.toArray())}camera.aspect=original;camera.updateProjectionMatrix();}

 const chair=opponentChair;assert(chair.parent===room&&!opponent.getObjectByName('StationaryChair'),'stationary chair');
 let chairMatrix=chair.matrixWorld.clone();transitionAnim={type:'fall',start:0,duration:1250};tickTransition(650,new T.Vector3(),new T.Vector3());scene.updateMatrixWorld(true);assert(chair.matrixWorld.equals(chairMatrix),'chair moved during fall');transitionAnim=null;opponent.position.set(0,1.10,-1.87);opponent.rotation.set(0,0,0);scene.updateMatrixWorld(true);
 const lights=[];room.traverse(o=>{if(o.isPointLight||o.isSpotLight)lights.push(o)});const key=lights.find(o=>o.isSpotLight);assert(key.position.x===0,'asymmetric key');
 for(const l of lights){let pos=l.getWorldPosition(new T.Vector3());if(Math.abs(pos.x)>.05)assert(lights.some(q=>{let b=q.getWorldPosition(new T.Vector3());return Math.abs(pos.x+b.x)<.06&&Math.abs(pos.z-b.z)<.06&&Math.abs(pos.y-b.y)<.06&&l.color.equals(q.color)&&l.intensity===q.intensity}),'asymmetric fixture')}

 if(stage===0){const buffet=room.getObjectByName('VityaBakeryBuffet'),counter=room.getObjectByName('VityaBreadCounter');assert(buffet&&counter,'full bakery buffet');let n=0;room.traverse(o=>{if(o.name==='BakeryPastry')n++});assert(n===48,'48 decorative pastries '+n)}
 if(stage===3){for(let name of ['ArenaBannerBlue','ArenaBannerRed','ArenaMiniature','ArenaCardCollection','ArenaChest','ArenaTrophy','ArenaElixir0','ArenaElixir1','ArenaElixir2'])assert(room.getObjectByName(name),'missing arena decor '+name);let towers=0;room.traverse(o=>{if(o.name==='ArenaTower')towers++});assert(towers===4,'arena towers');}
 if(stage===3){
  // Sight lines to the title and every card corner must not hit a wall beam or pipe.
  for(const name of ['ArenaCardTitle',...Array.from({length:6},(_,n)=>'ArenaCardFace'+n)]){
   let face=room.getObjectByName(name);assert(face,'missing readable face '+name);const dims=face.geometry.parameters;
   for(const seat of [[0,2.16,3.04],[0,2.36,3.75],[.008,2.16,3.20]])for(const x of [-dims.width*.45,0,dims.width*.45])for(const y of [-dims.height*.45,0,dims.height*.45]){
    let origin=new T.Vector3(...seat),dest=face.localToWorld(new T.Vector3(x,y,0));let hit=new T.Raycaster(origin,dest.clone().sub(origin).normalize()).intersectObjects(room.children,true).find(h=>h.object.visible);
    assert(hit?.object===face,'card board occluded '+name+' '+seat+' '+x+','+y+' by '+hit?.object?.name+' '+hit?.object?.parent?.name+' at '+hit?.point?.toArray());
   }
  }
 }
 if(stage===1){
 const decor=room.getObjectByName('RostikInterior');assert(decor,'Rostik room missing');
 for(const [name,point] of [['RostikPoster',[-2.37,3.02,-4.31]],['RostikSofa',[-1.99,1.63,-3.77]],['RostikBookshelf',[-3.19,2.10,-2.16]],['RostikPlush',[1.58,1.63,-3.23]]]){
  const obj=room.getObjectByName(name);assert(obj,'missing '+name);const world=new T.Vector3(...point),ndc=world.clone().project(camera);
  assert(Math.abs(ndc.x)<1.02&&Math.abs(ndc.y)<1.02,'out of view '+name+' '+ndc.toArray());
  let hit=new T.Raycaster(camera.position,world.clone().sub(camera.position).normalize()).intersectObjects(room.children,true).find(h=>h.object.visible&&h.distance<world.distanceTo(camera.position)+.15);
  assert(hit&&(()=>{for(let q=hit.object;q;q=q.parent)if(q===obj)return true;return false})(),'occluded '+name+' '+hit?.object?.parent?.name);
 }
 }
 if(stage===3){
  assert(!beginBossReaction(3,{actor:'e',target:'p',v:1,loss:1},100),'Narek should not throw after live hit');
  const ms=beginBossReaction(3,{actor:'e',target:'p',v:0,loss:0},100);
  assert(ms>0&&bossReaction?.paper&&bossReaction?.words,'Narek throws after blank shot at player');
  const reaction=bossReaction;
  for(const t of [.2,.45,.6,.85]){
   tickBossReaction(100+ms*t);ensureHandClearance();finite(reaction.paper);finite(leftArm.a);finite(rightArm.a);
   if(t===.6)assert(reaction.paper.visible&&reaction.words.material.opacity>.9,'paper and words visible');
  }
  tickBossReaction(100+ms+1);
  assert(!bossReaction&&!reaction.paper.parent&&!reaction.words.parent,'Narek reaction cleans up');
 }

 if(stage===4){
  const decor=room.getObjectByName('GlebInterior');
  assert(decor,'final room missing its custom interior');assert(!decor.getObjectByName('GlebComputer')&&!decor.getObjectByName('GlebComputerStand'),'white tower removed');assert(slavikRig?.root.name==='SlavikRobot'&&slavikRig.root.getObjectByName('SlavikHeart')&&slavikRig.root.getObjectByName('SlavikFace'),'Slavik reference features');
  const props=['GlebWallCabinet','GlebModelCar','GlebIvy','GlebFigureRed','GlebFigureBlue','GlebFishBowl','GlebShelfPhoto','GlebNoirPoster','GlebDisplayShelf'];
  for(const name of props){const obj=decor.getObjectByName(name);assert(obj,'missing '+name);finite(obj);}
  assert(glebFishRig?.root.name==='GlebBetta'&&glebFishRig.root.getObjectByName('BettaTailFin'),'red-blue animated betta');
  assert(tolikRig?.root.name==='Tolik'&&tolikRig.root.getObjectByName('TolikHead'),'original animated Tolik');
  const bowl=decor.getObjectByName('GlebFishBowl'),tankInverse=new T.Matrix4(),fishPoint=new T.Vector3(),worldPoint=new T.Vector3();
  const profile=[[0,.03],[.007,.17],[.055,.224],[.145,.262],[.265,.244],[.355,.182],[.385,.147]];
  function radiusAt(y){for(let i=1;i<profile.length;i++)if(y<=profile[i][0])return T.MathUtils.lerp(profile[i-1][1],profile[i][1],(y-profile[i-1][0])/(profile[i][0]-profile[i-1][0]));return 0}
  const fixtures=[...[-2.05,2.05].flatMap(x=>[-1.40,1.40].map(z=>new T.Box3(new T.Vector3(x-.12,0,z-.12),new T.Vector3(x+.12,.90,z+.12)))),new T.Box3(new T.Vector3(-.44,0,2.78),new T.Vector3(.44,.8,4)),new T.Box3(new T.Vector3(-3.64,0,-2.90),new T.Vector3(-2.78,2.9,-1.98))];
  const top=new T.Box3(new T.Vector3(-2.39,.90,-1.78),new T.Vector3(2.39,1.24,1.78));
  let swimMin=Infinity,swimMax=-Infinity,ranLeft=false,ranRight=false,ranUnder=false;
  for(let n=0;n<640;n++){
   poseBetta(glebFishRig,n/40);poseTolik(tolikRig,n/40);scene.updateMatrixWorld(true);finite(glebFishRig.root);finite(tolikRig.root);tankInverse.copy(bowl.matrixWorld).invert();
   glebFishRig.root.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position;for(let j=0;j<pos.count;j++){fishPoint.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).applyMatrix4(tankInverse);const r=Math.hypot(fishPoint.x,fishPoint.z);assert(fishPoint.y>.06&&fishPoint.y<.294&&r<radiusAt(fishPoint.y)-.004,'betta leaves water '+n+' '+fishPoint.toArray())}});
   swimMin=Math.min(swimMin,glebFishRig.root.position.x);swimMax=Math.max(swimMax,glebFishRig.root.position.x);
   const b=new T.Box3().setFromObject(tolikRig.root,true);assert(b.min.y>=-.002&&b.max.y<.88,'Tolik floor/height '+n+' '+b.min.y+' '+b.max.y);assert(b.min.x>-4&&b.max.x<4&&b.min.z>-1.2&&b.max.z<2.78,'Tolik leaves free path '+n+' '+b.min.toArray()+' '+b.max.toArray());
   assert(!top.intersectsBox(b)&&fixtures.every(f=>!f.intersectsBox(b)),'Tolik intersects furniture '+n+' '+b.min.toArray()+' '+b.max.toArray());ranLeft ||= tolikRig.root.position.x<-2.6;ranRight ||= tolikRig.root.position.x>2.8;ranUnder ||= Math.abs(tolikRig.root.position.x)<1&&tolikRig.root.position.z<1;
  }
  assert(swimMax-swimMin>.14&&ranLeft&&ranRight&&ranUnder,'complete ambient swim/run loops');
  poseBetta(glebFishRig,0);poseTolik(tolikRig,0);scene.updateMatrixWorld(true);
  console.log('PASS: 640 frames: betta stays submerged inside glass; Tolik runs on floor beneath table and across side aisles without furniture collisions.');
  // Objects must not be in the table or in the player's physical access aisle.
  const tableArea=new T.Box3(new T.Vector3(-2.39,0,-1.8),new T.Vector3(2.39,4,1.8));
  for(const name of props){const box=new T.Box3().setFromObject(decor.getObjectByName(name));assert(!box.intersectsBox(tableArea),'decor on table '+name);}
  const old=camera.clone(),screen=monitorRig.children.find(o=>o.isMesh&&o.material.map===monitorTexture);
  const descendant=(o,g)=>{for(let q=o;q;q=q.parent)if(q===g)return true;return false};
  function firstHit(dest){return new T.Raycaster(camera.position,dest.clone().sub(camera.position).normalize()).intersectObjects(room.children,true).find(h=>h.object.visible)}
  // Every screen corner and player-health row must be visible at actual seated positions.
  for(const aspect of [2.12,1.777,1.46,1.15,.75,.60,.52]){
   const narrow=aspect<.85,z=narrow?3.75:aspect<1.25?3.45:aspect<1.65?3.20:3.04,y=narrow?2.36:2.16;
   camera.aspect=aspect;camera.fov=narrow?82:aspect<1.3?68:59;camera.position.set(0,y,z);camera.lookAt(0,y-1.28,z-6);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   setMonitorPark(0);scene.updateMatrixWorld(true);
   for(let xx of [-.40,-.2,0,.2,.4])for(let yy of [-.25,0,.25]){
    const dest=screen.localToWorld(new T.Vector3(xx,yy,0)),ndc=dest.clone().project(camera);
    assert(Math.abs(ndc.x)<1.02&&Math.abs(ndc.y)<1.02,'Gleb TV clipped '+aspect+' '+ndc.toArray());
    const hit=firstHit(dest);assert(hit?.object===screen,'Gleb TV blocked '+aspect+' '+hit?.object?.name+' '+hit?.object?.parent?.name);
   }
   if(aspect===1.777){
    const face=slavikRig.root.getObjectByName('SlavikFace'),pt=face.localToWorld(new T.Vector3(0,.15,.035)),ndc=pt.clone().project(camera),hit=firstHit(pt);assert(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1&&hit&&descendant(hit.object,slavikRig.root),'Slavik face must be visible from seat');
    for(const name of props.slice(0,8)){
     const obj=decor.getObjectByName(name),b=new T.Box3().setFromObject(obj),c=b.getCenter(new T.Vector3()),d=b.getSize(new T.Vector3());let visible=0;
     for(let xx of [-.30,0,.30])for(let yy of [-.25,0,.25]){
      const dest=c.clone().add(new T.Vector3(xx*d.x,yy*d.y,0)),ndc=dest.clone().project(camera),hit=firstHit(dest);
      if(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1&&hit&&descendant(hit.object,obj))visible++;
     }
     assert(visible>=(name==='GlebIvy'?3:7),'Gleb display obscured '+name+' '+visible);
    }
   }
   // The monitor retracts before the player reaches it; all new furniture stays out of the walking path.
   const colliders=['GlebWallCabinet','GlebDisplayShelf','GlebNoirPoster'].map(n=>new T.Box3().setFromObject(decor.getObjectByName(n)).expandByScalar(.20));colliders.push(new T.Box3().setFromObject(slavikRig.root).expandByScalar(.20));
   for(let n=0;n<=100;n++){
    const t=n/100,pose=transitionPose('exit',t,z,y);setMonitorPark(T.MathUtils.smoothstep(t,0,.30));scene.updateMatrixWorld(true);
    assert(!new T.Box3().setFromObject(monitorRig).expandByScalar(.20).containsPoint(pose.pos),'Gleb monitor blocks exit '+aspect+' '+t);
    assert(colliders.every(b=>!b.containsPoint(pose.pos)),'Gleb furniture blocks exit '+aspect+' '+t);
    const entry=transitionPose('entry',t,z,y);assert(colliders.every(b=>!b.containsPoint(entry.pos)),'Gleb furniture blocks entry '+aspect+' '+t);
   }
  }
  camera.copy(old);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);setMonitorPark(0);scene.updateMatrixWorld(true);
  console.log('PASS: Gleb original decor, visibility, mobile TV and unobstructed transitions.');
 }
 if(stage===4){s.actor.e.shield=1;s.actor.e.armorId='helmet';updateEquipment(s);scene.updateMatrixWorld(true);let bb=new T.Box3().setFromObject(equipped.helmet);assert(bb.getSize(new T.Vector3()).x>.68&&bb.getSize(new T.Vector3()).x<.95,'wearable helmet size');assert(equipped.helmet.parent===headPivot,'helmet on head');s.actor.e.shield=0;updateEquipment(s);assert(!equipped.helmet,'helmet removed');
 let r={actor:'p',target:'e',v:1,power:2,loss:2};assert(!beginBossReaction(4,r,100),'player damage must not trigger RPG');
 const clapDuration=beginBossReaction(4,{actor:'e',target:'p',v:1,loss:1},100);
 assert(clapDuration>=2250&&bossReaction?.stage===4,'Gleb applause lasts through recording');
 for(const dt of [0,300,800,1250,1800,2250]){tickBossReaction(100+dt);ensureHandClearance();finite(leftArm.a);finite(rightArm.a);}
 tickBossReaction(100+clapDuration+1);assert(!bossReaction,'Gleb applause returns to idle');

 for(let target of ['p','e'])for(let live of [0,1]){
  prepareEnemyShot(target,true);let aim=enemyAim,initialY=opponent.position.y;
  for(let dt=0;dt<=1080;dt+=30){
   tickEnemyAim(aim.start+dt);finite(aim.launcher);finite(leftArm.a);finite(rightArm.a);
   if(aim.launcher.visible){
    const c=aim.launcher.position,local=torso.worldToLocal(c.clone());assert(local.x>.48||local.z>.67,'launcher sweeps THROUGH torso '+dt+' '+local.toArray());
    const rightSocket=aim.launcher.localToWorld(new T.Vector3(target==='p'?-.08:.08,-.13,target==='p'?.14:-.16));
    const gripError=rightArm.h.localToWorld(new T.Vector3(0,0,.083)).distanceTo(rightSocket);
    assert(gripError<.13,'launcher slips out of primary hand '+target+' '+dt+' '+gripError);
   }
  }
  assert(aim.launcher.visible&&!weapon.visible&&opponent.position.y>initialY+.3,'stand and draw launcher');
  if(target==='p')assert(leftArm.h.localToWorld(new T.Vector3(0,0,.083)).distanceTo(aim.launcher.localToWorld(new T.Vector3(.08,-.08,.055)))<.13,'launcher support grip stays attached');
  animateShot('e',target,live,true);let a=shotAnim;
  assert(a.rocket===!!live&&!!a.flash===!!live&&!!a.projectile===!!live,'RPG projectile/explosion only on live');assert(live||a.smoke.length===0,'blank must not explode');
  if(live){let first=a.projectile.position.clone();updateShotFx(a.start+210);assert(a.projectile.visible&&a.projectile.position.distanceTo(first)>.03,'projectile visibly travels');updateShotFx(a.start+421);assert(!a.projectile.visible&&a.impact.visible,'impact after flight');}
  for(let dt=450;dt<=930;dt+=30){tickEnemyAim(a.start+dt);finite(aim.launcher);}
  updateShotFx(a.start+a.duration+1);assert(!enemyAim&&!aim.launcher.parent&&weapon.visible,'launcher cleanup');assert(!a.projectile?.parent&&!a.impact?.parent,'projectile cleanup');
 }
 }
 const playerSeat=playerChair;assert(playerSeat.parent===room,'stationary player chair');
 let base=playerSeat.matrixWorld.clone();
 for(const seatZ of [3.04,3.75])for(let n=0;n<=100;n++){
  let pose=playerFallPose(n/100,seatZ,2.16);assert(pose.pos.y>=.2&&pose.pos.z>1.8&&Number.isFinite(pose.roll),'fall must stay above floor and outside table');
  if(n===100){assert(pose.pos.y<.3&&pose.pos.x<-.8&&Math.abs(pose.roll)>1.2,'fall lands sideways on floor')}
 }
 for(const seatZ of [3.04,3.45,3.75])for(let n=0;n<=100;n++){
  let t=n/100,pos=new T.Vector3(0,2.16,seatZ),dir=new T.Vector3();
  transitionAnim={type:'exit',start:0,duration:100};tickTransition(n,pos,dir);scene.updateMatrixWorld(true);
  let pose=transitionPose('exit',t,seatZ).pos,bb=new T.Box3().setFromObject(monitorRig).expandByScalar(.26);
  assert(!bb.containsPoint(pose),'victory path intersects TV '+stage+' '+t+' '+pose.toArray());
 }
 assert(playerSeat.matrixWorld.equals(base),'player chair must stay put');assert(monitorRig.position.distanceTo(monitorMount.park)<.001,'monitor parked');setMonitorPark(0);transitionAnim=null;scene.updateMatrixWorld(true);
 const monitor=monitorRig.getWorldPosition(new T.Vector3());assert((stage===1?monitor.x>1.8&&monitor.x<2.4&&monitor.y>2.7&&monitor.y<3.12&&monitor.z< -4:monitor.x>2.8&&monitor.x<3.2)&&monitorRig.userData.wallMount==='right','TV must be mounted on right wall');assert(leftArm.h.userData.thumbSide===1&&rightArm.h.userData.thumbSide===-1,'thumbs point inward');
 const screen=monitorRig.children.find(o=>o.isMesh&&o.material.map===monitorTexture);assert(screen,'CRT screen mesh');const savedAspect=camera.aspect;camera.aspect=1.46;camera.updateProjectionMatrix();for(let x of [-.405,.405]){let edge=monitorRig.localToWorld(new T.Vector3(x,0,.209)).project(camera);assert(Math.abs(edge.x)<1.02,'TV out of centered frame')}camera.aspect=savedAspect;camera.updateProjectionMatrix();let origin=monitorRig.localToWorld(new T.Vector3(0,.01,2));let dst=screen.getWorldPosition(new T.Vector3());let hits=new T.Raycaster(origin,dst.clone().sub(origin).normalize()).intersectObject(monitorRig,true);assert(hits[0]?.object===screen,'CRT screen occluded');
 if(stage===1){
  // Test actual seated viewpoints and every part of the screen, including the player name at top.
  const old=camera.clone(),savedFov=camera.fov;
  for(const aspect of [1.777,1.46,1.15,.75]){
   const narrow=aspect<.85,z=narrow?3.75:aspect<1.25?3.45:aspect<1.65?3.20:3.04,y=narrow?2.36:2.16;
   camera.aspect=aspect;camera.fov=narrow?82:aspect<1.3?68:59;camera.position.set(0,y,z);camera.lookAt(0,y-1.28,z-6);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   for(const xx of [-.40,-.26,0,.26,.40])for(const yy of [-.25,-.16,0,.16,.25]){
    const dest=screen.localToWorld(new T.Vector3(xx,yy,0)),ndc=dest.clone().project(camera);
    assert(Math.abs(ndc.x)<1.02&&Math.abs(ndc.y)<1.02,'TV clipped from seat '+aspect+' '+ndc.toArray());
    const hit=new T.Raycaster(camera.position,dest.clone().sub(camera.position).normalize()).intersectObjects(room.children,true).find(h=>h.object.visible);
    assert(hit?.object===screen,'Rostik monitor blocked '+aspect+' '+xx+','+yy+' by '+hit?.object?.name+' '+hit?.object?.parent?.name+' '+hit?.point?.toArray());
   }
  }
  camera.copy(old);camera.fov=savedFov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }

 for(let rep=0;rep<12;rep++){
  s.actor.p.inv=Array.from({length:5},(_,i)=>COMMON[(rep+i)%COMMON.length]);s.actor.p.slots=[0,1,2,3,4,5].filter(n=>n!==rep%6);
  s.actor.e.inv=Array.from({length:5},(_,i)=>CHAR[stage].pool[(rep+i)%CHAR[stage].pool.length]);s.actor.e.slots=[0,1,2,3,4,5].filter(n=>n!==(rep+2)%6);
  syncScene(s);scene.updateMatrixWorld(true);
  let objects=[...itemModels,weapon],boxes=objects.map(o=>new T.Box3().setFromObject(o));
  for(const a of [leftArm,rightArm]){let hand=new T.Box3().setFromObject(a.h);for(let o of itemModels.filter(o=>o.userData.interaction.side==='e'))assert(!hand.intersectsBox(new T.Box3().setFromObject(o)),'idle hand intersects '+o.userData.interaction.id+' room '+stage)}
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert(!boxes[i].intersectsBox(boxes[j]),'overlap room '+stage+' '+objects[i].userData.interaction.id+' '+objects[j].userData.interaction.id);
  for(let o of objects){o.traverse(x=>{if(x.isMesh)assert(x.geometry.attributes.position.array.every(Number.isFinite),'invalid mesh')});models++}
 }
 for(let target of ['p','e']){
  assert(!readyToShoot(),'shot without pickup');holdWeapon();armed=true;assert(readyToShoot(),'shot after pickup');updateHeld(held.started+450);aimHeld(target);updateHeld(held.started+500);scene.updateMatrixWorld(true);
  let pos=held.rig.position,dir=new T.Vector3(0,0,-1).applyQuaternion(held.rig.quaternion),dest=target==='p'?new T.Vector3():camera.worldToLocal(headPivot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.20,.09)));
  assert(dir.dot(dest.sub(pos).normalize())>.999,'player aim');
  if(target==='p'){const w=held.arms.map(a=>[a.side,viewRig.worldToLocal(a.h.getWorldPosition(new T.Vector3()))]);assert(w.every(([side,p])=>p.x*side>0),'self aim crossed wrists');assert(w.find(x=>x[0]===-1)[1].y<-.5,'support hand must release');}assert(new T.Vector3(0,1,0).applyQuaternion(held.rig.quaternion).y>.7,'player gun rolls over');finite(held.rig);finite(held.armGroup);for(let a of held.arms){assert(a.a.scale.y===1&&a.upper.scale.y===1,'stretched arm');assert(viewRig.worldToLocal(a.h.localToWorld(new T.Vector3(0,0,-.055))).distanceTo(a.shoulder)<.94,'wrist out of reach')};poses++;
  for(let live of [0,1]){animateShot('p',target,live);let a=shotAnim;assert(!!a.flash===!!live,'flash on live only');assert(live||a.smoke.length===0,'blank must not emit smoke');for(let ms of [0,80,330,900]){updateShotFx(a.start+ms);finite(effectGroup);shots++}updateShotFx(a.start+a.duration+1);assert(!shotAnim&&!a.casing?.parent&&!a.projectile?.parent,'shot cleanup')}dropHeld(true);armed=false;prepareEnemyShot(target);tickEnemyAim(enemyAim.start+600);scene.updateMatrixWorld(true);
  let d=new T.Vector3(0,0,-1).applyQuaternion(weapon.quaternion),expected=(target==='p'?camera.position.clone():headPivot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.22,.02))).sub(weapon.position).normalize();
  assert(d.dot(expected)>.999,'enemy aim');if(stage===4&&target==='e'){assert(leftArm.a.quaternion.angleTo(leftArm.rest.a)<.001,'Gleb support arm released on self aim');assert(rightArm.h.userData.grip>.8,'Gleb grips weapon');}assert(new T.Vector3(0,1,0).applyQuaternion(weapon.quaternion).y>.7,'enemy gun rolls over');finite(weapon);finite(leftArm.a);finite(rightArm.a);poses++;
  restoreArm(leftArm,enemyAim.l);restoreArm(rightArm,enemyAim.r);enemyAim=null;weapon.position.set(0,weaponHomeY,0);weapon.rotation.set(0,-.12,0);
 }
 console.log('Room',stage,'PASS');
}
// The next chamber label is independent of historical results and hard mode hides counts.
for(let hard of [false,true])for(let v of [0,1]){
 let state=initial(4,hard);state.queue=[v,1-v];state.belief=[state.queue.slice()];state.actor.p.know=[null,null];state.actor.e.know=[null,null];state.actor.p.inv=['lens'];state.actor.p.slots=[0];state.turn='p';
 assert(currentChamber(state)===null,'uninspected mixed queue must remain unknown');
 let before=ammoSnapshot(state),r=item(state,'p',0);
 assert(validInspection(before,state,r,'p'),'valid lens reveal');
 assert(!validInspection(before,state,{...r,reveals:[v^1]},'p'),'incorrect lens result must be rejected');
 assert(currentChamber(state)===v,'current chamber must match inspection');
 assert(visibleChamber(state,false,null)===v,'known shell visible while idle');assert(visibleChamber(state,true,null)===null,'no next shell during aiming');assert(visibleChamber(state,false,{v:1-v})===null,'no future shell alongside previous shot');
 assert(currentChamberText(state).endsWith(shellName(v)),'HUD matches the inspected shell');
 let shotResult=shot(state,'p','p');assert(shotResult.v===v,'shot matches inspected chamber');
 assert(currentChamber(state)===null,'next chamber must not be automatically revealed or repeat spent shell');
 assert(shotNotice(shotResult,state).startsWith('ПРОШЛЫЙ ВЫСТРЕЛ:'),'shot history explicitly labeled previous');
}
// Ejecting the only live round must not automatically reveal three unknown blanks.
for(const v of [0,1])for(const hard of [false,true]){
 let state=initial(4,hard);state.queue=[v,1-v,1-v,1-v];state.belief=[state.queue.slice()];state.actor.p.know=[null,null,null,null];state.actor.e.know=[null,null,null,null];state.actor.p.inv=['token'];state.actor.p.slots=[0];state.turn='p';
 let r=item(state,'p',0);assert(r.changed[0]===v,'eject must remove exactly first cartridge');assert(state.queue.length===3,'eject must leave three cartridges');
 assert(currentChamber(state)===null,'remaining same-type cartridges must not be automatically identified');
 for(let i=0;i<3;i++){state.turn='p';const result=shot(state,'p','e');assert(result?.v===1-v,'remaining cartridge type');assert(currentChamber(state)===null,'no repeated automatic next-cartridge label');}
}
let count=0;
for(let [id,info] of Object.entries(ITEMS)){
 const side=COMMON.includes(id)?'p':'e';let stage=side==='p'?0:CHAR.findIndex(c=>c.pool.includes(id));s=initial(stage,false);replenish(s);s.ammoAudit=null;s.turn=side;s.queue=[0,1,1];s.actor.p.know=[null,null,null];s.actor.e.know=[null,null,null];s.actor[side].inv=[id];s.actor[side].slots=[0];s.actor[side].hp=s.actor[side].max-1;s.actor[other(side)].inv=side==='e'?['lens','med']:['burger','burger'];s.actor[other(side)].slots=[1,3];syncScene(s);
 if(side==='p'){holdItem(0);assert(held?.id===id,'pickup '+id);updateHeld(held.started+400);useHeld(id);for(let t of [0,50,100,200,300,400,500,600,700,800,899]){updateHeld(held.started+t);finite(held.rig);finite(held.armGroup);for(let a of held.arms){assert(a.a.scale.y===1&&a.upper.scale.y===1,'stretched item arm');assert(viewRig.worldToLocal(a.h.localToWorld(new T.Vector3(0,0,-.055))).distanceTo(a.shoulder)<.90,'item wrist out of reach')}}updateHeld(held.started+(id==='med'?MED_IMPACT_MS:itemCommitMs('p',id)+60));if(id==='mirror'){assert(held?.phase==='video-scan'&&held.video.v===null,'camcorder waits for authoritative result');assert(held.obj.getObjectByName('videoHinge').rotation.y<.03,'camcorder LCD opens');}else if(id==='med'){assert(held?.obj.getObjectByName('medLid').rotation.x<-1.5,'kit opens before treatment');assert(held.obj.getObjectByName('medStrip').visible,'bandage actually unwinds');}else assert(!held,'cleanup held '+id)}
 if(stage===3){const source=itemModels.find(o=>o.userData.interaction.side===side&&o.userData.interaction.index===0);assert(source.userData.card,'card on Narek table');animateItem(side,id,0);const cast=deckFx.at(-1);for(let t of [0,200,600,800]){tickDeckFx(cast.start+t);finite(cast.root)}tickDeckFx(cast.start+cast.duration+1);assert(!cast.root.parent,'card dissolves');}
 if(side==='e'&&id!=='leyla'&&stage!==3){let source=itemModels.find(o=>o.userData.interaction.side===side&&o.userData.interaction.index===0),tableSize=new T.Box3().setFromObject(source).getSize(new T.Vector3()).length();animateItem(side,id,0);let a=actorAnim;for(let dt of [50,260,500,850,1100]){updateEnemyItem(a.start+dt);finite(a.prop);finite(leftArm.a);finite(rightArm.a);if(id==='beer'&&a.prop.visible){let size=new T.Box3().setFromObject(a.prop).getSize(new T.Vector3()).length();assert(size<=tableSize*1.25,'beer grew from '+tableSize+' to '+size);assert(!source.visible,'duplicate beer during pickup');assert(Math.abs(a.prop.scale.x)<=source.userData.baseScale+1e-6,'beer animation scale exceeds table scale');}poses++}if(id==='vape'){assert(actorAnim===a&&a.prop.visible&&!source.visible,'same phone against ear awaiting reply');}else{updateEnemyItem(a.start+a.duration+1);assert(!actorAnim&&(id==='rocket'?a.prop.parent===rootItems:!a.prop.parent),'enemy item cleanup '+id)}}
 let result=item(s,side,0,()=>.60);assert(result,'no item '+id);let ms=objectFx(side,result),f=secondaryFx.at(-1);if(narekNew.has(id)){const effect=deckFx.at(-1);assert(ms&&effect.models.length,'Narek model '+id);for(let t=0;t<ms;t+=70){tickDeckFx(effect.start+t);finite(effect.root)}tickDeckFx(effect.start+ms+1);assert(!effect.root.parent,'Narek effect cleanup');count++;continue;}assert(ms&&f&&(f.g.children.length||f.cameraHeld||f.phoneActor||f.phoneHeld),'missing effect '+id);if(id==='mirror'){assert(f.cameraHeld===held&&f.tool===held.obj,'camera must remain in hand');assert(f.video.v===result.reveals[0]&&f.video.pos===s.queue.length,'only validated last shell on LCD');assert(!f.shell&&!f.shells,'no floating duplicate shell');updateHeld(f.start+450);assert(f.video.texture.version>1,'camera screen renders updated texture');}
 if(id==='vape'){
  const a=f.phoneActor,phone=a.prop;a.start=f.start-1200;assert(a&&phone===f.tool&&f.phone&&ms===PHONE_REPLY_MS+ROSTIK_PHONE_INTRO_MS,'same phone throughout call');
  assert(!f.shell&&!f.shells&&!f.label&&!f.smoke,'no leaking shell display or vape smoke');
  assert(phone.getObjectByName('PhoneScreen').material.map===phoneDisplay('connected'),'private conversation connected');
  let releaseZ=null;for(const dt of [0,400,1200,2400,3500,4050,4300,4600,4770]){
   restoreArm(leftArm,leftArm.rest);restoreArm(rightArm,rightArm.rest);updateEnemyItem(f.start+ROSTIK_PHONE_INTRO_MS+dt);ensureHandClearance();scene.updateMatrixWorld(true);finite(phone);finite(rightArm.a);
   if(dt<3500){
    const bounds=new T.Box3().setFromObject(headPivot,true),center=new T.Box3().setFromObject(phone,true).getCenter(new T.Vector3());
    assert(center.x>bounds.max.x&&center.x-bounds.max.x<.18,'phone next to ear '+center.toArray()+' '+bounds.max.toArray());
    const wrist=rightArm.h.getWorldPosition(new T.Vector3());assert(wrist.distanceTo(center)<.26,'phone grip near phone '+wrist.distanceTo(center));
   }
   const center=new T.Box3().setFromObject(phone,true).getCenter(new T.Vector3());
   if(dt===4050)releaseZ=center.z;
   if(dt>=4600){assert(center.z<releaseZ-.65,'phone physically thrown behind opponent');assert(rightArm.h.getWorldPosition(new T.Vector3()).distanceTo(center)>.60,'released phone detached from hand')}

  }
 }
 if(id==='chipmunk'){
  assert(f.sixSeven&&ms>=2770,'gesture lasts through SIX SEVEN line');
  const heights=[],previous=new Map();
  for(let k=0;k<=100;k++){
   const t=Math.min(.999,k/100);
   // Match the actual frame loop, including neutral pose and table clearance.
   restoreArm(leftArm,leftArm.rest);restoreArm(rightArm,rightArm.rest);
   updateObjectFx(f.start+ms*t);ensureHandClearance();scene.updateMatrixWorld(true);
   finite(leftArm.h);finite(rightArm.h);heights.push(leftArm.h.getWorldPosition(new T.Vector3()).y-rightArm.h.getWorldPosition(new T.Vector3()).y);
   for(const [arm,side] of [[leftArm,-1],[rightArm,1]]){
    const wrist=torso.worldToLocal(arm.h.getWorldPosition(new T.Vector3())),elbow=torso.worldToLocal(arm.elbow.getWorldPosition(new T.Vector3()));
    const q=arm.a.quaternion.clone().multiply(arm.elbow.quaternion).multiply(arm.h.quaternion);
    const forward=new T.Vector3(0,0,1).applyQuaternion(q),palm=new T.Vector3(0,-1,0).applyQuaternion(q),thumb=new T.Vector3(-side,0,0).applyQuaternion(q);
    assert(arm.h.quaternion.angleTo(arm.rest.h)<.85,'SIX SEVEN wrist must not twist '+t+' '+side+' '+arm.h.quaternion.angleTo(arm.rest.h));
    if(previous.has(side))assert(q.angleTo(previous.get(side))<.38,'SIX SEVEN hand must rotate continuously');
    previous.set(side,q);
    // Check the direction at half supination, not merely the final 180-degree pose.
    if(t===.14)assert(palm.x*side<-.80,'SIX SEVEN palms rotate inward before turning upward '+side+' '+palm.x);
    if(t>=.22&&t<=.77){
     assert(palm.y>.77,'SIX SEVEN palm faces upward');
     assert(thumb.x*side>.65,'SIX SEVEN thumb stays outward, no inverted hands');
     assert(forward.dot(wrist.clone().sub(elbow).normalize())>.96,'SIX SEVEN straight wrist follows forearm');
     assert(wrist.x*side>.35&&elbow.y<wrist.y+.13,'SIX SEVEN elbows lowered');
     assert(new T.Box3().setFromObject(arm.h,true).min.y>1.22,'raised hands clear tabletop');
    }
   }
  }
  assert(Math.max(...heights)>.10&&Math.min(...heights)<-.10,'both palms alternate height');
 }
 if(id==='med'&&side==='p'){const h=held;assert(f.medical&&f.tool===h.obj&&h.lhand,'same held kit and two hands');for(let dt=0;dt<MED_ACTION_MS;dt+=120){updateHeld(h.started+dt);finite(h.rig);finite(h.armGroup);for(const a of h.arms)assert(a.a.scale.y===1&&a.upper.scale.y===1,'medical arm length stable')}updateHeld(h.started+MED_ACTION_MS+1);assert(!held,'medical recovery cleanup')};if(info.kind==='heal'){assert(f.g.parent===(side==='p'?viewRig:effectGroup),'heal effect attached to wrong side');}if(id==='lens'){assert(f.chamber && f.shell.userData.shellType===result.reveals[0],'lens confirmed type');updateObjectFx(f.start+ms*.5);assert(f.shell.position.y>.14,'shell rises from chamber');}if(id==='leyla'){assert(f.dog&&leylaPet&&!leylaPet.visible,'dog jumps from shoulder');}
 for(let t=0;t<ms;t+=ms/24){updateObjectFx(f.start+t);finite(f.g);poses++}
 updateObjectFx(f.start+ms+1);assert(!secondaryFx.length&&!f.g.parent,'effect cleanup '+id);if(id==='vape')assert(!actorAnim&&!f.tool.parent,'phone call animation cleanup');if(id==='mirror')assert(!held&&f.video.disposed,'camera and dynamic LCD resources cleaned');if(id==='leyla')assert(!leylaPets.some(p=>p.visible),'used dog item no longer represented on shoulders');count++;console.log('ITEM FX',id,'PASS');
}
// Camcorder: check every room and both last-cartridge colors with opposite first cartridge.
for(let stage=0;stage<5;stage++)for(let v of [0,1]){
 s=initial(stage);s.queue=[1-v,0,v];s.belief=[s.queue.slice()];s.actor.p.know=[null,null,null];s.actor.e.know=[null,null,null];s.actor.p.inv=['mirror'];s.actor.p.slots=[0];s.actor.e.inv=[];s.actor.e.slots=[];s.turn='p';syncScene(s);
 const tableCamera=itemModels.find(o=>o.userData.interaction.id==='mirror'),hinge=tableCamera.getObjectByName('videoHinge');assert(Math.abs(hinge.rotation.y-Math.PI/2)<.01,'camera closed on table');
 holdItem(0);const originalHeld=held,originalObj=held.obj;updateHeld(held.started+410);useHeld('mirror');updateHeld(held.started+960);assert(held===originalHeld&&!tableCamera.visible,'single camcorder in player hand');assert(held.video.v===null,'do not preview a random shell');
 assert(held.obj.getObjectByName('videoHinge').rotation.y<.03,'screen opened');scene.updateMatrixWorld(true);
 const dir=originalObj.getWorldDirection(new T.Vector3()).negate(),target=weapon.localToWorld(new T.Vector3(0,.14,0)).sub(originalObj.getWorldPosition(new T.Vector3())).normalize();assert(dir.dot(target)>.96,'camcorder aims at weapon');
 const before=ammoSnapshot(s),q=s.queue.slice(),tx=checkedAction(s,'p','item',0);assert(tx&&validInspection(before,tx.state,tx.result,'p'),'validated camera result');s=tx.state;assert(s.queue.every((x,j)=>x===q[j]),'inspection never changes queue');assert(tx.result.reveals[0]===v,'last shell, not first shell');
 const ms=objectFx('p',tx.result),f=secondaryFx.at(-1);assert(f.cameraHeld===originalHeld&&f.tool===originalObj,'same camcorder from pickup to reveal');assert(f.video.v===v&&f.video.pos===3,'LCD reveals authoritative last shell');
 updateHeld(f.start+500);const pixel=f.video.canvas.getContext('2d').getImageData(stage===2?320:stage===1?365:230,130,1,1).data;assert(v===1?pixel[0]>pixel[2]:pixel[2]>pixel[0],'LCD uses correct shell color');
 assert(f.video.displayed===v,'LCD proof is current');const confirmedState=s;
 // Same frame, same shell type, different ammunition revision: old pixels must be replaced immediately.
 s=structuredClone(s);s.ammoRevision++;drawVideoLCD(f.video,500,true);
 assert(f.video.displayed===null,'stale LCD cannot show old shell even at the same frame');
 s=confirmedState;drawVideoLCD(f.video,500,true);assert(f.video.displayed===v,'fresh state renders again');

 for(const t of [0,180,500,1300,2000,2250]){updateHeld(f.start+t);finite(originalHeld.rig);for(let a of originalHeld.arms)assert(viewRig.worldToLocal(a.h.localToWorld(new T.Vector3(0,0,-.055))).distanceTo(a.shoulder)<.90,'camera grip arm length');}
 updateHeld(f.start+ms+1);updateObjectFx(f.start+ms+1);assert(!held&&f.video.disposed,'last scan cleanup');
 s=initial(stage);s.queue=[1-v,v];s.actor.p.know=[null,null];s.actor.e.know=[null,null];s.actor.e.inv=['mirror'];s.actor.e.slots=[0];s.turn='e';syncScene(s);animateItem('e','mirror',0);if(stage===3){const cast=deckFx.at(-1);assert(cast&&cast.type==='cast','copied camcorder card');tickDeckFx(cast.start+cast.duration+1);assert(objectFx('e',{id:'mirror'})===0,'no private enemy camcorder');continue}let a=actorAnim;updateEnemyItem(a.start+a.duration*.58);assert(a.prop.visible&&a.prop.getObjectByName('videoHinge').rotation.y<.03,'enemy opens camera');assert(a.prop.getObjectByName('videoLCD').material.map==null,'opponent display private');assert(objectFx('e',{id:'mirror',reveals:[v],positions:[2]})===0,'no leaked enemy inspection effect');updateEnemyItem(a.start+a.duration+1);
}
// The local phone remains the same prop from pickup to confirmed speech, then lowers.
for(let n=2;n<=8;n++)for(let v of [0,1])for(let pos=0;pos<n;pos++){
 s=initial(1,false);s.queue=Array(n).fill(1-v);s.queue[pos]=v;s.belief=[s.queue.slice()];s.actor.p.know=s.queue.map(()=>null);s.actor.e.know=s.queue.map(()=>null);s.actor.p.inv=['vape'];s.actor.p.slots=[0];s.actor.e.inv=[];s.actor.e.slots=[];s.turn='p';syncScene(s);
 if(pos===0&&n===2){
  const table=itemModels.find(o=>o.userData.interaction.id==='vape');assert(table.getObjectByName('PhoneScreen')&&new T.Box3().setFromObject(table).getSize(new T.Vector3()).y<.12,'slim iPhone on table');
  holdItem(0);const h=held;updateHeld(h.started+410);useHeld('vape');updateHeld(h.started+980);
  assert(held===h&&h.phase==='phone-call'&&!table.visible,'phone stays in held call pose');
  assert(h.obj.getObjectByName('PhoneScreen').material.map===phoneDisplay('dial'),'call screen pending');
  const before=ammoSnapshot(s),result=checkedAction(s,'p','item',0,()=>.01);assert(result&&validInspection(before,result.state,result.result,'p'),'validated phone result');
  s=result.state;const ms=objectFx('p',result.result),f=secondaryFx.at(-1);assert(f.phoneHeld===h&&f.tool===h.obj&&!f.label&&!f.shell&&!f.shells,'phone reply uses same phone');
  for(let t of [0,800,2300,3600,4050,4300,4700]){updateHeld(f.start+t);finite(h.rig);for(let a of h.arms)assert(viewRig.worldToLocal(a.h.localToWorld(new T.Vector3(0,0,-.055))).distanceTo(a.shoulder)<.90,'phone wrist reachable');if(t>4050)assert(h.phoneThrown===h.obj&&h.obj.parent===viewRig,'phone flies independently behind camera')}
  updateObjectFx(f.start+ms+1);assert(!held&&!f.g.parent&&!h.obj.parent,'local phone cleanup');
 }else{
  const before=ammoSnapshot(s),q=s.queue.slice(),tx=checkedAction(s,'p','item',0,()=> (pos+.5)/n);
  assert(tx&&validInspection(before,tx.state,tx.result,'p'),'valid phone result all scenarios');
  assert(tx.result.positions[0]===pos+1&&tx.result.reveals[0]===v&&q.every((x,j)=>tx.state.queue[j]===x),'phone reads correct position and never moves queue');
 }
}
// Online local Vitya's confirmed chipmunk also animates both palms in first person.
s=initial(0,false);syncScene(s);
{
 const ms=objectFx('p',{id:'chipmunk',changed:[0,'lens']}),f=secondaryFx.at(-1),rig=f.gestureRig;
 assert(rig?.parent===viewRig&&f.gestureArms.length===2,'first-person gesture rig');
 let h=[];
 for(let i=0;i<100;i++){
  const t=i/100;updateObjectFx(f.start+ms*t);finite(rig);h.push(f.gestureArms[0].h.position.y-f.gestureArms[1].h.position.y);
  for(const {side,h,b} of f.gestureArms){
   const palm=new T.Vector3(0,-1,0).applyQuaternion(h.quaternion),dir=new T.Vector3(0,0,1).applyQuaternion(h.quaternion),forearm=new T.Vector3(0,1,0).applyQuaternion(b.quaternion),thumb=new T.Vector3(side,0,0).applyQuaternion(h.quaternion);
   assert(dir.dot(forearm)>.999,'local wrist aligned to forearm');
   if(t>=.22&&t<=.77){assert(palm.y>.77,'local SIX SEVEN palms up '+t+' '+side+' '+palm.y);assert(thumb.x*side>.65,'local thumb outward '+t+' '+side+' '+thumb.x);}
  }
 }
 assert(Math.max(...h)>.08&&Math.min(...h)<-.08,'alternating local hands');
 updateObjectFx(f.start+ms+1);assert(!rig.parent&&!f.g.parent,'gesture cleanup');
}
for(let i=0;i<5;i++){assert(nextRoomAfterVictory({stage:i,winner:'p'})===(i<4?i+1:null),'next room after win');assert(nextRoomAfterVictory({stage:i,winner:'p',online:true})===null,'online must not advance');assert(nextRoomAfterVictory({stage:i,winner:'e'})===null,'loss must not advance')}
camera.position.set(3.07,2.28,5.85);settleEntryCamera();assert(camera.position.distanceTo(new T.Vector3(0,2.16,3.04))<.001,'camera must snap directly to seat after entry');
for(const type of ['entry','exit'])for(let i=0;i<=100;i++){let p=transitionPose(type,i/100);assert([...p.pos.toArray(),...p.look.toArray()].every(Number.isFinite),'transition path')};

// Horror scenes use the same scene objects, never the rules engine.
const seat=()=>new T.Vector3(0,2.16,3.04),forward=()=>new T.Vector3(0,-.22,-1).normalize();
s=initial(2);replenish(s);s.actor.e.inv=['leyla','leyla','gpu'];s.actor.e.slots=[0,1,2];syncScene(s);scene.updateMatrixWorld(true);
assert(leylaPets.length===2&&leylaPets.every(p=>p.visible),'two items, two shoulder dogs');
assert(itemModels.filter(o=>o.name==='LeylaCollar').length===2,'two visible collars on table');
let stateBefore=JSON.stringify(s),a=leylaPets[0],b=leylaPets[1];assert(beginHorror('leyla',0),'dog event starts');assert(!a.visible&&b.visible&&busy,'one dog runs, other stays');
for(const ms of [300,1100,1600,2200,3200,4100,5100,5700,6199]){let pos=seat();tickHorror(ms,pos,forward(),.016);finite(horror.dog);if(ms===3200){assert(pos.y<.85&&horror.dog.position.y<.1,'under-table camera and dog');assert(soundCalls.filter(x=>x==='bark').length===1,'one bark cue');scene.updateMatrixWorld(true);const target=horror.dog.localToWorld(new T.Vector3(0,.24,.1));const hit=new T.Raycaster(pos,target.clone().sub(pos).normalize()).intersectObjects(room.children,true).find(hit=>{for(let q=hit.object;q;q=q.parent)if(!q.visible)return false;return true});assert(hit&&(()=>{for(let q=hit.object;q;q=q.parent)if(q===horror.dog)return true;return false})(),'dog visible under table, not hidden by chair or table '+hit?.object?.name+' '+hit?.point?.toArray())}}
tickHorror(6200,seat(),forward(),.016);assert(!horror&&!busy&&a.visible&&b.visible&&JSON.stringify(s)===stateBefore,'dog returns, no inventory/ammo change');
s.actor.e.inv=['leyla','gpu'];s.actor.e.slots=[0,2];syncScene(s);assert(leylaPets[0].visible&&!leylaPets[1].visible,'one remaining collar, one dog');s.actor.e.inv=['gpu'];s.actor.e.slots=[2];syncScene(s);assert(!leylaPets.some(p=>p.visible),'zero dogs when zero collars');
s=initial(4);replenish(s);syncScene(s);scene.updateMatrixWorld(true);
stateBefore=JSON.stringify(s);const glChair=opponentChair.position.clone(),glPos=opponent.position.clone();assert(beginHorror('gleb',0),'Gleb event starts');assert($('horror-black').style.opacity==='1'&&horror.lights.every(([l])=>l.intensity===0),'solid blackout');
const glHorror=horror;
tickHorror(1999,seat(),forward(),.016);assert($('horror-black').style.opacity==='1','two-second blackout');tickHorror(2000,seat(),forward(),.016);assert($('horror-black').style.opacity==='0'&&opponent.position.x>1.8&&glHorror.legs.visible,'Gleb near player');assert(opponentChair.position.equals(glChair),'chair stays behind table');tickHorror(4050,seat(),forward(),.016);assert($('horror-black').style.opacity==='1','second blackout');opponent.position.copy(glPos);tickHorror(4600,seat(),forward(),.016);assert(!glHorror.legs.visible&&$('horror-black').style.opacity==='0','returned to seat');tickHorror(5100,seat(),forward(),.016);assert(!horror&&!busy&&JSON.stringify(s)===stateBefore&&glHorror.lights.every(([l,n])=>l.intensity===n),'restore light and match');
for(let stage=0;stage<5;stage++){s=initial(stage);replenish(s);syncScene(s);stateBefore=JSON.stringify(s);if(stage===4){assert(!beginHorror('door',0),'no door hand in final room');continue}assert(beginHorror('door',0),'door event starts');const h=horror;assert(h.hand.name===(stage===2?'VeraDoorPeek':'BloodyDoorHand'),'specific door guest');tickHorror(2100,seat(),forward(),.016);assert(exitDoor.rotation.y<-.4&&h.hand.visible&&h.hand.parent===exitDoor.parent,'hand emerges from real door');finite(h.hand);scene.updateMatrixWorld(true);const center=h.fingers.getWorldPosition(new T.Vector3());assert(center.z>-4.7,'hand in doorway');
 const ray=new T.Raycaster(seat(),center.clone().sub(seat()).normalize()),hit=ray.intersectObjects(room.children,true).find(hit=>{for(let q=hit.object;q;q=q.parent)if(!q.visible)return false;return true});
 assert(hit&&(()=>{for(let q=hit.object;q;q=q.parent)if(q===h.hand)return true;return false})(),'door hand blocked in room '+stage+' by '+hit?.object?.name+' '+hit?.object?.parent?.name+' '+hit?.point?.toArray());tickHorror(4801,seat(),forward(),.016);assert(!horror&&!h.hand.parent&&Math.abs(exitDoor.rotation.y)<.01&&JSON.stringify(s)===stateBefore,'door restores and no rules change')}
console.log('PASS horror scenes: timed lights, two collars, dog return, four doors, no final-door hand, preserved state');
// Actual Gleb room: the story's extended walk must clear the monitor and physical door.
s=initial(4,false);syncScene(s);
for(const depth of [3.04,3.45,3.75])for(let n=0;n<=200;n++){
 const t=n/200,approach=Math.min(1,t/.53),pose=freedomPose(t,depth,2.16,transitionPose);
 setMonitorPark(T.MathUtils.smoothstep(approach,0,.30));exitDoor.rotation.y=-1.55*T.MathUtils.smoothstep(approach,.62,.85);scene.updateMatrixWorld(true);
 assert(!new T.Box3().setFromObject(monitorRig).expandByScalar(.20).containsPoint(pose.pos),'freedom intersects monitor');
 assert(!new T.Box3().setFromObject(exitDoor).expandByScalar(.13).containsPoint(pose.pos),'freedom intersects open door');
 if(pose.pos.z< -4.58&&pose.pos.z> -4.84)assert(Math.abs(pose.pos.x-3.07)<.36,'camera must pass through doorway');
}
setMonitorPark(0);exitDoor.rotation.y=0;
// The detailed robot remains to the left of the table; its feet and body never cross the tabletop.
const rob=slavikRig,bodyBounds=new T.Box3(),tableBounds=new T.Box3(new T.Vector3(-2.39,0,-1.78),new T.Vector3(2.39,1.22,1.78));
const blockers=['GlebWallCabinet','GlebDisplayShelf'].map(n=>new T.Box3().setFromObject(room.getObjectByName(n)));
for(let n=0;n<=535;n++){
 const t=n/100,p=slavikPoseAt(t);poseSlavik(rob,p.pos,p.yaw,p.gait,p.strike,p.lean);scene.updateMatrixWorld(true);finite(rob.root);
 // Rigid torso, head, legs avoid furniture, and remain outside the table.
 for(const g of [rob.body,...rob.legs.map(l=>l.hip)]){
  bodyBounds.setFromObject(g);assert(!bodyBounds.intersectsBox(tableBounds),'Slavik body hits table '+t);
  assert(blockers.every(b=>!b.intersectsBox(bodyBounds)),'Slavik body hits scenery '+t);
 }
 const fist=rob.arms[1].fist,b=new T.Box3().setFromObject(fist);
 if(t===2.6){assert(b.max.x>-2.37&&b.min.y>=1.12&&b.min.y<1.20,'fist meets tabletop '+b.min.toArray()+' '+b.max.toArray());assert(b.min.z>-.31&&b.max.z<.31,'fist hits clear center strip');}
 if(b.intersectsBox(tableBounds))assert(b.min.y>=1.12,'fist penetrates table '+t+' '+b.min.toArray());
 if(b.min.x< -2.265&&b.max.x> -2.375&&b.max.z> -1.78&&b.min.z<1.78)assert(b.min.y>=1.218,'fist crosses table rim too low '+t+' '+b.min.toArray());
}
resetSlavikPose();assert(rob.root.position.equals(SLAVIK_HOME),'Slavik returns home');
console.log('PASS Slavik pose: 536 frames, clear path and strike, robot reference features');
// Actual event integration: voice gates the walk; only the table impact changes the match.
let pendingSlavik=null,afterSlavik=null,slavikLog='',shout='';
const phoneSpeaker={reset(){}};const voices={setVolume(){},play(v){shout=v}};
function closeHint(){}function log(v){slavikLog=v}
function delayAfterVoice(fn){pendingSlavik=fn}function delay(fn){afterSlavik=fn}
function route(){}function enemyTurn(){}
s=initial(4);replenish(s);s.turn='e';s.actor.e.hp=3;s.actor.p.know[0]=s.queue[0];syncScene(s);
const beforeSlavik=ammoSummary(s);assert(interact.includes(slavikRig.root)&&slavikRig.root.userData.interaction.type==='slavik','hover survives initial inventory sync');assert(interactionLabel(slavikRig.root.userData.interaction).includes('по просьбе Глеба Славик приходит на помощь и меняет предметы и патроны в дробовике'),'robot tooltip');const oldMonitor=monitorSignature;assert(startSlavikHelp()&&busy&&shout==='gleb-slavik','Slavik voice and action lock');
assert(slavikEvent.start===null&&!s.slavikUsed,'no early mutation');pendingSlavik();slavikEvent.start=0;
tickSlavik(2599,seat(),forward());assert(!s.slavikUsed&&ammoSummary(s).revision===beforeSlavik.revision,'no mutation before hit');
tickSlavik(2610,seat(),forward());assert(s.slavikUsed&&s.actor.p.know.every(v=>v===null)&&ammoSummary(s).revision===beforeSlavik.revision+1,'impact updates authoritative state');
assert(interact.includes(slavikRig.root),'hover survives inventory replacements');assert(JSON.parse(monitorSignature)[8]===true&&monitorSignature!==oldMonitor,'monitor refreshes at the hit');assert(ammoStatusText(s,null,slavikEvent.hit)==='ОСТАЛОСЬ: '+beforeSlavik.hot+' БОЕВ. · '+beforeSlavik.blank+' ХОЛ. · ПЕРЕМЕШАНЫ','HUD reflects the real unchanged composition and shuffle');assert(tableRig.position.length()>0&&tableRig.position.equals(rootItems.position),'table and remaining items move together');assert(slavikLog.includes('проверки сброшены')&&soundCalls.filter(v=>v==='slavik-hit').length===1,'impact cue and knowledge notification');
tickSlavik(2700,seat(),forward());assert(ammoSummary(s).revision===beforeSlavik.revision+1&&soundCalls.filter(v=>v==='slavik-hit').length===1,'impact never repeats');
tickSlavik(5400,seat(),forward());assert(!slavikEvent&&afterSlavik===enemyTurn&&rob.root.position.equals(SLAVIK_HOME)&&tableRig.position.length()===0&&rootItems.position.length()===0,'restored scene and resumed enemy turn');
assert(!startSlavikHelp(),'no second help');assert(JSON.parse(monitorSignature)[8]===false,'monitor shuffle notification clears');
// Exact reported two-shell scenario after a real shuffle and a new camera inspection.
for(const last of [0,1]){
 s=initial(4);s.queue=[1-last,last];s.actor.p.know=[null,null];s.actor.e.know=[null,null];s.actor.p.inv=['mirror'];s.actor.p.slots=[0];s.turn='p';syncScene(s);
 holdItem(0);useHeld('mirror');const tx=checkedAction(s,'p','item',0);s=tx.state;const ms=objectFx('p',tx.result),f=secondaryFx.at(-1);
 updateHeld(f.start+500);assert(f.video.displayed===last,'camera shows last shell, not chamber');
 assert(displayedChamber(s)===1-last&&visibleLast(s,false,null)===last,'HUD separates next and last');
 const result=checkedAction(s,'p','shot','p');assert(result.result.v===1-last&&result.result.loss===1-last,'next shot opposite last shell');
 s=result.state;discardStaleAmmoFx();assert(!secondaryFx.includes(f)&&f.video.disposed,'mutating queue closes obsolete camera');
}

console.log('PASS Slavik integration: voice, atomic hit, shake, reset, no repeat.');


// Every online matchup has the same archive setting, but retains the shared
// server weapon and correct opponent. Leaving online restores campaign decor.
let onlineDecorSignature=null,onlineLightSignature=null;
for(const localChar of [0,1,2,3,4]){
 const enemyChar=4-localChar;
 mode='play';s=initialOnline(localChar,enemyChar);replenish(s);s.stage=enemyChar;s.localChar=localChar;syncScene(s);scene.updateMatrixWorld(true);
 const d=roomPresentation(s),decor=room.getObjectByName('OnlineNeutralDecor');
 assert(room.name==='OnlineDuelRoom'&&room.userData.theme==='online-neutral'&&decor,'online room is independent of character '+localChar);
 assert(d.sub==='СЕКТОР ДУЭЛЕЙ'&&d.weapon===ROOMDATA[localChar].weapon&&weaponKind===d.weapon,'same authoritative weapon and neutral title');
 assert(opponent.userData.character===CHAR[enemyChar].id,'correct opponent remains');
 assert(Object.keys(onlineSlaviks).length===Number(localChar===4)+Number(enemyChar===4)&&!tolikRig&&!glebFishRig&&!room.getObjectByName('BuffetInterior')&&!room.getObjectByName('NarekInterior'),'decorative Slavik, no character-specific gameplay furniture online');
 const labels=['67','ГАЗЯВА','139','АРЕНА','141'];
 const exhibits=labels.map(label=>decor.getObjectByName('OnlineExhibit-'+label));
 assert(exhibits.every(Boolean),'all five character references present');
 const boxes=exhibits.map(o=>new T.Box3().setFromObject(o));
 for(let j=0;j<boxes.length;j++){assert(boxes[j].max.z<-3.5&&boxes[j].min.x<-1.9,'exhibits stay at back wall');for(let k=j+1;k<boxes.length;k++)assert(!boxes[j].intersectsBox(boxes[k]),'exhibits do not overlap');}
 let interactions=0;decor.traverse(o=>{if(o.userData.interaction)interactions++});assert(!interactions,'decor never clickable');
 const signature=JSON.stringify(boxes.map(b=>[b.min.toArray(),b.max.toArray()]));
 const lights=room.children.filter(o=>o.isLight).map(o=>[o.color.getHex(),o.intensity,o.position.toArray()]);const lightSignature=JSON.stringify(lights);
 if(onlineDecorSignature){assert(signature===onlineDecorSignature&&lightSignature===onlineLightSignature,'independent of weapon profile');}else{onlineDecorSignature=signature;onlineLightSignature=lightSignature;}
 for(const aspect of [1.777,1,.52]){
  const narrow=aspect<.85;camera.aspect=aspect;camera.fov=narrow?82:59;camera.position.set(0,narrow?2.36:2.16,narrow?3.75:3.04);camera.lookAt(camera.position.clone().add(new T.Vector3(0,Math.sin(-.22),-Math.cos(-.22))));camera.updateProjectionMatrix();camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  const a=headPivot.getObjectByName('CharacterHead'),pt=new T.Box3().setFromObject(a).getCenter(new T.Vector3()),ndc=pt.clone().project(camera);
  assert(Math.abs(ndc.x)<.90&&Math.abs(ndc.y)<.90,'online opponent head in frame '+localChar+' '+aspect);
  const hit=new T.Raycaster(camera.position,pt.clone().sub(camera.position).normalize()).intersectObjects(room.children,true).find(h=>{for(let q=h.object;q;q=q.parent)if(!q.visible)return false;return true});
  assert(hit&&(()=>{for(let q=hit.object;q;q=q.parent)if(q===opponent)return true;return false})(),'online face unobstructed '+localChar+' '+aspect+' '+hit?.object?.name);
  setMonitorPark(0);
 }
 const stateBefore=JSON.stringify(s);syncScene(s);assert(JSON.stringify(s)===stateBefore,'presentation never changes gameplay state');finite(decor);
}
mode='play';s=initial(4);replenish(s);syncScene(s);assert(room.userData.theme===4&&slavikRig&&tolikRig&&!room.getObjectByName('OnlineNeutralDecor'),'campaign room restored');
console.log('PASS: identical online neutral room, 5 weapon profiles, 5 references, all screen sizes, no NPC interference and unchanged state.');

// The third-person spectator camera uses both actual characters and does not
// alter the original seated rig or reveal any unconfirmed cannonball.
for(const [localChar,enemyChar] of [[0,1],[1,2],[2,3],[3,4],[4,4]]){
 mode='spectate';s=initialOnline(localChar,enemyChar);replenish(s);s.stage=enemyChar;s.localChar=localChar; // canonical player-view character fields
 syncScene(s);scene.updateMatrixWorld(true);
 assert(room.userData.theme==='online-neutral'&&room.getObjectByName('OnlineNeutralDecor'),'spectator shares neutral room');
 assert(watchRig&&watchRig.p.root!==watchRig.e.root&&watchRig.p.root.userData.character===CHAR[localChar].id&&watchRig.e.root.userData.character===CHAR[enemyChar].id,'two correct independent spectator actors');
 assert(!playerChair.visible&&watchRig.p.chair!==watchRig.e.chair,'two chairs, no extra first-person chair');
 for(const a of [watchRig.p,watchRig.e]){const head=a.head.getObjectByName('CharacterHead');assert(head.userData.profileDetail&&head.geometry.attributes.position.count>3500,'densely sculpted head on both spectator characters');assert(head.geometry.attributes.position.array.every(Number.isFinite),'profile geometry finite');assert(new T.Box3().setFromObject(a.legs).min.y>=-.002,'shoes seated on floor');}
 assert(Object.keys(onlineSlaviks).length===Number(localChar===4)+Number(enemyChar===4)&&monitorMount.fixed&&!slavikEligible(s)&&!startSlavikHelp(),'no Slavik gameplay in online mode, including mirror Gleb');
 for(const aspect of [1.777,1,.52]){
  camera.aspect=aspect;tickSpectatorScene(0);scene.updateMatrixWorld(true);const tv=monitorRig.getWorldPosition(new T.Vector3()),tvNdc=tv.clone().project(camera);assert(monitorMount.fixed&&Math.abs(tvNdc.x)<.85&&Math.abs(tvNdc.y)<.85,'spectator TV on opposite wall visible');
  for(const side of ['p','e']){
   const a=watchRig[side],b=new T.Box3().setFromObject(a.head),pt=b.getCenter(new T.Vector3()),projected=pt.clone().project(camera);
   assert(Math.abs(projected.x)<.90&&Math.abs(projected.y)<.80,'both spectator heads in view '+localChar+' '+aspect+' '+side+' '+projected.toArray());
   const hits=new T.Raycaster(camera.position,pt.clone().sub(camera.position).normalize()).intersectObjects(room.children,true);
   const hit=hits.find(h=>{for(let q=h.object;q;q=q.parent)if(!q.visible)return false;return true});
   assert(hit&&(()=>{for(let q=hit.object;q;q=q.parent)if(q===a.root)return true;return false})(),'spectator head occluded '+localChar+' '+side+' '+hit?.object?.name+' '+hit?.point?.toArray());
  }
 }
 for(const side of ['p','e']){
  for(const live of [0,1]){
   const f=startWatchAction({kind:'shot',actor:side,target:other(side),v:live},100);assert(f&&f.model===weapon,'third-person pickup');
   const home=weapon.position.clone();
   let tm=100;tickSpectatorScene(tm);tickSpectatorScene(tm+=1800);
   assert(f.visualMs<=81&&!f.fired,'slow or background tab does not skip frames');
   while(f.visualMs<f.fireAt-70){tickSpectatorScene(tm+=35);finite(watchRig[side].root);finite(weapon)}
   assert(weapon.position.distanceTo(home)>.30&&!f.fired,'weapon moves into hand before shot');
   while(!f.fired)tickSpectatorScene(tm+=35);
   const fx=shotAnim;assert(fx&&fx.watch&&fx.live===live,'shot starts on rendered frame with confirmed ammo');
   if(live){assert(fx.flash.visible&&fx.flash.material.opacity>.8,'live muzzle flash visible');assert(fx.mortar||fx.watchTrace?.visible,'spectator sees live tracer or projectile');}
   else assert(!fx.flash&&!fx.watchTrace,'blank has no false live effect');
   const start=fx.projectile?.position.clone();
   for(let j=0;j<3;j++)tickSpectatorScene(tm+=55);
   if(live)assert(fx.flash.visible&&fx.flash.material.opacity>.1,'flash lasts several frames');
   if(fx.mortar){assert(fx.projectile.userData.shellType===live&&fx.projectile.children[0].material.color.getHex()===(live?0xde362f:0x6ab8ed),'confirmed mortar projectile color');assert(!fx.casing,'no fake mortar casing');assert(fx.projectile.visible&&fx.projectile.position.distanceTo(start)>.05,'mortar ball visibly flies');while(f.visualMs-f.firedAt<=MORTAR_FLIGHT_MS)tickSpectatorScene(tm+=35);assert(!fx.projectile.visible,'mortar flight ends')}
   finishWatchAction();assert(!watchAction&&!shotAnim&&weapon.visible,'spectator action cleanup');
  }
  const id=s.actor[side].inv[0],f=startWatchAction({kind:'item',actor:side,item:id,itemIndex:0},100);
  assert(f&&f.source,'item animation uses the correct physical inventory object');
  for(let dt=0;f.visualMs<1000;dt+=35){tickSpectatorScene(100+dt);finite(watchRig[side].root);if(f.prop)finite(f.prop)}
  if(f.prop)assert(f.prop.visible&&!f.source.visible,'item lifted and not duplicated');
  finishWatchAction();
 }
 clearSpectatorScene();stage3d=-1;
}
mode='play';s=initial(4);replenish(s);syncScene(s);
console.log('PASS spectator: both characters, mobile/desktop camera visibility, alternating pickups, item use and real projectile color, independent Slavik rigs.');
for(const stepSide of ['p','e']){
 mode='spectate';s=initialOnline(4,4);s.stage=s.localChar=4;s.actor[stepSide].inv=['med'];s.actor[stepSide].slots=[0];stage3d=-1;syncScene(s);
 const f=startWatchAction({kind:'item',actor:stepSide,item:'med',itemIndex:0},100);
 assert(f.commitAt===MED_IMPACT_MS&&f.duration===MED_ACTION_MS,'med spectator matches timeline');
 for(const ms of [220,1100,1900,2600,3000,3800]){tickWatchAction(f.start+ms);finite(f.prop);finite(f.a.left.a);finite(f.a.right.a);if(ms===1900)assert(f.prop.getObjectByName('medLid').rotation.x<-1.5&&f.prop.getObjectByName('medStrip').visible,'spectator sees lid and bandage')}
 finishWatchAction();clearSpectatorScene();stage3d=-1;
}
mode='play';s=initial(4);replenish(s);syncScene(s);
console.log('PASS medical kit both spectator seats, matching impact time and recovery.');

// Online mirror match: one rig per Gleb, fixed opposite sides of the TV.
for(const view of ['play','spectate']){
 mode=view;s=initialOnline(4,4);replenish(s);s.stage=s.localChar=4;syncScene(s);scene.updateMatrixWorld(true);
 assert(onlineSlaviks.p&&onlineSlaviks.e&&onlineSlaviks.p.root!==onlineSlaviks.e.root,'two robots in mirror match');
 assert(onlineSlaviks.p.home.z>0&&onlineSlaviks.e.home.z<0,'robots on opposite sides of monitor');
 for(const side of ['p','e']){
  const rig=onlineSlaviks[side],peer=onlineSlaviks[other(side)];
  for(let n=0;n<=535;n+=5){
   const f=onlineSlavikPoseAt(rig,n/100);poseSlavik(rig,f.pos,f.yaw,f.gait,f.strike,f.lean);scene.updateMatrixWorld(true);
   assert(Math.sign(f.pos.z)===Math.sign(rig.home.z),'robot stays in owner half');
   const bounds=new T.Box3().setFromObject(rig.root);assert(bounds.min.x>1.8&&!bounds.intersectsBox(new T.Box3().setFromObject(peer.root)),'robots do not collide');
   finite(rig.root);
  }
  resetSlavikPose();
 }
}
for(const view of ['play','spectate'])for(const [localChar,enemyChar] of [[2,0],[0,2],[2,2]]){
 mode=view;s=initialOnline(localChar,enemyChar);replenish(s);s.stage=enemyChar;s.localChar=localChar;
 for(const side of ['p','e'])if(seatCharacter(s,side)===2){s.actor[side].inv=['leyla','leyla','gpu'];s.actor[side].slots=[0,1,2]}
 syncScene(s);scene.updateMatrixWorld(true);
 for(const side of ['p','e']){
  const pets=view==='spectate'?watchRig[side].pets:side==='p'?localLeylaPets:leylaPets;
  assert(pets.filter(p=>p.visible).length===(seatCharacter(s,side)===2?2:0),'correct visible shoulder dogs: '+view+' '+localChar+' '+enemyChar+' '+side);
  if(seatCharacter(s,side)===2)assert(itemModels.filter(o=>o.userData.interaction.side===side&&o.userData.interaction.id==='leyla').length===2,'two collar markers');
  if(view==='spectate'&&seatCharacter(s,side)===2){
   const f=startWatchAction({kind:'item',actor:side,item:'leyla',itemIndex:0},100);assert(f.pet&&f.prop,'spectator dog leaves actual shoulder');
   for(let ms=100;f.visualMs<700;ms+=35)tickSpectatorScene(ms);
   assert(f.prop.visible&&!f.pet.visible&&pets.filter(p=>p.visible).length===1,'only used dog leaves shoulder, other remains');
   finishWatchAction();assert(pets.filter(p=>p.visible).length===2,'uncanceled dogs restored after presentation');
  }
 }
 if(view==='play'&&localChar===2)for(const aspect of [1.777,1,.52]){
  camera.aspect=aspect;camera.fov=aspect<.85?82:59;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);syncLeylaPets(s);scene.updateMatrixWorld(true);
  for(const pet of localLeylaPets){const pt=new T.Box3().setFromObject(pet).getCenter(new T.Vector3()).project(camera);assert(Math.abs(pt.x)<.95&&Math.abs(pt.y)<.95,'own Leyla visible at shoulder on '+aspect)}
 }
}
mode='play';s=initial(4);replenish(s);syncScene(s);
console.log('PASS: independent mirrored robots; two Leyla dogs and collars for all three online Alfredo pairings, first-person and spectator flight.');


 // Every character stays opaque before and after the async decode, across room rebuilds.
 for(const d of actorLook){
  const tx=portraitTexture(d.id),img=document.createElement('canvas');img.width=825;img.height=1100;
  const c=img.getContext('2d');c.fillStyle='#ff8040';c.fillRect(400,200,40,40);
  const loaded=pendingPortraits.get(tx.userData.file);assert(loaded,'registered texture request '+d.id);
  loaded[0].image=img;loaded[1](loaded[0]);
  assert(tx===portraitTexture(d.id)&&tx.userData.decoded,'stable texture identity '+d.id);
  const ctx=tx.image.getContext('2d');assert(ctx.getImageData(410,210,1,1).data[0]===255,'new portrait image drawn');
  assert(ctx.getImageData(0,0,1,1).data[3]===255,'transparent source never makes holes');
 }
 for(const view of ['play','spectate'])for(const [localChar,enemyChar] of [[3,0],[0,3],[3,3]])for(const aspect of [.52,1.77]){
  mode=view;s=initialOnline(localChar,enemyChar);replenish(s);s.stage=enemyChar;s.localChar=localChar;syncScene(s);
  camera.aspect=aspect;if(view==='spectate')tickSpectatorScene(0);else{camera.fov=aspect<.85?82:59;camera.updateProjectionMatrix();settleEntryCamera()}scene.updateMatrixWorld(true);
  for(const side of ['p','e'])if(seatCharacter(s,side)===3){
   deckEffect(side,'elite');const f=deckFx.at(-1),stateBefore=JSON.stringify(s);
   tickDeckFx(f.start+100);assert(f.hearts.every(h=>!h.visible),'hearts wait for contact');
   tickDeckFx(f.start+f.duration*.57);frameEliteCamera(f.start+f.duration*.57);assert(f.hearts.every(h=>h.visible),'six hearts rise during kiss');
   for(let i=0;i<2;i++){
    const m=f.models[i],kiss=m.getObjectByName('EliteKissPoint'),torso=m.getObjectByName('EliteBareTorso');
    assert(torso?.geometry.attributes.position.count>1400&&m.getObjectByName('EliteHelmet'),'detailed bare torso and helmet');
    assert(Math.abs(kiss.getWorldPosition(new T.Vector3()).distanceTo(eliteCheek(side,i===0?-1:1).point))<.035,'mouth meets cheek '+view+' '+side);
    const head=m.getObjectByName('EliteHead').getWorldPosition(new T.Vector3()).project(camera),heart=f.hearts[i*3].position.clone().project(camera);
    assert(Math.abs(head.x)<.94&&Math.abs(head.y)<.85&&Math.abs(heart.x)<.94&&Math.abs(heart.y)<.94,'elite faces and hearts in frame '+view+' '+side+' '+aspect+' '+head.toArray()+' '+heart.toArray());
    assert(m.position.y===0&&m.visible,'guardian grounded');finite(m);
   }
   tickDeckFx(f.start+f.duration+1);frameEliteCamera(f.start+f.duration+1);if(view==='spectate')tickSpectatorScene(0);else settleEntryCamera();assert(!f.root.parent&&JSON.stringify(s)===stateBefore,'elite presentation cleans up without changing state');
  }
 }
 mode='play';s=initial(4);replenish(s);syncScene(s);
 console.log('PASS: opaque delayed portrait loads and paired elite guardians in campaign/online camera views.');

// A plate carrier is a physical vest and stays attached to the wearer.
mode='play';s=initial(0);replenish(s);s.actor.p.inv=['plate','lens'];s.actor.p.slots=[0,1];s.actor.e.inv=['plate'];s.actor.e.slots=[0];stage3d=-1;syncScene(s);
const keptLens=itemModels.find(o=>o.userData.interaction.id==='lens');
holdItem(0);assert(held?.lhand,'armor uses both hands');useHeld('plate');const armorStart=held.started;
for(let ms=0;ms<2200;ms+=80){updateHeld(armorStart+ms);finite(held.rig)}
updateHeld(armorStart+2201);assert(!held,'armor equip completes');
s.actor.p.inv=['lens'];s.actor.p.slots=[1];s.actor.p.shield=1;s.actor.p.armorId='plate';syncScene(s);
assert(itemModels.includes(keptLens),'unchanged inventory models reused');
animateItem('e','plate',0);const armorAction=actorAnim;for(let ms=0;ms<armorAction.duration;ms+=80){updateEnemyItem(armorAction.start+ms);finite(armorAction.prop)}
updateEnemyItem(armorAction.start+armorAction.duration+1);s.actor.e.inv=[];s.actor.e.slots=[];s.actor.e.shield=1;s.actor.e.armorId='plate';syncScene(s);
assert(equipped.enemyPlate?.parent===torso,'worn plate attached to torso');
const armorSize=new T.Box3().setFromObject(equipped.enemyPlate).getSize(new T.Vector3());assert(armorSize.x>.5&&armorSize.y>.5&&armorSize.z>.4,'volumetric armor with straps');
s.actor.e.shield=0;syncScene(s);assert(!equipped.enemyPlate,'armor disappears after absorption');
mode='play';s=initial(3);replenish(s);stage3d=-1;syncScene(s);
animateShot('p','e',0);const blankMortar=shotAnim;tickShotVisual(blankMortar.start+500);assert(blankMortar.visualMs===0,'late first frame preserves launch');tickShotVisual(blankMortar.start+1000);assert(blankMortar.visualMs===115&&blankMortar.projectile.visible,'low FPS keeps visible blank core');
assert(blankMortar.projectile.userData.shellType===0&&blankMortar.projectile.children[0].material.color.getHex()===0x6ab8ed&&!blankMortar.flash,'blue mortar projectile without live flash');
updateShotFx(blankMortar.start+blankMortar.duration+1);
animateShot('p','e',1);const liveMortar=shotAnim,pooledFlash=liveMortar.flash;updateShotFx(liveMortar.start+liveMortar.duration+1);
animateShot('p','e',1);assert(shotAnim.flash===pooledFlash&&shotAnim.light===liveMortar.light,'reuse shot effects');updateShotFx(shotAnim.start+shotAnim.duration+1);
console.log('PASS: armor pickup, worn geometry, inventory reuse, and blank projectile on late frames.');
mode='play';s=initial(4);replenish(s);syncScene(s);

const oldRoom=room,oldTorso=torso,oldHead=headPivot,oldChair=opponentChair,oldLeft=leftArm,oldRight=rightArm;
const host=makeStreamHost();
assert(host.root.userData.character==='gleb','intro host is Gleb');
assert(room===oldRoom&&torso===oldTorso&&headPivot===oldHead&&opponentChair===oldChair&&leftArm===oldLeft&&rightArm===oldRight,'story host must not replace live rig');
for(let t=0;t<29;t+=.1){host.sample(t,true);finite(host.root)}
let hostGeo;host.root.traverse(o=>{if(o.isMesh&&!hostGeo)hostGeo=o.geometry});
let liveDisposed=false,hostDisposed=false;oldTorso.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>liveDisposed=true)});
hostGeo.addEventListener('dispose',()=>hostDisposed=true);host.dispose();assert(hostDisposed&&!liveDisposed,'story actor disposes its own geometry only');
console.log({models,poses,items:count,shotFrames:shots,reactionChecks:6,freedomPathChecks:603});
`;
const fn=new Function('pendingPortraits','THREE','BEER_DATA','freedomPose','characterVoiceCue','ROSTIK_PHONE_INTRO_MS','ROSTIK_PORTRAIT',...Object.keys(rules),code+'\n'+hostSrc+'\n'+test);
fn(pendingPortraits,THREE,BEER_DATA,freedomPose,characterVoiceCue,ROSTIK_PHONE_INTRO_MS,ROSTIK_PORTRAIT,...Object.values(rules));
