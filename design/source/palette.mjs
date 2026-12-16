import {T,PI,V,coat,loft,part,parts} from './forms.mjs'
export * from './forms.mjs'
export const sides=[-1,1],tau=2*PI
export const field=coat('Olive drab',0x979976,.19,.72),sage=coat('Field enamel',0xa8a98a,.21,.71),
 dark=coat('Gunmetal',0x464948,.46,.63),black=coat('Rubber',0x25292b,.03,.86),steel=coat('Worn alloy',0x818586,.48,.48),
 ice=coat('Alliance paint',0x8cc5ed,.12,.61),glass=coat('Smoked glass',0x284455,.45,.18,0x061721),
 white=coat('Off white',0xe0dfce,.13,.69),lamp=coat('Lamp',0xffcf79,.2,.22,0xab5914),
 red=coat('Vermilion',0xb74d35,.18,.68),yellow=coat('Safety ochre',0xe2ae55,.15,.63),
 blue=coat('Airframe',0x8697a2,.37,.53),light=coat('Mist',0xb4c3c9,.32,.56),
 hull=coat('Marine steel',0x718494,.37,.59),deck=coat('Weather deck',0x495663,.21,.73),
 plum=coat('Black plum',0x352943),iris=coat('Iris',0xa38cc3,.43,.38),
 violet=coat('Amethyst',0x67488d,.39,.46),gold=coat('Pearl',0xcdb69d,.49,.39),
 teal=coat('Luminous sap',0x4ad8bf,.21,.29,0x0fb397),core=coat('Moonstone',0xb0faec,.07,.18,0x55b6ba)
export function oval(m,x,y,z,w,h,d,n=8,l=5){
 part(m,new T.SphereGeometry(1,n,l).scale(w,h,d),x,y,z)
}
export function rod(m,a,b,r,t=r,n=7){
 const u=V(...a),v=V(...b),dir=v.clone().sub(u)
 const g=new T.CylinderGeometry(t,r,dir.length(),n)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()))
 part(m,g,...u.lerp(v,.5).toArray())
}
export function girder(m,a,b,w,h=w){
 const u=V(...a),v=V(...b),dir=v.clone().sub(u)
 const g=new T.BoxGeometry(w,h,dir.length())
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),dir.normalize()))
 part(m,g,...u.lerp(v,.5).toArray())
}
export function ring(m,x,y,z,r,t,axis='y',n=24,b=6){
 const g=new T.TorusGeometry(r,t,b,n)
 if(axis==='y')g.rotateX(PI/2)
 if(axis==='x')g.rotateY(PI/2)
 part(m,g,x,y,z)
}
export function tilted(m,x,y,z,w,h,d,pitch=0,roll=0){
 part(m,new T.BoxGeometry(w,h,d).rotateX(pitch).rotateZ(roll),x,y,z)
}
export function place(build,x,y,z,yaw=0,pitch=0){
 const starts=new Map([...parts].map(([mat,l])=>[mat,l.length]))
 build()
 for(const [mat,list] of parts)for(const g of list.slice(starts.get(mat)||0))g.rotateX(pitch).rotateY(yaw).translate(x,y,z)
}
// Polygonal cross sections described along the forward axis
export function chine(m,rows){
 loft(m,rows.map(([z,w,base,top,lower=.76,upper=.83])=>{
  const h=top-base
  return [[-w*lower,base],[w*lower,base],[w,base+h*.31],[w,top-h*.31],[w*upper,top],[-w*upper,top],[-w,top-h*.31],[-w,base+h*.31]].map(([x,y])=>V(x,y,z))
 }))
}
export function blade(m,path,thickness){
 let pts=path.map(p=>V(...p))
 const signed=pts.reduce((s,p,i)=>s+p.z*pts[(i+1)%pts.length].x-p.x*pts[(i+1)%pts.length].z,0)
 if(signed<0)pts.reverse()
 const top=pts.map(p=>p.clone().add(V(0,thickness,0))),tri=[]
 for(const [i,j,k] of T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(p.x,-p.z)),[])){
  tri.push(pts[k],pts[j],pts[i],top[i],top[j],top[k])
 }
 for(let i=0;i<pts.length;i++){
   const j=(i+1)%pts.length
   tri.push(pts[i],pts[j],top[i],pts[j],top[j],top[i])
 }
 const g=new T.BufferGeometry().setFromPoints(tri)
 g.computeVertexNormals()
 part(m,g)
}
export function repeat(n,fn){for(let i=0;i<n;i++)fn(i,i*tau/n)}
