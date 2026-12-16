import {T,part,PI,blade,box,chine,coat,drum,oval,plate,place,ring,rod,girder,sides,tilted,repeat,black,blue,dark,deck,field,glass,hull,ice,lamp,light,red,sage,steel,white,yellow} from './palette.mjs'
import {truck} from './vehicles.mjs'
import {figure} from './squads.mjs'
const graphite=coat('Slate ceramic',0x48525e,.32,.62), ash=coat('Haze grey',0x657280,.26,.57)
function wing(m,s,pts,y=0,h=.08){
 blade(m,pts.map(([x,z,dy=0])=>[s*x,y+dy,z]),h)
}
function stealth(){
 chine(graphite,[[-3.8,.86,-.21,.13],[-2,1.29,-.38,.35],[.86,1.18,-.42,.4],[2.36,.59,-.24,.33],[4.55,.04,-.06,.02]])
 chine(glass,[[.16,.23,.29,.48],[1.45,.37,.32,.85],[2.15,.3,.25,.76],[2.77,.06,.21,.3]])
 for(const s of sides){
  wing(ash,s,[[.41,2.83],[3.34,-.72],[3.14,-1.67],[1.1,-2.49],[.45,-1.75]],0,.115)
  wing(graphite,s,[[1.4,-2.31],[3.1,-1.73],[3.14,-1.46],[1.4,-1.98]],.119,.022)
  wing(graphite,s,[[.69,-2.28],[2.39,-3.28],[2.19,-4.12],[.74,-3.63]],-.06)
  wing(ice,s,[[2.86,-.26],[3.04,-.47],[2.96,-1.62],[2.8,-1.68]],.12,.016)
  place(()=>{
   chine(ash,[[-3.57,.46,-.28,.25],[-1,.64,-.51,.46],[1.32,.5,-.39,.23],[1.6,.37,-.29,.13]])
   box(black,0,-.08,1.61,.58,.29,.028)
   plate(dark,0,0,-3.73,.85,.34,.65)
   box(black,0,0,-4.06,.64,.17,.08)
   for(let i=-2;i<=2;i++)box(steel,i*.144,.183,-3.77,.116,.02,.41)
   wing(graphite,s,[[.16,-1.53],[.75,-2.75,1.26],[.8,-3.48,1.36],[.19,-3.23,.09]],.21,.09)
   wing(ice,s,[[.69,-2.65,1.14],[.72,-2.72,1.21],[.78,-3.45,1.29],[.74,-3.42,1.22]],.32,.018)
  },s*.68,0,0)
 }
}
function bomber(){
 for(const s of sides){
  wing(graphite,s,[[0,3.23],[8,-1.5],[7.81,-2.25],[4.2,-1.05],[3,-1.95],[2,-1.51],[.95,-2.53],[0,-2.1]],0,.18)
  wing(ash,s,[[.55,2.86],[7.98,-1.51],[7.88,-1.7],[.56,2.49]],.18,.032)
  wing(ash,s,[[2.23,1.19],[5.5,-.6],[4.19,-.98],[3.04,-1.81],[2.37,-1.49]],.185,.01)
  wing(ice,s,[[6.97,-1.18],[7.16,-1.28],[7.02,-1.94],[6.82,-1.87]],.19,.026)
  for(const x of [1.14,1.82])place(()=>{
    chine(graphite,[[-1.72,.32,.14,.23],[-.4,.41,.08,.63],[.87,.35,.15,.55],[1.28,.32,.15,.39]])
    box(black,0,.29,1.28,.5,.18,.06)
    box(black,0,.19,-1.68,.48,.09,.11)
  },s*x,0,x>1.5?-.34:0)
 }
 chine(graphite,[[-2.21,.2,-.04,.23],[-.85,1.16,-.42,.51],[1.31,1,-.45,.78],[2.3,.65,-.16,.68],[3.3,.05,.01,.17]])
 chine(glass,[[1.51,.32,.59,.83],[2.19,.51,.51,.8],[2.57,.25,.42,.58]])
 box(ash,0,.75,2.13,.058,.121,.31)
}
function widebody(early){
 const skin=early?light:blue
 oval(skin,0,0,0,.65,.69,6,24,14)
 chine(skin,[[-5.88,.08,.25,.46],[-3.3,.54,-.43,.56],[-1,.63,-.61,.67],[3.92,.59,-.55,.57],[5.22,.47,-.47,.37],[5.85,.18,-.18,.11]])
 chine(glass,[[4.71,.48,.16,.45],[5.09,.454,.11,.403],[5.5,.318,.08,.22]])
 for(const s of sides){
  wing(skin,s,[[0,1.53],[5.91,-1.16,.34],[5.93,-1.65,.35],[1,-.87],[0,-1.05]],early?-.27:.31,.16)
  wing(ash,s,[[1.15,-.79],[5.61,-1.54,.33],[5.55,-1.43,.33],[1.15,-.54]],early?-.102:.478,.02)
  wing(skin,s,[[0,-3.94],[2.42,-5.29],[2.41,-5.83],[0,-5.28]],early?.22:2.16,.11)
  for(const x of [1.69,3.48])place(()=>{
   box(ash,0,.34,-.24,.121,.55,.62)
   drum(blue,0,0,0,.29,1.37,'z',16,.395)
   drum(steel,0,0,.68,.398,.13,'z',16)
   drum(black,0,0,.753,.333,.04,'z',16)
   drum(light,0,0,.805,.096,.12,'z',8,.024)
   drum(dark,0,0,-.77,.21,.22,'z',12,.27)
  },s*x,(early?-.76:-.19)+x*.05,1.93-x*.45)
  for(let i=0;i<10;i++)box(glass,s*.628,.14,2.5-i*.5,.032,.125,.154)
  box(ice,s*5.47,early?.228:.81,-1.26,.17,.04,.6)
  if(early)girder(ash,[s*.32,.49,-1.19],[s*.86,1.55,-1.46],.13,.38)
 }
 chine(skin,[[-5.97,.032,2.07,2.32],[-5.4,.092,.34,2.32],[-4.96,.11,.3,2.32],[-3.51,.144,.31,.57]])
 box(ice,0,1.99,-5.32,.214,.18,1.03)
 if(early){
  oval(black,0,1.73,-1.31,1.99,.268,1.99,32,10)
  drum(steel,0,1.73,-1.31,2,.055,'y',36)
  oval(white,0,1.84,-1.31,.235,.175,1.84,16,8)
 }
}

