// Starforge miniature masters. All measurements are arbitrary art units.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import validator from 'gltf-validator'
import fs from 'node:fs'
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const PI=Math.PI, V=(...v)=>new T.Vector3(...v)
const parts=new Map()
function coat(name,color,metalness=.35,roughness=.54,emissive=0){
  return new T.MeshStandardMaterial({name,color,metalness,roughness,emissive})
}
function part(mat,g,x=0,y=0,z=0){
  if(g.index) g=g.toNonIndexed()
  g.deleteAttribute('uv')
  g.translate(x,y,z)
  if(!parts.has(mat))parts.set(mat,[])
  parts.get(mat).push(g)
}
function box(m,x,y,z,w,h,d,a=0){part(m,new T.BoxGeometry(w,h,d).rotateY(a),x,y,z)}
function drum(m,x,y,z,r,h,axis='y',n=12,r2=r){
  const g=new T.CylinderGeometry(r2,r,h,n)
  if(axis==='x')g.rotateZ(-PI/2)
  if(axis==='z')g.rotateX(PI/2)
  part(m,g,x,y,z)
}
// Faceted loft, counterclockwise rings seen along the longitudinal axis.
function loft(m,rings){
  const p=[],n=rings[0].length
  for(let i=1;i<rings.length;i++)for(let k=0;k<n;k++){
    const a=rings[i-1],b=rings[i],j=(k+1)%n
    p.push(a[k],a[j],b[k],a[j],b[j],b[k])
  }
  for(let j=2;j<n;j++)p.push(rings[0][0],rings[0][j],rings[0][j-1],rings.at(-1)[0],rings.at(-1)[j-1],rings.at(-1)[j])
  let g=new T.BufferGeometry().setFromPoints(p)
  g.computeVertexNormals()
  part(m,g)
}
function plate(m,x,y,z,w,h,d,c=.18,t=.86){
  loft(m,[1,t].map((s,k)=>[[-1+c,1],[1-c,1],[1,1-c],[1,-1+c],[1-c,-1],[-1+c,-1],[-1,-1+c],[-1,1-c]].map(([u,v])=>V(x+u*s*w/2,y+(k-.5)*h,z+v*s*d/2))))
}
function tank(){
  const iron=coat('Oxide',0x202c39),rubber=coat('Tread',0x101821,.06,.86),steel=coat('Mill blue',0x4b7297),cap=coat('Glacier',0x80aac9),edge=coat('Zinc',0xb9d0de),white=coat('Recognition paint',0xeffaff,.12),glass=coat('Optical blue',0x54cfff,.22,.14,0x1660a0),amber=coat('Amber',0xffae43,.1,.35,0xad4609)
  plate(iron,0,.51,0,2.08,.68,3.86)
  plate(steel,0,.84,.04,2.52,.39,4.02,.12,.92)
  plate(cap,0,1.04,.08,2.08,.09,3.56,.12,.98)
  for(const s of [-1,1]){
    const x=s*1.083
    plate(rubber,x,.405,0,.59,.81,3.94,.11,.98)
    for(let j=-3;j<=3;j++){
      const z=j*.535,y=.303+.14*(Math.abs(j)===3)
      drum(iron,x,y,z,.264,.61,'x',10)
      drum(steel,x+s*.313,y,z,.207,.05,'x',8)
      drum(iron,x+s*.346,y,z,.125,.036,'x',8)
      drum(edge,x+s*.37,y,z,.068,.028,'x',6)
    }
    for(let i=-10;i<=10;i++){
      for(const y of [.036])box(iron,x,y,i*.185,.618,.072,.142)
    }
    for(const a of [-1,1])for(let i=0;i<5;i++)box(iron,x,.114+.15*i,a*1.972,.616,.105,.065)
    for(let i=0;i<6;i++){
      let z=-1.633+i*.652
      plate(i%2?cap:steel,x,.963,z,.625,.22,.637,.085,.94)
      box(steel,1.405*s,.717,z,.085,.41,.608)
      box(iron,s*1.455,.843,z,.026,.055,.385)
      box(edge,s*1.455,.68,z,.024,.075,.135)
    }
    for(const z of [1.29,1.5])box(white,x,1.081,z,.531,.012,.101)
    box(iron,x,1.04,1.86,.29,.13,.171)
    box(amber,x,1.057,1.951,.213,.076,.02)
    box(iron,.426*s,1.104,-1.43,.663,.059,.691)
    for(let i=0;i<8;i++)box(steel,.426*s,1.142,-1.72+i*.082,.59,.023,.034)
    box(amber,x,.951,-1.969,.23,.087,.037)
  }
  drum(iron,0,1.128,.035,.895,.18,'y',16)
  plate(steel,0,1.335,.025,1.994,.385,2.01,.37,.848)
  plate(cap,0,1.54,.004,1.72,.117,1.769,.355,.88)
  plate(iron,0,1.38,-.953,1.54,.343,.49)
  for(const s of [-1,1]){
    plate(steel,s*.413,1.51,-.943,.747,.193,.451,.14)
    box(edge,s*.42,1.61,-.94,.055,.016,.375)
    for(let i=0;i<3;i++)plate(iron,s*.925,1.417,-.46+i*.3,.166,.187,.255,.1)
    drum(iron,.592*s,1.824,-.718,.021,.645,'y',6)
    box(white,s*.397,1.608,.36,.398,.018,.101,s*.59)
  }
  drum(iron,-.251,1.629,-.236,.361,.072,'y',16)
  drum(steel,-.251,1.679,-.236,.303,.05,'y',16)
  box(edge,-.25,1.72,-.24,.27,.044,.045)
  plate(iron,.411,1.677,-.134,.343,.192,.418)
  box(glass,.411,1.7,.078,.261,.087,.02)
  plate(iron,0,1.344,.988,.605,.372,.59)
  for(const [z,r,h,m] of [[1.39,.152,.55,steel],[2.24,.086,1.48,cap],[1.922,.124,.405,steel],[2.18,.099,.09,iron],[2.92,.11,.259,iron],[3.01,.114,.051,edge],[3.055,.073,.015,rubber]])drum(m,0,1.362,z,r,h,'z')
}
// A petal is a variable elliptical section swept along a spine.
function petal(m,points,n=8){
  const centers=points.map(p=>V(...p.slice(0,3)))
  loft(m,centers.map((center,i)=>{
    const axis=centers[Math.min(i+1,points.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize()
    const u=V(0,1,0).cross(axis).normalize(),v=axis.clone().cross(u)
    return Array.from({length:n},(_,j)=>center.clone().addScaledVector(u,points[i][3]*Math.cos(j*2*PI/n)).addScaledVector(v,(points[i][4]??points[i][3])*Math.sin(j*2*PI/n)))
  }))
}
function walker(){
  const dusk=coat('Black plum',0x281541),purple=coat('Amethyst',0x6835a6,.42,.39),lilac=coat('Iris',0xb47ae2,.36,.32),rim=coat('Pearl',0xe2bef7,.54,.33),aqua=coat('Luminous sap',0x46f8dc,.14,.19,0x20e8b6)
  for(const s of [-1,1]){
    for(const a of [-1,1]){
      const limb=(m,p,n=8)=>petal(m,p.map(([x,y,z,...r])=>[x*s,y,z*a,...r]),n)
      limb(dusk,[[.33,1.15,.34,.19],[.96,1.31,.79,.166],[1.51,1.78,1.12,.24],[1.81,1.85,1.57,.08]])
      limb(purple,[[1.48,1.72,1.21,.18],[1.8,1.51,1.61,.214],[1.86,.68,1.99,.115],[1.74,.115,2.12,.056]])
      limb(lilac,[[1.6,1.69,1.37,.138],[1.923,1.43,1.69,.13],[1.926,.79,1.934,.045],[1.818,.337,2.071,.009]])
      limb(dusk,[[1.777,.23,2.054,.091],[1.715,.083,2.137,.132,.078],[1.57,.041,2.38,.023]])
      limb(purple,[[.51,1.366,.435,.174],[.942,1.609,.783,.327,.213],[1.43,1.9,1.195,.308,.283],[1.665,2.04,1.665,.18,.139],[1.737,2.069,2.111,.01]])
      limb(lilac,[[.715,1.562,.65,.046],[1.13,1.956,1.006,.204,.063],[1.45,2.158,1.36,.179,.046],[1.717,2.09,2.026,.008]])
      limb(aqua,[[.91,1.798,.824,.022],[1.22,2.065,1.117,.083,.041],[1.467,2.211,1.425,.049,.025],[1.656,2.146,1.876,.006]],6)
      limb(aqua,[[1.782,1.55,1.757,.047],[1.835,1.144,1.904,.057],[1.855,.753,2.086,.012]],6)
    }
    const blade=(m,p,n=8)=>petal(m,p.map(([x,...r])=>[s*x,...r]),n)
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
for(const build of [tank,walker]){
  parts.clear()
  build()
  const group=new T.Group()
  group.name=build.name
  let count=0
  for(const [material,list] of parts){
    const g=mergeGeometries(list)
    count+=g.attributes.position.count/3
    group.add(new T.Mesh(g,material))
  }
  const bounds=new T.Box3().setFromObject(group),c=bounds.getCenter(V())
  group.children.forEach(o=>o.geometry.translate(-c.x,-bounds.min.y,-c.z))
  const data=new Uint8Array(await new GLTFExporter().parseAsync(group,{binary:true}))
  const report=await validator.validateBytes(data)
  console.log(build.name,count,report.issues.numErrors,report.issues.numWarnings,new T.Box3().setFromObject(group))
  if(report.issues.numErrors||report.issues.numWarnings||count>5000)throw Error(JSON.stringify(report.issues.messages.slice(0,2)))
  fs.writeFileSync('../../public/models/final/'+build.name+'.glb',data)
}

