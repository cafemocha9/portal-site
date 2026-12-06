'use strict';
const $=id=>document.getElementById(id);
const D=Diner, KEY='wild-bun-diner-v1', fmt=n=>'¥'+n.toLocaleString('ja-JP');
let state,scene,cam,view='',active=false,near,muted=false,audio,last=0,elapsed=0,interval=0,cat=0,returnTo='',feedback='',drag=null;
const keys=new Set();
let cookingOrder=null,cookingIndex=0,cookingStation='',holdingBroom=false,lastSweep=-10;
let interviewStep=0,chosenRole=null;
function roster(){
  if(!state.staff.length)return '<p class="small">まだスタッフはいません。</p>';
  return state.staff.map((p,i)=>'<div class="card"><b>'+D.people[p.person]+'</b><p>'+
    (D.onShift(state,p)?(p.task==='rest'?(p.walker?.arrived?'休憩中':'休憩室へ移動中'):(p.walker?.arrived?'勤務中':'持ち場へ移動中')):'初出勤：'+p.startDay+'日目')+' ／ 担当：'+D.roles[p.role]+'</p><div class="catalog">'+
    D.roles.map((r,j)=>act(r,'assign-'+i+'-'+j,j===p.role)).join('')+'</div></div>').join('');
}
const appliances=D.kitchenStations.map(st=>st.id);
const stationName=id=>D.kitchenStations.find(st=>st.id===id)?.label||id;
function sweep(){
  if(!holdingBroom||view||!active||state.phase!=='open'||elapsed-lastSweep<.48)return;
  lastSweep=elapsed;
  if(Math.hypot(cam.x-5.35,cam.z-2.62)>1.8)return notice('客席の床の食べこぼしに近づいてください。');
  if(!state.dirty)return notice('床はきれいです。');
  state.dirty--;sound(310);save();notice('食べこぼしを掃き取りました。残り '+state.dirty+'か所');
}
function stopMeter(){
  if(view!=='timing'||!cookingOrder)return;
  if(D.finishCooking(state,cookingOrder,cookingIndex)){
    const item=D.menu[cookingOrder.done.at(-1)].name;
    sound(830);save();openView(cookingStation);notice(item+'が完成しました！');
  }else{
    sound(180);notice('黄色の範囲から外れました。次の往復でもう一度！');
  }
}
document.addEventListener('click',e=>{
  if(view!=='timing'||e.target.closest('#close'))return;
  e.preventDefault();e.stopPropagation();stopMeter();
},true);
window.addEventListener('keydown',e=>{
  if(active&&!view&&holdingBroom&&e.code==='Space'){e.preventDefault();if(!e.repeat)sweep();return}
  if(view==='timing'&&e.code==='Space'){e.preventDefault();if(!e.repeat)stopMeter()}
});
function saved(){try{const s=JSON.parse(localStorage.getItem(KEY));return s?.version===1&&s.name&&Array.isArray(s.orders)?s:null}catch{return null}}
function save(){if(state)try{localStorage.setItem(KEY,JSON.stringify(state))}catch{notice('ブラウザーに保存できません。')}}
function sound(hz=500){if(muted)return;try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.frequency.value=hz;g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.13);o.start();o.stop(audio.currentTime+.14)}catch{}}
function audioIcon(){document.querySelector('.sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(muted?'m16 9 6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')+'"/></svg>';document.querySelector('.sound').setAttribute('aria-pressed',String(!muted))}
audioIcon();document.querySelector('.sound').onclick=()=>{muted=!muted;audioIcon();sound()};
let toastTimer;
function notice(msg){if($('panel').open&&$('feedback')){$('feedback').textContent=msg;feedback=msg}else{$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2400)}}
const act=(label,id,disabled=false)=>'<button class="action" data-act="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const title=(en,ja)=>'<p class="kicker">'+en+'</p><h2>'+ja+'</h2>';
const person=g=>D.people[g.person]+' ・ '+D.traits[g.trait]+' ・ '+g.count+'名';
const list=g=>g.items.map(i=>D.menu[i].name).join('、');
function openView(v){keys.clear();drag=null;view=v;feedback='';if(!$('panel').open)$('panel').showModal();renderPanel()}
function closePanel(){if(active&&state.phase!=='open'){openView(state.phase);return}if(returnTo){const dest=returnTo;returnTo='';openView(dest);return}view='';$('panel').close();last=performance.now()}
function renderPanel(){
  const s=state;
  let h='';
  $('panel').classList.toggle('meeting',view==='meeting');
  $('close').hidden=['ending','closed'].includes(view);
  if(view==='name')h=title('OPEN YOUR DINER','店長の名前を決めよう')+'<form id="nameForm"><label>店長名<input id="owner" required maxlength="16" placeholder="名前を入力" autocomplete="off"></label>'+(saved()?'<p class="small">開店すると、以前の営業記録を上書きします。</p>':'')+'<button class="primary">1日目を始める</button></form>';
  if(view==='guide')h=title('FIELD GUIDE','遊び方')+'<p>1日の営業は約5分。120日目の閉店で、あなたの店の歩みを振り返ります。</p><h3>最初のお客様に提供するまで</h3><p>① レジで注文を受ける<br>② 倉庫で食材を厨房へ運ぶ<br>③ 注文に表示された設備へ行き、メーターの黄色で調理する<br>④ レジで完成した注文を渡す</p><p>最初の3日間は1組ずつ接客します。商品を渡すと次の組が来店します。</p><p class="small">WASD・矢印で移動、ドラッグ・左右キーで視点変更、Eで設備を操作。タッチ端末は左下の方向ボタンで移動できます。設備への近道は一時停止メニューから選べます。</p><p>オーブン横の清掃用具でほうきを持ち、食べこぼしの近くでスペースキーか「掃く」を押します。「働きたい」というお客様はレジ左手の面接室で採用できます。</p>'+act('メニュー全46品を見る','catalog');
  if(view==='catalog')h=title('DINER MENU','メニュー帳')+'<div class="catalog">'+D.categories.map((v,i)=>'<button class="action '+(cat===i?'selected':'')+'" data-act="cat-'+i+'">'+v+'</button>').join('')+'</div>'+D.menu.filter(m=>m.c===cat).map(m=>'<div class="row"><span>'+m.name+'<br><small>'+stationName(m.station)+'</small></span><b>'+fmt(m.price)+'</b></div>').join('');
  if(view==='pause')h=title('SHIFT PAUSED','営業を一時停止中')+'<p>店長 <b id="ownerText"></b>　｜　従業員 '+s.staff.length+'人</p><div class="actions">'+act('営業に戻る','close')+act('遊び方','guide')+act('メニュー帳','catalog')+'</div><h3>設備へ移動</h3><div class="catalog">'+scene.stations.map(st=>act(st.label,'go-'+st.id)).join('')+'</div><h3>営業記録</h3>'+act('保存してタイトルへ','home');
  if(view==='register'){
    const g=s.line[0];h=title('FRONT COUNTER','レジ・接客')+(g?'<div class="card"><b>'+person(g)+'</b><p>'+(g.foreign?'“Hello! I’d like to order.”<br>通訳メモ：':'「これをお願いします！」<br>')+list(g)+'</p>'+act(D.atRegister(s)?'注文を受ける':'お客様がレジに移動中','accept',!D.atRegister(s)||s.orders.length>=6)+'</div>':'<p>次のお客様をお待ちください。</p>')+'<h3>受け渡し</h3>'+ordersHtml('serve');
  }
  if(appliances.includes(view))h=title('KITCHEN STATION',stationName(view))+'<p class="small">倉庫から運んだ食材を使います。</p>'+ordersHtml('cook');
  if(view==='timing'){
    const item=D.menu[cookingOrder.items[cookingIndex]],part=D.portions(cookingOrder)[cookingIndex];
    h=title('GRILL TIMING',item.name)+'<p>針が黄色に入ったら、スペースキーか画面タップ！</p><div class="meterTrack"><span class="meterZone" style="left:'+D.yellow.start*100+'%;width:'+(D.yellow.end-D.yellow.start)*100+'%"></span><i id="needle" style="left:'+D.meterPosition(part.meter)*100+'%"></i></div><button class="primary">タイミングを合わせる</button>';
  }
  if(view==='storage')h=title('STOCK ROOM','倉庫・仕入れ')+'<p>所持金 <b>'+fmt(s.money)+'</b></p>'+act('食材を厨房へ運ぶ','retrieve')+'<p class="small">各食材を厨房に最大16個まで補充します。</p>'+D.ingredients.map((n,i)=>'<div class="row"><span>'+n+'<br><small>倉庫 '+s.store[i]+' ／ 厨房 '+s.prep[i]+'</small></span>'+act('6個 '+fmt(D.prices[i]*6),'buy-'+i,s.money<D.prices[i]*6)+'</div>').join('');
  if(view==='clean')h=title('CLEANING KIT','清掃用具')+'<p>床の食べこぼしは '+s.dirty+'か所です。ほうきを持ち、食べこぼしの近くでスペースキーか「掃く」を押してください。</p>'+act(holdingBroom?'ほうきを戻す':'ほうきを持つ','broom');
  if(view==='rest')h=title('STAFF LOUNGE','休憩室')+'<p>休憩中は営業時間も止まります。</p>'+act('立ち上がる','close')+'<h3>スタッフの担当変更</h3>'+roster();
  if(view==='interview'){
    const a=s.applicant,walking=!!a?.route?.length;
    h=title('TEAM','面接室')+(a?'<p>'+D.people[a.person]+(walking?'が面接室に向かっています。':'が向かいの椅子で待っています。')+'</p>'+act('席に着いて面接を始める','meet',walking):'<p>現在、面接を待っているお客様はいません。</p>')+'<h3>スタッフの担当変更</h3>'+roster();
  }
  if(view==='meeting'&&s.applicant){
    const p=s.applicant.person;
    h=title('INTERVIEW',D.people[p]);
    if(interviewStep<3)h+='<b>'+['自己紹介','得意なこと','苦手なこと'][interviewStep]+'</b><p>「'+D.profiles[p][interviewStep]+'」</p>'+act(['特技を聞く','苦手なことを聞く','採用を検討する'][interviewStep],'listen');
    else h+='<p>採用する場合は、初日の担当を選んでください。初出勤は'+(s.day+1)+'日目です。</p><div class="catalog">'+D.roles.map((r,i)=>act((chosenRole===i?'✓ ':'')+r,'role-'+i,chosenRole===i)).join('')+'</div><p class="small">採用費 ¥500 ／ 所持金 '+fmt(s.money)+'</p>'+act('採用する','hire',chosenRole===null||s.money<500||s.day>=120)+' '+act('見送る','decline');
  }
  if(view==='closed'||view==='ending'){const end=view==='ending';h=title(end?'THE LAST SHIFT':'SHIFT COMPLETE',end?'120日目、最後の閉店':'第'+s.day+'日　営業終了')+(end?'<p><b id="ownerText"></b>店長へ。森の街道に灯した小さな看板は、今では動物たちの待ち合わせ場所になりました。</p>':'')+'<div class="row">本日の売上<b>'+fmt(s.daily)+'</b></div><div class="row">本日のお客様<b>'+s.today+'名</b></div><div class="row">累計売上<b>'+fmt(s.sales)+'</b></div><div class="row">累計来客・従業員<b>'+s.served+'名 ／ '+s.staff.length+'名</b></div>'+(end?act('タイトルに戻る','home'):act('翌日の営業を始める','next'))}
  $('content').innerHTML=h+'<div id="feedback" role="status"></div>';if($('ownerText'))$('ownerText').textContent=s.name;$('feedback').textContent=feedback;
  if($('nameForm')){$('owner').focus();$('nameForm').onsubmit=e=>{e.preventDefault();const name=$('owner').value.trim();if(name)launch(D.fresh(name));else $('owner').focus()}}
}
function ordersHtml(mode){
  return state.orders.map(o=>{
    const rows=D.portions(o).map((part,i)=>{
      const item=D.menu[o.items[i]],equipment=stationName(item.station);
      let control;
      if(part.done)control='完成';
      else if(part.job>0)control='スタッフが調理中';
      else if(view===item.station)control=act(part.meter!=null?'調理を再開':'調理する','cook-'+o.id+'-'+i);
      else control=act(equipment+'へ','go-'+item.station);
      return '<div class="row"><span>'+item.name+(view===item.station&&!part.done?'<br><small>材料：'+item.recipe.map(k=>D.ingredients[k]).join('・')+'</small>':'')+'</span>'+control+'</div>';
    }).join('');
    const delivery=mode==='serve'?act('商品を渡す','serve-'+o.id,o.done.length!==o.items.length):'';
    return '<div class="card"><b>#'+o.id+'　'+D.people[o.person]+'</b><p>完成 '+o.done.length+'/'+o.items.length+'</p>'+rows+delivery+'</div>';
  }).join('')||'<p class="small">注文リストは空です。</p>';
}function launch(s){
  try{scene??=DinerScene($('world'))}catch(e){notice('3D描画を開始できません。ブラウザーのハードウェアアクセラレーションを有効にしてください。');console.error(e);return}
  holdingBroom=false;lastSweep=-10;state=s;active=true;cam={...scene.spawn,pitch:0};$('cover').hidden=true;$('game').hidden=false;returnTo='';if($('panel').open)$('panel').close();view='';last=performance.now();save();hud();if(s.phase!=='open')openView(s.phase);else notice('まずはレジで注文を受けましょう');sound(660)
}
function home(){save();active=false;view='';returnTo='';$('panel').close();$('game').hidden=true;$('cover').hidden=false;showResume()}
function showResume(){$('resume').hidden=!saved()}
showResume();$('start').onclick=()=>openView('name');$('guide').onclick=()=>openView('guide');$('resume').onclick=()=>{const s=saved();if(s)launch(s)};$('close').onclick=closePanel;$('panel').oncancel=e=>{e.preventDefault();closePanel()};
$('content').onclick=e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const [a,id,role]=b.dataset.act.split('-');sound();let msg='';const s=state,o=s?.orders.find(g=>g.id===Number(id));
  if(a==='close')return closePanel();if(a==='home')return home();
  if(['catalog','guide'].includes(a)){returnTo=view;return openView(a)}
  if(a==='cat')cat=Number(id);
  if(a==='go'){const st=scene.stations.find(v=>v.id===id);
    if(id==='interview'){cam.x=-6.55;cam.z=-1.38;cam.yaw=-Math.PI/2;cam.pitch=0;closePanel();return notice('正面の扉に近づき、開いたら面接室へお入りください。')}
    cam.x=st.x;cam.z=st.z;return openView(id)}
  if(a==='accept'){D.accept(s);msg='注文リストに追加しました。'}
  if(a==='retrieve')msg=D.retrieve(s)+'個の食材を厨房に運びました。';
  if(a==='buy'&&D.buy(s,Number(id)))msg='倉庫に6個入荷しました。';
  if(a==='cook'){
    const index=Number(role);
    if(o && D.menu[o.items[index]]?.station===view && (D.portions(o)[index].meter!=null||D.cook(s,o,view,index))){cookingOrder=o;cookingIndex=index;cookingStation=view;save();return openView('timing')}
    msg='材料が足りません。倉庫で補充してください。';
  }
  if(a==='serve'&&D.serve(s,o))msg=s.applicant?'提供完了！「ここで働きたいです」面接室に応募者がいます。':'ありがとうございました！';
  if(a==='broom'){holdingBroom=!holdingBroom;closePanel();hud();return notice(holdingBroom?'ほうきを持ちました。スペースキーで掃けます。':'ほうきを戻しました。')}
  if(a==='meet'&&s.applicant&&!s.applicant.route?.length){interviewStep=0;chosenRole=null;return openView('meeting')}
  if(a==='listen')interviewStep=Math.min(3,interviewStep+1);
  if(a==='role')chosenRole=Number(id);
  if(a==='assign'&&D.assign(s,Number(id),Number(role)))msg='担当を変更しました。';
  if(a==='hire'&&interviewStep===3){const reply=D.hire(s,chosenRole);if(reply){save();openView('interview');return notice('採用しました！ 初出勤は'+(s.day+1)+'日目です。「'+reply+'」')}}
  if(a==='decline'){const reply=D.finishInterview(s);save();openView('interview');return notice('今回は採用を見送りました。「'+reply+'」')}
  if(a==='next'){D.next(s);save();return closePanel()}
  if(active)save();feedback=msg;renderPanel();
};
function hud(){const s=state;near=scene.stations.filter(st=>(cam.x< -8.4)===(["rest","interview"].includes(st.id))).map(st=>({...st,d:Math.hypot(st.x-cam.x,st.z-cam.z)})).sort((a,b)=>a.d-b.d)[0];$('sweep').hidden=!holdingBroom;const t=Math.ceil(s.left);$('stats').innerHTML='<span>DAY '+s.day+'/120</span><span>'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'</span><span>'+fmt(s.money)+'</span>';$('use').textContent=(near.d<2.45?'E　':'近くの設備　')+near.label;$('use').disabled=near.d>=2.45;$('ticket').innerHTML='<b>注文リスト　'+s.orders.length+'</b>'+(s.orders.length?s.orders.map(o=>'#'+o.id+'　'+(D.menu[o.items[D.portions(o).findIndex(p=>!p.done)]]?.name||'受け渡し可')+'　'+o.done.length+'/'+o.items.length).join('<br>'):'レジ待ち '+s.line.length+'組')+(s.applicant?'<br>面接希望者がいます':'')}
function use(){if(active&&!view&&near?.d<2.45)openView(near.id)}
$('sweep').onclick=sweep;
$('use').onclick=use;$('pause').onclick=()=>openView('pause');
window.addEventListener('keydown',e=>{if(!active||e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(e.repeat&&['e','escape'].includes(k))return;if(view){return}if(k==='escape'){e.preventDefault();openView('pause');return}if(k==='e')use();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k)){e.preventDefault();keys.add(k)}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();drag=null;if(active&&state.phase==='open'){save();if(!view)openView('pause')}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();save();if(active&&state.phase==='open')openView('pause')}});
window.addEventListener('pagehide',save);
const canvas=$('world');canvas.onpointerdown=e=>{if(view)return;drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag||!active||view)return;cam.yaw+=(e.clientX-drag.x)*.006;cam.pitch=Math.max(-1,Math.min(.95,cam.pitch-(e.clientY-drag.y)*.005));drag={x:e.clientX,y:e.clientY}};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key)});
function frame(now){
  requestAnimationFrame(frame);if(!active){last=now;return}
  const dt=Math.min(.25,(now-last)/1000);last=now;
  if(['pause','rest','guide','catalog','closed','ending'].includes(view)||document.hidden)return;
  elapsed+=dt;interval+=dt;if(view!=='meeting')D.tick(state,dt);
  if(state.phase!=='open'){save();openView(state.phase);return}
  if(view==='timing'){
    const part=D.portions(cookingOrder)[cookingIndex];
    part.meter=(part.meter+dt*.8)%2;
    $('needle').style.left=D.meterPosition(part.meter)*100+'%';
  }
  if(!view){cam.yaw+=(Number(keys.has('arrowright'))-Number(keys.has('arrowleft')))*dt*1.8;
    const f=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),r=Number(keys.has('d'))-Number(keys.has('a')),step=dt*3.4/(Math.hypot(f,r)||1);
    const x=cam.x+(Math.sin(cam.yaw)*f+Math.cos(cam.yaw)*r)*step,z=cam.z+(-Math.cos(cam.yaw)*f+Math.sin(cam.yaw)*r)*step;
    const dx=x-cam.x,dz=z-cam.z,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
    for(let i=0;i<steps;i++){
      if(scene.canMove(cam.x+dx/steps,cam.z))cam.x+=dx/steps;
      if(scene.canMove(cam.x,cam.z+dz/steps))cam.z+=dz/steps;
    }
  }
  const meeting=view==='meeting';
  const camera=meeting?{x:-11.65,z:-.38,eyeHeight:1.37,yaw:innerWidth>650?.28:0,pitch:innerWidth>650?-.1:-.32}:cam;
  scene.frame({...camera,time:elapsed,parties:[...state.line,...state.orders,...state.seated,...(state.exiting||[])],
    candidate:state.applicant&&{...state.applicant,animal:D.animals[state.applicant.person]},
    workers:state.staff.filter(p=>D.onShift(state,p)).map(p=>({...p,animal:D.animals[p.person]})),dirty:state.dirty,broom:holdingBroom&&!meeting,swing:Math.sin(Math.PI*Math.min(1,(elapsed-lastSweep)/.48))});
  if(interval>.4){hud();if(view&&[...appliances,'register','clean','storage','interview'].includes(view)){const focus=document.activeElement?.dataset?.act;renderPanel();if(focus)document.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true})}interval=0}
  if(Math.floor(elapsed/5)!==Math.floor((elapsed-dt)/5))save();
}
requestAnimationFrame(frame);
