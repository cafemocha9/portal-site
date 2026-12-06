// Coordinates are shared by both floors. Y is height above the ground floor.
export const floorHeight=4;
// Hospital walking pace in scene units per second.
export const walkingSpeeds={
 オオカミ:2.7,キツネ:2.85,ウサギ:2.95,クマ:1.8,ネコ:2.55,イヌ:2.65,シカ:2.8,
 パンダ:1.65,コアラ:1.55,カワウソ:2.45,アライグマ:2.3,ヤギ:2.25,ヒツジ:1.95,
 ウマ:2.9,ロバ:2.05,ウシ:1.75,ブタ:2.1,イノシシ:2.35,ライオン:2.5,ヒョウ:3.05,
 ゾウ:1.6,ラッコ:1.9,ハムスター:2.4,モルモット:2.15,シロクマ:1.85,
 キリン:2.62,サイ:1.73,アルパカ:2.18,レッサーパンダ:2.28,ハリネズミ:1.82,
 カンガルー:2.78,リス:2.98,アナグマ:2.08,ユニコーン:2.88
};
// Species indices are stored in existing shift saves. Append new species before the rare pool is drawn.
export const species=Object.keys(walkingSpeeds);
const ordinarySpecies=species.filter(name=>name!=='ユニコーン');
export function drawArrival(first=false,random=Math.random){
 const withChild=random()<.05;
 const name=random()<.001?'ユニコーン':first?'キツネ':ordinarySpecies[Math.floor(random()*ordinarySpecies.length)];
 return {index:species.indexOf(name),withChild};
}
export const receptionDesk={x:-7.1,z:5.8};
const deskStop=[receptionDesk.x,0,7];
export const examChair={x:5.6,z:7};
export const treatmentBed={x:8,z:.65,mattress:1.16};
const restingHeading={'待合室':-Math.PI/2,'診察室':-Math.PI/2,'受付':Math.PI};
const stops={
 '待合室':[7.8,0,-7], '受付':deskStop, '診察室':[examChair.x,0,examChair.z],
 '治療室':[6.2,0,0], '手術室':[5.6,4,7], '入院室':[-5.6,4,7],
 '出入口':[0,0,15.4], '退院口':[0,0,15.4], '病床':[-6.05,4,7.65]
};
export function atRoom(room){return {position:[...stops[room]],target:room,route:[],heading:restingHeading[room]??0,steps:0,hold:0,bedPose:room==='治療室'?1:0}}
function difference(from,to){return Math.atan2(Math.sin(to-from),Math.cos(to-from))}
export function walkTo(walk,target,unsettled=false){
 if(walk.target===target){
  if(target==='治療室'&&walk.bedPose!==1&&!walk.route.some(q=>q[4]==='mount')){
   walk.route.push([...stops[target],0],[...stops[target],0,'mount']);
  }
  // Older saves end at the corner of the counter and store only the walking heading.
  if(target==='受付'){
   const end=walk.route.at(-1)??walk.position;
   if(end[0]!==deskStop[0]||end[2]!==deskStop[2])walk.route.push([...deskStop,0]);
  }
  const facing=restingHeading[target];
  if(!walk.route.length&&facing!==undefined&&Math.abs(difference(walk.heading,facing))>.00001)
   walk.route.push([...walk.position,0]);
  return;
 }
 const [x,y,z]=walk.position,[tx,ty,tz]=stops[target];
 const via=(x,y,z,pause=0)=>walk.route.push([x,y,z,pause]);
 walk.route=[];walk.turn=null;walk.target=target;
 if(walk.bedPose>0)walk.route.push([x,y,z,0,'dismount']);
 if(target!=='病床'){
  via(0,y,z,unsettled?1.8:0);
  if(y!==ty){
   const side=y===0?-1:1;
   via(0,y,-8.8);via(side*2.25,y,-8.8);via(side*2.25,y,-10.65);
   via(-side*2.25,ty,-10.65);via(-side*2.25,ty,-8.8);via(0,ty,-8.8);
  }
  via(0,ty,tz);
 }
 via(tx,ty,tz);
 if(target==='治療室')walk.route.push([tx,ty,tz,0,'mount']);
}
export function advanceWalk(walk,dt){
 const speed=walk.speed??2.4;
 if(walk.hold>0){walk.hold=Math.max(0,walk.hold-dt);return}
 while(dt>0&&walk.route.length){
  const p=walk.position,q=walk.route[0],dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
  if(q[4]){
   const endpoint=q[4]==='mount'?1:0;
   const pose=walk.bedPose??0,duration=1.5;
   const used=Math.min(dt,Math.abs(endpoint-pose)*duration);
   walk.bedPose=pose+Math.sign(endpoint-pose)*used/duration;
   dt-=used;
   if(Math.abs(walk.bedPose-endpoint)>1e-8)return;
   walk.bedPose=endpoint;walk.route.shift();continue;
  }
  const length=Math.hypot(dx,dy,dz);
  const heading=length>0?Math.atan2(dx,dz):walk.route.length===1?restingHeading[walk.target]:undefined;
  if(heading!==undefined&&!walk.turn){
   const delta=difference(walk.heading,heading);
   if(Math.abs(delta)>.00001)walk.turn={from:walk.heading,delta,elapsed:0};
  }
  if(walk.turn){
   const turn=walk.turn,used=Math.min(dt,1-turn.elapsed);
   turn.elapsed+=used;dt-=used;
   const t=turn.elapsed;
   walk.heading=turn.from+turn.delta*t*t*(3-2*t);
   if(t<1)return;
   walk.turn=null;
  }
  const distance=Math.min(length,dt*speed);
  if(length>0){
   const ratio=distance/length;
   p[0]+=dx*ratio;p[1]+=dy*ratio;p[2]+=dz*ratio;
   walk.steps+=distance*4.6;dt-=distance/speed;
  }
  if(distance<length)break;
  walk.position=q.slice(0,3);
  if(walk.route.length===1&&length>0&&restingHeading[walk.target]!==undefined)continue;
  walk.route.shift();
  if(q[3]){walk.hold=q[3];break}
 }
}
