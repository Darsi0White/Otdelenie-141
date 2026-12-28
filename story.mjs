/* Original, realtime 3D story cinematics for Otdelenie 141. */
import * as T from './lib/three.module.mjs';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), sm=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const rngFrom=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
const std=(color,roughness=.86,metalness=0,map=null)=>new T.MeshStandardMaterial({color,roughness,metalness,map,flatShading:true});
const basic=(color,opts={})=>new T.MeshBasicMaterial({color,...opts});
function group(parent,x=0,y=0,z=0,name=''){let g=new T.Group();g.position.set(x,y,z);g.name=name;parent?.add(g);return g}
function mesh(g,geo,mat,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
const box=(g,w,h,d,m,x=0,y=0,z=0)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
const ball=(g,m,x,y,z,sx,sy,sz,n=12)=>{let o=mesh(g,new T.SphereGeometry(1,n,8),m,x,y,z);o.scale.set(sx,sy,sz);return o};
const cyl=(g,r1,r2,h,m,x=0,y=0,z=0,n=12)=>mesh(g,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);
function rod(g,a,b,r1,r2,m,n=10){let p=V(...a),q=V(...b),v=q.clone().sub(p);let o=cyl(g,r1,r2,v.length(),m,...p.add(q).multiplyScalar(.5).toArray(),n);o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o}
function segment(g,r1,r2,m){return cyl(g,r1,r2,1,m)}
function poseSegment(o,a,b){let d=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=Math.max(.001,d.length());o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
function tex(color,kind,seed=12){const c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d'),r=rngFrom(seed);ctx.fillStyle=color;ctx.fillRect(0,0,256,256);for(let n=0;n<5500;n++){let x=r()*256,y=r()*256;ctx.fillStyle=r()<.5?'rgba(0,0,0,.065)':'rgba(255,230,200,.035)';ctx.fillRect(x,y,kind==='wood'?1+r()*3:1+r()*7,kind==='wood'?2+r()*70:1+r()*6)}if(kind==='wall'){for(let n=0;n<45;n++){ctx.beginPath();let x=r()*256,y=r()*256;ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=(r()-.5)*16;y+=r()*9;ctx.lineTo(x,y)}ctx.lineWidth=.6+r();ctx.strokeStyle='rgba(20,8,4,.27)';ctx.stroke()}}let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function pipe(g,points,m,r=.022){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),32,r,6,false),m)}
function point(g,c,intensity,dist,x,y,z){let l=new T.PointLight(c,intensity,dist,1.7);l.position.set(x,y,z);g.add(l);return l}
function blendFrames(t,frames){let i=frames.findIndex(f=>f[0]>=t);i=Math.max(1,i<0?frames.length-1:i);let a=frames[i-1],b=frames[i],u=sm(t,a[0],b[0]);return {pos:V(...a[1]).lerp(V(...b[1]),u),look:V(...a[2]).lerp(V(...b[2]),u)}}
function applyPose(cam,pose){cam.position.copy(pose.pos);cam.lookAt(pose.look)}
function blendGazeFrames(t,frames){
 const i=Math.max(1,frames.findIndex(f=>f[0]>=t)<0?frames.length-1:frames.findIndex(f=>f[0]>=t)),a=frames[i-1],b=frames[i],u=sm(t,a[0],b[0]),pos=V(...a[1]).lerp(V(...b[1]),u);
 const qa=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(V(...a[1]),V(...a[2]),V(0,1,0))),qb=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(V(...b[1]),V(...b[2]),V(0,1,0)));
 return {pos,look:pos.clone().add(V(0,0,-1).applyQuaternion(qa.slerp(qb,u)))};
}
function cameraFor(aspect){return new T.PerspectiveCamera(aspect<.85?78:aspect<1.3?65:54,aspect,.04,48)}
function setAspect(cam,aspect){cam.aspect=aspect;cam.fov=aspect<.85?78:aspect<1.3?65:54;cam.updateProjectionMatrix()}
function chair(g,cloth,steel){let c=group(g,0,0,.86,'PrologueChair');box(c,.81,.13,.69,cloth,0,.63,0);let b=box(c,.88,.84,.16,cloth,0,1.08,.34);b.rotation.x=-.07;for(let x of [-.31,.31]){rod(c,[x,.61,.23],[x,1.53,.39],.035,.035,steel);for(let z of [-.23,.23])rod(c,[x,.58,z],[x*1.14,.035,z*1.1],.035,.028,steel)}box(c,.33,.23,.035,steel,0,1.09,.438);for(let x of [-.12,.12])for(let y of [1.01,1.17])ball(c,steel,x,y,.466,.026,.026,.013,8);return c}
function personAtDesk(scene,cloth,skin,hair,shoe){let g=group(scene,0,0,.55,'SeatedPlayer');let upper=group(g,0,.77,0);let body=ball(upper,cloth,0,.38,0,.40,.48,.235,14);body.rotation.x=.07;ball(upper,cloth,0,.73,-.04,.245,.15,.198);ball(upper,skin,0,.85,-.02,.105,.17,.10);let head=group(upper,0,1.025,-.03);ball(head,skin,0,0,0,.197,.245,.195,16);ball(head,hair,0,.047,.021,.200,.22,.192,16);for(let x of [-.193,.193])ball(head,skin,x,-.016,0,.042,.070,.042,10);
 // Shirt folds & seam details across the back.
 let seam=std(0x302320);rod(upper,[-.30,.53,.17],[0,.66,.238],.013,.018,seam);rod(upper,[.30,.53,.17],[0,.66,.238],.013,.018,seam);rod(upper,[0,.12,.225],[0,.57,.239],.009,.009,seam);
 for(let side of [-1,1]){let x=side*.29;rod(upper,[x,.58,0],[side*.48,.18,-.21],.12,.145,cloth,12);rod(upper,[side*.48,.18,-.21],[side*.45,.09,-.74],.087,.105,cloth,12);ball(upper,skin,side*.44,.08,-.80,.092,.057,.14);rod(g,[side*.17,.68,0],[side*.17,.65,-.55],.13,.14,cloth);rod(g,[side*.17,.65,-.55],[side*.17,.15,-.61],.095,.12,cloth);box(g,.20,.13,.34,shoe,side*.17,.08,-.66)}
 return {g,upper,head};
}
function portalHand(g,skin,side){let p=group(g,0,0,0,'PortalHand');ball(p,skin,0,0,.055,.105,.065,.132,12);const fingers=[];for(let i=0;i<4;i++){let f=group(p,(i-1.5)*.045,0,.145);const L=[.104,.137,.148,.118][i];rod(f,[0,0,0],[0,0,L*.55],.025,.031,skin);ball(f,skin,0,0,L*.55,.028,.027,.029,9);let tip=group(f,0,0,L*.55);rod(tip,[0,0,0],[0,-.013,L*.50],.020,.025,skin);ball(tip,skin,0,-.013,L*.52,.021,.023,.024,9);fingers.push({f,tip})}let thumb=group(p,side*.095,-.022,.028);thumb.rotation.y=side*.9;rod(thumb,[0,0,0],[0,-.015,.082],.029,.037,skin);ball(thumb,skin,0,-.02,.082,.029,.026,.030);p.scale.setScalar(1.48);return {p,fingers,thumb}}
function deskScene(aspect,selectedViewer=null){
 let sc=new T.Scene();sc.background=new T.Color(0x100807);sc.fog=new T.FogExp2(0x100807,.045);let cam=cameraFor(aspect);
 let wall=std(0xffffff,.93,0,tex('#432c25','wall')),wood=std(0xffffff,.85,0,tex('#664331','wood',48)),metal=std(0x38302c,.6,.5),dark=std(0x171616,.94),cloth=std(0xffffff,.94,0,tex('#282020','cloth',73)),skin=std(0x886553,.86),hair=std(0x1d1413,.95),cup=std(0xb49577,.75),black=std(0x100c0b,.93);
 box(sc,8,.12,8,wall,0,-.06,.40);box(sc,8,4.0,.19,wall,0,2,-2.62);for(let x of [-3.88,3.88])box(sc,.16,4,8,wall,x,2,.4);box(sc,8,.15,8,dark,0,4,.4);
 for(let x of [-3.3,3.3])box(sc,.21,4,.20,metal,x,2,-2.44);for(let y of [.35,3.55])box(sc,7.5,.11,.14,metal,0,y,-2.48);for(let x of [-2.7,2.4])pipe(sc,[[x,3.84,-2.39],[x-.2,3.1,-2.36],[x+.25,2.3,-2.37],[x+.25,.7,-2.39]],dark,.043);
 // Worn desk, computer tower, mechanical keyboard, mug and papers.
 box(sc,4.15,.15,1.22,wood,0,.85,-.92);for(let x of [-1.76,1.76])box(sc,.16,.80,.85,metal,x,.40,-.92);
 box(sc,.46,.61,.68,dark,-1.69,1.22,-1.29);for(let y of [1.16,1.23,1.30,1.37,1.44])box(sc,.31,.025,.02,metal,-1.69,y,-.934);box(sc,.05,.024,.024,basic(0xbb6d3d),-1.78,1.03,-.925);
 box(sc,1.50,.095,.46,metal,0,.982,-.47).rotation.x=.075;for(let row=0;row<5;row++)for(let col=0;col<15;col++){box(sc,.078,.031,.059,dark,-.66+col*.094,1.042,-.63+row*.079)}
 box(sc,.49,.018,.39,cup,-1.14,.949,-.43).rotation.y=.17;
 cyl(sc,.124,.107,.24,cup,1.27,1.047,-.51,20);cyl(sc,.101,.101,.005,black,1.27,1.172,-.51,20);mesh(sc,new T.TorusGeometry(.082,.022,6,16),cup,1.417,1.07,-.51);
 let casing=group(sc,0,0,-1.67,'Monitor');box(casing,2.85,1.74,.35,metal,0,1.94,0);box(casing,2.71,1.59,.055,black,0,1.94,.193);box(casing,.28,.44,.28,metal,0,1.18,-.09);box(casing,1.02,.10,.55,metal,0,1.02,-.05);
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=432;let ctx=canvas.getContext('2d'),display=new T.CanvasTexture(canvas);display.colorSpace=T.SRGBColorSpace;display.minFilter=T.LinearFilter;
 const surface=mesh(casing,new T.PlaneGeometry(2.62,1.49),new T.MeshBasicMaterial({map:display,toneMapped:false}),0,1.94,.226);surface.name='PortalScreen';
 for(let j=0;j<5;j++)box(casing,.025,.022,.035,metal,-1.26+j*.06,1.11,.20);ball(casing,black,0,2.76,.191,.033,.026,.019);box(casing,.043,.026,.022,basic(0xc68750),1.27,1.11,.198);
 pipe(sc,[[-.2,1.1,-1.94],[-.9,.94,-1.92],[-1.88,.89,-1.6],[-1.87,.08,-1.62]],black,.022);
 // Electrical warning plate and industrial wall detail.
 const plate=group(sc,2.6,2.68,-2.48);box(plate,.53,.63,.055,metal);let tri=new T.Shape();tri.moveTo(0,.22);tri.lineTo(-.21,-.18);tri.lineTo(.21,-.18);tri.closePath();mesh(plate,new T.ShapeGeometry(tri),basic(0xa57542),0,.025,.035);let bolt=new T.Shape();bolt.moveTo(.04,.14);bolt.lineTo(-.10,-.025);bolt.lineTo(-.017,-.025);bolt.lineTo(-.06,-.16);bolt.lineTo(.105,.035);bolt.lineTo(.02,.035);bolt.closePath();mesh(plate,new T.ShapeGeometry(bolt),basic(0x241912),0,.025,.037);
 chair(sc,cloth,metal);let victim=personAtDesk(sc,cloth,skin,hair,black);
 const arms=[-1,1].map(side=>{let base=group(sc,0,0,0,'MonitorArm');let armSkin=std(0x9b7460,.82);let upper=segment(base,.091,.145,armSkin),fore=segment(base,.077,.100,armSkin),elbow=ball(base,armSkin,0,0,0,.10,.10,.10);let h=portalHand(base,armSkin,side);return {side,base,upper,fore,elbow,h}});
 sc.add(new T.HemisphereLight(0xb09a83,0x21100d,.58));let screenLight=point(sc,0xffd5a5,7.6,5.1,0,2.0,-1.27);let rear=point(sc,0xe68c53,5.0,6.1,-1.9,3.0,2.5);point(sc,0xc44832,3.5,4.7,2.7,2.8,-1.8);
 let lastFrame=-1;function drawScreen(time){let frame=Math.floor(time*15);if(frame===lastFrame)return;lastFrame=frame;let r=rngFrom(frame+911),f=sm(time,2.05,3.0);ctx.fillStyle='#ab8e6e';ctx.fillRect(0,0,768,432);let grad=ctx.createRadialGradient(375,210,35,375,210,435);grad.addColorStop(0,f>.4?'#312124':'#e0c3a0');grad.addColorStop(.58,f>.4?'#5c413a':'#a78d72');grad.addColorStop(1,'#291c19');ctx.globalAlpha=.95;ctx.fillStyle=grad;ctx.fillRect(0,0,768,432);ctx.globalAlpha=1;
  for(let n=0;n<620;n++){ctx.fillStyle=r()<.5?'rgba(0,0,0,.13)':'rgba(255,236,215,.12)';ctx.fillRect(r()*768,r()*432,2+r()*8,1+r()*3)}
  for(let y=0;y<432;y+=4){ctx.fillStyle='rgba(12,9,8,.20)';ctx.fillRect(0,y,768,1)}
  if(f>0){ctx.strokeStyle='rgba(218,168,132,'+(.34*f)+')';ctx.lineWidth=2;for(let n=0;n<7;n++){ctx.beginPath();ctx.ellipse(384,216,40+n*34,16+n*22,.1*Math.sin(time+n),0,Math.PI*2);ctx.stroke()}}
  display.needsUpdate=true;
 }
 function sample(time,motion=true){drawScreen(time);let reach=sm(time,2.28,4.02),pull=sm(time,4.08,5.92),grab=sm(time,3.75,4.15);let wiggle=motion?Math.sin(time*8)*.012:0;victim.g.position.z=.55-1.78*pull;victim.g.position.y=.36*sm(time,4.3,5.25);victim.upper.rotation.x=-.13-.83*pull;victim.head.rotation.y=wiggle+.16*sm(time,2.6,3.3);
 for(let a of arms){let {side}=a;a.base.visible=time>2.25;let from=V(side*.94,2.04,-1.445),elbow=V(side*(.99+.22*reach),2.02-.23*reach,-1.42+1.06*reach-.34*pull),wrist=V(side*(.92-.51*reach),2.02-.37*reach+.28*pull,-1.43+1.89*reach-1.70*pull);poseSegment(a.upper,from,elbow);poseSegment(a.fore,elbow,wrist);a.elbow.position.copy(elbow);a.h.p.position.copy(wrist);a.h.p.rotation.set(.32*reach,-side*.65*reach,side*.28);for(let {f,tip} of a.h.fingers){f.rotation.x=.22+.65*grab;tip.rotation.x=.20+.58*grab}}
 screenLight.intensity=7.6+7.5*sm(time,2.2,3.4);screenLight.color.set(time<2.1?0xffd5a5:0xb8a5a1);
 let p=blendFrames(time,[[0,[0,2.38,4.12],[0,1.80,-1.44]],[2.25,[.16,2.25,3.02],[0,1.84,-1.44]],[3.95,[.08,2.12,2.18],[0,1.85,-1.44]],[4.30,[.16,2.17,1.71],[0,1.89,-1.45]],[5.60,[.04,2.03,-.89],[0,1.96,-1.47]],[6.15,[0,1.94,-1.36],[0,1.94,-1.8]]]);applyPose(cam,p);
 return {scene:sc,camera:cam,fade:Math.max(1-sm(time,0,.55),sm(time,5.45,6.0)),glare:0,subtitle:''};}
 function sampleViewer(time,aspect,motion=true){
  setAspect(cam,aspect);
  // A real monitor in the viewer's room: selection appears inside the game
  // interface, then the picture breaks down into the dark space behind the glass.
  const frame=Math.floor(Math.min(time,10.55)*18);
  if(frame!==lastFrame){
   lastFrame=frame;const r=rngFrom(frame+4127),darkness=sm(time,4.1,6.35),glitch=sm(time,3.8,4.55)*(1-sm(time,6.0,6.7));
   ctx.fillStyle='#201713';ctx.fillRect(0,0,768,432);
   if(darkness<1){
    const g=ctx.createLinearGradient(0,0,768,432);g.addColorStop(0,'#422a23');g.addColorStop(1,'#0e0b0b');ctx.fillStyle=g;ctx.fillRect(0,0,768,432);
    ctx.textAlign='left';ctx.fillStyle='#d5b99c';ctx.font='bold 54px monospace';ctx.fillText('ОТДЕЛЕНИЕ',45,92);ctx.fillText('141',45,148);
    ctx.font='23px monospace';ctx.fillStyle='#c3a68e';ctx.fillText('ПОСЛЕДНИЙ СТОЛ',49,187);
    for(let i=0;i<5;i++){ctx.strokeStyle='#806451';ctx.strokeRect(48+i*85,218,76,108);ctx.fillStyle='#382721';ctx.fillRect(51+i*85,221,70,102);ctx.fillStyle='#a88e75';ctx.font='bold 25px monospace';ctx.fillText('0'+(i+1),67+i*85,280)}
    ctx.fillStyle='#14110f';ctx.fillRect(47,344,305,47);ctx.strokeStyle='#806451';ctx.strokeRect(47,344,305,47);ctx.fillStyle='#dec2a5';ctx.font='bold 22px monospace';ctx.fillText('СОВМЕСТНАЯ ПАРТИЯ',59,375);
    ctx.fillStyle='#100c0bf4';ctx.fillRect(389,113,347,209);ctx.strokeStyle='#b1946c';ctx.lineWidth=3;ctx.strokeRect(389,113,347,209);
    ctx.textAlign='center';ctx.fillStyle='#e7c797';ctx.font='bold 23px monospace';ctx.fillText('УЧАСТНИК ВЫБРАН',563,155);
    ctx.fillStyle='#fff0ce';ctx.font='bold 37px monospace';ctx.fillText(selectedViewer||'Игрок',563,221,326);
    ctx.fillStyle='#b1caa0';ctx.font='bold 23px monospace';ctx.fillText('ПОДКЛЮЧЕНИЕ…',563,271);
   }
   if(darkness>0){
    ctx.globalAlpha=darkness;const portal=ctx.createRadialGradient(384,216,12,384,216,420);portal.addColorStop(0,'#030304');portal.addColorStop(.52,'#080709');portal.addColorStop(1,'#211315');ctx.fillStyle=portal;ctx.fillRect(0,0,768,432);ctx.globalAlpha=1;
   }
   if(glitch>0){
    for(let n=0;n<15;n++){let yy=r()*432,hh=1+r()*12;ctx.fillStyle=r()<.5?'rgba(181,98,80,'+(.35*glitch)+')':'rgba(0,0,0,'+(.74*glitch)+')';ctx.fillRect(0,yy,768,hh)}
    for(let n=0;n<150;n++){ctx.fillStyle='rgba(200,190,170,'+(.30*glitch)+')';ctx.fillRect(r()*768,r()*432,3+r()*14,1+r()*2)}
   }
   for(let y=0;y<432;y+=4){ctx.fillStyle='rgba(8,7,9,.21)';ctx.fillRect(0,y,768,1)}
   display.needsUpdate=true;
  }
  const lean=sm(time,1.3,3.9),reach=sm(time,6.2,9.25),grab=sm(time,8.85,9.42),pull=sm(time,9.45,10.48),vanish=sm(time,10.24,10.68);
  victim.g.position.set(0,.15*pull,.55-.30*lean-2.34*pull);
  victim.g.visible=vanish<.98;victim.upper.rotation.x=-.08-.20*lean-.62*pull;
  victim.head.rotation.set(-.04-.08*lean,.12*sm(time,.5,2.1)-.12*sm(time,4.0,5.1)+(motion?.045*Math.sin(time*5)*reach:0),0);
  // The hands are aimed at the viewer's shoulders and travel back toward the
  // monitor only during the quick pull, rather than passing freely through him.
  for(const a of arms){
   const side=a.side;a.base.visible=time>=6.15&&time<10.72;
   const from=V(side*.86,1.98,-1.44);
   const elbow=V(side*(.90+.18*reach-.23*pull),1.96-.19*reach+.04*pull,-1.44+.91*reach-.75*pull);
   const wrist=V(side*(.86-.48*reach),1.98-.43*reach+.14*pull,-1.44+1.54*reach-1.77*pull);
   poseSegment(a.upper,from,elbow);poseSegment(a.fore,elbow,wrist);a.elbow.position.copy(elbow);a.h.p.position.copy(wrist);
   a.h.p.rotation.set(.24*reach,-side*.37*reach,side*.33);
   for(const {f,tip} of a.h.fingers){f.rotation.x=.10+.93*grab;tip.rotation.x=.13+.87*grab}
   a.h.thumb.rotation.y=side*(.95-.33*grab);
  }
  screenLight.intensity=T.MathUtils.lerp(9.3,1.65,sm(time,4.0,6.5))+3.1*grab*(1-pull);
  screenLight.color.set(time<4.2?0xffce98:0x9ea6cb);
  const pos=blendFrames(time,[
   [0,[1.78,2.30,2.80],[.22,1.84,-1.43]],
   [2.4,[1.65,2.23,1.95],[.42,1.90,-1.44]],
   [4.1,[1.47,2.13,1.32],[.27,1.92,-1.44]],
   [6.45,[1.20,2.03,1.45],[.03,1.86,-1.44]],
   [9.25,[1.04,2.00,1.22],[0,1.75,-.70]],
   [9.5,[1.03,2.01,1.20],[0,1.80,-.70]],
   [10.5,[.24,1.94,-1.08],[0,1.94,-1.48]],
   [11.5,[0,1.94,-1.37],[0,1.94,-1.75]],
   [13.3,[0,1.94,-1.37],[0,1.94,-1.75]]
  ]);
  if(motion&&grab>0&&pull<1){pos.pos.x+=.018*Math.sin(time*37);pos.pos.y+=.018*Math.cos(time*31)}
  applyPose(cam,pos);
  return {scene:sc,camera:cam,fade:Math.max(1-sm(time,0,.65),sm(time,10.85,11.38)),glare:0,subtitle:'',stream:null,phase:'viewer'};
 }
 return {scene:sc,camera:cam,sample,sampleViewer,arms,victim,surface};
}
function guard(g,side,coat,pants,boots,skin,mask){
 let root=group(g,side*1.8,0,-3.3,'FacelessGuard'),body=group(root,0,0,0);ball(body,coat,0,1.35,0,.34,.47,.21,12);ball(body,coat,0,1.65,-.015,.33,.24,.21,12);
 ball(body,coat,0,1.93,-.02,.225,.292,.217,14);ball(body,mask,0,1.91,.083,.167,.208,.139,14);ball(body,coat,0,2.06,-.02,.211,.14,.18,12);box(body,.035,.61,.015,boots,0,1.36,.213);
 const legs=[];for(let s of [-1,1]){let leg=group(body,s*.13,.98,0);rod(leg,[0,0,0],[0,-.46,0],.115,.13,pants);rod(leg,[0,-.46,0],[0,-.88,0],.092,.109,pants);box(leg,.20,.14,.33,boots,0,-.90,.075);legs.push(leg)}
 const arms=[];for(let s of [-1,1]){let arm=group(body,s*.30,1.60,0);rod(arm,[0,0,0],[s*.10,-.36,0],.09,.12,coat);let elbow=group(arm,s*.10,-.36,0);rod(elbow,[0,0,0],[0,-.33,0],.077,.091,coat);ball(elbow,skin,0,-.37,0,.08,.105,.07);arms.push({arm,elbow})}
 let lamp=null,beam=null;if(side===1){lamp=group(body,-.25,1.42,.37,'Flashlight');cyl(lamp,.056,.064,.30,boots,0,0,0,12).rotation.x=Math.PI/2;cyl(lamp,.087,.07,.07,boots,0,0,.17,12).rotation.x=Math.PI/2;let lens=cyl(lamp,.065,.065,.011,basic(0xffefd1,{toneMapped:false}),0,0,.209);lens.rotation.x=Math.PI/2;arms[0].arm.rotation.x=-1.05;arms[0].elbow.rotation.x=-.85;beam=mesh(lamp,new T.ConeGeometry(.76,2.2,24,1,true),basic(0xffe6bd,{transparent:true,opacity:.055,depthWrite:false,side:T.DoubleSide}),0,0,1.31);beam.rotation.x=-Math.PI/2;beam.castShadow=false;beam.receiveShadow=false}
 return {root,body,legs,arms,lamp,beam,side};
}
function guardsScene(aspect){
 let sc=new T.Scene();sc.background=new T.Color(0x08090a);sc.fog=new T.FogExp2(0x08090a,.105);let cam=cameraFor(aspect);
 let wall=std(0xffffff,.97,0,tex('#423c36','wall',631)),metal=std(0x2d2b2a,.68,.42),floor=std(0xffffff,.96,0,tex('#51463e','wall',111)),coat=std(0xffffff,.94,0,tex('#29282b','cloth',76)),coat2=std(0xffffff,.94,0,tex('#342d2a','cloth',19)),pants=std(0x1b1b1b),boots=std(0x171716,.8),skin=std(0x67554a),mask=basic(0x070606);
 box(sc,7,.13,10,floor,0,-.06,-.8);box(sc,7,3.6,.18,wall,0,1.8,-5.7);box(sc,7,.14,10,metal,0,3.6,-.8);for(let x of [-3.45,3.45]){box(sc,.15,3.6,10,wall,x,1.8,-.8);for(let z of [-4.8,-2.4,0,2.4])box(sc,.19,3.6,.18,metal,x* .97,1.8,z)}
 box(sc,1.65,2.55,.13,metal,0,1.275,-5.56);for(let x of [-.85,.85])box(sc,.13,2.65,.18,boots,x,1.33,-5.45);box(sc,1.83,.14,.18,boots,0,2.64,-5.45);for(let x of [-2.4,2.4]){box(sc,.25,.16,.65,metal,x,3.43,-2.0);box(sc,.18,.018,.50,basic(0x98846f,{toneMapped:false}),x,3.335,-2.0)}
 sc.add(new T.HemisphereLight(0x9e9bac,0x201916,.34));point(sc,0xe1b691,9,7,0,2.70,-4.7);point(sc,0x8e3830,3.7,6,-2.8,2.4,-5.1);point(sc,0x9daaaf,1.5,4,0,1.3,3.9);
 let guards=[guard(sc,-1,coat,pants,boots,skin,mask),guard(sc,1,coat2,pants,boots,skin,mask)];
 function sample(time,motion=true){let approach=sm(time,.40,3.30),still=1-sm(time,2.8,3.30),lean=sm(time,3.15,4.1);let p=blendFrames(time,[[0,[0,.34,3.35],[0,1.20,-2.0]],[1.45,[.045,.39,3.35],[0,1.65,-1.5]],[3.3,[0,.40,3.35],[0,1.78,1.1]],[5.4,[0,.47,3.35],[0,1.88,1.1]]]);applyPose(cam,p);if(motion)cam.rotateZ(.035*(1-approach));
 for(let d of guards){let {side}=d,step=Math.sin(time*7+side*.6)*still;d.root.position.set(side*(1.60-.89*approach),Math.abs(step)*.055,-3.7+4.78*approach);d.root.rotation.y=-side*.13;d.body.rotation.x=.17*lean;d.legs[0].rotation.x=step*.37;d.legs[1].rotation.x=-step*.37;d.arms[1].arm.rotation.x=-step*.37-.18*lean;if(side===-1)d.arms[0].arm.rotation.x=step*.37}
 let flashlight=guards[1].lamp;sc.updateMatrixWorld(true);flashlight.lookAt(cam.position); // lamp local +Z points toward the viewer
 return {scene:sc,camera:cam,fade:Math.max(1-sm(time,0,.65),sm(time,4.95,5.5)),glare:(motion?.78:.36)*sm(time,3.45,4.35)*(1-sm(time,4.85,5.2)),subtitle:time>=.55&&time<3.6?'Огнев, Райзен, тащите его сюда.':''};}
 return {scene:sc,camera:cam,sample,guards};
}
export const PROLOGUE_DURATION=11650;
export function createPrologue(aspect=16/9){
 const desk=deskScene(aspect),hall=guardsScene(aspect);
 return {desk,hall,sample(ms,aspect,motion=true){let t=Math.max(0,Math.min(PROLOGUE_DURATION,ms))/1000;if(t<6.15){setAspect(desk.camera,aspect);return desk.sample(t,motion)}setAspect(hall.camera,aspect);return hall.sample(t-6.15,motion)},dispose(){disposeTree(desk.scene);disposeTree(hall.scene)}};
}
export function disposeTree(root){let geos=new Set(),mats=new Set(),textures=new Set();root.traverse(o=>{if(o.isMesh){if(o.isInstancedMesh)o.dispose();geos.add(o.geometry);for(let m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);if(m.map)textures.add(m.map)}}});for(let g of geos)g.dispose();for(let t of textures)t.dispose();for(let m of mats)m.dispose();root.removeFromParent()}
/* Bright, hand-coloured woodland beyond the physical exit door. Baked vertex colours
   make the exterior independent of the interior's red lights, with instanced trees. */
