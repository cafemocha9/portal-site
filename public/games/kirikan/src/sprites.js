// ドット絵のキャラクターをコードで描く。1コマ48×48、足元はy=45
const CELL=48,FR=9; // 0,1待機 2,3歩く 4ふりかぶり 5打つ 6となえる 7痛い 8倒れる
function shade(c,f){const v=parseInt(c.length===4?c.replace(/#(.)(.)(.)/,'$1$1$2$2$3$3'):c.slice(1),16);const q=[v>>16,v>>8&255,v&255].map(x=>Math.max(0,Math.min(255,Math.round(f<0?x*(1+f):x+(255-x)*f))));return`rgb(${q})`}
function heroSheet(sp){ // {hair,hs,skin,c1,c2,eye,job}
  const cv=document.createElement('canvas');cv.width=CELL*FR;cv.height=CELL*2;const g=cv.getContext('2d',{willReadFrequently:true});
  for(let v=0;v<2;v++)for(let f=0;f<FR;f++){const t=document.createElement('canvas');t.width=t.height=CELL;const c=t.getContext('2d',{willReadFrequently:true});if(f===8){const q=document.createElement('canvas');q.width=q.height=CELL;hero(q.getContext('2d'),sp,v,7);c.save();c.translate(24,40);c.rotate(-Math.PI/2);c.imageSmoothingEnabled=false;c.drawImage(q,-20,-24);c.restore()}else hero(c,sp,v,f);outline(c);g.drawImage(t,f*CELL,v*CELL)}
  return cv}
function outline(c){const d=c.getImageData(0,0,CELL,CELL),s=d.data,o=new Uint8ClampedArray(s);for(let i=3;i<s.length;i+=4)s[i]=s[i]>110?255:0;const A=(x,y)=>x>=0&&y>=0&&x<CELL&&y<CELL?s[(y*CELL+x)*4+3]:0;for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){const i=(y*CELL+x)*4;o[i+3]=s[i+3];if(!s[i+3]){for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(A(x+a,y+b)){const j=((y+b)*CELL+x+a)*4;o[i]=s[j]*.22+14;o[i+1]=s[j+1]*.18+8;o[i+2]=s[j+2]*.24+20;o[i+3]=255;break}}}d.data.set(o);c.putImageData(d,0,0)}
function line(c,col,x0,y0,x1,y1,w=1){c.fillStyle=col;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;for(let i=0;i<=n;i++)c.fillRect(Math.round(x0+(x1-x0)*i/n-(w-1)/2),Math.round(y0+(y1-y0)*i/n-(w-1)/2),w,w)}
function hero(c,s,back,f){
  const J=s.job,p=(k,x,y,w,h)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
  const bob=f===1?1:f===3?-1:f===7?2:0,lean=f===5?3:f===4?-2:f===7?-3:0,X=8+lean,Y=1+bob;
  const robe=J==='mage'||J==='healer',heavy=J==='knight';
  let c1=s.c1,c2=s.c2;const dk=shade(c1,-.32),lt=shade(c1,.24),hd=shade(s.hair,-.35),hl=shade(s.hair,.32),sk=s.skin,skd=shade(sk,-.2);
  const steel='#b9c4d2',st2='#7f8c9f',st3='#eef4fa',lea='#6b4a30',ld='#48301f',gold='#e8bf4e';
  // マント（前向きは後ろに、後ろ向きは手前に描く）
  const cape=()=>{const k=heavy?c1:J==='shade'?c2:null;if(!k)return;const a=shade(k,-.12),b=shade(k,-.4);if(back){p(a,X+8,Y+23,16,14);p(b,X+8,Y+35,16,3);p(b,X+13,Y+26,1,11);p(b,X+19,Y+26,1,11);p(shade(k,.2),X+8,Y+23,2,12)}else{p(b,X+6,Y+24,4,13);p(b,X+22,Y+24,3,12);p(a,X+6,Y+24,1,11)}};
  // 武器
  const wx=X+(back?7:26),W=J==='knight'?'sword':J==='archer'?'bow':J==='lancer'?'spear':J==='mage'?'staff':J==='healer'?'mace':'dagger';
  const weapon=()=>{const up=f===4,hit=f===5,cast=f===6,s1=back?-1:1;const hx=wx+(hit?5*s1:up?-2*s1:0),hy=Y+(up?21:cast?18:hit?27:32);
    if(W==='sword'){if(up){line(c,st3,hx-s1,hy-2,hx-8*s1,hy-13,2);line(c,st2,hx,hy-2,hx-7*s1,hy-13)}else if(hit){line(c,st3,hx+2*s1,hy,hx+12*s1,hy+5,2);line(c,st2,hx+2*s1,hy+1,hx+12*s1,hy+6)}else{line(c,st3,hx+s1,hy-2,hx+5*s1,hy-14,2);line(c,st2,hx+2*s1,hy-2,hx+6*s1,hy-14)}p(gold,hx-1,hy-2,4,2)}
    if(W==='dagger'){const e=hit?[8,2]:up?[-6,-6]:[4,-6];line(c,st3,hx+s1,hy,hx+e[0]*s1,hy+e[1],2);p(gold,hx,hy,2,2)}
    if(W==='spear'){if(hit)line(c,lea,hx-16*s1,hy+2,hx+10*s1,hy-1,1),line(c,st3,hx+10*s1,hy-1,hx+14*s1,hy-1,3);else if(up)line(c,lea,hx-12*s1,hy+4,hx+10*s1,hy-6,1),line(c,st3,hx+10*s1,hy-6,hx+13*s1,hy-8,2);else{line(c,lea,hx+2*s1,Y+42,hx+2*s1,Y+6,1);p(shade(lea,.3),hx+2*s1+1,Y+12,1,28);line(c,st3,hx+2*s1,Y+7,hx+2*s1,Y+2,3);p(s.c1,hx+2*s1-1,Y+9,3,2)}}
    if(W==='staff'){const x=hx+2*s1,y0=cast?Y+2:hit?Y+10:Y+9;line(c,lea,x+(hit?-4*s1:0),Y+42,x+(hit?6*s1:0),y0+4,1);p(gold,x+(hit?6*s1:0)-2,y0+2,5,2);p('#ff6b5a',x+(hit?6*s1:0)-1,y0-1,3,3);p('#ffd0c0',x+(hit?6*s1:0)-1,y0-1,1,1)}
    if(W==='mace'){const x=hx+2*s1,y0=cast?Y+4:Y+13;line(c,'#e9dfc8',x,Y+40,x,y0+5,1);p(gold,x-1,y0-1,3,7);p(gold,x-3,y0+1,7,3);p('#8fe0ff',x-1,y0+1,3,3)}
    if(W==='bow'){const d=up||hit;for(let i=-9;i<=9;i++){const b=Math.round(Math.sqrt(81-i*i)*.5);p(i%5?lea:shade(lea,.3),hx+(b+(d?3:0))*s1,hy-5+i,2,1)}line(c,'#e8e2d0',hx+(d?3:0)*s1,hy-14,hx+(up?-4:d?3:0)*s1,hy-5);line(c,'#e8e2d0',hx+(up?-4:d?3:0)*s1,hy-5,hx+(d?3:0)*s1,hy+4);if(up)line(c,st3,hx-4*s1,hy-5,hx+9*s1,hy-5)}};
  const arm=(x,front)=>{const a=heavy?steel:J==='archer'||J==='shade'?c1:c1,b=heavy?st2:dk;if(f===6){p(a,x,Y+17,3,8);p(sk,x,Y+15,3,3)}else if(front&&f===4){p(a,x-1,Y+20,4,5);p(sk,x-1,Y+18,3,3)}else if(front&&f===5){p(a,x+(back?-3:1),Y+25,5,3);p(sk,x+(back?-5:5),Y+25,3,3)}else{p(a,x,Y+24,3,7);p(b,x+2,Y+24,1,7);p(robe?c2:ld,x,Y+30,3,1);p(sk,x,Y+31,3,3)}};
  if(!back)cape();else weapon();
  arm(X+(back?22:8),0);
  // 足
  const a=f===2?[-2,-1]:f===3?[2,1]:f===5?[-3,0]:[0,0],bt=heavy?st2:ld,pt=heavy?steel:J==='shade'?'#2b2f3b':shade(c2,-.35);
  if(!robe||f===2||f===3||f===5){p(pt,X+11+a[0],Y+34,4,7);p(shade(typeof pt==='string'&&pt[0]==='#'?pt:'#555555',-.25),X+17-a[0],Y+34,4,7)}
  p(bt,X+10+a[0],44-(f===2?1:0)-3,6,4);p(shade(bt,-.25),X+17-a[0],44-(f===3?1:0)-3,6,4);p(shade(bt,.25),X+10+a[0],41-(f===2?1:0),5,1);
  // 胴
  if(robe){for(let i=0;i<17;i++){const w=11+Math.floor(i*.36);p(c1,X+16-(w>>1),Y+23+i,w,1);p(dk,X+16+(w>>1)-3,Y+23+i,3,1);p(lt,X+16-(w>>1),Y+23+i,1,1)}p(c2,X+11,Y+38,12,2);if(!back){p(c2,X+15,Y+24,3,15);p(shade(c2,-.2),X+17,Y+24,1,15)}p(gold,X+11,Y+30,11,2)}
  else{p(c1,X+11,Y+23,11,12);p(dk,X+19,Y+23,3,12);p(lt,X+11,Y+23,1,10);if(heavy){p(steel,X+10,Y+23,13,8);p(st3,X+11,Y+24,4,3);p(st2,X+19,Y+24,4,7);p(c1,X+11,Y+31,11,6);p(dk,X+16,Y+31,1,6);if(!back)p(gold,X+15,Y+25,3,4)}
    if(J==='archer'){p(c2,X+14,Y+23,5,3);p(lea,X+11,Y+33,11,3);line(c,lea,X+11,Y+24,X+21,Y+32,2);p(dk,X+11,Y+36,11,2)}
    if(J==='lancer'){p(steel,X+9,Y+23,5,4);p(st2,X+20,Y+23,4,4);p(c2,X+14,Y+24,5,9);p(shade(c2,-.2),X+18,Y+24,1,9);p(dk,X+10,Y+35,13,3)}
    if(J==='shade'){p(c2,X+11,Y+31,11,2);p('#20242e',X+14,Y+23,5,8)}
    p(ld,X+11,Y+32,11,2);p(gold,X+15,Y+32,3,2)}
  // 頭
  const H=Y+6;const hr=(x,y,w,h,k=s.hair)=>p(k,X+x,H+y,w,h);
  if(s.hs==='long'){hr(7,8,3,15,hd);hr(22,8,3,15,hd);if(back)hr(8,8,16,16)}if(s.hs==='pony'&&!back){hr(4,6,4,4);hr(3,9,4,8);hr(4,16,2,3,hd)}
  p(sk,X+9,H+4,14,13);p(sk,X+10,H+17,12,1);p(skd,X+20,H+6,3,11);p(skd,X+10,H+16,12,2);p(sk,X+7,H+10,2,4);
  if(!back){const ex=[X+12,X+18];if(f===7||f===6){for(const e of ex)p('#3a2430',e,H+11,3,1)}else for(const e of ex){p('#fff',e,H+9,3,4);p(s.eye,e+1,H+9,2,4);p('#1d1420',e+1,H+10,2,2);p('#fff',e+1,H+9,1,1);p('#3a2430',e,H+8,3,1)}p('#e79a86',X+10,H+13,2,1);p('#e79a86',X+20,H+13,2,1);p('#a55a4c',X+15,H+15,f===5||f===7?3:2,1)}
  hr(8,1,16,5);hr(10,-1,12,3);hr(7,4,3,7);hr(22,4,3,8,hd);hr(11,0,6,1,hl);hr(9,2,5,1,hl);
  if(!back){hr(10,5,4,3);hr(15,5,3,2);hr(19,5,4,3,hd);if(s.hs==='bob'){hr(7,9,3,7);hr(22,9,3,7,hd)}if(s.hs==='long'){hr(7,9,2,8);hr(23,9,2,8,hd)}}
  else{hr(8,4,16,s.hs==='short'||s.hs==='spike'?10:14);hr(20,5,4,9,hd);hr(10,5,5,1,hl);if(s.hs==='pony'){hr(14,4,4,14,hd);hr(13,6,5,10);p('#e8e0c8',X+13,H+5,5,2)}}
  if(s.hs==='spike'){hr(8,-3,3,4);hr(12,-4,3,4);hr(17,-4,3,4);hr(21,-2,3,4,hd);hr(6,2,3,3)}
  // かぶり物
  if(J==='mage'){const h=c1;p(shade(h,-.3),X+4,H+3,24,2);p(h,X+4,H+2,24,2);for(let i=0;i<11;i++)p(i>7?dk:h,X+9+Math.floor(i*.7),H+2-i,Math.max(3,14-Math.floor(i*1.15)),1);p(c2,X+8,H,16,2);p(lt,X+10,H-4,2,3)}
  if(J==='healer'){p(c1,X+7,H-1,18,4);p(c1,X+9,H-3,14,3);p(shade(c1,-.18),X+20,H-1,5,4);p(c2,X+7,H+2,18,1);if(back){p(c1,X+8,H+2,16,14);p(shade(c1,-.18),X+20,H+2,4,14)}else{p(c1,X+6,H+2,3,13);p(shade(c1,-.18),X+23,H+2,3,13)}}
  if(J==='archer'){p(c1,X+7,H-1,18,3);p(lt,X+9,H-3,12,3);p(dk,X+19,H-2,6,4);line(c,'#e6e0cc',X+22,H-2,X+27,H-8,2)}
  if(J==='knight'){p(steel,X+8,H-1,16,2);p(st3,X+9,H-1,5,1);p(gold,X+15,H-3,3,5)}
  if(J==='lancer'){p(c1,X+8,H+2,16,2);p(c2,X+14,H+1,4,3)}
  if(J==='shade'){p(c1,X+7,H-2,18,5);p(c1,X+10,H-4,12,3);p(dk,X+20,H-2,5,10);p(c1,X+6,H+2,3,14);p(dk,X+23,H+2,3,14);if(back){p(c1,X+8,H+2,16,16);p(dk,X+19,H+2,5,16)}else p(c2,X+9,H+14,14,4)}
  arm(X+(back?8:22),1);
  if(back)cape();else{weapon();}
  if(heavy&&f!==6){const x=X+(back?20:5),y=Y+25+(f===5?1:0);p(steel,x,y,8,9);p(steel,x+1,y+9,6,2);p(steel,x+3,y+11,2,1);p(c1,x+1,y+1,6,8);p(gold,x+3,y+2,2,7);p(gold,x+1,y+4,6,2);p(st3,x,y,1,8)}
}
function beastSheet(j){const cv=document.createElement('canvas');cv.width=CELL*FR;cv.height=CELL*2;const g=cv.getContext('2d');for(let v=0;v<2;v++)for(let f=0;f<FR;f++){const t=document.createElement('canvas');t.width=t.height=CELL;const c=t.getContext('2d',{willReadFrequently:true});({wolf,golem,dragon})[j](c,v,f);if(f===8){const q=document.createElement('canvas');q.width=q.height=CELL;q.getContext('2d').drawImage(t,0,0);c.clearRect(0,0,CELL,CELL);c.save();c.translate(0,45);c.scale(1,-.8);c.drawImage(q,0,-5-CELL+CELL-0);c.restore();c.clearRect(0,0,CELL,CELL);c.drawImage(q,0,20,CELL,26)}outline(c);g.drawImage(t,f*CELL,v*CELL)}return cv}
function wolf(c,back,f){const p=(k,x,y,w,h)=>{c.fillStyle=k;c.fillRect(x,y,w,h)},a='#8d98ab',b='#5d667c',l='#c9d3e0',w=f===2?2:f===3?-2:0,X=f===5?4:f===4?-3:0,Y=f===1?1:f===3?-1:0;
  p(b,X+3,25+Y,8,4);p(a,X+1,22+Y,6,4);p(l,X+1,22+Y,3,2);p(b,X+12-w,34,4,10);p(b,X+29+w,34,4,10);p(a,X+9+w,34,4,11);p(a,X+26-w,34,4,11);p(l,X+9+w,43,5,2);p(l,X+26-w,43,5,2);
  p(a,X+9,24+Y,24,12);p(b,X+9,32+Y,24,4);p(l,X+12,24+Y,16,2);for(let i=0;i<6;i++)p(l,X+22+i*2,21+Y+(i%2),2,4);
  if(!back){p(a,X+27,15+Y,14,13);p(b,X+27,25+Y,12,3);p(a,X+28,10+Y,4,6);p(a,X+36,10+Y,4,6);p('#e7a6a0',X+29,12+Y,2,3);p('#e7a6a0',X+37,12+Y,2,3);p(l,X+36,21+Y,9,5);p('#22202c',X+43,20+Y,3,2);p('#d8f6ff',X+30,18+Y,3,3);p('#d8f6ff',X+37,18+Y,3,3);p('#3fa9e0',X+31,19+Y,2,2);p('#3fa9e0',X+38,19+Y,2,2);if(f===5||f===6){p('#7a2433',X+37,25+Y,7,3);p('#fff',X+38,25+Y,1,2);p('#fff',X+42,25+Y,1,2)}}
  else{p(a,X+27,13+Y,14,13);p(b,X+38,14+Y,3,12);p(b,X+28,8+Y,4,6);p(b,X+36,8+Y,4,6);p(l,X+30,14+Y,6,2)}}
function golem(c,back,f){const p=(k,x,y,w,h)=>{c.fillStyle=k;c.fillRect(x,y,w,h)},a='#a59d8d',b='#756d62',l='#cfc8b6',m='#6f8f54',w=f===2?1:f===3?-1:0,X=f===5?3:f===4?-2:0,Y=f===1?1:0,up=f===4||f===6;
  p(b,14+w,35,8,10);p(b,27-w,35,8,10);p(a,14+w,35,6,8);p(a,27-w,35,6,8);
  p(a,X+10,14+Y,28,20);p(b,X+30,14+Y,8,20);p(l,X+11,14+Y,16,3);p(b,X+14,32+Y,20,5);p(m,X+10,14+Y,8,3);p(m,X+31,15+Y,5,2);p(m,X+12,17+Y,2,4);
  p(a,X+17,4+Y,14,12);p(b,X+27,4+Y,4,12);p(l,X+18,4+Y,7,2);if(!back){p('#241c22',X+18,8+Y,11,4);p('#7fe6ff',X+20,9+Y,2,2);p('#7fe6ff',X+26,9+Y,2,2);p('#7fe6ff',X+21,20+Y,6,6);p('#d8fbff',X+22,21+Y,3,3)}else p(m,X+18,4+Y,8,2);
  const y=up?4:f===5?22:18;p(a,X+3,y+Y,8,16);p(l,X+3,y+Y,3,4);p(a,X+2,y+13+Y,9,8);p(b,X+37,(f===5?20:y)+Y,8,16);p(a,X+37,(f===5?20:y)+Y,5,14);p(a,X+37,(f===5?33:y+13)+Y,9,8)}
function dragon(c,back,f){const p=(k,x,y,w,h)=>{c.fillStyle=k;c.fillRect(x,y,w,h)},a='#7a6bb8',b='#4a3f7e',l='#b9aeea',e='#e9e4ff',Y=f===1?1:f===3?-1:0,X=f===5?3:0,up=f===6||f===4||f===3;
  // 翼
  for(const s of[0,1]){const k=s?b:shade(a,-.2);for(let i=0;i<15;i++){const h=up?i:14-i*.6;p(k,s?31+i:16-i,Math.round((up?14-i*.8:10+i*.2)+Y),1,Math.round(16-i*.6+(i%5===4?4:0)))}p(l,s?31:4,Math.round((up?3:12)+Y),13,1)}
  p(b,8,38,10,4);p(b,4,36,6,3);p(a,15,24+Y,20,17);p(b,29,24+Y,6,17);p(b,15,40,7,5);p(b,28,40,7,5);p(a,15,40,5,4);p(a,28,40,5,4);p(e,14,44,7,1);p(e,28,44,7,1);
  if(!back){p(l,19,26+Y,9,14);for(let i=0;i<4;i++)p(a,19,29+i*3+Y,9,1)}else for(let i=0;i<5;i++)p(l,23,22+i*4+Y,3,2);
  p(a,X+20,14+Y,9,12);p(b,X+26,14+Y,3,12);p(a,X+17,5+Y,16,11);p(b,X+29,5+Y,4,11);p(l,X+18,5+Y,9,2);p(e,X+15,0+Y,3,7);p(e,X+31,0+Y,3,7);p(e,X+14,-2+Y,2,4);p(e,X+33,-2+Y,2,4);
  if(!back){p(a,X+20,12+Y,15,6);p(l,X+20,12+Y,10,1);p('#ff6d8a',X+20,8+Y,4,3);p('#ff6d8a',X+28,8+Y,4,3);p('#fff',X+21,8+Y,1,2);p('#fff',X+29,8+Y,1,2);p('#241c33',X+31,13+Y,2,1);if(f===5||f===6){p('#5a1c3c',X+21,17+Y,13,4);for(let i=0;i<4;i++)p('#fff',X+22+i*3,17+Y,1,2)}}else p(l,X+22,4+Y,5,3)}
const FOE={knight:{hair:'#5a5560',hs:'short',c1:'#7c4a4a',c2:'#c9bfae'},archer:{hair:'#5e4a3a',hs:'short',c1:'#8a5a3a',c2:'#cbbd98'},lancer:{hair:'#444049',hs:'spike',c1:'#74506a',c2:'#c4b9a6'},mage:{hair:'#cfd3dd',hs:'long',c1:'#51506a',c2:'#b8a4d8'},healer:{hair:'#7c7a86',hs:'bob',c1:'#a9a6b4',c2:'#6e5a8a'},shade:{hair:'#3f3a45',hs:'short',c1:'#5b3b48',c2:'#a8a06a'}};
const _sh={};function sheetFor(u){const k=u.key||u.look||u.j,key=k+u.j+u.team;if(_sh[key])return _sh[key];if(TD.jobs[u.j].m)return _sh[key]=beastSheet(u.j);const s=TD.cast[k]||{...FOE[u.j],skin:'#cdb7a6',eye:'#b8e6f0'};return _sh[key]=heroSheet({...s,job:u.j})}
function faceOf(u){const s=sheetFor(u),c=document.createElement('canvas');c.width=26;c.height=26;c.getContext('2d').drawImage(s,u.j==='wolf'?21:TD.jobs[u.j].m?11:11,u.j==='wolf'?6:TD.jobs[u.j].m?0:1,26,26,0,0,26,26);return c.toDataURL()}
