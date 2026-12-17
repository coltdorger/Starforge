// node tests/commander.mjs [first seed] [count] [president|unified] [offense|defense]
import {createServer} from 'vite';
const [start='1',count='10',mode='president',strategy='offense']=process.argv.slice(2);
const vite=await createServer({cacheDir:'node_modules/.campaign',server:{middlewareMode:true,watch:null,hmr:false,ws:false}});
try{
  const {createGame,tick,incomePerDay}=await vite.ssrLoadModule('/src/game/engine.ts');
  let wins=0;
  for(let seed=+start;seed<+start+(+count);seed++){
    const s=createGame(seed,mode);s.commander=strategy;
    while(s.hour<24*220&&s.phase!=='won'&&s.phase!=='lost')tick(s);
    if(s.phase==='won')wins++;
    console.log(seed,s.phase,s.hour,s.wavesSent,s.units.length,s.units.filter(u=>u.faction==='elven').length,s.units.filter(u=>u.type==='cruise_missile').length,s.morale.toFixed(),incomePerDay(s).credits.toFixed(),s.endReason??'timeout');
  }
  console.log(mode,strategy,wins+'/'+count);
}finally{await vite.close()}