const pathX=d=>.8*Math.sin(d*.18)*(1-Math.exp(-d*.2));
function earth(x,d){return -.025+.105*Math.sin(x*.49+d*.20)*Math.min(1,d*.2)*Math.min(1,Math.abs(x-pathX(d))*.32)+.055*Math.cos(x*.23-d*.34)*Math.min(1,d*.2)}
function coloredGeo(geo,shade=.24){const p=geo.attributes.position,n=geo.attributes.normal,cs=[];let sun=V(-.5,.75,.4).normalize();for(let i=0;i<p.count;i++){let l=.76+shade*Math.max(-.1,V(n.getX(i),n.getY(i),n.getZ(i)).dot(sun));cs.push(l,l,l)}geo.setAttribute('color',new T.Float32BufferAttribute(cs,3));return geo}
function instanced(parent,name,geo,entries,shade=.23){let m=new T.InstancedMesh(coloredGeo(geo,shade),new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,fog:false}),entries.length),obj=new T.Object3D();m.name=name;for(let i=0;i<entries.length;i++){let e=entries[i];obj.position.set(...e.p);obj.rotation.set(...(e.r||[0,0,0]));obj.scale.set(...e.s);obj.updateMatrix();m.setMatrixAt(i,obj.matrix);m.setColorAt(i,new T.Color(e.c))}m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();parent.add(m);return m}
export function createForest(){
 const root=group(null,3.07,0,-4.75,'FreedomWoodland');let R=rngFrom(309241);
 const skyGeo=new T.SphereGeometry(90,48,24),skyCol=[],pos=skyGeo.attributes.position,top=new T.Color(0x89bcd8),horizon=new T.Color(0xe4e9c4),low=new T.Color(0x94b084);
 for(let i=0;i<pos.count;i++){let y=pos.getY(i)/90,c=y>=0?horizon.clone().lerp(top,sm(y,0,.72)):horizon.clone().lerp(low,sm(-y,0,.40));skyCol.push(c.r,c.g,c.b)}skyGeo.setAttribute('color',new T.Float32BufferAttribute(skyCol,3));let sky=mesh(root,skyGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,toneMapped:false}),0,2,-13);sky.name='WoodlandSky';sky.castShadow=false;sky.receiveShadow=false;sky.frustumCulled=false;
 const sun=mesh(root,new T.SphereGeometry(.92,16,12),basic(0xfff0bc,{fog:false,toneMapped:false}),-13,14,-37);sun.castShadow=false;
 // Irregular low-poly terrain with softly coloured dirt track from the threshold.
 const geo=new T.PlaneGeometry(72,49,144,98);geo.rotateX(-Math.PI/2);geo.translate(0,0,-24.5);let p=geo.attributes.position,c=[];let greens=[0x57783e,0x668747,0x6a9143,0x7d9852,0x72944a].map(x=>new T.Color(x)),gravel=[0x8e815c,0xa0926b,0x857550,0xb0a17a].map(x=>new T.Color(x));
 for(let i=0;i<p.count;i++){let x=p.getX(i),d=-p.getZ(i),dist=Math.abs(x-pathX(d)),border=1.03+.16*Math.sin(d*1.1);p.setY(i,earth(x,d));let grass=greens[Math.floor(R()*greens.length)].clone(),dirt=gravel[Math.floor(R()*gravel.length)];grass.lerp(dirt,1-sm(dist,border-.24,border+.28));c.push(grass.r,grass.g,grass.b)}
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();let ground=mesh(root,geo,new T.MeshBasicMaterial({vertexColors:true,fog:false}));ground.name='ForestGround';
 // Baked contact shadows, foliage, trunks and branches. The walking corridor stays clear.
 let trunks=[],whiteTrunks=[],barkMarks=[],leaves=[],pines=[],shadows=[],shrubs=[],flowers=[],grass=[],stones=[],hills=[];
 const add=(arr,p,s,c,r)=>arr.push({p,s,c,r});
 const leafColors=[0x45672e,0x507631,0x66843e,0x719348,0x3f602f,0x809c48],pineColors=[0x375934,0x456d3c,0x527e43,0x3b6440,0x628b4b];
 const mask=(x,d)=>Math.abs(x-pathX(d))<2.1+d*.014;
 const treePositions=[];
 for(let n=0;n<200;n++){let d=3.0+R()*40,x=(R()-.5)*53;if(mask(x,d)||d<5.5&&Math.abs(x)<4.0||treePositions.some(([xx,dd])=>Math.hypot(x-xx,d-dd)<1.70))continue;treePositions.push([x,d])}
 // Deliberately frame the exit with two nearest trees rather than leaving a bare horizon.
 treePositions.push([-3.7,5.3],[3.6,6.6],[-4.5,10.7],[5.3,12.2]);
 for(let [x,d] of treePositions){let h=4.2+R()*4.6,r=.105+R()*.16,y=earth(x,d),birch=R()<.40,far=sm(d,22,44);let bark=new T.Color(birch?0xd4cbb1:0x584b35).lerp(new T.Color(0x8d9f82),far*.35);
  add(birch?whiteTrunks:trunks,[x,y+h*.47,-d],[r,h*.94,r],bark,[0,R()*Math.PI,0]);
  add(shadows,[x+.38,y+.028,-d-.1],[.85+r*2,.011,.64+r*2],0x526d3e,[0,R(),0]);
  if(birch){for(let j=0;j<7;j++){let a=R()*Math.PI*2,by=y+h*(.12+R()*.68);add(barkMarks,[x+Math.sin(a)*r*.91,by,-d+Math.cos(a)*r*.91],[.10+R()*.09,.027+R()*.065,.028],0x514b3d,[0,a,0])}
   for(let j=0;j<4;j++){let a=R()*Math.PI*2,bx=x+Math.sin(a)*(.6+R()*.8),bz=-d+Math.cos(a)*(.6+R()*.8),by=y+h*(.70+R()*.13),end=V(bx,by,bz),start=V(x,y+h*.52,-d),v=end.clone().sub(start),mid=start.clone().lerp(end,.5),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize()),e=new T.Euler().setFromQuaternion(q);add(trunks,mid.toArray(),[r*.35,v.length(),r*.35],bark,[e.x,e.y,e.z]);let cc=new T.Color(leafColors[Math.floor(R()*leafColors.length)]).lerp(new T.Color(0xa6b69b),far*.39);add(leaves,[bx,by+.35,bz],[1.0+R()*.58,.93+R()*.5,1.0+R()*.65],cc,[R(),R()*6,R()*.4])}
   add(leaves,[x,y+h*.91,-d],[1.30,1.27,1.15],leafColors[Math.floor(R()*leafColors.length)],[0,R()*6,0]);
  }else{for(let j=0;j<5;j++){let q=j/5,w=(1.1+R()*.25)*(1-q*.73)*(h/6),hh=h*.32,cc=new T.Color(pineColors[Math.floor(R()*pineColors.length)]).lerp(new T.Color(0xa0b49a),far*.36);add(pines,[x,y+h*(.38+q*.56),-d],[w,hh,w],cc,[.02*(R()-.5),R()*6,.02*(R()-.5)])}}
 }
 for(let n=0;n<230;n++){let d=.8+R()*34,x=(R()-.5)*37;if(Math.abs(x-pathX(d))<1.6)continue;let y=earth(x,d);add(shrubs,[x,y+.22,-d],[.25+R()*.50,.20+R()*.32,.24+R()*.44],leafColors[Math.floor(R()*leafColors.length)],[0,R()*6,0])}
 for(let n=0;n<3100;n++){let d=.3+R()*31,x=(R()-.5)*35,dist=Math.abs(x-pathX(d));if(dist<1.18)continue;let y=earth(x,d);add(grass,[x,y+.085,-d],[.075+R()*.095,.14+R()*.24,.07+R()*.12],[0x75914c,0x638d3f,0x9ca85a,0x4c7835][Math.floor(R()*4)],[0,R()*6,(R()-.5)*.28]);if(n%14===0&&d<16){add(flowers,[x,y+.19,-d],[.033,.035,.033],R()<.6?0xe7dcb1:0xeac35f)}}
 for(let n=0;n<170;n++){let d=R()*21,x=pathX(d)+(R()-.5)*3.1,y=earth(x,d);add(stones,[x,y+.035,-d],[.025+R()*.095,.02+R()*.037,.035+R()*.09],R()<.5?0x96917d:0x706c58,[R(),R(),R()])}
 for(let n=0;n<10;n++){let x=-34+n*7.4,d=39+R()*6;add(hills,[x,1.1,-d],[8+R()*6,3.8+R()*3,5],0x8aa28b,[0,R(),0])}
 instanced(root,'WoodlandHills',new T.IcosahedronGeometry(1,1),hills,.15);
 instanced(root,'PineTrunks',new T.CylinderGeometry(.70,1,1,8),trunks);
 instanced(root,'BirchTrunks',new T.CylinderGeometry(.77,1,1,9),whiteTrunks);
 instanced(root,'BirchBark',new T.BoxGeometry(1,1,1),barkMarks);
 instanced(root,'ContactShadows',new T.SphereGeometry(1,9,4),shadows,.02);
 instanced(root,'BirchCanopies',new T.IcosahedronGeometry(1,1),leaves);
 instanced(root,'PineCanopies',new T.ConeGeometry(1,1,9),pines);
 instanced(root,'Undergrowth',new T.IcosahedronGeometry(1,0),shrubs);
 instanced(root,'GrassBlades',new T.ConeGeometry(1,1,4),grass);
 instanced(root,'Wildflowers',new T.IcosahedronGeometry(1,0),flowers);
 instanced(root,'PathGravel',new T.DodecahedronGeometry(1,0),stones);
 // One gentle warm light falls through the opened doorway, without lighting the entire room.
 let sunlight=point(root,0xffe6ba,0,5.5,0,2.1,-1.7);
 return {root,sunlight,dispose(){disposeTree(root)},setOpen(u){sunlight.intensity=9*u}};
}

