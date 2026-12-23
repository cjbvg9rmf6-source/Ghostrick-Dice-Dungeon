const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync('dist/index.html','utf8');
(async()=>{const browser=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});
try{for(const [width,height] of [[844,390],[568,320]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});let errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url().startsWith('https://test.invalid/')?(new URL(r.request().url()).pathname==='/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:404})):r.fulfill({status:204}));
 await p.goto('https://test.invalid/');
 const seen=new Set();
 for(const id of [62,63,64,65,66,67]){
  const variant=await p.evaluate(id=>{const d=roster.find(v=>v?.rewardBaseId===id);return d?.id??id},id);
  for(const n of [id,variant]){
   await p.evaluate(id=>{const d=roster[id];window.doneId=null;window.revealCount=0;window.GDDRewardPack.open({id,name:d.name,type:'rare-black',level:d.lv,faces:diceFaces(id).map(f=>f==='def'?'defense':f),model:rewardCube(id),monster:rewardMonster(d),strip:faceStrip(id)},{onReveal:()=>window.revealCount++}).then(r=>window.doneId=r.id)},n);
   const img=p.locator('.gdd-cutin.has-illustration img');assert.equal(await img.count(),1);
   await img.evaluate(i=>i.decode());const src=await img.getAttribute('src');assert(src.startsWith('data:image/webp;base64,'));
   if(n===id){assert(!seen.has(src));seen.add(src);}
   const expect=await p.evaluate(id=>({name:roster[id].name,model:rewardMonster(roster[id]),faces:faceStrip(id)}),n);
   assert.equal(await p.locator('.gdd-cutin-copy strong').textContent(),expect.name);
   await p.locator('.gdd-pack').tap();
   if(n===id){
    const overlay=p.locator('.gdd-overlay[data-upgrade=burst]');await overlay.waitFor();await p.waitForTimeout(400);
    assert.equal(await img.evaluate(i=>i.naturalWidth>0&&i.naturalHeight>0),true);
    const boxes=await p.evaluate(()=>{let plate=document.querySelector('.gdd-cutin').getBoundingClientRect(),screen={w:innerWidth,h:innerHeight};return{plate:{x:plate.x,y:plate.y,r:plate.right,b:plate.bottom},screen}});
    assert(boxes.plate.x>=-1&&boxes.plate.y>=-1&&boxes.plate.r<=boxes.screen.w+1&&boxes.plate.b<=boxes.screen.h+1);
   }else await p.locator('.gdd-skip').tap();
   await p.locator('.gdd-overlay[data-phase=result]').waitFor();assert.equal(await p.evaluate(()=>window.revealCount),1);
   const actual=await p.locator('.gdd-monster .model-art').getAttribute('data-model'),wanted=await p.evaluate(n=>String(roster[n].baseId??roster[n].id),n);assert.equal(actual,wanted);
   assert.equal(await p.locator('.gdd-faces .die-face').count(),6);
   const rainbow=await p.locator('.gdd-overlay').evaluate(el=>({tier:el.dataset.tier,bg:getComputedStyle(el).backgroundImage,frame:getComputedStyle(el.querySelector('.gdd-scene')).backgroundImage,rect:el.querySelector('.gdd-action').getBoundingClientRect().toJSON(),scroll:el.scrollHeight,visible:el.clientHeight}));
   assert.equal(rainbow.tier,'rare-black');assert(rainbow.bg.includes('conic-gradient'));assert(rainbow.frame.includes('linear-gradient'));
   assert(rainbow.rect.bottom<=height+1 && rainbow.rect.top>=0);assert(rainbow.scroll<=rainbow.visible+1);

   await p.locator('.gdd-action').tap();await p.waitForFunction(n=>window.doneId===n,n);
  }
  console.log('PASS',width,height,id,'canonical and crest variant exact art and actual die result');
 }
 assert.equal(seen.size,6);assert.deepEqual(errors,[]);await p.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
