// 戦闘のルール。画面には触らない
function makeBattle(TD,st,party,opt={}){
const W=12,H=12,rnd=opt.rnd||Math.random,ST=TD.stages[st];
const hh=[],tt=[],bl=[],ob=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){hh.push(+ST.h[y][x]);tt.push(ST.t[y][x]);const o=ST.o[y][x];ob.push(o);bl.push(o!=='.'||ST.t[y][x]==='w')}
const id=(x,y)=>y*W+x,inn=(x,y)=>x>=0&&y>=0&&x<W&&y<H,DX=[1,0,-1,0],DY=[0,1,0,-1];
const ht=(x,y)=>hh[id(x,y)],man=(a,b,x,y)=>Math.abs(a-x)+Math.abs(b-y);
function stats(j,lv){const s=TD.jobs[j].s,g=1+(lv-1)*.09;return{mhp:Math.round(s[0]*(1+(lv-1)*.11)),mmp:Math.round(s[1]*(1+(lv-1)*.05)),at:s[2]*g,mg:s[3]*g,df:s[4]*g,rs:s[5]*g,sp:s[6]+(lv-1)*.12,mv:s[7],jp:s[8],ev:s[9]}}
const learned=(j,jl)=>TD.jobs[j].k.slice(0,Math.min(4,jl));
const units=[];let n=0;
function mk(o){const u={id:n++,ct:rnd()*30,st:{},f:o.team?1:3,...stats(o.j,o.lv),...o};u.hp=u.mhp;u.mp=u.mmp;units.push(u);return u}
party.forEach((p,i)=>{const[x,y]=ST.p[i];mk({team:0,key:p.key,n:p.n,j:p.j,lv:p.lv,x,y,sk:['atk',...learned(p.j,p.jl[p.j]||1),...(p.sub&&p.sub!==p.j?learned(p.sub,p.jl[p.sub]||1):[])]})});
ST.e.forEach(e=>{const l=e[4]+(opt.bonus||0);mk({team:1,j:e[0],x:e[1],y:e[2],n:e[3],lv:l,look:e[5],boss:e[3]===ST.boss,sk:['atk',...learned(e[0],l>=6?4:l>=4?3:l>=2?2:1)]});const u=units.at(-1),q=opt.easy?[.75,.74]:[.9,.85];u.mhp=u.hp=Math.round(u.mhp*q[0]*(u.boss&&u.j!=='dragon'?1.45:1));u.at*=q[1];u.mg*=q[1]});
const at=(x,y)=>units.find(u=>u.x===x&&u.y===y&&u.hp>0),alive=t=>units.filter(u=>u.team===t&&u.hp>0);
const spd=u=>u.sp*(u.st.slow?.6:1);
function next(){let g=0;while(g++<2000){const r=units.filter(u=>u.hp>0&&u.ct>=100).sort((a,b)=>b.ct-a.ct||a.id-b.id)[0];if(r){r.moved=r.acted=false;r.ox=r.x;r.oy=r.y;r.of=r.f;return r}for(const u of units)if(u.hp>0)u.ct+=spd(u)}}
function order(k=9){const c=units.filter(u=>u.hp>0).map(u=>({u,ct:u.ct,s:spd(u)})),o=[];let g=0;while(o.length<k&&g++<3000){const r=c.filter(a=>a.ct>=100).sort((a,b)=>b.ct-a.ct||a.u.id-b.u.id)[0];if(r){o.push(r.u);r.ct-=90}else for(const a of c)a.ct+=a.s}return o}
function reach(u){const d=new Map([[id(u.x,u.y),0]]),pv=new Map(),q=[[u.x,u.y]];while(q.length){const[x,y]=q.shift(),c=d.get(id(x,y));if(c>=u.mv)continue;for(let k=0;k<4;k++){const a=x+DX[k],b=y+DY[k];if(!inn(a,b)||bl[id(a,b)]||d.has(id(a,b))||Math.abs(ht(a,b)-ht(x,y))>u.jp)continue;const o=at(a,b);if(o&&o.team!==u.team)continue;d.set(id(a,b),c+1);pv.set(id(a,b),id(x,y));q.push([a,b])}}
  const out=new Map();for(const[i,c]of d){const o=at(i%W,i/W|0);if(!o||o===u)out.set(i,c)}return{out,pv}}