export function freedomPose(t,seatZ,seatY,exitPose){
 if(t<=.53)return exitPose('exit',t/.53,seatZ,seatY);
 return blendFrames(t,[[.53,[3.07,2.25,-4.95],[3.07,1.75,-6.2]],[.66,[3.18,1.86,-7.0],[3.30,2.12,-13.6]],[.82,[3.40,1.77,-9.6],[2.65,2.65,-19.2]],[1,[3.48,1.74,-11.6],[3.1,3.15,-24.5]]]);
}

// Experimental prologue: a fictional live broadcast, followed by a first-person escort.
// The chat is narrative data, never a connection to a real streaming service.
export const STREAM_TEST_CODE='2361';
export function advanceStreamCode(previous,key){
 if(!/^\d$/.test(key))return {buffer:'',unlocked:false};
 const buffer=(String(previous)+key).slice(-STREAM_TEST_CODE.length);
 return {buffer,unlocked:buffer===STREAM_TEST_CODE};
}
export const STREAM_TIMING=Object.freeze({
 capture:11200,invite:21000,select:34000,connected:36500,viewer:38700,
 resume:50500,hall:57500,arrival:91500,end:108500
});
export const STREAM_PROLOGUE_DURATION=STREAM_TIMING.end;
export const STREAM_CHAT=Object.freeze([
 {at:1200,name:'tanki_141',text:'Здарова, Глеб!'},
 {at:5400,name:'nightowl',text:'Опять новая игра?'},
 {at:13000,name:'vaflya',text:'А с телефона работает?'},
 {at:15700,name:'pixel_fox',text:'Давай показывай правила'},
 {at:22600,name:'tankist_141',text:'СТАРТ'},
 {at:23200,name:'nightowl',text:'старт'},
 {at:24700,name:'shum',text:'А если проиграю?'},
 {at:25800,name:'vaflya',text:'СТАРТ'},
 {at:26600,name:'pixel_fox',text:'СТАРТ'},
 {at:27700,name:'tanki_141',text:'СТАРТ'},
 {at:28800,name:'shum',text:'старт'},
 {at:30300,name:'nightowl',text:'Кого выберет?'},
 {at:32000,name:'vaflya',text:'Ждуооо'},
 {at:34800,name:'pixel_fox',text:'О, кого-то нашло!'},
 {at:37000,name:'tanki_141',text:'Удачи!'},
 {at:52900,name:'nightowl',text:'Ну что, начинаем?'},
 {at:55200,name:'shum',text:'Погнали!'}
]);
export const STREAM_START_WORD='СТАРТ';
export function chooseStreamViewer(chat,rng=Math.random){
 const eligible=[...new Set(chat.filter(m=>m.text.trim().toUpperCase()===STREAM_START_WORD).map(m=>m.name))];
 return eligible.length?eligible[Math.min(eligible.length-1,Math.max(0,Math.floor(rng()*eligible.length)))]:null;
}
export const STREAM_LINES=Object.freeze([
 {start:700,end:3550,voice:1,text:'Глеб: Здарова, чат! Смотрите, что я сегодня принёс.'},
 {start:3850,end:11060,voice:2,text:'Глеб: С помощью ИИ сделал ещё одну рофло-игру. Первый открытый тест проведём прямо на стриме.'},
 {start:11500,end:16680,voice:3,text:'Глеб: Вот главное меню. Пять соперников, предметы, боевые и холостые патроны.'},
 {start:17000,end:20740,voice:4,text:'Глеб: Вафля, с телефона тоже можно. Сейчас сами попробуете.'},
 {start:21000,end:26460,voice:5,text:'Глеб: Пишите в чат слово СТАРТ. Игра сама выберет одного из вас и подключит к партии.'},
 {start:26900,end:29860,voice:6,text:'Глеб: Ого, сколько сообщений! Давайте, не стесняйтесь.'},
 {start:30300,end:33340,voice:7,text:'Глеб: Сейчас система выберет кого-нибудь. Ждём…'},
 {start:34100,end:37420,voice:8,text:'Глеб: О, участник выбран! Подключаем.'},
 {start:52500,end:55770,voice:9,text:'Глеб: Так, игрок подключился. Поехали.'},
 {start:66900,end:69900,text:'Зритель: Где я? Что происходит? Кто вы такие?'},
 {start:70300,end:71900,text:'Зритель: Вы меня слышите?'},
 {start:72300,end:75200,text:'Огнев, Райзен, тащите его сюда.'},
 {start:94900,end:97500,text:'Крупье: Проходи. Тебя уже ждут.'}
]);
const lineAt=ms=>STREAM_LINES.find(l=>ms>=l.start&&ms<l.end)?.text||'';
/* Sound effects run alongside the narration. Every cue is on the absolute timeline so
   pauses, skipping and scene changes cannot schedule a second entry. */
