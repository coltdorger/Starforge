// npm run browser with Vite running on port 5173. Chrome uses an isolated profile.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const before=!!process.env.BASELINE;
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.setDefaultTimeout(25000);
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
 page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});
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
 if(await page.isVisible('#modal [data-a=close]'))await click('#modal [data-a=close]');
 if(await page.isVisible('#unified'))await click('#unified');

 await page.evaluate(async()=>{
   const e=await import('/tests/reference/engine.ts');
   window.engine=e;
   const s=starforge.state;
   Object.assign(s,e.createUnifiedGame(7));
   test.ui.closeModal();test.uiState.newsSeen=99999;starforge.tick(0);
 });
 for(const [width,height] of [[2560,1440],[1366,768]]){
   await page.setViewportSize({width,height});await wait();
   if(!before)await page.evaluate(()=>{
     const [l,r,t]=['#left','#right','#topbar'].map(k=>document.querySelector(k).getBoundingClientRect());
     if(l.right>=r.left||l.top<t.bottom||r.top<t.bottom||Math.max(l.bottom,r.bottom)>innerHeight+1)throw Error('Panel overlap');
     for(const selector of ['.panel p','.tabs button','#topbar .res small','.node-label.mega span']){
       const size=parseFloat(getComputedStyle(document.querySelector(selector)).fontSize);
       const minimum=(selector==='.panel p'?15:13)+(innerWidth>=1800?1:0);
       if(size<minimum)throw Error(selector+' is only '+size+'px');
     }
     for(const img of document.images)if(img.getClientRects().length&&img.complete&&!img.naturalWidth)throw Error('Broken image '+img.src);
   });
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
   const position=()=>page.evaluate(()=>test.view.controls.target.toArray());
   const start=await position();
   await page.keyboard.down('ArrowRight');
   await page.keyboard.down('ArrowUp');
   const tap=await position();
   await page.waitForTimeout(300);
   await page.keyboard.up('ArrowRight');
   await page.keyboard.up('ArrowUp');
   const end=await position();
   assert(end[0]>tap[0]&&tap[0]>start[0]&&end[2]<tap[2]&&tap[2]<start[2]);
   await page.waitForTimeout(150);
   assert((await position()).every((value,i)=>Math.abs(value-end[i])<1e-8));
   await page.keyboard.press('ArrowLeft');
   await page.keyboard.press('ArrowDown');
   const reverse=await position();
   assert(reverse[0]<end[0]&&reverse[2]>end[2]);
   await page.focus('#jump');
   await page.keyboard.press('ArrowUp');
   assert((await position()).every((value,i)=>Math.abs(value-reverse[i])<1e-8));
   await page.locator('#jump').blur();
   await page.keyboard.press('z');
   assert(await page.locator('#access-keys kbd').count()>0);
   await page.keyboard.press('Escape');
   await page.keyboard.press('F1');await wait();
   assert(await page.isVisible('#current-keys'));await click('#modal [data-a=close]');
   for(const [key,side] of [['[','left'],[']','right'],['t','top']]){
     await page.keyboard.press(key);await wait();
     assert(await page.locator('body.fold-'+side).count());
     await click('#fold-'+side);
     assert.equal(await page.locator('body.fold-'+side).count(),0);
   }
   await page.keyboard.press('v');await wait();
   assert(!await page.isVisible('#left'));await page.keyboard.press('v');
   assert(await page.isVisible('#left'));
   for(const mode of ['quantity','quality','balanced']){
     await click('[data-a=policy][data-v='+mode+']');
     assert.equal(await page.evaluate(()=>starforge.state.policy),mode);
   }
   assert.match(await page.locator('.intel').innerText(),/human deaths/i);
   await click('[data-a=commander][data-v=offense]');
   assert(await page.evaluate(()=>starforge.state.commander==='offense'&&test.uiState.speed>0));
   await click('[data-a=speed][data-v="0"]');
   await click('[data-a=city-priority][data-v=eu_lon]');
   assert.equal(await page.evaluate(()=>starforge.state.priorityCity),'eu_lon');
   await click('[data-a=city-priority][data-v=""]');
   await click('[data-a=commander][data-v=manual]');
   page.once('dialog',dialog=>dialog.accept());
   await click('[data-a=print]');
   assert.equal(await page.evaluate(()=>starforge.state.treasury.inflation),4);
   await page.evaluate(()=>{
     const s=starforge.state;Object.assign(s,engine.createUnifiedGame(7));
     s.units=[];engine.spawn(s,'destroyer','eu_lon');engine.spawn(s,'cruise_missile','eu_lon');
     engine.spawn(s,'walker','eu_par');test.focusNode('eu_lon');starforge.tick(0);
   });
   await wait();
   assert.match(await page.locator('.strength').innerText(),/1\s*Missiles/i);
   assert.equal(await page.locator('[data-a=air]').count(),2);
   await click('[data-a=air]');
   await click('.node-label[data-node=eu_par] span');
   await click('[data-a=target]');
   await click('[data-a=launch]');
   assert(await page.evaluate(()=>starforge.state.units.some(u=>u.type==='destroyer'&&u.reloadUntil===36)));
   await page.evaluate(()=>{Object.assign(starforge.state,engine.createUnifiedGame(7));starforge.tick(0)});
   await wait();
   await click('#wide');assert(!await page.isVisible('#left'));await click('#wide');
   const beforePan=await position();
   await page.mouse.move(685,220);await page.mouse.down();await page.mouse.move(730,245,{steps:6});await page.mouse.up();
   assert(Math.abs((await position())[0]-beforePan[0])>1);
   await focus('eu_lon');
   const london=page.locator('.stack[data-node=eu_lon]').first();
   const paris=page.locator('.node-label[data-node=eu_par] span');
   await london.hover();await page.mouse.down();await paris.hover();await wait();
   assert.match(await page.locator('.move-preview').innerText(),/Staying behind.*Destroyer/);
   await page.mouse.up();await wait();
   assert.deepEqual(await page.evaluate(()=>starforge.state.units.filter(u=>u.node==='eu_lon'&&u.move).map(u=>u.type)),['infantry','armored_vehicle','fighter']);
   await page.keyboard.press('Escape');
   await page.evaluate(()=>{Object.assign(starforge.state,engine.createUnifiedGame(7));starforge.tick(0)});
   await wait();
 }

 console.log('first landing',await page.evaluate(async()=>{
   const s=starforge.state,{spawn,orderMove,startResearch,buildFort,queueBuild}=engine;
   const {orderStrike}=await import('/tests/reference/strikes.ts');
   const {recall}=await import('/tests/reference/air.ts');
   const {adoptDoctrine,resolveEvent}=await import('/tests/reference/society.ts');
   const {commission}=await import('/tests/reference/city.ts');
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
 if(!before){await page.evaluate(()=>test.view.focus('eu_ber',88));await wait()}
 await click('[data-a=all]');
 await snap('selection');
 if(!before){
   const center=async selector=>{
     const r=await page.locator(selector).first().boundingBox();assert(r,selector);
     return [r.x+r.width/2,r.y+r.height/2];
   };
   const drag=async(a,b)=>{
     await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(...b,{steps:6});await page.mouse.up();await wait();
   };
   const [x,y]=await center('.stack[data-node=eu_ber]');
   await page.keyboard.press('Escape');await wait();
   assert.equal(await page.evaluate(()=>test.ui.selectedIds(starforge.state).length),0);
   await page.keyboard.down('Shift');
   await drag([x-55,y-35],[x+48,y+26]);
   await page.keyboard.up('Shift');
   assert.equal(await page.evaluate(()=>test.ui.selectedIds(starforge.state).length),4);
   await click('[data-pick=tank]');
   const dest=await center('.node-label[data-node=eu_rom] span');
   await page.mouse.move(...dest);await wait();
   console.log('preview',await page.locator('.move-preview').textContent());
   assert(await page.isVisible('.move-preview'));assert.match(await page.locator('.move-preview').textContent(),/Rome/);
   await drag(await center('[data-pick=tank]'),dest);
   const moved=()=>page.evaluate(()=>starforge.state.units.filter(v=>v.move).map(v=>v.move.path));
   assert.equal((await moved()).length,1);
   await page.keyboard.down('Shift');await page.mouse.click(...await center('.node-label[data-node=eu_par] span'),{button:'right'});await page.keyboard.up('Shift');
   await wait();assert.equal((await moved())[0].at(-1),'eu_par');
   await page.evaluate(()=>{for(const u of starforge.state.units)delete u.move;starforge.tick(0)});
   await click('[data-a=all]');
 }

 const target='.node-label[data-node=eu_rom] span';
 if(await page.locator(target).isVisible())await page.hover(target);
 if(!before){
   const ghost=page.locator('.move-preview');
   console.log('forecast',await ghost.innerText());assert.match(await ghost.innerText(),/Decisive|Favorable|Even|Unfavorable|Hopeless/);
   await click('#options');
   await page.selectOption('[data-stance]','assault');await wait();
   assert(await page.evaluate(()=>starforge.state.units.some(u=>u.stance==='assault')));
   await page.hover(target);await wait();
 }
 await snap('forecast');
 await page.evaluate(()=>{const s=starforge.state;for(const u of s.units)if(u.node==='eu_ber')u.node='eu_rom';starforge.tick(1);test.focusNode('eu_rom')});
 await snap('battle');
 await focus('sz_med');
 if(!before){
   await click('[data-a=all]');
   const coords=await page.evaluate(()=>{
     const v=test.view;
     for(let dy=32;dy>=-80;dy-=8)for(let dx=-42;dx<=76;dx+=6){
       const x=innerWidth/2+dx,y=innerHeight/2+dy;
       if(document.elementFromPoint(x,y)!==v.renderer.domElement)continue;
       const e=new PointerEvent('pointermove',{clientX:x,clientY:y});
       const p=v.waterAt(e,'sz_med');
       if(p&&v.pick(e)==='sz_med')return [x,y];
     }
   });
   assert(coords,'water point');await page.mouse.click(...coords,{button:'right'});await wait();
   const point=await page.evaluate(()=>{
     const s=starforge.state,u=s.units.find(v=>v.type==='cruiser');
     const aim=u.move?.aim;
     if(!aim)return;
     starforge.tick(engine.remainingHours(s,u));
     return [aim,u.position];
   });
   console.log('fleet',point);assert(point);assert.deepEqual(point[0],point[1]);
 }
 await snap('fleet');
 await page.evaluate(()=>{
   const s=starforge.state;
   Object.assign(s,engine.createUnifiedGame(7));s.units=[];s.effects=[];
   const nodes=Object.keys(s.nodes);
   for(let i=0;i<360;i++)engine.spawn(s,i%3?'tank':'walker',nodes[i%nodes.length]);
   test.uiState.picks={};test.uiState.node=null;starforge.tick(0);test.view.focus(null);
 });
 await page.waitForTimeout(5700);await snap('world');
 console.log('fps',await page.evaluate(async()=>{
   const v=test.view;
   const start=performance.now(),frame=v.renderer.info.render.frame;let n=0;
   while(performance.now()-start<5000){
     await new Promise(requestAnimationFrame);
     v.controls.target.x+=.1;v.camera.position.x+=.1;v.dirty=true;n++;
   }
   const seconds=(performance.now()-start)/1000;return {raf:n/seconds,draw:(v.renderer.info.render.frame-frame)/seconds};
 }));
 if(!before){
   await page.evaluate(()=>{
     const s=starforge.state;
     Object.assign(s,engine.createUnifiedGame(7));
     s.units=[];s.policy='manual';s.phase='invasion';s.wavesSent=11;
     s.hour=s.invasionHour+210*24;s.nextWaveHour=s.hour+168;s.nextEventHour=1e6;
     s.orbit.charge=210;
     s.orbit.wrecks=[{node:'eu_kent',tech:'Guidance arrays',hour:4500},{node:'eu_alp',tech:'Shield emitters',hour:6800}];
     s.deaths.military=67450;s.deaths.civilian=52000;
     starforge.tick(1);
   });
   await page.waitForTimeout(850);
   if(process.env.TEMP)await page.screenshot({path:process.env.TEMP+'/starforge-wreck.png'});
   await page.locator('#modal .victory').waitFor({state:'visible'});
   const result=await page.locator('#modal').innerText();
   assert.match(result,/119,450/);
   assert.match(result,/Interstellar drive/i);
   await click('#modal [data-a=close]');
   assert.match(await page.locator('.intel').innerText(),/3\/3 fleets down/i);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
