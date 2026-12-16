import {T,PI,plate,box,drum,girder,part,field,sage,steel,dark,black,red,lamp,ice,glass,rod,sides,repeat,place,chine,tilted,ring} from './palette.mjs'
function tire(s,z,x,r,heavy=false){
 const n=heavy?12:16
 drum(black,s*x,r,z,r,.49,'x',n)
 drum(dark,s*(x+.241),r,z,r*.73,.056,'x',12)
 drum(sage,s*(x+.277),r,z,r*.62,.045,'x',10)
 drum(dark,s*(x+.313),r,z,r*.335,.056,'x',8)
 drum(field,s*(x+.354),r,z,r*.233,.045,'x',6)
 repeat(n,(_,a)=>part(black,new T.BoxGeometry(.5,r*.088,r*.227).rotateX(a),x*s,r+r*Math.cos(a),z+r*Math.sin(a)))
 if(!heavy)repeat(6,(_,a)=>box(steel,s*(x+.314),r+r*.47*Math.cos(a),z+r*.47*Math.sin(a),.034,.052,.052))
}
function lights(x,y,z){
 for(const s of sides){
  box(dark,s*x,y,z,.33,.173,.153)
  box(lamp,s*x,y,z+.081,.225,.101,.022)
  box(field,s*x,y+.109,z,.369,.042,.216)
 }
}
function hatch(x,y,z,r){
 drum(dark,x,y,z,r,.09,'y',12)
 drum(sage,x,y+.065,z,r*.887,.065,'y',12)
 box(dark,x,y+.118,z,r,.052,.054)
}
function carrier(){
 chine(field,[[-3.279,1.242,.433,1.946],[-2.717,1.297,.397,2.04],[1.72,1.308,.397,2.04],[3.423,1.187,.914,1.372]])
 plate(sage,0,2.033,-.445,2.147,.085,4.422,.08,.968)
 for(const s of sides){
  for(const z of [-2.139,-.409,1.994]){
   tire(s,z,1.248,.642)
   box(field,s*1.29,1.429,z,.579,.123,1.497)
   box(black,s*1.316,1.109,z-.729,.479,.558,.059)
  }
  box(field,s*1.346,1.642,-.187,.315,.336,5.633)
  for(let j=0;j<5;j++){
    box(j%2?field:sage,s*1.466,1.655,j*1.022-2.34,.127,.373,.949)
    box(dark,s*1.544,1.732,j*1.022-2.34,.037,.064,.236)
  }
  for(const z of [1.372,1.572])box(ice,s*1.533,1.647,z,.022,.351,.107)
  box(red,s*1.036,1.356,-3.298,.234,.124,.068)
  girder(dark,[s*.842,2.057,-2.446],[s*.873,3.193,-2.524],.027)
  hatch(s*.496,2.104,-2.273,.399)
  for(let j=0;j<3;j++)box(glass,s*.513,2.128,1.136+.204*j,.478,.112,.119)
  tilted(glass,s*.543,1.902,2.112,.712,.075,.38,.384)
 }
 plate(dark,0,2.123,-.324,1.601,.155,1.651,.498)
 plate(sage,0,2.411,-.324,1.728,.515,1.719,.467,.774)
 hatch(-.232,2.682,-.493,.314)
 box(dark,.332,2.729,-.087,.333,.24,.35)
 box(glass,.332,2.745,.096,.263,.13,.029)
 drum(dark,0,2.45,1.274,.072,2.08,'z',10)
 drum(field,0,2.45,.699,.155,.817,'z',10)
 drum(black,0,2.45,2.233,.099,.207,'z',8)
 box(dark,0,1.174,-3.284,1.486,1.324,.065)
 box(sage,0,1.177,-3.332,1.356,1.224,.066)
 for(let i=0;i<5;i++)box(dark,0,1.337-i*.104,-3.37,.805,.053,.051)
 lights(.908,1.286,3.397)
}
function wheeledBase(){
 box(dark,0,.869,0,1.892,.52,8.627)
 for(const s of sides){
  for(const z of [-3.195,-1.667,1.655,3.148])tire(s,z,1.136,.669,true)
  box(field,s*1.137,1.503,-.083,.713,.149,8.297)
  box(steel,s*1.13,.874,0,.513,.762,1.562)
  for(const z of [-.557,.557])box(black,s*1.404,.897,z,.059,.817,.122)
  box(black,s*1.143,1.062,-3.994,.627,.944,.085)
 }
 box(field,0,1.39,-.052,2.717,.247,8.456)
}
export function truck(){
 wheeledBase()
 plate(field,0,2.116,3.081,2.703,1.457,2.112,.094,.957)
 plate(sage,0,2.891,3.042,2.724,.107,2.102,.11,.986)
 for(const s of sides){
  box(glass,s*.602,2.431,4.108,1.122,.586,.093)
  box(glass,s*1.293,2.455,3.313,.087,.557,1.063)
  box(dark,s*1.349,2.022,2.813,.056,.058,.27)
  box(ice,s*1.349,1.875,3.228,.05,.157,.489)
  box(dark,s*1.467,2.47,3.921,.184,.373,.147)
  box(black,s*1.086,1.456,-4.3,.518,.205,.284)
  box(red,s*1.086,1.456,-4.45,.314,.089,.021)
 }
 box(black,0,1.771,4.159,1.225,.441,.084)
 for(let j=0;j<4;j++)box(steel,0,1.628+j*.089,4.204,1.188,.023,.031)
 box(steel,0,1.119,4.326,2.735,.219,.289)
 lights(.971,1.683,4.163)
}
function rocket(){
 truck()
 drum(dark,0,1.674,-1.412,.973,.337)
 plate(field,0,2.213,-1.415,1.693,1.083,2.019)
 place(()=>{
  box(dark,0,0,0,2.386,1.41,5.004)
  for(const s of sides){
   box(field,s*.612,0,0,1.146,1.454,4.944)
   for(const z of [-2.35,-.875,.875,2.35])box(sage,s*.614,0,z,1.246,1.534,.131)
   box(ice,s*.612,.736,.32,1.1,.022,.156)
   for(let j=0;j<3;j++)for(const y of [-.269,.269]){
    const x=s*(.225+.382*j)
    drum(steel,x,y,2.53,.175,.1,'z',8)
    drum(black,x,y,2.589,.141,.024,'z',8)
   }
  }
 },0,3.303,-1.312,0,-.395)
}
function artillery(){
 for(const s of sides){
   box(black,s*1.308,.563,0,.62,1.088,6.191)
   for(let i=-3;i<=3;i++){
    drum(dark,s*1.308,.514,i*.865,.417,.689,'x',12)
    drum(field,s*1.676,.514,i*.865,.339,.069,'x',10)
    drum(steel,s*1.715,.514,i*.865,.144,.076,'x',8)
   }
   for(let j=-13;j<=13;j++)box(dark,s*1.316,.067,j*.231,.739,.128,.185)
   for(const a of sides)for(let j=0;j<5;j++)box(dark,s*1.315,.183+j*.19,3.122*a,.719,.131,.103)
   for(let j=0;j<6;j++){
    box(field,s*1.659,1.192,j*1.017-2.542,.106,.624,.995)
    box(dark,s*1.726,1.36,j*1.017-2.542,.049,.063,.261)
   }
 }
 chine(field,[[-3.438,1.453,.476,1.54],[-2.563,1.613,.365,1.622],[2.091,1.62,.37,1.62],[3.514,1.512,.879,1.27]])
 lights(1.167,1.242,3.462)
 drum(dark,0,1.662,-.763,1.433,.201,'y',16)
 plate(field,0,2.375,-.989,3.239,1.327,4.326,.225,.852)
 plate(sage,0,3.054,-1.028,2.801,.092,3.693,.23,.988)
 hatch(-.614,3.143,-1.514,.463)
 hatch(.618,3.143,-.977,.338)
 for(const s of sides){
  for(let j=0;j<3;j++){
    box(sage,s*1.507,2.438,-2.386+j*.627,.312,.668,.578)
    box(dark,s*1.676,2.518,-2.386+j*.627,.037,.084,.178)
  }
  for(const z of [-.414,-.156])box(ice,s*1.561,2.423,z,.093,.584,.114)
  box(dark,s*.586,3.129,-2.387,.748,.074,.423)
  for(let j=0;j<6;j++)box(steel,s*.586,3.183,-2.551+j*.061,.687,.038,.024)
  rod(dark,[s*1.032,3.021,-1.956],[s*1.045,4.387,-2.119],.021,.013,5)
 }
 place(()=>{
   plate(dark,0,0,0,1.06,.871,1.49)
   for(const [z,r,h,m] of [[3.143,.128,5.293,field],[1.34,.231,1.558,sage],[2.341,.17,.479,dark],[4.96,.148,.18,dark],[5.614,.21,.584,steel],[5.916,.136,.042,black]])drum(m,0,0,z,r,h,'z',12)
   for(const s of sides)box(dark,s*.212,0,5.624,.03,.211,.278)
 },0,2.571,.746,0,-.485)
}
function battery(orbital){
 drum(dark,0,.188,0,2.429,.375,'y',12)
 drum(field,0,.432,0,2.205,.242,'y',12)
 repeat(4,(_,a)=>place(()=>{
   box(steel,0,.279,2.65,.357,.284,2.426)
   box(field,0,.526,2.49,.516,.298,2.079)
   drum(dark,0,.16,3.797,.38,.293,'y',8)
   drum(sage,0,.464,3.797,.153,.466,'y',8)
   for(const z of [2.94,3.161])box(ice,0,.688,z,.492,.037,.099)
 },0,0,0,a+PI/4))
 drum(black,0,.669,0,1.56,.267,'y',20)
 drum(sage,0,.811,0,1.501,.16,'y',20)
 repeat(20,(_,a)=>drum(steel,1.819*Math.cos(a),.601,1.819*Math.sin(a),.071,.091,'y',6))
 if(orbital){
  drum(dark,0,1.162,0,1.247,.612,'y',16)
  for(const [y,r,h,t,m] of [[1.679,.673,.577,.531,dark],[3.939,.531,4.069,.531,lightFinish],[6.457,.533,1.02,.198,field],[7.178,.201,.436,.029,sage]])drum(m,0,y,0,r,h,'y',16,t)
  for(const y of [2.082,2.229,4.518,5.732])drum(y>5?red:dark,0,y,0,.541,.104,'y',16)
  for(const s of sides){
    box(field,s*1.086,2.637,-.46,.309,3.611,.482)
    for(let j=0;j<6;j++)box(steel,s*1.09,1.12+j*.57,-.46,.433,.079,.61)
    box(sage,s*1.136,1.178,.571,.724,.748,.859)
    box(ice,s*1.144,1.56,.571,.477,.047,.218)
    girder(steel,[s*1.074,3.414,-.469],[s*1.435,.599,-1.25],.134)
    box(lamp,s*1.086,4.484,-.46,.143,.108,.178)
  }
  repeat(4,(_,a)=>place(()=>girder(field,[0,1.669,.947],[0,3.065,.516],.109,.369),0,0,0,a))
 }else{
  plate(field,0,1.365,-.308,2.407,.934,2.961,.31,.85)
  plate(sage,0,1.871,-.763,1.831,.153,1.425)
  hatch(-.42,2.004,-.894,.335)
  rod(steel,[0,1.77,-1.243],[0,2.796,-1.712],.095)
  drum(dark,0,2.805,-1.714,.728,.186,'z',16)
  drum(field,0,2.806,-1.806,.652,.069,'z',16)
  for(const s of sides){
    plate(steel,s*1.295,1.299,-.336,.591,.727,1.588)
    drum(dark,s*1.043,1.876,.417,.506,.628,'x',12)
    drum(sage,s*1.359,1.876,.417,.383,.091,'x',12)
    place(()=>{
     box(field,0,0,.17,.439,.501,1.634)
     for(const [z,r,h,m] of [[2.112,.092,3.172,dark],[1.186,.154,.974,field],[3.579,.13,.357,steel],[3.768,.087,.032,black]])drum(m,0,0,z,r,h,'z',10)
     for(let j=0;j<5;j++)box(black,0,.259,-.353+j*.19,.321,.023,.079)
    },s*1.066,1.929,.412,0,-.678)
    box(ice,s*1.611,1.267,-.333,.029,.31,.822)
  }
 }
}
import {light as lightFinish} from './palette.mjs'
export const vehicles={armored_vehicle:carrier,artillery,rocket_artillery:rocket,aa_battery:()=>battery(false),orbital_battery:()=>battery(true)}

