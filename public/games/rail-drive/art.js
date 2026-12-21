// Original vector rolling stock illustrations
function artwork(i,color='#8454ed'){
 const c=['#1358b5','#008e9c','#85c826','#e32b41','#bd2839',color,'#174992','#10a8bd','#671433','#006bda','#154597'][i],bullet=i===0||i===5||i>=9,steam=i===4
 const repeat=(n,f)=>Array.from({length:n},(_,k)=>f(k)).join('')
 const fill=n=>'url(#g'+i+n+')'
 const grad=(n,a,b,x=0)=>`<linearGradient id="g${i+n}" x2="${x}" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
 const glass=fill('w'),metal=fill('m'),body=fill('b')
 const side=`
 <g transform="matrix(1 0 0 1 0 25)">
 <path d="M140 1L440 59V95L140 120Z" fill="${steam?'#572f21':i===8?c:body}"/>
 <g transform="translate(140 1)">${repeat(32,j=>{
 let x=300*(1-Math.pow(.94,j)),s=1-x/420
 return `<g transform="translate(${x} ${x*.194}) scale(${s})"><rect y="107" width="20" height="15" fill="#27364b"/><rect y="${bullet?42:32}" width="14" height="${bullet?17:34}" rx="3" fill="${glass}" stroke="#8797a5"/>${j%6===0?'<rect y="6" width="3" height="104" fill="#354459"/>':!bullet&&j%3===1?'<rect y="22" width="18" height="82" fill="none" stroke="#718392"/><path d="M9 22v82" stroke="#788998"/>':''}</g>`
 })}</g>
 <path d="M140 73L430 79V84L140 89Z" fill="${c}"/><path d="M140 92L430 85" stroke="${i===1?'#83c946':c}" stroke-width="3"/>
 <path d="M140 0L430 56L430 60L140 14Z" fill="${steam?'#24293a':metal}"/></g>`
 const express=`<path d="M38 144Q20 134 45 112L97 54Q120 24 150 26L202 36L202 140L76 153Z" fill="${body}"/>
 <path d="M38 143Q57 151 95 138L202 124V141L75 155Q49 156 38 143" fill="#526680"/>
 <path d="M36 140Q96 144 137 106L202 98V110L147 116Q94 150 36 143" fill="${c}"/>
 <path d="M101 58Q119 32 150 33L170 38Q181 43 169 52L147 73Q140 79 122 78L88 75Z" fill="${glass}"/>
 <path d="M106 57L127 41L146 39L113 66L99 66Z" fill="#a3e7ff" opacity=".52"/>
 <path d="M45 115L82 84L135 85L80 104Z" fill="white" opacity=".72"/>
 <path d="M106 97L143 83L130 99L98 111Z" fill="#364763"/><path d="M110 98L137 88L127 96L105 106Z" fill="#fff9c4"/>
 <path d="M180 52L196 54V122L180 124Z" fill="none" stroke="#95a8bd"/><rect x="184" y="63" width="9" height="20" rx="4" fill="${glass}"/>
 ${i===9?'<path fill="#0863c7" d="M33 139L78 90L114 64L85 111L46 140Z"/><path d="M37 143L108 130L189 105L415 107" stroke="#3cefff" stroke-width="5" fill="none"/>':''}
 ${i===5?`<path d="M48 111L98 50Q122 19 152 26L424 79L424 86L175 44Q118 18 48 111" fill="${c}"/><path d="M90 143L149 113L410 106" fill="none" stroke="#11dbea" stroke-width="3"/>`:''}`
 const commuter=`<path d="M84 24L118 5L153 27M100 21L136 10" stroke="#3c4957" stroke-width="${i===7?0:3}" fill="none"/>
 <rect x="57" y="23" width="103" height="129" rx="${i===7?31:16}" fill="${i===8?c:metal}"/>
 <rect x="61" y="28" width="95" height="91" rx="12" fill="${i===3?'#28364a':c}"/>
 <rect x="64" y="31" width="89" height="70" rx="8" fill="#112337"/>
 <path d="M68 52H149V91H68Z" fill="${glass}"/><path d="M73 53H96L74 90H68ZM117 53H129L102 90H91Z" fill="#aedfff" opacity=".29"/>
 <path d="M109 50V93" stroke="#192335" stroke-width="5"/>
 <text x="108" y="45" fill="#ffc55e" font-size="10" text-anchor="middle" font-weight="bold">${['','常磐線','山手線','TX','','','貨物','海浜','阪急'][i]}</text>
 ${i===8?'<rect x="94" y="48" width="28" height="79" fill="none" stroke="#a78a7d" stroke-width="3"/><path d="M59 32Q61 21 79 22H139Q157 22 158 32Z" fill="#fff4db"/>':''}
 <path d="M60 106H157V119H60Z" fill="${c}"/><path d="M60 120H157" stroke="${i===1?'#8ac952':c}" stroke-width="4"/>
 <path d="M64 133H153L146 156H71Z" fill="#536477"/><rect x="93" y="135" width="31" height="17" fill="#192a3f"/>
 ${[67,132].map(x=>`<rect x="${x}" y="96" width="17" height="7" rx="2" fill="#fffcd6" stroke="#99abb2"/>`).join('')}`
 const loco=`<g fill="#fff" opacity=".9">${repeat(8,k=>`<circle cx="${87+k*18}" cy="${37-k*4}" r="${10+k*2}"/>`)}</g>
 <rect x="144" y="49" width="67" height="79" fill="#283442"/><path d="M138 50Q152 34 215 48V54Z" fill="#131d28"/>
 <rect x="178" y="60" width="22" height="23" fill="#83bfcd"/>
 <path d="M79 79L74 42H99L95 77" fill="#192532"/>
 <rect x="84" y="65" width="90" height="71" rx="14" fill="${glass}"/>
 ${repeat(4,k=>`<circle cx="${85+k*31}" cy="135" r="19" fill="#172330" stroke="#83919d" stroke-width="4"/><circle cx="${85+k*31}" cy="135" r="8" fill="#b23827"/>`)}
 <path d="M80 138L176 134" stroke="#c6ced5" stroke-width="6"/>
 <circle cx="84" cy="100" r="38" fill="#202a35" stroke="#101621" stroke-width="5"/><circle cx="84" cy="100" r="29" fill="none" stroke="#65727e" stroke-width="3"/>
 <rect x="60" y="92" width="48" height="15" fill="#121922" stroke="#d4aa62"/><text x="84" y="103" text-anchor="middle" font-size="10" fill="#fad58c">C 58</text>
 <circle cx="84" cy="65" r="9" fill="#fff2a0" stroke="#b69051" stroke-width="4"/><path d="M35 133H130V146H35Z" fill="#b83321"/><rect x="70" y="136" width="27" height="18" fill="#192331"/>`
 return `<svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
 ${grad('s',['#57bafb','#58c1eb','#4db6ef','#64bafa','#ffac69','#6869c6','#f7aa68','#4bcbd5','#c6a0ea','#295797','#5ca5d5'][i],i===5?'#ffb2ae':'#ecfbff')}
 ${grad('w','#406784','#0a1728',.45)}${grad('m','#f9ffff','#869bb0',.55)}${grad('b',i===10?'#fff650':'#ffffff',i===10?'#ffbd00':'#bacde1',.23)}</defs>
 <path fill="${fill('s')}" d="M0 0H400V180H0Z"/>
 <g fill="white" opacity=".8">${repeat(6,k=>`<path transform="translate(${k*92-80} ${20+(i*31+k*17)%56}) scale(${.55+(k%3)*.3})" d="M0 16Q8 5 25 9Q42 -20 66 6Q80 3 92 16Z"/>`)}</g>
 <path fill="#80abbf" d="M0 90L66 45L155 97L285 37L400 92V136H0Z"/><path fill="#fff" d="M242 57L285 37L327 57L292 51L278 58L275 51Z"/>
 ${[1,2,3,5,6,7,8].includes(i)?repeat(27,k=>`<rect x="${k*16}" y="${45+(k*43+i*7)%57}" width="15" height="142" fill="${k%2?'#91b5cc':'#608cae'}" stroke="#e0eff9" stroke-width="2" stroke-dasharray="2 5"/>`):''}
 <g opacity="${i===7?0:1}">
 <path fill="${steam?'#bf7537':'#568d77'}" d="M0 89Q60 66 170 115Q280 65 400 100V160H0Z"/>
 <path fill="#737f8e" d="M0 128L400 115V180H0Z"/>
 <path d="M0 167L400 121M77 186L416 126" stroke="#333e51" stroke-width="9"/><path d="M0 164L400 118M77 183L416 123" stroke="#dce6ef" stroke-width="3"/>
 <path d="M57 157L410 118" stroke="#1c293b" stroke-width="10"/>
 </g>
 ${i===7?'<path d="M0 162L420 114L420 124L0 200Z" fill="#687f94"/><path d="M0 155L420 114L420 119L0 176Z" fill="#e5eff4"/><path d="M230 148V190H254V144M345 130V190H360V128" fill="#687f94"/>':''}
 ${side}
 ${i===6?repeat(5,k=>{
  const x=420-202*Math.pow(.62,k),s=(420-x)/202
  return `<g transform="translate(${x} ${48+(x-218)*.23}) scale(${s}) skewY(6)"><path d="M0 0L74 9V73L0 92Z" fill="${['#8f254b','#167990','#d86a2f'][k%3]}" stroke="#31354a" stroke-width="3"/>${repeat(8,j=>`<path d="M${6+j*9} ${4+j}v${82-j*3}" stroke="#ffffff46" stroke-width="3"/>`)}</g>`
 }):''}
 ${steam?loco:bullet?express:commuter}</svg>`
}
