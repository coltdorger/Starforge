import {PI,V,plate,box,drum,girder,steel,dark,black,red,lamp,ice,glass,rod,sides,repeat,place,loft,ring,hull,deck,light,white,yellow,oval,coat} from './palette.mjs'
const surf=coat('Boot stripe',0x32383f,.18,.72),cargo=[coat('Oxide',0x944d3f),coat('Canvas',0x818276),coat('Baltic',0x44657a)]
function shipBase(plan){
 // Tapered waterline and sheer. Stations run from the transom to the bow.
 for(const [mat,y1,y2,w1,w2] of [[surf,0,.116,.81,.857],[hull,.116,.961,.857,1],[deck,.96,1,1,.992]]){
  loft(mat,plan.map(([z,w,h])=>[V(-w*w1,h*y1,z),V(w*w1,h*y1,z),V(w*w2,h*y2,z),V(-w*w2,h*y2,z)]))
 }
 for(const s of sides)for(let j=1;j<plan.length;j++){
  const [z,w,h]=plan[j-1],[z2,w2,h2]=plan[j]
  const at=t=>[(w+t*(w2-w))*.969*s,h+(h2-h)*t,z+(z2-z)*t]
  const p=at(0),q=at(1)
  girder(light,[p[0],p[1]+.091,p[2]],[q[0],q[1]+.091,q[2]],.019)
  repeat(Math.ceil((z2-z)/.627),i=>{
    const [x,y,l]=at(i/Math.ceil((z2-z)/.627))
    box(steel,x,y+.051,l,.022,.11,.023)
  })
 }
}
function bridge(w,z,y){
 plate(hull,0,y+.316,z,w,.643,2.24,.22,.872)
 plate(light,0,y+.716,z+.285,w*.951,.264,1.397,.19,1.093)
 plate(glass,0,y+.963,z+.288,w*1.029,.226,1.433,.206,1.037)
 plate(light,0,y+1.117,z+.288,w*1.082,.095,1.522,.21,.971)
 plate(deck,0,y+1.177,z+.271,w*.946,.041,1.251,.2)
 for(let j=-3;j<=3;j++)box(light,j*w*.118,y+.959,z+1.009,.032,.248,.033)
 for(const s of sides){
  for(let j=-1;j<=1;j++)box(light,s*w*.527,y+.968,z+.251+j*.357,.029,.254,.043)
  box(deck,s*w*.496,y+.761,z+.038,.323,.072,.85)
  box(s>0?red:ice,s*w*.562,y+.875,z+.252,.082,.108,.101)
  for(let i=0;i<4;i++)box(glass,s*w*.489,y+.322,z-.613+i*.399,.058,.096,.146)
  rod(steel,[s*w*.373,y+1.182,z+.743],[s*w*.373,y+1.694,z+.743],.019,.012,5)
  drum(light,s*w*.322,y+1.271,z+.486,.101,.171,'y',8)
 }
}
function mast(z,y,h,fat){
 const w=fat?.447:.267
 drum(hull,0,y+h*.349,z,w,h*.706,'y',8,w*.461)
 drum(dark,0,y+h*.862,z,.041,h*.34,'y',6,.024)
 box(steel,0,y+h*.721,z,1.55,.054,.164)
 box(light,0,y+h*.899,z,.833,.048,.096)
 for(const s of sides){
   girder(steel,[s*.098,y+h*.485,z],[s*.647,y+h*.726,z],.036)
   box(dark,s*.697,y+h*.747,z,.058,.181,.067)
   rod(steel,[s*.618,y+h*.735,z],[s*.618,y+h*.88,z],.016,.012,5)
 }
 box(lamp,0,y+h*1.032,z,.048,.05,.057)
 box(deep,0,y+h*.583,z+.186,.301,.372,.118,.164)
}
const deep=coat('Graphite',0x303c47,.16,.75)
function funnel(x,z,y,w){
 plate(hull,x,y+.335,z,w,.667,.708,.205,.873)
 plate(black,x,y+.705,z,w*.916,.146,.645,.215)
 for(let j=0;j<4;j++)box(steel,x,y+.796,z-.204+j*.136,w*.655,.038,.031)
}
function turret(z,y,yaw){
 place(()=>{
  drum(dark,0,.076,0,.349,.146,'y',12)
  plate(light,0,.264,0,.667,.305,.749,.3,.727)
  box(deck,0,.269,.343,.208,.161,.157)
  rod(hull,[0,.275,.361],[0,.431,1.294],.066,.037,8)
 },0,y,z,yaw)
}
function well(z,y,cols,rows){
 box(dark,0,y+.047,z,.203*cols+.092,.094,.225*rows+.087)
 for(let j=0;j<cols;j++)for(let i=0;i<rows;i++)box(steel,(j-(cols-1)/2)*.203,y+.104,z+(i-(rows-1)/2)*.225,.183,.023,.201)
}
function landing(z,y,r){
 ring(white,0,y+.006,z,r,.018,'y',32,4)
 box(yellow,0,y+.014,z,r*.69,.016,.053)
 for(const s of sides){
   box(yellow,s*r*.341,y+.013,z,.053,.017,r*1.053)
   box(white,s*r*1.121,y+.009,z,.026,.016,r*2.227)
   box(ice,0,y+.014,z+s*r*1.207,r*1.282,.022,.046)
 }
}
function warship(large){
 const w=large?1.103:.883
 shipBase([[-7.15,w*.78,.706],[-6.51,w*.966,.706],[-3.592,w,.706],[-1.123,w,.766],[2.794,w,.847],[4.726,w*.875,.888],[6.238,w*.466,.982],[7.286,.044,1.044]])
 bridge(w*1.619,1.711,.83)
 mast(1.684,1.998,large?2.016:1.657,large)
 plate(hull,0,1.042,-.156,w*1.642,.569,1.797,.11,.894)
 plate(deck,0,1.334,-.159,w*1.544,.037,1.682)
 for(const s of sides){
  const x=s*w
  for(let i=0;i<9;i++)box(deep,x*.962,.536,2.595-i*.679,.042,.059,.145)
  for(const z of [3.89,4.094])box(ice,x*.887,.65,z,.039,.239,.116,-s*.07)
  girder(steel,[x*.762,1.169,-1.191],[x*.807,1.57,-1.669],.055)
  oval(yellow,x*.771,1.032,-1.689,.139,.105,.432,8,4)
  oval(deep,x*.771,1.099,-1.645,.089,.056,.233,7,4)
  for(let i=0;i<3;i++)drum(white,x*.795,1.007,1.188-i*.229,.078,.266,'x',8)
  box(hull,x*.551,1.348,.33,.143,.317,.648)
  box(black,x*.552,1.382,.671,.123,.179,.024)
  drum(light,x*.53,1.544,.391,.161,.319,'y',8)
  oval(white,x*.53,1.73,.391,.162,.172,.162)
  drum(steel,x*.483,.954,5.765,.078,.114,'y',8)
 }
 turret(4.842,.88,0)
 well(3.549,.858,large?6:4,5)
 if(large){
   for(const s of sides)funnel(s*.358,-.456,1.343,.59)
   plate(hull,0,1.013,-2.599,1.387,.617,2.453,.21,.936)
   plate(deck,0,1.359,-2.649,1.347,.09,2.213)
   funnel(0,-2.073,1.381,.643)
   mast(-2.763,1.391,1.478,false)
   well(-4.549,.715,5,4)
   turret(-5.484,.726,PI)
   for(const s of sides){
     drum(hull,s*.556,1.493,-3.329,.197,.202)
     oval(white,s*.556,1.616,-3.329,.212,.209,.212)
   }
 }else{
   funnel(0,-.283,1.328,.831)
   plate(hull,0,1.139,-2.801,1.335,.845,2.574,.147,.852)
   plate(deck,0,1.588,-2.777,1.189,.096,2.332)
   box(dark,0,1.122,-4.093,.949,.609,.038)
   for(let j=0;j<6;j++)box(steel,0,.882+j*.103,-4.122,.853,.069,.028)
   oval(white,0,1.78,-2.413,.279,.319,.279,10,6)
   landing(-5.537,.707,.648)
 }
}
function transport(){
 shipBase([[-6.614,1.456,.831],[-5.874,1.576,.831],[3.866,1.576,.831],[5.118,1.426,.927],[6.352,.706,1.067],[6.721,.164,1.08]])
 plate(hull,0,1.139,-3.513,2.743,.638,2.482,.141,.987)
 bridge(2.495,-3.431,1.453)
 mast(-3.668,2.604,1.692,false)
 for(const s of sides){
   funnel(s*.846,-4.301,1.451,.707)
   for(let j=0;j<9;j++)box(deep,s*1.525,.58,3.514-j*.723,.066,.103,.274)
   for(const z of [3.215,3.518])box(ice,s*1.57,.517,z,.03,.553,.168)
   drum(light,s*1.257,1.044,4.397,.136,.296)
   box(steel,s*1.189,1.402,4.246,.154,1.073,.173)
   girder(yellow,[s*1.192,1.915,4.253],[s*.486,1.967,3.449],.127)
   oval(red,s*1.412,1.286,-3.562,.169,.174,.648,9,5)
   box(white,s*1.417,.854,-5.71,.05,.02,1.572)
 }
 // Recessed cargo bays, individually ribbed containers and open stern ramp.
 for(let j=0;j<3;j++){
   const z=-1.257+j*1.932
   box(black,0,.867,z,2.619,.087,1.839)
   for(let i=0;i<4;i++){
     const x=(i-1.5)*.635,h=.612+(j===0&&i!==0?.47:0)
     box(cargo[(i+j)%3],x,.906+h/2,z,.593,h,1.733)
     for(const s of sides)box(steel,x+s*.268,.922+h,z,.021,.024,1.679)
     for(let n=0;n<6;n++)box(cargo[(i+j)%3],x,.916+h,z-.688+.271*n,.543,.036,.049)
     for(const s of sides)box(dark,x+s*.14,.897+h*.511,z+.878,.024,h*.852,.029)
   }
 }
 box(hull,0,1.011,5.352,1.36,.171,.549)
 for(let j=0;j<5;j++)box(deck,0,1.103,5.152+j*.097,1.243,.039,.053)
 box(steel,0,.865,-5.722,2.366,.091,1.737)
 for(let j=0;j<11;j++)box(deck,0,.922,-6.482+j*.149,2.229,.041,.049)
 for(const s of sides)box(yellow,s*1.099,.949,-5.706,.051,.032,1.59)
}
export const fleet={transport,destroyer:()=>warship(false),cruiser:()=>warship(true)}
