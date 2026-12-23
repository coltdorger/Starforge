// Extract only the existing opening land formations. No legacy runtime in operations.
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try {
  const {createGame}=await server.ssrLoadModule('/tests/reference/engine.ts')
  const {UNITS}=await server.ssrLoadModule('/src/data/units.ts')
  const data={}
  for(const mode of ['unified','president']){
    data[mode]=createGame(1,mode).units.filter(u=>UNITS[u.type].domain==='land')
      .map(u=>({owner:u.command??'Earth',state:u.node,type:u.type}))
  }
  writeFileSync('src/data/ops/opening.json',JSON.stringify(data)+'\n')
} finally { await server.close() }
