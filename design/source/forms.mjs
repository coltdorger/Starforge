import * as T from 'three'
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
  // Omit internal end caps on nested wheel rings.
  if(axis==='x'&&(y===.467||y===.777)){
    const ix=Array.from(g.index.array),start=6*n
    g.setIndex(ix.slice(0,start).concat(x>0?ix.slice(start,start+n*3):ix.slice(start+n*3)))
  }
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
// A petal is a variable elliptical section swept along a spine.
function petal(m,points,n=8){
  const centers=points.map(p=>V(...p.slice(0,3)))
  loft(m,centers.map((center,i)=>{
    const axis=centers[Math.min(i+1,points.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize()
    const u=(Math.abs(axis.y)===1?V(0,0,1):V(0,1,0)).cross(axis).normalize(),v=axis.clone().cross(u)
    return Array.from({length:n},(_,j)=>center.clone().addScaledVector(u,points[i][3]*Math.cos(j*2*PI/n)).addScaledVector(v,(points[i][4]??points[i][3])*Math.sin(j*2*PI/n)))
  }))
}
export {T,PI,V,parts,coat,part,box,drum,loft,plate,petal}
