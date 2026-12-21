// One photo opportunity near each of the three protected stops.
const rally=(()=>{
 const targets=['しましま気球','空色の飛行船','光るUFO']
 const sites=['最初の赤信号','シカを見送る場所','2つ目の赤信号']
 const button=document.getElementById('snap'),gallery=document.getElementById('gallery')
 const shots=new Map(),taken=new Set()
 let current=-1,until=0,temporary=false
 for(let id=0;id<12;id++){
  try{
   const data=localStorage.getItem('railPhoto'+id)
   if(data&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(data))shots.set(id,data)
  }catch{}
 }
 function refresh(){gallery.textContent='フォトラリー　'+shots.size+'/12'}
 refresh()
 function strip(slot,onlyRun){
  return '<div class="postcards">'+targets.map((title,i)=>{
   const id=slot*3+i,photo=(!onlyRun||taken.has(i))&&shots.get(id)
   return `<figure>${photo?`<a href="${photo}" download="RailDrive-${slot}-${i}.jpg"><img src="${photo}" alt="${title}の写真を保存"></a>`:'<div>？</div>'}<figcaption>${title}</figcaption></figure>`
  }).join('')+'</div>'
 }
 gallery.onclick=()=>modal(`<h2 autofocus tabindex="-1">${gallery.textContent}</h2>
 <p>「撮影」が出たらボタンか F キーでパチリ！ どの視点からでも専用カメラが空をねらいます。写真を押すと保存できます。</p>
 ${targets.map((t,i)=>'<div class="run">'+(i+1)+'　<b>'+t+'</b>　'+sites[i]+'</div>').join('')}
 <p>1回の運転で3種類を撮ると「空の写真家」スタンプがもらえます。時間帯ごとに最新の写真が残ります。</p>
 ${temporary?'<p>このページを閉じると、保存できなかった写真は消えます。</p>':''}
 ${periods.map(([name],slot)=>'<h3>'+name+'</h3>'+strip(slot,false)).join('')}
 <div class="row"><button class="primary" onclick="closePop()">閉じる</button></div>`)
 function reset(){current=-1;until=0;taken.clear();button.hidden=true}
 function update(){
  if(elapsed<until)return
  const i=events.findIndex((e,k)=>!taken.has(k)&&p>=e.stopAt-48&&p<=e.stopAt+28)
  if(i===current)return
  current=i;button.hidden=i<0
  if(i>=0){
   button.disabled=false
   button.innerHTML='<small>フォトラリー　'+(i+1)+'/3</small><br>'+targets[i]+'を撮影 <kbd>F</kbd>'
  }
 }
 function snap(){
  if(!running||step!==3||current<0||taken.has(current))return
  const i=current,id=period*3+i
  const data=world.portrait(i)
  if(!data)return
  taken.add(i);shots.set(id,data)
  try{localStorage.setItem('railPhoto'+id,data)}catch{temporary=true}
  refresh();bell()
  if(taken.size===3)stamps.earn('photo')
  button.disabled=true;until=elapsed+2
  button.innerHTML='<img alt="" src="'+data+'"><span>撮影成功！<br>'+taken.size+' / 3</span>'
 }
 button.onclick=snap
 function summary(){
  return taken.size?'<h3>フォトラリー　'+taken.size+' / 3</h3>'+strip(period,true):''
 }
 return {reset,update,snap,summary}
})()

function createSkyTour(T,scene,renderer,X,Y){
 const fleet=[new T.Group(),new T.Group(),new T.Group()]
 scene.add(...fleet)
 const [balloon,ship,ufo]=fleet
 const box=new T.BoxGeometry(),orb=new T.SphereGeometry(1,24,16)
 function part(parent,geometry,color,x,y,z,w,h,d,glow=false){
  const material=glow?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.22})
  const mesh=new T.Mesh(geometry,material)
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh)
  return mesh
 }
 const tau=Math.PI*2
 for(let i=0;i<12;i++){
  const slice=new T.SphereGeometry(1,5,18,i*tau/12,tau/12+.003)
  part(balloon,slice,[0xef3849,0xffeebe,0xffa31a,0xffeebe][i%4],0,1,0,5.6,6.4,5.6)
 }
 part(balloon,box,0x88471f,0,-7.65,0,2.3,1.6,2)
 part(balloon,orb,0xffcd4c,0,-5.7,0,.5,1,.5,true)
 for(const k of [-1,1])part(balloon,box,0x51382d,k*1.25,-6,0,.12,3,.12).rotation.z=-k*.2
 part(ship,orb,0xfaffff,0,0,0,10,3.5,3.5)
 part(ship,orb,0x1165bf,0,-.22,0,10.1,1.06,3.58)
 part(ship,box,0x174875,1,-3.43,0,5,1.5,1.9)
 for(let j=0;j<4;j++)part(ship,box,0xffdd8c,j-.5,-3.4,1,.65,.55,.1,true)
 part(ship,box,0xe63740,-8,1,0,2.4,6,.5).rotation.z=.38
 part(ship,box,0x247bc5,-8,0,0,2.6,.4,6)
 part(ufo,orb,0x9b74ff,0,0,0,8.4,1.7,8.4)
 part(ufo,orb,0x43e7ff,0,1,0,4.4,3.6,4.4)
 part(ufo,orb,0xffcf42,0,-1.72,0,2.7,.66,2.7,true)
 for(let i=0;i<14;i++)part(ufo,orb,i%2?0xff72d9:0xfffca0,8.18*Math.sin(i*tau/14),0,8.18*Math.cos(i*tau/14),.55,.55,.55,true)
 function update(pos){
  fleet.forEach((g,i)=>{
   const z=events[i].z+51
   g.visible=Math.abs(pos-z)<200
   if(!g.visible)return
   g.position.set(X(z)+6*Math.sin(elapsed*.47)+5,Y(z)+19+1.3*Math.cos(elapsed*1.3),-z)
   g.rotation.y=i===2?elapsed*1.4:.22*Math.sin(elapsed*.41)
   g.rotation.z=.09*Math.sin(elapsed*1.6)
  })
 }
 const lens=new T.PerspectiveCamera(42,1,.1,400)
 function portrait(i){
  const g=fleet[i],source=renderer.domElement
  if(!g.visible||!source.width||!source.height)return
  const cv=document.createElement('canvas')
  cv.width=480;cv.height=320
  lens.aspect=source.width/source.height
  const f=Math.min(1,lens.aspect/1.5)
  lens.zoom=f;lens.updateProjectionMatrix()
  lens.position.copy(g.position);lens.position.y-=5;lens.position.z+=30
  lens.lookAt(g.position);renderer.render(scene,lens)
  const h=source.height*f,w=h*1.5
  cv.getContext('2d').drawImage(source,(source.width-w)/2,(source.height-h)/2,w,h,0,0,480,320)
  return cv.toDataURL('image/jpeg',.86)
 }
 return {update,portrait}
}
