// 2.5D表示：立体の戦場に、板のドット絵を立てる
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const ST=.36,PX=.0335,DX=[1,0,-1,0],DY=[0,1,0,-1];
const rs=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const hex=(c,f)=>{const v=parseInt(c.slice(1),16),q=[v>>16,v>>8&255,v&255].map(x=>Math.max(0,Math.min(255,x*f|0)));return`rgb(${q})`};
// ---- 32×32のドット地面
const TOP={g:['#6fa044',.16],d:['#b08a58',.12],s:['#9a9790',.1],b:['#9a6c40',.1],n:['#e9f1f8',.05],i:['#a9d8ec',.08],t:['#7d7898',.09],m:['#7f9458',.15],w:['#3f8fb5',.1]},ORD='gdsbnitmw';
function atlas(){const c=document.createElement('canvas');c.width=32*4;c.height=32*9;const g=c.getContext('2d');[...ORD].forEach((k,r)=>{const[b,a]=TOP[k];for(let v=0;v<4;v++){const ox=v*32,oy=r*32,side=v>=2;const base=side?({g:'#86633f',d:'#86633f',s:'#7d7a74',b:'#7a5230',n:'#8d95a5',i:'#7fb4cf',t:'#5d5878',m:'#77756a',w:'#2f6f92'})[k]:b;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=hex(base,1+(rs(x+v*17+r*31,y+v*7)-.5)*a*2);g.fillRect(ox+x*2,oy+y*2,2,2)}
  const px=(f,x,y,w,h)=>{g.fillStyle=hex(base,f);g.fillRect(ox+x,oy+y,w,h)};
  if(side){if('stmn'.includes(k)){for(let y=0;y<32;y+=11){px(.68,0,y+10,32,1);px(1.18,0,y,32,1);for(let x=(y%2)*8;x<32;x+=16)px(.68,x,y,1,10)}}else if(k==='b'){for(let x=0;x<32;x+=8){px(.62,x,0,1,32);px(1.2,x+1,0,1,32)}}else for(let i=0;i<9;i++){const x=rs(i,v)*28|0,y=8+rs(i,v+5)*20|0;px(i%2?1.25:.7,x,y,3+rs(i,9)*3|0,2)}
    if(v===2&&(k==='g'||k==='n'||k==='m')){const t=TOP[k][0];for(let x=0;x<32;x+=2){const h=4+rs(x,r)*5|0;g.fillStyle=hex(t,.95+rs(x,3)*.12);g.fillRect(ox+x,oy,2,h);g.fillStyle=hex(t,.68);g.fillRect(ox+x,oy+h,2,2)}}}
  else{if('gm'.includes(k))for(let i=0;i<16;i++){const x=rs(i,v+r)*30|0,y=rs(i,v+r+9)*28|0;px(i%3?1.2:.78,x,y,1,3);px(i%3?1.12:.8,x+1,y+1,1,2)}
    if(k==='g'&&v)for(let i=0;i<3;i++){g.fillStyle=['#fff3c4','#f6b3c0','#ffe27a'][i];g.fillRect(ox+(rs(i,55)*28|0),oy+(rs(i,66)*28|0),2,2)}
    if(k==='s'||k==='t'){const n=k==='t'?16:11;for(let y=0;y<32;y+=n)for(let x=0;x<32;x+=n){px(.72,x,y+n-1,n,1);px(.72,x+n-1,y,1,n);px(1.16,x,y,n-1,1);px(1.1,x,y,1,n-1)}if(v)for(let i=0;i<4;i++)px(.7,8+i*3,10+i*(i%2?3:2),3,1)}
    if(k==='b')for(let y=0;y<32;y+=8){px(.6,0,y+7,32,1);px(1.2,0,y,32,1);px(.5,3,y+3,1,1);px(.5,28,y+3,1,1)}
    if(k==='i')for(let i=0;i<4;i++)px(1.18,4+i*6,6+i*5,8,1);if(k==='w')for(let i=0;i<7;i++)px(1.35,rs(i,v)*24|0,rs(i,v+4)*31|0,5+rs(i,3)*4|0,1);if(k==='d')for(let i=0;i<7;i++)px(i%2?1.2:.8,rs(i,v+2)*29|0,rs(i,v+8)*29|0,2,2)}}});
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.SRGBColorSpace;return t}
const TIME={day:{sun:['#fff0cf',3],hemi:['#cfe8ff','#8a9a62',1.5],dir:[-6,11,4],bloom:.12},mist:{sun:['#e8f0dc',1.9],hemi:['#dcebe6','#7f9270',1.75],dir:[-7,10,2],bloom:.2},dusk:{sun:['#ffad6b',3],hemi:['#a58cc4','#6b4d4a',1.15],dir:[-9,6,3],bloom:.3},rain:{sun:['#a9bfd8',1.2],hemi:['#8fa6c0','#4c5860',1.25],dir:[-5,11,4],bloom:.4},snow:{sun:['#fff6e6',2.4],hemi:['#dbe9f8','#a9b6c8',1.55],dir:[-7,10,5],bloom:.1},night:{sun:['#a99cff',1.7],hemi:['#7f78c8','#3b3260',1.25],dir:[-6,10,3],bloom:.55}};
export function makeView(canvas){
const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;
const scene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-5,5,5,-5,.1,80);const sun=new THREE.DirectionalLight(),hemi=new THREE.HemisphereLight();sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:40});sun.shadow.bias=-.0015;sun.shadow.normalBias=.03;scene.add(sun,sun.target,hemi);
const comp=new EffectComposer(R),rp=new RenderPass(scene,cam),bl=new UnrealBloomPass(new THREE.Vector2(256,256),.3,.5,.82),fin=new ShaderPass({uniforms:{tDiffuse:{value:null},px:{value:new THREE.Vector2()},vg:{value:.35}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 px;uniform float vg;void main(){float a=smoothstep(.24,.56,abs(v.y-.5))*2.6;vec3 c=texture2D(tDiffuse,v).rgb;if(a>.05){vec3 s=c;for(int i=0;i<12;i++){float t=float(i)*2.4,r=sqrt(float(i)+1.)*a;s+=texture2D(tDiffuse,v+vec2(cos(t),sin(t))*r*px).rgb;}c=s/13.;}vec2 q=v-.5;c*=1.-dot(q,q)*vg*1.6;gl_FragColor=vec4(c,1.);}`});
comp.addPass(rp);comp.addPass(bl);comp.addPass(new OutputPass());comp.addPass(fin);
const at=atlas(),lam=new THREE.MeshLambertMaterial({map:at,vertexColors:true}),flat=new THREE.MeshLambertMaterial({vertexColors:true});
let B=null,world=null,time='day',spr=new Map(),flames=[],wet=null;
const vp={w:1,h:1},want={x:6,z:6,y:1,s:9,a:Math.PI/4},cur={...want};let q=0,shake=0;
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;vp.w=w;vp.h=h;const p=Math.min(devicePixelRatio||1,2);R.setPixelRatio(p);R.setSize(w,h,false);comp.setPixelRatio(p);comp.setSize(w,h);bl.setSize(w*p/2,h*p/2);fin.uniforms.px.value.set(p/(w*p)*1.6,p/(h*p)*1.6)}
const Y=(x,y)=>B.ht(x,y)*ST-(B.tt[y*12+x]==='w'?.16:0);
function build(b){B=b;if(world){scene.remove(world);world.traverse(o=>{o.geometry?.dispose()})}for(const s of spr.values())scene.remove(s.g);spr.clear();flames=[];parts.forEach(p=>p.l=0);world=new THREE.Group();scene.add(world);time=B.ST.time;const T=TIME[time];sun.color.set(T.sun[0]);sun.intensity=T.sun[1];hemi.color.set(T.hemi[0]);hemi.groundColor.set(T.hemi[1]);hemi.intensity=T.hemi[2];sun.position.set(6+T.dir[0],T.dir[1],6+T.dir[2]);sun.target.position.set(6,0,6);bl.strength=T.bloom;
  const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,B.ST.sky[0]);gr.addColorStop(1,B.ST.sky[1]);g.fillStyle=gr;g.fillRect(0,0,4,128);scene.background=new THREE.CanvasTexture(c);scene.background.colorSpace=THREE.SRGBColorSpace;
  const P=[],N=[],UV=[],C=[],I=[];const quad=(v,n,r,k,v0,v1,cs)=>{const i=P.length/3;v.forEach(p=>P.push(...p));for(let j=0;j<4;j++){N.push(...n);C.push(cs[j],cs[j],cs[j])}const u0=(k*32+.05)/128,u1=(k*32+31.95)/128,a=1-(r*32+v0*32+.05)/288,z=1-(r*32+v1*32-.05)/288;UV.push(u0,a,u1,a,u1,z,u0,z);I.push(i,i+2,i+1,i,i+3,i+2)};
  const hg=(x,y)=>x<0||y<0||x>11||y>11?-9:B.ht(x,y);
  for(let y=0;y<12;y++)for(let x=0;x<12;x++){const t=B.tt[y*12+x],r=ORD.indexOf(t),h=B.ht(x,y),e=Y(x,y);const ao=(a,b)=>{let s=1;for(const[i,j]of[[a,0],[0,b],[a,b]])if(hg(x+i,y+j)>h)s-=.13;return s*(.95+rs(x,y)*.08)};
    quad([[x,e,y],[x+1,e,y],[x+1,e,y+1],[x,e,y+1]],[0,1,0],r,rs(x*3,y*5)<.28?1:0,0,1,[ao(-1,-1),ao(1,-1),ao(1,1),ao(-1,1)]);
    for(let k=0;k<4;k++){const nx=x+DX[k],ny=y+DY[k],o=hg(nx,ny),bot=o<-5?-1.3:Y(nx,ny);if(bot>=e-.01)continue;let top=e,f=1;while(top>bot+.001){const lo=Math.max(bot,top-1),n=[DX[k],0,DY[k]];const A={0:[[1,1],[1,0]],1:[[0,1],[1,1]],2:[[0,0],[0,1]],3:[[1,0],[0,0]]}[k];const s=.96-(e-top)*.16,s2=.96-(e-lo)*.16-(o>-5&&lo===bot?.16:0);quad([[x+A[0][0],top,y+A[0][1]],[x+A[1][0],top,y+A[1][1]],[x+A[1][0],lo,y+A[1][1]],[x+A[0][0],lo,y+A[0][1]]],n,r,f?2:3,0,top-lo,[s,s,s2,s2]);top=lo;f=0}}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geo.setIndex(I);const m=new THREE.Mesh(geo,lam);m.castShadow=m.receiveShadow=true;world.add(m);
  props();weather();for(const u of B.units)addUnit(u);for(const o of marks)world.add(o)}
// ---- 置物
function props(){const G=[],col=new THREE.Color();const add=(c,w,h,d,x,y,z,ry=0,j=.06)=>{const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();g.deleteAttribute('uv');g.rotateY(ry);g.translate(x,y+h/2,z);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i+=6){col.set(c).multiplyScalar(1+(rs(x*7+i,z*9+y*5)-.5)*j*2);for(let k=0;k<6;k++)a.set([col.r,col.g,col.b],(i+k)*3)}g.setAttribute('color',new THREE.BufferAttribute(a,3));G.push(g)};
  for(let y=0;y<12;y++)for(let x=0;x<12;x++){const o=B.ob[y*12+x],X=x+.5,Z=y+.5,e=Y(x,y),s=rs(x*5,y*11);
    if(o==='T'){const q=time==='dusk'?['#8c5a2f','#b5703a','#d0914a']:time==='mist'?['#3f6b4a','#55825a','#7aa36c']:['#3f7a37','#569645','#7fb656'],H=1.1+s*.5;add('#6b4a30',.18,H*.7,.18,X,e,Z);for(let i=0;i<9;i++){const a=i*2.4+s*6,r=i<1?0:.27,k=i%3;add(q[Math.min(2,(i/3|0)+(i%2?0:0))],.42-(i>6?.1:0),.32,.42-(i>6?.1:0),X+Math.cos(a)*r*(i>6?.5:1),e+H*.55+(i/3|0)*.27+rs(i,x)*.08,Z+Math.sin(a)*r*(i>6?.5:1),a,.1)}add(q[2],.3,.2,.3,X,e+H*.55+.86,Z,s)}
    if(o==='N'){const H=.5+s*.2;add('#5a4230',.16,H,.16,X,e,Z);for(let i=0;i<5;i++){const w=.86-i*.16;add('#3f6a5a',w,.18,w,X,e+H*.7+i*.26,Z,i*.4+s);add('#eef5fb',w*.94,.08,w*.94,X,e+H*.7+i*.26+.18,Z,i*.4+s)}}
    if(o==='R'){const c=time==='snow'?'#aab4c4':'#8d8a82';add(c,.7,.42,.62,X,e,Z,s*3);add(c,.42,.3,.44,X+.08,e+.36,Z-.05,s*5);add(time==='snow'?'#f2f7fc':'#7f9458',.4,.05,.4,X+.08,e+.64,Z-.05,s*5)}
    if(o==='C'){add('#a8763f',.62,.56,.62,X,e,Z,s*.6);add('#7a5128',.66,.08,.66,X,e+.5,Z,s*.6);add('#7a5128',.66,.08,.66,X,e,Z,s*.6);if(s>.5)add('#a8763f',.4,.38,.4,X+.05,e+.58,Z,s*3)}
    if(o==='F')for(let i=0;i<3;i++){add('#8a6238',.1,.55,.1,X,e,y+.15+i*.35);if(i<1){add('#9c7244',.06,.1,1,X,e+.18,Z);add('#9c7244',.06,.1,1,X,e+.4,Z)}}
    if(o==='P'){const c=time==='night'?'#6a6390':time==='dusk'?'#a89a90':'#9b9a94',H=s>.7&&time!=='night'?.9:1.9;add(c,.66,.18,.66,X,e,Z);add(c,.44,H,.44,X,e+.18,Z);if(H>1){add(c,.62,.16,.62,X,e+H+.18,Z)}else add(c,.3,.2,.34,X+.05,e+1.05,Z,.4)}
    if(o==='B'){add('#5d4530',.08,2.2,.08,X,e,Z);add('#a8352c',.5,1.1,.05,X+.25,e+1,Z);add('#e2b645',.16,.4,.06,X+.25,e+1.35,Z)}
    if(o==='L'){add('#4a4048',.34,.1,.34,X,e,Z);add('#4a4048',.12,.8,.12,X,e+.1,Z);add('#6a5a50',.34,.16,.34,X,e+.86,Z);const l=new THREE.PointLight(time==='night'?'#9f8bff':'#ff9a4a',time==='dusk'?4:7,4.5,1.6);l.position.set(X,e+1.4,Z);world.add(l);flames.push({l,x:X,y:e+1.05,z:Z,b:l.intensity})}
    if(o==='H'){add('#e3d3b0',.94,.95,.94,X,e,Z);for(const k of[-.44,.44])for(const j of[-.44,.44])add('#7a5434',.1,.98,.1,X+k,e,Z+j);add('#7a5434',.98,.08,.98,X,e+.5,Z);add('#6b4527',.26,.5,.04,X-.12,e,Z+.48);add('#6b4527',.04,.5,.26,X+.48,e,Z);add('#ffe9a0',.18,.18,.05,X+.25,e+.62,Z+.47);for(let i=0;i<5;i++)add(i%2?'#b5563a':'#c4633f',1.16,.15,1.16-i*.25,X,e+.95+i*.14,Z);add('#8d8a82',.18,.5,.18,X+.25,e+1.2,Z-.2)}
    if(o==='.'&&'gm'.includes(B.tt[y*12+x])&&s>.55)for(let i=0;i<4;i++){const a=x+.12+rs(i,x+y)*.76,b=y+.12+rs(i+9,x*y)*.76,c=['#7db04e','#5f9440','#94c25c'][i%3];add(c,.035,.12+rs(i,3)*.09,.035,a,e,b);add(c,.035,.09,.035,a+.05,e,b+.03);if(i===0&&time==='day')add('#fff0b8',.06,.05,.06,a,e+.17,b)}}
  if(G.length){const m=new THREE.Mesh(mergeGeometries(G),flat);m.castShadow=m.receiveShadow=true;world.add(m)}}
function weather(){wet=null;if(time==='day'||time==='dusk')return;const n=time==='rain'?420:time==='snow'?260:60,rain=time==='rain';const g=rain?new THREE.BoxGeometry(.012,.42,.012):new THREE.BoxGeometry(.05,.05,.05),m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:rain?'#b9d2ea':time==='snow'?'#ffffff':time==='night'?'#b8a8ff':'#f4ffe0',transparent:true,opacity:rain?.42:.85}),n);m.frustumCulled=false;world.add(m);wet={m,n,k:time,p:Array.from({length:n},(_,i)=>[rs(i,1)*15-1.5,rs(i,2)*9,rs(i,3)*15-1.5,rs(i,4)])}}
// ---- 駒
const pg=new THREE.PlaneGeometry(48*PX,48*PX);pg.translate(0,24*PX-3*PX,0);{const n=pg.attributes.normal;for(let i=0;i<4;i++)n.setXYZ(i,0,1,0)}
const sh=new THREE.CircleGeometry(.3,12);sh.rotateX(-Math.PI/2);const shm=new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.3,depthWrite:false});
const rg=new THREE.RingGeometry(.33,.43,24);rg.rotateX(-Math.PI/2);const rm=[new THREE.MeshBasicMaterial({color:'#5fc3ff',transparent:true,opacity:.85,depthWrite:false}),new THREE.MeshBasicMaterial({color:'#ff6a55',transparent:true,opacity:.85,depthWrite:false})];
function addUnit(u){const t=new THREE.CanvasTexture(sheetFor(u));t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(1/9,.5);
  const m=new THREE.Mesh(pg,new THREE.MeshLambertMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide,emissive:'#fff',emissiveMap:t,emissiveIntensity:.16})),sil=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({map:t,alphaTest:.5,color:u.team?'#ff8a7a':'#7fb8ff',transparent:true,opacity:.42,depthFunc:THREE.GreaterDepth,depthWrite:false}));m.castShadow=true;sil.renderOrder=3;const g=new THREE.Group(),s=new THREE.Mesh(sh,shm),r=new THREE.Mesh(rg,rm[u.team]);s.position.y=.02;r.position.y=.025;const k={dragon:2,golem:1.25,wolf:1.05}[u.j]||1;m.scale.setScalar(k);sil.scale.setScalar(k);s.scale.setScalar(k);r.scale.setScalar(k>1.5?1.15:1);g.add(m,sil,s,r);scene.add(g);
  spr.set(u.id,{g,m,sil,t,u,x:u.x+.5,z:u.y+.5,y:Y(u.x,u.y),f:u.f,fr:-1,k,ph:u.id*.37,fl:0})}
const wait=ms=>new Promise(r=>jobs.push({t:ms/1000,f:r})),jobs=[];let spd=1;
const tw=(ms,f)=>new Promise(r=>tws.push({t:0,d:ms/1000,f,r})),tws=[];
async function walk(u,p,sfx){const s=spr.get(u.id);s.fr=2;for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[c,d]=p[i],y0=Y(a,b),y1=Y(c,d),hop=Math.abs(y1-y0)>.1;s.f=DX.findIndex((_,k)=>a+DX[k]===c&&b+DY[k]===d);sfx?.();await tw(hop?230:150,t=>{s.x=a+.5+(c-a)*t;s.z=b+.5+(d-b)*t;s.y=y0+(y1-y0)*(hop?Math.min(1,t*1.4):t)+(hop?Math.sin(t*3.14)*.35:0);s.fr=t<.5?2:3});}s.fr=-1;place(u)}
function place(u){const s=spr.get(u.id);s.x=u.x+.5;s.z=u.y+.5;s.y=Y(u.x,u.y);s.f=u.f}
const slide=(u,x,y)=>{const s=spr.get(u.id),a=s.x,b=s.z,c=s.y,d=Y(x,y);return tw(260,t=>{s.x=a+(x+.5-a)*t;s.z=b+(y+.5-b)*t;s.y=c+(d-c)*t*t}).then(()=>place(u))};
function pose(u,f){spr.get(u.id).fr=f}function flash(u,c='#fff'){const s=spr.get(u.id);s.fl=.22;s.m.material.emissive.set(c)}
async function leap(u,x,y){const s=spr.get(u.id),X=s.x,Z=s.z,H=s.y,h=Y(x,y);s.fr=6;await tw(420,t=>{s.x=X+(x+.5-X)*t;s.z=Z+(y+.5-Z)*t;s.y=H+(h+.4-H)*t+Math.sin(t*3.14)*2.6;if(t>.6)s.fr=5});return()=>tw(260,t=>{s.x=x+.5+(X-x-.5)*t;s.z=y+.5+(Z-y-.5)*t;s.y=h+.4+(H-h-.4)*t+Math.sin(t*3.14)*.9;s.fr=2}).then(()=>{place(u);s.fr=-1})}
async function warp(u){const s=spr.get(u.id);for(let i=0;i<14;i++)spawn(s.x+rs(i,1)-.5,s.y+rs(i,2)*1.2,s.z+rs(i,3)-.5,'#5d5a8c',.5,0,.6,0,.1);await tw(180,t=>s.m.scale.x=s.k*(1-t));place(u);await tw(180,t=>s.m.scale.x=s.k*t);s.m.scale.x=s.k}
// ---- 粒と光
const PN=420,pm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),PN);pm.frustumCulled=false;for(let i=0;i<PN;i++)pm.setColorAt(i,new THREE.Color());scene.add(pm);const parts=Array.from({length:PN},()=>({l:0}));let pi=0;const tc=new THREE.Color(),M=new THREE.Matrix4();
function spawn(x,y,z,c,vx,vy,vz,g=3,s=.08,l=.6){const p=parts[pi=(pi+1)%PN];Object.assign(p,{x,y,z,vx,vy,vz,g,s,l,L:l});pm.setColorAt(pi,tc.set(c));pm.instanceColor.needsUpdate=true}
const lamp=new THREE.PointLight('#fff',0,7,1.4);scene.add(lamp);let lt=0;const glow=(x,y,z,c,i=16)=>{lamp.position.set(x,y,z);lamp.color.set(c);lt=i};
const bm=new THREE.MeshBasicMaterial({color:'#fffbd0'});
function burst(x,y,kind,h=.6){const X=x+.5,Z=y+.5,e=Y(x,y);const S=(n,f)=>{for(let i=0;i<n;i++)f(Math.random()*6.28,Math.random(),i)};
  if(kind==='hit'){S(12,(a,r)=>spawn(X,e+h,Z,['#fff','#ffe07a','#ff9a4a'][r*3|0],Math.cos(a)*(1+r*2),1+r*2,Math.sin(a)*(1+r*2),6,.07,.4))}
  if(kind==='fire'){glow(X,e+1,Z,'#ff7a2a',22);S(26,(a,r)=>spawn(X+Math.cos(a)*r*.4,e+.1,Z+Math.sin(a)*r*.4,['#ffef9a','#ffae3a','#ff5f2a','#c2331f'][r*4|0],Math.cos(a)*.4,2+Math.random()*2.5,Math.sin(a)*.4,-.5,.16,.75))}
  if(kind==='ice'){glow(X,e+1,Z,'#8fe0ff',12);S(22,(a,r)=>spawn(X+Math.cos(a)*.5*r,e+1.6*Math.random(),Z+Math.sin(a)*.5*r,['#fff','#c4f0ff','#7fcdf2'][r*3|0],Math.cos(a)*.7,-.2+r,Math.sin(a)*.7,2,.13,.8))}
  if(kind==='bolt'){glow(X,e+1.5,Z,'#cfd8ff',45);shake=.18;let px=X,pz=Z;for(let i=0;i<34;i++){px+=(Math.random()-.5)*.22;pz+=(Math.random()-.5)*.22;spawn(px,e+i*.16,pz,i%3?'#fffbd0':'#a9b8ff',0,0,0,0,.13,.32)}S(12,(a,r)=>spawn(X,e+.1,Z,'#dfe6ff',Math.cos(a)*3,1+r*2,Math.sin(a)*3,5,.07,.4))}
  if(kind==='heal'){glow(X,e+1,Z,'#b8ffb0',10);S(18,(a,r)=>spawn(X+Math.cos(a)*.42,e+r*.4,Z+Math.sin(a)*.42,['#eaffc8','#8cf09a','#fff2a8'][r*3|0],0,1+r*1.4,0,-.2,.08,1))}
  if(kind==='light'){glow(X,e+1,Z,'#fff2b0',34);for(let i=0;i<30;i++)spawn(X+(Math.random()-.5)*.35,e+i*.12,Z+(Math.random()-.5)*.35,'#fff6c8',0,.4,0,0,.11,.6)}
  if(kind==='buff')S(16,(a,r,i)=>spawn(X+Math.cos(i*.39)*.5,e+.05,Z+Math.sin(i*.39)*.5,'#9fd4ff',0,1.6,0,0,.07,.7));
  if(kind==='dust')S(7,(a,r)=>spawn(X,e+.05,Z,'#cbbf9f',Math.cos(a)*1.2,.5+r*.6,Math.sin(a)*1.2,3,.08,.4));
  if(kind==='dead'){S(26,(a,r)=>spawn(X+Math.cos(a)*.3*r,e+Math.random()*1.2,Z+Math.sin(a)*.3*r,['#d8e2ea','#aebccb','#fff'][r*3|0],Math.cos(a)*.3,.8+r,Math.sin(a)*.3,-.3,.1,1.2))}}
async function arrow(u,x,y,c='#fff2c8'){const s=spr.get(u.id),a=[s.x,s.y+.8,s.z],b=[x+.5,Y(x,y)+.6,y+.5],d=Math.hypot(b[0]-a[0],b[2]-a[2]);await tw(120+d*55,t=>{const h=Math.sin(t*3.14)*d*.16;spawn(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,a[2]+(b[2]-a[2])*t,c,0,0,0,0,.09,.16)})}
async function meteor(x,y){const X=x+.5,Z=y+.5,e=Y(x,y);for(let n=0;n<4;n++){const a=X+(Math.random()-.5)*2.4*(n?1:0),b=Z+(Math.random()-.5)*2.4*(n?1:0);await tw(190,t=>{for(let i=0;i<3;i++)spawn(a-3*(1-t)+(Math.random()-.5)*.2,e+6*(1-t),b-2*(1-t),['#fff2a0','#ff9a3a','#ff5a2a'][i],0,0,0,0,.24,.25)});glow(a,e+1,b,'#ff8a3a',34);shake=.22;for(let i=0;i<16;i++){const q=Math.random()*6.28;spawn(a,e+.2,b,['#ffd27a','#ff7a2a','#8a5a3a'][i%3],Math.cos(q)*3,2+Math.random()*2,Math.sin(q)*3,7,.14,.5)}}}
// ---- マスの印
const mt=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle='rgba(255,255,255,.42)';g.fillRect(1,1,30,30);g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(2,2,28,28);const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;return t})();
const mg=new THREE.PlaneGeometry(.98,.98);mg.rotateX(-Math.PI/2);const MC={move:'#4fb2ff',foe:'#ff4f3a',aim:'#ffb13a',area:'#ff5a2a',good:'#6fe07a',dest:'#ffffff',now:'#fff2a0'},marks=[];
for(let i=0;i<144;i++){const m=new THREE.Mesh(mg,new THREE.MeshBasicMaterial({map:mt,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.visible=false;m.renderOrder=1;marks.push(m)}
function mark(map){marks.forEach((m,i)=>{const k=map.get(i);m.visible=!!k;if(k){m.material.color.set(MC[k]);m.position.set(i%12+.5,Y(i%12,i/12|0)+.03,(i/12|0)+.5);m.k=k}})}
// ---- カメラ
function focus(x,y,s){want.x=x+.5;want.z=y+.5;want.y=Y(Math.round(x),Math.round(y))+.5;if(s)want.s=s}
function turn(d){q+=d;want.a=Math.PI/4+q*Math.PI/2}
function pan(dx,dy){const u=want.s*2/vp.h,r=dx*u,f=dy*u/Math.sin(.6),c=Math.cos(cur.a),s=Math.sin(cur.a);want.x=Math.max(0,Math.min(12,want.x-r*c-f*s));want.z=Math.max(0,Math.min(12,want.z+r*s-f*c));cur.x=want.x;cur.z=want.z}
function zoom(k){want.s=Math.max(3.2,Math.min(9.5,want.s*k))}
const ray=new THREE.Raycaster(),v2=new THREE.Vector2(),v3=new THREE.Vector3();
function pick(px,py){v2.set(px/vp.w*2-1,1-py/vp.h*2);ray.setFromCamera(v2,cam);let b=null;for(const s of spr.values()){if(s.u.hp<=0)continue;screen(s.x,s.y+.65*s.k,s.z,sc);const d=Math.hypot(sc.x-px,(sc.y-py)*.8),R=vp.h/want.s/2*.52*s.k;if(d<R&&(!b||d<b.d))b={d,u:s.u}}
  const h=ray.intersectObject(world.children[0])[0];let t=null;if(h){const p=h.point.addScaledVector(h.face.normal,-.02);const x=Math.floor(p.x),y=Math.floor(p.z);if(x>=0&&y>=0&&x<12&&y<12)t=[x,y]}return{u:b?.u,t}}
const sc={};function screen(x,y,z,o){v3.set(x,y,z).project(cam);o.x=(v3.x*.5+.5)*vp.w;o.y=(.5-v3.y*.5)*vp.h;return o}
let last=0;
function tick(now){const rd=Math.max(0,Math.min(.05,(now-last)/1000||0));last=now;const dt=rd*spd,T=now/1000;
  for(let i=tws.length-1;i>=0;i--){const w=tws[i];w.t+=dt;const k=Math.min(1,w.t/w.d);w.f(k);if(k>=1){tws.splice(i,1);w.r()}}for(let i=jobs.length-1;i>=0;i--)if((jobs[i].t-=dt)<=0)jobs.splice(i,1)[0].f();
  const e=1-Math.exp(-rd*6);for(const k in cur)cur[k]+=(want[k]-cur[k])*e;const as=vp.w/vp.h,s=cur.s;cam.left=-s*as;cam.right=s*as;cam.top=s;cam.bottom=-s;cam.updateProjectionMatrix();shake=Math.max(0,shake-rd*.5);const pt=.6,D=24,ca=Math.sin(cur.a),cb=Math.cos(cur.a),jx=(Math.random()-.5)*shake;cam.position.set(cur.x+ca*Math.cos(pt)*D+jx,cur.y+Math.sin(pt)*D+jx,cur.z+cb*Math.cos(pt)*D);cam.lookAt(cur.x+jx,cur.y,cur.z);cam.updateMatrixWorld();
  if(!B)return;
  for(const s of spr.values()){const u=s.u,dx=DX[s.f],dz=DY[s.f],r=dx*cb-dz*ca,b=-(dx*ca+dz*cb),back=b>.1,mon=TD.jobs[u.j].m;let fr=s.fr>=0?s.fr:u.hp<=0&&!s.hold?8:Math.sin(T*3.2+s.ph)>0?0:1;const mir=mon||!back?r<0:r>0;s.t.repeat.x=(mir?-1:1)/9;s.t.offset.set((fr+(mir?1:0))/9,back?0:.5);s.g.position.set(s.x,s.y,s.z);s.m.rotation.y=s.sil.rotation.y=cur.a;if(s.fl>0){s.fl-=dt;s.m.material.emissiveIntensity=s.fl>0?1.6:.16;if(s.fl<=0)s.m.material.emissive.set('#fff')}const gone=u.hp<=0&&!s.hold&&u.team===1;if(gone){s.go=(s.go||0)+dt*1.6;s.m.material.opacity=1-s.go;s.m.material.transparent=true;s.m.material.alphaTest=Math.max(.02,.5*(1-s.go));s.g.visible=s.go<1}s.g.children[3].visible=s.sil.visible=u.hp>0||!!s.hold}
  for(const f of flames){f.l.intensity=f.b*(.85+Math.sin(T*9+f.x*7)*.09+Math.sin(T*23+f.z)*.06);if(Math.random()<rd*22)spawn(f.x+(Math.random()-.5)*.14,f.y,f.z+(Math.random()-.5)*.14,time==='night'?['#efe6ff','#a88bff','#6f5be0'][Math.random()*3|0]:['#fff0a0','#ffae3a','#ff6a2a'][Math.random()*3|0],0,.7+Math.random()*.6,0,-.3,.11,.5)}
  if(wet){const a=wet;for(let i=0;i<a.n;i++){const p=a.p[i];if(a.k==='rain')p[1]-=rd*13;else if(a.k==='snow'){p[1]-=rd*(.7+p[3]*.6);p[0]+=Math.sin(T+i)*rd*.4}else{p[1]+=Math.sin(T*.8+i)*rd*.2;p[0]+=Math.cos(T*.5+i*2)*rd*.25}if(p[1]<-.6)p[1]+=9;const z=a.k==='rain'||a.k==='snow'?1:.5+.5*Math.sin(T*2+i);M.makeScale(z,z,z);M.setPosition(p[0],p[1],p[2]);a.m.setMatrixAt(i,M)}a.m.instanceMatrix.needsUpdate=true}
  parts.forEach((p,i)=>{if(p.l>0){p.l-=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const k=Math.max(0,p.s*Math.min(1,p.l/p.L*1.8));M.makeScale(k,k,k);M.setPosition(p.x,p.y,p.z)}else M.makeScale(0,0,0);pm.setMatrixAt(i,M)});pm.instanceMatrix.needsUpdate=true;
  lt*=Math.exp(-dt*7);lamp.intensity=lt;const pu=.72+.2*Math.sin(T*4.5);for(const m of marks)if(m.visible)m.material.opacity=m.k==='move'?.62:pu;
  comp.render()}
new ResizeObserver(resize).observe(canvas);resize();
return{build,tick,walk,slide,place,pose,flash,leap,warp,burst,arrow,meteor,mark,focus,turn,pan,zoom,pick,screen,wait,spr,want,cur,vp,comp,Y,get spd(){return spd},set spd(v){spd=v},quake(){shake=.25},tws,jobs}}
