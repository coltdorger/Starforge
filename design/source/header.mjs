import {white,blue,gold,sub,green,bg,stroke,icon,button} from './ink.mjs'
export function brand(a,x,y,compact=false){
 const r=compact?16:21
 a.c.save();a.c.translate(x+r,y);a.c.scale(r/20,r/20)
 // Compass rose with an open horizon
 a.path('M12 0L14 9L23 12L14 14L12 24L10 14L1 12L10 9Z',0,0,42,white,1,true)
 a.path('M3 9L9 3M15 3L21 9M3 15L9 21M15 21L21 15',0,0,41,blue,1.5)
 a.circle(0,0,2.85,bg)
 a.c.restore()
 a.text('S T A R F O R G E',x+2*r+10,y-1,compact?18:25,white,'H')
}
export function top(a,small=false){
 const {line,text,rect,w,grad}=a
 const h=small?55:69,h2=small?40:47,b=h+h2,pad=small?13:22
 rect(0,0,w,h,grad(0,0,0,h,['#182833','#0e1a24']))
 line([0,.5,w,.5],'#41505c')
 brand(a,pad,h/2,small)
 let x=small?167:232
 const controls=small?168:218
 const sw=(w-x-controls)/(5+2*1.37)
 const rows=[
  ['CREDITS','13,652','+609/d'],['MANPOWER','5,035','+210/d'],['MATERIALS','4,461','+200/d'],['ENERGY','2,081','+87/d'],['RESEARCH','164 / day',''],['MORALE','61%','Steady'],['UNITY','70%','Cooperative']
 ]
 rows.forEach(([name,n,delta],i)=>{
   line([x,9,x,h-9],stroke)
   const meter=i>=5,ww=sw*(meter?1.37:1),ix=x+(small?13:22)
   icon(a,i,ix+(small?7:10),small?15:20,small?16:20,meter?green:blue)
   text(name,ix+(small?21:28),small?15:20,small?13:14,sub,'B')
   const fs=small?17:21
   text(n,ix,small?36:45,fs,white,'B')
   if(delta)text(delta,ix+a.width(n,fs,'B')+(small?6:10),small?37:46,small?12:15,green,meter?'S':'M')
   if(meter){
     let end=x+ww-(small?12:22),y=h-7
     line([ix,y,end,y],'#364a55',3)
     line([ix,y,ix+(end-ix)*parseInt(n)/100,y],green,3)
     line([ix+(end-ix)*.6,y-3,ix+(end-ix)*.6,y+3],white)
   }
   x+=ww
 })
 line([x,9,x,h-9],stroke)
 button(a,x+pad,(h-32)/2,small?52:68,32,'Save',false,small?13:15)
 button(a,x+pad+(small?60:78),(h-32)/2,small?82:96,32,'New game',false,small?13:15)
 rect(0,h,w,h2,'#08141e')
 line([0,h,w,h],stroke)
 const mid=h+h2/2
 text('DAY 23',pad,mid,small?18:22,white,'D')
 text('06:00',pad+(small?60:77),mid,small?14:17,sub,'M')
 const bx=small?140:180,step=small?36:45
 for(let i=0;i<5;i++){
  const left=bx+step*i
  button(a,left,mid-13,step-4,26,['','1×','2×','5×','10×'][i],!i,small?13:15)
  if(!i)for(let j of [-1,1])rect(left+(step-4)/2+j*3-1.6,mid-6,3.2,12,bg)
 }
 const bw=small?376:472
 rect((w-bw)/2,h+1,bw,h2-2,grad((w-bw)/2,0,(w+bw)/2,0,['#08141e','#352c20','#08141e']))
 a.path('M12 2L23 21H1ZM12 9V14M12 17V18',w/2-(small?133:161),mid,small?18:21,gold)
 text('ELVEN FLEET ARRIVES IN',w/2-(small?113:138),mid,small?17:21,gold,'D')
 text('7d 18h',w/2+(small?61:76),mid,small?19:23,white,'M')
 text('CHAPTER  01     /     DEFENSE OF EARTH',w-pad,mid,small?12:14,sub,'M','right')
 line([0,b-.5,w,b-.5],'#4b606e')
 return b
}