export const STREAM_CUES=Object.freeze([
 {at:11200,id:'click'},{at:21000,id:'click'},{at:34000,id:'click'},{at:36500,id:'click'},
 {at:42600,id:'story-static'},{at:44850,id:'story-static'},{at:48150,id:'story-grab'},
 {at:50500,id:'click'},{at:57500,id:'story-wake'},
 ...Array.from({length:8},(_,i)=>({at:61600+i*660,id:'story-step'})),
 {at:72300,id:'story-comms'},{at:75300,id:'story-grab'},
 ...Array.from({length:11},(_,i)=>({at:75850+i*650,id:'story-step'})),
 ...Array.from({length:11},(_,i)=>({at:83300+i*620,id:'story-step'})),
 {at:89600,id:'story-prep'},{at:92000,id:'door'},
 ...Array.from({length:4},(_,i)=>({at:97750+i*620,id:'story-step'})),
 {at:101900,id:'door'},...Array.from({length:3},(_,i)=>({at:104100+i*610,id:'story-step'})),
 {at:107400,id:'item'}
].sort((a,b)=>a.at-b.at));
// One continuous recording keeps all nine lines gapless at their native speed.
// Follow media time while it plays, then hand the clock to the silent scenes.
export function createStreamClock({now,volume,context,onSpeaking,makeAudio=url=>new Audio(url)}){
 let media=null,source=null,gain=null,elapsed=0,last=now,progress=now,paused=false,closed=false,speaking=false,attempt=0;
 function duck(on){if(on!==speaking){speaking=on;onSpeaking(on)}}
 function release(){
  ++attempt;
  if(media){media.onended=media.onerror=null;media.pause();media=null}
  source?.disconnect();gain?.disconnect();source=gain=null;duck(false);
 }
 function setVolume(value){
  volume=Math.max(0,Math.min(1,value));
  if(gain)gain.gain.value=volume;
  else if(media)media.volume=volume;
  if(media)media.muted=!volume;
  if(!volume)duck(false);
 }
 function play(){
  const token=++attempt;
  try{media.play()?.catch(()=>{if(token===attempt)release()})}catch{release()}
 }
 if(volume>0)try{
  media=makeAudio('./assets/gleb-prologue.mp3?v=7.5.14');
  if(context?.state==='running'&&context.createMediaElementSource){
   gain=context.createGain();gain.connect(context.destination);
   source=context.createMediaElementSource(media);source.connect(gain);
  }
  media.onerror=release;
  setVolume(volume);play();
 }catch{release()}
 function tick(time){
  if(closed||paused)return elapsed;
  time=Math.max(last,time);
  if(media){
   const ms=media.currentTime*1000;
   if(ms>elapsed){elapsed=ms;progress=time}
   if(media.ended||time-progress>4500)release();
   else duck(volume>0&&STREAM_LINES.some(line=>line.voice&&ms>=line.start-110&&ms<line.end+70));
  }else elapsed+=time-last;
  last=time;return elapsed;
 }
 return {tick,setVolume,visibility(hidden,time){
  if(closed||paused===hidden)return;
  if(hidden){tick(time);paused=true;++attempt;media?.pause();duck(false)}
  else{paused=false;last=progress=time;if(media)play()}
 },dispose(){closed=true;release()}};
}
function plaque(g,w,h,x,y,z,label){
 const c=document.createElement('canvas');c.width=768;c.height=192;let ctx=c.getContext('2d');ctx.fillStyle='#241b17';ctx.fillRect(0,0,768,192);ctx.strokeStyle='#7d6a53';ctx.lineWidth=7;ctx.strokeRect(7,7,754,178);ctx.fillStyle='#d5c2a4';ctx.font='bold 67px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,384,96,704);
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return mesh(g,new T.PlaneGeometry(w,h),basic(0xffffff,{map:tx,toneMapped:false}),x,y,z);
}
function streamStudio(aspect,host,selected){
 const sc=new T.Scene();sc.background=new T.Color(0x0d0a09);sc.fog=new T.FogExp2(0x0d0a09,.052);const cam=cameraFor(aspect);
 const wall=std(0xffffff,.94,0,tex('#3d312a','wall',330)),wood=std(0xffffff,.88,0,tex('#594130','wood',735)),dark=std(0x171719,.94),metal=std(0x393336,.58,.48),foam=std(0x252326,.95),warm=basic(0xf6b477,{toneMapped:false}),red=basic(0xe65c40,{toneMapped:false});
 box(sc,8,.12,8,wood,0,-.06,0);box(sc,8,4.2,.18,wall,0,2.1,-3.15);for(let x of [-3.92,3.92])box(sc,.16,4.2,8,wall,x,2.1,0);box(sc,8,.15,8,dark,0,4.2,0);
 // Acoustic panels, cable raceways and accent fixtures behind the broadcaster.
 for(let col=0;col<5;col++)for(let row=0;row<3;row++){
  let x=-2.83+col*.54,y=2.25+row*.43;box(sc,.49,.39,.09,foam,x,y,-3.02);
  for(let n=0;n<6;n++)box(sc,.041,.37,.025,n%2?dark:metal,x-.195+n*.077,y,-2.962);
 }
 for(let x of [-3.35,2.92]){box(sc,.16,1.30,.13,metal,x,2.52,-2.96);box(sc,.09,1.16,.035,warm,x,2.52,-2.875);point(sc,0xffac68,4.2,4.5,x,2.50,-2.73)}
 // Shelves, speaker, compact PC and streaming peripherals.
 for(let y of [1.32,2.14,2.96]){box(sc,1.22,.10,.46,wood,2.57,y,-2.76);for(let x of [2.01,3.12])box(sc,.08,.28,.14,metal,x,y-.12,-2.72)}
 for(let i=0;i<5;i++){let b=box(sc,.11,.29+.055*(i%3),.25,std([0x4c3730,0x423e38,0x625043][i%3]),2.18+i*.16,2.35,-2.75);b.rotation.z=(i-2)*.035}
 let speaker=group(sc,2.68,1.62,-2.72);box(speaker,.33,.41,.30,dark);for(let y of [-.09,.095]){let d=cyl(speaker,.088,.088,.014,metal,0,y,.155,16);d.rotation.x=Math.PI/2}
 // Studio desk at the same reference height as the main cutscene actor's hands.
 box(sc,4.58,.14,1.60,wood,0,1.105,-.54);for(let x of [-2.10,2.10])box(sc,.12,1.06,1.18,dark,x,.53,-.54);
 const rig=host.root;sc.add(rig);rig.position.set(-.58,1.10,-1.87);if(host.chair){sc.add(host.chair);host.chair.position.x=-.58}
 // Physical monitor angled inwards, displaying the in-game title and a live status line.
 let mon=group(sc,1.22,1.83,-.80,'StreamMonitor');mon.rotation.y=-.16;box(mon,1.48,.91,.11,metal);box(mon,1.40,.83,.03,dark,0,0,.063);box(mon,.11,.27,.11,dark,0,-.56,-.01);box(mon,.52,.06,.33,metal,0,-.66,-.01);
 let screen=group(mon,0,-.01,.087);plaque(screen,1.34,.77,0,0,0,'ОТДЕЛЕНИЕ 141');box(mon,.035,.025,.02,red,.65,-.42,.067);
 const keyboard=group(sc,.68,1.198,-.15);keyboard.rotation.y=-.13;box(keyboard,.90,.045,.30,dark);for(let row=0;row<4;row++)for(let col=0;col<13;col++)box(keyboard,.054,.024,.051,metal,-.388+col*.064,.032,-.103+row*.068);
 ball(sc,blackMaterial(),1.35,1.20,.04,.077,.055,.12);let cup=std(0x927c62,.8);cyl(sc,.099,.085,.19,cup,-1.76,1.27,-.32,16);let handle=mesh(sc,new T.TorusGeometry(.065,.018,8,16),cup,-1.63,1.27,-.32);
 let pc=group(sc,2.00,1.52,-1.0);box(pc,.32,.67,.47,dark);box(pc,.27,.50,.023,metal,0,.02,.245);for(let y of [-.207,.207])box(pc,.17,.028,.029,red,0,y,.261);
 // A boom microphone is visibly positioned beside the host, never through his face.
 const mount=V(-2.01,1.19,-.84),hinge=V(-1.77,2.12,-.72),tip=V(-1.13,2.24,-.63);rod(sc,mount.toArray(),hinge.toArray(),.025,.025,metal);rod(sc,hinge.toArray(),tip.toArray(),.027,.027,metal);let mic=cyl(sc,.072,.077,.24,dark,tip.x,tip.y,tip.z,16);mic.rotation.z=-.66;ball(sc,foam,tip.x+.061,tip.y+.09,tip.z,.081,.099,.078,14);pipe(sc,[mount.toArray(),hinge.toArray(),tip.toArray()],dark,.012);
 sc.add(new T.HemisphereLight(0xe1bb9e,0x352922,.82));point(sc,0xffd5a5,11,7,-.9,3.1,2.0);point(sc,0xd66c45,5.6,5,-1.7,2.4,-2.64);point(sc,0x819eb5,3.6,5,1.7,2.9,-1.05);
 function sample(ms,aspect,motion){
  setAspect(cam,aspect);const resumed=ms>=STREAM_TIMING.resume,t=ms/1000,narrow=aspect<.85;
  const push=sm(t,0,9),showMenu=sm(t,10.5,12.0),back=sm(t,32.5,34.0);
  const x=narrow?-.58:-.11,y=2.48-.10*push,z=(narrow?4.18:4.65)-.64*push;
  const pos=V(x,y,z),look=V(narrow?-.58:-.18,1.94,-1.52);
  pos.x+=.30*showMenu*(1-back);look.x+=.53*showMenu*(1-back);if(motion){pos.x+=.018*Math.sin(t*.6);pos.y+=.009*Math.sin(t*1.1)}
  applyPose(cam,{pos,look});host.sample?.(t,motion);
  const phase=resumed?'host':ms>=STREAM_TIMING.select?'selected':ms>=STREAM_TIMING.capture?'capture':'host';
  const chat=STREAM_CHAT.filter(m=>m.at<=ms);
  const fade=resumed?Math.max(1-sm(t,50.5,51.05),sm(t,56.7,57.45)):Math.max(1-sm(t,0,.7),sm(t,38.12,38.7));
  return {scene:sc,camera:cam,fade,glare:0,subtitle:lineAt(ms),phase:resumed?'resume':'studio',stream:{phase,chat,selected:!resumed&&ms>=STREAM_TIMING.select?selected:null,invited:!resumed&&ms>=STREAM_TIMING.invite,connected:ms>=STREAM_TIMING.connected,glitch:false}};
 }
 function dispose(){host.dispose?.();disposeTree(sc)}
 return {scene:sc,camera:cam,host,monitor:mon,sample,dispose};
}
const blackMaterial=()=>std(0x161516,.95);
function streamEscort(aspect){
 const sc=new T.Scene();sc.background=new T.Color(0x0b0908);sc.fog=new T.FogExp2(0x0b0908,.077);const cam=cameraFor(aspect);
 const wall=std(0xffffff,.98,0,tex('#47372f','wall',909)),floor=std(0xffffff,.91,0,tex('#514138','wall',443)),metal=std(0x39312d,.78,.28),wood=std(0xffffff,.92,0,tex('#382c24','wood',763)),dark=std(0x171416,.92),coat=std(0xffffff,.96,0,tex('#2b292a','cloth',879)),coat2=std(0xffffff,.96,0,tex('#38312f','cloth',891)),pants=std(0x1d1b1b),skin=std(0x685448),mask=basic(0x080606);
 const hallEnd=-22.85,hallStart=7.6,centre=(hallEnd+hallStart)/2,length=hallStart-hallEnd;
 box(sc,5.6,.14,length,floor,0,-.07,centre);box(sc,5.6,.14,length,dark,0,3.45,centre);
 const sideWall=std(0xffffff,.98,0,tex('#423832','wall',917));sideWall.map.repeat.set(9,1);
 for(let x of [-2.78,2.78]){
  box(sc,.16,3.45,length,sideWall,x,1.725,centre);
  for(let z=6.9;z>=hallEnd;z-=3.15){box(sc,.22,3.45,.16,metal,x*.94,1.725,z);box(sc,.12,.12,3,metal,x*.94,.22,z-1.47)}
  pipe(sc,[[x*.93,2.96,7.2],[x*.93,2.96,0],[x*.93,2.96,-11],[x*.93,2.96,hallEnd+.25]],metal,.038);
 }
 box(sc,5.6,3.45,.18,wall,0,1.725,hallEnd);box(sc,5.6,3.45,.18,dark,0,1.725,hallStart);
 // Continuous concrete walls. The only door is at the far end of the hall.
 wall.map.repeat.set(1,1);floor.map.repeat.set(2,9);
 const conduit=std(0x141211,.84,.15),rust=std(0x55382c,.92,.17);
 for(const side of [-1,1]){
  const x=side*2.45;
  for(let n=0;n<3;n++){
   const h=2.86-.12*n;
   pipe(sc,[[x,h,7],[x,h,1.5],[x,h,-3],[x-side*(.12+n*.1),h-.25-.20*n,-7.7],[x,h,-11],[x,h,-17],[x,h,hallEnd+.25]],n===0?rust:conduit,n===0?.049:.021);
  }
  for(const z of [-2.5,-11.8,-18.5]){
   pipe(sc,[[x,2.77,z+.32],[x*.98,2.3,z],[x*.94,2.02,z-.19],[x,2.69,z-.41]],conduit,.017);
  }
 }
 let failingLight,failingTube;
 for(let z of [5,1.1,-3.3,-7.7,-12.1,-16.5,-21.0]){
  box(sc,5.36,.19,.24,metal,0,3.24,z);box(sc,.72,.10,.25,dark,0,3.07,z);
  const tube=basic(z<-16?0xc6a06c:0x938e7d,{toneMapped:false});
  box(sc,.58,.025,.15,tube,0,3.012,z);
  const lamp=point(sc,z<-16?0xe8a76a:0xbdb9ac,z<-16?5.8:3.7,6.6,0,2.93,z);
  if(z===-7.7){failingLight=lamp;failingTube=tube}
 }
 const door=group(sc,.68,0,hallEnd+.12,'EscortDoor');box(door,1.75,2.63,.12,wood,0,1.31,0);
 for(let x of [-.93,.93])box(door,.13,2.73,.19,metal,x,1.365,.04);
 box(door,1.99,.14,.19,metal,0,2.74,.04);box(door,.11,.13,.06,metal,.65,1.16,.10);box(door,.20,.042,.08,metal,.60,1.16,.16);plaque(door,1.42,.31,0,2.99,.125,'БУФЕТ • 01');
 point(sc,0xbb5a38,3.3,4.6,.67,2.99,hallEnd+.49);
 sc.add(new T.HemisphereLight(0xc3b3a5,0x242221,.40));
 const guards=[guard(sc,-1,coat,pants,dark,skin,mask),guard(sc,1,coat2,pants,dark,skin,mask)];guards[0].root.name='Ognev';guards[1].root.name='Raizen';
 // The viewer's hands on the floor sell the low first-person waking pose.
 const wakeHands=group(sc,0,.035,4.17,'ViewerHandsOnFloor');
 for(const q of [-1,1]){const wrist=V(q*.47,.075,.34),tip=V(q*.31,.08,-.29);rod(wakeHands,[q*.51,.10,.68],wrist.toArray(),.085,.11,coat);let h=portalHand(wakeHands,std(0x946b54,.86),q);h.p.scale.setScalar(.96);h.p.position.copy(tip);h.p.rotation.y=Math.PI+q*.17;rod(wakeHands,wrist.toArray(),tip.toArray(),.065,.082,skin)}
 function sample(ms,aspect,motion){
  setAspect(cam,aspect);const t=(ms-STREAM_TIMING.hall)/1000;
  const approach=sm(t,4.1,9.2),rise=sm(t,17.1,18.3),turn=sm(t,16.9,18.3);
  // The light slowly fades as the escort reaches the slack cables.
  const dip=motion?sm(t,22,23.9)*(1-sm(t,25.25,26.8)):0;
  failingLight.intensity=2.1-1.95*dip;
  failingTube.color.set(0x938e7d).multiplyScalar(.7-.63*dip);
  const dist=blendFrames(t,[[0,[0,0,0],[0,0,0]],[18.3,[0,0,0],[0,0,0]],[24.1,[0,0,10.2],[0,0,0]],[25.3,[0,0,10.45],[0,0,0]],[31.6,[0,0,25.9],[0,0,0]],[34,[0,0,25.9],[0,0,0]]]).pos.z;
  const walking=(sm(t,18.3,19.1)*(1-sm(t,23.7,24.3))+sm(t,25.1,26)*(1-sm(t,31.0,31.8)));
  const sway=motion?Math.sin(t*8.6)*.033*walking:0;
  const finish=sm(t,30.2,31.7),camZ=4.58-dist;
  const glance=(a,b,c,d)=>sm(t,a,b)*(1-sm(t,c,d));
  const yaw=(motion?1:.4)*(.16*glance(0,2,2,4.4)-.21*glance(19.2,20.7,20.7,22.3)+.29*glance(22.5,24.3,25,26.6)-.12*glance(27,28.3,28.3,30));
  const pitch=T.MathUtils.lerp(-.075,.18,sm(t,2.3,8.2))*(1-rise)-.025*rise;
  cam.position.set(.03+sway+.65*finish,.25+.11*sm(t,1.2,4.1)+1.55*rise+(motion?.027*Math.abs(Math.sin(t*8.6))*walking:0),camZ);
  const dir=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  cam.lookAt(cam.position.clone().add(dir));cam.rotateZ((motion?.55:.24)*(1-sm(t,1.7,5.1)));
  wakeHands.visible=t<17.8;wakeHands.position.y=.035-.08*rise;
  // Escort positions follow the camera, with a small lead that increases when
  // the viewer slows under the dim tube.
  for(const d of guards){
   const side=d.side,move=sm(t,4.1,4.8)*(1-sm(t,8.6,9.2));
   const initialZ=-4.6+7.0*approach,escortLead=1.65+.65*sm(t,23.8,24.7)*(1-sm(t,25.4,26.2));
   d.root.position.set(side*(1.55-.65*approach+.27*turn+.24*finish)+.40*finish,0,T.MathUtils.lerp(initialZ,camZ-escortLead,turn)+.75*finish);
   d.root.rotation.y=T.MathUtils.lerp(side*.10,Math.PI,turn)+side*.45*sm(t,31.5,33.2);
   const stride=Math.sin(t*8.8+side*.8)*(move+walking)*.45;
   d.legs[0].rotation.x=stride;d.legs[1].rotation.x=-stride;d.arms[1].arm.rotation.x=-stride*.55;
   if(side===-1)d.arms[0].arm.rotation.x=stride*.55-.28*sm(t,24.4,24.85)*(1-sm(t,25.1,25.75));
   d.body.rotation.x=.10*(1-rise)*approach;
   if(d.lamp){d.lamp.visible=turn<.9;d.arms[0].arm.rotation.x=-1.05*(1-turn);d.arms[0].elbow.rotation.x=-.85*(1-turn);sc.updateMatrixWorld(true);if(turn<.9)d.lamp.lookAt(cam.position)}
  }
  const eyeOpen=sm(t,.75,2.0),blink=sm(t,2.15,2.35)*(1-sm(t,2.38,2.65));
  return {scene:sc,camera:cam,fade:Math.max(1-eyeOpen,.66*blink,sm(t,33.45,34)),glare:(motion?.36:.10)*sm(t,7.2,8.6)*(1-sm(t,9.8,10.5)),subtitle:lineAt(ms),stream:null,phase:'hall'};
 }
 return {scene:sc,camera:cam,guards,door,wakeHands,sample,dispose(){disposeTree(sc)}};
}
// The last shot uses the real first room and its moving entry leaf. Only the
// three escorts are temporary objects owned by this sequence.
function streamArrival(aspect,live){
 const sc=live?.scene||new T.Scene(),cam=cameraFor(aspect),actors=group(sc,0,0,0,'StreamArrivalActors'),owned=!live;
 let door=live?.entryDoor;
 if(!door){door=group(sc,3.07,0,4.32,'TestEntryDoor');box(door,1.2,2.5,.1,std(0x362925),0,1.25,0)}
 const dark=std(0x181415,.93),coat=std(0xffffff,.95,0,tex('#282729','cloth',879)),coat2=std(0xffffff,.95,0,tex('#38312f','cloth',891)),pants=std(0x1d1b1b),skin=std(0x685448),mask=basic(0x080606);
 const guards=[guard(actors,-1,coat,pants,dark,skin,mask),guard(actors,1,coat2,pants,dark,skin,mask)];guards[0].root.name='OgnevAtDoor';guards[1].root.name='RaizenAtDoor';guards[1].lamp.visible=false;guards[1].arms[0].arm.rotation.x=0;guards[1].arms[0].elbow.rotation.x=0;
 const dealer=guard(actors,-1,std(0x171515,.93),pants,dark,skin,mask);dealer.root.name='Dealer';dealer.root.scale.setScalar(1.055);
 box(dealer.body,.14,.46,.025,std(0x6a5a4a,.94),0,1.40,.217);
 for(let side of [-1,1]){let lapel=box(dealer.body,.11,.37,.028,std(0x2a2523,.91),side*.11,1.50,.24);lapel.rotation.z=side*.19}
 function sample(ms,aspect,motion){
  setAspect(cam,aspect);const t=(ms-STREAM_TIMING.arrival)/1000,narrow=aspect<.85,seatZ=narrow?3.75:aspect<1.25?3.45:aspect<1.65?3.20:3.04,seatY=narrow?2.36:2.16;
  const open=sm(t,.45,2.55)*(1-sm(t,10.7,12.1));door.rotation.y=open>0?-1.55*open:0;
  // Looking through the opening, past the dealer and into the actual game room.
  const p=blendGazeFrames(t,[
   [0,[3.07,1.91,5.84],[3.07,1.52,4.32]],
   [2.65,[3.07,2.10,5.48],[3.63,1.90,3.65]],
   [5.9,[3.07,2.22,5.12],[3.69,1.94,3.57]],
   [7.6,[3.07,2.29,3.93],[.08,1.96,-1.87]],
   [8.6,[2.65,2.32,3.29],[0,1.89,-1.87]],
   [9.65,[2.59,2.34,3.32],[3.17,1.78,4.64]],
   [11.9,[2.59,2.34,3.32],[3.07,1.67,4.36]],
   [13.0,[2.40,2.34,3.34],[.10,1.82,-1.87]],
   [15.25,[.22,seatY+.22,seatZ+.06],[0,1.75,-1.87]],
   [16.45,[0,seatY,seatZ],[0,seatY-1.28,seatZ-6]],
   [17,[0,seatY,seatZ],[0,seatY-1.28,seatZ-6]]
  ]);
  cam.fov=T.MathUtils.lerp(cam.fov,narrow?82:aspect<1.3?68:59,sm(t,13,16.45));cam.updateProjectionMatrix();
  applyPose(cam,p);
  for(const d of guards){
   let q=d.side,depart=sm(t,9.55,11.2);d.root.position.set(3.07+q*.96,0,5.0+1.19*depart);d.root.rotation.y=Math.PI+q*.20-Math.PI*depart;
   const step=Math.sin(t*8+q)*(sm(t,9.55,10.0)*(1-sm(t,10.8,11.2)))*.40;d.legs[0].rotation.x=step;d.legs[1].rotation.x=-step;d.arms[1].arm.rotation.x=-step*.6;
   d.root.visible=t<11.15;
  }
  const gesture=sm(t,2.45,3.25)*(1-sm(t,5.75,6.65)),leave=sm(t,8.45,10.65),turn=sm(t,7.8,8.65);
  dealer.root.position.set(T.MathUtils.lerp(3.74,3.07,sm(t,8.4,9.2)),0,T.MathUtils.lerp(3.55,5.72,leave));
  dealer.root.rotation.y=T.MathUtils.lerp(-.36,0,turn);
  dealer.arms[0].arm.rotation.z=-1.20*gesture;dealer.arms[0].arm.rotation.x=.34*gesture;dealer.arms[0].elbow.rotation.x=-.24*gesture;
  const step=Math.sin(t*8.2)*sm(t,8.45,8.9)*(1-sm(t,10.25,10.65));dealer.legs[0].rotation.x=step*.44;dealer.legs[1].rotation.x=-step*.44;dealer.arms[1].arm.rotation.x=-step*.25;dealer.root.visible=t<11.15;
  if(live?.playerChair)live.playerChair.position.z=seatZ+.12;
  return {scene:sc,camera:cam,fade:1-sm(t,0,.52),glare:0,subtitle:lineAt(ms),stream:null,phase:'arrival'};
 }
 function dispose(){door.rotation.y=0;disposeTree(actors);if(owned)disposeTree(sc)}
 return {scene:sc,camera:cam,guards,dealer,door,actors,sample,dispose};
}
export function createStreamPrologue(aspect,host,rng=Math.random,live=null){
 const selected=chooseStreamViewer(STREAM_CHAT.filter(m=>m.at<STREAM_TIMING.select),rng);
 const studio=streamStudio(aspect,host,selected),viewer=deskScene(aspect,selected),hall=streamEscort(aspect),arrival=streamArrival(aspect,live);
 return {duration:STREAM_PROLOGUE_DURATION,selected,studio,viewer,hall,arrival,sample(ms,aspect,motion=true){
  ms=Math.max(0,Math.min(STREAM_PROLOGUE_DURATION,ms));
  if(ms<STREAM_TIMING.viewer||ms>=STREAM_TIMING.resume&&ms<STREAM_TIMING.hall)return studio.sample(ms,aspect,motion);
  if(ms<STREAM_TIMING.resume)return viewer.sampleViewer((ms-STREAM_TIMING.viewer)/1000,aspect,motion);
  if(ms<STREAM_TIMING.arrival)return hall.sample(ms,aspect,motion);
  return arrival.sample(ms,aspect,motion);
 },dispose(){studio.dispose();disposeTree(viewer.scene);hall.dispose();arrival.dispose()}};
}
