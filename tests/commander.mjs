// node tests/commander.mjs [first seed] [count] [president|unified] [offense|defense] [balanced|quantity|quality]
import {createServer} from 'vite';
const [start='1',count='10',mode='president',strategy='offense']=process.argv.slice(2);
const vite=await createServer({cacheDir:'node_modules/.campaign',server:{middlewareMode:true,watch:null,hmr:false,ws:false}});
try{
  const {createGame,tick,incomePerDay}=await vite.ssrLoadModule('/tests/reference/engine.ts');
  let wins=0;
  for(let seed=+start;seed<+start+(+count);seed++){
    const s=createGame(seed,mode);s.commander=strategy;
    if(process.argv[6])s.policy=process.argv[6];
    while(s.hour<24*850&&s.phase!=='won'&&s.phase!=='lost')tick(s);
    if(s.phase==='won')wins++;
    console.log(seed,s.phase,s.hour,s.wavesSent,s.units.length,s.units.filter(u=>u.faction==='elven').length,s.units.filter(u=>u.type==='cruise_missile').length,s.morale.toFixed(),incomePerDay(s).credits.toFixed(),s.deaths.military,s.deaths.civilian,s.endReason??'timeout');
  }
  console.log(mode,strategy,process.argv[6]??'balanced',wins+'/'+count);
}finally{await vite.close()}
