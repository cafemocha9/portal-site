// All distances use metres from the depot, all times use game seconds.
const periods=[['朝',6],['昼',12],['夕方',17],['夜',21]]
let period=1,signals,events,animal,emergencyUntil,announceAt,viewMode=0
function topSpeed(){return service==='特急'&&index===1?130:[280,110,90,130,75,300,100,80,115,1200,270][index]}
function speedLimit(z){
 return z<340||list.some(s=>s.big&&Math.abs(s.z-z)<310)?55:topSpeed()
}
function targetSpeed(z,distance){
 let cap=speedLimit(z)/3.6
 for(const a of list)if(a.big&&a.z>z+310)cap=Math.min(cap,Math.sqrt(225+1.7*(a.z-z-310)))
 return Math.min(cap,Math.sqrt(Math.max(0,1.65*(distance-.25))),Math.max(0,distance*1.2))
}
function prepareRoute(){
 signals=[{z:12},{z:260,red:true},{z:list[2].z+(index===9?750:155),red:true}]
 for(let z=460;z<list[4].z;z+=index===9?4000:530){
  if(list.every(s=>Math.abs(s.z-z)>110)&&signals.every(s=>Math.abs(s.z-z)>180))signals.push({z})
 }
 signals.sort((a,b)=>a.z-b.z)
 animal={z:list[0].z+Math.floor((index===9?600:165)+Math.random()*130),animal:true,run:0}
 events=[...signals.filter(s=>s.red),animal].sort((a,b)=>a.z-b.z)
 for(const e of events){e.stopAt=e.z-9;e.wait=0}
 // Use the same speed profile as assisted driving to set achievable arrival times.
 let pos=0,seconds=0
 for(const item of [...list.filter(s=>s.stop),...events].sort((a,b)=>a.z-b.z)){
  const goal=item.stopAt??item.z
  let speed=0
  while(goal-pos>.5){
   const desired=targetSpeed(pos,goal-pos)
   speed+=Math.max(-.14,Math.min(.1,(desired-speed)*.2))
   pos+=speed*.1;seconds+=.1
  }
  pos=goal
  if(item.name){
   item.due=Math.ceil((seconds+15)/60)*60
   seconds+=7
  }else seconds+=item.animal?10:4
 }
 emergencyUntil=0;announceAt=0;viewMode=0
}
function clockText(seconds,full=false){
 let t=periods[period][1]*3600+Math.floor(seconds)
 return [Math.floor(t/3600)%24,Math.floor(t/60)%60,...(full?[t%60]:[])].map(n=>String(n).padStart(2,'0')).join(':')
}
function showTime(s){
 const late=Math.ceil((elapsed-s.due)/60)
 hud('clock','<strong>'+clockText(elapsed,true)+'</strong><br>'+clockText(s.due)+' まで'+(late>0&&!boarding?'<br><em>'+late+'分遅れ</em>':''))
}
function hazardAhead(){
 return events.find(e=>!e.done&&e.stopAt<list[next].z)
}
function inHornRange(){return !animal.done&&animal.z>=p&&animal.z-p<=10}
function holding(e){return e&&!e.done&&v===0&&(e.animal?inHornRange():p>=e.stopAt-3&&p<=e.stopAt+.1)}
function blowHorn(){
 if(step!==3||!running)return
 sounds.horn(index===4)
 if(inHornRange()&&!animal.run){
  if(v===0)stamps.earn('deer')
  animal.run=.001
 }
}
function emergency(){
 stamps.emergency()
 if(elapsed>=emergencyUntil)sounds.emergencyCall()
 emergencyUntil=elapsed+2.5
}
function trafficMessage(e,dt){
 if(!e)return ''
 const distance=e.stopAt-p
 if(holding(e)||e.run){
  notch=0
  if(e.animal){
   if(!e.run)return 'シカがいます！ 左上の汽笛を鳴らそう'
   e.run+=dt
   if(e.run<2.2)return 'シカが線路を離れています　そのまま停車'
  }else{
   e.wait+=dt
   if(e.wait<4)return '赤信号　停車中　あと '+Math.ceil(4-e.wait)+' 秒'
   stamps.earn('signal')
  }
  e.done=true;e.red=false;bell()
  return '進行できます'
 }
 if(distance<Math.max(360,v*v/1.5+80))return e.animal?'シカまで '+Math.ceil(e.z-p)+' m　10 m以内で汽笛':'赤信号　停止位置まで '+Math.ceil(distance)+' m'
 return ''
}
function stopGuide(distance,grade,limit){
 const target=Math.min(limit,Math.sqrt(Math.max(0,1.55*distance))*3.6)
 const remaining=distance<0?'通過 '+(-distance).toFixed(1):'残り '+distance.toFixed(distance<20?1:0)
 const resistance=.026+v*.0016+grade*9.81
 const brake=(v*v/(2*Math.max(.2,distance))-resistance)/.2
 const level=Math.max(1,Math.min(8,Math.round(brake)))
 let hint='目安 '+Math.round(target)+' km/h'
 if(distance<=3)hint='ここで停車　B'+(v>2?8:4)
 else if(v===0)hint='P1 で少し前へ'
 else if(brake>8||v*3.6>limit+1)hint='減速　B'+(brake>8?8:Math.max(4,level))
 else if(v*3.6>=target*.8||notch<0)hint=brake<.5?'N で惰行':'ブレーキ目安　B'+level
 return `<span class="guide${Math.abs(distance)<=3?' ok':''}">停止位置　${remaining} m<br><b>${hint}</b></span>`
}
function showLever(){
 if($('lever').getAttribute('aria-valuenow')===String(notch))return
 const label=notch>0?'P'+notch:notch<0?'B'+(-notch):'N'
 $('grip').style.top=(50-notch*(notch>0?10:6.25))+'%'
 $('grip').textContent=label
 $('lever').setAttribute('aria-valuenow',notch)
 $('lever').setAttribute('aria-valuetext',label)
}
function leverMove(e){
 if(!$('lever').hasPointerCapture(e.pointerId))return
 const r=$('lever').getBoundingClientRect(),fraction=1-2*(e.clientY-r.top)/r.height
 setNotch(Math.round(fraction*(fraction>0?5:8)))
}
$('lever').onpointerdown=e=>{
 if(e.isPrimary){$('lever').setPointerCapture(e.pointerId);leverMove(e)}
}
$('lever').onpointermove=leverMove
$('handle').querySelector('span:first-child').onclick=()=>input(1)
$('handle').querySelector('span:last-child').onclick=()=>input(-1)

