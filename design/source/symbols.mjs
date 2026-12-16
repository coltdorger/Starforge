import {white,blue,yellow,bg,icon} from './ink.mjs'
import {NODE_LIST,LINK_LIST,NODES} from '../../src/data/map.ts'
export const px=32,W=66*px,H=48*px,X=l=>(l+21)*px,Y=l=>(68-l)*px
export const nodes=NODE_LIST.filter(n=>X(n.lon)>0&&X(n.lon)<W&&Y(n.lat)>0&&Y(n.lat)<H)
export const glyphs={plains:'M2 9H22M5 15H19',mountains:'M1 18L9 5L17 18ZM12 10L16 6L23 18H17',forest:'M12 2L4 13H8L3 19H21L16 13H20ZM12 19V23',urban:null,desert:'M1 17Q10 6 17 17M10 11Q15 6 22 16',ocean:'M2 9Q5 5 9 9T16 9T23 9M2 15Q5 11 9 15T16 15T23 15'}
export function symbols(a,scale=1,ox=0,oy=0,size=1,selected=false,limit=Infinity){
 const {c,circle,line,rect,text,width}=a
 const pos=n=>[(X(n.lon)*scale+ox)/size,(Y(n.lat)*scale+oy)/size]
 c.save();c.scale(size,size)
 for(const [i,j] of LINK_LIST){
   const p=NODES[i],q=NODES[j],sea=p.kind==='sea'||q.kind==='sea'
   if(!nodes.includes(p)&&!nodes.includes(q))continue
   const pts=[...pos(p),...pos(q)]
   line(pts,'#00121d77',3,sea?[6,8]:[])
   line(pts,sea?'#8fd2f2a3':'#f5f3d4b0',1.6,sea?[6,8]:[])
 }
 for(let n of nodes){
  const [x,y]=pos(n),mega=n.kind==='mega',sea=n.kind==='sea',region=n.kind==='region'
  if(x>limit)continue
  const col=mega&&selected?yellow:blue
  let r=mega?30:sea?12:region?9:11
  if(mega){
    circle(x,y,r+7,'#07162774',col,2)
    for(let i=0;i<4;i++){
     c.save();c.translate(x,y);c.rotate(i*Math.PI/2);line([-7,-r-11,7,-r-11],col,3);c.restore()
    }
  }
  circle(x,y,r,bg,sea?'#6ba5c1':blue,mega?3:2)
  if(mega){
    for(let i=-3;i<=3;i++){
     const h=[9,17,13,25,16,23,10][i+3]
     rect(x+i*6-2.5,y+12-h,5,h,i%2?blue:white)
     for(let j=3;j<h;j+=4)rect(x+i*6-1.5,y+12-j,2,1,bg)
    }
    a.path('M10 8L13 0L14 8Z',x,y-12,24,white,1,true)
    line([x+12,y-12,x+12,y-17],blue,1.8)
    line([x-18,y+15,x+18,y+15],white,1.7)
  }else if(sea)a.path('M2 9Q5 5 9 9T16 9T23 9M2 15Q5 11 9 15T16 15T23 15',x,y,17,blue)
  else if(region)a.path('M12 2L22 12L12 22L2 12Z',x,y,12,blue)
  else rect(x-4,y-4,8,8,blue)
  const label=mega?n.name.toUpperCase().split('').join(' '):n.name,f=mega?'H':sea?'S':'B',fs=mega?24:18
  const lw=width(label,fs,f)+22,ly=y+(mega?63:32)
  const cx=Math.min(x,limit-lw/2-24)
  rect(cx-lw/2,ly-15,lw,30,'#06131ef2',mega?col:undefined)
  text(label,cx,ly,fs,mega?col:sea?'#a8d8f6':white,f,'center')
  if(!sea){
   const m=glyphs[n.terrain]
   const tx=cx+lw/2+11
   rect(tx-12,ly-15,25,30,'#06131ef2')
   if(m)a.path(m,tx,ly,18,'#e5dbb6',2)
   else icon(a,7,tx,ly,18,'#e5dbb6')
  }
 }
 c.restore()
}
