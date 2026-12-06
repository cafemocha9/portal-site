// Coordinates are shared by both floors. Y is height above the ground floor.
export const floorHeight=4;
const stops={
 '待合室':[7.8,0,-7], '受付':[-5.6,0,7], '診察室':[5.6,0,7],
 '治療室':[5.6,0,0], '手術室':[5.6,4,7], '入院室':[-5.6,4,7],
 '出入口':[0,0,15.4], '退院口':[0,0,15.4], '病床':[-6.05,4,7.65]
};
export function atRoom(room){return {position:[...stops[room]],target:room,route:[],heading:room==='待合室'?-Math.PI/2:0,steps:0,hold:0}}
export function walkTo(walk,target,unsettled=false){
 if(walk.target===target)return;
 const [x,y,z]=walk.position,[tx,ty,tz]=stops[target];
 const via=(x,y,z,pause=0)=>walk.route.push([x,y,z,pause]);
 walk.route=[];walk.target=target;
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
}
export function advanceWalk(walk,dt){
 if(walk.hold>0){walk.hold=Math.max(0,walk.hold-dt);return}
 let budget=dt*2.4;
 while(budget>0&&walk.route.length){
  const p=walk.position,q=walk.route[0],dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
  const length=Math.hypot(dx,dy,dz),distance=Math.min(length,budget);
  if(length>0){
   const ratio=distance/length;
   p[0]+=dx*ratio;p[1]+=dy*ratio;p[2]+=dz*ratio;
   walk.heading=Math.atan2(dx,dz);walk.steps+=distance*4.6;budget-=distance;
  }
  if(distance<length)break;
  walk.position=q.slice(0,3);walk.route.shift();
  if(q[3]){walk.hold=q[3];break}
 }
}