function carrier(){
 chine(hull,[[-9,1.4,0,.85],[-6,1.6,0,1],[3,1.48,0,1],[7,.95,0,1],[9,.08,.04,1]])
 const outline=[[0,9.25],[1.37,9.25],[1.6,6],[1.54,3],[2.34,1.87],[2.34,-5],[1.67,-6],[1.59,-9],[-1.61,-9],[-2.33,-6.83],[-2.41,1.42],[-1.46,3.56],[-1.37,9.25]]
 blade(hull,outline.map(([x,z])=>[x,.88,z]),.26)
 blade(deck,outline.map(([x,z])=>[x,1.14,z]),.06)
 place(()=>{
  for(const s of sides)box(white,s*.624,0,0,.047,.02,12.16)
  for(let i=-10;i<=10;i++)box(yellow,0,.004,i*.558,.056,.026,.28)
  for(let i=0;i<4;i++)box(black,0,.011,-4.51+i*.384,1.19,.022,.063)
 },-.74,1.215,-2.78,-.139)
 for(const s of sides){
  box(steel,s*.65,1.21,5.95,.081,.024,6.26)
  box(white,s*.81,1.21,6.41,.036,.024,5.43)
  for(let j=0;j<3;j++){
   box(hull,s*1.72,.78,-6.41+j*3.84,.62,.36,1.41)
   box(ash,s*1.84,1.225,-4.39+j*2.12,.78,.05,1.4)
  }
 }
 place(()=>{
  plate(hull,0,.51,0,.676,1.04,2.69)
  for(let j=0;j<2;j++){
   plate(light,0,.82+j*.33,.54,.89,.18,1.49)
   plate(glass,0,.974+j*.33,.54,.84,.14,1.42)
  }
  box(blue,0,1.41,.54,.9,.083,1.56)
  drum(ash,0,1.68,-.26,.143,1.47,'y',8,.052)
  for(let j=0;j<3;j++)box(light,0,1.57+j*.32,-.26,.96-j*.18,.05,.21)
  for(const s of sides)oval(white,s*.204,1.22,-.83,.169,.197,.169)
 },1.79,1.2,-.89)
 for(let j=0;j<10;j++)place(()=>{
   oval(light,0,.098,0,.094,.089,.48)
   for(const s of sides){
    wing(blue,s,[[0,.29],[.361,-.104],[.28,-.21],[0,-.14]],.096,.046)
    tilted(blue,s*.092,.179,-.29,.032,.199,.176,.35,-s*.29)
   }
 },j<5?1.17-j*.044:j<8?-1.83:1.04,1.25,j<5?-8.33+j*.94:j<8?-4.33+(j-5)*1.14:1.66+(j-8)*1.13,j<5?-.81:j<8?1.11:-.55)
}
function submarine(){
 oval(graphite,0,0,0,.83,.82,6.64,24,20)
 oval(black,0,-.115,.09,.83,.789,6.64,24,16)
 chine(ash,[[-.53,.081,.73,1.25],[-.19,.198,.71,1.77],[1.09,.222,.7,1.8],[1.55,.068,.72,1.61]])
 for(let j=0;j<3;j++){
  drum(dark,0,1.88,.09+j*.38,.055,.81-j*.14)
  drum(steel,0,2.28-j*.07,.09+j*.38,.067,.109)
 }
 for(const s of sides){
  wing(graphite,s,[[0,1.3],[1.21,.78],[1.19,.36],[0,.47]],1.17)
  wing(ash,s,[[0,-4.91],[1.38,-5.95],[1.31,-6.29],[0,-5.97]],0)
  box(ice,s*.202,1.54,.77,.046,.09,.35)
 }
 chine(graphite,[[-6.21,.057,.02,1.06],[-5.81,.102,0,1.15],[-4.76,.074,.04,.16]])
 for(const z of [-2.1,2.42]){drum(dark,0,.77,z,.214,.054);ring(light,0,.8,z,.168,.018)}
 drum(black,0,0,-6.55,.29,.59,'z',16)
 ring(steel,0,0,-6.85,.268,.039,'z')
}
function station(){
 plate(steel,0,.12,0,7.8,.24,6.6)
 plate(light,-.91,1.04,-.58,4.74,1.81,4.26,.12,.98)
 plate(deck,-.91,1.99,-.58,4.95,.16,4.44)
 drum(white,-.91,2.51,-.58,1.59,.92,'y',24)
 drum(ash,-.91,2.93,-.58,1.7,.18,'y',24)
 const dome=new T.IcosahedronGeometry(1.91,3)
 part(white,dome,-.91,4.12,-.58)
 for(let j=0;j<6;j++)box(glass,-2.78+j*.69,1.43,1.542,.53,.41,.093)
 plate(sage,2.41,.886,.09,1.75,1.32,4.35)
 for(let j=0;j<8;j++)box(dark,2.4,1.568,-1.32+j*.37,1.23,.081,.097)
 box(dark,2.38,.75,2.27,.85,1.06,.084)
 box(ice,-.93,.87,1.565,4.4,.14,.081)
 for(const s of sides)rod(steel,[2.61+s*.41,.24,-2.54],[2.61,4.83,-2.54],.078,.026)
 for(let j=0;j<7;j++)box(j%2?red:white,2.61,.58+j*.63,-2.54,.138,.632,.138)
 oval(lamp,2.61,4.83,-2.54,.098,.122,.098)
}
function convoy(kind){
 truck()
 if(kind==='supply'){
  plate(field,0,2.43,-1.19,2.84,1.87,5.91,.08,.97)
  for(const s of sides){
   for(let i=0;i<11;i++)box(sage,s*1.404,2.46,-3.91+i*.538,.079,1.73,.086)
   box(ice,s*1.45,2.34,-1.16,.04,.2,1.18)
   box(ice,s*1.451,2.34,-1.16,.04,1.18,.2)
  }
  return
 }
 drum(dark,0,1.65,-1.33,1.14,.33)
 plate(field,0,2.16,-1.33,1.84,1.06,2.16)
 if(kind==='mobile'){
  drum(steel,0,3.26,-1.33,.22,1.85)
  place(()=>{
   box(sage,0,0,0,4.7,1.89,.33)
   for(let i=0;i<8;i++)for(let j=0;j<3;j++)box(ash,-2+i*.57,-.57+j*.57,.18,.53,.53,.07)
   for(let i=-2;i<=2;i++)box(field,i*.94,0,-.22,.089,1.81,.127)
   box(ice,0,.91,.19,4.59,.072,.07)
  },0,4.37,-1.33,.54,-.23)
 }else place(()=>{
   for(const s of sides)for(const v of sides){
    const x=s*.615,y=v*.54
    box(field,x,y,0,1.172,1.025,5.26)
    for(const end of sides){
     box(sage,x,y,end*2.66,1.192,1.046,.114)
     box(dark,x,y,end*2.73,1.021,.887,.046)
     box(ash,x,y,end*2.766,.941,.809,.041)
    }
    for(const z of [-2,-.91,.91,2])box(z===2?ice:sage,x,y,z,1.21,1.07,.104)
   }
 },0,3.46,-1.33,0,-.54)
}

