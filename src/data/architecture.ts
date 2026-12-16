// Shared architectural vocabulary for the map miniatures and the city panoramas.
// Coordinates use a 100-unit vertical grid, y measured up from the quay.
export type Piece = [number, number, number, number, number, number, number, number];
export function monument(style: string): Piece[] {
  const pieces: Piece[] = [];
  const add = (x:number,y:number,w:number,h:number,top=w,tone=0,z=0,depth=w) =>
    pieces.push([x,y,w,h,top,tone,z,depth]);
  const arch = (width:number,h:number) => {
    for (const s of [-1,1]) add(s*width,0,15,h,14,0);
    add(0,h-12,2*width+17,12,2*width+17,1,0,17);
  };
  switch(style) {
    case 'bridge':
      for(const x of [-36,36]){
        add(x,0,18,68);add(x,68,25,21,1,2);
        for(const s of [-1,1]) add(x+s*10,55,4,30,2);
      }
      add(0,55,74,5,74,1,0,6);add(0,13,162,6,162,1,0,12);break;
    case 'cable':
      add(0,0,10,104,3);add(0,13,170,6,170,1,0,10);
      for(let j=0;j<10;j++)for(const s of [-1,1]){
        const h=56+j*4;
        for(let i=1;i<=22;i++) add(s*(25+j*5)*i/22,18+h*(1-i/22),1.2,3,1.2,1);
      }break;
    case 'dome':case 'minaret':case 'onion':
      add(0,0,68,32,68,1,0,34);add(0,32,36,18);
      for(let i=0;i<10;i++){
        const r=22*Math.sqrt(1-(i/10)**2);
        add(0,50+i*2.6,2*r,2.7,Math.max(.5,r*2-2),2);
      }
      add(0,76,5,17,1);
      for(const s of [-1,1]){
        add(s*35,0,9,70,7);add(s*35,70,12,style==='minaret'?25:15,1,2);
        if(style==='onion')add(s*35,61,8,12,17,2);
      }break;
    case 'gate':
      arch(18,64);add(0,64,59,9,59,2,0,25);add(0,73,44,8,36,0,0,21);
      for(const s of [-1,1])add(s*21,72,8,14,3);break;
    case 'arch':arch(12,96);add(0,0,24,61,12,1);break;
    case 'needle':case 'antenna':case 'pearl':
      add(0,0,11,78,5);add(0,78,3,29,1,2);
      add(0,65,12,8,29,1);add(0,73,29,5,17,2);
      if(style==='pearl'){add(0,23,14,12,33,2);add(0,35,33,12,14,2)}break;
    case 'obelisk':add(0,0,17,87,11);add(0,87,11,11,1,2);break;
    case 'pyramid':add(0,0,112,75,1,0);add(-64,0,65,41,1,1,16);break;
    case 'terrace':
      for(const x of [-33,0,33])add(x,0,22,72,18,0,0,15);
      add(0,72,112,8,124,2,0,23);break;
    case 'pagoda':
      add(0,0,31,82,12);
      for(let i=0;i<5;i++)add(0,i*15+10,72-i*9,13,24-i*3,2);
      add(0,80,5,21,1,2);break;
    case 'shell':
      add(0,0,114,12,108,1,0,35);
      for(let i=0;i<4;i++) add(i*22-33,12,34,34+(i%3)*13,3,i%2,12-i*7);break;
    case 'lattice':
      for(const s of [-1,1])for(let i=0;i<19;i++){
        const t=1-i/19;
        add(s*28*t*t,5*i,3+9*t,6,3+7*t);
      }
      for(const y of [22,48,82])add(0,y,8+68*(1-y/100)**2,4,9+58*(1-y/100)**2,2);
      add(0,93,3,15,1);break;
    case 'sail':add(0,0,39,99,5,1);add(-9,0,8,86,4);break;
    case 'twins':
      for(const x of [-13,13]){add(x,0,23,87);add(x,87,20,6);add(x,93,2,15,1,2)}break;
    default:
      add(0,0,35,49);add(0,49,26,24);add(0,73,18,15);add(0,88,11,9,5,2);
      if(style==='spire')add(0,97,3,22,1);
  }
  return pieces;
}
