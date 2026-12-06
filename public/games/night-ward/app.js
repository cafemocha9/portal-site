import {atRoom,walkTo,walkingSpeeds,species,drawArrival} from './patient-walk.js';
const $=id=>document.getElementById(id),dialog=$('dialog'),panel=$('panel');
const cases=[
 ['熱っぽくて、待合室でも寒気がします。','体温計','体温が高く、のどが赤くなっている。','発熱','冷却パック'],
 ['足をひねってから、歩くと痛むんです。','検査ライト','足首に腫れがあり、動かすと痛みが出る。','捻挫','固定バンド'],
 ['水を飲む暇もなく働いて、ふらふらします。','聴診器','脈が速く、口の中が乾いている。','脱水','補液セット'],
 ['昨日から腕がかゆくて眠れません。','検査ライト','皮膚の表面に赤い発疹が広がっている。','皮膚炎','保護クリーム'],
 ['紙箱で前足を切ってしまいました。','検査ライト','浅い切り傷があり、周囲に出血の跡がある。','切り傷','滅菌ガーゼ'],
 ['雨にぬれてから、ずっと体が震えています。','体温計','毛がぬれていて体温が低く、寒さで小刻みに震えている。','冷えによる体温低下','保温ブランケット'],
 ['歩くたびに足の裏がちくっとします。','検査ライト','肉球の表面に細い木のとげが見える。','肉球のとげ','滅菌ピンセット'],
 ['砂ぼこりが舞ってから、片目がごろごろします。','検査ライト','涙が多く、まぶたの内側に細かい砂粒が見える。','目に入った砂','洗眼セット'],
 ['爪を引っかけてから、毛布に触ると痛いです。','検査ライト','爪の先端が欠け、鋭い縁が周囲の毛に引っ掛かっている。','爪先の欠け','爪保護キャップ'],
 ['長い道を歩いてきたら、足裏がひりひりして……。','検査ライト','肉球の表面が広く擦れている。とげや切り傷は見当たらない。','肉球の擦れ','肉球保護パッド'],
 ['気になって、治りかけの傷を何度もなめてしまいます。','検査ライト','手当て済みの傷の周りに、繰り返しなめた跡がある。','傷口のなめ壊し','保護カラー']
];
const secrets=['当直ノートの最初のページ。「夜明け前、二階の空室から鳴るベルには出ないこと」','古い入院台帳に、今日来た患者と同じ筆跡がある。日付は三十年前だ。','消灯後の録音にトラの声が残っていた。「また、先生が思い出しかけている」','手術室の鏡に、白衣を着た自分の背中と、もう一人の影が映っていた。','封印された退院票には、歴代の当直医たちの名前が患者として並んでいる。','最後のカルテの患者欄には、あなたの署名があった。退院予定日は空白だった。'];
const saveKey='nightward.shift.1',optKey='nightward.options.1';
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
let opt={sound:false,sensitivity:1,...read(optKey)},g=null,world=null,loading=false,audio,hum,canClose=true,playing=false,lastHud='',endingTimer;
function save(){try{if(g&&g.life>0)localStorage.setItem(saveKey,JSON.stringify(g));else localStorage.removeItem(saveKey)}catch{}refreshResume()}
function refreshResume(){$('resume').hidden=!read(saveKey)?.life}
function storeOpt(){try{localStorage.setItem(optKey,JSON.stringify(opt))}catch{}}
const svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
function soundIcon(){$('sound').innerHTML=svg('<path d="M3 9h4l5-4v14l-5-4H3z"/>'+(opt.sound?'<path d="M15 8q5 4 0 8m3-11q8 7 0 14"/>':'<path d="m16 9 5 6m0-6-5 6"/>'));$('sound').setAttribute('aria-pressed',String(opt.sound))}
function sound(){if(opt.sound){try{audio??=new AudioContext();audio.resume();if(!hum){hum=audio.createOscillator();const gain=audio.createGain();gain.gain.value=.019;hum.frequency.value=54;hum.connect(gain).connect(audio.destination);hum.start()}}catch{}}else if(hum){hum.stop();hum=null}soundIcon();storeOpt()}
$('sound').onclick=()=>{opt.sound=!opt.sound;sound()};soundIcon();$('settings').innerHTML=svg('<path d="m9 3 1-1h4l1 3 3 1 2 1 1 4-2 2v2l1 2-3 3-3-1-2 2-4-1-1-3-3-1-1-4 2-2V8L5 6l3-1z"/><circle cx="12" cy="12" r="3"/>');
function modal(title,body='',closable=true){world?.setActive(false);canClose=closable;$('close').hidden=!closable;panel.replaceChildren();const h=document.createElement('h2');h.textContent=title;panel.append(h);if(body){const p=document.createElement('p');p.textContent=body;panel.append(p)}if(!dialog.open)dialog.showModal()}
function action(text,fn,primary=false){const b=document.createElement('button');b.className='action'+(primary?' primary':'');b.textContent=text;b.onclick=fn;panel.append(b);return b}
function close(){if(dialog.open)dialog.close();if(playing)world?.setActive(true)}
$('close').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();if(canClose)close()});
function settings(){modal('設定');action('環境音　'+(opt.sound?'オン':'オフ'),()=>{opt.sound=!opt.sound;sound();settings()});const l=document.createElement('label');l.textContent='視点の感度';const s=document.createElement('select');for(const [v,t] of [[.65,'ゆっくり'],[1,'標準'],[1.5,'速い']])s.add(new Option(t,v,false,+opt.sensitivity===v));s.onchange=()=>{opt.sensitivity=+s.value;storeOpt()};l.append(s);panel.append(l);action('戻る',playing?pause:close)}
$('settings').onclick=settings;
function guide(){modal('当直の手引き');panel.insertAdjacentHTML('beforeend','<ol><li>出入口から来た患者が待合室に座ったら、受付または待合室で呼び出します。受付で話を聞き、カルテを開きます。</li><li>倉庫では指示された棚まで歩いて器具を取り、診察室で所見を確認して診断します。</li><li>治療用品を倉庫から運び、治療室で処置します。10日ごとの手術と入院は2階です。</li><li>患者が倒れるとライフが1減ります。10日目からは異変患者も来院します。受付で鎮静銃を装備し、照準を合わせてクリック・Fキー・発射ボタンで撃退します。3日目から、トラの売店で毎日ひとつ物資がもらえます。</li></ol><p>WASDで移動、ドラッグまたはマウスで視点操作。左右の矢印キーでも旋回できます。Eで調べる、Pで一時停止。タッチ操作では画面の矢印で移動します。</p>');action('閉じる',close,true)}
$('guide').onclick=guide;
const pick=n=>Math.floor(Math.random()*n);
function newCase(){g.walk=atRoom('出入口');g.kind=g.day%10===0&&g.slot===0?'surgery':g.day>=10&&(g.day===10||Math.random()<.22)?'anomaly':g.day>1&&Math.random()<.17?(Math.random()<.5?'visitor':'complaint'):'normal';Object.assign(g,drawArrival(g.day===1&&g.slot===0));g.waterRequest=g.kind==='normal'&&(g.day===1&&g.slot===0||Math.random()<.3)?'new':null;g.case=pick(cases.length);g.phase='waiting';g.time=175+(g.buffer||0);g.item='';g.op=0;g.pendingLoss=false;g.pendingSuccess=false;g.floor=1;g.buffer=0}
function nameForm(){modal('当直医の登録','この病院で使う名前を選んでください。');const l=document.createElement('label');l.textContent='医師名';const input=document.createElement('input');input.maxLength=16;input.value='ミズキ';l.append(input);panel.append(l);const go=async()=>{if(!input.value.trim()){input.focus();return}const fresh={name:input.value.trim(),life:3,day:1,slot:0,saved:0,free:0,notes:0,credits:0};await begin(fresh,true)};action('この名前で勤務開始　→',go,true);input.onkeydown=e=>{if(e.key==='Enter')go()};input.select()}
$('start').onclick=()=>{if(read(saveKey)?.life){modal('新しく勤務を始める','勤務を開始すると前回の記録を上書きします。');action('名前を選ぶ',nameForm,true);action('戻る',close)}else nameForm()};
$('resume').onclick=()=>begin(read(saveKey),false);
async function begin(data,fresh){if(loading||!data)return;loading=true;modal('開院準備中','病棟の照明を点けています。',false);try{if(!world){const {createWorld}=await import('./world.js');world=createWorld($('view'),{frame,fire,sensitivity:()=>opt.sensitivity,shopOpen:()=>g?.day>=3})}g=data;if(fresh)newCase();world.build(g.floor||1,g.phase==='waiting'&&g.walk?.route.length!==0||fresh);updatePatient();$('title').hidden=true;$('game').hidden=false;playing=true;lastHud='';save();sound();close();if(g.pendingLoss)lossReport();else if(g.pendingSuccess)successReport()}catch(e){modal('病棟を開けませんでした','3D描画を利用できるブラウザーで、ハードウェアアクセラレーションを有効にして再度お試しください。');console.error(e)}finally{loading=false}}
const diagnosis=()=>cases[g.case],exam=()=>g.kind==='surgery'?'聴診器':diagnosis()[1],supply=()=>g.kind==='surgery'?'手術トレー':diagnosis()[4];
const stockRacks={'検査器具棚':['体温計','検査ライト','聴診器'],'処置用品棚':['冷却パック','固定バンド','補液セット','保護クリーム','保温ブランケット','爪保護キャップ','肉球保護パッド','保護カラー'],'滅菌用品棚':['滅菌ガーゼ','手術トレー','滅菌ピンセット','洗眼セット']};
function rackFor(item){return Object.keys(stockRacks).find(rack=>stockRacks[rack].includes(item))}
function destination(){return {waiting:'受付',reception:'受付',examStock:rackFor(exam()),exam:'診察室',treatStock:rackFor(supply()),treat:g.kind==='surgery'?'手術室':'治療室',ward:'入院室'}[g.phase]}
function updatePatient(){const room={contain:'受付',waiting:'待合室',reception:'受付',examStock:'診察室',exam:'診察室',treatStock:g.kind==='surgery'?'手術室':'治療室',treat:g.kind==='surgery'?'手術室':'治療室',ward:'入院室',leaving:g.kind==='surgery'?'病床':'退院口'}[g.phase];
 $('fire').textContent='鎮静銃　発射 [F]';g.walk??=atRoom(room);g.walk.speed=walkingSpeeds[species[g.index]];walkTo(g.walk,room);$('fire').hidden=g.phase!=='contain';world.setPatient({withChild:g.withChild,armed:g.phase==='contain',anomaly:g.kind==='anomaly',name:species[g.index],index:g.index,walk:g.walk})}
