import {art,white,sub,blue,green,gold,bg,stroke,icon,button} from './ink.mjs'
import {top} from './header.mjs'
import {seal} from './insignia.mjs'
import {loadImage} from '@napi-rs/canvas'
import {DOCTRINE_LIST as items,DOCTRINES as d} from '../../src/data/doctrines.ts'
const a=art(1920,1080),{c,text,line,rect,grad,width,circle}=a
const map=await loadImage('node_modules/relief.png')
const adopted=['world_summit','united_conference','observation_network']
const closed=['sovereign_commands','fortress_earth','home_guard']
const state=o=>adopted.includes(o.id)?'Adopted':closed.includes(o.id)?'Closed':o.requires.every(i=>adopted.includes(i))?'Open':'Locked'
const colors={Adopted:green,Closed:'#b0adb4',Open:blue,Locked:'#adc0cc'}
const pos=i=>30+234*i,center=i=>pos(i)+111
const row=[137,325,602,844],height=[109,253,218,214]
function wrap(s,n,font,max){
 const lines=['']
 for(let word of s.split(' ')){
   let test=(lines.at(-1)+' '+word).trim()
   if(width(test,n,font)>max)lines.push(word)
   else lines[lines.length-1]=test
 }
 return lines
}
function paragraph(s,x,y,n,f,max,leading,color){
 const words=wrap(s,n,f,max)
 for(let i=0;i<words.length;i++)text(words[i],x,y+leading*i,n,color,f)
 return words.length*leading
}
rect(0,0,1920,1080,bg)
c.globalAlpha=.135
c.drawImage(map,0,-170,1920,1396)
c.globalAlpha=1
rect(0,0,1920,1080,grad(0,0,0,1080,['#07162062','#08152036','#0710198a']))
top(a)
text('DOCTRINE',30,160,47,white,'H')
text('Adopt one doctrine at a time.',32,199,17,white,'B')
text('An exclusive choice closes its rival paths for the rest of the war.',32,224,16,sub)
const root=d.world_summit,rx=center(4)-241
rect(rx,137,482,109,'#152e32','#578977')
rect(rx,137,4,109,green)
seal(a,root.id,rx+35,166,36,green)
text(root.name,rx+66,165,25,white,'D')
text('✓  Adopted  ·  3d',rx+463,166,15,green,'B','right')
text(root.effect,rx+20,195,15,white,'S')
paragraph(root.desc,rx+20,217,13,'S',450,16,sub)
button(a,1728,139,160,38,'Back to map',false,16)
text('3 of 19 adopted',1890,201,16,green,'B','right')
text('No doctrine is being adopted.',1890,227,16,gold,'B','right')
// One shared prerequisite. Distinct brackets connect only exclusive alternatives.
line([center(4),246,center(4),262],green,2)
line([center(0),262,center(7),262],'#7e9bac',1.6)
for(let i=0;i<8;i++){
 line([center(i),262,center(i),277],'#7e9bac',1.5)
 circle(center(i),262,3.5,bg,'#b8d1da',1.5)
}
for(const [title,col,last,choice] of [['COMMAND',0,1,'1 OF 2   /   CHOSEN'],['WARFARE',2,4,'CHOOSE 1 OF 3'],['SOCIETY',5,6,'CHOOSE 1 OF 2'],['INTELLIGENCE',7,7,'']]){
 const x=pos(col),end=pos(last)+222
 rect(x,276,end-x,33,'#182835','#425665')
 text(title,x+12,292,19,white,'H')
 if(choice){
  text(choice,end-13,292,14,col===0?green:gold,'M','right')
  line([center(col),325,center(col),316,center(last),316,center(last),325],col===0?green:gold,1.5)
  if(last-col===2)line([center(col+1),316,center(col+1),325],gold,1.5)
  for(let i=col;i<last;i++){
   const mid=(center(i)+center(i+1))/2
   rect(mid-9,309,18,14,'#15212d')
   icon(a,9,mid,316,15,col===0?green:gold)
  }
 }else line([center(7),309,center(7),325],green,1.5)
}
for(const o of items.filter(o=>o.row)){
 const x=pos(o.col),y=row[o.row],h=height[o.row],w=222
 const s=state(o),color=colors[s],muted=s==='Closed',available=s==='Open',done=s==='Adopted'
 if(o.row>1){
  const col=muted?'#817986':s==='Locked'?'#889ba7':green
  line([x+111,y-24,x+111,y-5],col,2,muted?[4,4]:[])
  if(muted){icon(a,9,x+111,y-12,17,col)}
  else line([x+106,y-9,x+111,y-4,x+116,y-9],col,1.8)
 }
 const body=done?'#142a2e':available?'#142636':muted?'#1b1f29':'#11202c'
 rect(x,y,w,h,body,done?'#548575':available?'#50799a':muted?'#46434b':'#3c5364')
 rect(x,y,w,3,muted?'#706774':available?blue:done?green:'#607687')
 if(muted)for(let j=0;j<18;j++)line([x+2+j*12,y+10,x+8+j*12,y+4],'#69616f6e',2)
 seal(a,o.id,x+28,y+33,34,color)
 const title=wrap(o.name,20,'D',155)
 title.forEach((t,i)=>text(t,x+54,y+32-(title.length-1)*10+20*i,20,muted?sub:white,'D'))
 const tx=x+13
 line([tx,y+60,x+209,y+60],done?'#335750':stroke)
 const more=o.excludes.length&&available
 const warning=more?'Closes '+o.excludes.map(id=>d[id].name).join(' and ')+'.':null
 const statusY=y+h-24
 let cy=y+78
 const run=(n,size)=>wrap(o.effect,n,'S',196).length*(n+3)+wrap(o.desc,size,'S',196).length*(size+3)+(more?wrap(warning,13,'B',196).length*16+6:0)+5
 let n=15,size=14
 while(run(n,size)>h-109&&size>13)size--
 while(run(n,size)>h-109&&n>13)n--
 cy+=paragraph(o.effect,tx,cy,n,'S',196,n+3,muted?'#b3b4c0':white)+5
 cy+=paragraph(o.desc,tx,cy,size,'S',196,size+3,muted?'#a8aab6':sub)
 if(more){
   cy+=5
   cy+=paragraph(warning,tx,cy,13,'B',196,16,gold)
 }
 if(cy-9>statusY-16)console.warn('review',o.name,cy-statusY,n,size)
 if(available){
  button(a,x+12,statusY-15,w-24,30,'Adopt   ·   '+o.days+' days',o.id==='mobile_warfare',15)
  if(o.id==='mobile_warfare')rect(x+9,statusY-18,w-18,36,null,'#a6dcff')
 }else{
  const label=s==='Locked'?'Needs '+d[o.requires[0]].name:s
  if(s==='Locked'){
    rect(x+1,statusY-18,w-2,41,'#0d1a25')
    icon(a,11,tx+7,statusY,15,color)
    text(label,tx+21,statusY,13,color,'S','left',153)
    text(o.days+'d',x+w-11,statusY,13,color,'M','right')
  }else{
   icon(a,done?10:9,tx+7,statusY,18,color)
   text(label,tx+24,statusY,15,color,'B')
   text(o.days+' days',x+w-12,statusY,14,color,'M','right')
  }
 }
}
// Secondary states are separate studies, outside the playable tree.
const bx=pos(2),by=row[3],bw=pos(7)+222-bx
rect(bx,by,bw,214,'#08141ef5','#53636d')
rect(bx,by,bw,36,'#253642')
text('DESIGN DETAIL    /    ALTERNATE STATES FOR MOBILE WARFARE',bx+19,by+18,14,'#d6e2e8','M')
text('These steps occur in sequence.',bx+bw-18,by+18,14,sub,'S','right')
const x1=bx+22,x2=bx+769
text('01   /   CONFIRM EXCLUSIVE CHOICE',x1,by+61,16,gold,'B')
text('Adopt Mobile Warfare?',x1,by+91,25,white,'D')
paragraph('This closes Massed Firepower, Grand Battery, Defense in Depth and Elastic Defense for the rest of the war.',x1,by+119,16,'S',649,21,white)
button(a,x1,by+162,194,35,'Adopt   ·   7 days',true,16)
button(a,x1+205,by+162,117,35,'Go back',false,16)
line([bx+740,by+50,bx+740,by+198],stroke)
text('02   /   ADOPTION IN PROGRESS',x2,by+61,16,blue,'B')
text('Mobile Warfare',x2,by+91,25,white,'D')
text('50%   ·   3d 12h left',1890-22,by+91,16,blue,'M','right')
rect(x2,by+118,576,6,stroke);rect(x2,by+118,288,6,blue)
text('Canceling loses all progress.',x2,by+174,16,sub)
button(a,1890-138,by+156,115,36,'Cancel',false,16)
a.save('../ui/mockups/05-doctrine.png')
