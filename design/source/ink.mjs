import {createCanvas,GlobalFonts,Path2D} from '@napi-rs/canvas'
import fs from 'node:fs'
for(let [alias,font,w] of [['D','barlow-condensed',600],['H','barlow-condensed',700],['B','ibm-plex-sans',600],['S','ibm-plex-sans',400],['M','ibm-plex-mono',500]]){
  if(!GlobalFonts.registerFromPath('node_modules/@fontsource/'+font+'/files/'+font+'-latin-'+w+'-normal.woff2',alias))throw Error(font)
}
export const white='#f2f6f6',sub='#b0c2cf',blue='#93d4ff',green='#88e3bc',gold='#ffcd7d',yellow='#ffe58a',violet='#d5afff',teal='#54f2d9',red='#ff998d',bg='#091420',panel='#101f2c',stroke='#354b5e'
export function art(w,h){
 const canvas=createCanvas(w,h),c=canvas.getContext('2d')
 function rect(x,y,w,h,col,b,l=1){if(col){c.fillStyle=col;c.fillRect(x,y,w,h)}if(b){c.strokeStyle=b;c.lineWidth=l;c.strokeRect(x,y,w,h)}}
 function line(points,col=stroke,width=1,dash=[]){
   c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
   c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
 }
 function circle(x,y,r,col,b,l=1){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(col){c.fillStyle=col;c.fill()}if(b){c.lineWidth=l;c.strokeStyle=b;c.stroke()}
 }
 function width(s,n=16,f='S'){c.font=n+'px '+f;return c.measureText(String(s)).width}
 function text(s,x,y,n=16,col=white,f='S',align='left',max=4000){
   c.font=n+'px '+f;c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
   const w=width(s,n,f)
   if(w>max*1.14)console.warn('tight',s,Math.round(w),max)
   c.fillText(String(s),x,y,max)
 }
 function path(d,x,y,size,color,l=1.7,fill=false){
   c.save();c.translate(x-size/2,y-size/2);c.scale(size/24,size/24);c.lineJoin='round';c.lineCap='round'
   const p=new Path2D(d)
   if(fill){c.fillStyle=color;c.fill(p)}else{c.strokeStyle=color;c.lineWidth=l;c.stroke(p)}
   c.restore()
 }
 function grad(x,y,a,b,stops){
   let g=c.createLinearGradient(x,y,a,b)
   stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
   return g
 }
 function save(file){fs.writeFileSync(file,canvas.toBuffer('image/png'))}
 return {c,canvas,rect,line,circle,width,text,path,grad,save,w,h}
}
export const marks=[
'M12 2L21 7V17L12 22L3 17V7ZM15 8H10L8 10V14L10 16H15M5 12H11',
'M8 4A3 3 0 1 1 7.99 4M2 20V16Q8 10 14 16V20ZM16 5Q22 8 16 11M17 14Q22 15 22 20H18',
'M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12M2 16L12 21L22 16',
'M14 2L4 14H11L10 22L21 9H13Z',
'M8 2H16M10 3V10L3 20Q3 22 6 22H18Q21 22 21 20L14 10V3M7 15H17',
'M12 21L3 11C-1 3 8 1 12 7C16 1 25 3 21 11ZM5 12H9L11 9L13 15L15 12H19',
'M10 4L3 8V16L10 20L17 16V11M14 20L21 16V8L14 4L7 8V13',
'M4 21V10H9V21M9 21V5H15V21M15 21V13H20V21M2 21H22M12 2V5',
'M3 5L12 2L21 5V12Q20 18 12 22Q4 18 3 12ZM7 13L11 9L17 14',
'M5 20L19 4M5 4L19 20',
'M5 12L10 17L20 6',
'M5 10H19V21H5ZM8 10V6A4 4 0 0 1 16 6V10M12 14V17',
'M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9ZM4 4L7 7M20 4L17 7M4 20L7 17M20 20L17 17'
]
export function icon(a,i,x,y,n=20,col=blue){a.path(marks[i],x,y,n,col)}
export function button(a,x,y,w,h,label,selected=false,n=15){
 a.rect(x,y,w,h,selected?blue:'#1c3447',selected?blue:'#45627b')
 a.text(label,x+w/2,y+h/2,n,selected?bg:white,'B','center',w-8)
}
