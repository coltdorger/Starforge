/** Static indexed triangle mesh, rasterized in batches to a color and province ID texture.
 * Geographic buckets keep detailed redraws local. The visual layer and picking share pixels.
 */
export class EarthMesh {
  readonly vertices:Float32Array
  readonly indices:Uint32Array
  readonly edges:Float32Array
  readonly bins=new Map<number,{faces:number[],lines:number[]}>()
  constructor(data:ArrayBuffer, count:number){
    const [magic,v,n,e]=new Uint32Array(data,0,4)
    if(magic!==0x31304653||n%3||16+12*v+4*n+20*e!==data.byteLength)throw Error('Bad mesh header')
    this.vertices=new Float32Array(data,16,v*3)
    this.indices=new Uint32Array(data,16+12*v,n)
    this.edges=new Float32Array(data,16+12*v+4*n)
    const bin=(x:number,y:number)=>{
      const id=Math.floor(x/8)+100*Math.floor(y/8)
      if(!this.bins.has(id))this.bins.set(id,{faces:[],lines:[]})
      return this.bins.get(id)!
    }
    const points=this.vertices
    for(let i=0;i<n;i+=3){
      const a=this.indices[i]*3,b=this.indices[i+1]*3,c=this.indices[i+2]*3
      if(Math.max(a,b,c)>=points.length||points[a+2]>=count)throw Error('Invalid triangle')
      const left=Math.min(points[a],points[b],points[c]), right=Math.max(points[a],points[b],points[c])
      const bottom=Math.min(points[a+1],points[b+1],points[c+1]), top=Math.max(points[a+1],points[b+1],points[c+1])
      for(let x=Math.floor(left/8);x<=Math.floor(right/8);x++)
        for(let y=Math.floor(bottom/8);y<=Math.floor(top/8);y++)bin(x*8,y*8).faces.push(i)
    }
    for(let i=0;i<this.edges.length;i+=5){
      const l=this.edges
      for(let x=Math.floor(Math.min(l[i],l[i+2])/8);x<=Math.floor(Math.max(l[i],l[i+2])/8);x++)
        for(let y=Math.floor(Math.min(l[i+1],l[i+3])/8);y<=Math.floor(Math.max(l[i+1],l[i+3])/8);y++)
          bin(x*8,y*8).lines.push(i)
    }
  }
  bake(left:number,top:number,scale:number,w:number,h:number,palette:Uint32Array,detail:number){
    const ids=new Uint16Array(w*h)
    const v=this.vertices,idx=this.indices,l=this.edges
    const paths=[new Path2D(),new Path2D(),new Path2D(),new Path2D()]
    const visited=new Set<number>()
    for(let turn=Math.floor((left+180)/360);turn<=Math.floor((left+w/scale+180)/360);turn++){
      const x0=left-turn*360
      visited.clear()
      for(let x=Math.max(-23,Math.floor(x0/8));x<=Math.min(22,Math.floor((x0+w/scale)/8));x++){
        for(let y=Math.floor((top-h/scale)/8);y<=Math.floor(top/8);y++){
          const batch=this.bins.get(x+y*100)
          if(!batch)continue
          for(const i of batch.faces){
            let a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
            if(v[a+1]<v[b+1])[a,b]=[b,a]
            if(v[b+1]<v[c+1])[b,c]=[c,b]
            if(v[a+1]<v[b+1])[a,b]=[b,a]
            const ay=(top-v[a+1])*scale-.5,by=(top-v[b+1])*scale-.5,cy=(top-v[c+1])*scale-.5
            if(ay>=h||cy<=0)continue
            const ax=(v[a]-x0)*scale-.5,bx=(v[b]-x0)*scale-.5,cx=(v[c]-x0)*scale-.5
            if(Math.min(ax,bx,cx)>=w||Math.max(ax,bx,cx)<0)continue
            const id=v[a+2]+1
            for(let row=Math.max(0,Math.ceil(ay));row<Math.min(cy,h);row++){
              const u=ax+(cx-ax)*(row-ay)/(cy-ay)
              const q=row<by?ax+(bx-ax)*(row-ay)/(by-ay):bx+(cx-bx)*(row-by)/(cy-by)
              const start=Math.max(0,Math.ceil(Math.min(u,q))),end=Math.min(w,Math.ceil(Math.max(u,q)))
              if(end>start)ids.fill(id,row*w+start,row*w+end)
            }
          }
          for(const i of batch.lines){
            const k=l[i+4]
            if((!detail&&k!==3)||(detail===1&&k===0)||visited.has(i))continue
            visited.add(i)
            paths[k].moveTo((l[i]-x0)*scale,(top-l[i+1])*scale)
            paths[k].lineTo((l[i+2]-x0)*scale,(top-l[i+3])*scale)
          }
        }
      }
    }
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d')!
    const image=ctx.createImageData(w,h)
    const pixels=new Uint32Array(image.data.buffer)
    for(let i=0;i<ids.length;i++)pixels[i]=palette[ids[i]]
    ctx.putImageData(image,0,0)
    ctx.lineCap='round'
    function stroke(k:number,c:string,width:number){
      ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke(paths[k])
    }
    stroke(0,'#111d29a6',1.2)
    stroke(3,'#10192399',detail?3.3:2)
    stroke(3,'#eceee1de',detail?1.9:1.8)
    stroke(1,'#102033',4);stroke(2,'#0c2033',6.5)
    stroke(1,'#72cbff',2.2);stroke(2,'#91d8ff',4)
    return {canvas,ids,left,top,scale,w,h,detail}
  }
}