// Inspection results are fictional. Sample only points actually crossed with the sensor on.
const trackTest=(()=>{
 const button=$('scan')
 let active,meters,last,points,result,until
 button.onclick=()=>{
  if(!running||index!==10||step!==3)return
  active=!active;last=p;until=0
  button.classList.toggle('on',active)
  update()
 }
 function reset(){
  active=false;meters=last=until=0;button.hidden=true;button.classList.remove('on')
  points=[430,2150,4150,6300,8900].map((z,i)=>({z,name:['鉄橋','第2区間','第3区間','トンネル','終点手前'][i],value:1+Math.floor(Math.random()*7)}))
 }
 function update(){
  if(index!==10)return
  button.hidden=false
  if(active&&p>last){
   meters+=p-last
   for(const pt of points)if(last<pt.z&&pt.z<=p){
    pt.checked=true
    result=pt.name+'　'+pt.value+' mm '+(pt.value>=6?'要確認':'正常')
    until=elapsed+4;bell()
   }
  }
  last=p
  const status=active?'点検中 '+points.filter(pt=>pt.checked).length+'/5':'点検開始'
  hud('scan',status+'<br><small>'+(elapsed<until?result:(meters/1000).toFixed(2)+' km 測定')+'</small>')
 }
 function report(){
  return '<h3>線路点検レポート　'+(meters/1000).toFixed(2)+' km</h3><small>レールのずれ（ゲーム用の模擬値）</small>'+
   points.map(pt=>`<div class="run">${pt.z} m　${pt.name}　<b>${pt.checked?pt.value+' mm　'+(pt.value>=6?'要確認':'正常'):'未測定'}</b></div>`).join('')
 }
 return {reset,update,report,get active(){return index===10&&active}}
})()