function objective(){if(g.phase==='reception'&&g.waterRequest==='asked')return g.cup?'受付で患者に水を渡す':'受付カウンターの給水器で水をくむ';if(g.phase==='contain')return '異変患者に照準を合わせ、クリック・F・発射ボタンで鎮静銃を撃つ';if(g.phase==='waiting')return g.walk.route.length?'来院した患者を待合室へ迎える':'受付か待合室で、椅子の患者を呼ぶ';if(g.phase==='leaving')return g.kind==='surgery'?'病床まで見届ける':'出入口まで見送る';return {reception:'受付で来院者に声をかける',examStock:'倉庫の'+rackFor(exam())+'で「'+exam()+'」を受け取る',exam:'診察室で検査・診断する',treatStock:'倉庫の'+rackFor(supply())+'で「'+supply()+'」を受け取る',treat:g.kind==='surgery'?'2階の手術室で手術する':'治療室で処置する',ward:'2階の入院室へ案内する'}[g.phase]}
function frame(dt,near,floor){if(!playing||dialog.open)return;const moving=g.walk.route.length>0;if(g.phase==='leaving'&&!moving){advanceCase(true);return}if(g.phase!=='leaving'&&!['visitor','complaint'].includes(g.kind))g.time-=dt;if(g.time<=0){collapse();return}const sec=Math.ceil(g.time),key=[sec,near,floor,g.phase,g.day,g.life,g.item,g.slot,g.cup,g.waterRequest,moving,!!g.walk.hold].join('|');if(lastHud===key)return;lastHud=key;
 $('day').textContent='DAY '+String(g.day).padStart(2,'0')+'　'+g.name+' 医師　'+'♥'.repeat(g.life);$('task').textContent='◇　'+objective()+(moving?'　｜　'+species[g.index]+(g.walk.hold?'が足を止め、暗い廊下を見ている':' → '+g.walk.target):'');$('status').textContent=floor+'F　｜　'+([g.item,g.cup?'水のカップ':''].filter(Boolean).join('・')||'手ぶら')+'　｜　'+(['visitor','complaint'].includes(g.kind)?'面談':Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'));const waiting=moving&&(near===g.walk.target||(g.phase==='waiting'&&near==='受付'));$('interact').hidden=!near;$('interact').disabled=waiting;$('interact').textContent=waiting?'患者の到着を待つ…':'E　'+(near||'')+'を調べる'}
function next(phase){g.phase=phase;updatePatient();save();close()}
function examine(){modal('診察結果',g.kind==='surgery'?'画像検査で体内に異物の影が見つかった。手術室での処置が必要だ。':diagnosis()[2]);const answer=g.kind==='surgery'?'異物の摘出が必要':diagnosis()[3];const choices=[answer,...cases.map(c=>c[3]).filter(x=>x!==answer).slice(0,2)].sort((a,b)=>a.localeCompare(b,'ja'));for(const choice of choices)action(choice,()=>{if(choice===answer){g.item='';next('treatStock')}else{g.time-=20;if(g.time<=0)return collapse();save();modal('再診察','所見と一致しません。残り時間が20秒減りました。');action('所見を読み直す',examine,true)}})}
function finishCase(success=true){if(!success){advanceCase(false);return}g.pendingSuccess=false;next('leaving')}
function advanceCase(success){const subdued=g.phase==='contain';if(success)g.credits+=1;g.slot++;let endDay=g.slot>=2;if(endDay){g.slot=0;g.day++}newCase();world.build(1,true);updatePatient();save();modal(subdued?'異変患者を鎮静　／　第'+g.day+'夜':endDay?'第'+g.day+'夜':'次の来院者',endDay?(g.day===3?'受付の奥でシャッターが上がった。トラの売店が営業を始めた。':g.day%10===0?'救急から連絡が入った。今夜は手術患者が搬送される。':'当直交代の時刻。自動ドアの向こうに、新しい患者の姿が見える。'):'病院の出入口に、次の来院者がやってきた。',false);action('受付に向かう',close,true)}
function success(){g.saved++;g.pendingSuccess=true;save();successReport()}
function successReport(){modal('処置完了',species[g.index]+'はほっとした表情で、あなたにお礼を言った。',false);action('カルテを閉じる',()=>finishCase(),true)}
function collapse(){g.life--;if(!g.life){ending();return}saveAfterLoss();lossReport()}
function lossReport(){modal('患者が倒れました','救急班が患者を引き継ぎました。残りライフ '+g.life+'。',false);action('次の当直へ',()=>finishCase(false),true)}
function saveAfterLoss(){g.pendingLoss=true;save()}
function ending(){playing=false;world.setActive(false);save();let ix=0;const lines=['最後のベルが、無人の受付に響いた。','トラは静かに白衣をたたみ、あなたのカルテを棚へ戻した。',g.notes>=4?'あなたは台帳の空欄に「退院」と書き込んだ。初めて夜が明ける。':'扉の向こうで足音がする。次の当直が始まる。'];const step=()=>{clearTimeout(endingTimer);if(ix>=lines.length){modal('当直終了','第'+g.day+'夜まで勤務　／　救った患者 '+g.saved+'名　／　記録 '+g.notes+'件',false);action('タイトルに戻る',home,true);return}modal('終章　夜明け',lines[ix++],false);action('次へ',step);endingTimer=setTimeout(step,4200)};step()}
function shop(){if(g.day<3){modal('夜間売店','シャッターに「第3夜より営業」と貼り紙がある。');return}modal('トラの夜間売店','「今夜の仕入れだ。最初のひとつは病院持ちだよ」　所持チケット '+g.credits+'枚');const free=g.free!==g.day;for(const [label,effect] of [['砂時計　現在の猶予 +45秒',()=>g.time+=45],['救急バッジ　ライフ +1',()=>g.life++],['予約札　次の患者の猶予 +60秒',()=>g.buffer=(g.buffer||0)+60]]){const b=action(label+'　／　'+(free?'無料':'3枚'),()=>{effect();if(free)g.free=g.day;else g.credits-=3;save();modal('受け取り完了',label);action('勤務に戻る',close,true)});b.disabled=!free&&g.credits<3}}
function surgery(){const steps=['術野を確認','異物を摘出','縫合を確認'];modal('手術室　'+(g.op+1)+' / 3','手術トレーを展開した。指示「'+steps[g.op]+'」を選んでください。');for(const s of [...steps].reverse())action(s,()=>{if(s!==steps[g.op]){g.time-=15;if(g.time<=0)return collapse();save();modal('手順を再確認','時間が15秒減りました。');action('手術に戻る',surgery);return}g.op++;if(g.op===3){g.item='';next('ward')}else{save();surgery()}})}
function useDispenser(){
 modal('受付の給水器','冷たい飲み水と紙コップが用意されています。');
 if(!g.cup)action('カップに水をくむ',()=>{g.cup=true;save();close()},true);
 action('自分で飲む',()=>{g.cup=false;save();modal('ひと休み','水を一杯飲んで、空のカップを片付けました。');action('勤務に戻る',close,true)});
}
function offerWater(){
 g.waterRequest='asked';save();
 modal(species[g.index]+'のお願い','「先生、水が欲しいです」');
 if(g.cup)action('患者に水を渡す',()=>{
  g.cup=false;g.waterRequest='served';save();
  modal('水を手渡した','「ありがとう、先生。」'+species[g.index]+'はカップを受け取り、水を飲みました。');
  action('受付を続ける',()=>{close();interact()},true);
 },true);
 else action('給水器にくみに行く',close,true);
 action('先に受付を進める',()=>{g.waterRequest='skipped';save();close();interact()});
}
function interact(){if(!playing||dialog.open)return;const room=world.near();if(!room)return;if(room==='給水器')return useDispenser();if(room==='階段'){g.floor=g.floor===1?2:1;world.build(g.floor);save();return}if(room==='売店')return shop();if(room==='記録室'){const allowed=Math.min(secrets.length,1+Math.floor((g.day-1)/3));if(g.notes<allowed){modal('当直記録 '+String(g.notes+1).padStart(2,'0'),secrets[g.notes++]);save()}else modal('当直記録',secrets[g.notes-1]);return}
 if(g.phase==='waiting'&&['受付','待合室'].includes(room)){
  if(g.walk.route.length)return;
  modal('待合室の呼び出し',species[g.index]+(g.withChild?'の親子が並んで座っています。':'が椅子で順番を待っています。'));action('受付へ呼ぶ',()=>next('reception'),true);return
 }
 if(stockRacks[room]&&room!==destination()){modal(room,'この棚の在庫　'+stockRacks[room].join('、')+'。　現在の指示　'+objective());return}
 if(g.walk.route.length&&room===g.walk.target)return;
 if(room!==destination()){modal(room,'今の当直指示　'+objective());return}
 if(g.phase==='reception'&&(g.waterRequest==='new'||g.waterRequest==='asked')){offerWater();return}
 if(g.kind==='anomaly'&&g.phase==='reception'){
  modal('受付警報　異変患者','額に光る第三の目が開いた。鎮静銃を装備し、異変患者に照準を合わせてください。');
  action('鎮静銃を装備する',()=>next('contain'),true);return
 }
 if(g.phase==='reception'){modal(species[g.index]+(g.withChild?'の親子の来院':'の来院'),g.kind==='visitor'?'「入院している家族に会いたいんです」':g.kind==='complaint'?'「夜中のベルがうるさくて眠れないよ！」':g.kind==='surgery'?'「おなかが痛くて動けません……」':diagnosis()[0]);if(g.kind==='visitor')action('面会票を発行する',()=>next('ward'),true);else if(g.kind==='complaint')action('話を聞いて対応を記録する',()=>finishCase(),true);else action('受付してカルテを作成',()=>next('examStock'),true)}
 else if(stockRacks[room]){const need=g.phase==='examStock'?exam():supply();modal(room,'カルテの指定物品　'+need);for(const it of stockRacks[room])action(it,()=>{if(it===need){g.item=it;next(g.phase==='examStock'?'exam':'treat')}else{modal('物品を確認','この患者に必要なのは「'+need+'」です。');action('棚を見直す',()=>{close();interact()})}})}
 else if(g.phase==='exam'){modal('診察室',species[g.index]+'が診察用の椅子に座っています。');action(g.item+'で検査する',examine,true)}
 else if(g.phase==='ward'){modal('入院室',g.kind==='visitor'?'病室で家族が待っています。':'術後の患者をベッドへ移します。');action(g.kind==='visitor'?'面会者を案内する':'入院手続きを完了',g.kind==='visitor'?()=>finishCase():success,true)}
 else if(g.kind==='surgery')surgery();else{modal('治療室','診断　'+diagnosis()[3]+'　／　患者　'+species[g.index]);action(g.item+'で治療する',success,true)}}
function fire(){
 if(!playing||dialog.open||g.phase!=='contain'||g.kind!=='anomaly')return;
 const button=$('fire');
 button.animate([{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:200});
 if(world.shoot()){advanceCase(false);return}
 button.textContent='外れた　／　再発射';
}
$('fire').onclick=fire;
function home(){playing=false;world?.setActive(false);close();$('game').hidden=true;$('title').hidden=false;refreshResume()}
function pause(){if(!playing)return;modal('勤務を一時停止','当直医 '+g.name+'　／　第'+g.day+'夜　／　救った患者 '+g.saved+'名');action('勤務に戻る',close,true);action('操作方法',guide);action('設定',settings);action('保存してタイトルへ',()=>{save();home()})}
$('pause').onclick=pause;$('interact').onclick=interact;
window.addEventListener('keydown',e=>{if(!playing||dialog.open)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();world.keys.add(k)}if(e.repeat)return;if(k==='f')fire();if(k==='e')interact();if(k==='p'||k==='escape')pause()});window.addEventListener('keyup',e=>world?.keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{if(playing&&!dialog.open)pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){if(!dialog.open)pause();save()}});
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);world?.keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=()=>world?.keys.delete(b.dataset.key)}
refreshResume();
