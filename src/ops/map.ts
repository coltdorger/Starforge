/** Pure graph. Geometry and rendering stay outside the simulation. */
export const terrain = {
  plains: [1,80], desert:[1.1,80], hills:[1.4,70], forest:[1.5,60],
  jungle:[1.8,50], marsh:[2,50], mountains:[2.2,40], urban:[1.2,60],
  tundra:[1.6,70], sea:[1,0],
} as const
export type Terrain = keyof typeof terrain
export type Point = [number,number]
export type Region = {id:string,name:string,kind:'mega'|'region'|'city'|'sea',center:Point,provinces:string[]}
export type Province = {
  id:string,state:string,name:string,terrain:Terrain,center:Point,objective:number,
  depot:number,port:number,airfield:number,pass:boolean,coastal:boolean,neighbors:number[]
}
export type Border = {
  id:number,a:string,b:string,type:'land'|'river_minor'|'river_major'|'strait'|'coast'|'sea',
  widthKm:number,rail:number,road:number,crossing:'none'|'bridge'|'destroyed',
  rivers:string[],sea?:string,canal?:string
}
export type ProvinceMap = {
  landmass?:Record<string,string>,regions:Record<string,Region>, provinces:Province[], byId:Record<string,Province>, borders:Border[],
  air:string[][], passages:{name:string,banks:[string,string],sea:string}[]
}
export type ProvinceFile = {
  version:number,passes?:number[],states:Omit<Region,'provinces'>[],
  provinces:[string,string,string,Terrain,number,number,number,number,number,number][],
  borders:[number,number,Border['type'],number,number,number,Border['crossing']?,string[]?,(number|null)?,string?][],
  air:string[][],passages:[string,number,number,number][]
}

export function loadMap(file:ProvinceFile):ProvinceMap {
  if(file.version!==1) throw Error('Unsupported province version')
  const regions:ProvinceMap['regions']=Object.create(null)
  const byId:ProvinceMap['byId']=Object.create(null)
  for(const state of file.states) {
    if(regions[state.id]) throw Error('Duplicate region '+state.id)
    regions[state.id]={...state,provinces:[]}
  }
  const provinces=file.provinces.map(([id,state,name,t,x,y,objective,depot,port,airfield],i):Province=>{
    if(byId[id]||!regions[state]||!name||!Object.hasOwn(terrain,t)||!(Math.abs(x)<=180&&Math.abs(y)<=90))
      throw Error('Invalid province '+id)
    if((t==='sea')!==(regions[state].kind==='sea')) throw Error('Wrong region type '+id)
    regions[state].provinces.push(id)
    return byId[id]={id,state,name,terrain:t,center:[x,y],objective,depot,port,airfield,pass:!!file.passes?.includes(i),neighbors:[],coastal:false}
  })
  const seen=new Set<string>()
  const borders=file.borders.map(([i,j,type,widthKm,rail,road,crossing='none',rivers=[],k,canal],id):Border=>{
    const a=provinces[i],b=provinces[j]
    const key=Math.min(i,j)+'/'+Math.max(i,j)
    if(!a||!b||i===j||seen.has(key)||!(widthKm>0)) throw Error('Invalid border '+id)
    seen.add(key)
    const water=Number(a.terrain==='sea')+Number(b.terrain==='sea')
    if(water!==(type==='coast'?1:type==='sea'?2:0)) throw Error('Border domain mismatch '+id)
    if(type==='strait'&&(k==null||provinces[k]?.terrain!=='sea')) throw Error('Missing strait sea')
    for(const p of [a,b]){
      p.neighbors.push(id)
      if(type==='coast'&&p.terrain!=='sea')p.coastal=true
    }
    return {id,a:a.id,b:b.id,type,widthKm,rail,road,crossing,rivers,sea:k==null?undefined:provinces[k].id,canal}
  })
  const passages=file.passages.map(([name,a,b,s])=>({
    name,banks:[provinces[a].id,provinces[b].id] as [string,string],sea:provinces[s].id
  }))
  // Connected components for staff marches without naval transport. The path
  // finder still handles destroyed crossings and hostile control at order time.
  const landmass:Record<string,string>={}
  for(const p of provinces){
    if(p.terrain==='sea'||landmass[p.id])continue
    const queue=new Set([p.id])
    for(const id of queue){
      landmass[id]=p.id
      for(const n of byId[id].neighbors){
        const b=borders[n]
        if(b.type!=='coast'&&(b.type!=='strait'||b.crossing==='bridge'))queue.add(b.a===id?b.b:b.a)
      }
    }
  }
  return {landmass,regions,provinces,byId,borders,air:file.air,passages}
}

