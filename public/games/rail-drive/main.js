const $=s=>document.getElementById(s)
const names=['新幹線','常磐線','山手線','つくばエクスプレス','汽車','オリジナル新幹線','貨物列車','モノレール','阪急']
const colors=['#165fb8','#099797','#80c424','#dd2543','#b23829','#8855ed','#194791','#11acc1','#691537']
const services=[['新幹線'],['普通','快速','特急'],['普通'],['普通','快速'],['普通'],['普通','快速','特急'],['貨物'],['普通','快速'],['普通','快速','特急']]
const routes=[
 [1200,5200,8400,14000,19500],[800,1800,3500,5300,8600],[600,1050,1580,2230,2670],
 [820,1660,2900,4960,7600],[670,1300,2360,3300,4590],[2000,5000,12000,24000,42000],
 [760,1520,2800,4320,6100],[650,1180,2060,2890,3880],[700,1400,2510,3700,5750],
 [30000,60000,110000,310000,350000],[1200,3000,5100,7400,9800]]
names.push('リニアモーターカー','ドクターイエロー')
colors.push('#006bda','#154597')
services.push(['超高速'],['線路点検'])
const freightStops=['中央貨物駅','川辺信号場','緑野物流センター','山の口信号場','海浜貨物港']
const stations=['青空中央','川辺','緑野','山の口','海浜ターミナル']
function trainTitle(){return names[index]+(index===0||index===6?'':'　'+service)}
const pop=$('pop')
let world,index,service,list,next,v,p,notch,auto,boarding,running=false,score,elapsed,voice=true,ctx,sounds,external=false,correction
let step=3,oncoming,departed
let weather=0,cabZoom=1,coasting=0,overLimit=false,alertTime=0
function rainfall(){
 const phase=elapsed%120
 return weather?[0,0,.32,1][weather]:Math.min(1,Math.max(0,Math.min((phase-22)/19,(104-phase)/20)))
}
function timetable(){
 return '<div class="timetable">'+list.map(s=>{
  const arrival=score.find(a=>a.name===s.name)
  const status=arrival?'着 '+clockText(arrival.time,true):!s.stop?(p>=s.z?'通過済':'通過'):s===list[next]?'次の停車駅':''
  return `<div class="${!arrival&&s===list[next]?'current':''}"><span>${s.name}</span><small>${status}</small><b>${s.stop?clockText(s.due):'―'}</b></div>`
 }).join('')+'</div>'
}
let usedAssist=false,historyRows=[]
try{
 const saved=JSON.parse(localStorage.railRuns||'[]')
 if(Array.isArray(saved))historyRows=saved.filter(r=>r&&services[r.train]?.[r.type]&&[r.time,r.precise,r.total,r.onTime,r.fix,r.period].every(Number.isFinite)).slice(0,10)
}catch{}
// Keep completion independent of the rolling ten-run history.
const cleared=new Set(historyRows.map(r=>r.train))
try{
 for(const i of JSON.parse(localStorage.railCleared||'[]'))if(Number.isInteger(i)&&names[i])cleared.add(i)
}catch{}
function storeCleared(){try{localStorage.railCleared=JSON.stringify([...cleared])}catch{}}
storeCleared()
const missing=()=>names.slice(0,9).filter((_,i)=>!cleared.has(i))
function available(i){return i<9||(!missing().length&&(i===9||cleared.has(9)))}
function saveRun(){
 const before=available(9)?10:9,locked=!available(before)
 cleared.add(index);storeCleared();cards()
 const record={train:index,type:services[index].indexOf(service),period,time:Date.now(),assist:usedAssist,
  coast:Math.round(coasting),total:score.length,onTime:score.filter(a=>a.late<=0).length,
  precise:score.filter(a=>!a.corrected&&a.diff<=.5).length,fix:score.filter(a=>a.corrected).length}
 historyRows.unshift(record);historyRows.length=Math.min(10,historyRows.length)
 try{localStorage.railRuns=JSON.stringify(historyRows)}catch{}
 return {...record,unlock:locked&&available(before)?names[before]:''}
}
function runStats(r){
 const awards=[]
 if(r.onTime===r.total)awards.push('定時運転')
 if(r.fix===0)awards.push('修正なし')
 if(!r.assist&&r.precise===r.total)awards.push('停車の達人')
 return `<div class="stats"><span>時間内 <b>${r.onTime}/${r.total}駅</b></span><span>50 cm以内 <b>${r.precise}/${r.total}駅</b></span><span>位置修正 <b>${r.fix}回</b></span></div>
 ${Number.isFinite(r.coast)?'惰行 '+r.coast+' m　':''}${awards.map(a=>'<small class="medal">★ '+a+'</small>').join('')}`
}
$('records').onclick=()=>{
 const rows=historyRows.map(r=>`<div class="run"><b>${names[r.train]}　${services[r.train][r.type]}</b><br>
 <small>${new Date(r.time).toLocaleDateString('ja-JP')}　${periods[r.period]?.[0]||''}　${r.assist?'運転補助あり':'手動運転'}</small><br>${runStats(r)}</div>`).join('')
 modal(`<h2>運転記録</h2>${rows||'<p>終着駅まで走ると、ここに直近10回の運転記録が残ります。停止位置のずれを50 cm以内に収めてみましょう。</p>'}
 <div class="row"><button class="danger" onclick="confirmErase(false)">データを消す</button><button onclick="closePop()">閉じる</button></div>`)
}
function confirmErase(final){
 const cancel='<button autofocus id="keep">キャンセル</button>'
 const erase='<button id="erase" class="danger">消す</button>'
 modal(`<h2>${final?'本当に消しますか?':'データを消しますか?'}</h2>
 <p>このブラウザの運転記録、完走した車両、スタンプ、フォトラリーの写真、画質・放送・車体色の設定をすべて消します。</p>
 <p>リニアとドクターイエローも未解放に戻ります。消したデータは元に戻せません。</p>
 <div class="row">${final?cancel+erase:erase+cancel}</div>`)
 pop.scrollTop=0
 $('keep').onclick=closePop
 $('keep').focus()
 $('erase').onclick=()=>{
  if(!final){confirmErase(true);return}
  try{
   const keys=['railRuns','railCleared','railStamps','railQuality','railVoice','trainColor',...Array.from({length:12},(_,i)=>'railPhoto'+i)]
   for(const key of keys)localStorage.removeItem(key)
  }catch{
   modal('<h2>保存データを消せませんでした</h2><p>ブラウザの保存設定を確認してください。</p><button onclick="closePop()">閉じる</button>')
   return
  }
  location.reload()
 }
}
let quality='standard'
try{if(['light','high'].includes(localStorage.railQuality))quality=localStorage.railQuality}catch{}
function setQuality(value){
 quality=value
 $('quality').value=value
 for(const b of pop.querySelectorAll('[data-quality]')){
  b.classList.toggle('on',b.dataset.quality===value)
  b.setAttribute('aria-pressed',b.dataset.quality===value)
 }
 try{localStorage.railQuality=quality}catch{}
 world?.resize()
 if(world&&step<3&&!$('game').hidden)inspection()
}
$('quality').onchange=e=>setQuality(e.target.value)
setQuality(quality)
// Keep stable HUD nodes intact between frames.
function hud(id,html){
 const el=$(id)
 if(el.lastHUD!==html){el.innerHTML=html;el.lastHUD=html}
}
let speaker='Haruka'
try{if(localStorage.railVoice==='Ichiro')speaker='Ichiro'}catch{}
function chooseSpeaker(name){
 speaker=name
 try{localStorage.railVoice=name}catch{}
 for(const b of document.querySelectorAll('[data-speaker]')){
  b.classList.toggle('on',b.dataset.speaker===name)
  b.setAttribute('aria-pressed',b.dataset.speaker===name)
 }
 audio()
 if(voice)sounds.announce(name,index===6?'f0':'0','次は、'+list[0].name+'です')
}
function nextStationCall(){
 const key=index===6?'f'+next:service==='快速'&&next===2?'rapid':String(next)
 const text='次は、'+(next===4?'終点、':'')+list[next].name+'です。'+(key==='rapid'?'各駅停車は、お乗り換えです。':'')
 sounds.announce(speaker,key,text)
}
try{colors[5]=localStorage.trainColor||colors[5]}catch{}
function audio(){
 if(!ctx){
  ctx=new AudioContext()
  sounds=railwayAudio(ctx)
  window.speechSynthesis?.getVoices()
 }
 ctx.resume()
 sounds.mute(!voice)
}
function bell(){sounds?.bell()}
function soundIcon(){
 sounds?.mute(!voice||pop.open)
 $('sound').innerHTML=`<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="${voice?'M15 8Q19 12 15 16M18 5Q25 12 18 19':'M16 9L22 15M16 15L22 9'}"/></svg>`
 $('sound').title=voice?'音をオフ':'音をオン'
}
$('sound').onclick=()=>{voice=!voice;soundIcon();if(voice){audio();bell()}}
soundIcon()
function cards(){
 $('cards').innerHTML=names.map((n,i)=>{
  const locked=!available(i)
  const label=locked?(i===9?'🔒 完走 '+(9-missing().length)+'/9':'🔒 リニア完走で解放'):cleared.has(i)?'✓ 完走':i>=9?'運転できます':''
  return `<button class="card ${locked?'locked':''}" onclick="selectTrain(${i})">${artwork(i,colors[i])}${label?'<small>'+label+'</small>':''}<div class="foot"><i style="background:${colors[i]}"></i>${n}<span>›</span></div></button>`}).join('')
}
cards()
function modal(html){pop.innerHTML=html;if(!pop.open)pop.showModal()}
function closePop(){pop.close()}
pop.addEventListener('close',()=>{if($('game').hidden)sounds?.stopBroadcast()})
function guide(){
 modal(`<h2>遊び方</h2><p>出庫前に光っている確認ボタンを順番に押します。確認後に手動または運転補助で出発できます。警笛は H キーです。</p>
 <p>右下のレバーを上に押すと加速、下に引くとブレーキ。中央で惰行します。時速50 km以上でB7・B8に入れると急ブレーキの音声が流れます。シカがいたら10 m以内で左上の汽笛を鳴らしてください。</p>
 <p><b>↑ 加速 ／ ↓ 減速</b>　押すたびに段数を変更。P は加速、B はブレーキです。<br><b>スペース</b>　惰行<br><b>A</b>　運転補助の切替<br><b>V</b>　運転席・車外・後方運転席・俯瞰・街の切替<br><b>C</b>　街と運転席を切り替え<br><b>Esc</b>　一時停止</p>
 <p>停車ガイドの B はブレーキ段数の目安です。停止目標の前後3 m以内で停車すると乗降が始まります。50 cm以内なら「ぴったり」です。運転補助をオンにすると発車から停車まで自動で運転します。</p>
 <p>遠くの景色まで楽しむなら「高画質」、動きが重いときは「軽量画質」を選んでください。一時停止画面でも変更できます。</p>
 <div class="row"><button class="primary" onclick="closePop()">閉じる</button></div>`)
}
$('help').onclick=guide
function selectTrain(i,j=0){
 if(!available(i)){
  modal(`<h2>${names[i]}</h2>${artwork(i,colors[i])}<p>${i===9?'9車種でそれぞれ終点まで運転すると、最高時速1,200 kmのリニアが使えます。種別は自由で、運転補助も使えます。':'リニアモーターカーで終点まで運転すると、線路の点検に挑戦できます。'}</p>
  ${missing().length?'<div class="summary">未完走の車両<br>'+missing().join('、')+'</div>':''}
  <div class="row"><button onclick="closePop()">戻る</button></div>`)
  return
 }
 index=i;service=services[i][j]
 list=routes[i].map((z,k)=>({z,name:(i===6?freightStops:stations)[k],big:i===9||k===0||k===4,medium:k===2,stop:i>=9||k===0||k===4||service==='普通'||service==='新幹線'||((service==='快速'||i===6)&&k===2)}))
 modal(`<h2>${names[i]}</h2><div id="preview">${artwork(i,colors[i])}</div>
 ${services[i].length>1?'<div class="row">'+services[i].map((n,k)=>`<button class="${j===k?'on':''}" onclick="selectTrain(${i},${k})">${n}</button>`).join('')+'</div>':''}
 <p><b>${service}　${[0,1].includes(i)?'グリーン車付き':i===5?'展望車付き':i===4?'蒸気機関車':i===6?'コンテナ輸送':i===7?'高架モノレール':i===10?'検測車':i===9?'磁気浮上式':i===8?'マルーンの車体':'各車両 普通車'}</b>　全長 ${routes[i][4]/1000} km</p>
 ${i===9?'<div class="summary">最高 1,200 km/h　全5駅が巨大ターミナル<br>駅間 30 → 50 → 200 → 40 km</div>':i===10?'<div class="summary">出庫確認後に「点検開始」を押して全線を測定しよう。5か所の検測結果は終点で確認できます。</div>':''}
 <p>停車駅（架空コース）<br>${list.filter(s=>s.stop).map(s=>s.name).join(' → ')}</p>
 <b>出発する時間帯</b><div class="row" id="periods">${periods.map(([name,h],k)=>`<button class="${k===period?'on':''}" onclick="period=${k};document.querySelectorAll('#periods button').forEach((b,i)=>b.classList.toggle('on',i===period))">${name}<br>${h}:00</button>`).join('')}</div>
 <b>天気</b><div class="row" id="weather">${['自動変化','晴れ','曇り','雨'].map((w,k)=>`<button class="${weather===k?'on':''}" onclick="weather=${k};selectWeather()">${w}</button>`).join('')}</div>
 <b>車内放送</b>　<small>${voice?'選ぶと試聴できます':'消音中'}</small>
 <div class="row">${['Haruka','Ichiro'].map((name,k)=>`<button data-speaker="${name}" aria-pressed="${speaker===name}" class="${speaker===name?'on':''}" onclick="chooseSpeaker('${name}')">${voice?'▶ ':''}${k?'いちろう':'はるか'}</button>`).join('')}</div>
 ${i===5?'<label>車体ライン色　<input type="color" id="paint" value="'+colors[5]+'"></label>':''}
 <div class="row"><button onclick="closePop()">戻る</button><button class="primary" onclick="start()">運転開始</button></div>`)
 if(i===5)$('paint').oninput=e=>{colors[5]=e.target.value;try{localStorage.trainColor=colors[5]}catch{}$('preview').innerHTML=artwork(5,colors[5]);cards()}
}
function selectWeather(){
 document.querySelectorAll('#weather button').forEach((b,i)=>b.classList.toggle('on',i===weather))
}
const checks=[...document.querySelectorAll('#steps button')]
function inspection(){
 const checking=step<3
 $('inspection').hidden=!checking
 $('horn').hidden=checking;$('warning').hidden=true;$('horn').classList.remove('alert')
 $('panel').hidden=$('message').hidden=$('view').hidden=checking
 $('cab').hidden=step===2
 $('rain').style.opacity=0;$('blade').hidden=true
 if(!checking)return
 hud('route','<strong>車両基地　出庫前確認</strong><br>'+trainTitle())
 $('checkTitle').textContent=(step+1)+' / 3　'+['前方を指さして、安全を確認','出発信号は青。進行を確認',index===4?'蒸気機関車はパンタグラフなし':index===9?'左右のガイドウェイを確認':index===7?'車体下の走行桁を確認':'屋根のパンタグラフが上がっていることを確認'][step]
 checks.forEach((b,i)=>{
  b.disabled=i!==step;b.classList.toggle('done',i<step)
  b.textContent=(i<step?'✓ ':'')+['指さし確認','信号確認',index===9?'浮上確認':index===7?'走行桁確認':'パンタグラフ確認'][i]
 })
 $('finger').toggleAttribute('hidden',step===2)
 $('finger').animate([{transform:'translateY(30%) rotate(4deg)'},{transform:'rotate(-18deg)'}],{duration:420})
 world.render(0,null,rainfall(),true,false,null,step)
}
function check(i){
 if(!running||step!==i||step>=3)return
 sounds.confirm(step,['前方よし','出発信号、進行',index===4?'パンタグラフなし、よし':index===9?'浮上装置、よし':index===7?'走行げた、よし':'パンタグラフ上昇、よし'][step])
 step++;inspection()
 if(step===3){stamps.earn('check');tick(0)}
}
checks.forEach((b,i)=>b.onclick=()=>check(i))
addEventListener('resize',()=>{if(step<3&&!$('game').hidden)inspection()})
function start(){
 if(!available(index))return
 audio()
 sounds.stopBroadcast()
 prepareRoute()
 try{world??=createWorld();world.reset(list,index,colors[index])}catch(e){console.error(e);modal('<h2>3D描画を開始できません</h2><p>WebGLが有効なブラウザで開いてください。</p><button onclick="closePop()">戻る</button>');return}
 closePop();$('home').hidden=true;$('game').hidden=false
 next=v=p=notch=elapsed=0;auto=external=correction=false;boarding=null;score=[];running=true
 step=0;oncoming=350;departed=false;usedAssist=false
 coasting=alertTime=0;overLimit=false;cabZoom=1
 stamps.reset();trackTest.reset();rally.reset();showTime(list[0])
 sounds.update(0,0,0,index===4,350,0,false)
 updateAssist();inspection();bell()
}
function stop(){
 running=false;sounds?.mute(true)
}
function home(){
 stop();closePop();$('home').hidden=false;$('game').hidden=true
}
function resume(){closePop();running=true;audio()}
function pause(){
 if(!running)return
 stop();modal(`<h2>一時停止</h2><p>${trainTitle()}<br>走行距離　${(p/1000).toFixed(2)} km　惰行 ${Math.round(coasting)} m</p>
 <b>時刻表　到着目標</b>${timetable()}
 <div class="row"><button onclick="world.photo()">景色を保存</button><button id="zoom" onclick="cabZoom=cabZoom===1?1.6:1;this.textContent='運転席 '+cabZoom+'倍'">運転席 ${cabZoom}倍</button></div>
 <b>画質</b><div class="row">${Array.from($('quality').options,o=>`<button data-quality="${o.value}" class="${o.selected?'on':''}" aria-pressed="${o.selected}" onclick="setQuality(this.dataset.quality)">${o.text}</button>`).join('')}</div>
 <div class="row"><button id="mute">${voice?'音をオフ':'音をオン'}</button><button onclick="home()">車両選択へ</button></div>
 <div class="row"><button class="primary" onclick="resume()">運転を再開</button></div>`)
 $('mute').onclick=()=>{voice=!voice;soundIcon();$('mute').textContent=voice?'音をオフ':'音をオン'}
}
$('pause').onclick=pause
pop.oncancel=e=>{if(!$('game').hidden){e.preventDefault();if(next<5)resume();else home()}}
function finish(){
 stop()
 const r=saveRun()
 modal(`<h2 tabindex="-1" autofocus>終着駅に到着！</h2><p>${trainTitle()}　${(p/1000).toFixed(2)} km　${r.assist?'運転補助あり':'手動運転'}</p>
 ${r.unlock?'<div class="unlock">★ '+r.unlock+'が使えるようになりました！</div>':''}
 ${index===10?trackTest.report():''}
 <div class="summary"><strong>${r.precise===r.total?'★ 全駅ぴったり！':'今回の運転記録'}</strong><br>${runStats(r)}</div>
 ${stamps.summary()}
 ${rally.summary()}
 ${score.map(a=>`<div class="run"><b>${a.name}</b>　${clockText(a.time,true)}　${a.late>0?a.late+'秒遅れ':'時間内'}<br>${a.corrected?'位置修正':a.diff.toFixed(2)+' m　'+(a.diff<=.5?'★ ぴったり！':'停車成功')}</div>`).join('')}<div class="row"><button onclick="home()">車両選択へ</button><button class="primary" onclick="start()">もう一度</button></div>`)
}
function updateAssist(){
 $('assist').classList.toggle('on',auto);$('assist').textContent='運転補助 '+(auto?'ON':'OFF')
}
$('assist').onclick=()=>{if(step<3||!running)return;auto=!auto;notch=0;updateAssist()}
function changeView(mode){
 if(step!==3||boarding)return
 viewMode=mode;external=[1,3,4,5].includes(mode)
}
$('whaleView').onclick=()=>changeView(viewMode===5?0:5)
$('view').onclick=()=>changeView(viewMode===5?0:(viewMode+1)%5)
$('horn').onclick=()=>blowHorn()
function setNotch(n){
 if(!running||boarding||step<3)return
 if(n<=-7&&notch>-7&&v*3.6>=50)emergency()
 auto=false;updateAssist();notch=Math.max(-8,Math.min(5,n));showLever()
}
function input(n){setNotch(n===0?0:notch+n)}
addEventListener('keydown',e=>{
 if(!running)return
 if(['ArrowUp','ArrowDown','Space','KeyA','Escape'].includes(e.code))e.preventDefault()
 if(e.code==='Escape'){pause();return}
 if(step<3){
  if(e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)check(step)}
  return
 }
 if(e.code==='KeyH'&&!e.repeat)$('horn').click()
 if(e.code==='KeyF'&&!e.repeat)rally.snap()
 if(e.code==='KeyA'&&!e.repeat)$('assist').click()
 if(e.code==='KeyV'&&!e.repeat)$('view').click()
 if(e.code==='KeyC'&&!e.repeat)changeView(viewMode===4?0:4)
 if(e.code==='Space')input(0)
 if(e.code==='ArrowUp')input(1)
 if(e.code==='ArrowDown')input(-1)
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function tick(dt){
 if(step<3)return
 elapsed+=dt
 let s=list[next],dist=s.z-p,msg='',max=topSpeed()
 let limit=speedLimit(p)
 const event=hazardAhead()
 if(announceAt&&elapsed>=announceAt&&v>0&&sounds.readyForPA()){
  nextStationCall();announceAt=0
 }
 const grade=world.grade(p)
 let brake=v*v/1.6+v
 if(boarding){
  const cue=boarding.end?.9:2.45
  if(boarding.time<cue&&boarding.time+dt>=cue){
   if(!boarding.end)sounds.departure(next)
   else if(index!==6&&index!==10)sounds.announce(speaker,'thanks','ご乗車ありがとうございました。')
  }
  if(index!==10&&boarding.time<6.04&&boarding.time+dt>=6.04)sounds.door(true)
  boarding.time+=dt;msg=boarding.time<.5?'ドアが開きます':boarding.time>6.45?'ドアが閉まります':boarding.end?'終点です　ご乗車ありがとうございました':boarding.time<2.9&&!boarding.first?'降車中':'乗車中'
  if(index===10)msg='検測データを確認中　'+s.name
  if(index===6)msg=boarding.end?'コンテナを降ろしています':'コンテナを積み込んでいます'
  if(!boarding.end)msg+='　発車可能まで '+Math.ceil(7-boarding.time)+' 秒'
  if(boarding.time>=7){
   boarding=null;$('cab').hidden=false
   do{next++}while(next<5&&!list[next].stop)
   if(next===5){finish();return}
   stamps.segment()
   s=list[next];dist=s.z-p;msg='発車できます';announceAt=elapsed+.85
  }
 }else{
  let acc=notch>0?notch*.25:notch*.2
  let resist=.026+v*.0016+grade*9.81
  if(auto){
   usedAssist=true
   let target=targetSpeed(p,event?event.stopAt-p:dist)
   acc=Math.min(1.25,Math.max(-1.6,(target-v)*2.3+resist))
   notch=Math.round(acc/(acc>0?.25:.2))
  }
  // Follow the stopping curve even on gradients once automatic protection engages.
  if(event?.protect&&!auto&&notch>=-5){
   acc=resist
   notch=-5
  }
  if(holding(event)){acc=0;notch=0}
  v=v===0&&notch<=0?0:Math.max(0,Math.min(max/3.6,v+(acc-resist)*dt))
  if(event){
   const cap=Math.sqrt(Math.max(0,2*(event.stopAt-p)))
   if(v>cap){v=cap;notch=-5;event.protect=true}
   if(event.stopAt-p<.04||v<.08&&event.stopAt-p<1)v=0
  }
  if(v<.01&&acc<=0)v=0
  stamps.drive(dt,limit)
  if(!auto&&notch===0)coasting+=v*dt
  p+=v*dt;dist=s.z-p
  if(dist< -3){
   p=s.z;v=0;dist=0;notch=0;auto=false;correction=true;updateAssist()
   msg='停止位置を通過しました。位置を修正します'
   stop();modal('<h2>停止位置を通過しました</h2><p>停止位置に戻りました。次は早めにブレーキをかけてみましょう。</p><div class="row"><button class="primary" onclick="resume()">乗降を開始</button></div>')
  }else if(Math.abs(dist)<=3&&v<.08){
   score.push({name:s.name,diff:Math.abs(dist),corrected:correction,time:elapsed,late:Math.ceil(elapsed-s.due)});correction=false
   stamps.arrival(score[score.length-1])
   boarding={time:0,first:next===0,end:next===4};notch=v=0;bell();if(index!==10)sounds.door(false);$('cab').hidden=true;msg='停車　'+s.name
  }else{
   let pass=list.find(a=>!a.stop&&Math.abs(a.z-p)<80)
   msg=auto?'自動運転中　手動操作で解除':v===0?'レバーを上に押して発車':dist<brake?'ブレーキをかけてください':v*3.6>limit+1?'制限速度を超えています':dist<brake+65?'まもなく停車　減速の準備':p<340?'車両基地から出庫中':grade>.008?'上り坂':grade<-.008?'下り坂':'走行中'
   if(pass)msg=pass.name+'　通過'
  }
 }
 const rain=rainfall()
 if(!auto&&v*3.6>limit+1&&!overLimit){
  overLimit=true
  if(elapsed>=alertTime){sounds.speedAlert();alertTime=elapsed+5}
 }
 if(auto||v*3.6<=limit)overLimit=false
 const cabPosition=viewMode===2?p-90-(index===4?13:index===0||index===5||index>=9?8:0):p
 const inside=world.tunnel(cabPosition)||world.covered(cabPosition)
 if(viewMode===5&&!world.whaleNear(p))changeView(0)
 $('view').hidden=!!boarding;hud('view',['車外へ','後方運転席へ','俯瞰へ','街を見る','前方運転席へ','前方運転席へ'][viewMode])
 if(!boarding)msg=trafficMessage(event,dt)||msg
 if(p<12)msg=v>0?'青空車両基地　2番線から出庫中':'2番線　レバーを上に押して出庫'
 if(!boarding&&!event&&!auto&&dist<Math.max(120,brake+45))msg=stopGuide(dist,grade,limit)
 $('horn').classList.toggle('alert',inHornRange()&&!animal.run)
 $('warning').hidden=elapsed>=emergencyUntil
 stamps.show();trackTest.update();showTime(s);showLever()
 $('cab').hidden=!!boarding||external
 $('rain').hidden=!!boarding||inside||rain<=.4
 $('rain').style.opacity=(rain*.65).toFixed(2);$('blade').hidden=inside||rain<.45
 const sig=signals.find(a=>a.z>p)
 const indication=sig?`<small class="${sig.red?'red':''}">● ${sig.red?'停止':'進行'} ${Math.ceil(sig.z-p)} m</small>`:''
 hud('route',`<strong>${boarding?'停車中　':'次は'}${s.name}</strong>　${Math.max(0,dist).toFixed(0)} m<br>${viewMode===2&&!boarding?'後方運転席':trainTitle()}　${rain>.55?'雨':rain>.1?'曇り':'晴れ'}　${indication}`)
 hud('message',msg)
 const slope=Math.round(grade*1000)
 $('speed').classList.toggle('over',overLimit)
 hud('speed',`<strong>${Math.round(v*3.6)}</strong> km/h　${notch>0?'P'+notch:notch<0?'B'+(-notch):'N'}<br>制限 ${limit} km/h <small>${slope>0?'↗':slope<0?'↘':'→'}${Math.abs(slope)}‰</small>`)
 const done=Math.min(100,100*p/list[4].z).toFixed(1)
 if($('progress').value!==Number(done))$('progress').value=done
 if(v>0&&!departed){
  departed=true
  sounds.departure(-1)
  announceAt=elapsed+3.5
 }
 if(departed){
  oncoming-=dt*(p<340?14:Math.min(44,max/4))
  if(oncoming<p-310)oncoming=p+680
 }
 sounds.update(p,v,notch,index===4,oncoming-p,rain>.4?rain:0,inside)
 rally.update()
 world.render(p,boarding,rain,!external,external,oncoming)
 sounds.concert(world.concert,elapsed)
}
let prev=performance.now()
function frame(t){
 if(quality==='light'&&running&&step===3&&t-prev<32){requestAnimationFrame(frame);return}
 let dt=Math.min(.1,(t-prev)/1000);prev=t
 if(running)tick(dt)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
