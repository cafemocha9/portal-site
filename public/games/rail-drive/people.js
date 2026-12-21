// Local axes: forward, height above the feet, lateral offset.
function createPeople(block,rand,paint){
 const skin=[0xffce9e,0xe7ac7c,0xa36742,0xeeb18a,0xf4bc95]
 const pi=Math.PI
 const clamp=x=>Math.min(1,Math.max(0,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 // Walk in a lane, slow down, wait and turn before heading back.
 function stroll(id,length,clock=elapsed){
  const speed=1.05+rand(id+4)*.87,travel=length/speed,rest=1.8+rand(id+52)*4.6
  const lap=travel+rest,t=(clock+rand(id+99)*lap*2)%(lap*2)
  const u=t%lap,dir=t<lap?1:-1
  const ramp=.55,edge=Math.min(u,travel-u)
  const blend=smooth(edge/ramp)
  const d=Math.max(0,edge)
  const offset=(d<ramp?d*d/(2*ramp):d-ramp/2)/(travel-ramp)
  const at=dir*(u<travel/2?offset-.5:.5-offset)*length
  const turn=smooth((u-travel-rest+.9)/.9)
  const action=['phone','look','watch','stretch','look'][id%5]
  return {at,angle:dir*pi*(.5-turn),pose:u<travel?'walk':action,
   move:blend,gesture:smooth((u-travel)/.5)*(1-turn),pace:speed}
 }
 function human(x,y,z,id,angle,pose='idle',size=1,phase=elapsed,options={}){
  if(options.pet&&pose!=='walk')pose='look'
  const s=size*(.86+rand(id+36)*.23),wide=.84+rand(id+77)*.28
  const detail=quality!=='light'||options.close
  const coat=paint[id%paint.length],face=skin[id%skin.length]
  const hair=[0x302324,0x623d27,0x1e202b,0x825536,0x45373d][id%5]
  const pants=[0x27334a,0x394863,0x5b4540,0x293443][id%4]
  const rhythm=phase*(.82+.39*rand(id+23))+id*1.75
  const step=phase*(options.pace||1.35)*4.05/s+id*1.86
  const walk=options.move??(pose==='walk'?1:0)
  const gesture=options.gesture??1
  const sit=options.seat??(['sit','read','sip'].includes(pose)?1:0)
  const bend=pose==='buy'?smooth(1-Math.abs(phase%5-3)*1.4):0
  const dance=pose==='dance'||pose==='cheer',beat=phase*6.28+id*.82
  const lift=dance?(pose==='dance'?.11:.055)*Math.max(0,Math.sin(beat)):0
  const lean=bend*.42+walk*.09+(pose==='phone'||pose==='read'?.13:0)*gesture
  const hips=(.766-.31*bend-.035*walk*Math.abs(Math.sin(step))+lift)*(1-sit)+sit*.58/s
  const shoulder=hips+.45-.08*bend+.009*Math.sin(rhythm*2)
  const sway=.028*Math.sin(step)*walk+(dance?.07*Math.sin(beat):.016*Math.sin(rhythm))
  const ca=Math.cos(angle),sa=Math.sin(angle)
  function part(f,h,d,w,ht,depth,color,roll=0,yaw=0){
   block(x+s*(f*ca-d*sa),y+h*s,z+s*(f*sa+d*ca),w*s,ht*s,depth*s,color,angle+yaw,0,undefined,roll)
  }
  // Connect joints with rigid segments so hands, sleeves, knees and shoes stay aligned.
  function limb(f,h,F,H,d,r,c,end=d){
   if(d===end){part((f+F)/2,(h+H)/2,d,r,Math.hypot(F-f,H-h)+.025,r,c,Math.atan2(F-f,h-H));return}
   const u=(f+F)/2,q=(d+end)*wide/2,delta=(end-d)*wide
   block(x+s*(u*ca-q*sa),y+s*(h+H)/2,z+s*(u*sa+q*ca),r*s,(Math.hypot(F-f,H-h,delta)+.025)*s,r*s,c,angle,Math.atan2(delta,h-H),undefined,Math.atan2(F-f,Math.hypot(h-H,delta)))
  }
  const chest=.43*Math.sin(lean)
  part(chest*.5,hips+.218,sway,.326,.55,.44*wide,coat,-lean)
  const nod=pose==='phone'||pose==='watch'||pose==='read'?.31*gesture:pose==='talk'?.12*Math.sin(4*rhythm):.028*Math.sin(rhythm)
  const turn=pose==='look'?gesture*.86*Math.sin(2*rhythm):.15*Math.sin(1.27*rhythm)
  const hf=chest+.035+nod*.3,hh=shoulder+.236
  function head(f,h,d,w,height,depth,c){
   const ahead=f*Math.cos(nod)+h*Math.sin(nod)
   part(hf+ahead*Math.cos(turn)-d*Math.sin(turn),hh+h*Math.cos(nod)-f*Math.sin(nod),sway+d*Math.cos(turn)+ahead*Math.sin(turn),w,height,depth,c,-nod,turn)
  }
  head(0,0,0,.35,.368,.348,face)
  head(-.018,.178,0,.39,.133,.392,hair)
  head(-.16,.035,0,.083,id%3===0?.42:.245,.373,hair)
  if(detail){
   if(Math.sin(phase*1.7+id)<.996)for(const k of [-1,1])head(.179,.014,k*.082,.015,.046,.033,0x251d21)
   head(.179,-.086,0,.018,pose==='talk'?.028+.019*Math.sin(phase*13):.014,.08,0x904334)
   if(id%4===2){head(0,.25,0,.41,.087,.4,0x234879);head(.21,.22,0,.22,.035,.39,0x234879)}
   if(id%5===3&&!sit)part(-.216,hips+.22,0,.18,.45,.36,0x986336)
  }
  for(const k of [-1,1]){
   const cycle=step+(k===1?0:pi),stride=Math.sin(cycle)*walk
   const kick=pose==='kick'&&k===1?gesture:0
   const raised=Math.max(0,Math.cos(cycle))**2*walk+(pose==='climb'?.105*(1+Math.sin(cycle))/.119:0)
   const foot=.295*stride+.365*sit+.49*kick
   const ankle=.095+.119*raised+.21*kick+lift
   const knee=.15*stride+.075+.15*raised+.24*bend+.295*sit+.19*kick
   const kh=(hips+ankle)*.5+.059*raised+.225*sit+.04*kick
   const side=k*.111*wide
   if(detail||sit||bend||kick){
    limb(0,hips,knee,kh,side,.156,pants)
    limb(knee,kh,foot,ankle,side,.145,pants)
   }else limb(0,hips,foot,ankle,side,.15,pants)
   part(foot+.038,ankle-.034,side,.238,.115,.16,id%2?0x212433:0xd7d9e0)
   const armSide=k*(.22*wide+.068)+sway
   let ef=chest-.115*stride+.024,eh=shoulder-.25
   let hand=chest-.275*stride+.07,handY=shoulder-.5+.05*walk
   const reach=(u,v,m=gesture)=>{hand+=(u-hand)*m;handY+=(v-handY)*m}
   if(sit)reach(.365,hips+.09,sit)
   if(pose==='read')reach(.36,hips+.335)
   if(pose==='sip'&&k===1){
    const drink=smooth((Math.sin(rhythm*1.65)+.35)*1.55)
    reach(.39-.09*drink,hips+.16+.4*drink);ef=.32;eh=hips+.27
    part(hand,handY+.074,armSide*.28,.126,.226,.13,0xf77432,drink*.65)
   }
   if(pose==='buy'&&k===1){
    const take=smooth((phase%5-3.1)*2)
    reach(.54-.19*take,1.35-.96*bend-.49*take);ef=.26;eh=shoulder-.12
    if(take>0)part(hand,handY+.06,armSide,.11,.22,.12,0xf73f30)
   }
   if(pose==='phone'&&k===1){
    reach(.426,shoulder-.04+.035*Math.sin(rhythm*3));ef=.175
    if(gesture>.1){
     part(hand+.018,handY+.094,armSide,.047,.23,.133,0x152335,-.27)
     part(hand-.006,handY+.101,armSide,.015,.184,.113,0x94dcff,-.27)
    }
   }
   if(pose==='watch'){reach(.34,shoulder-.04);ef=.19;eh=shoulder-.2}
   if(pose==='talk')reach(.34,shoulder-.15+.115*Math.sin(rhythm*3+k),.9)
   if(pose==='wave'&&k===1){ef=.19;eh=shoulder+.11;reach(.21+.145*Math.sin(beat),shoulder+.39)}
   if(pose==='stretch'||dance){
    const strength=pose==='stretch'?gesture:pose==='cheer'?.5+.45*Math.sin(beat):.7+.28*Math.sin(beat+k)
    ef+=.15*strength;eh+=.405*strength;reach(.17+.135*k*Math.sin(beat),shoulder+.46,strength)
   }
   if(pose==='clap'){ef=.17;reach(.4,shoulder+.055*Math.cos(beat))}
   if(pose==='climb')reach(.31,shoulder+.12+.23*Math.sin(cycle))
   if(pose==='catch')reach(.41,shoulder+.05,gesture)
   if(options.rain&&k===1){hand=.16;handY=1.06;ef=.045;eh=shoulder-.22}
   if(options.pet&&k===-1){
    hand=.34;handY=.91+.03*stride;ef=.1
    const cat=options.pet==='cat',scale=cat?.68:.86+rand(id+12)*.28
    const fur=(cat?[0xe48a31,0x747888,0x343343]:[0xb67339,0xf1c57d,0x784934])[id%3]
    const white=0xfff1d7,ink=0x241e28
    const offset=1.06+.08*Math.sin(rhythm*2),gait=step*1.65
    const pet=(f,h,d,w,t,l,c,r=0)=>part(offset+f*scale,h*scale,armSide+d*scale,w*scale,t*scale,l*scale,c,r)
    const collar=offset+.23*scale
    limb(hand,handY,.81,.52,armSide,.027,0x1b435c)
    limb(.81,.52,collar,.58*scale,armSide,.027,0x1b435c)
    pet(0,.38,0,.64,.32,.29,fur)
    pet(.23,.48,0,.095,.29,.33,cat?0xf14a52:0x0085cd)
    pet(.36,.61,0,.34,.32,.34,fur)
    pet(.53,.55,0,cat?.08:.21,.14,.22,white)
    pet(cat?.58:.65,.59,0,.064,.064,.09,ink)
    for(const side of [-1,1]){
     pet(.531,.67,side*.091,.022,.052,.047,ink)
     pet(.32,cat?.81:.63,side*(cat?.11:.19),cat?.11:.16,cat?.16:.27,.095,cat?fur:0x673a29,cat?.19:-.24)
     for(const foot of [-1,1]){
      const swing=side*foot*Math.sin(gait)*walk
      const lift=.07*Math.max(0,side*foot*Math.cos(gait))*walk
      pet(.21*foot+.065*swing,.17+lift,side*.093,.087,.276,.09,fur,.52*swing)
      pet(.21*foot+.13*swing+.025,.05+lift,side*.093,.132,.086,.094,white)
     }
    }
    const wag=(cat?1.23:.61)+.31*Math.sin(phase*(cat?3:9)+id)
    pet(-.29-.19*Math.cos(wag),.43+.19*Math.sin(wag),0,.43,.083,.083,fur,-wag)
    if(cat)pet(-.29-.38*Math.cos(wag),.43+.38*Math.sin(wag),0,.16,.09,.09,white,.36)
   }
   if(options.bag&&k===-1){
    part(hand,handY-.235,armSide,.29,.324,.16,0xffdf98)
    part(hand,handY-.095,armSide,.08,.16,.055,0x86562d)
   }
   const inward=pose==='clap'?.85*(.5+.5*Math.cos(beat)):pose==='watch'?.8*gesture:pose==='sip'?.72:pose==='read'?.29:0
   if(detail||pose!=='walk'){
    limb(chest,shoulder,ef,eh,armSide,.127,coat)
    limb(ef,eh,hand,handY,armSide,.114,coat,armSide*(1-inward))
   }else limb(chest,shoulder,hand,handY,armSide,.124,coat)
   part(hand,handY,armSide*(1-inward),.12,.132,.113,face)
   if(pose==='watch'&&k===1)part(hand-.045,handY+.05,armSide*(1-inward),.09,.055,.115,0x212531)
  }
  if(pose==='read')for(const k of [-1,1])part(.434,hips+.36,k*.118,.045,.31,.239,k===1?0x206759:0x1c564f,-.33,k*.24)
  if(options.rain){
   part(.16,1.36,.31,.025,1.32,.025,0x27384b)
   for(let j=0;j<3;j++)part(.035,1.946+j*.092,0,1.25-j*.34,.11,1.25-j*.34,paint[(id+3)%8])
  }
 }
 return {human,stroll,smooth}
}
