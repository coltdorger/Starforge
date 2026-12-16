// Static UI plates. Day 23 comes from the Chrome playthrough, including the queue and net yields.
import {art,bg,sub,white,stroke,blue,green,yellow,gold,icon,button} from './ink.mjs'
import {top} from './header.mjs'
import {symbols,X,Y,W,H} from './symbols.mjs'
import {loadImage} from '@napi-rs/canvas'
import {UNITS,HUMAN_UNITS} from '../../src/data/units.ts'
import {TECHS} from '../../src/data/tech.ts'
const skyline=await loadImage('london-dawn.png'),land=await loadImage('node_modules/relief.png')
const miniature=await loadImage('node_modules/tank-top.png')
const unitPaths=[
 'M1 5H23V19H1ZM1 5L23 19M1 19L23 5',
 'M1 5H23V19H1ZM5 12L9 8H15L19 12L15 16H9Z',
 'M1 5H23V19H1ZM8 9H16A3 3 0 0 1 16 15H8A3 3 0 0 1 8 9Z'
]
function map(a,left,right,y,small){
 const {c,rect,w,h,line,text,grad}=a
 const mw=w-left-right,mh=h-y
 const scale=mh/(H-54),s=small?.84:1.05
 const dx=w/2-X(10.25)*scale,dy=y-12*scale
 c.save();c.beginPath();c.rect(left,y,mw,mh);c.clip()
 c.drawImage(land,dx,dy,W*scale,H*scale)
 rect(left,y,mw,mh,grad(left,0,left+mw,0,['#00122448','#0012240d','#0012240d','#00122444']))
 symbols(a,scale,dx,dy,s,true,(w-right-8)/s)
 const lx=X(-2)*scale+dx,ly=Y(54)*scale+dy
 // Earth stack appears to the west, leaving the eastern edge free for opposing forces.
 const sx=lx-123*s
 for(let i=0;i<3;i++){
  const sy=ly+(i-1)*34*s
  rect(sx,sy-15*s,68*s,30*s,'#0a1c2bf5',i===2?yellow:'#75a3c3',1.25)
  if(i===2){
    c.save();c.translate(sx+17*s,sy);c.rotate(Math.PI/2)
    c.drawImage(miniature,-23*s,-19*s,46*s,38*s);c.restore()
  }else a.path(unitPaths[i],sx+17*s,sy,23*s,blue)
  text(['×3','×1','×1'][i],sx+48*s,sy,16*s,i===2?yellow:white,'M','center')
 }
 const fx=lx+54*s,fy=ly+19*s
 rect(fx,fy-13*s,48*s,26*s,bg,blue)
 icon(a,8,fx+14*s,fy,18*s);text('1',fx+34*s,fy,16*s,white,'M','center')
 const cx=left+(small?31:44),cy=y+(small?38:49)
 a.circle(cx,cy,small?21:26,'#081928b9','#92acba')
 text('N',cx,cy-11,12,white,'M','center')
 a.path('M12 3L20 22L12 17L4 22Z',cx,cy+6,18,white,1,true)
 const bar=small?38:47
 rect(left,h-bar,mw,bar,'#08141f')
 line([left,h-bar,left+mw,h-bar],stroke)
 text('54° N   02° W',left+17,h-bar/2,small?12:14,blue,'M')
 const mx=left+mw-(small?235:300)
 line([mx,h-bar/2,mx+27,h-bar/2],white,2)
 text('Land route',mx+36,h-bar/2,small?13:15,white)
 line([mx+(small?113:148),h-bar/2,mx+(small?142:183),h-bar/2],blue,2,[5,4])
 text('Sea route',mx+(small?149:194),h-bar/2,small?13:15,white)
 c.restore()
}
function territory(a,L,y,small){
 const {c,rect,text,line,grad,h}=a
 const v=(wide,tight)=>small?tight:wide
 const p=v(21,13),body=v(16,14),fine=v(15,13),edge=L-p
 c.save();c.translate(0,y)
 rect(0,0,L,h-y,'#0e1b26')
 const banner=v(131,83)
 c.drawImage(skyline,0,0,L,banner)
 rect(0,0,L,banner,grad(0,0,L,0,['#071321fa','#091828a6','#09182804']))
 rect(0,0,L,banner,grad(0,0,0,banner,['#03172000','#07141b14','#08131fc9']))
 icon(a,7,p+10,v(28,16),v(22,17),blue)
 text('MEGA CITY   /   URBAN',p+27,v(28,16),v(14,12),blue,'B')
 text('LONDON',p,v(67,43),v(48,34),white,'H')
 text('Held by Earth forces',p,v(106,68),body,white,'B')
 rect(edge-v(153,126),banner-v(41,27),v(154,127),v(30,23),'#071320e8')
 icon(a,8,edge-v(135,113),banner-v(26,15),v(18,15))
 text('Defense  +45%',edge-7,banner-v(26,15),fine,blue,'B','right')
 function section(name,yy,detail=''){
  const sh=v(39,27)
  rect(0,yy-sh/2,L,sh,'#1d303e')
  line([0,yy-sh/2,L,yy-sh/2],'#3e5261')
  text(name,p,yy,v(18,16),white,'D')
  text(detail,edge,yy,fine,blue,'B','right')
 }
 const note=v(157,100)
 text('Street fighting favors infantry. Armor is vulnerable.',p,note,fine,sub,'S','left',L-2*p)
 const yieldY=v(203,133)
 text('PER DAY',p,yieldY,v(13,12),sub,'B')
 for(let i=0;i<5;i++){
   const x=p+v(85,67)+i*v(64,49)
   icon(a,i,x,yieldY,v(19,16))
   text([45,12,10,8,12][i],x+v(16,12),yieldY,body,white,'M')
 }
 line([p,v(229,151),edge,v(229,151)],stroke)
 const fy=v(262,175)
 text('Fortification',p,fy,body,white,'B')
 text('1/2',p+v(115,96),fy,body,blue,'M')
 button(a,edge-v(199,155),fy-v(18,14),v(199,155),v(36,28),'Fortify   60c · 40 mat',false,fine)
 section('YOUR UNITS',v(320,215),'1 selected')
 const types=['infantry','armored_vehicle','tank']
 for(let i=0;i<3;i++){
  const yy=v(366,248)+i*v(45,33)
  if(i===2){rect(0,yy-v(21,16),L,v(42,32),'#1a3141');rect(0,yy-v(21,16),3,v(42,32),yellow)}
  a.path(unitPaths[i],p+v(12,9),yy,v(24,20),blue)
  text(UNITS[types[i]].name+' ×'+[3,1,1][i],p+v(36,27),yy,body,white,'B','left',v(166,130))
  text('100%',edge-v(115,90),yy,fine,green,'M','right')
  for(const j of [0,1]){
    const bx=edge-v(31,25)-j*v(65,54)
    const disabled=(j===0)===(i===2)
    rect(bx,yy-v(15,12),v(31,25),v(30,24),disabled?'#111f2a':'#22394b',disabled?'#324652':'#54758e')
    text(j?'−':'+',bx+v(15.5,12.5),yy,v(20,17),disabled?'#92a6b4':white,'M','center')
  }
  text(i===2?1:0,edge-v(48,39),yy,body,i===2?yellow:white,'M','center')
 }
 const by=v(507,352)
 button(a,p,by-v(15,12),v(47,40),v(30,24),'All',false,fine)
 button(a,p+v(54,46),by-v(15,12),v(63,49),v(30,24),'None',false,fine)
 text('Then right-click a destination',edge,by,fine,sub,'S','right')
 section('PRODUCTION   /   2 OF 5',v(563,391),'Double speed')
 for(let i=0;i<2;i++){
  const qy=v(611,427)+i*v(42,32)
  text('0'+(i+1),p,qy,fine,sub,'M')
  text(['Main Battle Tank','Infantry'][i],p+v(35,31),qy,body,white,'B')
  text(i?'Queued':'13h left',edge-v(48,40),qy,fine,i?sub:blue,'S','right')
  rect(edge-v(28,24),qy-v(14,12),v(28,24),v(28,24),'#152736',stroke)
  icon(a,9,edge-v(14,12),qy,v(19,16),sub)
  if(!i){
   const x1=p+v(35,31),x2=edge-v(48,40),yy=qy+v(17,14)
   line([x1,yy,x2,yy],stroke,3);line([x1,yy,x1+(x2-x1)*5/18,yy],blue,3)
  }
 }
 line([p,v(681,480),edge,v(681,480)],stroke)
 text('BUILD',p,v(706,497),v(16,14),sub,'B')
 text('Select a cost to queue',edge,v(706,497),fine,sub,'S','right')
 for(let i=0;i<3;i++){
  const yy=v(745,526)+i*v(44,32),d=UNITS[types[i]]
  text(d.name,p,yy,body,white,'B','left',v(155,123))
  const label=[d.cost.credits+'c',d.cost.manpower+' mp',d.cost.materials+' mat',d.cost.energy?d.cost.energy+' en':''].filter(Boolean).join(' · ')
  const bw=Math.min(v(226,183),a.width(label,fine,'S')+v(32,18))
  button(a,edge-bw,yy-v(17,13),bw,v(34,26),label,false,fine)
 }
 const gy=v(878,616)
 icon(a,11,p+8,gy,v(17,14),sub)
 text('LOCKED BY RESEARCH',p+23,gy,v(14,12),sub,'B')
 const locked=HUMAN_UNITS.filter(d=>!types.includes(d.id)).map(d=>d.name)
 const lines=[locked.slice(0,3),locked.slice(3,6),locked.slice(6)]
 lines.forEach((row,i)=>text(row.join(' · '),p,gy+v(23,16)+i*v(20,15),v(14,13),sub,'S','left',L-2*p))
 line([L-.5,0,L-.5,h-y],'#476171')
 c.restore()
}
function research(a,R,y,small){
 const {c,w,h,text,rect,line}=a
 const v=(wide,tight)=>small?tight:wide
 const p=v(20,15),edge=R-p,body=v(17,15),fine=v(15,13)
 c.save();c.translate(w-R,y)
 rect(0,0,R,h-y,'#0e1b26')
 let dx=0
 ;['Research','Doctrine','News  3','Log'].forEach((s,i)=>{
   const tw=R*[.3,.27,.26,.17][i]
   rect(dx,0,tw,v(55,43),i===0?'#233c4d':'#162633',stroke)
   if(i===0)rect(dx,v(52,40),tw,3,blue)
   text(s,dx+tw/2,v(28,21),body,i===0?white:sub,'B','center')
   dx+=tw
 })
 const sets=[
  ['TECHNOLOGY','early_warning',98,['orbital_tracking','fortifications_1','fortifications_2','civil_mobilization']],
  ['MILITARY','mil_aa',97,['mil_orbital_battery','mil_armored','mil_tank','mil_artillery']]
 ]
 const remaining=h-y-v(55,43)
 sets.forEach(([title,active,percent,list],s)=>{
  const start=v(55,43)+s*remaining/2,sh=remaining/2
  c.save();c.translate(0,start)
  rect(0,0,R,v(47,34),'#1d303e')
  icon(a,s?8:4,p+10,v(24,17),v(22,18),blue)
  text(title,p+31,v(24,17),v(20,17),white,'H')
  text(s?'12 projects':'10 projects',edge,v(24,17),fine,sub,'M','right')
  const rh=v(93,65),tx=p+v(30,22)
  const extra=v(10,13),itemH=(sh-v(47,34)-rh-extra-v(6,4))/4
  const pos=i=>v(47,34)+(i===0?0:rh+(i-1)*itemH+(i>1?extra:0))
  line([p+6,pos(0)+v(25,16),p+6,pos(1)+itemH*.29,tx+13,pos(1)+itemH*.29],blue,1.4)
  line([p+6,pos(2)+itemH*.29,p+6,pos(3)+itemH*.29,tx+13,pos(3)+itemH*.29],'#729da7',1.5)
  for(let i=0;i<5;i++){
   let id=i===0?active:list[i-1],t=TECHS[id],yy=pos(i),x=tx+(t.tier===2?v(19,17):0)
   const cy=yy+(i===0?v(25,16):itemH*.32)
   const done=['fortifications_1','mil_armored','mil_tank'].includes(id)
   if(i!==0)line([tx,yy+.5,edge,yy+.5],stroke)
   if(t.tier===1)a.circle(p+6,cy,5,i===0?blue:done?green:bg,i===0?blue:done?green:sub,1.5)
   text(t.name,x,cy,body,done?green:white,'B','left',edge-x-v(98,76))
   if(i===0){
    text(percent+'%',edge,cy,body,blue,'M','right')
    const ly=yy+v(73,54)
    rect(tx,ly,edge-tx,5,stroke);rect(tx,ly,(edge-tx)*percent/100,5,blue)
   }else if(i===1){
    icon(a,11,edge-10,cy,17,sub)
   }else if(done){
    icon(a,10,edge-v(56,48),cy,17,green)
    text('Done',edge,cy,fine,green,'B','right')
   }else button(a,edge-v(86,71),cy-v(15,12),v(86,71),v(30,24),'Research',false,fine)
   const short={
    early_warning:'Landing sites revealed 24h ahead instead of 6h.',
    orbital_tracking:'72h warning. Batteries shoot down 40% more.',
    fortifications_2:'Fortify to terrain cap (mountains 4, urban 3).'
   }
   const effect=short[id]||t.effect
   text(effect,x,cy+v(26,19),fine,sub,'S','left',edge-x)
   if(i===1)text('Needs '+TECHS[active].name+'.',x,cy+v(47,35),fine,gold,'S','left',edge-x)
  }
  rect(R-6,v(52,38),3,sh-v(59,46),'#1d2b37');rect(R-6,v(52,38),3,sh*.35,'#667c89')
  c.restore()
 })
 line([.5,0,.5,h-y],'#476171')
 c.restore()
}
for(const small of [false,true]){
 const a=small?art(1366,768):art(1920,1080),y=top(a,small)
 const L=small?338:424,R=small?338:424
 map(a,L,R,y,small);territory(a,L,y,small);research(a,R,y,small)
 a.save('../ui/mockups/02-london-'+a.w+'.png')
}
