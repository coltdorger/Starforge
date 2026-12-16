// Bake a UV atlas for each maquette. Each face receives a separate
// padded island. A hemisphere visibility pass gives the recesses depth
// under the game's unshadowed directional light.
import {Vector3,BufferAttribute} from 'three'
import {createCanvas} from '@napi-rs/canvas'
const size=1024, count=size*size
const clamp=x=>Math.min(1,Math.max(0,x))
const v=()=>new Vector3()
function facesOf(model){
 const faces=[]
 for(const mesh of model.children){
   const g=mesh.geometry,p=g.attributes.position
   const uv=new BufferAttribute(new Float32Array(2*p.count),2)
   g.setAttribute('uv',uv)
   for(let i=0;i<p.count;i+=3){
     const verts=[0,1,2].map(j=>({p:v().fromBufferAttribute(p,i+j),index:i+j}))
     const lengths=verts.map((a,j)=>a.p.distanceTo(verts[(j+1)%3].p))
     let first=lengths.indexOf(Math.max(...lengths))
     const [a,b,c]=[0,1,2].map(j=>verts[(first+j)%3])
     const ab=b.p.clone().sub(a.p),ac=c.p.clone().sub(a.p)
     const norm=v().crossVectors(ab,ac).normalize()
     const base=ab.length(),offset=ac.dot(ab)/base
     const height=Math.sqrt(Math.max(0,ac.lengthSq()-offset*offset))
     faces.push({a,b,c,ab,ac,norm,base,offset,height,uv,mat:mesh.material})
   }
 }
 return faces.sort((a,b)=>b.height-a.height)
}
function pack(faces,scale){
 let x=0,y=0,h=0
 for(const f of faces){
   const w=Math.ceil(f.base*scale)+5,t=Math.ceil(f.height*scale)+5
   if(x+w>size){x=0;y+=h;h=0}
   if(y+t>size||w>size)return false
   f.tile={x,y,w,t}
   h=Math.max(h,t);x+=w
 }
 return true
}
function bakeCoordinates(faces){
 let lo=1,hi=400
 for(let i=0;i<20;i++){
   const mean=(lo+hi)/2
   if(pack(faces,mean))lo=mean
   else hi=mean
 }
 pack(faces,lo)
 const data=new Float32Array(count*3)
 for(const f of faces){
   const {x,y,w,t}=f.tile
   const r=f.offset/f.base
   const set=(a,u,b)=>f.uv.setXY(a.index,(x+2.5+u*(w-5))/size,(y+2.5+b*(t-5))/size)
   set(f.a,0,0);set(f.b,1,0);set(f.c,r,1)
   // Extend each triangle past its UV edge to minimize mipmap seams.
   for(let j=0;j<t;j++)for(let i=0;i<w;i++){
     let b=clamp((j-2)/(t-5)),a=Math.max(0,Math.min(1-b,(i-2)/(w-5)-b*r))
     let k=3*((y+j)*size+x+i)
     data[k]=f.a.p.x+f.ab.x*a+f.ac.x*b
     data[k+1]=f.a.p.y+f.ab.y*a+f.ac.y*b
     data[k+2]=f.a.p.z+f.ab.z*a+f.ac.z*b
   }
 }
 return data
}
function visibility(faces,points,extent){
 const resolution=1536,sc=resolution/extent
 const img=new Float32Array(resolution**2)
 const total=new Float32Array(count)
 const center=resolution/2
 const weights=new Float32Array(faces.length)
 // Fibonacci sphere, rendered entirely on CPU so the bake is reproducible.
 for(let sample=0;sample<96;sample++){
   const b=1-2*(sample+.5)/96,r=Math.sqrt(1-b*b),ang=sample*2.39996323
   const dir=new Vector3(Math.sin(ang)*r,b,Math.cos(ang)*r)
   const u=new Vector3(dir.z,0,-dir.x).normalize().multiplyScalar(sc)
   const vAxis=v().crossVectors(dir,u)
   img.fill(-200)
   for(const f of faces){
     const o=f.a.p
     const x=o.dot(u)+center,y=o.dot(vAxis)+center,z=o.dot(dir)
     const ax=f.ab.dot(u),ay=f.ab.dot(vAxis),az=f.ab.dot(dir)
     const bx=f.ac.dot(u),by=f.ac.dot(vAxis),bz=f.ac.dot(dir)
     const det=ax*by-bx*ay
     if(Math.abs(det)<1e-7)continue
     const bottom=Math.ceil(y+Math.min(0,ay,by)),top=Math.floor(y+Math.max(0,ay,by))
     const left=Math.ceil(x+Math.min(0,ax,bx)),right=Math.floor(x+Math.max(0,ax,bx))
     for(let j=bottom;j<=top;j++)for(let i=left;i<=right;i++){
       const a=((i-x)*by-(j-y)*bx)/det
       if(a<0||a>1)continue
       const b=((j-y)*ax-(i-x)*ay)/det
       if(b<0||a+b>1)continue
       const k=j*resolution+i
       img[k]=Math.max(img[k],z+a*az+b*bz)
     }
   }
   let id=-1
   for(const f of faces){
     id++
     const w=dir.dot(f.norm)
     if(w<.05)continue
     const {x,y,w:tw,t}=f.tile
     const bias=(.85/w+.55)/sc
     weights[id]+=w
     for(let j=0;j<t;j++)for(let i=0;i<tw;i++){
       const k=(j+y)*size+x+i,p=k*3
       const X=points[p],Y=points[p+1],Z=points[p+2]
       const ix=Math.round(X*u.x+Y*u.y+Z*u.z+center)
       const iy=Math.round(X*vAxis.x+Y*vAxis.y+Z*vAxis.z+center)
       const occ=img[iy*resolution+ix]-(X*dir.x+Y*dir.y+Z*dir.z)
       if(occ<bias)total[k]+=w
     }
   }
 }
 faces.forEach((f,i)=>f.weight=weights[i])
 return total
}
let seed
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const mix=(a,b,t)=>a+(b-a)*t
function hash(x,y,z){
 let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1442695041)
 h=Math.imul(h^(h>>>13),1274126177)
 return ((h^(h>>>16))>>>0)/4294967296-.5
}
const smooth=x=>x*x*(3-2*x)
function noise(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
 x=smooth(x-i);y=smooth(y-j);z=smooth(z-k)
 const n=h=>mix(mix(hash(i,j,h),hash(i+1,j,h),x),mix(hash(i,j+1,h),hash(i+1,j+1,h),x),y)
 return mix(n(k),n(k+1),z)
}
export function finish(model,unit){
 const earth=model.name==='tank'
 const faces=facesOf(model),points=bakeCoordinates(faces)
 const elven=unit.faction==='elven'
 const extent=faces.reduce((m,f)=>Math.max(m,f.a.p.length(),f.b.p.length(),f.c.p.length()),0)*2.08
 const ao=visibility(faces,points,earth?13:model.name==='walker'?8:extent)
 const canvas=createCanvas(size,size),ctx=canvas.getContext('2d')
 const im=ctx.createImageData(size,size),pix=im.data
 seed=8458
 pix.fill(187)
 for(let i=3;i<pix.length;i+=4)pix[i]=255
 for(const f of faces){
   const {x,y,w,t}=f.tile,name=f.mat.name
   const camo=['Olive drab','Field enamel','Brushed edge'].includes(name)
   const glow=f.mat.emissive.getHex()!==0
   for(let j=0;j<t;j++)for(let i=0;i<w;i++){
     const k=(y+j)*size+x+i,p=k*3
     const X=points[p],Y=points[p+1],Z=points[p+2]+(earth?1.5475:0)
     const n=(s,a=1)=>noise((X+5)*s,(Y+7)*s*a,(Z+8)*s)
     let light=clamp(ao[k]/f.weight)
     let r=1,g=1,b=1,grain=(rnd()-.5)
     if(earth){
       const grit=n(13)*.17+grain*.125+n(38)*.105
       const streak=n(10,.85)*.12+n(23,.06)*.12
       const age=grit+streak+n(3)*.1
       if(camo){
         const v=n(.99,.71)+n(2.2)*.32+n(5.3)*.22+n(13)*.067
         // Three paint values cross part boundaries in object space.
         if(v>.151){r=.42;g=.43;b=.49}
         else if(v<-.105){r=.91;g=.747;b=.682}
         else {r=.78;g=.866;b=.794}
         if(Math.abs(X)<.9&&Z<-1.473&&Z>-2.729&&Y>2.14){
           const q=Math.abs(Math.abs(X)-.51*(Z+2.665))
           if(q<.114&&n(30)<.425){r=.78;g=1.079;b=1.69}
         }
         const edge=(Math.abs(X)>1.838&&Y<1.37&&Math.abs(((Z+3.413)/.966)%1-.5)>.45)
         if(edge)r*=1.23,g*=1.22,b*=1.18
       }
       // Scuffs, streaks and stenciled markings are baked, not floating meshes.
       const ax=Math.abs(X)
       if(camo&&Y>2.098&&Z<-1.416&&ax<1.113&&f.norm.y>.72){
          const cut=Math.min(Math.abs(ax-.89),Math.abs(Z+1.615),Math.abs(Z+2.695))
          if(cut<.018)r*=.44,g*=.46,b*=.48
          else if(cut<.041)r*=1.27,g*=1.29,b*=1.3
       }
       if(camo&&ax>1.843&&ax<1.86&&Y<1.36&&Math.abs(f.norm.x)>.9){
          const u=((Z+3.418)% .966)/.966
          const top=1.322-Math.max(0,Math.round((Z+2.935)/.966)*.966-4.185)*.128-Y
          const mark=Math.hypot(Math.min(Math.abs(u-.09),Math.abs(u-.91)),top-.108)
          if(mark<.045){
             const value=mark<.024?1.28:.23
             r*=value;g*=value;b*=value
          }
          if(top<.036||u<.036||u>.968)r*=.62,g*=.61,b*=.63
          if(top>.556){r*=.72;g*=.72;b*=.72}
       }
       if(ax>1.731&&Y<.698&&Math.abs(f.norm.x)>.9&&name==='Olive drab'){
          const dZ=Z-Math.round(Z/.826)*.826-.019*Math.sign(X),dY=Y-.467
          const theta=Math.atan2(dY,dZ),r0=Math.hypot(dZ,dY)
          if(Math.abs(r0-.253)<.03&&Math.cos(8*theta)>.1){r*=.44;g*=.46;b*=.48}
       }
       if(Y<.135&&ax>1.723&&ax<1.8){
          const m=Math.cos(Z*31)
          if(m>.73){r*=.34;g*=.35;b*=.36}
          if(m<-.59){r+=.26;g+=.25;b+=.24}
       }
       if(camo&&Y>1&&Y<1.378&&Z>1.7&&Z<3.647&&f.norm.y>.6){
          const seam=Math.min(Math.abs(ax-1.085),Math.abs(Z-3.352))
          if(seam<.022)r*=.49,g*=.49,b*=.49
          if(seam>.024&&seam<.052)r+=.16,g+=.16,b+=.16
       }
       if(camo&&Y>1.65&&Y<2.154&&Z>.03&&Z<1.18&&ax>1.28&&Math.abs(f.norm.x)>.77){
          let u=.86-Z, h=Y-1.68
          const zero=u>0&&u<.194&&h>0&&h<.266&&Math.min(u,.194-u,h,.266-h)<.045
          const seven=(u>.247&&u<.444&&h>.215&&h<.266)||(h>0&&h<.25&&Math.abs(u-.304-.478*h)<.026)
          if((zero||seven)&&grain<.456)r=1.48,g=1.46,b=1.62
       }
       if(Z>6.76&&Math.abs(f.norm.z)>.98){r=.095;g=.095;b=.096}
       let dirt=clamp(1.22-Y*.86+n(4)*.57+grit)*.54
       if(!glow){
         r=mix(r,1.1,dirt)+age
         g=mix(g,.92,dirt)+age
         b=mix(b,.8,dirt)+age
         if(grain>.473&&n(17)>.09){r+=.24;g+=.24;b+=.24}
       }
     }else if(!elven){
       const dry=['land','static'].includes(unit.domain)
       const person=unit.class==='infantry'
       const haze=n(20)*.085+n(7)*.06+grain*.082+n(12,.07)*.09
       r=g=b=.923+haze
       if(camo||name==='Night cloth'){
         const k=person?5:1
         const cam=n(k,.8)+n(k*2.7)*.42+n(k*7)*.17
         const tone=cam>.155?[.47,.49,.52]:cam<-.135?[.97,.78,.72]:[.81,.91,.83]
         ;[r,g,b]=tone.map(v=>v+haze)
       }
       if(name==='Airframe'){
         const patch=n(1.26)+n(4)*.24
         if(patch<-.13)r*=.84,g*=.85,b*=.87
         if(Math.abs(Z*2-Math.round(Z*2))<.017)r*=.76,g*=.78,b*=.8
       }
       if(name==='Weather deck'){
         if(Math.abs(Z*3-Math.round(Z*3))<.022)r*=.76,g*=.78,b*=.8
       }
       if(name==='Marine steel'&&Y<.45){
         const salt=clamp(.51-Y+n(8,.15)*.4)
         r+=.19*salt;b-=.27*salt
       }
       if(dry&&!glow){
         const dust=clamp(.87-Y*(person?3.5:1.1)+n(6)*.34)
         r+=dust*.21;g+=dust*.04;b-=dust*.12
       }
       if(glow)r=g=b=1
     }else{
       const wave=Math.sin(24*Y+16*n(1.4)+n(8)*1.25+X*13)
       const bloom=n(4)*.15+n(15)*.07+grain*.06
       r=.85+bloom+wave*.048
       g=.81+bloom+wave*.066
       b=.94+bloom*.48
       if(wave>.975){r+=.11;g+=.16}
       const dust=clamp(.36-Y+n(8)*.22)
       r+=dust*.63;g+=dust*.46;b-=dust*.12
     }
     const strength=glow?1:(.29+.71*Math.pow(light,.73))*(earth?.88+.12*clamp(Y*1.1):1)
     const value=(earth?.854:.99)*strength*255
     pix[4*k]=r*value;pix[4*k+1]=g*value;pix[4*k+2]=b*value
   }
 }
 ctx.putImageData(im,0,0)
 return canvas.toBuffer('image/png')
}
// Attach a shared embedded color atlas without a DOM dependency.
export function embed(glb,png){
 const src=Buffer.from(glb),len=src.readUInt32LE(12)
 const json=JSON.parse(src.subarray(20,20+len).toString())
 const binary=src.subarray(len+28)
 json.images=[{name:'Hand finish',mimeType:'image/png',bufferView:json.bufferViews.length}]
 json.bufferViews.push({buffer:0,byteOffset:binary.length,byteLength:png.length})
 json.textures=[{source:0}]
 for(const m of json.materials)m.pbrMetallicRoughness.baseColorTexture={index:0}
 json.buffers[0].byteLength=binary.length+png.length
 const body=Buffer.from(JSON.stringify(json))
 const chunk=(b,tag,pad)=>{
   const l=Math.ceil(b.length/4)*4,h=Buffer.alloc(8+l,pad)
   h.writeUInt32LE(l,0);h.write(tag,4);b.copy(h,8);return h
 }
 const out=Buffer.concat([src.subarray(0,12),chunk(body,'JSON',32),chunk(Buffer.concat([binary,png]),'BIN\0',0)])
 out.writeUInt32LE(out.length,8)
 return out
}
