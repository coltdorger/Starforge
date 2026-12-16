import {profiles} from '../../src/data/cities.ts'
import {monument} from '../../src/data/architecture.ts'
import {NODE_LIST} from '../../src/data/map.ts'
import {createCanvas} from '@napi-rs/canvas'
import fs from 'node:fs'
const out='../../public/earth/'
for(const n of NODE_LIST){
 if(n.kind==='sea'||n.kind==='region')continue
 const [style,height,gap,palette,density]=profiles[n.id]
 const w=880,h=300,canvas=createCanvas(w,h),c=canvas.getContext('2d')
 let seed=[...n.id].reduce((a,b)=>a*31+b.charCodeAt(0),1)>>>0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const poly=(points,col)=>{
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fillStyle=col;c.fill()
 }
 const grad=(a,b,colors)=>{
  const g=c.createLinearGradient(0,a,0,b)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
 }
 const sky=[['#193951','#6290a0','#d6bca1','#ffcf9d'],['#172f47','#546f8b','#d19b86','#ffe2ad'],['#243f53','#927576','#eeab72','#ffe6ab'],['#132b47','#637689','#bca6a0','#f1c99c']][palette]
 rect(0,0,w,h,grad(0,217,sky))
 const sun=470+rand()*332
 const glow=c.createRadialGradient(sun,140,7,sun,140,198)
 glow.addColorStop(0,'#fff9ca');glow.addColorStop(.12,'#ffdf9899');glow.addColorStop(1,'#ffdb9b00')
 rect(0,0,w,h,glow)
 for(let i=0;i<190;i++){
  const x=rand()*w,y=rand()*170
  c.beginPath();c.ellipse(x,y,5+rand()*100,.5+rand()*3,0,0,Math.PI*2)
  c.fillStyle=rand()<.5?'#ffc39917':'#313f5019';c.fill()
 }
 for(let i=0;i<4;i++){
  const p=[[0,h]]
  for(let x=0;x<=w;x+=2)p.push([x,156+i*18+(palette===3?39:12)*Math.sin(x*.015+i*9)+Math.sin(x*.052+i*4)*6+rand()*4])
  poly([...p,[w,h]],['#63617188','#494e60aa','#344557aa','#344458'][i])
 }
 const ground=n.coastal?237:269
 function block(x,y,width,alt,col,shade,lit){
  rect(x,y,width,alt,col);rect(x+width*.73,y,width*.27,alt,shade)
  rect(x,y,width,1,'#e8d1af70')
  if(width>9&&rand()<.55)rect(x+width*.3,y-4,width*.4,4,col)
  if(rand()<.3)rect(x+2,y-11,1,11,col)
  for(let u=x+2;u<x+width-2;u+=4)for(let v=y+4;v<y+alt-1;v+=5)
   rect(u,v,2.2,2,rand()<lit?'#ffd290cc':rand()<.4?'#8cb9ce44':'#06172955')
 }
 for(let i=0;i<3;i++)for(let x=-20;x<w;x+=gap*(.36+rand()*1.34)){
  const alt=10+rand()**2*154*density*(1-.14*i)+rand()*22
  block(x,ground-alt,5+rand()*(14+i*6),alt,['#626774','#404f61','#203648'][i],['#545768','#324459','#142938'][i],.09)
 }
 const X=635,Y=ground-6,k=1.83*height
 for(const [x,y,b,a,t,tone] of monument(style)){
  const l=X+k*x,r=Y-k*y,top=r-k*a
  poly([[l-b*k/2,r],[l+b*k/2,r],[l+t*k/2,top],[l-t*k/2,top]],['#142635','#293e50','#684e3f'][tone])
  poly([[l+b*k*.12,r],[l+b*k*.5,r],[l+t*k*.5,top],[l+t*k*.12,top]],['#364c5e','#476174','#b58759'][tone])
  rect(l-t*k*.5,top,t*k,1.2,'#f8cd8acd')
  for(let v=top+5;v<r-2;v+=6)for(let u=l-k*Math.min(t,b)*.41;u<l+k*Math.min(t,b)*.4;u+=5)if(rand()<.46)rect(u,v,2,3,'#ffd993ab')
 }
 for(let x=0;x<w;x+=8+rand()*20){
  const a=6+rand()*30
  block(x,ground-a,10+rand()*31,a,'#142633','#0b1a26',.22)
 }
 rect(0,ground,w,h-ground,grad(ground,h,['#365268','#132634']))
 for(let i=0;i<2400;i++){
  const x=rand()*w
  rect(x,ground+rand()*(h-ground),rand()*14,1,Math.abs(x-sun)<42||rand()<.08?'#ffc58d80':'#0a233966')
 }
 if(!n.coastal)for(let x=-50;x<w;x+=33)block(x,ground-17-rand()*18,34+rand()*42,70,'#0b1e2b','#101c26',.15)
 const data=c.getImageData(0,0,w,h)
 for(let j=0;j<data.data.length;j+=4){const b=rand()*15-7;for(let i=0;i<3;i++)data.data[j+i]+=b}
 c.putImageData(data,0,0)
 fs.writeFileSync(out+n.id+'.webp',canvas.toBuffer('image/webp',91))
}
if(Object.keys(profiles).length!==NODE_LIST.filter(n=>['mega','city'].includes(n.kind)).length)throw Error('Missing city')
console.log(Object.keys(profiles).length,'city profiles')
