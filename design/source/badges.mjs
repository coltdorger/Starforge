import {createCanvas,loadImage} from '@napi-rs/canvas'
import {UNIT_LIST} from '../../src/data/units.ts'
import fs from 'node:fs'
fs.mkdirSync('../../public/units',{recursive:true})
for(const {id} of UNIT_LIST){
 const c=createCanvas(120,84)
 c.getContext('2d').drawImage(await loadImage('node_modules/'+id+'-0.png'),0,0,120,84)
 fs.writeFileSync('../../public/units/'+id+'.webp',c.toBuffer('image/webp',91))
}
