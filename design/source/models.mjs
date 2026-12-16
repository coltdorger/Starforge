import {finish,embed} from './finish.mjs'
// Starforge miniature masters. All measurements are arbitrary art units.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import validator from 'gltf-validator'
import fs from 'node:fs'
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
import {PI,V,parts,coat,part,box,drum,loft,plate,petal} from './forms.mjs'
import {UNITS} from '../../src/data/units.ts'
import {catalog} from './catalog.mjs'
function tank(){
  const iron=coat('Charcoal steel',0x535549,.41,.69),rubber=coat('Track rubber',0x393937,.05,.91),steel=coat('Olive drab',0x9d9e7a,.23,.71),cap=coat('Field enamel',0xa6a889,.28,.65),edge=coat('Brushed edge',0xaaa796,.41,.66),white=coat('Recognition paint',0x9dcced,.08,.84),glass=coat('Optical glass',0x263e4d,.59,.18,0x082134),amber=coat('Lamp',0xf4cb82,.18,.31,0x694414)
  // Chamfered cross sections of the miniature, from back to front
  const sweep=(m,rows)=>loft(m,rows.map(([z,w,b,t,d=.1])=>[
   [-w,b], [w,b],[w,t-(t-b)*.45],[w-d,t],[-w+d,t],[-w,t-(t-b)*.45]
  ].map(([x,y])=>V(x,y,z))))
  sweep(iron,[[-3.56,1.27,.69,1.37],[-2.91,1.35,.366,1.38],[2.88,1.35,.366,1.066],[3.619,1.266,.695,.997]])
  sweep(steel,[[-3.68,1.64,1.018,1.433],[-1.18,1.67,1.018,1.427],[1.47,1.68,1.017,1.381],[3.65,1.61,.899,1.014]])
  // Broad low crown with swept cheeks and an offset rear overhang
  drum(iron,0,1.447,-.21,1.284,.132,'y',16)
  sweep(steel,[[-2.892,1.174,1.587,2.149],[-1.37,1.338,1.512,2.28],[-.497,1.556,1.49,2.32,.25],[.456,1.546,1.495,2.288,.278],[1.542,1.217,1.523,2.159,.27],[1.961,.784,1.607,2.031,.277]])
  sweep(cap,[[-1.399,1.113,2.249,2.311],[-.243,1.216,2.252,2.346],[.643,1.06,2.205,2.29],[1.486,.861,2.152,2.209],[1.75,.481,1.992,2.057]])
  for(const s of [-1,1]){
    const x=s*1.426
    // Continuous belt with rising ends
    const outline=[[-3.537,.85],[-3.49,.566],[-2.764,.051],[-2.45,.002],[2.57,.002],[2.835,.076],[3.54,.585],[3.583,.85],[3.42,1.09],[-3.36,1.09]]
    const loops=[-.313,.313].map(d=>outline.map(([z,y])=>V(x+d,y,z)).reverse())
    loft(rubber,loops)
    for(let j=-3;j<=3;j++){
      let z=j*.826+.019*s
      drum(rubber,x,.467,z,.4,.665,'x',10)
      drum(steel,x+s*.336,.467,z,.322,.032,'x',10)
      drum(iron,x+s*.362,.467,z,.211,.037,'x',6)
      drum(cap,x+s*.397,.467,z,.126,.05,'x',6)
    }
    for(const a of [-1,1]){
      drum(iron,x,.777,3.195*a,.316,.69,'x',10)
      drum(steel,x+s*.359,.777,3.195*a,.221,.053,'x',8)
      for(let j=0;j<5;j++){
        const g=new T.BoxGeometry(.685,.092,.122).rotateX(-a*.619)
        part(iron,g,x,.114+.115*j,(2.84+j*.159)*a)
      }
      box(rubber,x,.809,a*3.553,.665,.256,.123)
      box(iron,x,.936,a*3.562,.721,.14,.168)
    }
    box(iron,x,.039,0,.688,.078,5.42)
    box(rubber,x,.759,3.633,.705,.344,.062)
    box(steel,x,.982,3.646,.745,.072,.151)
    box(iron,s*1.171,.615,3.277,.233,.213,.337)
    for(let i=0;i<7;i++){
      let z=-2.935+i*.966,h=i===0?.45:i<4?.625:.699
      let y=1.322-Math.max(0,z-1.25)*.128
      box(i%3===0?cap:steel,1.764*s,y-h/2,z,.177,h,.943)
      box(iron,1.866*s,y-.139,z,.041,.058,.196)

      box(steel,1.622*s,y+.012,z,.418,.064,.952)
    }
    for(let j=0;j<2;j++)box(white,1.86*s,.936,1.84+j*.167,.019,.558,.077)
    for(let j=0;j<3;j++){
      box(iron,s*1.56,1.814,-1.16-j*.509,.284,.624,.488)
      box(steel,s*1.586,1.843,-1.162-j*.509,.306,.567,.453)
      box(edge,s*1.591,2.141,-1.162-j*.509,.343,.036,.467)
      box(iron,s*1.75,1.934,-1.162-j*.509,.029,.103,.116)
    }
    box(steel,s*1.371,1.989,-2.738,.354,.268,1.105)
    box(iron,s*1.327,1.64,-2.795,.058,.055,1.152)
    for(let j=0;j<3;j++)box(iron,s*1.326,1.842,-2.41-.361*j,.046,.484,.039)
    box(iron,s*.753,1.443,-3.27,1.279,.046,.694)
    for(let i=0;i<4;i++)box(steel,s*.753,1.473,-3.57+i*.18,1.228,.036,.047)
    box(iron,x,1.146,3.113,.347,.157,.221)
    box(amber,x,1.146,3.229,.252,.086,.033)
    box(iron,x,1.239,3.105,.364,.037,.268)
    drum(iron,s*1.082,2.253,-1.926,.071,.189,'y',6)
    drum(iron,s*1.082,2.81,-1.926,.017,1.036,'y',5,.008)
    drum(iron,s*.559,2.351,-.538,.404,.093,'y',12)
    drum(cap,s*.559,2.42,-.538,.355,.063,'y',12)
    box(iron,s*.559,2.471,-.536,.212,.05,.042)
    // Small metal catches and folded canvas break up the broad roof.
    for(const k of [-1,1]){
      box(iron,s*.559+k*.108,2.465,-.536,.034,.08,.042)
      box(iron,s*.581+.213*k,2.344,-1.004,.118,.059,.107)
    }
    box(iron,s*.977,2.264,-1.767,.087,.089,.343)
    box(steel,s*.977,2.315,-1.767,.069,.023,.404)
    box(steel,s*.721,2.331,.568,.294,.099,.303)
    box(iron,s*1.104,2.276,-.432,.121,.214,.322)
    box(iron,s*1.156,2.243,-.733,.15,.212,.241)
    for(let j=0;j<4;j++)box(iron,s*1.014,1.269-.022*j,2.216+.135*j,.148,.051-j*.005,.052)
    // Panel seams and stencils
    box(iron,s*1.025,1.828,1.765,.035,.065,.465,-s*.805)
    box(white,s*1.752,1.792,-1.681,.022,.174,.231)
    box(iron,s*.746,2.348,.24,.487,.072,.34)
    box(glass,s*.746,2.353,.414,.376,.058,.023)
  }
  drum(iron,0,1.819,-3.069,.185,2.294,'x',8)
  for(const s of [-1,1]){
    drum(steel,s*.761,1.82,-3.069,.199,.089,'x',8)
    box(iron,s*.883,1.152,2.767,.069,.129,.716)
    box(steel,s*.883,1.201,2.767,.115,.06,.669)
    box(iron,s*.703,1.059,3.462,.112,.127,.248)
  }
  box(iron,0,1.86,-3.305,2.723,.062,.035)
  box(iron,0,1.644,-3.305,2.723,.062,.035)
  for(let i=-2;i<=2;i++)box(iron,i*.55,1.801,-3.317,.049,.409,.044)
  box(iron,0,2.291,-1.146,1.741,.055,.061)
  box(iron,-.814,2.352,.059,.332,.059,.128)
  drum(iron,-.559,2.523,-.523,.229,.161,'y',9)
  drum(cap,-.559,2.615,-.523,.244,.044,'y',9)
  plate(steel,.565,2.527,-.028,.484,.308,.426,.09)
  box(glass,.565,2.543,.184,.356,.148,.032)
  box(cap,.565,2.701,.02,.493,.057,.494)
  plate(iron,-.366,2.4,.662,.398,.203,.353,.08)
  box(glass,-.366,2.421,.847,.306,.11,.02)
  sweep(iron,[[1.453,.394,1.575,2.114],[2.09,.328,1.652,2.028]])
  for(const [z,r,h,m] of [[2.178,.184,.399,steel],[4.51,.098,4.473,cap],[3.614,.149,.744,steel],[2.946,.113,.656,steel],[4.049,.111,.079,iron],[5.211,.104,.065,iron],[6.62,.117,.289,steel],[6.768,.085,.014,rubber]])drum(m,0,1.851,z,r,h,'z',8)
}
function walker(){
  const dusk=coat('Black plum',0x352943),purple=coat('Amethyst',0x67488d,.39,.46),lilac=coat('Iris',0xa38cc3,.43,.38),rim=coat('Pearl',0xcdb69d,.49,.39),aqua=coat('Luminous sap',0x4ad8bf,.21,.29,0x0fb397)
  for(const s of [-1,1]){
    for(const a of [-1,1]){
      const limb=(m,p,n=8)=>petal(m,p.map(([x,y,z,...r])=>[x*s,y,z*a,...r]),n)
      limb(dusk,[[.33,1.15,.34,.19],[.96,1.31,.79,.166],[1.51,1.78,1.12,.24],[1.81,1.85,1.57,.08]])
      limb(purple,[[1.48,1.72,1.21,.18],[1.8,1.51,1.61,.214],[1.86,.68,1.99,.166],[1.74,.115,2.12,.123]])
      limb(lilac,[[1.6,1.69,1.37,.138],[1.923,1.43,1.69,.13],[1.926,.79,1.934,.045],[1.818,.337,2.071,.009]])
      limb(dusk,[[1.839,.176,1.842,.081],[1.762,.113,2.129,.255,.112],[1.572,.087,2.513,.042,.046]])
      limb(purple,[[1.838,.514,2.027,.104],[1.756,.242,2.186,.226,.163],[1.538,.094,2.483,.029]])
      limb(rim,[[1.944,.237,2.105,.024],[1.891,.211,2.246,.041],[1.595,.09,2.472,.008]],6)
      limb(dusk,[[1.515,1.737,1.211,.146],[1.688,1.627,1.532,.299],[1.824,1.359,1.734,.18]],10)
      limb(rim,[[1.541,1.484,1.398,.061],[1.692,1.389,1.526,.084],[1.786,1.156,1.61,.019]],6)
      limb(purple,[[1.636,1.641,1.262,.13],[1.919,1.586,1.54,.179],[2.074,1.28,1.793,.087],[2.038,.974,1.909,.005]])
      limb(rim,[[.589,1.66,.45,.007],[.886,1.836,.578,.037],[1.422,2.042,.982,.044],[1.69,2.061,1.467,.016]],6)
      limb(purple,[[.51,1.366,.435,.174],[.942,1.609,.783,.327,.213],[1.43,1.9,1.195,.308,.283],[1.665,2.04,1.665,.18,.139],[1.737,2.069,2.111,.01]])
      limb(lilac,[[.715,1.562,.65,.046],[1.13,1.956,1.006,.204,.063],[1.45,2.158,1.36,.179,.046],[1.717,2.09,2.026,.008]])
      limb(aqua,[[.91,1.798,.824,.022],[1.22,2.065,1.117,.083,.041],[1.467,2.211,1.425,.049,.025],[1.656,2.146,1.876,.006]],6)
      limb(aqua,[[1.782,1.55,1.757,.047],[1.835,1.144,1.904,.057],[1.855,.753,2.086,.012]],6)
    }
    const blade=(m,p,n=8)=>petal(m,p.map(([x,...r])=>[s*x,...r]),n)
    for(let i=0;i<5;i++){
      const z=-1.54+i*.365,y=1.35-Math.abs(2-i)*.06
      blade(purple,[[.11,y-.36,z,.084],[.523,y-.361,z+.163,.17,.084],[.858,y-.098,z+.357,.109],[.88,y+.207,z+.444,.041]],6)
    }
    blade(rim,[[.14,1.408,1.708,.012],[.342,1.613,1.115,.032],[.479,1.891,.568,.022],[.541,2.019,.135,.012]],6)
    blade(purple,[[.51,1.955,-1.99,.012],[.734,1.761,-.971,.26,.187],[.779,1.497,-.153,.339,.314],[.578,1.425,.922,.261,.213],[.239,1.41,1.809,.01]])
    blade(rim,[[.544,1.954,-1.855,.013],[.833,1.966,-.88,.042],[.995,1.7,.052,.041],[.745,1.572,.91,.022],[.322,1.452,1.624,.008]],6)
    blade(aqua,[[.479,1.816,-1.15,.014],[.627,1.848,-.57,.072],[.645,1.78,.159,.094],[.477,1.653,.97,.05],[.26,1.478,1.624,.009]])
  }
  petal(dusk,[[0,1.627,-1.526,.035],[0,1.34,-.686,.692,.494],[0,1.16,.36,.738,.633],[0,1.19,1.299,.42,.338],[0,1.193,1.82,.034]])
  petal(aqua,[[0,1.225,.91,.466,.173],[0,1.248,1.454,.415,.104],[0,1.27,1.901,.025]])
  petal(lilac,[[0,2.349,-1.742,.009],[0,2.076,-.646,.434,.235],[0,1.892,.024,.623,.314],[0,1.631,.976,.432,.186],[0,1.334,1.928,.012]],10)
  petal(purple,[[0,2.362,-1.654,.01],[0,2.298,-.569,.351,.141],[0,2.169,.001,.406,.138],[0,1.869,.791,.196,.077],[0,1.531,1.51,.013]])
  petal(aqua,[[0,2.44,-.968,.01],[0,2.411,-.336,.212,.111],[0,2.328,.014,.134,.081],[0,1.982,.646,.008]])
}
function conquered(kind){
 const ink=coat('Obsidian',0x292238),jade=coat('Malachite',0x238477),amethyst=coat('Royal violet',0x804db9),gold=coat('Sun enamel',0xf2b458),light=coat('Starlight',0xacffeb,.16,.16,0x1eb9be)
 const shard=(m,x,y,z,X,Y,Z,r)=>petal(m,[[x,y,z,r*.52],[(x+X)/2,(y+Y)/2,(z+Z)/2,r],[X,Y,Z,.009]],6)
 if(kind==='guard'){
  for(const [x,z] of [[0,.59],[-.67,-.46],[.67,-.46]]){
   for(const s of [-1,1]){
    shard(ink,x+s*.19,.03,z+s*.09,x+s*.06,1.15,z,.13)
    shard(jade,x+s*.08,.65,z,x+s*.51,1.58,z-.36,.18)
    shard(gold,x+s*.13,1.24,z,x+s*.3,1.82,z-.23,.056)
   }
   shard(amethyst,x,.51,z,x,1.48,z,.28)
   shard(ink,x,1.19,z,x,1.76,z-.08,.175)
   shard(light,x,1.25,z+.15,x,1.54,z+.14,.07)
   shard(jade,x-.14,.43,z+.3,x-.24,1.26,z+.32,.31)
   shard(gold,x-.14,.48,z+.48,x-.27,1.32,z+.48,.09)
  }
 }else if(kind==='sun'){
  for(const s of [-1,1])for(let k=0;k<6;k++){
   const a=.65+k*.37
   const x=s*(.44+Math.sin(a)*1.92),z=Math.cos(a)*1.65-.6
   shard(k%2?gold:amethyst,s*.19,.38,.45-k*.17,x,.5+Math.abs(k-2)*.2,z,.23)
   shard(light,x*.52,.68,z*.5,x,.59+Math.abs(k-2)*.2,z,.055)
  }
  shard(ink,0,.25,-1.97,0,.48,1.69,.46)
  shard(gold,0,.48,-1.52,0,.67,1.55,.39)
  shard(light,0,.83,-1.04,0,.92,.92,.17)
 }else{
  for(let i=0;i<6;i++){
   const a=i*PI/3,x=Math.cos(a),z=Math.sin(a)
   shard(ink,x*1.12,.09,z*1.12,x*.31,1.05,z*.31,.25)
   shard(amethyst,x*.78,.41,z*.78,x*1.41,1.72,z*1.41,.35)
   shard(gold,x*.96,.94,z*.96,x*1.25,2.07,z*1.25,.12)
  }
  shard(ink,0,.21,0,0,1.87,0,.97)
  shard(jade,0,.66,0,0,2.92,0,.68)
  shard(light,0,1.68,0,0,3.38,0,.31)
 }
}
const all={tank,walker,...catalog,thorn_guard:()=>conquered('guard'),sun_weaver:()=>conquered('sun'),shard_engine:()=>conquered('shard')}
const selected=process.argv.slice(2)
for(const id of selected.length?selected:Object.keys(UNITS)){
  const build=all[id]
  const unit=UNITS[id],limit=['ship','structure'].includes(unit.class)?8000:5000
  parts.clear()
  build()
  const group=new T.Group()
  group.name=id
  let count=0
  for(const [material,list] of parts){
    const g=mergeGeometries(list)
    count+=g.attributes.position.count/3
    group.add(new T.Mesh(g,material))
  }
  const bounds=new T.Box3().setFromObject(group),c=bounds.getCenter(V())
  group.children.forEach(o=>o.geometry.translate(-c.x,-bounds.min.y,-c.z))
  if(count>limit||process.env.PREFLIGHT){
    console.log(id,count,'/',limit)
    if(count>limit)process.exitCode=1
    continue
  }
  const atlas=finish(group,unit)
  const raise=unit.domain==='air'?.48:id==='skimmer'?.09:0
  if(raise){
    const size=bounds.getSize(V())
    group.children.forEach(o=>o.geometry.translate(0,raise*Math.max(size.x,size.z),0))
  }
  const data=embed(await new GLTFExporter().parseAsync(group,{binary:true}),atlas)
  const report=await validator.validateBytes(data)
  console.log(id,count,report.issues.numErrors,report.issues.numWarnings,"warnings")
  if(report.issues.numErrors||report.issues.numWarnings||count>limit)throw Error(JSON.stringify(report.issues.messages.slice(0,2)))
  fs.writeFileSync('../../public/models/final/'+id+'.glb',data)
}
