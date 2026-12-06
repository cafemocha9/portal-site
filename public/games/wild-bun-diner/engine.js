const Diner = (() => {
  const categories = ['バーガー','ポテト','サラダ','ドリンク','サイド'];
  const ingredients = ['バンズ','パティ','野菜','ポテト','飲料ベース','サイド食材','特製トッピング'];
  const prices = [45,110,35,40,30,55,45];
  const kitchenStations=[["prep","サラダ・仕込み台",-3.2],["grill","グリル",-1.2],["fryer","フライヤー",1.2],["drinks","ドリンクサーバー",2.8],["stove","スープコンロ",4.45],["oven","オーブン",6.35]].map(([id,label,x])=>({id,label,x,z:-5.1}));
  const groups = [
    'クラシック チーズ ダブルチーズ ベーコンレタス テリヤキ アボカド マッシュルーム スパイシーチリ フィッシュ チキン 目玉焼き パイン BBQ スモークベーコン オニオンリング ハラペーニョ ガーリック トリプルパティ メープル 野生の森スペシャル',
    'シューストリング クリンクル カーリー チーズポテト チリポテト',
    'グリーンサラダ シーザーサラダ コールスロー',
    'コーラ ジンジャーエール レモネード アイスティー コーヒー オレンジジュース バニラシェイク ベリーソーダ',
    'ナゲット オニオンリング チキンウィング コーンスープ モッツァレラスティック ピクルス グリルコーン ハッシュブラウン アップルパイ ブラウニー'
  ];
  const menu=groups.flatMap((group,c)=>group.split(' ').map((word,i)=>{
    const recipe=[[0,1,2],[3],[2,2],[4],[5]][c].slice();
    if(c===0 && i>0 || c===1 && i>=3) recipe.push(6);
    if(c===0 && [2,17].includes(i)) recipe.push(1);
    if(c===0 && i===17) recipe.push(1);
    const station=['grill','fryer','prep','drinks',['fryer','fryer','fryer','stove','fryer','prep','grill','fryer','oven','oven'][i]][c];
    return {name:word+(c===0?'バーガー':''),c,station,recipe,price:[580,260,320,210,290][c]+i*15,seconds:[4,3,2,1,3][c]};
  }));
  const people=['クマのブルーノ','キツネのルカ','ウサギのミミ','ネコのモカ','イヌのバディ','パンダのリン'];
  const animals=['bear','fox','rabbit','cat','dog','panda'];
  const traits=['健啖家','軽食派','まとめ買い','グループ','おひとり様','常連'];
  const pick=(n,r)=>Math.floor(r()*n);
  function guest(s,r=Math.random){
    const trait=pick(s.served?6:5,r);
    const person=trait===5?s.lastPerson:pick(6,r);
    const count=trait===3?3+pick(3,r):1;
    const n=[2,1,4+pick(2,r),count,1,2][trait];
    const items=Array.from({length:n},()=>trait===1?20+pick(26,r):pick(46,r));
    return {id:++s.serial,trait,person,animal:animals[person],count,foreign:r()<0.1,items,patience:trait===0?65:105};
  }
  function fresh(name){
    const s={version:1,name,day:1,left:300,phase:'open',money:6000,store:Array(7).fill(18),prep:Array(7).fill(0),line:[],orders:[],seated:[],staff:[],applicant:null,serial:0,served:0,sales:0,daily:0,today:0,dirty:0,lost:0,lastPerson:0,arrival:22,auto:5};
    s.line.push(guest(s));return s;
  }
  function atRegister(s){return !!s.line[0]?.walkers?.[0]?.arrived}
  function accept(s){
    if(!atRegister(s) || s.orders.length>=6)return false;
    const g=s.line.shift();s.orders.push({...g,done:[],job:0});return true;
  }
  function retrieve(s){let n=0;s.store.forEach((v,i)=>{const a=Math.min(v,Math.max(0,16-s.prep[i]));s.prep[i]+=a;s.store[i]-=a;n+=a});return n}
  function buy(s,i){if(!Number.isInteger(i)||i<0||i>=7||s.money<prices[i]*6)return false;s.money-=prices[i]*6;s.store[i]+=6;return true}
  const yellow={start:.54,end:.78};
  function meterPosition(phase){return 1-Math.abs(1-phase%2)}
  function portions(o){
    if(!o.portions){
      o.portions=o.items.map((_,i)=>({done:i<o.done.length}));
      const next=o.portions[o.done.length];
      if(next&&o.meter!=null)next.meter=o.meter;
      if(next&&o.job>0)next.job=o.job;
      delete o.meter;delete o.job;
    }
    return o.portions;
  }
  function completePortion(o,index){
    o.portions[index]={done:true};
    o.done.push(o.items[index]);
  }
  function finishCooking(s,o,index){
    if(s.phase!=='open'||!s.orders.includes(o))return false;
    const portion=portions(o)[index];
    if(portion?.meter==null)return false;
    const pos=meterPosition(portion.meter);
    if(pos<yellow.start||pos>yellow.end)return false;
    completePortion(o,index);return true;
  }
  function hasIngredients(s,item){
    return item.recipe.every((ingredient,index,recipe)=>s.prep[ingredient]>=recipe.slice(0,index+1).filter(i=>i===ingredient).length);
  }
  function cook(s,o,station,index,automatic=false){
    if(!o)return false;
    const part=portions(o)[index];
    if(!part||part.done||part.job>0||part.meter!=null)return false;
    const m=menu[o.items[index]];
    if(station!==m.station||!hasIngredients(s,m))return false;
    m.recipe.forEach(i=>s.prep[i]--);
    if(automatic)part.job=m.seconds;else part.meter=0;
    return true;
  }
  function serve(s,o,r=Math.random){
    if(!o || !s.orders.includes(o)||o.done.length!==o.items.length)return false;
    const amount=o.items.reduce((sum,id)=>sum+menu[id].price,0);
    s.orders.splice(s.orders.indexOf(o),1);s.sales+=amount;s.daily+=amount;s.money+=amount;
    s.served+=o.count;s.today+=o.count;s.lastPerson=o.person;
    const seats=reserveSeats(s,o.count,o.id);
    s.seated.push({...o,seats,stay:o.trait===0?8:22});
    if(s.day<=3 && !s.orders.length&&!s.line.length)s.arrival=3;
    if(s.day<120&&!s.applicant&&s.staff.length<3&&!s.staff.some(p=>p.person===o.person)&&(s.served===o.count||r()<.16)){
      const party=s.seated.at(-1);
      s.applicant={person:o.person,meal:{id:o.id,trait:o.trait,items:o.count===1?o.items.slice():o.items.slice(0,1)},walker:{...(o.walkers?.[0]||{x:3.35,z:.68}),arrived:false},
        route:[[-4.88,.84],[-4.88,-1.38],[-6.9,-1.38],[-9.7,-1.38],[-10.53,-2.43],[-11.65,-2.43]]};
      if(party.count===1)s.seated.pop();
      else{party.count--;party.seats=party.seats.slice(1);party.walkers=party.walkers?.slice(1)}
    }
    return true;
  }
  const roles=['調理','レジ','清掃・補充'];
  const profiles=[
    ['森で家族の夕飯を作っています。みんなが食べている顔を見るのが好きです。','鉄板でパティを同じ焼き加減に仕上げることです。','早口で注文を聞くと、もう一度確認したくなります。'],
    ['街道の朝市で手伝いをしているルカです。旅のお客様ともよく話します。','注文を聞きながら、おすすめの一品を紹介できます。','揚げ物の油のはねる音には、まだ慣れていません。'],
    ['ミミです。毎朝、店先を掃くのが日課です。','小さな食べこぼしや、足りない備品にすぐ気づきます。','大きな声でお客様を呼ぶのは少し緊張します。'],
    ['喫茶店で飲み物を作っていたモカです。','何杯頼まれても、分量をそろえて注げます。','重い箱は、少しずつ分けて運びます。'],
    ['バディです。この店で初めて食べたバーガーが忘れられません。','顔と名前を覚えて、常連さんに声をかけることです。','細かな盛り付けには、少し時間がかかります。'],
    ['リンです。家では台所の片付け係をしています。','使う順番に食材を並べて、棚を整えることです。','にぎやかな時間のレジは、まだ練習中です。']
  ];
  function onShift(s,p){return s.day>=(p.startDay??1)}
  function finishInterview(s,r=Math.random){
    const a=s.applicant;if(!a)return false;
    const meal=a.meal||{id:++s.serial,trait:4,items:[]};
    const p={...meal,person:a.person,animal:animals[a.person],count:1,walkers:[{...(a.walker||{x:-11.65,z:-2.43}),kind:'interview'}]};
    const takeout=r()<.5;
    p.takeout=takeout;p.afterInterview=true;
    if(takeout){s.exiting??=[];s.exiting.push(p)}
    else{s.seated.push({...p,seats:reserveSeats(s,1,meal.id),stay:meal.trait===0?8:22})}
    s.applicant=null;
    return takeout?'買った料理は持ち帰って、家でいただきます。':'買った料理は、店内の席でいただきます。';
  }
  function hire(s,role,r=Math.random){
    if(!s.applicant||s.phase!=='open'||s.day>=120||s.staff.length>=3||s.money<500||!Number.isInteger(role)||!roles[role])return false;
    s.money-=500;s.staff.push({person:s.applicant.person,role,startDay:s.day+1});return finishInterview(s,r);
  }
  function assign(s,index,role){
    if(!s.staff[index]||!Number.isInteger(role)||!roles[role])return false;
    s.staff[index].role=role;return true;
  }
  const roomDoors=[-4.68,-1.38];
  function doorSlide(x,z,door){return 1.56*Math.max(0,Math.min(1,(2.25-Math.hypot(x+8.05,z-door))/.95))}
  function clearDoorway(z){
    return roomDoors.some(d=>Math.abs(z-d)<.56 && Math.abs(z-(d-doorSlide(-8.05,z,d)))>.99);
  }
  function walk(w,target,dt){
    const dx=target[0]-w.x,dz=target[1]-w.z,d=Math.hypot(dx,dz),step=Math.min(1.65*dt,d);
    w.arrived=d-step<.001;
    if(d>.001){
      const x=w.x+dx/d*step,z=w.z+dz/d*step;
      if((w.x+8.05)*(x+8.05)<=0&&x!==w.x&&!clearDoorway(w.z+(z-w.z)*(-8.05-w.x)/(x-w.x))){w.arrived=false;return 0}
      w.x=x;w.z=z;w.turn=Math.atan2(dx,dz);w.stride=(w.stride||0)+step*8;
    }
    return Math.max(0,dt-step/1.65);
  }
  const workPoints={grill:[-1.2,-5.05],prep:[-3.2,-5.05],fryer:[1.2,-5.05],drinks:[2.8,-5.05],stove:[4.45,-5.05],oven:[6.35,-5.05],register:[2,-2.94],clean:[5.35,2.62],stock:[-5.5,-4.95]};
  function staffRoute(w,target){
    const lane=4.45,back=roomDoors[0];
    const kitchen=w.z<=-2.65,toKitchen=target[1]<=-2.65;
    const route=[];
    if(w.x< -11.30)route.push([-11.30,w.z]);
    const x=Math.max(w.x,-11.30);
    route.push(kitchen?[x,back]:[lane,w.z]);
    if(kitchen!==toKitchen)route.push([lane,back]);
    if(target[0]< -11.30)route.push([-11.30,back],[-11.30,target[1]]);
    else route.push(toKitchen?[target[0],back]:[lane,target[1]]);
    route.push(target);return route;
  }
  function moveStaff(s,dt){
    const claimedOrders=new Set();
    let cashierNeeded=s.line.length>0&&s.orders.length<6;
    let spills=s.dirty,stockNeeded=s.store.some((n,i)=>n>0&&s.prep[i]<16);
    s.staff.forEach((p,i)=>{
      if(!onShift(s,p))return;
      if(p.shiftDay!==s.day){p.walker={x:4.25,z:7.42+i*.68,turn:Math.PI};p.shiftDay=s.day;p.task=null;p.orderId=null}
      const w=p.walker;
      let task='rest',order,portionIndex;
      if(p.role===0){
        const current=s.orders.find(o=>o.id===p.orderId);
        for(const o of [current,...s.orders]){
          if(!o||claimedOrders.has(o.id))continue;
          const parts=portions(o);
          const index=o===current&&parts[p.portionIndex]?.job>0?p.portionIndex:
            parts.findIndex((part,j)=>!part.done&&!part.job&&part.meter==null&&hasIngredients(s,menu[o.items[j]]));
          if(index<0)continue;
          order=o;portionIndex=index;claimedOrders.add(o.id);task=menu[o.items[index]].station;break;
        }
      }else if(p.role===1&&cashierNeeded){task='register';cashierNeeded=false}
      else if(p.role===2){
        if(spills>0){task='clean';spills--}
        else if(stockNeeded){task='stock';stockNeeded=false}
      }
      p.orderId=order?.id??null;
      p.portionIndex=portionIndex??null;
      if(p.task!==task){
        const target=task==='rest'?[-12.14,-5.74+i*.75]:workPoints[task];
        w.route=staffRoute(w,target);p.task=task;w.arrived=false;
      }
      let left=dt;
      while(w.route?.length){
        left=walk(w,w.route[0],left);
        if(!w.arrived)break;
        w.route.shift();
      }
      if(w.route?.length)return;
      w.arrived=true;w.turn=task==='rest'?Math.PI/2:p.role===0?Math.PI:0;
      if(s.auto>0||task==='rest')return;
      if(task==='clean')s.dirty=Math.max(0,s.dirty-1);
      else if(task==='stock')retrieve(s);
      else if(task==='register')accept(s);
      else if(order)cook(s,order,task,portionIndex,true);
    });
  }
  const tableRows=[-3.8,0,3.8],counterStools=[-4.8,-2.4,0,2.4,4.8];
  const capacity=8+tableRows.length*4+counterStools.length;
  function reserveSeats(s,count,id){
    const used=new Set(s.seated.flatMap(p=>p.seats||[]));
    const result=[];
    for(let i=0;i<capacity&&result.length<count;i++){
      const n=(Math.max(0,id-1)*4+i)%capacity;
      if(!used.has(n))result.push(n);
    }
    while(result.length<count)result.push(null);
    return result;
  }
  function seatPoint(n){
    if(n>=20)return [13.0,counterStools[n-20]];
    if(n>=8)return [9.95+(n%2)*.82,tableRows[Math.floor((n-8)/4)]+(n%4<2?-.88:.88)];
    return [-6.95+(n%2)*.9,(n<4?1.24:4.29)+(n%4<2?-.84:.84)];
  }
  function moveGuests(s,dt){
    s.exiting??=[];
    if(s.applicant){
      const a=s.applicant;
      a.walker??={x:-11.65,z:-2.43,arrived:true,turn:0};
      let left=dt;
      while(a.route?.length){
        left=walk(a.walker,a.route[0],left);
        if(!a.walker.arrived)break;
        a.route.shift();
      }
      if(!a.route?.length){a.walker.arrived=true;a.walker.turn=0}
    }
    let lineIndex=0,waiting=0;
    function party(p,kind){
      p.walkers??=Array.from({length:p.count},(_,i)=>({x:4.25,z:7.4+i*.64,turn:Math.PI}));
      p.walkers.forEach((w,i)=>{
        let dest,via=[];
        if(kind==='line'){const n=lineIndex++;dest=[2+(n%2)*.6,-.12+Math.floor(n/2)*.63]}
        if(kind==='wait'){const n=waiting++;dest=[3.35+(n%4)*.54,.68+Math.floor(n/4)*.58]}
        if(kind==='seat'){
          const n=p.seats[i];
          if(n==null){w.arrived=false;return}
          dest=seatPoint(n);
          if(n<8)via=[[-4.66,.84],[-4.66,dest[1]]];
          else if(n<20){const aisle=dest[1]+(n%4<2?-.78:.78);via=[[4.75,2.3],[8.65,2.3],[8.65,aisle],[dest[0],aisle]]}
          else via=[[4.75,2.0],[12.15,2.0],[12.15,dest[1]]];
        }
        if(kind==='exit'){
          dest=[4.25,8.1+i*.26];
          if(w.x< -4.6 && w.kind!=='interview')via.push([-4.65,w.z]);
          if(w.x>9){const n=p.seats?.[i];if(n>=20)via.push([12.15,w.z],[12.15,2.0]);else {const aisle=w.z+(n%4<2?-.78:.78);via.push([w.x,aisle],[8.65,aisle],[8.65,2.0])}via.push([4.75,2.0])}
          via.push([4.25,5.85]);
        }
        if(w.kind==='interview')via.unshift([-10.53,-2.43],[-9.7,-1.38],[-6.9,-1.38],[-4.88,-1.38],[-4.88,.84]);
        if(w.kind!==kind){w.route=via;w.kind=kind;w.arrived=false}
        let remaining=dt;
        while(w.route?.length){remaining=walk(w,w.route[0],remaining);if(remaining<=0){w.arrived=false;return}w.route.shift()}
        walk(w,dest,remaining);
        if(w.arrived && kind!=='exit')w.turn=kind==='seat'?(p.seats[i]>=20?Math.PI/2:p.seats[i]%4<2?0:Math.PI):Math.PI;
      });
    }
    for(const p of s.seated){
      p.seats??=Array(p.count).fill(null);
      p.seats.forEach((n,i)=>{if(n==null||n>=capacity)p.seats[i]=reserveSeats(s,1,p.id)[0]});
    }
    for(const p of s.line)party(p,'line');
    for(const p of s.orders)party(p,'wait');
    for(const p of s.seated)party(p,'seat');
    for(const p of s.exiting)party(p,'exit');
    s.homeMeals??=[];
    for(const p of s.exiting)if(p.takeout&&p.walkers.every(w=>w.arrived))s.homeMeals.push({items:p.items,person:p.person,left:22});
    for(const meal of s.homeMeals)meal.left-=dt;
    s.homeMeals=s.homeMeals.filter(meal=>meal.left>0);
    s.exiting=s.exiting.filter(p=>!p.walkers.every(w=>w.arrived));
  }
  function tick(s,dt,r=Math.random){
    if(s.phase!=='open'||dt<=0)return;
    dt=Math.min(dt,s.left);s.left=Math.max(0,s.left-dt);s.arrival-=dt;s.auto-=dt;
    for(const o of s.orders)portions(o).forEach((part,i)=>{
      if(part.job>0){part.job=Math.max(0,part.job-dt);if(!part.job)completePortion(o,i)}
    });
    const beginner=s.day<=3;
    moveGuests(s,dt);
    moveStaff(s,dt);
    if(!beginner)for(const g of s.line)g.patience-=dt;
    const leaving=s.line.filter(g=>g.patience<=0);s.exiting.push(...leaving);s.lost+=leaving.length;s.line=s.line.filter(g=>g.patience>0);
    for(const g of s.seated)if(g.walkers.every(w=>w.arrived))g.stay-=dt;
    s.exiting.push(...s.seated.filter(g=>g.stay<=0));
    s.dirty+=s.seated.filter(g=>g.stay<=0).length;s.seated=s.seated.filter(g=>g.stay>0);
    const canArrive=beginner?!s.orders.length&&!s.line.length:s.line.length<4;
    if(s.arrival<=0&&canArrive){s.line.push(guest(s,r));s.arrival=15+pick(13,r)+Math.min(15,s.dirty*2)}
    if(s.auto<=0)s.auto=5;
    if(s.left===0){s.dirty+=s.seated.length;s.seated=[];s.phase=s.day===120?'ending':'closed'}
  }
  function next(s){if(s.phase!=='closed')return false;s.day++;s.left=300;s.phase='open';s.daily=0;s.today=0;s.line=[];s.orders=[];s.exiting=[];s.arrival=18;s.line.push(guest(s));return true}
  return {menu,kitchenStations,portions,categories,ingredients,prices,traits,people,animals,roles,profiles,onShift,assign,guest,fresh,retrieve,buy,accept,atRegister,cook,serve,hire,finishInterview,tick,next,yellow,meterPosition,finishCooking,tableRows,counterStools,roomDoors,doorSlide,clearDoorway};
})();
if(typeof module!=='undefined') module.exports=Diner;