function path(u,x,y,r=reach(u)){let i=id(x,y);if(!r.out.has(i))return null;const p=[[x,y]];while(r.pv.has(i)){i=r.pv.get(i);p.unshift([i%W,i/W|0])}return p}
const S=k=>TD.skills[k],range=(u,k)=>S(k).r||TD.jobs[u.j].r;
// (x,y)に立つuが技kでねらえるマス
function aims(u,k,x=u.x,y=u.y){const s=S(k),[a,b]=range(u,k),o=[];if(b===0)return[[x,y]];const w=TD.jobs[u.j].w,far=k==='atk'&&w==='bow';
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const d=man(i,j,x,y);if(d<a||d>b)continue;if(tt[id(i,j)]==='w'&&!s.a||ob[id(i,j)]!=='.'&&!s.a)continue;if(s.line&&i!==x&&j!==y)continue;const dh=Math.abs(ht(i,j)-ht(x,y));if(s.t==='phys'&&!s.jump&&!s.warp&&b<=2&&dh>(b===2?4:3))continue;o.push([i,j])}return o}
function area(u,k,x,y,ux=u.x,uy=u.y){const s=S(k);if(s.line){const dx=Math.sign(x-ux),dy=Math.sign(y-uy),o=[];for(let i=1;i<=s.r[1];i++){const a=ux+dx*i,b=uy+dy*i;if(!inn(a,b)||Math.abs(ht(a,b)-ht(ux,uy))>4)break;o.push([a,b])}return o}
  const r=s.a||0,o=[];for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++)if(inn(i,j)&&man(i,j,x,y)<=r&&Math.abs(ht(i,j)-ht(x,y))<=4)o.push([i,j]);return o}
const dead=(x,y)=>units.find(u=>u.x===x&&u.y===y&&u.hp<=0);
function targets(u,k,x,y,ux=u.x,uy=u.y){const s=S(k),o=[];if(s.t==='raise'){const d=dead(x,y);return d&&d.team===u.team&&!at(x,y)?[d]:[]}if(s.self)return[u];
  for(const[a,b]of area(u,k,x,y,ux,uy)){let t=units.find(q=>q.hp>0&&(q===u?a===ux&&b===uy:q.x===a&&q.y===b));if(!t)continue;if(s.ally&&t.team!==u.team)continue;if(!s.ally&&(t===u||(s.foe||s.line||!s.a)&&t.team===u.team))continue;o.push(t)}return o}
function side(t,ux,uy){const dx=ux-t.x,dy=uy-t.y;const d=Math.abs(dx)>=Math.abs(dy)?(dx>0?0:2):(dy>0?1:3);const q=(d-t.f+4)%4;return q===0?0:q===2?2:1}
function calc(u,k,t,ux=u.x,uy=u.y){const s=S(k);if(s.t==='heal')return{heal:Math.round(u.mg*s.p*1.75+6),hit:100};if(s.t==='raise')return{heal:Math.round(t.mhp*s.p),hit:100};if(s.t==='buff')return{hit:100,st:s.st};
  const mag=s.t==='mag',sd=s.warp?2:side(t,ux,uy);let d=mag?u.mg*s.p*1.85-t.rs*.85:u.at*s.p*1.9-t.df*(t.st.soft?.45:.9);let hit=mag||s.sure?100:Math.round(97-(t.ev+(t.st.evad?35:0))*[1,.5,0][sd]);
  if(!mag)d*=[1,1.15,1.4][sd];d*=1+Math.max(-.2,Math.min(.3,(ht(ux,uy)-ht(t.x,t.y))*.07));if(t.st.prot)d*=.65;return{dmg:Math.max(1,Math.round(d)),hit,side:sd,st:s.st}}
const face=(u,x,y)=>{const dx=x-u.x,dy=y-u.y;if(dx||dy)u.f=Math.abs(dx)>=Math.abs(dy)?(dx>0?0:2):(dy>0?1:3)};
function move(u,x,y){const p=path(u,x,y);if(!p)return null;if(p.length>1){const[a,b]=p.at(-2);u.x=x;u.y=y;u.f=DX.findIndex((_,k)=>a+DX[k]===x&&b+DY[k]===y)}u.moved=true;return p}
function undo(u){u.x=u.ox;u.y=u.oy;u.f=u.of;u.moved=false}
function hurt(t,d,r){t.hp=Math.max(0,t.hp-d);if(t.hp<=0){t.st={};r.ko=true}}
function act(u,k,x,y){const s=S(k),ev=[];const ts=targets(u,k,x,y);if(!ts.length||u.mp<s.mp)return null;u.mp-=s.mp;u.acted=true;let warp=null;
  if(s.warp){const t=ts[0];const c=[(t.f+2)%4,(t.f+1)%4,(t.f+3)%4,t.f].map(f=>[t.x+DX[f],t.y+DY[f]]).find(([a,b])=>inn(a,b)&&!bl[id(a,b)]&&(!at(a,b)||at(a,b)===u));if(c){[u.x,u.y]=c;warp=c}}
  face(u,x,y);for(const t of ts){const c=calc(u,k,t),r={u:t,side:c.side};ev.push(r);if(c.heal!=null){const b=t.hp;t.hp=Math.min(t.mhp,t.hp+c.heal);r.heal=t.hp-b;if(s.t==='raise'){r.raise=1;t.ct=0}continue}if(s.t==='buff'){t.st[s.st]=3;r.st=s.st;continue}
    if(rnd()*100>=c.hit){r.miss=1;continue}let d=Math.round(c.dmg*(.92+rnd()*.16));if(rnd()<.06){d=Math.round(d*1.5);r.crit=1}r.dmg=d;hurt(t,d,r);if(t.hp>0&&s.st){t.st[s.st]=3;r.st=s.st}
    if(t.hp>0&&s.push&&t.j!=='dragon'){const dx=Math.sign(t.x-u.x),dy=dx?0:Math.sign(t.y-u.y),a=t.x+dx,b=t.y+dy;if(inn(a,b)&&!bl[id(a,b)]&&!at(a,b)&&ht(a,b)<=ht(t.x,t.y)){const f=ht(t.x,t.y)-ht(a,b);t.x=a;t.y=b;r.push=[a,b];if(f>=2){r.fall=f*4;hurt(t,f*4,r)}}}}
  const gain=k==='atk'||s.mp?1:0;u.xp=(u.xp||0)+(gain?12:0)+ev.filter(e=>e.ko&&e.u.team!==u.team).length*14;return{ev,warp,s,k}}