function airborne(){
 figure(0,false,false)
 plate(sage,0,1.19,-.34,.54,.62,.37)
 for(const s of sides)for(let i=-2;i<=2;i++)
  rod(white,[s*.22,1.36,-.09],[s*1.64,3.65,i*.459],.012,.012,4)
 for(let i=-2;i<=2;i++){
  const g=new T.SphereGeometry(1,14,7,0,2*PI,0,PI/2).scale(1.69,1.03,.46)
  part(i===0?ice:field,g,0,3.65,i*.459)
  oval(sage,0,3.65,i*.459,1.69,.08,.441,14,4)
 }
}
function mechanized(){
 chine(field,[[-2.64,1.17,.41,1.91],[-1,1.29,.43,1.92],[1.54,1.28,.39,1.81],[2.73,1.07,.8,1.14]])
 for(const s of sides){
  for(let i=0;i<4;i++){
   drum(black,s*1.21,.52,-1.86+i*1.246,.52,.46,'x',12)
   drum(sage,s*1.45,.52,-1.86+i*1.246,.319,.079,'x',10)
   drum(dark,s*1.49,.52,-1.86+i*1.246,.17,.086,'x',8)
  }
  box(sage,s*1.25,1.18,-.1,.51,.17,4.88)
  box(glass,s*.53,1.86,.93,.81,.19,.32)
  box(ice,s*1.31,1.48,.64,.061,.3,.31)
  box(lamp,s*.81,1.01,2.731,.29,.126,.051)
  drum(dark,s*.62,1.949,-.93,.42,.12)
  drum(sage,s*.62,2.02,-.93,.36,.06)
 }
 place(()=>figure(1,false,false),1.83,0,1.34,.31)
 place(()=>figure(2,false,false),1.94,0,-.09,.51)
}
function marines(){
 for(const s of sides)place(()=>{
  figure(s<0?0:1,true,false)
  plate(field,0,1.13,-.35,.52,.54,.28)
  for(const k of sides)tilted(sage,k*.155,1.26,.205,.108,.42,.141,0,k*.18)
  drum(sage,0,1.73,.072,.19,.065,'y',10)
  drum(ice,0,1.78,.072,.121,.051,'y',10)
 },s*.53,0,s*.39,s*.34)
 place(()=>{
  plate(field,0,.21,0,.97,.42,.57)
  box(sage,0,.43,0,1,.05,.59)
  for(const x of [-.31,.31])box(black,x,.23,0,.071,.47,.61)
  ring(white,0,.48,0,.116,.023,'y',12,4)
 },-.71,0,.5)
}
function strategic(nuclear){
 const skin=nuclear?white:blue
 drum(skin,0,0,0,.44,5.2,'z',20)
 drum(steel,0,0,-2.79,.34,.41,'z',18,.44)
 drum(black,0,0,-3,.246,.04,'z',18)
 drum(graphite,0,0,3.33,.443,1.48,'z',20,.036)
 for(const z of [2.45,-2.06])drum(nuclear?yellow:ice,0,0,z,.452,.16,'z',20)
 for(const s of sides){
  if(!nuclear)wing(light,s,[[.31,.66],[2.21,-.26],[2.18,-.71],[.31,-.041]],0)
  for(const angle of [0,PI/2])part(ash,new T.BoxGeometry(1.04,.079,.64).translate(.67*s,0,-2.28).rotateZ(angle))
 }
 if(nuclear)for(let j=0;j<4;j++)part(black,new T.BoxGeometry(.21,.038,.92).translate(0,.44,1.66).rotateZ(j*PI/2))
}
export const reinforcements={
 stealth_fighter:stealth,heavy_bomber:bomber,awacs:()=>widebody(true),airlift:()=>widebody(false),
 carrier,submarine,radar_station:station,mobile_radar:()=>convoy('mobile'),theater_defense:()=>convoy('shield'),
 supply_truck:()=>convoy('supply'),airborne,mechanized,marines,cruise_missile:()=>strategic(false),nuclear_missile:()=>strategic(true)
}
