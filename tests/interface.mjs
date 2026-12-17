// npm run browser with Vite running on port 5173. Chrome uses an isolated profile.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const before=!!process.env.BASELINE;
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.setDefaultTimeout(10000);
 await page.route('**/src/main.ts*',async route=>{
   const r=await route.fetch();
   await route.fulfill({response:r,body:await r.text()+'\nwindow.test={view,uiState,ui,focusNode,sendOrder};'});
 });
 const wait=()=>page.waitForTimeout(550);
 const click=async sel=>{await page.locator(sel).first().click();await wait()};
 const snap=async name=>{await wait();await page.screenshot({path:'design/ui/'+(before?'before':'after')+'-'+name+'.png'})};
 const focus=async id=>{await page.evaluate(id=>test.focusNode(id),id);await wait()};
 await page.goto('http://localhost:5173/');
 await click('#unified');
 await click('#modal [data-a=close]');
 await page.evaluate(async()=>{
   const e=await import('/src/game/engine.ts');
   window.engine=e;
   const s=starforge.state;
   Object.assign(s,e.createUnifiedGame(7));
   test.uiState.newsSeen=99999;starforge.tick(0);
 });
 for(const [width,height] of [[2560,1440],[1366,768]]){
   await page.setViewportSize({width,height});await wait();
   const result=await page.evaluate(()=>{
     const lum=rgb=>rgb.match(/[0-9]+/g).slice(0,3).map(x=>+x/255).reduce((a,x,i)=>a+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4),0);
     const panels=['#left','#right','#topbar'].map(k=>document.querySelector(k));
     return panels.map(el=>{
       const style=getComputedStyle(el);
       if(style.backgroundColor.includes("rgba"))throw Error("Transparent panel "+el.id);
       return [el.id,el.scrollWidth-el.clientWidth,(lum(style.color)+.05)/(lum(style.backgroundColor)+.05)];
     });
   });
   console.log(width,result);
   for(const [,overflow,contrast] of result){assert(overflow<=1);assert(contrast>=4.5)}
 }
 await snap('main');
 if(!before){
   for(const [key,side] of [['[','left'],[']','right'],['t','top']]){
     await page.keyboard.press(key);await wait();
     assert(await page.locator('body.fold-'+side).count());
     await click('#fold-'+side);
     assert.equal(await page.locator('body.fold-'+side).count(),0);
   }
   await page.keyboard.press('v');await wait();
   assert(!await page.isVisible('#left'));await page.keyboard.press('v');
   assert(await page.isVisible('#left'));
 }

 console.log('first landing',await page.evaluate(async()=>{
   const s=starforge.state,{spawn,orderMove,startResearch,buildFort,queueBuild}=engine;
   const {orderStrike}=await import('/src/game/strikes.ts');
   const {recall}=await import('/src/game/air.ts');
   const {adoptDoctrine,resolveEvent}=await import('/src/game/society.ts');
   const {commission}=await import('/src/game/city.ts');
   const one=(type,dest)=>orderMove(s,[spawn(s,type,'eu_ber').id],dest);
   const m=spawn(s,'cruise_missile','eu_ber'),v=spawn(s,'warrior','eu_rom');
   const errors=[one('tank','eu_rom'),one('fighter','eu_par'),one('helicopter','eu_alp'),orderStrike(s,[m.id],v.node,v.id),
     startResearch(s,'fortifications_1'),adoptDoctrine(s,'world_summit'),queueBuild(s,'na_ny','infantry'),commission(s,'eu_lon','lab')];
   const patrol=s.units.find(u=>u.mission?.order==='patrol');if(patrol)errors.push(recall(s,[patrol.id]));
   while(s.hour<=s.invasionHour&&s.phase==='prep'){
     if(s.event)resolveEvent(s,0)||resolveEvent(s,1);
     engine.tick(s);
   }
   const stats=[s.hour,s.wavesSent,s.phase,errors];
   Object.assign(s,engine.createUnifiedGame(7));s.units=[];s.effects=[];s.policy='manual';
   for(const type of ['tank','tank','infantry','artillery'])spawn(s,type,'eu_ber');
   for(const type of ['warrior','walker','skimmer'])spawn(s,type,'eu_rom');
   s.nodes.eu_rom.owner='elven';spawn(s,'cruiser','sz_med');
   test.focusNode('eu_ber');starforge.tick(0);return stats;
 }));
 await wait();
 await click('[data-a=all]');
 await snap('selection');
 const target='.node-label[data-node=eu_rom] span';
 if(await page.locator(target).isVisible())await page.hover(target);
 await snap('forecast');
 await page.evaluate(()=>{const s=starforge.state;for(const u of s.units)if(u.node==='eu_ber')u.node='eu_rom';starforge.tick(1);test.focusNode('eu_rom')});
 await snap('battle');
 await focus('sz_med');
 await snap('fleet');
 await page.evaluate(()=>{
   const s=starforge.state;
   Object.assign(s,engine.createUnifiedGame(7));s.units=[];s.effects=[];
   const nodes=Object.keys(s.nodes);
   for(let i=0;i<360;i++)engine.spawn(s,i%3?'tank':'walker',nodes[i%nodes.length]);
   test.uiState.picks={};test.uiState.node=null;starforge.tick(0);test.view.focus(null);
 });
 await snap('world');
 console.log('fps',await page.evaluate(async()=>{
   const v=test.view;
   const start=performance.now();let n=0;
   while(performance.now()-start<5000){
     await new Promise(requestAnimationFrame);
     v.controls.target.x+=.1;v.camera.position.x+=.1;v.dirty=true;n++;
   }
   return n*1000/(performance.now()-start);
 }));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
