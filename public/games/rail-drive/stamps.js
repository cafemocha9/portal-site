const stamps=(()=>{
 const items={
  photo:['空の写真家','1回の運転で気球・飛行船・UFOを撮影する','#1e769c','M4 14H10L12 10H20L22 14H28V28H4Z M21 21A5 5 0 1 1 11 21A5 5 0 1 1 21 21'],
  check:['安全確認','出庫前の確認を3つ終える','#1466c9','M16 8L26 12V19Q26 27 16 31Q6 27 6 19V12Z M11 19L15 23L22 15'],
  signal:['信号よし','赤信号で青になるまで待つ','#008066','M10 12Q10 7 16 7T22 12V23Q22 28 16 28T10 23Z M16 28V32 M14 13H18 M14 18H18 M14 23H18'],
  deer:['シカの友だち','シカの10 m以内で停車して汽笛を鳴らす','#ba5c21','M10 17L6 13V7M6 12L2 10M22 17L26 13V7M26 12L30 10M10 17Q16 13 22 17L21 26Q16 33 11 26Z M13 21H13.2M19 21H19.2M15 26H17'],
  coast:['エコ運転','制限速度を守って手動で合計100 m惰行する','#418329','M7 26Q1 12 26 8Q29 29 10 27M5 31L20 16M13 23V18'],
  precise:['ぴったり停車','手動で停止位置から50 cm以内に止める','#c13a55','M27 19A11 11 0 1 1 5 19A11 11 0 1 1 27 19M21 19A5 5 0 1 1 11 19A5 5 0 1 1 21 19M16 19L28 7'],
  time:['時間ぴったり','手動で制限速度を守り、目標時刻の前後10秒以内に到着する','#7053bb','M27 19A11 11 0 1 1 5 19A11 11 0 1 1 27 19M16 12V19L22 22'],
  safe:['やさしい運転','手動で速度超過も急ブレーキもなく駅に到着する','#bd417f','M16 30L5 19C-2 8 12 5 16 14C20 5 34 8 27 19Z'],
  goal:['終点まで完走','終着駅まで走りきる','#a46b00','M9 9H23V16Q23 24 16 24T9 16Z M9 12H4Q4 20 10 20 M23 12H28Q28 20 22 20 M16 24V30M10 30H22']
 }
 const keys=Object.keys(items),counts={},run=new Set(),queue=[]
 const button=document.getElementById('album'),toast=document.getElementById('reward')
 let until=0,assisted,fast,harsh,eco
 try{
  const saved=JSON.parse(localStorage.railStamps||'{}')
  for(const key of keys)if(Number.isSafeInteger(saved[key])&&saved[key]>0)counts[key]=saved[key]
 }catch{}
 function refresh(){
  button.textContent='★ スタンプ帳　'+Object.keys(counts).length+'/'+keys.length
 }
 refresh()
 function seal(key,locked=false){
  const [,,color,path]=items[key]
  return `<svg class="seal" aria-hidden="true" viewBox="0 0 50 50" style="color:${locked?'#97a8ba':color}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">
  <circle cx="25" cy="25" r="23"/><circle cx="25" cy="25" r="19.5" stroke-dasharray="1 3" stroke-width="1.5"/>
  <path transform="translate(9 6)" d="${path}"/></svg>`
 }
 button.onclick=()=>modal(`<h2 tabindex="-1" autofocus>${button.textContent}</h2>
 <p>同じスタンプは1回の運転で1個ずつ。手動のスタンプは、駅までの区間を運転補助なしで走ってみよう。</p>
 <div class="stampGrid">${keys.map(k=>`<div class="${counts[k]?'earned':''}">${seal(k,!counts[k])}<b>${items[k][0]}</b><small>${counts[k]?counts[k]+'個':'未獲得'}</small><p>${items[k][1]}</p></div>`).join('')}</div>
 <div class="row"><button class="primary" onclick="closePop()">閉じる</button></div>`)
 function earn(k){
  if(run.has(k))return
  run.add(k);queue.push(k)
  counts[k]=(counts[k]||0)+1
  try{localStorage.railStamps=JSON.stringify(counts)}catch{}
  refresh()
 }
 function segment(){assisted=fast=harsh=false}
 function reset(){
  segment();eco=until=0;queue.length=0;run.clear();toast.hidden=true
 }
 function drive(dt,limit){
  if(auto)assisted=true
  if(v*3.6>limit+1)fast=true
  if(notch<=-7&&v*3.6>=50)harsh=true
  if(!auto&&notch===0&&v*3.6<=limit&&eco<100){
   eco+=v*dt
   if(eco>=100)earn('coast')
  }
 }
 function arrival(record){
  if(!assisted&&!record.corrected){
   if(record.diff<=.5)earn('precise')
   if(!fast&&!harsh)earn('safe')
   if(!fast&&Math.abs(record.time-list[next].due)<=10)earn('time')
  }
  if(next===4)earn('goal')
 }
 function show(){
  if(elapsed<until)return
  if(!queue.length){toast.hidden=true;return}
  const k=queue.shift()
  toast.innerHTML=seal(k)+`<div><small>スタンプ獲得！</small><br><b>${items[k][0]}</b></div>`
  toast.hidden=false;until=elapsed+2.1
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   toast.firstChild.animate([{transform:'scale(1.55) rotate(-20deg)'},{transform:'scale(1) rotate(-7deg)'}],{duration:260})
 }
 function summary(){
  return `<h3>今回のスタンプ　${run.size}個</h3><div class="stampRow">${[...run].map(k=>`<span>${seal(k)}${items[k][0]}</span>`).join('')}</div>`
 }
 return {reset,segment,drive,arrival,earn,show,summary,emergency(){harsh=true}}
})()
