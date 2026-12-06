import * as T from './vendor/three.module.js';
import {advanceWalk,floorHeight,receptionDesk,examChair,treatmentBed} from './patient-walk.js';
const rooms=[['受付','RECEPTION',-1,7],['診察室','EXAMINATION',1,7],['倉庫','SUPPLY ROOM',-1,0],['治療室','TREATMENT',1,0],['売店','NIGHT STORE',-1,-7],['待合室','WAITING AREA',1,-7]];
const upstairs=[['入院室','INPATIENT WARD',-1,7],['手術室','OPERATING ROOM',1,7],['記録室','ARCHIVES',-1,0],['回復室','RECOVERY',1,0],['休憩室','STAFF ROOM',-1,-7],['器材室','EQUIPMENT',1,-7]];
export function createWorld(container, callbacks){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;container.append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.06,65);scene.background=new T.Color(0x293a37);scene.fog=new T.FogExp2(0x384940,.029);
 let floorGroup,patient,tiger,floor=1,solids=[],spots=[],yaw=.15,pitch=0,active=false,drag=null,clock=0,frame=0,current,patientInfo;
 let doorPanels=[],doorOpen=0;
 const keys=new Set(),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,24,16),cone=new T.ConeGeometry(1,1,16),mats=new Map(),signCache=new Map();
 function mat(c,glow=false){const k=c+'/'+glow;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.64,metalness:.13,emissive:glow?c:0,emissiveIntensity:glow?.85:0}));return mats.get(k)}
 function shape(geo,x,y,z,w,h,d,c,parent=floorGroup,glow=false){const m=new T.Mesh(geo,mat(c,glow));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m}
 function box(x,y,z,w,h,d,c,solid=false,glow=false){const m=shape(cube,x,y,z,w,h,d,c,floorGroup,glow);if(solid)solids.push([x-w/2,x+w/2,z-d/2,z+d/2]);return m}
 function label(a,b,x,y,z,rot=0,w=2){const k=a+b;if(!signCache.has(k)){const cv=document.createElement('canvas');cv.width=640;cv.height=180;const ctx=cv.getContext('2d');ctx.fillStyle='#173b35';ctx.fillRect(0,0,640,180);ctx.fillStyle='#97bea9';ctx.fillRect(12,14,7,150);ctx.font='bold 59px sans-serif';ctx.fillStyle='#f0f3e4';ctx.fillText(a,43,89);ctx.font='26px monospace';ctx.fillStyle='#a6d2bc';ctx.fillText(b,45,139);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;signCache.set(k,new T.MeshBasicMaterial({map:tex}))}const m=new T.Mesh(new T.PlaneGeometry(w,w*180/640),signCache.get(k));m.position.set(x,y,z);m.rotation.y=rot;floorGroup.add(m)}
 function bed(x,z){box(x,.53,z,2.7,.65,1.22,0x536963,true);box(x,.94,z,2.9,.25,1.4,0xb2c2ac);box(x+.88,1.12,z,.72,.15,1.13,0xe3ddc4);box(x-.46,1.1,z,1.45,.11,1.42,0x577f76);box(x+1.48,.88,z,.1,1.23,1.47,0xced3bf)}
 function shelving(x,z){for(let i=0;i<3;i++){box(x,.43+i*.75,z,1.2,.09,3.6,0x66776e);for(let j=0;j<4;j++)box(x,.68+i*.75,z-1.25+j*.8,.9,.43,.59,[0xa39070,0x8cafa1,0xc8bca0][(i+j)%3])}for(const a of [-.52,.52])for(const b of [-1.7,1.7])box(x+a,1.35,z+b,.06,2.7,.06,0x758780);solids.push([x-.65,x+.65,z-1.85,z+1.85])}
 function screen(x,z){box(x,1.62,z,.85,.58,.1,0x192e2a);box(x,1.64,z+.058,.74,.44,.015,0x4d9280,false,true);box(x,1.22,z,.1,.32,.1,0x303f3c)}
 const bottleGeometry=new T.CylinderGeometry(.5,.5,1,20);
 function waterDispenser(x,z){
  box(x,1.40,z,.48,.45,.42,0xd8e3dc);
  shape(bottleGeometry,x,1.86,z,.40,.47,.40,0x6db8d4);
  box(x,1.42,z+.24,.09,.08,.13,0x487a96);
  box(x,1.21,z+.23,.39,.05,.22,0x5a7476);
  for(let i=0;i<3;i++)shape(bottleGeometry,x+.38,1.26+i*.035,z,.13,.16,.13,0xf5f2e4);
  label('飲料水','DRINKING WATER',x,1.51,z+.218,0,.45);
  spots.push({name:'給水器',x,z:z+1,radius:1.15});
 }
 let child=null;
 const profiles={
  キリン:[.9,1.08,1,0xc9a160],サイ:[1.3,1.03,1.4,0x889094],アルパカ:[.94,1.05,.92,0xdccdb2],
  レッサーパンダ:[.82,.78,.95,0xb55d3e],ハリネズミ:[.72,.58,.91,0x9a896a],カンガルー:[.95,1.12,1.09,0xb58c65],
  リス:[.7,.62,.86,0xad764d],アナグマ:[.95,.78,1.07,0x797875],ユニコーン:[1.02,1.13,1.15,0xf4ecdf],
  オオカミ:[1,1.08,1.1,0x777c79],キツネ:[.81,.88,1,0xc57139],ウサギ:[.75,.72,.87,0xe0d6bd],
  クマ:[1.36,1.19,1.35,0x704e38],ネコ:[.74,.70,.84,0xc4a584],イヌ:[.95,.93,1,0xa87c55],
  シカ:[.85,1.22,.96,0xa9764e],パンダ:[1.23,.98,1.24,0xd9d9cd],コアラ:[.89,.68,1,0x929a97],
  カワウソ:[.76,.84,1.16,0x90684a],アライグマ:[.88,.78,1,0x989082],ヤギ:[.9,1,.95,0xd7c7ac],
  ヒツジ:[1.18,.93,1.14,0xdad3bb],ウマ:[1.03,1.23,1.26,0x946242],ロバ:[.93,1.07,1.18,0x969082],
  ウシ:[1.29,1.14,1.34,0xe2dcca],ブタ:[1.19,.78,1.24,0xcf9990],イノシシ:[1.22,.92,1.29,0x765841],
  ライオン:[1.17,1.1,1.16,0xc49c58],ヒョウ:[.93,1.03,1.05,0xc4a267],ゾウ:[1.36,1.24,1.4,0x8c9491],
  ラッコ:[.9,.71,1.14,0x896f59],ハムスター:[.76,.53,.83,0xd9b079],モルモット:[.87,.57,1,0xb18763],
  シロクマ:[1.28,1.22,1.31,0xe1e0d1],トラ:[1.12,1.06,1.1,0xcf8639]
 };
 function animal(name,index=0){const g=new T.Group();g.userData.legs=[];g.userData.arms=[];const long=/ウサギ|ロバ|ウマ/.test(name),cat=/ネコ|トラ|ヒョウ|ライオン/.test(name),round=/クマ|パンダ|コアラ|シロクマ|カワウソ|ラッコ|ハムスター|モルモット/.test(name),horn=/シカ|ヤギ|ヒツジ|ウシ/.test(name);
 const [width,height,depth,fur]=profiles[name];g.scale.set(width,height,depth);g.userData.height=height;
 const s=(x,y,z,w,h,d,c,geo=ball)=>shape(geo,x,y,z,w,h,d,c,g);
 s(0,.69,0,.44,.6,.34,0x567b72);s(0,1.39,.06,.40,.4,.35,fur);s(0,1.29,.37,.24,.17,cat?.14:.23,0xc7b9a0);s(0,1.37,cat?.49:.56,.082,.054,.054,0x242a26);
 for(const side of [-1,1]){s(side*.21,1.47,.35,.066,.062,.04,0xd5ab64);s(side*.21,1.47,.384,.032,.047,.02,0x101411);s(side*.216,1.49,.4,.011,.011,.006,0xffffff);s(side*.28,1.74,0,.135,long?.45:round?.14:.31,.13,fur,round||long?ball:cone);g.userData.arms.push(s(side*.41,.75,0,.13,.37,.13,fur));g.userData.legs.push(s(side*.21,.25,.02,.17,.27,.19,0x364d47));if(horn)s(side*.2,1.9,-.02,.09,.43,.1,0xbeb19a,cone);if(name==='トラ')for(let n=0;n<3;n++)s(side*(.25+n*.025),1.52-n*.1,.29,.09,.021,.04,0x28251f)}
 if(name==='ゾウ'){s(0,1.12,.49,.095,.3,.10,fur);for(const side of [-1,1])s(side*.39,1.44,-.04,.25,.35,.08,fur)}
 if(name==='ライオン')s(0,1.45,-.06,.52,.5,.29,0x977043);
 if(name==='ブタ'||name==='イノシシ')s(0,1.31,.52,.13,.09,.065,0xbe9183);
 if(/パンダ|アライグマ/.test(name))for(const side of [-1,1])s(side*.21,1.47,.317,.126,.10,.04,0x342f2c);
 if(/ヒョウ|シカ/.test(name))for(let j=0;j<16;j++){const a=j*2.4;s(Math.cos(a)*.34,1.39+Math.sin(j)*.19,Math.sin(a)*.28+.06,.048,.033,.042,name==='シカ'?0xe5d0a5:0x493629)}
 if(/ウマ|ロバ/.test(name)){s(0,1.36,.31,.215,.27,.32,fur);s(0,1.78,-.1,.1,.17,.25,0x4c392c)}
 if(name==='ヒツジ')for(let j=0;j<10;j++){const a=j*Math.PI/5;s(Math.cos(a)*.26,1.68,Math.sin(a)*.22,.16,.14,.14,0xdfd6be)}
 if(name==='キツネ'||name==='アライグマ'){const tail=s(.3,.56,-.38,.14,.41,.18,fur);tail.rotation.z=-.5;s(.43,.85,-.38,.12,.16,.14,0xddd8be)}
 for(const side of [-1,1]){
  if(name==='シカ'){s(side*.32,1.97,-.04,.047,.36,.046,0x826647).rotation.z=-side*.43;s(side*.43,2.14,-.02,.038,.15,.04,0x826647).rotation.z=side*.38}
  if(name==='イヌ')s(side*.37,1.53,.02,.12,.27,.11,0x76543e);
  if(name==='コアラ')s(side*.39,1.67,0,.22,.23,.12,fur);
  if(name==='イノシシ')s(side*.17,1.3,.46,.055,.21,.055,0xe4d9ba,cone);
  if(name==='ハムスター'||name==='モルモット')s(side*.27,1.31,.19,.22,.20,.20,fur);
  if(name==='ウサギ')s(side*.28,1.83,.10,.07,.28,.04,0xc39692);
  if(name==='ゾウ')s(side*.17,1.17,.38,.055,.27,.08,0xe4d9bc);
 }
 if(/ネコ|ヒョウ|ライオン|カワウソ|ラッコ/.test(name))s(.18,.51,-.48,.09,.38,.14,fur).rotation.x=.87;
 if(name==='ヤギ')s(0,1.09,.33,.10,.24,.09,fur,cone).rotation.z=Math.PI;
 if(name==='キリン'||name==='アルパカ'){
  const rise=name==='キリン'?.63:.36;
  for(const piece of g.children)if(piece.position.y>1.03)piece.position.y+=rise;
  s(0,1.22+rise*.4,0,.24,.37+rise*.5,.23,fur);
  if(name==='キリン')for(const side of [-1,1])s(side*.16,1.94+rise,0,.05,.16,.05,0x80623f);
 }
 if(name==='ユニコーン'){
  shape(cone,0,1.92,.22,.085,.59,.085,0xffdf92,g,true).rotation.x=.19;
  for(let j=0;j<5;j++)s(0,1.76-j*.08,-.15-j*.025,.13,.18,.17,[0xeac4ef,0xaacfea,0xa2dcca][j%3]);
 }
 if(name==='サイ')s(0,1.5,.46,.1,.34,.1,0xc6bfa3,cone);
 if(name==='ハリネズミ')for(let i=0;i<17;i++){const a=i*2.4;s(.32*Math.cos(a),1.45+.22*Math.sin(i),-.23+.1*Math.sin(a),.08,.32,.09,0x705944,cone).rotation.x=-.65}
 if(name==='リス'||name==='カンガルー'||name==='レッサーパンダ'){const tail=s(.2,.65,-.48,.16,name==='リス'?.58:.43,.2,fur);tail.rotation.x=name==='リス'?-.25:.8}
 if(name==='カンガルー')for(const side of [-1,1])s(side*.22,.13,.18,.18,.11,.31,fur);
 if(name==='レッサーパンダ'||name==='アナグマ')for(const side of [-1,1])s(side*.19,1.53,.30,.09,.15,.052,name==='アナグマ'?0x353432:0xf3e4ce);
 return g}
 const stunGun=new T.Group();camera.add(stunGun);scene.add(camera);stunGun.visible=false;
 shape(cube,.18,-.16,-.37,.1,.095,.23,0x566f70,stunGun);
 shape(ball,.18,-.145,-.49,.045,.039,.06,0x82efc4,stunGun,true);
 shape(cube,.18,-.225,-.32,.067,.12,.08,0x233c39,stunGun);
 const sight=new T.Raycaster(),center=new T.Vector2(0,0);
 function shoot(){
  if(!active||!patient?.visible||!patientInfo.armed||floor!==1)return false;
  scene.updateMatrixWorld(true);sight.setFromCamera(center,camera);
  const hit=sight.intersectObject(patient,true)[0];if(!hit)return false;
  const obstacle=sight.intersectObject(floorGroup,true)[0];
  return !obstacle||hit.distance<obstacle.distance;
 }
 function setPatient(info){
  if(patientInfo?.walk!==info.walk){patient?.removeFromParent();patient=animal(info.name,info.index);scene.add(patient);
   child?.removeFromParent();child=null;
   if(info.withChild){child=animal(info.name,info.index);child.scale.multiplyScalar(.54);scene.add(child)}
   if(info.anomaly){for(const side of [-1,1])shape(cone,side*.33,1.96,-.03,.095,.52,.09,0x99ffdd,patient,true).rotation.z=-side*.36;
    shape(ball,0,1.62,.34,.095,.065,.045,0xd6ff74,patient,true)}
  }
  stunGun.visible=info.armed;
  patientInfo=info;posePatient();
 }
 const lyingRotation=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,-Math.PI/2,0,'YXZ'));
 function posePatient(){
  if(!patient)return;
  const walk=patientInfo.walk,[x,y,z]=walk.position,localY=y-(floor-1)*floorHeight;
  patient.visible=localY<3.85&&localY> -2.1;
  const stride=walk.route.length&&!walk.hold&&!walk.turn&&!walk.bedPose?Math.sin(walk.steps):0;
  const seated=(walk.target==='待合室'||walk.target==='診察室')&&!walk.route.length;
  patient.position.set(x,localY+(seated?.36:Math.abs(stride)*.045),z);
  patient.rotation.set(0,walk.heading+(walk.hold?Math.sin(clock*3)*.5:0),0);

  if(walk.bedPose>0){
   const jump=Math.min(1,walk.bedPose/.45);
   const settle=T.MathUtils.smoothstep(walk.bedPose,.45,1);
   const arc=.28*4*jump*(1-jump);
   const footX=treatmentBed.x+.88-1.39*patient.userData.height;
   patient.position.set(T.MathUtils.lerp(x,footX,jump),localY+treatmentBed.mattress*(1-(1-jump)**2)+arc+.34*patient.scale.z*settle,T.MathUtils.lerp(z,treatmentBed.z,jump));
   patient.quaternion.slerp(lyingRotation,settle);
  }
  patient.userData.legs.forEach((leg,i)=>{const swing=stride*(i?1:-1);leg.rotation.x=seated?1.35:swing*.55;leg.position.z=seated?.23:.02+swing*.14});
  patient.userData.arms.forEach((arm,i)=>{arm.rotation.x=stride*(i?-1:1)*.48});
  if(child){
   child.visible=patient.visible;child.rotation.y=walk.heading;
   const swing=stride?Math.sin(walk.steps*1.45):0;
   const waiting=seated&&walk.target==='待合室';
   const chairApproach=Math.abs(z+7)<.01&&localY===0?T.MathUtils.smoothstep(x,5.8,7.8):0;
   const gap=.68+.87*chairApproach;
   child.position.set(x,localY+(waiting?.44:.025*Math.abs(swing)),z+gap);
   child.userData.legs.forEach((leg,i)=>{leg.rotation.x=waiting?1.35:swing*(i?.55:-.55);leg.position.z=waiting?.23:.02});
   child.userData.arms.forEach((arm,i)=>arm.rotation.x=swing*(i?-.45:.45));
  }
 }
 function build(n,watchEntrance=false){if(floorGroup){scene.remove(floorGroup);floorGroup.traverse(m=>{if(m.geometry?.type==='PlaneGeometry')m.geometry.dispose()})}floor=n;floorGroup=new T.Group();scene.add(floorGroup);solids=[];spots=[];tiger=null;current=null;
 function deck(y,h,c,opening,finish){const parts=opening?[[0,1.25,22,21.5],[-6.85,-10.75,8.3,2.5],[6.85,-10.75,8.3,2.5]]:[[0,0,22,24]];for(const [x,z,w,d] of parts){const slab=box(x,y,z,w,h,d,c);if(finish)slab.material=floorFinish}}
 deck(-.12,.22,0x84958b,n===2,true);for(let x=-10;x<=10;x+=2)box(x,.003,0,.013,.008,24,0x586b61);for(let z=-12;z<=12;z+=2)box(0,.003,z,22,.008,.013,0x586b61);
 deck(3.75,.15,0xbac2b4,n===1,false);
 function wall(x,z,w,d){box(x,1.84,z,w,3.74,d,0xa8b4a3,true);box(x,.66,z,w+.025,1.32,d+.025,0x48695e);box(x,1.31,z,w+.045,.09,d+.045,0x836b51)}
 doorPanels=[];doorOpen=0;
 if(n===1){
  wall(-6.35,12,9.3,.2);wall(6.35,12,9.3,.2);
  box(0,3.35,12,3.5,.74,.36,0x35574e);
  for(const side of [-1,1])box(side*1.68,1.50,12,.10,3.04,.22,0x608179,true);
  for(const side of [-1,1]){
   const panel=new T.Group();floorGroup.add(panel);doorPanels.push(panel);panel.position.set(side*.84,0,12);
   for(const x of [-.81,.81])shape(cube,x,1.5,0,.065,3,.12,0x608179,panel);
   for(const y of [.06,1.04,2.94])shape(cube,0,y,0,1.66,.09,.13,0x8ca89c,panel);
   const glass=shape(cube,0,1.51,0,1.58,2.84,.042,0x8faea7,panel);
   if(!mats.has('glass'))mats.set('glass',new T.MeshStandardMaterial({color:0x94bab1,transparent:true,opacity:.32,depthWrite:false,roughness:.2}));
   glass.material=mats.get('glass');
  }
  box(0,-.12,14.5,4.6,.22,5,0x65766e);
  for(const side of [-1,1])box(side*2.29,1.75,14.5,.12,3.5,5,0x3b514a);
  box(0,1.75,17,4.6,3.5,.15,0x233730);box(0,3.5,14.5,4.7,.15,5,0x394b43);
  label('病院出入口','ENTRANCE  /  EXIT',0,3.34,11.78,Math.PI,2.5);
 }else wall(0,12,22,.2);
 wall(0,-12,22,.2);wall(-11,0,.2,24);wall(11,0,.2,24);
 // Run each partition from exterior wall to exterior wall, leaving only the three doorways.
 for(const side of [-1,1]){
  let start=-12;
  for(const center of [-7,0,7]){
   const end=center-1.12;
   wall(side*3.1,(start+end)/2,.18,end-start);
   start=center+1.12;
  }
  wall(side*3.1,(start+12)/2,.18,12-start);
 }
 for(const [name,en,side,z] of (n===1?rooms:upstairs)){const x=side*7.1;
 wall(side*7.05,z-3.48,7.90,.16);box(side*3.1,3.15,z,.23,1.12,2.3,0x61796e);
 label(name,en,side*2.96,2.99,z,-side*Math.PI/2,2.12);label(name,en,x,2.33,z-3.37,0,2.7);
 spots.push({name,x:side*5.6,z});box(x,3.62,z,2.6,.08,.6,0xe1f5d9,false,true);
 if(name==='待合室'||name==='診察室'){
  const cx=name==='診察室'?examChair.x:7.8;
  for(const cz of name==='診察室'?[examChair.z]:[-8.55,-7,-5.45]){
   box(cx,.43,cz,.84,.15,.94,0x668d7f,true);box(cx+.39,.83,cz,.13,.75,.94,0x567e72);
   for(const dx of [-.32,.32])for(const dz of [-.37,.37])box(cx+dx,.20,cz+dz,.065,.40,.065,0x8d9d94);
   for(const dz of [-.50,.50])box(cx,.65,cz+dz,.66,.08,.06,0x89a397);
  }
 }
 if(name==='待合室')continue;
 if(name==='倉庫'){
  spots.pop();
  ['検査器具棚','処置用品棚','滅菌用品棚'].forEach((rack,i)=>{
   const cx=-4.85-2.45*i,cz=-2.68,tint=[0x7aa8ac,0xc19d65,0x76a386][i];
   spots.push({name:rack,x:cx,z:-1.43,radius:1.45});
   for(const dx of [-1,1])for(const dz of [-.42,.42])box(cx+dx,1.14,cz+dz,.055,2.28,.055,0x6d847b);
   for(const y of [.52,1.25,2.02])box(cx,y,cz,2.07,.065,.90,0x738a82);
   solids.push([cx-1.05,cx+1.05,cz-.48,cz+.48]);
   for(let j=0;j<3;j++)for(const y of [.56,1.29]){
    const px=cx-.64+j*.62;
    if(i===0){box(px,y+.16,cz,.45,.31,.35,0xbfcfc3);box(px,y+.19,cz+.185,.29,.12,.02,0x375c54)}
    else if(i===1){shape(ball,px,y+.19,cz,.16,.20,.16,0xd4ded1);box(px,y+.4,cz,.15,.09,.15,tint)}
    else{box(px,y+.10,cz,.50,.2,.4,0xd4d9c9);box(px,y+.105,cz,.10,.21,.41,tint)}
   }
   box(cx,2.14,cz+.32,1.98,.21,.07,tint);label(rack,['EXAMINATION','TREATMENT','STERILE'][i],cx,2.41,cz+.42,0,1.85);
  });
 }else if(name==='器材室'||name==='記録室'){shelving(side*9.4,z);shelving(side*7.6,z-1.2)}
 else if(['治療室','手術室','入院室','回復室','診察室'].includes(name)){if(name==='治療室')bed(treatmentBed.x,treatmentBed.z);else bed(side*8,z+.65);box(side*8.5,.55,z-2.15,2,1.1,.9,0x84988f,true);screen(side*8.5,z-2.15);box(side*9,1.47,z+1.8,.05,2.1,.05,0xbcc9bf);box(side*9,2.29,z+1.8,.23,.35,.14,0xaccabd)}
 else{const desk=name==='受付'?receptionDesk:{x,z:z-1.2};box(desk.x,.55,desk.z,3.5,1.1,.95,0x775e45,true);box(desk.x,1.13,desk.z,3.65,.09,1.07,0xb0a283);screen(desk.x+.75,desk.z);if(name==='受付')waterDispenser(desk.x-1.15,desk.z);if(name==='売店'&&callbacks.shopOpen()){tiger=animal('トラ');tiger.position.set(x,0,z-2.4);floorGroup.add(tiger)}}
 }
 for(let z=-9;z<12;z+=4){box(0,3.61,z,1.7,.08,.3,0xedffe8,false,true);box(-2.69,.015,z,.1,.015,4,0x9eae99)}
 for(let i=0;i<18;i++){const h=(i+1)*floorHeight/18;box(-2.25+(i+.5)*.25,h-.11-(n-1)*floorHeight,-10.65,.25,.22,1.75,0x819388)}
 box(2.25,4-.11-(n-1)*floorHeight,-10.12,.76,.22,1.46,0x819388);
 const rail=box(0,2.87-(n-1)*floorHeight,-11.48,Math.hypot(4.5,4),.065,.065,0x9fa99e);
 rail.rotation.z=Math.atan2(4,4.5);
 spots.push({name:'階段',x:0,z:-9});label(n===1?'↑ 2F 病棟':'↓ 1F 受付','STAIRWELL',0,2.65,-11.86);
 camera.position.set(0,1.62,n===1?9.4:-7.5);yaw=n===1?.42:Math.PI;if(n===1&&watchEntrance){camera.position.set(1.7,1.62,5.4);yaw=2.9}pitch=0;posePatient();floorGroup.traverse(m=>{if(!m.isMesh)return;m.receiveShadow=true;m.castShadow=m.position.y<3.1&&m.position.y>.2});renderer.shadowMap.needsUpdate=true}
 scene.add(new T.HemisphereLight(0xf0ffef,0x6c6955,1.65));const sun=new T.DirectionalLight(0xffe7b9,1.55);sun.position.set(-4,9,6);scene.add(sun);for(const z of [-7,6]){const l=new T.PointLight(0xc1f9de,32,16,2);l.position.set(0,3.1,z);scene.add(l)}
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:40});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;
 const tile=document.createElement('canvas');tile.width=tile.height=256;const ctx=tile.getContext('2d');ctx.fillStyle='#a2afa5';ctx.fillRect(0,0,256,256);for(let i=0;i<6000;i++){ctx.fillStyle=i%2?'#67766830':'#e2e5d633';ctx.fillRect(Math.random()*256,Math.random()*256,Math.random()*3+1,1.3)}
 const tileMap=new T.CanvasTexture(tile);tileMap.wrapS=tileMap.wrapT=T.RepeatWrapping;tileMap.repeat.set(11,12);tileMap.colorSpace=T.SRGBColorSpace;const floorFinish=new T.MeshStandardMaterial({map:tileMap,roughness:.32,metalness:.17});
 const resize=()=>{const w=container.clientWidth||innerWidth,h=container.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};window.addEventListener('resize',resize);
 function can(x,z){return Math.abs(x)<10.55&&Math.abs(z)<11.5&&!solids.some(([a,b,c,d])=>x>a-.25&&x<b+.25&&z>c-.25&&z<d+.25)}
 function look(dx,dy){yaw-=dx*.004*callbacks.sensitivity();pitch=T.MathUtils.clamp(pitch-dy*.004*callbacks.sensitivity(),-1.25,1.25)}
 const cv=renderer.domElement;cv.addEventListener("click",e=>{if(active&&patientInfo?.armed&&e.pointerType!=="touch")callbacks.fire()});cv.onpointerdown=e=>{if(!active)return;drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);if(e.pointerType==='mouse'&&!document.pointerLockElement)cv.requestPointerLock?.()?.catch?.(()=>{})};cv.onpointerup=cv.onpointercancel=()=>drag=null;
 document.addEventListener('pointermove',e=>{if(!active)return;if(document.pointerLockElement===cv)look(e.movementX,e.movementY);else if(drag){look(e.clientX-drag.x,e.clientY-drag.y);drag={x:e.clientX,y:e.clientY}}});
 function tick(t){requestAnimationFrame(tick);const dt=Math.min((t-frame)/1000,.06);frame=t;if(!active)return;clock+=dt;const f=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),r=Number(keys.has('d'))-Number(keys.has('a'));yaw+=(Number(keys.has('arrowleft'))-Number(keys.has('arrowright')))*dt*1.9;
 const speed=dt*3.45/(f&&r?Math.SQRT2:1),dx=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*speed,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*r)*speed;const p=camera.position;if(can(p.x+dx,p.z))p.x+=dx;if(can(p.x,p.z+dz))p.z+=dz;p.y=1.62+(f||r?Math.sin(clock*9)*.027:0);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);if(patient){advanceWalk(patientInfo.walk,dt);posePatient();patient.scale.y=patient.userData.height*(1+Math.sin(clock*2)*.006)}
 if(doorPanels.length&&patientInfo){const [px,py,pz]=patientInfo.walk.position;
  const open=py===0&&Math.abs(px)<1.9&&Math.abs(pz-12)<3.15;
  doorOpen=T.MathUtils.damp(doorOpen,Number(open),7,dt);
  doorPanels.forEach((panel,i)=>panel.position.x=(i?1:-1)*(.84+1.47*doorOpen));
 }
 current=spots.filter(s=>Math.hypot(s.x-p.x,s.z-p.z)<(s.radius??(s.name==='階段'?2.2:2.9))).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];callbacks.frame(dt,current?.name,floor);renderer.render(scene,camera)}
 resize();requestAnimationFrame(tick);return {build,setPatient,shoot,setActive(v){active=v;keys.clear();drag=null;if(!v&&document.pointerLockElement)document.exitPointerLock();if(v)resize()},keys,near:()=>current?.name,floor:()=>floor};
}
