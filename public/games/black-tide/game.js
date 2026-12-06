const $=id=>document.getElementById(id);
const sea=$('sea'),ctx=sea.getContext('2d'),W=720,H=310;
const art={};
for(const name of ['ship-large','ship-pirate-large','ship-pirate-medium','palm-bend','palm-straight','rocks-a']){
  art[name]=new Image(); art[name].src='Previews/'+name+'.png';
}
function pixelIcon(id,pattern,colors,scale,x,y){
  const g=$(id).getContext('2d');
  pattern.forEach((row,j)=>[...row].forEach((v,i)=>{if(colors[v]){g.fillStyle=colors[v];g.fillRect(x+i*scale,y+j*scale,scale,scale)}}));
}
pixelIcon('skull',['..xxxxxx..','.xxxxxxxx.','xxxxxxxxxx','xx..xx..xx','xx..xx..xx','.xxx..xxx.','..xxxxxx..','..x.xx.x..'],{x:'#19282a'},2,6,5);
pixelIcon('gun',['........x.......','.......gxggggggg','....gggsssssssss','...bggggggg.....','..bbbb..g.g.....','..bbb....g......','.bbb............','bbb.............'],{x:'#d5c08c',g:'#788489',s:'#c2c5af',b:'#aa7444'},2,4,8);
let seed=395;
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const terrain=document.createElement('canvas');terrain.width=W;terrain.height=H;
const bg=terrain.getContext('2d');
const islands=[[-8,68,66,34],[145,-12,73,29],[675,29,64,28],[731,217,47,46],[488,317,76,31],[61,301,62,29]];
function shore(x,y,ix,iy,rx,ry){
 const a=Math.atan2((y-iy)/ry,(x-ix)/rx);
 return Math.hypot((x-ix)/rx,(y-iy)/ry)/(1+.12*Math.sin(3*a+ix)+.07*Math.cos(5*a+iy)+.04*Math.sin(9*a));
}
function solid(x,y){return islands.some(i=>shore(x,y,...i)<1)}
for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){
 let d=Math.min(...islands.map(i=>shore(x,y,...i)));
 let n=Math.sin(x*.021+Math.sin(y*.032)*2)+Math.sin(y*.044+x*.009)+.48*Math.cos(y*.12+x*.04);
 bg.fillStyle=d<.59?'#779348':d<.73?'#9ca95d':d<.82?'#d1b675':d<.97?'#e7cf92':d<1.03?'#f4dfaa':d<1.10?'#a4e2c8':d<1.33?'#50b6a9':d<1.57?'#358f99':n>1.35?'#308998':n>-.15?'#287f91':n>-1.3?'#24788b':'#216f84';bg.fillRect(x,y,2,2);
}
for(let j=0;j<2500;j++){let x=rnd()*W,y=rnd()*H;if(solid(x,y))continue;bg.fillStyle=j%5?'#a4e6db27':'#a4e6db5a';bg.fillRect(x|0,y|0,2+rnd()*6|0,1);if(j%6===0)bg.fillRect(x+6|0,y-1|0,4,1)}
const scenery=[[5,65,'palm-bend',55],[25,78,'palm-straight',47],[7,86,'rocks-a',28],[142,13,'palm-bend',48],[658,29,'palm-straight',51],[682,38,'palm-bend',58],[699,34,'rocks-a',31],[716,218,'palm-bend',60],[48,300,'palm-straight',50],[71,309,'palm-bend',63],[474,308,'palm-bend',52],[496,309,'rocks-a',35]];
const keys=new Set(), shots=[], sparks=[];
let player,enemies,hp,kills,wave,score,playing,paused,ended,weapon,fireTimer,time=0,aim=null,held=false,dest=null,audio=null,muted=true,last=0;
const finalWave=15;
const weapons=[
 {speed:290,damage:35,delay:.8,angles:[0],frequency:95},
 {speed:460,damage:9,delay:.16,angles:[0],frequency:290,small:true},
 {speed:315,damage:13,delay:.85,angles:[-.24,-.12,0,.12,.24],frequency:140,small:true,life:.72},
 {speed:390,damage:62,delay:1.4,angles:[0],frequency:75,piercing:true}
];
function spawn(){
 const normalHp=60+4*(wave-1),final=wave===finalWave;
 const count=final?5:3+Math.floor(wave/2);
 const right=player.x<W/2;
 enemies=Array.from({length:count},(_,i)=>{
  const boss=final&&i===0;
  const maxHp=boss?normalHp*12:normalHp;
  return {x:boss?(right?570:150):(right?425:100)+(i%3)*75,
   y:boss?167:65+Math.floor(i/3)*57+(i%3)*10,
   hp:maxHp,maxHp,boss,cd:1.3+i*.32,phase:i*2,size:boss?148:i%2?58:66};
 });
 $('wave').textContent=String(wave).padStart(2,'0');
 bossHud();
}
function bossHud(){
 const boss=enemies.find(e=>e.boss);
 $('boss').hidden=!boss;
 if(boss)$('boss').textContent='旗艦 黒ひげ号　HP '+boss.hp+' / '+boss.maxHp;
}
function reset(){player={x:220,y:178};hp=100;kills=score=0;wave=1;playing=paused=ended=held=false;dest=aim=null;fireTimer=0;shots.length=sparks.length=0;spawn();select(0);$('overlay').hidden=true;$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','一時停止');hud()}
function hud(){$('hp').textContent=Math.ceil(hp);$('hpbar').style.width=hp+'%';$('kills').textContent=String(kills).padStart(2,'0');$('score').textContent=String(score).padStart(6,'0')}
function select(v){weapon=v;document.querySelectorAll('.weapon').forEach((b,i)=>{b.classList.toggle('chosen',i===v);b.setAttribute('aria-pressed',i===v)})}
document.querySelectorAll('.weapon').forEach(b=>b.onclick=()=>select(+b.dataset.id));
function overlay(msg,button){$('message').textContent=msg;$('resume').textContent=button;$('overlay').hidden=false;held=false;keys.clear()}
function pause(){if(ended)return;paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ';$('pause').setAttribute('aria-label',paused?'再開':'一時停止');if(paused)overlay('一時停止','戦闘に戻る');else $('overlay').hidden=true}
$('pause').onclick=pause;$('resume').onclick=()=>ended?reset():pause();
$('sound').onclick=()=>{muted=!muted;if(!muted){audio??=new AudioContext();audio.resume();tone(420,.09)}$('sound').style.color=muted?'':'#efc471';$('sound').setAttribute('aria-label',muted?'効果音をオン':'効果音をオフ');$('sound').setAttribute('aria-pressed',!muted)};
function tone(freq,d){if(!audio||muted)return;let osc=audio.createOscillator(),gain=audio.createGain();osc.type='triangle';osc.frequency.setValueAtTime(freq,audio.currentTime);osc.frequency.exponentialRampToValueAtTime(freq*.36,audio.currentTime+d);gain.gain.setValueAtTime(.13,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+d)}
function coords(e){let r=sea.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
sea.onpointerdown=e=>{if(paused||ended)return;aim=coords(e);playing=true;sea.setPointerCapture(e.pointerId);if(e.pointerType==='touch'&&!enemies.some(b=>Math.hypot(aim.x-b.x,aim.y-b.y)<(b.boss?68:40))){dest=aim;return}held=true;fire()};
sea.onpointermove=e=>{aim=coords(e)};sea.onpointerup=sea.onpointercancel=()=>held=false;
onkeydown=e=>{let k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k==='escape'&&!e.repeat)pause();if(paused||ended)return;if(/^[1-4]$/.test(k))select(+k-1);if(['w','a','s','d','arrowup','arrowleft','arrowright','arrowdown',' '].includes(k)){playing=true;dest=null;keys.add(k)}};
onkeyup=e=>keys.delete(e.key.toLowerCase());onblur=()=>{keys.clear();held=false;if(playing&&!ended&&!paused)pause()};
function launch(a,b,speed,damage,hostile,small,offset=0,life=4,piercing=false){
 const angle=Math.atan2(b.y-a.y,b.x-a.x)+offset;
 shots.push({x:a.x,y:a.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,damage,hostile,small,life,pierced:piercing?new Set():null});
}
function fire(){
 if(fireTimer>0||!enemies.length)return;
 const w=weapons[weapon];
 for(const angle of w.angles)launch(player,aim||enemies[0],w.speed,w.damage,false,w.small,angle,w.life,w.piercing);
 fireTimer=w.delay;tone(w.frequency,w.small?.07:.18);
}
function burst(x,y,n){for(let j=0;j<n;j++)sparks.push({x,y,vx:(Math.random()-.5)*85,vy:(Math.random()-.5)*75,life:.25+Math.random()*.35,c:['#ffe4a2','#ef9955','#d3eee3'][j%3]})}
function move(b,dx,dy){let x=Math.max(14,Math.min(W-14,b.x+dx)),y=Math.max(20,Math.min(H-14,b.y+dy));if(!solid(x,b.y))b.x=x;if(!solid(b.x,y))b.y=y}
function update(dt){
 fireTimer-=dt;let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 if(dest){dx=dest.x-player.x;dy=dest.y-player.y;if(Math.hypot(dx,dy)<3){dest=null;dx=dy=0}}
 let n=Math.hypot(dx,dy)||1;move(player,dx/n*dt*80,dy/n*dt*80);if(held||keys.has(' '))fire();
 for(const e of enemies){
  const angle=Math.atan2(player.y-e.y,player.x-e.x);
  const speed=Math.hypot(player.x-e.x,player.y-e.y)>105?(e.boss?12:12+wave*.9):0;
  move(e,(Math.cos(angle)*speed+Math.sin(time+e.phase)*6)*dt,(Math.sin(angle)*speed+Math.cos(time*.8+e.phase)*6)*dt);
  e.cd-=dt;
  if(e.cd<=0){
   for(const offset of e.boss?[-.22,0,.22]:[0])
    launch(e,player,72+wave*4,e.boss?15:7+Math.floor(wave/4),true,false,offset);
   e.cd=e.boss?1.9:3.5-wave*.1+Math.random()*.8;
  }
 }
 for(let i=shots.length-1;i>=0;i--){
  const p=shots[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  const hit=(p.hostile?[player]:enemies).find(b=>!p.pierced?.has(b)&&Math.hypot(b.x-p.x,b.y-p.y)<(p.hostile?13:b.boss?44:19));
  if(hit){
   burst(p.x,p.y,7);
   if(p.hostile)hp=Math.max(0,hp-p.damage);
   else{
    p.pierced?.add(hit);hit.hp=Math.max(0,hit.hp-p.damage);
    if(hit.hp===0){
     burst(hit.x,hit.y,hit.boss?60:22);enemies.splice(enemies.indexOf(hit),1);
     kills++;score+=(hit.boss?1000:100)*wave;tone(76,.22);
    }
    if(hit.boss)bossHud();
   }
   hud();
  }
  if((hit&&!p.pierced)||p.life<=0||p.x<0||p.x>W||p.y<0||p.y>H)shots.splice(i,1);
 }
 if(hp<=0||(!enemies.length&&wave===finalWave)){
  ended=true;overlay(hp<=0?'自船が沈没した':'勝利！ 黒ひげ艦隊を撃破','もう一度出航');
 }else if(!enemies.length){
  wave++;hp=Math.min(100,hp+12);spawn();hud();shots.length=0;
 }
}
function sprite(name,x,y,size){let img=art[name];if(img.complete&&img.naturalWidth)ctx.drawImage(img,(x-size/2)|0,(y-size/2)|0,size,size)}
function ship(b,own,i){let y=b.y+Math.sin(time*2+i)*1.1,s=own?72:b.size;ctx.fillStyle='#174e6588';ctx.beginPath();ctx.ellipse(b.x,y+12,s*.28,s*.12,-.2,0,7);ctx.fill();sprite(own?'ship-large':!b.boss&&i%2?'ship-pirate-medium':'ship-pirate-large',b.x,y,s);let barY=(y-s*.44-4)|0;ctx.fillStyle='#17343a';ctx.fillRect(b.x-14,barY,28,4);ctx.fillStyle=own?'#9bf7bb':'#ff8b71';ctx.fillRect(b.x-13,barY+1,26*(own?hp/100:b.hp/b.maxHp),2);if(own){ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.fillStyle='#e4fff1';ctx.fillText('▼ YOU',b.x,barY-3)}}
function frame(stamp){let dt=Math.min(.04,(stamp-last)/1000);last=stamp;if(!paused&&!ended){time+=dt;if(playing)update(dt);for(let i=sparks.length-1;i>=0;i--){let p=sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;if((p.life-=dt)<0)sparks.splice(i,1)}}
 ctx.imageSmoothingEnabled=false;ctx.drawImage(terrain,0,0);for(let j=0;j<55;j++){let x=(j*73+time*3)%W,y=(j*41)%H;if(!solid(x,y)){ctx.fillStyle='#c0f0e24b';ctx.fillRect(x|0,y,5,1)}}
 scenery.forEach(([x,y,name,s])=>sprite(name,x,y-s*.24,s));ship(player,true,0);enemies.forEach((e,i)=>ship(e,false,i));for(let p of shots){ctx.strokeStyle=p.hostile?'#ffa88a':p.pierced?'#8ce8ff':'#f6d482';ctx.lineWidth=p.small?1:2;ctx.beginPath();ctx.moveTo(p.x-p.vx*.025,p.y-p.vy*.025);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle=p.hostile?'#f58b63':p.small?'#fff0ba':'#1a252c';ctx.fillRect(p.x-2,p.y-2,p.small?2:4,p.small?2:4)}for(let p of sparks){ctx.fillStyle=p.c;ctx.fillRect(p.x|0,p.y|0,3,3)}requestAnimationFrame(frame)}
reset();requestAnimationFrame(frame);