function finish(u){u.ct-=u.moved&&u.acted?100:u.moved||u.acted?88:72;let r=null;if(u.st.pois&&u.hp>0){const d=Math.max(1,Math.round(u.mhp*.08));u.hp=Math.max(1,u.hp-d);r={pois:d}}for(const k in u.st)if(--u.st[k]<=0)delete u.st[k];u.mp=Math.min(u.mmp,u.mp+3+Math.round(u.mmp*.05));
  const e=alive(1-u.team).sort((a,b)=>man(a.x,a.y,u.x,u.y)-man(b.x,b.y,u.x,u.y))[0];if(e&&!u.acted)face(u,e.x,e.y);return r}
function result(){if(!alive(0).length)return'lose';if(ST.boss?!units.some(u=>u.boss&&u.hp>0):!alive(1).length)return'win';return null}
// ---- 考える
function value(u,k,ts,ux,uy){let v=0;const s=S(k);for(const t of ts){const c=calc(u,k,t,ux,uy);if(s.t==='raise'){v+=55;continue}if(c.heal!=null){const m=Math.min(c.heal,t.mhp-t.hp);v+=m*(t.hp<t.mhp*.45?1.7:.7)-3;continue}if(s.t==='buff'){v+=t.st[s.st]?0:alive(1-u.team).some(e=>man(e.x,e.y,t.x,t.y)<=5)?6:0;continue}
    let e=c.dmg*c.hit/100;if(c.dmg>=t.hp)e=t.hp+22*c.hit/100;if(s.st&&!t.st[s.st])e+=4;if(t.boss)e*=1.15;v+=t.team===u.team?-e*1.6:e}return v-s.mp*.25}
function think(u,only){const R=reach(u),foes=alive(1-u.team);let b=null;for(const i of R.out.keys()){const x=i%W,y=i/W|0;if(u.moved&&(x!==u.x||y!==u.y))continue;const danger=foes.reduce((s,e)=>s+(man(e.x,e.y,x,y)<=2?1:0),0)*(['mage','healer','archer'].includes(u.j)?2.2:.3);const base=ht(x,y)*.35-danger-R.out.get(i)*.05;
    for(const k of only?[only]:u.sk){const s=S(k);if(u.mp<s.mp)continue;for(const[a,c]of aims(u,k,x,y)){const ts=targets(u,k,a,c,x,y);if(!ts.length)continue;const v=value(u,k,ts,x,y);if(v>2&&(!b||v+base>b.v))b={v:v+base,x,y,k,tx:a,ty:c}}}}
  return b}
function dmap(u){const e=alive(1-u.team),d=new Map(),q=e.map(t=>[t.x,t.y]);q.forEach(([x,y])=>d.set(id(x,y),0));while(q.length){const[x,y]=q.shift();for(let k=0;k<4;k++){const a=x+DX[k],b=y+DY[k];if(!inn(a,b)||bl[id(a,b)]||d.has(id(a,b))||Math.abs(ht(a,b)-ht(x,y))>u.jp)continue;d.set(id(a,b),d.get(id(x,y))+1);q.push([a,b])}}return d}
function approach(u){const d=dmap(u),R=reach(u);let b=null,bv=1e9;const keep=['mage','healer','archer'].includes(u.j)?3:1;for(const i of R.out.keys()){const v=Math.abs((d.get(i)??50)-keep)-ht(i%W,i/W|0)*.1;if(v<bv){bv=v;b=i}}return b==null?null:[b%W,b/W|0]}
// 敵をタップしたとき：近づいて攻撃する最良の手
function planOn(u,t,k='atk'){const R=reach(u);let b=null;for(const i of R.out.keys()){const x=i%W,y=i/W|0;if(u.moved&&(x!==u.x||y!==u.y))continue;for(const[a,c]of aims(u,k,x,y)){const ts=targets(u,k,a,c,x,y);if(!ts.includes(t))continue;const v=value(u,k,ts,x,y)-R.out.get(i)*.1+ht(x,y)*.1;if(!b||v>b.v)b={v,x,y,k,tx:a,ty:c}}}return b}
return{W,H,ST,units,hh,tt,ob,bl,ht,at,alive,next,order,reach,path,aims,area,targets,calc,move,undo,act,finish,result,think,approach,planOn,face,S,range,id,man,stats}}
if(typeof module!=='undefined')module.exports=makeBattle;
