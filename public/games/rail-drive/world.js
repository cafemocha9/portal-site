function createWorld(){
 const T=THREE,renderer=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.05,950)
 document.querySelector('#scene').append(renderer.domElement)
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  const high=quality==='high',low=quality==='light'
  const limit=low?850000:high?4665600:2100000
  const ratio=high?Math.min(2,Math.max(1.5,devicePixelRatio)):Math.min(devicePixelRatio,low?.8:1.4)
  renderer.setPixelRatio(Math.min(ratio,Math.sqrt(limit/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight)
 }
 resize();addEventListener('resize',resize)
 const sky=new T.Color(),sun=new T.DirectionalLight(0xfff4dc,2)
 const ambient=new T.HemisphereLight(0xe8f7ff,0xb4ab9d,1.8)
 const lamp=new T.SpotLight(0xfff5d8,175,135,.45,.6,1.4)
 scene.add(sun,ambient,lamp,lamp.target)
 scene.background=sky;scene.fog=new T.Fog(sky,160,750)
 const box=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,8),mat=new T.MeshLambertMaterial({flatShading:true})
 const obj=new T.Object3D(),color=new T.Color()
 function batch(geo,n){
  let m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.count=0;scene.add(m);return m
 }
 let trees,land,target,distant,from,to
 const moving=batch(box,4600),sections=[],sectionLength=80
 const lights=batch(new T.CylinderGeometry(.5,.5,1,20),50)
 lights.material=new T.MeshBasicMaterial()
 function block(x,y,z,w,h,d,c,ry=0,rx=0,m=target,roll=0){
  obj.position.set(x,y,-z);obj.rotation.set(rx,ry,roll,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
  m.setMatrixAt(m.count,obj.matrix);m.setColorAt(m.count++,color.set(c))
 }
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 let stops,model,stripe,signs=[],wet=0
 function path(z){
  let x=0
  for(const s of stops)if(s.big)x+=10*(smooth((z-s.z+300)/120)-smooth((z-s.z-90)/120))
  return x-30+10*smooth((z-50)/80)+10*smooth((z-135)/90)+10*smooth((z-235)/95)
 }
 // Ease into a straight stretch on each long interstation run.
 const base=z=>{
  if(z<=50)return 0
  if(model===9)return 90*Math.sin((z-50)/3200)*smooth((z-50)/500)
  z=z<100?(z-50)**2/100:z-75
  const f=t=>24*Math.sin(t/210)+38*Math.sin(t/420)
  let a=Math.floor(z/1800)*1800+950
  let mix=smooth((z-a+150)/150)*smooth((a+550-z)/150)
  return f(z)*(1-mix)+(f(a)+(f(a+400)-f(a))*(z-a)/400)*mix
 }
 const X=z=>base(z)+path(z)
 const Y=z=>model===9?3+7*Math.sin(z/2000)*smooth(z/800):3+(5*Math.sin(z/290)+3*Math.cos(z/185)-3)*smooth((z-60)/120)
 const covered=z=>z>=-130&&z<=40
 const inTerminal=z=>model===9&&stops.some(s=>Math.abs(s.z-z)<250)
 const river=z=>z>=375&&Math.abs((z-375)%2800-55)<=55&&stops.every(s=>Math.abs(s.z-(430+2800*Math.floor((z-375)/2800)))>=(model===9?420:160))
 const tunnel=z=>model!==7&&z>350&&!river(z)&&stops.every(s=>Math.abs(z-s.z)>(model===9?360:170))&&((z%1400>550&&z%1400<900)||(model===3&&z<1100))&&!events.some(e=>z>e.z-70&&z<e.z+105)
 const urban=z=>z<500||stops.some(s=>s.big&&Math.abs(s.z-z)<220)||Math.floor((z-500)/850)%2===1
 const crossing=z=>410+Math.round((z-410)/430)*430
 const bridge=z=>!river(z)&&Math.abs(crossing(z)-z)<=15&&!tunnel(crossing(z))&&stops.every(s=>Math.abs(s.z-crossing(z))>100)
 const separation=z=>Math.max(1-smooth((z-355)/155),...stops.filter(s=>s.big).map(s=>1-smooth((Math.abs(s.z-z)-320)/155)))
 const roadX=z=>base(z)+19+26*separation(z)
 const roadY=z=>Y(z)-(model===7?8:0)+1.15*Math.max(0,Math.min(1,(urban(z-30)+urban(z-15)+urban(z)+urban(z+15)+urban(z+30))/5))
 const rand=n=>Math.abs(Math.sin(n*71.913)*9487)%1
 const town=createTown({T,scene,block,X,Y,urban,roadX,roadY,bridge,tunnel,rand,river})
 function sign(s){
  const cv=document.createElement('canvas');cv.width=512;cv.height=120
  const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,512,120);ctx.fillStyle='#1561c1';ctx.fillRect(0,94,512,26)
  ctx.fillStyle='#152643';ctx.textAlign='center';ctx.font='bold 66px sans-serif';ctx.fillText(s.name,256,73,500)
  const mesh=new T.Mesh(new T.PlaneGeometry(5,1.17),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv)}))
  mesh.position.set(X(s.z)+4.7,Y(s.z)+3.4,-s.z-8);scene.add(mesh);signs.push(mesh)
 }
 function flush(m){
  if(!m.count)return
  for(const attr of [m.instanceMatrix,m.instanceColor]){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,m.count*attr.itemSize)
   attr.needsUpdate=true
  }
 }
 const depot=createDepot(T,scene,block,batch,box,flush)
 const skyTour=createSkyTour(T,scene,renderer,X,Y)
 // Roll once per river crossing at departure, independently of frame rate and camera.
 const whaleSpots=new Set()
 const whale=new T.Group(),sphere=new T.SphereGeometry(1,20,14)
 scene.add(whale)
 function oval(x,y,z,w,h,d,color){
  const mesh=new T.Mesh(sphere,new T.MeshLambertMaterial({color}))
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);whale.add(mesh)
  return mesh
 }
 const navy=0x23456a
 oval(0,0,0,3.3,3.1,8.5,navy)
 oval(0,-1.15,1,3.18,2.25,7.5,0xbbe2ed)
 oval(0,0,-7,1.7,1.7,5,navy)
 const flukes=[],spray=[]
 for(const k of [-1,1]){
  oval(k*2.78,.35,3.7,.28,.38,.42,0x101721)
  oval(k*2.96,.46,3.79,.12,.14,.16,0xffffff)
  oval(k*3.48,-.84,.46,2.63,.48,1.17,navy).rotation.y=k*.58
  flukes.push(oval(k*1.85,.4,-11.5,2.65,.44,1.3,navy))
 }
 for(let j=0;j<30;j++)spray.push(oval(0,0,0,.19,.48,.19,0xe1fbff))
 const nearestSpan=pos=>430+2800*Math.round((pos-430)/2800)
 const whaleNear=pos=>whaleSpots.has(nearestSpan(pos))&&Math.abs(pos-nearestSpan(pos))<100
 let whaleZ
 function showWhale(pos){
  whaleZ=nearestSpan(pos)
  const near=whaleNear(pos)
  whale.visible=near
  $('whaleView').hidden=!near||step!==3||!!boarding
  if(!near)return
  hud('whaleView',viewMode===5?'運転席に戻る':'🐋 クジラを見る')
  whale.position.set(X(whaleZ)-49,Y(whaleZ)-11.65+.66*Math.sin(elapsed*1.6),-whaleZ+10*Math.sin(elapsed*.29))
  whale.rotation.x=.09*Math.sin(elapsed*1.6)
  whale.rotation.y=.25*Math.cos(elapsed*.29)
  for(const fin of flukes)fin.position.y=.48+.9*Math.cos(elapsed*2)
  spray.forEach((drop,j)=>{
   const t=(elapsed*.66+j/30)%1
   drop.position.set(3.6*t*Math.sin(j*2.4),2.9+28*t*(1-t),2+3.6*t*Math.cos(j*2.4))
  })
 }
 // Reuse scenery meshes as the camera moves. Only the newly visible sections
 // and the boundary between near and distant detail need to be rebuilt.
 function scenery(eye,backwards,wide,far){
  const low=quality==='light'
  const behind=wide?far+20:backwards?far+20:20
  const ahead=wide?far+20:backwards?20:far+20
  from=Math.floor((eye-behind)/sectionLength)*sectionLength
  to=Math.ceil((eye+ahead)/sectionLength)*sectionLength
  for(const part of sections)part.land.visible=part.trees.visible=false
  for(let start=from;start<to;start+=sectionLength){
   let part=sections.find(s=>s.start===start)
   if(!part){
    part=sections.find(s=>s.start<from||s.start>=to)
    if(!part){
     part={land:batch(box,3000),trees:batch(cone,48)}
     sections.push(part)
    }
   }
   part.land.visible=part.trees.visible=true
   distant=Math.abs(start+sectionLength/2-eye)>(low?108:quality==='high'?320:190)
   if(part.start===start&&part.distant===distant&&part.low===low)continue
   land=part.land;trees=part.trees
   build(start)
   Object.assign(part,{start,distant,low})
  }
 }
 function roadside(z,b,y){
  const city=urban(z),width=city?15:8,rx=roadX(z),ry=roadY(z)
  const a=-Math.atan((roadX(z+2.5)-roadX(z-2.5))/5),l=5/Math.cos(a)+.28
  block(rx,ry-.35,z,width,.7,l,0x414c59,a)
  block(rx-width/2-1.15,ry-.1,z,2.32,.56,l,0xb9bdc4,a)
  block(rx,ry+.05,z,.19,.06,l,city?0xe9eced:0xefac4a,a)
  if(distant)return
  for(const k of [-1,1]){
   block(rx+k*(width/2-.45),ry+.04,z,.14,.05,l,0xeceff1,a)
   block(rx+k*width/2,ry+.67,z,.16,.36,l,0xc7d3da,a)
   block(rx+k*width/2,ry+.4,z,.15,.93,.15,0x88969e)
   if(city)block(rx+k*3.65,ry+.05,z,.14,.06,2.6,0xffffff,a)
  }
  if(city&&z%20===0&&!bridge(z))block(rx,ry-3,z,2.2,5.6,2.2,0x929daa)
  if(!bridge(z)||crossing(z)!==z)return
  const h=y-7.9,w=city?17:9
  block(b,h-.23,z,300,.46,w,0x404954)
  block(b,h+.03,z,300,.05,.18,0xffcb67)
  for(const k of [-1,1]){
   block(b,h+.06,z+k*(w/2-.4),300,.05,.16,0xffffff)
   block(b,h+.6,z+k*w/2,300,.78,.18,0xb5c0c9)
   if(city)for(let j=-25;j<25;j++)block(b+j*6,h+.06,z+k*4,3,.06,.14,0xffffff)
  }
 }
 function buildings(z,b,y){
  if(bridge(z))return
  const lot=town.ground(z)
  if(lot?.z===z)town.building(lot)
  for(const side of [-1,1]){
   if(side<0&&z<190)continue
   if(lot&&side>0)continue
   let dx=b+side*((z<370||stops.some(s=>s.big&&Math.abs(s.z-z)<330)?59:side>0?35:24)+rand(z+side)*10)
   if(side>0)dx=Math.max(dx,roadX(z)+16)
   if(urban(z)){
    const h=15+Math.floor(rand(z*3+side)*18)*3,c=[0x738da9,0xa9bacb,0xded5c1,0x527392][Math.floor(rand(z+side)*4)]
    block(dx,y+h/2,z,12,h,9.8,c)
    block(dx,y+h+1,z,6,2,5,0x71818e)
    for(let f=2;f<h;f+=distant?9:3)block(dx,y+f,z,12.1,1.63,9.89,period===3&&rand(f+z)>.5?0xffce77:0x244862)
    block(dx+side*22,y+h*.74,z,18,h*1.48,10,0x718ca5)
   }else{
    const field=side>0?roadX(z)+28:b-38
    block(field,y+.08,z,36,.15,9.7,[0xc6ca5d,0x9ac345,0xdbbb54,0x90b63e][Math.floor(rand(Math.floor(z/40)+side)*4)])
    if(!distant)for(let j=-2;j<=2;j++)block(field,y+.18,z+j*1.7,35,.16,.35,0x729644)
    if(z%80===0){
     block(dx,y+2,z,7,4,7,0xffe5b9)
     for(const k of [-1,1])block(dx,y+4.7,z+k*2,8,.45,4.6,0x9e4031,0,-k*.4)
     block(dx,y+2,z-3.54,4,1.3,.12,0x37647e)
    }else{
     block(dx,y+2,z,.6,4,.6,0x694a37);block(dx,y+5,z,5,9,5,0x347c4c,0,0,trees)
    }
   }
   if(z%60===0)block(side*(160+rand(z)*140),10,z,250,70+rand(z+11)*125,210,0x648d83,0,0,trees)
  }
 }
 function cars(p){
  function car(x,y,z,a,j){
   const bus=j%6===1,van=j%5===0
   const scale=.83+.3*rand(j+24),w=bus?2.45:1.87*scale,d=bus?10.2:(van?5.1:4)*scale,h=bus?3.28:(van?2.15:1.48)*scale
   const paint=bus?0xf5f5ea:[0xd94d35,0x4275b3,0xe5e8ed,0xdaa645][j%4]
   const part=(dx,dy,dz,b,t,l,c)=>block(x+dx*Math.cos(a)-dz*Math.sin(a),y+dy,z+dz*Math.cos(a)+dx*Math.sin(a),b,t,l,c,a)
   part(0,h*.35,0,w,h*.54,d,paint)
   part(0,h*.75,0,w*.96,h*.42,d*(bus?.98:van?.89:.63),0x27394a)
   part(0,h*.97,0,w*.98,h*.09,d*(bus?1:van?.91:.64),paint)
   if(bus){
    part(0,1.18,0,w+.04,.48,d+.04,j%4===1?0x0f9c94:0xe97726)
    for(let i=-4;i<=4;i+=1.6)part(0,2.35,i,w,.98,.1,0xe7edee)
    part(0,h+.18,0,1.6,.24,3,0xc6c8cc)
   }
   if(Math.abs(z-p)<85)for(const k of [-1,1])part(0,.26,k*d*.33,w+.1,.53,bus?.88:.62,0x151d27)
  }
  for(let j=0;j<32;j++){
   const k=j%2?1:-1,z=((j*20+elapsed*k*17-p)%640+640)%640+p-180
   if(z<from||z>to||Math.abs(z-p)>300)continue
   const lane=urban(z)&&j%4<2?5.45:1.9
   car(roadX(z)+k*lane,roadY(z),z,-Math.atan((roadX(z+1)-roadX(z-1))/2),j)
  }
  const cross=crossing(p)
  if(!river(cross)&&bridge(cross))for(let j=0;j<10;j++){
   let k=j%2?1:-1
   car(base(cross)+((j*23+elapsed*k*14)%180+180)%180-90,Y(cross)-7.9,cross+k*2,Math.PI/2,j)
  }
 }
 function riverSpan(x,y,z,pitch){
  const a=-Math.atan((X(z+2.5)-X(z-2.5))/5),length=5/Math.cos(a)
  const red=0xc23b26
  block(x-5,y-1.23,z,20,.82,length+.3,0x6e3032,a,pitch)
  for(const k of [-1,1]){
   const edge=x-5+k*9.5
   for(const h of [-.55,9.4])block(edge,y+h,z,.54,.6,length+.3,red,a,pitch)
   block(edge,y+4.5,z,.37,.41,Math.hypot(10,length),0xf05328,a,(z%10?1:-1)*Math.atan2(10,length)+pitch)
   if(z%10===0)block(edge,y+4.5,z,.45,10,.45,red)
  }
  if(z%10===0)block(x-5,y+9.4,z,19.5,.52,.45,red)
  if(z%40===0){
   block(x-5,y-6.8,z,16,11,3.4,0x889aab)
   block(roadX(z),roadY(z)-6,z,6,12,2,0x899aac)
  }
  for(let k=0;k<9;k++)block(rand(z+k)*230-115,y-11.88,z+rand(z-k)*4-2,3+rand(z*k)*9,.04,.15,0x7edbf1)
 }
 function terminal(x,y,z,pitch){
  // A continuous 495 m concourse with clerestory glazing above the platforms.
  block(x,y+15,z,49,.65,5.4,0x254e79,0,pitch)
  block(x,y+14.59,z,15,.22,5.38,0x92d8ff,0,pitch)
  for(const k of [-1,1]){
   block(x+k*22,y+7,z,.6,14,5.35,0x4b83ad,0,pitch)
   for(const h of [4,9,13])block(x+k*21.6,y+h,z,.35,.48,5.35,0xb8e7ff,0,pitch)
   block(x+k*12,y+14.55,z,.68,.32,5.38,0xffefb8,0,pitch)
   if(z%20===0){
    block(x+k*20,y+7,z,1.2,15,1.2,0xe3edf5)
    block(x+k*15,y+12,z,12,.78,.87,0xe3edf5,0,0,land,-k*.39)
   }
  }
  if(z%20===0)block(x,y+14,z,44,.55,.85,0xb5c9d8)
 }
 function build(p){
  target=land;land.count=trees.count=0
  for(let z=p;z<p+sectionLength;z+=5){
   const x=X(z),y=Y(z),b=base(z),s=stops.find(a=>Math.abs(a.z-z)<(model===9?250:85)),wide=stops.some(a=>a.big&&Math.abs(a.z-z)<315)
   const pitch=Math.atan((Y(z+2.5)-Y(z-2.5))/5)
   const mono=model===7,water=river(z),ground=y-(water?12:mono||bridge(z)?8.65:.5)
   block(b,ground-5,z,360,10,5.2,water?0x2189bc:urban(z)?0x859294:0x80b762,0,pitch)
   roadside(z,b,y)
   if(water)riverSpan(x,y,z,pitch)
   else if(z%10===0)buildings(z,b,ground)
   function rail(cx,slope,active){
    let a=-Math.atan(slope),l=5/Math.cos(a)+.04
    if(model===9){
     block(cx,y-.14,z,3.86,.72,l+.1,0x98a8b7,a,pitch)
     for(const k of [-1,1]){
      block(cx+k*1.84,y+.52,z,.28,1.12,l+.08,0x62768d,a,pitch)
      block(cx+k*1.69,y+.68,z,.05,.28,l+.08,0x56d4ff,a,pitch)
     }
     return
    }
    if(mono||bridge(z)||water){
     block(cx,y-.64,z,mono?1.04:3.7,1.35,l+.1,0x98a6b2,a,pitch)
     if(z%20===0&&!bridge(z)&&!water)block(cx,y-4.65,z,1.6,8.1,1.7,0x9daab4)
     if(mono)return
    }
    block(cx,y-.23,z,3.65,.48,l,0x686a71,a,pitch)
    if(distant)return
    for(let k=-2;k<=2;k++)block(cx+slope*k,y+.035+k*pitch,z+k,2.44,.1,.26,0x493f37,a,pitch)
    for(let j of [-.77,.77])block(cx+j,y+(active?.16:.13),z,.115,.17,l,active?0xe2e6e9:0x999fa8,a,pitch)
   }
   const slope=(X(z+2.5)-X(z-2.5))/5
   rail(x,slope,true)
   rail(x-10,slope,false)
   if(!distant&&!s&&z>350)for(const k of [-1,1]){
    const edge=x+k*2.52
    block(edge,y+.78,z,.11,.24,5.18/Math.cos(Math.atan(slope)),0xc9d6dc,-Math.atan(slope),pitch)
    block(edge,y+.17,z,.12,1.44,.12,0x85949e)
    if(mono||bridge(z))block(edge,y-.32,z,.95,.26,5.45,0x758292,-Math.atan(slope),pitch)
   }
   for(let k=z<355?-4:-1;k<=(wide||z<355?3:0);k++){
    if(Math.abs(x-b-10*k)>.05&&Math.abs(x-10-b-10*k)>.05)rail(b+10*k,(base(z+2.5)-base(z-2.5))/5,false)
   }
   if(model!==9&&!mono&&!water&&!covered(z)&&z%30===0){
    for(let side of [-1,1])block(x+side*(s?7:3.6),y+3.7,z,.21,8,.21,0x596271)
    block(x,y+7.4,z,s?14.5:7.6,.22,.26,0x626b75)
    block(x,y+6.5,z,.09,1.8,.1,0x364459)
   }
   if(!mono&&model!==9){
    for(let offset of [0,-10])block(x+offset,y+5.65,z,.04,.04,5.4,0x252f40,-Math.atan(slope),pitch)
    if(covered(z))for(let lane=-2;lane<=3;lane++)block(lane*10,y+5.65,z,.04,.04,5.12,0x252f40)
   }
   if(s&&model===6){
    block(x+8,y+.18,z,11,1.3,5.5,0x959ba2)
    if(z%15===0)block(x+10,y+2.3,z,2.9,2.94,7,0x9f3147)
   }else if(s){
    if(!distant)town.furniture(s,z)
    if(model===9)terminal(x,y,z,pitch)
    for(let r=0;r<(s.big?4:s.medium?2:1);r++){
     let o=[0,-10,10,-20][r],cx=x+o+4.65,a=-Math.atan((X(z+2.5)-X(z-2.5))/5)
     block(cx,y+.34,z,5.5,1.85,5.3,0xa8adb5,a,pitch)
     block(cx-2.23,y+1.29,z,.44,.05,5.3,0xffcb34,a,pitch)
     if(model===9)continue
     block(cx,y+5.3,z,5.9,.36,5.3,0x495c75,a,pitch)
     block(cx-1.45,y+5.06,z,.24,.15,4,0xfffbe1,a,pitch)
     if(z%15===0)block(cx+.9,y+3.26,z,.32,4,.32,0xe1e6ea)
    }
    if(z===s.z){
     const height=(s.big?22:9)+(mono?8:0)
     const hall=x+(model===9?24:s.big?17:9)
     block(hall,ground+height/2,z,5,height,28,0xb6c6ca)
     block(hall,y+3,z,5.1,1.4,28.1,0x415a76)
    }
   }
   if(tunnel(z)){
    for(let side of [-1,1])block(x+side*14,y+3,z,3,11,5.6,0x273344)
    block(x,y+8.7,z,31,1.6,5.7,0x172032)
    if(z%15===0)block(x+3,y+6,z,.5,.22,3,0xffefac)
   }
  }
  flush(land);flush(trees)
 }
 function train(z,offset,paint,door=0,green=false,special=false,dir=1){
  const cx=X(z)+offset,y=Y(z),a=-Math.atan((X(z+8)-X(z-8))/16),d=(Y(z+8)-Y(z-8))/16
  function part(dx,h,dz,w,t,l,c){block(cx+dx*Math.cos(a)-dz*Math.sin(a),y+h+dz*d,z+dz*Math.cos(a)+dx*Math.sin(a),w,t,l,c,a,d)}
  part(0,1,0,3,.58,17.8,0x3d4658);part(0,4,0,3.1,.48,17.8,0xdce5ed)
  const coach=special&&model===4,panorama=special&&model===5
  const hankyu=special&&model===8,engine=special&&model===6
  part(0,2.6,0,2.86,2.65,17.7,special&&model===10?0xffd319:hankyu||engine?stripe:coach?0x613527:green?0xe7f3e9:0xe4ebf2)
  if(special&&model===10)part(0,4,0,3.12,.5,17.84,0xffdb24)
  if(special&&model===9)part(0,1.01,0,3.04,.37,17.84,0x11bcf4)
  if(hankyu)part(0,3.96,0,3.09,.52,17.84,0xfff2d9)
  if(special&&model===7)for(let k of [-1,1])part(k,.47,0,.6,1.22,17.62,0x108799)
  for(let side of [-1,1]){
   let dx=side*1.46
   part(dx,1.78,0,.06,engine?.55:.36,17.7,engine?0xefeac8:paint)
   if(engine){
    for(let j=-5;j<=5;j++)part(dx,2.86,j,.08,1.26,.75,0x20334a)
    continue
   }
   for(let j=-7;j<=7;j+=2)if(Math.abs(j)!==3){
    if(green&&model===1){
     for(let h of [2.19,3.35])part(dx,h,j,.06,.73,1.62,0x193c54)
    }else part(dx,2.84,j,.06,panorama?1.9:1.1,panorama?1.98:1.68,0x193c54)
   }
   for(let j of [-3,3]){
    part(dx+side*.06,2.48,j,.07,2.36,1.75,0x233448)
    for(let k of [-1,1]){
     let t=j+k*(.42+(side===1?door*.86:0))
     part(dx+side*.11,2.48,t,.05,2.36,.84,special&&model===10?0xffdb24:hankyu?0x76183c:0xc1cdd5)
     part(dx+side*.15,2.88,t,.04,.87,.57,0x264258)
     part(dx+side*.15,1.78,t,.04,.35,.84,paint)
    }
   }
   if(green){
    part(dx+side*.08,3.56,0,.08,.5,.47,0x00a351)
    for(let j of [-1,1])for(let k of [-1,1])part(dx+side*.13,3.56+.1*j,k*.1,.04,.14,.14,0xffffff)
   }
  }
  part(0,2.96,dir*8.88,2.7,1.36,.05,0x1d3044);part(0,1.8,dir*8.88,2.85,.38,.06,engine?0xfff4da:paint)
  if(hankyu)for(let k of [-1,1])part(k*.48,2.85,dir*8.93,.14,1.8,.1,stripe)
  for(let k of [-1,1])part(k,2.12,dir*8.94,.4,.22,.08,0xfff9b5)
 }
 function person(z,dx,id,t,leaving=false){
  town.human(X(z)+dx,Y(z)+1.3,z,id,leaving?0:Math.PI,t?'walk':'idle',1,t||elapsed)
 }
 function wagon(z,offset,j){
  const x=X(z)+offset,y=Y(z),a=-Math.atan((X(z+8)-X(z-8))/16)
  block(x,y+.87,z,3,.57,17.8,0x252e3b,a)
  for(const k of [-1,1]){
   let cx=x-k*4.38*Math.sin(a),cz=z+k*4.38*Math.cos(a),lift=0
   if(j===1&&!offset&&boarding&&k===1){
    const t=boarding.end?boarding.time:7-boarding.time
    lift=Math.min(3,t*1.5,(7-t)*1.5)
    cx+=6*smooth((t-2)/3)
    block(cx,y+6.85+lift/2,cz,.14,3.7-lift,.16,0x172739)
    block(cx,y+4.3+lift,cz,3,.22,7,0xf8ab31,a)
   }
   block(cx,y+2.63+lift,cz,2.88,2.94,8.43,[0x216497,0x9c2943,0xee8028,0x187c79][(j+(k===1?0:1))%4],a)
   for(let n=-4;n<=4;n++)block(cx-n*Math.sin(a),y+2.63+lift,cz+n*Math.cos(a),2.95,2.88,.08,0x393d52,a)
  }
 }
 function consist(p,open,dir=1){
  const steam=model===4,bullet=model===0||model===5||model>=9
  const nose=steam?13:bullet?8:0,offset=dir===1?0:-10
  for(let j=0;j<5;j++){
   let z=p-dir*(nose+9+j*18)
   if(model===6&&j)wagon(z,offset,j)
   else train(z,offset,stripe,model===6?0:open,j===0&&[0,1].includes(model),true,dir)
  }
  let a=-Math.atan(dir*(X(p)-X(p-dir*nose))/Math.max(1,nose))
  const part=(dz,h,w,t,l,c,dx=0)=>block(X(p-dir*dz)+dx+offset,Y(p-dir*dz)+h,p-dir*dz,w,t,l,c,a)
  if(!steam&&model!==7&&model!==9){
   const z=p-dir*(nose+11),x=X(z)+offset,y=Y(z)
   const angle=-Math.atan((X(z+1)-X(z-1))/2)
   block(x,y+4.31,z,1.15,.16,1.8,0x454d5a,angle)
   for(const k of [-1,1]){
    const dz=.52*k
    for(const m of [-1,1])block(x-dz*Math.sin(angle),y+4.96+m*.31,z+dz*Math.cos(angle),.085,.085,1.25,0x242d3a,angle,-k*m*.54)
   }
   block(x,y+5.58,z,1.86,.1,.17,0x202735,angle)
  }
  if(bullet){
   for(let j=0;j<32;j++){
    let u=(j+.5)/32,h=1.45+2.8*smooth(model===9?u*u:u),w=1+2.05*Math.sqrt(u)
    part(u*8,(h+.8)/2,w,h-.8,.32,model===10?0xffd319:0xe8f3ff)
    part(u*8,1.32+.46*u,w+.04,.23,.32,stripe)
    if(u>(model===9?.69:.51)&&u<.94)part(u*8,h,w*.8,.15,.32,0x173551)
   }
   for(let k of [-.85,.85])part(2.3,2.03,.39,.16,.65,0xfff7b1,k)
  }
  if(steam){
   part(6.5,1,3,.53,13,0x252835);part(10.7,2.8,3,3,4,0x212630)
   part(10.7,4.4,3.25,.19,4.3,0x121620)
   part(4.8,2.65,2.28,1.75,8,0x191d26);part(4.8,2.65,1.75,2.25,8,0x191d26)
   part(1.7,4.1,.75,1.45,.75,0x171820);part(1.7,4.8,1,.19,1,0x151521)
   part(.65,3.4,.45,.45,.45,0xffdd88);part(.15,1,3,.38,.35,0xb43029)
   for(let k of [-1,1]){
    part(10.7,3.38,.1,1.13,2.9,0x6286a1,k*1.52)
    for(let j=0;j<5;j++)part(2+j*2.1,.8,.26,1.3,1.4,0x272832,k*1.42)
    part(6,.83,.13,.15,9,0xaeaea6,k*1.58)
   }
   for(let j=0;j<7;j++){
    let u=(p*.025+j/7)%1
    part(1.7+u*8,5+u*4,.6+u,.6+u,.6+u,0xdddde2)
   }
  }
  return nose
 }
 function drawSignal({z,red}){
  const x=X(z)+2.45,y=Y(z)
  block(x,y+1.8,z,.15,4,.15,0x566377)
  block(x,y+3.9,z,.86,2.05,.46,0x151e2b)
  for(let j=0;j<3;j++){
   const lit=j===(red?2:0)
   block(x,y+4.5-j*.61,z-.26,.5,.11,.5,lit?(red?0xff2d31:0x00ff85):0x36404c,0,Math.PI/2,lights)
  }
 }
 function drawDeer(){
  const {z,run}=animal
  const x=X(z)+run*3.6,y=Y(z)+.17+Math.abs(Math.sin(run*9))*.24
  const brown=0xbc6d36,cream=0xffedcd
  const part=(dx,h,dz,w,t,l,c)=>block(x+dx,y+h,z+dz,w,t,l,c)
  part(0,.94,0,1.38,.59,.51,brown)
  part(-.68,1.08,0,.23,.26,.26,cream)
  part(.57,1.31,0,.36,.71,.4,brown)
  part(.77,1.69,0,.59,.42,.38,brown)
  part(1.06,1.59,0,.28,.19,.29,cream)
  part(1.2,1.64,0,.1,.12,.25,0x251912)
  for(let k of [-1,1]){
   part(.64,1.96,k*.21,.15,.28,.13,brown)
   part(.87,1.74,k*.2,.08,.09,.03,0x211811)
   for(let j of [-1,1]){
    const leg=j*.5+k*j*.17*Math.sin(run*13)
    part(leg,.39,k*.16,.12,.8,.13,0x864729)
    part(leg,.07,k*.16,.14,.14,.15,0x261d18)
    part(.29*j,1.04,k*.26,.1,.09,.02,cream)
   }
  }
 }
 function render(p,boarding,rain,guide,external,oncoming,step=3){
  wet=rain
  const night=period===3,rear=viewMode===2&&!boarding
  sky.set([0xffd6b4,0x69bdf8,0xff9668,0x102249][period]).lerp(color.set(night?0x101b2d:0x718093),wet)
  ambient.intensity=[1.55,1.8,1.2,.58][period]
  sun.position.set(period===2?-200:130,[90,240,65,140][period],80)
  sun.color.set([0xffd19c,0xfff4dc,0xff9c53,0x8baaff][period])
  const eye=rear?p-90-(model===4?13:model===0||model===5||model>=9?8:0):p
  if(covered(eye)&&viewMode!==4)ambient.intensity=Math.max(1.48,ambient.intensity)
  lamp.visible=night||tunnel(eye)
  lamp.position.set(X(eye),Y(eye)+3,-eye)
  const aim=eye+(rear?-27:27)
  lamp.target.position.set(X(aim),Y(aim)+.6,-aim)
  const wide=external||!!boarding||step===2,low=quality==='light',high=quality==='high'
  scene.fog.color.copy(sky);scene.fog.near=wide?(high?105:65):low?95:high?220:160
  scene.fog.far=wide?(low?175:high?385:265)-wet*60:(low?325:high?850:580)-wet*(low?140:high?530:325)
  camera.zoom=step===3&&!boarding&&[0,2].includes(viewMode)?cabZoom:1
  camera.far=scene.fog.far+25;camera.updateProjectionMatrix()
  scenery(eye,rear,wide,scene.fog.far)
  depot.show(from<180&&to>-130)
  sun.intensity=(night?.45:2)*(1-wet*.8)
  moving.count=0;target=moving
  showWhale(p)
  cars(p)
  if(from<40&&to>-130)for(let k of [-2,-1,0,2,3])for(let j=0;j<6;j++){
   let z=19-j*18
   if(z+10>=from&&z-10<=to)train(z,10*k-path(z),k%2?0xe76632:0x258897)
  }
  const st=stops.find(s=>s.z-p<220&&s.z-p>-70)
  if(st&&st.big&&model!==6)for(let j=0;j<5;j++)train(st.z+24-18*j,10,0x3474c9)
  if(oncoming!=null&&oncoming<to&&oncoming+110>from)consist(oncoming,0,-1)
  lights.count=0
  for(const signal of signals)if(Math.abs(signal.z-p)<740)drawSignal(signal)
  flush(lights)
  if(!animal.done&&animal.z-p<680)drawDeer()
  if(model===10&&step===3&&trackTest.active){
   for(let j=0;j<3;j++){
    const z=p+4+j*.67
    block(X(z),Y(z)+.29,z,2.8,.06,.13,0x09ffd4)
   }
  }
  town.update(p,eye,from,to,st,boarding,rain)
  if(guide&&!rear&&!boarding&&p<370)for(let z=Math.ceil(p/6)*6;z<p+100;z+=6)block(X(z),Y(z)+.28,z,.21,.05,2,0x39faff,-Math.atan((X(z+1)-X(z-1))/2))
  if(step===1){
   camera.position.set(X(8)+2,Y(8)+3.6,-8);camera.lookAt(X(12)+2.45,Y(12)+3.94,-12)
  }else if(step===2){
   const z=model===4?-1.7:model===0||model===5||model>=9?-19:-11
   consist(0,0)
   camera.position.set(X(z)+3.4,Y(z)+5.8,1-z);camera.lookAt(X(z),Y(z)+(model===4?4:4.8),-z)
   if(model===9){camera.position.set(X(z)+3,Y(z)+2,2-z);camera.lookAt(X(z),Y(z)+.46,-z)}
   if(model===7){camera.position.set(X(z)+3,Y(z)-1.5,2-z);camera.lookAt(X(z),Y(z),-z)}
  }else if(boarding&&model===10){
   consist(p,0)
   camera.position.set(X(p)+3.7,Y(p)+3.6,-p-5)
   camera.lookAt(X(p-7),Y(p)+2,7-p)
  }else if(boarding&&model===6){
   consist(p,0)
   const z=p-22.6,x=X(z),y=Y(z)
   block(x+3,y+8.7,z,16,.7,.85,0xe8a229)
   for(const k of [-4,10])block(x+k,y+4.4,z,.66,8.8,.8,0xe8a229)
   camera.position.set(X(z+10)+8,y+6,-z-10);camera.lookAt(x+2.6,y+3.8,-z)
  }else if(boarding){
   let {time:t,first,end}=boarding
   let open=Math.max(0,Math.min(1,t*2,(7-t)*2))
   let front=p-consist(p,open)
   for(let j=0;j<4;j++){
    let depart=(t-.55-j*.34)/1.25,enter=(t-2.9-j*.49)/1.9
    if(!first&&depart>=0&&depart<1.9)person(front-6+depart*.65,1.55+depart*3,j,t,true)
    if(!end&&enter<1){
     let queue=Math.min(1+j*.28,1-enter)
     person(front-6-queue*1.3,1.35+queue*1.75,j+2,enter>0?t:0)
    }
   }
   camera.position.set(X(front-2)+5.25,Y(front)+3.15,2-front);camera.lookAt(X(front-6)+2.45,Y(front)+2.34,6-front)
   if(first&&t<2.6){
    const q=st.z+16.3
    camera.position.set(X(q)+1.15-Math.max(0,1-camera.aspect)*5.6,Y(q)+2.75,-q+.35)
    camera.lookAt(X(q)+5,Y(q)+2.3,-q)
   }
  }else if(rear){
   camera.position.set(X(eye),Y(eye)+3,-eye)
   camera.lookAt(X(eye-17),Y(eye-17)+2.35,17-eye)
  }else if(external){
   consist(p,0)
   if(viewMode===5&&whale.visible){
    camera.position.set(X(whaleZ)-25,Y(whaleZ)+4+Math.max(0,1-camera.aspect)*21,whale.position.z+12)
    camera.lookAt(whale.position.x,whale.position.y+2,whale.position.z)
   }else if(viewMode===4)town.look(camera,p)
   else if(viewMode===3&&!tunnel(p)&&!tunnel(p-28)){
    camera.position.set(X(p-28)+13,Y(p)+27,28-p)
    camera.lookAt(X(p+7)+4,Y(p)-1,-p-7)
   }else{
    const inset=river(p+10)||river(p)||river(p-5)?0:smooth((p-32)/18)
    camera.position.set(X(p+10)+3.18+1.97*inset,Y(p)+5.4+1.2*inset,-p-10);camera.lookAt(X(p-5),Y(p)+2.2,5-p)
   }
  }else{
   camera.position.set(X(p),Y(p)+3,-p);camera.lookAt(X(p+17),Y(p+17)+2.35,-p-17)
  }
  skyTour.update(p)
  flush(moving);renderer.render(scene,camera)
 }
 function photo(){
  renderer.render(scene,camera)
  const link=document.createElement('a')
  link.download='RailDrive-'+Date.now()+'.png'
  link.href=renderer.domElement.toDataURL('image/png')
  link.click()
 }
 return {render,photo,whaleNear,portrait:skyTour.portrait,tunnel,covered:z=>covered(z)||inTerminal(z),grade:z=>(Y(z+1)-Y(z-1))/2,resize,get concert(){return town.concert},reset(list,i,c){
  stops=list;model=i;stripe=c;wet=0
  whaleSpots.clear()
  for(let z=430;z<stops[4].z;z+=2800)if(river(z)&&Math.random()<.01)whaleSpots.add(z)
  town.reset(stops,model)
  for(const part of sections)part.start=-Infinity
  for(let s of signs){scene.remove(s);s.geometry.dispose();s.material.map.dispose();s.material.dispose()}
  signs=[];stops.forEach(sign)
 }}
}
