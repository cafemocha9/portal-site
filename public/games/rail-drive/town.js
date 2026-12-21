// Coordinates use x across the line, z along it, y above the ground.
function createTown({T,scene,block,X,Y,roadX,roadY,urban,bridge,tunnel,rand,river}){
 const paint=[0x2366ad,0xde5136,0xffb536,0x26645b,0x974ca2,0x36a8bc,0xf27a95,0x474a70]
 const {human,stroll,smooth}=createPeople(block,rand,paint)
 let rainy=false,petSeed=0
 function petFor(id){
  const chance=rand(id+petSeed)
  return chance<.12?'cat':chance<.32?'dog':null
 }
 const pi=Math.PI
 let lots=[],labels=[],model,nearby,concert=0
 const materials=new Map(),plane=new T.PlaneGeometry()
 function label(text,x,y,z,width,height,bg,angle=-pi/2){
  const key=text+bg
  if(!materials.has(key)){
   const c=document.createElement('canvas');c.width=768;c.height=144
   const g=c.getContext('2d')
   g.fillStyle=bg;g.fillRect(0,0,768,144);g.fillStyle='#fff'
   g.font='bold 102px "Yu Gothic UI", sans-serif';g.textAlign='center';g.textBaseline='middle'
   g.fillText(text,384,73,735)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
   materials.set(key,new T.MeshBasicMaterial({map}))
  }
  const m=new T.Mesh(plane,materials.get(key))
  m.position.set(x,y,-z);m.rotation.y=angle;m.scale.set(width,height,1)
  scene.add(m);labels.push({m,z})
 }
 function reset(stops,i){
  petSeed=Math.floor(Math.random()*100000)
  model=i
  for(const {m} of labels)scene.remove(m)
  labels=[];lots=[];concert=0
  const stores=['青空スーパー','みどりスーパー','ひなたスーパー','さくらスーパー']
  for(let z=90;z<stops[4].z+100;z+=60){
   if(model===9&&!stops.some(s=>Math.abs(s.z-z)<600))continue
   if(!urban(z)||tunnel(z)||[-20,0,20].some(d=>bridge(z+d)||river(z+d)))continue
   const types=['store','park','hotel','bakery','cafe','park','clinic','books','school','fire','park']
   const type=types[lots.length%types.length]
   const live=type==='park'&&Math.random()<.1
   const x=roadX(z)+21,y=Y(z)-(model===7?8.65:.5)+.52
   const name=shopTypes[type]?.[0]??(type==='store'?stores[Math.floor(lots.length/types.length)%4]:type==='hotel'?'ホテル青空':live?'青空公園 LIVE':'青空公園')
   const lot={type,x,y,z,name,live}
   lots.push(lot)
   if(shopTypes[type]){
    label(name,x-5.29,y+4.16,z,9,1.48,shopTypes[type][1])
    label(name,x+1,y+3.9,z-10.1,9,1.56,shopTypes[type][1],0)
   }else if(type==='store'){
    label(name,x-5.25,y+4.25,z,10,1.85,'#d9322d')
    label(name,x+1,y+4.14,z-11.11,10,1.75,'#d9322d',0)
   }else if(type==='hotel'){
    label(name,x-5.21,y+5,z,9,1.65,'#19345d')
    label('HOTEL',x+1,y+24,z-10.16,11,2,'#19345d',0)
   }else label(name,live?x+2:x-8,live?y+4.75:y+1.9,live?z+5:z-9,live?8:4.6,live?1.3:1,live?'#7326b8':'#197652')
  }
 }
 const ground=z=>lots.find(l=>Math.abs(l.z-z)<=20)
 function bench(x,y,z){
  for(const k of [-1,1])block(x,y+.21,z+k, .36,.42,.14,0x34465c)
  block(x,y+.47,z,.62,.12,2.9,0xc47d41)
  block(x+.28,y+.81,z,.09,.47,2.9,0xb76d37)
 }
 function furniture(s,z){
  if(![15,-35,50].includes(z-s.z))return
  const x=X(z)+5.03,y=Y(z)+1.3
  bench(x,y,z)
  const q=z+2.9,b=X(q)+5.31,h=Y(q)+1.3
  block(b,h+1.06,q,.85,2.12,1.62,0xd32c38)
  block(b-.44,h+1.51,q,.04,.96,1.47,0xd8f4ff)
  for(let r=0;r<3;r++)for(let k=0;k<7;k++){
   const a=h+1.86-r*.32,d=q+.58-k*.194
   block(b-.48,a,d,.09,.206,.132,paint[(k+r*2)%8])
   block(b-.49,a-.14,d,.06,.05,.13,0x144e9b)
  }
  block(b-.47,h+.36,q,.06,.29,1.18,0x202c40)
  block(b-.47,h+.82,q-.47,.06,.16,.32,0xf8e9a0)
 }
 function building(l){
  const {x,y,z,type,live}=l
  block(x,y-.5,z,22,1,32,type==='park'?0x75b655:0xc0c6bf)
  if(shopTypes[type])return shopBuilding(l,block)
  if(type!=='park'){
   const hotel=type==='hotel'
   block(x+1,y+(hotel?13:2.9),z,12,hotel?26:5.8,hotel?20:22,hotel?0xdec399:0xffedcc)
   block(x+1,y+(hotel?26:5.85),z,12.7,.4,hotel?20.6:22.5,hotel?0x233750:0xcc3134)
   if(hotel)for(let j=0;j<6;j++){
    for(let k=-3;k<=3;k++)block(x-5.08,y+7.3+j*3,z+k*2.6,.2,1.68,1.65,period===3&&(j+k)%3?0xffd977:0x385b78)
    block(x+1,y+7.3+j*3,z-10.04,11,1.6,.14,0x385b78)
   }
   for(let k=-4;k<=4;k++)block(x-5.06,y+1.58,z+k*2,.15,2.85,1.91,k===0?0x182839:0x70aac1)
   block(x-6.13,y+3.15,z,2.6,.2,18,hotel?0x274b6a:0xe53b29)
   for(let k of [-1,1]){
    block(x-7.1,y+1.53,z+k*7.8,.22,3.06,.22,0xf0eee8)
    block(x-5.22,y+1.51,z+k*1.13,.2,3,.1,0xfff2cd)
   }
   return
  }
  block(x-6,y+.04,z,2.2,.09,31,0xeace92)
  if(!live)block(x-7.9,y+.95,z-9,.17,1.9,.16,0x673928)
  for(const [dx,dz] of [[-8,-13],[7,-10],[8,0],[7,13],[-5,13]]){
   block(x+dx,y+1.45,z+dz,.44,3,.44,0x764528)
   block(x+dx,y+3.85,z+dz,3.4,3.4,3.45,0x258348)
   block(x+dx,y+5.17,z+dz,2.2,1.65,2.26,0x4cae52)
  }
  bench(x+5,y,z-5)
  // Slide, ladder and sand pit
  block(x,y+.075,z-7,7,.16,5,0xf8d992)
  for(let k of [-1,1])block(x+2,y+1,z-7+k*.56,.13,2,.13,0x1746b2)
  for(let j=0;j<5;j++)block(x+2,y+.33+j*.38,z-7,.16,.1,1,0xffca31)
  for(let j=0;j<12;j++)block(x+1.9-j*.32,y+1.97-j*.15,z-7,.36,.19,1.23,0xe9402c)
  if(live){
   block(x+3,y+.46,z+5,6,.92,10,0x283047)
   block(x+5.6,y+2.8,z+5,.28,4.1,10,0x352059)
   block(x+3,y+5.5,z+5,6.4,.26,10.4,0x25283d)
   for(let k of [-1,1]){
    block(x+.5,y+2,z+5+k*4.28,1.1,2.2,1.06,0x171d26)
    block(x+.5,y+3.85,z+5+k*4.8,.21,3.1,.21,0x48536c)
   }
  }
 }
 function platform(st,boarding){
  for(const d of [15,-35,50]){
   const z=st.z+d
   const seed=Math.abs(d)*2+st.z
   human(X(z)+5,Y(z)+1.3,z-.65,seed,pi,d===15?'read':'sip',1,elapsed,{close:true})
   human(X(z)+5,Y(z)+1.3,z+.55,seed+3,pi,d===15?'sip':'sit',1,elapsed,{close:true})
   const q=z+2.9
   const x=X(q)+4.25,y=Y(q)+1.3
   human(x,y,q,5,0,'buy',1,boarding&&d===15?boarding.time*1.8:elapsed+rand(seed)*5)
  }
  for(let j=0;j<18;j++){
   const id=st.z+j
   const walking=j%3===1,route=stroll(id,8)
   const z=st.z+63-j*7+(walking?route.at:0)
   if(boarding&&Math.abs(z-st.z)<22)continue
   const cycle=(elapsed+rand(id)*17)%14
   const wave=j%4===0&&Math.abs(p-z)<40
   const gesture=wave?1:smooth(cycle)*smooth(7-cycle)
   const pose=wave?'wave':['watch','phone','look','stretch'][id%4]
   human(X(z)+(walking?3.57:2.86),Y(z)+1.3,z,id,walking?route.angle:pi,walking?route.pose:pose,1,elapsed,walking?route:{gesture})
  }
 }
 function customers(l){
  const {x,y,z,type}=l,t=elapsed+rand(z)*18
  const shop=type==='store'||type==='hotel'
  if(shop){
   const u=t%18
   const opening=smooth((u-3)/1.25)*smooth((11-u)/1.25)
   for(let k of [-1,1]){
    const d=k*(.56+opening*1.12)
    block(x-5.24,y+1.49,z+d,.11,2.98,1.1,0x4c8bad)
    block(x-5.32,y+1.49,z+d-k*.51,.08,3,.07,0xdadfe2)
   }
   // Walk through the sliding doors and return carrying a purchase.
   const enter=u<7,progress=enter?u:14-u
   if(progress<6.6){
    const f=-8.25+Math.max(0,progress-4)*1.54
    const along=Math.min(0,(progress-4)*(enter?1.53:.765))
    const angle=(1-smooth((progress-3.6)/.8))*pi/2+(enter?0:pi)
    human(x+f,y,z+along,z+3,angle,'walk',1,t,{bag:!enter,pace:1.53})
   }
  }
  const route=stroll(z+13,23)
  if(type!=='fire')human(x-9.93,y,z+route.at,z+13,route.angle,route.pose,1,elapsed,{...route,rain:rainy,pet:petFor(z+13)})
  if(type==='cafe'){
   for(const k of [-1,1]){
    human(x-8,y,z+k*3.84,z+7+k,k*pi/2,'sip')
    human(x-8,y,z+k*6.16,z+8+k,-k*pi/2,k>0?'read':'sit')
   }
  }else if(type==='books'||type==='bakery'){
   for(let j=0;j<2;j++){
    const u=(t+6*j)%15
    const trip=stroll(z+j,3,t)
    human(x-7,y,z+(j?5:-5)+trip.at,z+j,trip.pose==='walk'?trip.angle:0,trip.pose==='walk'?'walk':u<5?'phone':'look',1,t,{...trip,bag:j===1})
   }
  }else if(type==='school'){
   for(let j=0;j<3;j++){
    const trip=stroll(38,19,t)
    human(x-6.8-j*.71,y,z+trip.at+j*.28,z+j,trip.angle,trip.pose,.72,t+j*.15,trip)
   }
  }else{
   for(let k of [-1,1]){
    const speaking=Math.sin(t*1.35)*k>0
    human(x-7.5,y,z+5.5+k*.72,z+k,-k*pi/2,speaking?'talk':'look',1,t,{gesture:speaking?1:.14})
   }
  }
 }
 function dogWalk(x,y,z,t){
  const trip=stroll(22,15,t)
  const lead=1.25*Math.sin(trip.angle),h=trip.at
  human(x,y,z+h,22,trip.angle,trip.pose,1,t,trip)
  const dog=z+h+lead
  // Sloping lead and a four-beat trot.
  const rope=Math.hypot(.56,lead)
  block(x,y+.655,z+h+lead/2,.031,.031,rope,0x643727,0,Math.atan2(-.56,lead))
  const nose=Math.sin(trip.angle)
  block(x,y+.34,dog,.32,.28,.68,0xbf7139)
  block(x,y+.53,dog+nose*.34,.35,.37,.34,0xe1984c)
  block(x,y+.51,dog+nose*.54,.17,.11,.12,0x201d1b)
  for(const k of [-1,1]){
   block(x+k*.14,y+.73,dog+nose*.32,.085,.18,.14,0x733c20)
   for(let j of [-1,1])block(x+k*.11,y+.13,dog+j*.22+k*j*trip.move*.085*Math.sin(t*10),.09,.26,.095,0x8a512a)
  }
  block(x+.07*Math.sin(t*10),y+.51,dog-nose*.34,.1,.31,.12,0xffe8cd)
 }
 function slide(x,y,z,t){
  const time=t%12
  let a=0,h=0,d=0,angle=pi,pose='sit',seat=1
  if(time<2.5){
   const u=smooth(time/2.5)
   a=1.85-u*3.65;h=2.04-u*1.72
  }else if(time<3.25){
   const u=smooth((time-2.5)/.75)
   a=-1.8-u*.63;h=.32-.17*u;seat=1-u;angle+=u*pi/2
  }else if(time<9){
   const route=[[-2.43,0],[-2.43,-1.52],[2.74,-1.52],[2.74,0]]
   const leg=time<4.5?0:time<7.8?1:2
   const times=[3.25,4.5,7.8,9],u=(time-times[leg])/(times[leg+1]-times[leg])
   const [sx,sz]=route[leg],[ex,ez]=route[leg+1]
   a=sx+(ex-sx)*u;d=sz+(ez-sz)*u;h=.15;seat=0;pose='walk'
   angle=(leg-1)*pi/2+smooth((u-.78)/.22)*pi/2
  }else{
   const u=(time-9)/3
   a=2.74-.89*smooth(u);h=.15+1.89*smooth(u);pose='climb';seat=smooth((u-.8)*5)
  }
  human(x+a,y+h,z+d,9,angle,pose,.68,t,{seat})
 }
 function life(l){
  const {x,y,z,type,live}=l
  if(type!=='park')return customers(l)
  const t=elapsed+rand(z)*12
  dogWalk(x-6,y+.09,z,t)
  for(let j=0;j<2;j++){
   const kick=smooth((Math.cos(t*2.4)*(j?1:-1)-.78)/.22)
   human(x-3,y,z-4+j*6,7+j,j?-pi/2:pi/2,'kick',.74,t,{gesture:kick})
  }
  block(x-3,y+.27+.75*Math.abs(Math.sin(t*2.4)),z-1+2.51*Math.cos(t*2.4),.33,.33,.33,0xff7021,t*3)
  slide(x,y,z-7,t)
  human(x+5,y,z-5,16,pi,'read')
  if(live){
   for(let j=0;j<7;j++)block(x+.1,y+5.2,z+2+j,.3,.36,.45,paint[(Math.floor(t*4)+j)%8])
   for(let j=0;j<3;j++){
    human(x+1.6,y+.95,z+2.5+j*2.5,4+j,pi,'dance',1.12)
    block(x+1,y+1.7,z+2.5+j*2.5,.045,1.6,.045,0x131a23)
    block(x+1,y+2.53,z+2.5+j*2.5,.32,.14,.14,0x242638)
   }
   for(let j=0;j<10;j++)human(x-2-j%2*1.4,y,z+2+j*.74,20+j,0,['dance','wave','clap','cheer','idle'][j%5],1,t+j*.31)
  }else{
   for(let j=0;j<3;j++){
    const a=t*1.15+j*2
    human(x+2+3*Math.sin(a),y,z+6+3*Math.cos(a),14+j,-a,'walk',.72)
   }
  }
 }
 function update(p,eye,from,to,st,boarding,rain){
  rainy=rain>.55
  nearby=null;concert=0
  let distance=Infinity
  for(const {m,z} of labels)m.visible=z>=from&&z<to&&Math.abs(z-eye)<(quality==='high'?340:210)
  for(const l of lots){
   const d=Math.abs(l.z-p)
   if(d<distance){nearby=l;distance=d}
   if(l.z<from||l.z>=to||Math.abs(l.z-eye)>(quality==='light'?65:quality==='high'?150:110))continue
   life(l)
   if(l.live)concert=Math.max(concert,1-d/85)
  }
  if(st&&model!==6&&model!==10&&Math.abs(st.z-p)<130)platform(st,boarding)
  for(let i=Math.floor((eye-75)/20);i<=(eye+85)/20;i++){
   const route=stroll(i+100,16)
   const z=i*20+route.at
   if(z<from||z>to)continue
   const pet=petFor(i+100)
   human(roadX(z)-(urban(z)?8.7:5.15),roadY(z)+.18,z,i+100,route.angle,route.pose,1,elapsed,{...route,rain:rainy,pet,bag:!pet&&i%4===0})
  }
 }
 function look(camera,p){
  const walker=Math.round(p/20),id=walker+100
  if(petFor(id)&&Math.abs(p-walker*20)<8){
   const route=stroll(id,16),z=walker*20+route.at
   const x=roadX(z)-(urban(z)?8.7:5.15),y=roadY(z)+.18
   const distance=3.6+Math.max(0,1-camera.aspect)*3
   camera.position.set(x-distance,y+1.2,-z+1)
   camera.lookAt(x,y+.54,-z-Math.sin(route.angle)*.55)
   return
  }
  const l=nearby
  if(l&&Math.abs(l.z-p)<32){
   const dy=l.type==='park'?6:l.type==='school'||l.type==='hotel'?8:5
   const margin=Math.max(0,1-camera.aspect)
   camera.position.set(l.x-17-margin*19,l.y+dy+margin*6,-l.z+6+(l.z-p)*.23)
   camera.lookAt(l.x,l.y+(dy===8?5:2.1),-l.z)
  }else{
   camera.position.set(roadX(p)-12,roadY(p)+5,-p+7)
   camera.lookAt(roadX(p)+3,roadY(p)+1,-p-9)
  }
 }
 return {reset,ground,building,furniture,update,human,look,get concert(){return concert}}
}
