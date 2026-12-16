import {badges} from '../../src/ui/insignia.ts'
export {badges}
export function seal(a,name,x,y,size,color){
 const r=size/2,q=r*.42
 a.line([x-q,y-r,x+q,y-r,x+r,y-q,x+r,y+q,x+q,y+r,x-q,y+r,x-r,y+q,x-r,y-q,x-q,y-r],color+'80',1.25)
 a.path(badges[name],x,y,size*.683,color,1.65)
}
