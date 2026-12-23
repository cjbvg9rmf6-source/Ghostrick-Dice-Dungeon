const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync('dist/index.html','utf8');
(async()=>{const browser=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});
try{for(const [width,height] of [[844,390],[568,320]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});let errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url().startsWith('https://test.invalid/')?(new URL(r.request().url()).pathname==='/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:404})):r.fulfill({status:204}));
 await p.goto('https://test.invalid/');
 async function open(id){
  await p.evaluate(id=>{const d=roster[id];window.reveals=0;window.revealedId=null;window.GDDRewardPack.open({id,name:d.name,type:d.kind==='rare'?'rare-black':d.kind==='black'?'black':'white',level:d.lv,faces:diceFaces(id).map(f=>f==='def'?'defense':f),model:rewardCube(id),monster:rewardMonster(d),strip:faceStrip(id)},{onReveal:()=>window.reveals++}).then(r=>window.revealedId=r.id)},id);
 }
 async function state(){return p.locator('.gdd-overlay').evaluate(e=>({tier:e.dataset.tier,phase:e.dataset.phase,upgrade:e.dataset.upgrade??null,sparks:e.querySelector('.gdd-sparks').children.length,cutin:getComputedStyle(e.querySelector('.gdd-cutin')).display,glow:e.style.getPropertyValue('--glow'),cube:getComputedStyle(e.querySelector('.gdd-cube-launch')).visibility,burst:getComputedStyle(e.querySelector('.gdd-upgrade-burst')).display,blank:getComputedStyle(e.querySelector('.gdd-cube-launch .crest-symbol')).visibility,cz:getComputedStyle(e.querySelector('.gdd-cube-launch')).zIndex}));}
 async function done(id){await p.locator('.gdd-overlay[data-phase=result]').waitFor();assert.equal(await p.evaluate(()=>window.reveals),1);assert.equal((await state()).tier,id===67?'rare-black':id===49?'black':'white');await p.locator('.gdd-action').tap();await p.waitForFunction(id=>window.revealedId===id,id);}
 // The first three screens must be identical in rarity indicator to black; only rare reveals later.
 for(const id of [0,49,67]){
  await open(id);const ready=await state();assert.equal(ready.tier,id===0?'white':'black');assert.equal(ready.sparks,id===0?8:16);assert.equal(ready.cutin,'none');
  await p.locator('.gdd-pack').tap();
  if(id===67){
   await p.waitForTimeout(450);const pre=await state();assert.equal(pre.tier,'black');assert.equal(pre.sparks,16);assert.equal(pre.cutin,'none');assert.equal(pre.cube,'visible');assert.equal(pre.blank,'hidden');assert.equal(pre.glow,'#ffd16b');
   if(width===844)await p.screenshot({path:'/tmp/gdd-pack-upgrade-1223/rare-gold.png'});
   await p.locator('.gdd-overlay[data-upgrade=cutin]').waitFor();const before=await state();assert.equal(before.tier,'black');assert.equal(before.cutin,'flex');assert.equal(before.blank,'hidden');assert.equal(before.cz,'8');assert.equal(before.burst,'none');if(width===844){await p.waitForTimeout(450);await p.screenshot({path:'/tmp/gdd-pack-upgrade-1223/rare-cutin-blank.png'});}await p.locator('.gdd-overlay[data-upgrade=burst]').waitFor();const hit=await state();assert.equal(hit.tier,'rare-black');assert.equal(hit.sparks,26);assert.equal(hit.cutin,'flex');assert.equal(hit.burst,'block');assert.equal(hit.blank,'visible');
   if(width===844){await p.waitForTimeout(170);await p.screenshot({path:'/tmp/gdd-pack-upgrade-1223/rare-burst.png'});await p.waitForTimeout(400);await p.screenshot({path:'/tmp/gdd-pack-upgrade-1223/rare-cutin.png'});}
  }else{assert.equal((await state()).upgrade,null);}
  await done(id);
 }
 for(const id of [67]){await open(id);await p.locator('.gdd-pack').tap();await p.locator('.gdd-skip').tap();await done(id);await p.waitForTimeout(1000);assert.equal(await p.locator('.gdd-overlay').count(),0);}
 await p.emulateMedia({reducedMotion:'reduce'});await open(67);await p.locator('.gdd-pack').tap();await done(67);assert.deepEqual(errors,[]);console.log('PASS '+width+'x'+height+' white / black / rare fake-gold→burst→cutin→actual result / skip / reduced motion');await p.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
