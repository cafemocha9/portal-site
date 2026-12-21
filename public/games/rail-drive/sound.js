// Railway sounds are synthesized locally, including the wheel rhythm and passing train.
function railwayAudio(ctx){
 const warning=new Audio('brake.wav')
 const pa=new Audio()
 pa.volume=.93
 let melodyUntil=0
 const melodyNotes=new Set()
 function stopBroadcast(){
  pa.pause()
  for(const note of melodyNotes)note.stop()
  melodyNotes.clear()
  melodyUntil=0
 }
 function announce(speaker,key,fallback){
  if(muted||!warning.paused)return
  pa.pause()
  pa.src='announcements/'+speaker+'-'+key+'.wav'
  pa.play().catch(e=>{if(e.name!=='AbortError'&&warning.paused)speak(fallback)})
 }
 warning.preload='auto'
 function emergencyCall(){
  if(muted)return
  stopBroadcast()
  window.speechSynthesis?.cancel()
  warning.currentTime=0
  warning.play().catch(()=>speak('急ブレーキです'))
 }
 const master=ctx.createGain()
 master.gain.value=.72
 master.connect(ctx.destination)
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 function source(freq,type){
  if(type==='noise'){
   const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
   n.buffer=noise;n.loop=true;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.8
   n.connect(filter);return {n,out:filter}
  }
  const n=ctx.createOscillator();n.type=type;n.frequency.value=freq
  return {n,out:n}
 }
 function effect(f,duration,level,type='sine',delay=0,end=f){
  const {n,out}=source(f,type),amp=ctx.createGain(),t=ctx.currentTime+delay
  out.connect(amp).connect(master)
  if(n.frequency)n.frequency.exponentialRampToValueAtTime(end,t+duration)
  amp.gain.setValueAtTime(0,t)
  amp.gain.linearRampToValueAtTime(level,t+Math.min(.04,duration*.12))
  amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
  n.start(t);n.stop(t+duration+.01)
  return n
 }
 // One depot phrase and four station phrases, ending before the door warning.
 function departure(station){
  if(muted||!warning.paused)return
  stopBroadcast()
  const tunes=[
   [60,64,67,72,71,67,69,72],
   [64,67,69,71,72,76,74,72],
   [62,66,69,74,73,69,66,74],
   [67,71,74,76,74,71,69,67],
   [65,69,72,74,72,69,67,65]
  ]
  const tune=tunes[station+1]
  const note=(midi,delay,length,volume)=>{
   const hz=440*Math.pow(2,(midi-69)/12)
   for(const [ratio,gain,tail] of [[1,1,1],[2,.22,.6],[3,.08,.4]]){
    const tone=effect(hz*ratio,length*tail,volume*gain,'sine',delay)
    melodyNotes.add(tone)
    tone.onended=()=>melodyNotes.delete(tone)
   }
  }
  tune.forEach((m,i)=>{
   const at=[0,.24,.48,.84,1.2,1.44,1.68,2.04][i]
   note(m,at,i===7?1.13:.73,.175)
   if(i===0||i===3||i===7)note(m-12,at,1.02,.085)
  })
  melodyUntil=ctx.currentTime+3.18
 }
 function readyForPA(){
  return ctx.currentTime>=melodyUntil&&warning.paused&&!window.speechSynthesis?.speaking
 }
 function continuous(f,type){
  const {n,out}=source(f,type),amp=ctx.createGain()
  amp.gain.value=0;out.connect(amp).connect(master);n.start()
  return (level,hz)=>{
   amp.gain.setTargetAtTime(level,ctx.currentTime,.065)
   if(hz)out.frequency.setTargetAtTime(hz,ctx.currentTime,.05)
  }
 }
 const motor=continuous(60,'triangle'),wheels=continuous(400,'noise'),brake=continuous(1800,'noise')
 const wind=continuous(340,'noise'),passing=continuous(190,'triangle'),drops=continuous(3200,'noise')
 let joint=0,muted=false,beat=0
 function mute(off){
  muted=off
  master.gain.setTargetAtTime(off?0:.72,ctx.currentTime,.012)
  if(off){window.speechSynthesis?.cancel();warning.pause();stopBroadcast()}
 }
 function confirm(step,words){
  if(muted)return
  effect(620+step*110,.26,.15)
  effect(930+step*110,.32,.09,'sine',.1)
  speak(words)
 }
 function speak(words){
  if(muted)return
  const synth=window.speechSynthesis
  const local=synth?.getVoices().find(v=>v.localService&&/^ja/i.test(v.lang))
  if(local){
   synth.cancel()
   const call=new SpeechSynthesisUtterance(words)
   call.voice=local;call.lang='ja-JP';call.rate=1.12
   synth.speak(call)
  }
 }
 function horn(steam){
  for(const f of steam?[438,554,658]:[311,370,466])effect(f,1.65,.105,'triangle',0,f*.98)
  if(steam)effect(1300,1.75,.18,'noise')
 }
 function door(close){
  if(close)for(let i=0;i<2;i++)effect(950,.22,.12,'sine',i*.22)
  effect(close?800:1350,.65,.24,'noise',close?.4:0)
  effect(130,.18,.25,'triangle',close?.91:.48,60)
 }
 function update(p,v,notch,steam,delta,rain,tunnel){
  const duck=pa.paused&&warning.paused?1:.42
  const speed=Math.min(1,v/30)*duck,near=Math.max(0,1-Math.max(0,Math.abs(delta+45)-45)/90)*duck
  motor(steam?0:speed*(notch>0?.12:.045),54+v*5)
  wheels(speed*(tunnel?.36:.19),260+v*7)
  brake(notch<0&&v>0?.13*Math.min(1,v/3):0)
  drops(tunnel?0:rain*.055)
  wind(near*.48,420+near*410);passing(near*.12,220+55*Math.tanh((delta+45)/30))
  if(v<=0||index===9){joint=p;beat=0;return}
  // Double impacts from successive axles, with a lower pitch on the second bogie.
  if(p>=joint&&!muted){
   const gap=Math.max(.078,Math.min(.18,2.4/v))
   const level=(.21+.1*speed)*duck
   for(let j=0;j<2;j++){
    const tone=(beat%2?124:178)*(j?.8:1)
    effect(tone,.19,level,'triangle',j*gap,tone*.46)
    effect(beat%2?730:1050,.11,.34*duck,'noise',j*gap)
    effect(tone*3,.15,.075,'sine',j*gap,tone*2.5)
   }
   if(steam)effect(760,.38,.31,'noise')
   beat++
   joint=p+v*Math.min(.82,Math.max(.245,8/v))
  }
 }
 let lastBeat=-1
 function concert(distanceGain,time){
  if(!distanceGain||muted||!pa.paused||!readyForPA())return
  const beat=Math.floor(time*4)
  if(beat===lastBeat)return
  lastBeat=beat
  const pitch=[392,494,587,659,587,494,440,392,330,392,494,440,330,294,330,370][beat%16]
  effect(pitch,.39,.115*distanceGain,'triangle')
  if(beat%2===0){
   effect(pitch/4,.48,.19*distanceGain)
   effect(150,.23,.17*distanceGain,'sine',0,50)
  }else effect(2750,.14,.13*distanceGain,'noise')
 }
 return {mute,confirm,speak,stopBroadcast,departure,announce,readyForPA,emergencyCall,update,door,horn,concert,speedAlert(){
  effect(990,.15,.07);effect(740,.19,.07,'sine',.16)
 },bell(){
  effect(660,.48,.1);effect(880,.52,.1,'sine',.19)
 }}
}
