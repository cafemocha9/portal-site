/* Original, procedurally built diner. All geometry and printed artwork are local. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const stations = [
    { id: "register", label: "レジ", x: 2, z: -0.35 },
    ...Diner.kitchenStations,
    { id: "storage", label: "倉庫", x: -5.5, z: -4.8 },
    { id: "clean", label: "清掃用具（オーブン横）", x: 7.96, z: -5.55 },
    { id: "rest", label: "休憩室", x: -10.15, z: -4.7 },
    { id: "interview", label: "面接室", x: -10.15, z: -1.35 }
  ];
  const spawn = { x: 2, z: 3.45, yaw: -0.24 };
  const obstacles = [[-4.5,3.35,-2.4,-0.88],[-7.9,-3.9,-6.95,-5.65],[-3.75,3.5,-6.95,-5.75],[5.9,7.9,4.2,6.7],[-7.9,-5.1,0.3,2.2],[-7.9,-5.1,3.25,5.35]];
  const doors=Diner.roomDoors;
  const plant={x:-7.54,z:(doors[0]+doors[1])/2};
  obstacles.push([plant.x-.23,plant.x+.23,plant.z-.23,plant.z+.23],[7.71,8.21,-6.82,-6.18]);
  for(const row of Diner.tableRows)obstacles.push([9.43,11.31,row-1.16,row+1.16]);
  obstacles.push([13.55,14.42,-6.34,6.34]);
  for(const z of Diner.counterStools)obstacles.push([12.78,13.22,z-.22,z+.22]);
  obstacles.push([3.51,7.52,-6.99,-5.86],[-12.5,-11.8,-6.7,-3.3],[-12.2,-11.0,-2.3,-.65]);
  function canMove(x,z){
    if(!Number.isFinite(x+z)||Math.abs(z)>=6.66||x>=14.12||x<=-12.55)return false;
    if(x< -7.65){
      if(z< -6.62||z>-.06||Math.abs(z+3.0)<.29)return false;
      if(x> -8.45&&!Diner.clearDoorway(z))return false;
    }
    return !obstacles.some(b=>x>b[0]-.22&&x<b[1]+.22&&z>b[2]-.22&&z<b[3]+.22);
  }
  const normalize = v => { const s=Math.hypot(...v)||1; return v.map(n=>n/s); };
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const colors=new Map();
  function rgb(s) {
    if (!colors.has(s)) colors.set(s,[1,3,5].map(n=>parseInt(s.slice(n,n+2),16)/255));
    return colors.get(s);
  }
  function graphics(){
    const c=document.createElement("canvas"); c.width=2048;c.height=1024;
    const ctx=c.getContext("2d"), uv={};
    let seed=431;
    const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    function panel(id,x,y,w,h,paint){
      ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.translate(x,y);paint(w,h);ctx.restore();
      uv[id]=[(x+1)/2048,(y+1)/1024,(x+w-1)/2048,(y+h-1)/1024];
    }
    const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
    function type(s,x,y,size,col,weight=700,face="Georgia",align="center"){
      ctx.fillStyle=col;ctx.font=weight+" "+size+"px "+face;ctx.textAlign=align;ctx.fillText(s,x,y);
    }
    function burger(x,y,s){
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);
      function oval(a,b,rx,ry,col){ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(a,b,rx,ry,0,0,TAU);ctx.fill();}
      oval(0,15,43,12,"#b86931");oval(0,9,44,9,"#713f2a");oval(0,4,43,8,"#709056");oval(0,0,41,6,"#b74a35");
      ctx.fillStyle="#df9a53";ctx.beginPath();ctx.ellipse(0,-4,43,29,0,Math.PI,TAU);ctx.closePath();ctx.fill();
      for(let i=0;i<17;i++)oval((rand()-.5)*55,-7-rand()*15,2.8,1.1,"#fff0ae");
      ctx.restore();
    }
    panel("sign",0,0,768,224,(w,h)=>{
      rect(0,0,w,h,"#832f23");rect(5,5,w-10,h-10,"#edcf9c");rect(10,10,w-20,h-20,"#9b392d");
      type("ROADSIDE BURGERS",w/2,50,26,"#f8e3b9",700,"Verdana");
      type("Wild Bun Diner",w/2,146,90,"#fff2d4",700);
      type("•   FLAME GRILLED    /    EST. 1986   •",w/2,192,18,"#f3d7ae",700,"Verdana");
    });
    panel("menu",768,0,768,224,(w,h)=>{
      rect(0,0,w,h,"#243e36");ctx.strokeStyle="#b4a784";ctx.lineWidth=2;ctx.strokeRect(7,7,w-14,h-14);
      type("COUNTER MENU",w/2,41,29,"#f4e1bf");
      ["HOUSE CLASSIC","DOUBLE CHEESE","AVOCADO BURGER","SHOESTRING FRIES","VANILLA SHAKE","FRESH LEMONADE"].forEach((s,i)=>{
        const x=i%2*366+28,y=84+Math.floor(i/2)*46;type(s,x,y,19,"#eee4c7",600,"Verdana","left");type(["580","610","655","260","300","240"][i],x+330,y,18,"#e5b86c",700,"Verdana","right");
      });
    });
    panel("poster",1536,0,256,384,(w,h)=>{
      rect(0,0,w,h,"#e1bf7c");rect(10,10,w-20,h-20,"#ae482f"); type("FRESH",128,84,46,"#fff2cd");type("off the grill",128,118,23,"#ffe4a3");
      burger(128,216,2.1);type("HOUSE CLASSIC",128,337,22,"#fff1d0",700,"Verdana");
    });
    panel("label",1792,0,256,160,(w,h)=>{
      rect(0,0,w,h,"#c59b62");rect(12,16,232,128,"#dcc69e");type("WOODLAND",128,72,28,"#544932",700,"Verdana");type("FARM SUPPLY",128,110,18,"#544932",700,"Verdana");
    });
    panel("screen",1792,160,256,192,(w,h)=>{
      rect(0,0,w,h,"#112e2d");type("WILD BUN POS",18,30,18,"#c3e5bc",700,"monospace","left");
      for(let i=0;i<4;i++) { rect(17,48+i*24,88+i%2*22,6,"#93b5aa");rect(176,48+i*24,52,6,"#bad0a4"); }
      rect(16,150,222,23,"#438a75");type("REGISTER 01",128,168,14,"#f5eacb",700,"monospace");
    });
    panel("landscape",0,384,2048,640,(w,h)=>{
      const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#76a5ae");sky.addColorStop(.53,"#f4dbb0");sky.addColorStop(1,"#a09e6c");ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      for(let i=0;i<3;i++){
        ctx.fillStyle=["#afba9e","#8a9f86","#718776"][i];ctx.beginPath();ctx.moveTo(0,h);
        for(let x=0;x<=w;x+=8)ctx.lineTo(x,240+57*i+46*Math.sin(x/(150-i*20)+i)+Math.sin(x/66+i*2)*13);
        ctx.lineTo(w,h);ctx.fill();
      }
      for(let i=0;i<250;i++){
        const x=rand()*w,y=330+rand()*270,s=(y-250)*(.24+rand()*.3);
        ctx.fillStyle=y<430?"#63806a":"#4c6954";ctx.beginPath();
        for(let j=0;j<3;j++){const y2=y-s+j*s*.21,r=s*(.16+j*.04);ctx.moveTo(x,y2);ctx.lineTo(x+r,y2+s*.51);ctx.lineTo(x-r,y2+s*.51);}
        ctx.fill();rect(x-2,y-s*.18,4,s*.25,"#615d45");
      }
      for(let i=0;i<17000;i++) rect(rand()*w,rand()*h,2,1,"rgba(255,245,210,.06)");
    });
    ["休憩室","面接室","仕込み台","グリル","フライヤー","ドリンク","コンロ","オーブン"].forEach((name,i)=>panel("plate"+i,i*192,238,192,104,(w,h)=>{
      rect(0,0,w,h,"#dfc99e");rect(4,4,w-8,h-8,"#304b49");type(name,w/2,65,29,"#fff1ce",700,"sans-serif");
    }));
    return {c,uv};
  }
  const VS='attribute vec3 aPos,aNorm,aColor;attribute float aMat;attribute vec2 aUV;uniform vec3 uEye,uOffset;uniform vec2 uAngle,uTurn;uniform float uAspect;varying vec3 p,n,col;varying float mat;varying vec2 uv;void main(){p=vec3(uTurn.x*aPos.x+uTurn.y*aPos.z,aPos.y,uTurn.x*aPos.z-uTurn.y*aPos.x)+uOffset;n=vec3(uTurn.x*aNorm.x+uTurn.y*aNorm.z,aNorm.y,uTurn.x*aNorm.z-uTurn.y*aNorm.x);col=aColor;mat=aMat;uv=aUV;vec3 d=p-uEye;float cy=cos(uAngle.x),sy=sin(uAngle.x),cp=cos(uAngle.y),sp=sin(uAngle.y);float f=sy*d.x-cy*d.z;float v=cp*d.y-sp*f;float depth=sp*d.y+cp*f;gl_Position=vec4((cy*d.x+sy*d.z)*1.5/uAspect,v*1.5,depth*1.0025-.1001,depth);}';
  const FS=`precision highp float;
  varying vec3 p,n,col;varying float mat;varying vec2 uv;uniform sampler2D atlas;uniform vec3 uEye;
  float h(vec2 v){return fract(sin(dot(mod(v,100.),vec2(12.9898,78.233)))*4375.5);}
  void main(){
    vec3 N=normalize(n), V=normalize(uEye-p), L=normalize(vec3(-.72,.48,.5));
    vec3 c=col;
    if(uv.x>=0.) c*=texture2D(atlas,uv).rgb;
    float sky=max(0.,N.y*.15+N.z*.04+.52);
    float sun=max(0.,dot(N,L));
    float projected=p.z-(p.x+8.)*.32;
    float bar=1.-smoothstep(.03,.10,abs(fract(projected/2.5)-.5));
    float sunlight=(1.-bar)*(.75+.25*sin(p.z*.7)) * (1.-smoothstep(2.,10.,p.x+3.));
    vec3 light=vec3(sky*.91,sky*.92,sky*.95)+sun*vec3(.57,.48,.34)*(.45+.75*sunlight);
    float warm=0.;
    for(int i=0;i<3;i++){vec3 lamp=vec3(-3.+float(i)*3.,3.5,-1.45)-p;float r=dot(lamp,lamp);warm+=max(0.,dot(N,normalize(lamp)))/(1.+.31*r);}
    light+=warm*vec3(.50,.34,.19)+.12;
    float spec=pow(max(0.,dot(N,normalize(L+V))),mat>1.5 && mat<2.5?40.:22.);
    if(mat>0.5 && mat<1.5){ c*=.92+.07*sin(60.*p.y+16.*sin(1.7*p.x+.5*p.z))+.04*sin(97.*p.y+14.*p.z); }
    if(mat>1.5 && mat<2.5){
      float r=reflect(-V,N).y; c=mix(c,vec3(.85,.86,.77),smoothstep(.02,.28,r)*.47);c*=.84+.15*sin(r*13.);
    }
    vec3 outC=c*light+spec*(mat>1.5 && mat<2.5?.65:.08);
    if(mat>2.5 && mat<3.5)outC=c*1.04;
    if(mat>3.5)outC*=.97+.04*sin(p.x*38.)*sin(p.y*44.);
    float fog=1.-exp(-.009*length(p-uEye));outC=mix(outC,vec3(.77,.65,.48),fog);
    gl_FragColor=vec4(outC,1.);
  }`;
  function DinerScene(canvas){
    const gl=canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"high-performance"})||canvas.getContext("experimental-webgl");
    if(!gl)throw new Error("WebGL を有効にしてください");
    function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
    const pg=gl.createProgram();gl.attachShader(pg,shader(gl.VERTEX_SHADER,VS));gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pg));gl.useProgram(pg);
    const {c,uv}=graphics();const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const attrs=[["aPos",3],["aNorm",3],["aColor",3],["aMat",1],["aUV",2]].map(([key,size])=>[gl.getAttribLocation(pg,key),size]);
    const U={};for(const key of ["uEye","uOffset","uAngle","uAspect","uTurn"])U[key]=gl.getUniformLocation(pg,key);
    let vertices=[];
    function vert(p,n,color,m,t=[-1,0]){vertices.push(...p,...n,...rgb(color),m,...t);}
    function face(a,b,d,e,color,m=0,art){
      const n=normalize(cross(b.map((v,i)=>v-a[i]),d.map((v,i)=>v-a[i])));
      const t=art?uv[art]:[-1,0,-1,0];const points=[a,b,d,e],tex=[[t[0],t[3]],[t[2],t[3]],[t[2],t[1]],[t[0],t[1]]];
      for(const i of [0,1,2,0,2,3])vert(points[i],n,color,m,tex[i]);
    }
    function box(x,y,z,w,h,d,col,mat=0){
      const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2;
      face([l,b,f],[r,b,f],[r,t,f],[l,t,f],col,mat);face([r,b,k],[l,b,k],[l,t,k],[r,t,k],col,mat);
      face([r,b,f],[r,b,k],[r,t,k],[r,t,f],col,mat);face([l,b,k],[l,b,f],[l,t,f],[l,t,k],col,mat);
      face([l,t,f],[r,t,f],[r,t,k],[l,t,k],col,mat);face([l,b,k],[r,b,k],[r,b,f],[l,b,f],col,mat);
    }
    function rod(a,b,r1,r2,col,m=0,steps=12){
      const axis=normalize(b.map((v,i)=>v-a[i])),i=normalize(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),j=cross(axis,i);
      const pt=(p,v,r)=>p.map((n,k)=>n+v[k]*r);
      for(let s=0;s<steps;s++){
        const dir=s=>i.map((v,k)=>v*Math.cos(s*TAU/steps)+j[k]*Math.sin(s*TAU/steps));
        const n=dir(s),o=dir(s+1),p=pt(a,n,r1),q=pt(a,o,r1),r=pt(b,o,r2),t=pt(b,n,r2);
        for(const [pos,norm] of [[p,n],[q,o],[r,o],[p,n],[r,o],[t,n]])vert(pos,norm,col,m);
        for(const pos of [b,t,r])vert(pos,axis,col,m);for(const pos of [a,q,p])vert(pos,axis.map(v=>-v),col,m);
      }
    }
    const cyl=(x,y,z,r,h,color,m=0,top=r)=>rod([x,y-h/2,z],[x,y+h/2,z],r,top,color,m,18);
    function egg(x,y,z,rx,ry,rz,col,m=0,tilt=0){
      const a=Math.cos(tilt),b=Math.sin(tilt);
      const at=(i,j)=>{const u=i*TAU/18,v=-Math.PI/2+j*Math.PI/12;const dx=Math.cos(v)*Math.cos(u),dy=Math.sin(v),dz=Math.cos(v)*Math.sin(u);const nx=dx/rx,ny=dy/ry;return [[x+rx*dx*a-ry*dy*b,y+rx*dx*b+ry*dy*a,z+rz*dz],normalize([nx*a-ny*b,nx*b+ny*a,dz/rz])];};
      for(let j=0;j<12;j++)for(let i=0;i<18;i++){const p=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];for(const k of [0,1,2,0,2,3])vert(p[k][0],p[k][1],col,m);}
    }
    function upload(){const buff=gl.createBuffer(),count=vertices.length/12;gl.bindBuffer(gl.ARRAY_BUFFER,buff);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);vertices=[];return {buff,count};}
    const cream="#ead8ae",metal="#a6aaa1",teal="#406657",red="#9e3028",wood="#825436",dark="#343a34";
    function frontArt(x,y,z,w,h,art,mat=0){face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],"#ffffff",mat,art);}
    function backArt(x,y,z,w,h,art){face([x+w/2,y-h/2,z],[x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],"#ffffff",0,art);}
    function shadow(x,z,rx,rz,col="#433f32"){const f=.006;for(let i=0;i<22;i++)for(const v of [[x,f,z],[x+rx*Math.cos(i*TAU/22),f,z+rz*Math.sin(i*TAU/22)],[x+rx*Math.cos((i+1)*TAU/22),f,z+rz*Math.sin((i+1)*TAU/22)]])vert(v,[0,1,0],col,0);}
    box(3.2,-.10,0,22.4,.18,14,"#635c4f");
    for(let i=0;i<28;i++)for(let j=0;j<18;j++){
      const x=-8+i*.8,z=-7+j*.8,w=.793;
      face([x,0,z+w],[x+w,0,z+w],[x+w,0,z],[x,0,z],(i+j)%2?"#736d5b":"#dfd3ae",0);
    }
    box(3.2,2.25,-7.12,22.7,4.5,.24,cream);
    box(14.52,.57,0,.24,1.14,14.2,teal);box(14.52,4.05,0,.24,.94,14.2,cream);
    face([14.53,1.1,7],[14.53,1.1,-7],[14.53,3.64,-7],[14.53,3.64,7],"#ffffff",3,"landscape");
    for(const z of [-7,-4.66,-2.33,0,2.33,4.66,7])box(14.38,2.39,z,.16,2.58,.082,wood,1);
    for(const y of [1.12,3.18,3.61])box(14.38,y,0,.18,.08,14.1,wood,1);
    box(11.33,2.25,7.12,6.4,4.5,.24,cream);
    box(-2.37,2.25,7.12,11.56,4.5,.24,cream);box(6.63,2.25,7.12,3.05,4.5,.24,cream);box(4.25,3.53,7.12,1.7,1.95,.24,cream);
    backArt(4.25,1.36,8.5,2.6,2.72,"landscape");
    box(-8.12,.58,3.57,.24,1.16,6.96,teal);box(-8.12,4.07,3.57,.24,.92,6.96,cream);
    // Long windows with a hand-built alpine panorama beyond the glass.
    face([-8.18,1.12,.1],[-8.18,1.12,7],[-8.18,3.67,7],[-8.18,3.67,.1],"#ffffff",3,"landscape");
    for(const z of [.1,2.4,4.7,7])box(-7.99,2.42,z,.15,2.62,.082,"#475a4a");
    for(const y of [1.13,3.20,3.64])box(-7.98,y,3.55,.16,.075,6.9,"#4a5a49");
    for(const [a,b] of [[-7,-5.48],[-3.88,-2.18],[-.58,.1]])box(-8.05,2.25,(a+b)/2,.18,4.5,b-a,teal);
    doors.forEach((z,i)=>{
      box(-8.05,3.48,z,.18,2.04,1.6,teal);
      for(const edge of [-.81,.81])box(-7.95,1.23,z+edge,.2,2.46,.09,wood,1);
      face([-7.93,2.57,z+.62],[-7.93,2.57,z-.62],[-7.93,3.15,z-.62],[-7.93,3.15,z+.62],"#ffffff",3,"plate"+i);
    });
    const {x:px,z:pz}=plant;
    shadow(px,pz,.29,.27);cyl(px,.22,pz,.19,.44,"#b36d4d",0,.27);
    cyl(px,.44,pz,.28,.07,"#ce8a65");cyl(px,.48,pz,.247,.012,"#524332");
    for(let i=0;i<15;i++){
      const angle=i*2.4,reach=.24+(i%3)*.064,height=.82+(i%5)*.12;
      const dx=Math.cos(angle),dz=Math.sin(angle);
      const base=[px+dx*.08,height-.13,pz+dz*.08];
      rod([px,.47,pz],base,.014,.009,"#547446");
      const mx=px+dx*reach*.7,mz=pz+dz*reach*.7;
      const tip=[px+dx*reach,height+.14,pz+dz*reach];
      const center=[mx,height+.025,mz];
      const color=["#577b45","#709350","#427147"][i%3];
      face(base,[mx-dz*.09,height-.015,mz+dx*.09],tip,center,color);
      face(base,center,tip,[mx+dz*.09,height-.015,mz-dx*.09],color);
    }
    box(-10.45,-.07,-3.42,4.9,.14,7.1,wood,1);box(-10.45,4.48,-3.42,4.9,.15,7.1,cream);
    box(-12.9,2.24,-3.42,.18,4.5,7.1,cream);
    for(const z of [-7,-3,.13])box(-10.45,2.24,z,4.9,4.5,.17,cream);
    box(-12.21,.36,-4.97,.81,.64,2.55,teal,4);box(-12.57,.86,-4.97,.19,.75,2.6,teal,4);
    for(const z of [-6.2,-3.75])box(-12.22,.7,z,.83,.25,.18,wood,1);
    box(-11.65,.76,-1.45,1.2,.11,1.13,wood,1);cyl(-11.65,.36,-1.45,.12,.72,metal,2);
    for(const z of [-2.43,-.49]){box(-11.65,.45,z,.6,.14,.48,teal);cyl(-11.65,.20,z,.09,.4,metal,2);box(-11.65,.75,z+(z<-1?-.22:.22),.60,.54,.09,teal)}
    box(0,.54,-6.98,16,1.08,.09,teal);box(0,1.1,-6.98,16,.09,.13,wood,1);
    for(let i=0;i<27;i++)box(-7.85+i*.6,.58,-6.90,.025,.96,.022,"#5c7a63");
    box(3.2,4.57,0,22.7,.15,14.3,"#dfd3b7");
    for(let z=-6.8;z<7;z+=2.3)box(3.2,4.40,z,22.4,.18,.19,wood,1);
    for(const x of [-3,0,3]){rod([x,4.50,-1.45],[x,3.47,-1.45],.018,.018,dark);cyl(x,3.43,-1.45,.1,.13,metal,2);cyl(x,3.24,-1.45,.49,.32,teal,2,.13);cyl(x,3.068,-1.45,.45,.017,"#ffe5a0",3);}
    box(-.6,.53,-1.64,7.75,1.06,1.48,red);
    for(let i=0;i<44;i++)box(-4.4+i*.176,.52,-.885,.039,.83,.027,"#b34b39");
    box(-.6,.14,-.852,7.8,.09,.07,metal,2);box(-.6,1.09,-1.64,7.90,.12,1.55,metal,2);box(-.6,1.18,-1.64,7.94,.10,1.59,"#efe2bf");
    for(let x=-3.7;x<.1;x+=1.28){
      shadow(x,-.23,.30,.26);cyl(x,.045,-.23,.265,.085,metal,2);cyl(x,.38,-.23,.071,.64,metal,2);cyl(x,.68,-.23,.31,.08,metal,2);cyl(x,.75,-.23,.326,.11,red,4);cyl(x,.812,-.23,.291,.021,"#bc5141",4);
    }
    // Cash drawer, customer display, keyboard, receipt printer and paper.
    box(2,1.29,-1.48,.76,.13,.52,dark);box(2,1.39,-1.49,.17,.23,.13,metal,2);box(2,1.66,-1.52,.67,.47,.07,"#303e37");
    frontArt(2,1.66,-1.48,.59,.38,"screen",3);
    box(2,1.37,-1.14,.55,.04,.17,"#526258");for(let i=0;i<8;i++)for(let j=0;j<3;j++)box(1.79+i*.06,1.396,-1.20+j*.048,.044,.009,.031,cream);
    box(2.64,1.36,-1.48,.30,.25,.34,teal);box(2.64,1.49,-1.47,.18,.025,.18,"#f3efdf");
    function sauces(x,y,z){
      for(let i=0;i<2;i++){const X=x+i*.115;cyl(X,y+.112,z,.047,.22,i?"#d9a135":"#a33e2d");cyl(X,y+.249,z,.04,.06,cream,0,.011);}
      box(x+.29,y+.075,z,.17,.15,.12,metal,2);box(x+.29,y+.157,z,.12,.06,.018,"#fff2d2");
    }
    sauces(-2.9,1.23,-1.46);sauces(-.9,1.23,-1.46);
    box(-.50,3.26,-6.90,5.2,1.48,.14,wood,1);frontArt(-.5,3.26,-6.815,5.08,1.36,"sign",3);
    box(4.84,2.82,-6.9,4.13,1.28,.14,wood,1);frontArt(4.84,2.82,-6.815,4.02,1.17,"menu");
    box(-5.77,2.91,-6.91,1.16,1.72,.12,wood,1);frontArt(-5.77,2.91,-6.84,1.06,1.62,"poster");
    box(-.1,.56,-6.42,7.15,1.1,1.12,metal,2);box(-.1,1.17,-6.4,7.3,.13,1.22,"#c8c6b5",2);
    for(let i=0;i<9;i++){box(-3.32+i*.80,.57,-5.84,.755,.83,.025,i<5?"#80867b":teal);box(-3.32+i*.80,.87,-5.80,.22,.035,.04,metal,2);}
    box(-1.18,1.28,-6.40,2.07,.17,.91,"#434640");for(let i=0;i<23;i++)box(-2.12+i*.085,1.383,-6.4,.031,.032,.80,metal,2);
    function bun(x,y,z,s){egg(x,y+.03*s,z,.16*s,.042*s,.16*s,"#cb8441");egg(x,y+.09*s,z,.17*s,.032*s,.17*s,"#66462d");egg(x,y+.131*s,z,.18*s,.018*s,.16*s,"#88a24d");egg(x,y+.181*s,z,.162*s,.068*s,.16*s,"#df9c51");}
    bun(-1.66,1.40,-6.43,1);bun(-1.12,1.40,-6.39,1);bun(-.6,1.40,-6.47,1);
    box(-1.21,2.24,-6.58,2.30,.21,.75,metal,2);box(-1.21,2.46,-6.73,1.45,.27,.43,metal,2);
    box(1.2,1.30,-6.47,1.01,.18,.78,"#504f40");for(const x of [.98,1.42]){box(x,1.41,-6.48,.37,.09,.47,"#ba9b55");rod([x,1.46,-6.27],[x,1.59,-5.95],.022,.025,dark);}
    for(let s=0;s<2;s++){const x=2.22+s*.54;box(x,1.54,-6.6,.46,.57,.44,s?red:teal);cyl(x,1.89,-6.61,.19,.20,s?"#915440":"#b69550");box(x,1.51,-6.35,.24,.09,.1,dark);}
    // Stock shelves and marked cartons.
    for(const x of [-7.65,-4.06])for(const z of [-6.85,-5.88])box(x,1.3,z,.072,2.6,.072,metal,2);
    for(const y of [.21,1.01,1.83]){box(-5.85,y,-6.36,3.72,.09,1.08,wood,1);for(let i=0;i<4;i++){const x=-7.14+i*.84;box(x,y+.26,-6.32,.69,.43,.64,"#bc925d");frontArt(x,y+.27,-5.992,.39,.23,"label");box(x,y+.48,-6.32,.088,.012,.64,"#e2c695");}}
    // Left-side booths with leather channel backs, fluted edging and tableware.
    function booth(z){
      for(const zz of [z-.91,z+.91]){box(-6.50,.38,zz,2.37,.52,.56,wood,1);box(-6.50,.68,zz,2.38,.16,.59,red,4);const back=zz+(zz<z?-.26:.26);box(-6.50,1.0,back,2.4,.7,.15,red,4);for(let j=0;j<11;j++)box(-7.60+j*.22,1.01,back+(zz<z?.082:-.082),.014,.59,.013,"#823a2d");}
      box(-6.50,.52,z,.17,.92,.32,metal,2);box(-6.50,.98,z,2.15,.11,.88,metal,2);box(-6.50,1.047,z,2.17,.047,.9,"#cfb383",1);sauces(-7.08,1.072,z);
    }
    booth(1.24);booth(4.29);
    for(const row of Diner.tableRows){
      const x=10.36;
      cyl(x,.48,row,.15,.94,metal,2);box(x,1.0,row,1.96,.10,1.05,wood,1);sauces(x-.2,1.05,row);
      rod([x,4.43,row],[x,3.45,row],.02,.02,dark);cyl(x,3.35,row,.34,.24,teal,2,.09);cyl(x,3.22,row,.31,.02,"#ffe6ab",3);
      for(const side of [-1,1])for(const cx of [9.95,10.77]){
        const z=row+side*.88;cyl(cx,.27,z,.075,.54,metal,2);
        box(cx,.57,z,.60,.13,.50,red,4);box(cx,.83,z+side*.23,.60,.49,.07,teal,4);
      }
    }
    box(13.98,1.04,0,.88,.12,12.65,wood,1);
    for(const z of Diner.counterStools){
      cyl(13,.055,z,.28,.1,metal,2);cyl(13,.37,z,.07,.66,metal,2);cyl(13,.72,z,.30,.13,red,4);
      box(14.04,.50,z,.18,.96,.17,metal,2);
    }
    box(6.80,.54,5.49,.18,1.02,.20,metal,2);cyl(6.80,1.04,5.49,.81,.1,wood,1);sauces(6.73,1.09,5.53);
    for(const z of [4.35,6.48]){for(const x of [6.49,7.09])for(const dz of [-.18,.18])box(x,.29,z+dz,.04,.58,.04,metal,2);box(6.79,.61,z,.72,.16,.52,red,4);box(6.79,.97,z+(z<5.4?-.25:.25),.72,.61,.10,teal);}
    // Storage door, wall clocks, framed cards and cleaning kit.
    for(const x of [3.39,5.11])box(x,1.27,6.99,.10,2.55,.15,wood,1);
    box(4.25,2.55,6.99,1.82,.11,.15,wood,1);
    box(-3.18,1.28,-6.4,.85,.09,.62,wood,1);for(let i=0;i<3;i++)egg(-3.43+i*.19,1.39,-6.41,.12,.1,.11,"#80a053");
    box(5.53,.6,-6.43,3.85,1.19,1.08,metal,2);
    cyl(4.45,1.41,-6.43,.33,.4,metal,2);cyl(4.45,1.62,-6.43,.3,.02,"#c88642");
    box(6.35,1.53,-6.41,1.25,.69,.84,dark);frontArt(6.35,1.55,-5.977,.88,.35,"poster");box(6.35,1.79,-5.93,.91,.04,.06,metal,2);
    stations.filter(s=>["prep","grill","fryer","drinks","stove","oven"].includes(s.id)).forEach((s,i)=>frontArt(s.x,.74,-5.79,.74,.37,"plate"+(i+2),3));
    backArt(-1.1,2.65,6.87,2.94,.92,"sign");
    cyl(7.96,.21,-6.60,.20,.42,teal,0,.24);cyl(7.96,.42,-6.60,.242,.035,metal,2);
    for(const x of [5.2,6.1]){box(x,1.85,-6.92,.54,.6,.03,wood,1);frontArt(x,1.85,-6.892,.49,.54,"poster");}
    const scene=upload();
    function createAnimal(id){
      const fur={bear:"#966749",fox:"#c1743d",rabbit:"#c6b89d",cat:"#aa8970",dog:"#b18a63",panda:"#e5dac7"}[id];
      const pale=id==="panda"?"#f5eedb":"#e3caa4",ink="#34362e";
      const shirt={bear:"#55705a",fox:"#9c4a34",rabbit:"#81989a",cat:"#a17c43",dog:"#637787",panda:"#705e73"}[id];
      egg(0,.68,0,.252,.348,.186,shirt,4);for(const s of [-1,1]){egg(s*.235,.73,.018,.085,.196,.094,shirt,4,s*.23);egg(s*.264,.544,.037,.076,.09,.080,fur);}
      for(let j=0;j<3;j++)egg(0,.67+j*.08,.182,.015,.015,.011,"#d9c294");
      egg(0,1.13,0,.285,.265,.235,fur);const pointed=id==="fox"||id==="cat";
      for(const s of [-1,1]){
        if(pointed){rod([s*.19,1.30,-.01],[s*.235,1.57,-.022],.123,.004,fur,0,3);rod([s*.192,1.34,.017],[s*.228,1.51,.023],.073,.002,"#b87b68",0,3);}
        else if(id==="rabbit"){egg(s*.126,1.53,-.03,.076,.235,.053,fur,0,-s*.15);egg(s*.126,1.54,.013,.038,.165,.019,"#cd9987",0,-s*.15);}
        else if(id==="dog")egg(s*.261,1.16,-.001,.075,.194,.105,"#76543e",0,s*.21);
        else {egg(s*.208,1.345,-.015,.09,.106,.065,id==="panda"?ink:fur);egg(s*.210,1.35,.037,.047,.062,.023,id==="panda"?"#47453e":"#c19579");}
        if(id==="panda")egg(s*.11,1.161,.196,.082,.089,.039,ink,0,-s*.42);
        egg(s*.110,1.177,.219,.034,.041,.026,"#272b25");egg(s*.103,1.191,.239,.010,.011,.006,"#fff4d7",3);
        egg(s*.045,1.073,.222,.074,.056,.065,pale);
      }
      egg(0,1.106,.278,.046,.029,.030,ink);egg(0,1.037,.246,.02,.009,.015,"#5f4b3b");
      return upload();
    }
    const animals={};for(const name of ["bear","fox","rabbit","cat","dog","panda"])animals[name]=createAnimal(name);
    bun(0,0,0,.70);
    const handheldBurger=upload();
    box(0,.07,0,.18,.14,.11,red);for(let j=0;j<5;j++)box(-.066+j*.033,.17,0,.023,.14+(j%2)*.03,.035,"#eec86b");
    const fries=upload();
    cyl(0,.045,0,.075,.09,cream,0,.12);for(let j=0;j<4;j++)egg(.05*Math.cos(j*1.6),.096,.04*Math.sin(j*1.6),.053,.035,.05,"#78a354");
    const salad=upload();
    cyl(0,.11,0,.065,.22,red,0,.083);cyl(0,.23,0,.085,.017,cream);box(.023,.28,0,.012,.13,.012,teal);
    const drink=upload();
    box(0,.03,0,.22,.05,.15,cream);for(let j=0;j<3;j++)egg(-.057+j*.059,.083,0,.047,.038,.048,"#c48946");
    const dishes=[handheldBurger,fries,salad,drink,upload()];
    box(0,.16,0,.24,.32,.15,"#c69863",1);box(0,.32,0,.245,.042,.12,"#b18353");box(0,.16,.079,.09,.10,.008,red);
    const takeawayBag=upload();
    for(let i=0;i<15;i++){const x=Math.sin(i*823)*.55,z=Math.cos(i*231)*.33;box(x,.024,z,.047+(i%3)*.019,.021,.043,i%3?"#ba8855":"#9a663e");}
    const crumbs=upload();
    function draw(mesh,x=0,y=0,z=0,turn=0){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buff);let offset=0;for(const [id,size] of attrs){gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,size,gl.FLOAT,false,48,offset);offset+=size*4;}gl.uniform3f(U.uOffset,x,y,z);gl.uniform2f(U.uTurn,Math.cos(turn),Math.sin(turn));gl.drawArrays(gl.TRIANGLES,0,mesh.count);}
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.66,.69,.60,1);
    egg(0,.28,0,.105,.24,.1,"#464c43");egg(0,.108,.044,.12,.086,.167,"#584d3e");
    const leg=upload();
    for(const side of [-1,1]){
      egg(side*.12,.55,.13,.10,.095,.19,"#464c43");
      egg(side*.12,.34,.26,.09,.18,.09,"#464c43");
      egg(side*.12,.18,.30,.10,.07,.14,"#584d3e");
    }
    const seatedLegs=upload();
    rod([.18,-.12,-.45],[.29,-.46,-.83],.018,.025,wood,1);
    box(.29,-.46,-.83,.27,.065,.10,"#8c5535",1);
    for(let i=0;i<19;i++)rod([.17+i*.014,-.48,-.83],[.15+i*.016,-.61,-.86],.013,.011,i%2?"#dcb66f":"#be9455",0,5);
    const broomMesh=upload();
    rod([0,.20,0],[.11,1.63,-.17],.023,.023,wood,1);
    box(0,.20,0,.37,.075,.10,wood,1);
    for(let i=0;i<19;i++)rod([-.162+i*.018,.17,0],[-.185+i*.021,.025,.018],.014,.012,i%2?"#dab16e":"#bd9157",0,5);
    const parkedBroom=upload();
    box(0,1.21,0,.12,2.42,1.52,wood,1);box(.074,1.58,0,.035,.53,.72,"#b5c7af");box(.10,1.05,.52,.06,.29,.05,metal,2);
    const doorMesh=upload();
    function frame({x=spawn.x,z=spawn.z,yaw=spawn.yaw,pitch=0,eyeHeight=1.59,time=0,parties=[],candidate,workers=[],dirty=false,broom=false,swing=0}={}){
      const scale=Math.min(window.devicePixelRatio||1,1.65,1920/Math.max(1,canvas.clientWidth));
      const w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.useProgram(pg);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(U.uAngle,yaw,pitch);gl.uniform1f(U.uAspect,w/h);gl.uniform3f(U.uEye,x,eyeHeight,z);
      draw(scene);
      const occupants=[{x,z},candidate?.walker,...workers.map(p=>p.walker),...parties.flatMap(p=>p.walkers||[])].filter(Boolean);
      for(const door of doors){
        const slide=Math.max(...occupants.map(w=>Diner.doorSlide(w.x,w.z,door)));
        draw(doorMesh,-8.05,0,door-slide);
      }
      for(const party of parties)for(const [i,w] of (party.walkers||[]).entries()){
        const sitting=w.kind==="seat"&&w.arrived,step=w.arrived?0:Math.sin(w.stride||0);
        const lift=sitting?.24:Math.abs(step)*.035,angle=w.turn||0;
        draw(animals[party.animal]||animals.bear,w.x,lift,w.z,angle);
        for(const side of [-1,1]){
          const dx=side*.127,dz=side*step*.15;
          draw(leg,w.x+dx*Math.cos(angle)+dz*Math.sin(angle),lift+Math.max(0,side*step)*.055,w.z-dx*Math.sin(angle)+dz*Math.cos(angle),angle);
        }
        if(sitting){
          const bite=(1+Math.sin(time*(party.trait===0?3.8:1.65)+i))/2;
          const items=party.items||[],item=items[(i+Math.floor(time/4))%items.length];
          draw(dishes[Diner.menu[item]?.c??0],w.x+.33*Math.sin(angle),1.12+.13*bite,w.z+.33*Math.cos(angle));
        }
        if(party.takeout)draw(takeawayBag,w.x+.29*Math.cos(angle),.29,w.z-.29*Math.sin(angle),angle);
      }
      if(dirty)draw(crumbs,5.35,0,2.62);
      if(!broom)draw(parkedBroom,7.96,0,-6.24);
      if(candidate?.walker){
        const w=candidate.walker,animal=animals[candidate.animal],sitting=!candidate.route?.length;
        draw(animal,w.x,sitting?.18+.008*Math.sin(time*2):0,w.z,w.turn||0);
        if(sitting)draw(seatedLegs,w.x,0,w.z);
        else for(const side of [-1,1]){
          const sideX=side*.127,step=side*.14*Math.sin(w.stride||0),a=w.turn||0;
          draw(leg,w.x+sideX*Math.cos(a)+step*Math.sin(a),0,w.z-sideX*Math.sin(a)+step*Math.cos(a),a);
        }
      }
      workers.forEach(p=>{
        const w=p.walker;if(!w)return;
        if(p.task==='rest'&&w.arrived){
          draw(animals[p.animal],w.x,.21+.008*Math.sin(time*1.6+p.person),w.z,w.turn);
          draw(seatedLegs,w.x,.04,w.z,w.turn);return;
        }
        const angle=w.turn||0,step=w.route?.length?Math.sin(w.stride||0):0;
        draw(animals[p.animal],w.x,Math.abs(step)*.025,w.z,angle);
        for(const side of [-1,1]){
          const dx=side*.127,dz=side*step*.14;
          draw(leg,w.x+dx*Math.cos(angle)+dz*Math.sin(angle),0,w.z-dx*Math.sin(angle)+dz*Math.cos(angle),angle);
        }
      });
      if(broom){
        gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform2f(U.uAngle,0,0);gl.uniform3f(U.uEye,0,0,0);
        draw(broomMesh,-.15*swing,.06-.045*swing,0,.3*swing);
      }
    }    return {frame,stations,spawn,canMove};
  }
  window.DinerScene=DinerScene;
})();

