import type {Forces} from '../ops/divisions'
import type {ProvinceMap} from '../ops/map'
import {lineBy,quality,unique,type Line,type Posture} from '../ops/plans'
import {adjacent,active} from '../ops/warState'

type Project=(x:number,y:number)=>number[]
const colors:Record<Posture,string>={Hold:'#ffdb79',Defend:'#8ad7ff',Delay:'#f2ae65',Screen:'#b0cee0',Attack:'#ff916b',Probe:'#b8a2ff'}
export function planInk(map:ProvinceMap,edges:Float32Array,ids:Uint16Array){
  const segments=map.borders.map(()=>[] as number[])
  if(ids.length*5!==edges.length)throw Error('Border index does not match atlas')
  ids.forEach((n,i)=>segments[n].push(i*5))
  const labels=new Map<number,number[]>()
  function near(id:string,x:number,y:number,pos:Project){
    let best=12,n=-1
    for(const k of map.byId[id].neighbors)for(const i of segments[k]){
      const [a,b]=pos(edges[i],edges[i+1]),[c,d]=pos(edges[i+2],edges[i+3])
      const dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
      const dist=Math.hypot(a+t*dx-x,b+t*dy-y)
      if(dist<best){best=dist;n=k}
    }
    return n
  }
  function hit(x:number,y:number){
    for(const [id,[a,b,w]] of labels)if(Math.abs(x-a)<w/2&&Math.abs(y-b)<12)return id
  }
  function draw(g:CanvasRenderingContext2D,pos:Project,z:number,f:Forces,preview?:Pick<Line,'cells'|'edges'>){
    labels.clear()
    const xy=(id:string)=>pos(...map.byId[id].center)
    const center=(cells:string[])=>xy(cells[Math.floor(cells.length/2)])
    const dark='#0b1722',mint='#72f2d4',gold='#ffd27b'
    g.save();g.lineCap='round';g.lineJoin='round';g.font='600 13px Segoe UI';g.textAlign='center'
    function stroke(a:number[],b:number[],color:string,width:number,dash:number[]=[],arrow=false){
      const [x,y]=a,[u,v]=b,h=Math.hypot(u-x,v-y)
      if(h>g.canvas.width*.95||!h)return
      g.save();g.translate(x,y);g.rotate(Math.atan2(v-y,u-x))
      g.beginPath();g.moveTo(0,0);g.lineTo(h,0);g.setLineDash(dash)
      g.strokeStyle=dark;g.lineWidth=width+2;g.stroke()
      g.strokeStyle=color;g.lineWidth=width;g.stroke()
      if(arrow){
        g.setLineDash([]);g.beginPath();g.moveTo(h+4,0);g.lineTo(h-width-10,-width-5);g.lineTo(h-width-10,width+5)
        g.closePath();g.fillStyle=color;g.fill()
      }
      g.restore()
    }
    const boxes=f.divisions.filter(active).map(d=>xy(d.province)).map(([x,y])=>[x,y-24,62,50])
    function tag(x:number,y:number,text:string,color:string,id?:number){
      const w=g.measureText(text).width+14
      const u=x,v=y
      for(let i=0;i<25&&boxes.some(([a,b,l,h])=>Math.abs(x-a)<(l+w)/2+3&&Math.abs(y-b)<h/2+12);i++){
        x=u+(i%2?1:-1)*(1+Math.floor(i/8))*72;y=v+(Math.floor(i/2)%4-1)*24
      }
      if(x!==u||y!==v)stroke([u,v],[x,y],color,1)
      boxes.push([x,y,w,20])
      if(id!==undefined)labels.set(id,[x,y,w])
      g.fillStyle=dark;g.fillRect(x-w/2,y-10,w,20);g.fillStyle=color;g.fillText(text,x,y+5)
    }
    function border(k:number,color:string,width:number,dash:number[]=[],teeth=0,hollow=false){
      let gap=0
      for(const i of segments[k]){
        const a=pos(edges[i],edges[i+1]),b=pos(edges[i+2],edges[i+3])
        stroke(a,b,color,width,dash)
        if(hollow)stroke(a,b,dark,1)
        const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
        if(teeth&&z>=5&&len){
          for(;gap<len;gap+=19){
            const x=a[0]+gap*dx/len,y=a[1]+gap*dy/len
            stroke([x,y],[x-dy/len*teeth,y+dx/len*teeth],color,2)
          }
          gap-=len
        }
      }
    }
    const route=(cells:string[],color:string,width:number,dash:number[]=[],arrow=false)=>{
      if(cells.length===1){const [x,y]=xy(cells[0]);stroke([x-30,y+23],[x+30,y+23],color,width,dash)}
      cells.slice(1).forEach((id,i)=>stroke(xy(cells[i]),xy(id),color,width,dash,arrow&&i===cells.length-2))
    }
    for(const id of f.hostile)for(const {id:q,b} of adjacent(map,id))if(!f.hostile.includes(q))border(b.id,'#ed7965',2,[5,4])
    for(const l of f.plans?.lines??[]){
      if(!l.cells.length)continue
      const occupied=f.plans!.armies[l.army]?.line===l.id
      for(const n of l.edges){
        const b=map.borders[n],id=l.cells.includes(b.a)?b.a:b.b
        const p=l.paint[id]??l.posture
        border(n,colors[p],z<5?2:p==='Hold'?8:5,p==='Screen'?[5,6]:[],l.kind==='Line'?7*l.facing:0,!occupied)
      }
      if(!l.edges.length)route(l.cells,colors[l.posture],4,occupied?[]:[6,5])
      if(z<5)continue
      for(const id of l.cells){
        const [x,y]=xy(id)
        const count=f.armies[l.army].divisions.filter(i=>active(f.divisions[i])&&f.divisions[i].province===id).length
        for(let j=0;j<Math.min(count,10);j++)stroke([x-22+j*5,y+20],[x-22+j*5,y+25],colors[l.posture],2)
        for(let j=0;j<(f.war?.works[id]??f.plans!.works[id]??0);j++){g.fillStyle=gold;g.fillRect(x-17+j*7,y+29,5,4)}
      }
      const [x,y]=center(l.cells)
      tag(x,y-60,l.name+' · '+(occupied?l.posture:'Prepared'),colors[l.posture],l.id)
    }
    for(const [a,c] of Object.entries(f.plans?.armies??{})){
      const line=lineBy(f,c.line)
      for(let i=1;i<c.chain.length;i++){
        const from=lineBy(f,c.chain[i-1]),to=lineBy(f,c.chain[i])
        if(!from?.cells.length||!to?.cells.length)continue
        const [x,y]=center(from.cells),[u,v]=center(to.cells)
        stroke([x,y+18],[u,v+18],gold,2,[7,6],true)
        if(z>=10)tag((x+u)/2,(y+v)/2+22,from.triggers.map(t=>t.kind+(t.value?' '+t.value:'')).join(' / '),gold)
      }
      if(c.primary==='Reserve'&&c.rally){
        const [x,y]=xy(c.rally)
        g.beginPath();g.arc(x,y,32,0,Math.PI*2);g.strokeStyle=mint;g.lineWidth=2;g.stroke()
        if(z>=5)tag(x,y+47,'Reserve · '+c.response,mint)
      }
      if(c.primary==='Garrison')for(const s of c.guards){
        const cells=map.regions[s].provinces
        for(const id of cells)for(const e of adjacent(map,id))if(!cells.includes(e.id))border(e.b.id,mint,2,[6,4])
        if(z>=5){const [x,y]=center(cells);tag(x,y-34,'Garrison',mint)}
      }
      const p=c.plan
      if(!p||['Complete','Cancelled'].includes(p.state))continue
      const origin=line?.cells[0]??c.rally??f.divisions[f.armies[+a].divisions[0]]?.province
      if(!origin)continue
      const dest=center(p.objectives),start=xy(origin),live=p.state==='Executing'
      g.globalAlpha=live?.86:.55
      stroke(start,dest,live?mint:gold,16,[],true);g.globalAlpha=1
      route(p.objectives,gold,4)
      for(const q of p.phases)route(q,'#efffff',3,[7,6])
      for(const axis of p.axes)route(unique([origin,...axis.path]),'#fff5ce',4,[],true)
      if(z>=5)tag(dest[0],dest[1]+44,p.state+' · '+Math.round(p.prep*100)+'%',gold)
    }
    const pockets=unique(f.divisions.filter(d=>active(d)&&f.war?.pockets.includes(d.province)).map(d=>d.province))
    for(const id of pockets){
      for(const e of adjacent(map,id))if(!pockets.includes(e.id))border(e.b.id,'#ff8077',3,[7,4])
      const n=f.divisions.filter(d=>active(d)&&d.province===id).length
      if(n&&z>=5){const [x,y]=xy(id);tag(x,y+39,'Cut off · '+n,'#ff9988')}
    }
    if(preview){
      for(const i of preview.edges)border(i,quality(map,map.borders[i])>=5?mint:quality(map,map.borders[i])>=3?gold:'#ff9186',6)
      if(!preview.edges.length)route(preview.cells,mint,4,[6,4])
    }
    g.restore()
  }
  return {draw,hit,near}
}