export function distance([x,y]:Point,[u,v]:Point){
  const rad=Math.PI/180
  const h=Math.sin((v-y)*rad/2)**2+Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((u-x)*rad/2)**2
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)))
}

export type Travel = {
  blocked?:(id:string)=>boolean, slowed?:(a:string,b:string)=>boolean, strategic?:boolean, contested?:(id:string)=>boolean, friendly?:(id:string)=>boolean,
  speed:number, engineers?:boolean, armor?:boolean, attacking?:boolean,
  controls?:(sea:string)=>boolean, canalOpen?:(name:string)=>boolean,
  crossing?:(b:Border)=>Border['crossing']
}

export function hours(from:Province,to:Province,b:Border,opt:Travel){
  if(b.type==='coast')return Infinity
  if(opt.strategic){
    if(!b.rail||b.type==='sea'||b.type==='strait'||opt.friendly&&(!opt.friendly(from.id)||!opt.friendly(to.id)))return Infinity
    if(b.type.startsWith('river')&&(opt.crossing?.(b)??b.crossing)!=='bridge')return Infinity
    return distance(from.center,to.center)/(24+12*b.rail)
  }
  if(b.canal&&!opt.canalOpen?.(b.canal))return Infinity
  const bridge=(opt.crossing?.(b)??b.crossing)==='bridge'
  if(b.type==='strait'&&!bridge&&(!b.sea||!opt.controls?.(b.sea)))return Infinity
  if(b.type==='river_major'&&opt.armor&&(opt.attacking||opt.contested?.(to.id))&&!bridge&&!opt.engineers)return Infinity
  const delay=b.type==='river_minor'?6:b.type==='river_major'?18:0
  const extra=b.type==='strait'?24:delay*((bridge||opt.engineers)?0.5:1)
  return distance(from.center,to.center)*terrain[to.terrain][0]/opt.speed*(opt.slowed?.(from.id,to.id)?2:1)+extra
}

/** Earliest arrival on static borders. Stable tie order follows the input graph. */
export function route(map:ProvinceMap,start:string,end:string,opt:Travel){
  if(!map.byId[start]||!map.byId[end]||!(opt.speed>0))return null
  const previous=new Map<string,string>()
  const best=new Map([[start,0]]),rank=new Map([[start,0]]),done=new Set<string>()
  // Binary heap ordered by cost, then by first discovery so equal routes stay stable.
  const heap:{id:string,cost:number,seq:number}[]=[{id:start,cost:0,seq:0}]
  const less=(x:typeof heap[number],y:typeof heap[number])=>x.cost<y.cost||x.cost===y.cost&&x.seq<y.seq
  const push=(node:typeof heap[number])=>{
    let i=heap.push(node)-1
    while(i){
      const up=(i-1)>>1
      if(!less(heap[i],heap[up]))break
      ;[heap[i],heap[up]]=[heap[up],heap[i]];i=up
    }
  }
  const pop=()=>{
    const top=heap[0],last=heap.pop()!
    if(!heap.length)return top
    heap[0]=last
    for(let i=0;;){
      let k=i
      for(const c of [2*i+1,2*i+2])if(c<heap.length&&less(heap[c],heap[k]))k=c
      if(k===i)return top
      ;[heap[i],heap[k]]=[heap[k],heap[i]];i=k
    }
  }
  while(heap.length){
    const {id,cost}=pop()
    if(done.has(id))continue
    done.add(id)
    if(id===end){
      const path=[id]
      let at=id
      while(previous.has(at)){at=previous.get(at)!;path.push(at)}
      return {path:path.reverse(),hours:cost}
    }
    const p=map.byId[id]
    for(const index of p.neighbors){
      const b=map.borders[index],next=b.a===id?b.b:b.a
      if(done.has(next)||opt.blocked?.(next))continue
      const d=cost+hours(p,map.byId[next],b,opt)
      if(d<(best.get(next)??Infinity)){
        best.set(next,d);previous.set(next,id)
        if(!rank.has(next))rank.set(next,rank.size)
        push({id:next,cost:d,seq:rank.get(next)!})
      }
    }
  }
  return null
}
