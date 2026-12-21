// Depot geometry is built once and kept separate from the scrolling scenery.
function createDepot(T,scene,block,batch,box,flush){
 const group=new T.Group()
 scene.add(group)
 const steel=0x33516a,blue=0x155480,rim=0x8197a8,amber=0xffb721,ink=0x243442
 const frames=batch(box,3400),fixtures=batch(box,300)
 fixtures.material=new T.MeshBasicMaterial()
 group.add(frames,fixtures)
 const plate=(x,y,z,w,h,d,c,roll=0,m=frames)=>block(x,y+3,z,w,h,d,c,0,0,m,roll)
 const lit=(x,y,z,w,h,d,c)=>plate(x,y,z,w,h,d,c,0,fixtures)
 const canvasPlane=new T.PlaneGeometry()
 function board(text,x,y,z,w,h,reverse=false,bg='#104468'){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=Math.round(768*h/w)
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,768,canvas.height)
  ctx.fillStyle='#ffbf29';ctx.fillRect(0,0,17,canvas.height)
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold '+Math.round(canvas.height*.68)+'px "Yu Gothic UI",sans-serif'
  ctx.fillText(text,390,canvas.height*.5,706)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(canvasPlane,new T.MeshBasicMaterial({map}))
  mesh.position.set(x,y+3,-z);mesh.scale.set(w,h,1);mesh.rotation.y=reverse?Math.PI:0
  group.add(mesh)
 }
 // A continuous floor, four double-track gables and long glazed roof lanterns.
 plate(-5,-.32,-45,80,.58,170,0x808e98)
 for(let bay=0;bay<4;bay++){
  const x=-35+20*bay
  for(const k of [-1,1]){
   plate(x+5.5*k,10.27,-45,9.4,.26,171,0x61798a,-k*.196)
   for(let j=1;j<9;j++)plate(x+k*(1+j),11.32-j*.198,-45,.085,.13,171,0x849aaa)
   plate(x+9.88*k,9.41,-45,.23,.54,171,blue)
   plate(x+k,11.24,-45,.16,.69,170,rim)
   plate(x+5.4*k,9.14,-45,.22,.48,170,steel)
  }
  lit(x,11.6,-45,2.1,.14,170,0xb5deed)
  for(let z=-130;z<=40;z+=10){
   plate(x,8.65,z,20,.38,.32,steel)
   plate(x,11.35,z,2.25,.76,.13,rim)
   for(const k of [-1,1]){
    plate(x+5*k,10.2,z,10.18,.24,.28,steel,-k*.196)
    for(let j=0;j<4;j++){
     const h=2.25-j*.5
     plate(x+k*(1.25+2.5*j),8.75+h/2,z,Math.hypot(2.5,h),.14,.2,rim,k*(j%2?1:-1)*Math.atan2(h,2.5))
    }
   }
  }
  for(const z of [-130,40]){
   plate(x,8.88,z,20,1.06,.42,blue)
   for(let j=0;j<5;j++)plate(x,9.55+j*.36,z,18-3.52*j,.37,.36,0xd0d9df)
  }
 }
 for(let i=0;i<=8;i++){
  const x=-45+10*i
  for(let z=-120;z<=40;z+=20){
   plate(x,4.26,z,.38,8.65,.46,steel)
   plate(x,.41,z,.9,.82,.85,0x788891)
   for(let j=0;j<6;j++)plate(x,.95+.27*j,z,.47,.27,.53,j%2?ink:amber)
   for(const k of [-1,1])if(i+k>=0&&i+k<=8)plate(x+k*.98,7.43,z,2.92,.23,.29,steel,k*.77)
  }
  if(i===8)continue
  const center=x+5
  for(const k of [-1,1]){
   plate(center+k*2.88,.012,-45,.14,.026,169,amber)
   plate(center+k*2.53,.012,-45,.065,.026,169,0xffffff)
   plate(center+k*2.64,8.04,-45,.09,.15,169,ink)
   for(let z=-122;z<31;z+=12){
    plate(center+k*2.64,7.89,z,.54,.19,6.4,steel)
    lit(center+k*2.64,7.77,z,.42,.075,6.16,0xf2fcff)
   }
  }
  for(const z of [-130,40]){
   plate(center,7.39,z,9.72,1.98,.37,0x9dafbc)
   for(let j=0;j<4;j++)plate(center,6.58+.42*j,z,9.64,.055,.42,rim)
   for(const k of [-1,1])plate(center+k*4.27,3.33,z,.42,6.73,.5,blue)
  }
  const title=i===1?'2 番線　出庫 ↑':(i+1)+' 番線'
  board(title,center,7.42,39.74,6.2,1.69)
  board((i+1)+' 番線',center,7.42,40.26,5.2,1.69,true)
  board((i+1)+' 番線',center,7.42,-129.73,5.2,1.69,true)
  // Cabinets, tool trolleys, and service handrails between tracks.
  if(i<7){
   const lane=center+5
   for(const z of [-81,-39,7,26]){
    plate(lane,1.18,z,1.28,2.36,.8,0xc0cbd1)
    plate(lane,1.65,z-.42,.92,.45,.06,ink)
    lit(lane-.23,1.66,z-.46,.22,.16,.04,0x46feb1)
    plate(lane,.54,z+2,1.35,.92,.85,0xd54b28)
    for(let j=0;j<3;j++)plate(lane,.36+j*.24,z+1.55,.94,.054,.06,0xffd4af)
    plate(lane,1.03,z+2,1.48,.11,.98,ink)
    for(const k of [-1,1]){
     const edge=lane+k*1.33
     plate(edge,1.05,z+1,.085,.085,5.7,amber)
     for(const offset of [-1.8,1,3.8])plate(edge,.52,z+offset,.076,1.1,.076,amber)
    }
   }
  }
 }
 for(const x of [-45,35]){
  plate(x,4.45,-45,.23,9.12,170,0xaabeca)
  lit(x+(x<0?.14:-.14),5.6,-45,.04,2.1,169,0x95c2d8)
  for(let z=-130;z<=40;z+=5)plate(x,5.6,z,.37,2.23,.15,steel)
  plate(x,1.38,-45,.34,2.83,170,blue)
 }
 board('青空車両基地　検修庫',-25,9.61,40.77,13.3,1.75,true)
 board('青空車両基地',-30,9.47,39.18,10.6,1.62)
 // Outdoor operations office, observation room and striped service crossing.
 plate(-50,3.82,56,8,7.8,10,0xc6d3d9)
 for(const y of [2.3,5.62]){
  plate(-50,y,50.91,7.46,1.61,.21,0x274761)
  plate(-45.93,y,56,.21,1.61,9.5,0x274761)
  for(let i=0;i<6;i++)plate(-53+i*1.2,y,50.76,.08,1.7,.1,rim)
 }
 plate(-50,7.82,56,9,.42,11,blue)
 plate(-50,9.62,56,.1,3.4,.1,ink)
 lit(-50,11.37,56,.27,.24,.27,0xff4c31)
 board('入換詰所',-50,3.96,50.78,6,1.21)
 for(const z of [44,47])plate(-5,.07,z,80,.055,.15,amber)
 for(let x=-44;x<35;x+=2)plate(x,.064,45.5,1.1,.04,2.26,0xd1d8da)
 // Wheel and parts workshop alongside the fan of tracks.
 plate(-56,4,111,18,11,74,0xafbdc5)
 plate(-56,9.6,111,19,.46,75,blue)
 plate(-46.94,6.77,111,.2,2.1,72,0x396285)
 for(let z=79;z<148;z+=6)plate(-46.79,6.77,z,.21,2.3,.19,steel)
 for(let z=84;z<148;z+=18){
  plate(-46.84,2.25,z,.32,5,9,blue)
  for(let j=0;j<8;j++)plate(-46.63,.4+j*.53,z,.12,.49,8.3,0x8da4b3)
  plate(-57,10.48,z,4,1.34,6,rim)
 }
 board('車両整備工場',-56,6.46,73.85,14,2.66)
 for(let z=70;z<180;z+=40){
  plate(-44,6.9,z,.3,15,.3,steel)
  plate(-44,14.24,z,4,.33,.35,steel)
  for(const k of [-1,1])lit(-44+k*1.24,13.86,z,1.68,.6,.55,0xfff7cb)
 }
 for(let z=60;z<160;z+=30){
  plate(-3,8.41,z,80,.48,.42,steel)
  for(const x of [-42.5,36.5])plate(x,3.79,z,.39,9.4,.39,steel)
 }
 for(let z=-110;z<40;z+=32)for(let x=-41;x<36;x+=20){
  plate(x,11.08,z,3,1.04,5,0xb5c3cc)
  for(let j=-2;j<=2;j++)plate(x,11.64,z+j*.8,2.6,.1,.38,steel)
 }
 // Maintenance equipment shares a static batch. Only the animated parts change.
 const equipment=batch(box,400),motion=batch(box,48)
 group.add(equipment,motion)
 const put=(x,y,z,w,h,d,c,r=0)=>plate(x,y,z,w,h,d,c,r,equipment)
 const move=(x,y,z,w,h,d,c,r=0)=>plate(x,y,z,w,h,d,c,r,motion)
 const red=0xe53d22,white=0xf7fafc
 for(const x of [-34,-26]){
  for(const z of [5,16,23,33]){
   put(x,0.06,z,.47,.1,.47,ink)
   for(let j=0;j<6;j++)put(x,.15+j*.11,z,.34-.05*j,.115,.34-.05*j,j===3?white:red)
  }
  put(x,1.03,19,1,2,.35,red)
  board('消火栓',x,1.57,18.81,.94,.38,false,'#c72c21')
  put(x,.69,18.8,.73,.88,.07,0xb91e19)
  put(x+.23,.8,18.74,.12,.12,.08,white)
 }
 // Bridge crane and suspended hoist over the workshop tracks.
 for(const z of [11,13])put(15,7.31,z,18,.86,.41,amber)
 put(16,6.79,12,2,.8,2.8,ink)
 for(const x of [15.65,16.35])put(x,5,12,.07,3,.07,steel)
 put(16,3.43,12,1,.46,.47,amber)
 put(16,3.02,12,.17,.55,.18,ink)
 put(16.2,2.77,12,.56,.16,.18,ink)
 // Parked forklift, with lowered forks and a protective cage.
 put(-35,.69,30,1.55,.84,2.42,amber)
 put(-35,1.28,30,.8,.42,.78,ink)
 put(-35,2.38,30,1.5,.14,1.9,amber)
 for(const k of [-1,1]){
  for(const z of [29.26,30.74]){
   put(-35+k*.68,1.72,z,.09,1.32,.1,ink)
   put(-35+k*.72,.38,z,.29,.72,.71,ink)
  }
  put(-35+k*.46,1.36,28.7,.15,2.6,.2,steel)
  put(-35+k*.46,.15,28,.14,.1,1.6,steel)
 }
 // Wash arch on track 3.
 for(const k of [-1,1]){
  put(-20+k*3.12,3,33,.65,6,1.64,blue)
  for(let j=0;j<19;j++)put(-20+k*2.28,.48+.25*j,33,1.12,.23,1.14,j%2?0x199acc:0x83e7ff)
 }
 put(-20,6.09,33,7,.5,1.6,blue)
 board('車両洗浄機',-20,6.06,32.16,4,.7)
 // Stationary parts of the dispatcher, clock, shutter and wind indicator.
 for(const k of [-1,1]){
  put(-33+k*.14,.47,14,.18,.87,.23,blue)
  put(-33+k*.14,.09,13.96,.21,.16,.36,ink)
 }
 put(-33,1.15,14,.53,.68,.33,0xff7a13)
 for(const h of [1,1.31])put(-33,h,14,.55,.072,.35,0xe7ff86)
 put(-33,1.67,14,.36,.38,.34,0xedb188)
 put(-33,1.89,14,.43,.17,.44,amber)
 put(-33,1.83,13.9,.49,.06,.49,amber)
 put(-33.34,1.16,14,.15,.62,.24,blue,.2)
 put(-33.45,.84,14,.16,.16,.2,white)
 for(const k of [-1,1])put(-33+k*.083,1.68,13.82,.044,.043,.02,ink)
 put(-33.79,7.24,20,1.98,1.98,.2,ink)
 put(-33.79,7.24,19.87,1.82,1.82,.08,white)
 for(let j=0;j<12;j++){
  const r=j*Math.PI/6
  put(-33.79+.77*Math.sin(r),7.24+.77*Math.cos(r),19.81,.055,.16,.04,ink,-r)
 }
 put(-43,5,63,.13,11,.13,steel)
 for(const x of [-33.6,-26.4])put(x,6.96,39.6,.84,.81,.26,ink)
 flush(frames);flush(fixtures);flush(equipment)
 return {show(visible){
  group.visible=visible
  if(!visible)return
  motion.count=0
  const t=elapsed,r=.91+.48*Math.sin(t*4)
  const arm=(l,h,w,color)=>move(-32.72+l*Math.sin(r),1.4+l*Math.cos(r),14,w,h,.18,color,-r)
  arm(.32,.66,.17,blue);arm(.67,.19,.2,white);arm(1.03,.78,.043,ink)
  move(-32.46+1.18*Math.sin(r),1.4+1.18*Math.cos(r),13.98,.56,.36,.05,0x12c567,-.15)
  const seconds=periods[period][1]*3600+t
  for(const [cycle,len,z,c] of [[43200,.48,19.76,ink],[3600,.69,19.71,ink],[60,.74,19.66,red]]){
   const a=seconds*2*Math.PI/cycle
   move(-33.79+len*.5*Math.sin(a),7.24+len*.5*Math.cos(a),z,cycle===60?.032:.08,len,.04,c,-a)
  }
  for(let j=0;j<8;j++){
   const h=.84-j*.064
   move(-43+.23+j*.41,10.1-.08*j+.022*j*Math.sin(4*t-j),63,.44,h,h,j%2?white:red)
  }
  for(const x of [-33.6,-26.4])move(x,6.97,39.42,.59,.57,.15,Math.sin(t*6)>0?0xffd12b:0x964907)
  const drop=5.8*(1-Math.min(1,t/7))
  if(drop>0)for(let j=0;j<14;j++)move(-40,6.4-drop*(j+.5)/14,39.6,8,drop/14,.17,j===13?amber:j%2?rim:0x92a8b9)
  flush(motion)
 }}
}
