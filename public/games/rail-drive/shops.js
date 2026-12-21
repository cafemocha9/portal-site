// Reusable streetside buildings. Front doors face the road, toward negative x.
const shopTypes={
 bakery:['こむぎベーカリー','#aa5129',0xffdb9a,0xbb5731],
 cafe:['森のカフェ','#21624e',0xe7d7ab,0x21624e],
 clinic:['ひなた医院','#187c94',0xf1f6f7,0x289cbb],
 books:['みずき書店','#42316f',0xf2e6cc,0x463874],
 fire:['青空消防署','#ad2534',0xe2e0d9,0xc33037],
 school:['若葉小学校','#275483',0xffecc6,0x376292]
}
function shopBuilding(l,block){
 const {x,y,z,type}=l
 const [, ,wall,trim]=shopTypes[type]
 const b=(f,h,d,w,t,depth,c)=>block(x+f,y+h,z+d,w,t,depth,c)
 const floors={school:3,clinic:2,books:2}[type]||1
 const roof=5+(floors-1)*3.4
 b(1,roof/2,0,12,roof,20,wall)
 b(1,roof,0,12.65,.32,20.4,trim)
 for(let floor=1;floor<floors;floor++){
  for(let j=-4;j<=4;j++)b(-5.1,3.1+floor*3.4,j*2,.24,1.94,1.55,period===3&&j%2?0xffcd73:0x518399)
  b(-5.1,1.78+floor*3.4,0,.38,.18,20,trim)
 }
 if(type==='fire'){
  b(2,6,8,4,12,4,wall);b(2,12,8,4.4,.32,4.4,trim)
  for(let j=1;j<=3;j++)b(-.06,j*3,8,.23,1.4,2,0x29485c)
  for(const k of [-6,0,6]){
   b(-5.06,1.7,k,.14,3.4,5.1,0x283645)
   if(!k)continue
   for(let j=0;j<7;j++)b(-5.19,.22+j*.46,k,.14,.4,4.86,0x949da7)
  }
  b(-7.42,1.06,0,4.9,1.53,2.35,0xd72922)
  b(-8.89,2.03,0,1.94,1.06,2.25,0x233b50)
  b(-8.89,2.65,0,2.12,.18,2.44,0xfdf5e0)
  b(-8.96,2.87,0,.33,.24,1.66,0xff3838)
  b(-9.95,.53,0,.18,.23,2.3,0xbec8cc)
  for(const k of [-1,1]){
   b(-9.93,.98,k*.81,.16,.32,.44,0xffefb1)
   b(-7.44,.44,k*1.18,3.9,.74,.2,0x252b3a)
   b(-6.5,2.12,k*.66,3,.21,.17,0xe7eff2)
  }
  return
 }
 for(let j=-4;j<=4;j++)b(-5.08,1.49,j*2,.17,2.96,1.82,Math.abs(j)<1?0x182f43:0x3d6171)
 if(type==='school'){
  b(-5.34,roof-1.37,0,.42,2.58,2.55,0x1b385c)
  b(-5.59,roof-1.37,0,.12,2.25,2.25,0xffffff)
  b(-5.7,roof-.95,0,.09,.86,.1,0x101a26)
  b(-5.7,roof-1.37,.34,.09,.1,.7,0x101a26)
  b(-8,3.2,-8,.14,6.4,.14,0xdcdce8);b(-8,5.64,-6.7,.1,1.36,2.55,trim)
  for(let j=-2;j<=2;j++)b(-8,.32,5+j*.5,2.5,.64,.36,0x508e45)
 }
 if(type==='clinic'){
  for(const k of [-1,1]){
   b(-5.26,3.94,k*7,.33,1.76,1.76,trim)
   b(-5.47,3.94,k*7,.09,.34,1.2,0xffffff);b(-5.48,3.94,k*7,.09,1.2,.34,0xffffff)
  }
  for(const k of [-1,1])b(-7,1.52,k*2.5,.23,3.04,.23,trim)
  b(-7,3.08,0,2,.16,5.4,trim)
 }
 for(let j=-9;j<=9;j++)b(-5.97,3.27,j,2.04,.26,1,(type==='cafe'||type==='bakery')&&j%2?0xfff1cb:trim)
 if(type==='cafe'){
  for(const d of [-5,5]){
   b(-8,.78,d,1.5,.13,1.5,0x975934);b(-8,.39,d,.23,.78,.23,0x544c45)
   b(-8,.98,d,.2,.29,.2,0xffffff)
   for(const k of [-1,1])b(-8,.26,d+k*1.16,.63,.52,.6,trim)
   b(-8,1.61,d+.53,.07,3.22,.07,0x604b35)
   b(-8,3,d,3.6,.16,3.6,trim);b(-8,3.2,d,2.5,.3,2.5,trim)
  }
 }
 if(type==='books'||type==='bakery'){
  const books=type==='books'
  for(const d of [-5,5]){
   b(-5.73,.4,d,1.16,.8,5.5,0x91562c)
   for(let r=0;r<(books?3:2);r++){
    b(-5.76,.84+r*.55,d,1.15,.12,5.52,0xffd593)
    for(let j=-6;j<=6;j++)b(-5.89,1.1+r*.55,d+j*.389,books?.41:.76,books?.39:.26,.31,books?[0x285998,0xda4636,0xeebe48,0x2e8575][(r+j+6)%4]:j%2?0xc67b2f:0xf5bb66)
   }
  }
 }
}
