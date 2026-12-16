import {coat,plate,rod,drum,box,oval,tilted,girder,place,sides,black,dark,ice,steel,glass,field,sage,teal,plum,violet,iris,gold,petal} from './palette.mjs'
const night=coat('Night cloth',0x434b53,.05,.87),vest=coat('Webbing',0x756b50,.04,.92)
const faces=[0x805340,0xc39777,0xa56c50].map((v,i)=>coat('Complexion '+i,v,.02,.92))
export function figure(i,special,elf){
 const cloth=elf?plum:special?night:field,armor=elf?violet:special?dark:vest,trim=elf?iris:special?black:sage
 const step=[.16,-.11,.095][i],head=elf?1.79:1.65
 const hip=elf?.99:.884,shoulder=head-.293
 for(const s of sides){
   const ankle=[s*.186,.14,s*step],knee=[s*.151,hip*.55,s*step*.59+.087],heel=s*step
   box(elf?plum:black,s*.186,.065,heel+.04,.158,.13,.299)
   box(black,s*.186,.022,heel+.035,.172,.041,.318)
   drum(elf?violet:armor,s*.186,.161,heel,.091,.125,'y',7)
   oval(cloth,s*.12,hip*.855,heel*.22,.121,.171,.141,7,4)
   rod(cloth,ankle,knee,.082,.101,7)
   rod(cloth,knee,[s*.112,hip,.01],.108,.134,7)
   tilted(armor,s*.151,hip*.55,knee[2]+.079,.139,.167,.076,-.17)
   box(armor,s*.224,hip*.784,heel*.32,.078,.174,.141)
   if(elf)rod(iris,[s*.186,.159,heel+.083],[s*.152,hip*.546,knee[2]+.142],.039,.081,5)
 }
 plate(cloth,0,hip,.01,.408,.227,.286,.28)
 rod(cloth,[0,hip+.055,0],[0,shoulder,.054],.183,.236,8)
 plate(armor,0,(hip+shoulder)/2+.068,.049,.441,shoulder-hip-.005,.337,.26,1.11)
 plate(black,0,hip+.064,0,.456,.092,.344,.22)
 drum(cloth,0,head-.213,.068,.091,.215,'y',7)
 if(elf){
   petal(violet,[[0,head+.265,-.188,.01],[0,head+.078,-.047,.161,.161],[0,head,.165,.141,.179],[0,head-.082,.315,.019]])
   girder(teal,[0,head+.234,-.133],[0,head+.182,.105],.041)
   tilted(teal,0,head+.015,.268,.254,.053,.053,-.24)
   girder(teal,[0,hip+.224,.229],[0,shoulder,.255],.048)
   for(const s of sides){
    petal(iris,[[s*.306,shoulder+.215,-.341,.009],[s*.277,shoulder+.054,.019,.16,.143],[s*.239,shoulder+.013,.29,.02]],6)
    girder(gold,[s*.203,shoulder+.002,.238],[0,shoulder-.142,.245],.028)
    girder(violet,[s*.199,hip+.105,0],[s*.249,hip-.212,-.064],.123,.214)
   }
   petal(plum,[[0,.344,-.469,.278,.031],[0,hip,-.239,.309,.049],[0,shoulder,-.116,.186,.064]],6)
 }else{
   oval(special?night:faces[i],0,head,.081,.129,.162,.134,8,5)
   box(ice,0,head+.228,.063,.045,.009,.092)
   oval(trim,0,head+.089,.064,.164,.142,.183,9,5)
   drum(cloth,0,head+.045,.071,.172,.061,'y',10)
   box(black,0,head+.018,.211,.245,.072,.04)
   for(const s of sides){
     box(glass,s*.059,head+.019,.237,.104,.048,.016)
     box(armor,s*.15,head-.003,.054,.047,.123,.11)
     girder(trim,[s*.128,shoulder+.055,-.118],[s*.13,shoulder+.04,.232],.059,.053)
     box(armor,s*.211,hip+.096,.119,.11,.157,.103)
     if(special){
       drum(black,s*.055,head+.126,.254,.046,.156,'z',6)
       drum(glass,s*.055,head+.126,.335,.036,.018,'z',6)
     }
   }
   if(special)box(black,0,head+.136,.17,.201,.055,.122)
   for(let j=-1;j<=1;j++)box(trim,j*.112,hip+.203,.241,.099,.164,.082)
   plate(cloth,0,hip+.267,-.198,.364,.446,.237,.19)
   box(armor,0,hip+.252,-.322,.278,.253,.06)
   for(const x of [-.088,.088])box(black,x,hip+.27,-.346,.024,.342,.022)
   if(i===1)rod(black,[-.176,shoulder,-.198],[-.198,head+.218,-.241],.011,.006,5)
 }
 for(const s of sides){
   const elbow=[s*.308,shoulder-.235,s*.096+.048]
   const hand=[s*.125,shoulder-.21+s*.029,.359+s*.059]
   oval(cloth,s*.227,shoulder-.028,.063,.115,.121,.112,7,4)
   rod(cloth,[s*.218,shoulder,.071],elbow,.105,.084,7)
   oval(armor,...elbow,.089,.089,.086,6,4)
   rod(cloth,elbow,hand,.084,.062,7)
   oval(elf?plum:black,...hand,.073,.066,.096,6,4)
   if(!elf){
    box(ice,s*.346,shoulder-.127,.059,.023,.054,.111)
    box(armor,s*.313,shoulder-.244,elbow[2]-.04,.135,.111,.103)
   }
 }
 if(elf){
   petal(gold,[[-.299,shoulder-.269,.288,.024],[.16,shoulder-.166,.401,.056],[.318,shoulder+.29,.536,.03],[.401,head+.328,.606,.006]],6)
   girder(teal,[.206,shoulder-.031,.498],[.388,head+.281,.604],.031)
 }else{
   girder(black,[-.274,shoulder-.218,.264],[.269,shoulder-.117,.492],.082,.091)
   girder(dark,[.15,shoulder-.142,.439],[.501,shoulder-.07,.611],.037)
   box(black,.014,shoulder-.217,.377,.072,.143,.06)
   box(black,.029,shoulder-.092,.391,.108,.051,.044)
 }
}
function trio(special,elf){
 const d=elf?1.019:special?.915:1.1
 place(()=>figure(0,special,elf),0,0,.556,0)
 for(const s of sides)place(()=>figure(s>0?1:2,special,elf),s*d,0,special?s*.335-.408:-.462,s*.37)
}
export const squads={infantry:()=>trio(false,false),special_forces:()=>trio(true,false),warrior:()=>trio(false,true)}

