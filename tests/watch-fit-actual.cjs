const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync(process.argv[2]||'dist/index.html','utf8'),prefix=process.argv[3]||'new';
const sizes=[[375,667],[568,320]];
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});try{
for(const [w,h] of sizes)for(const lang of ['ja']){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});const errors=[];p.on('pageerror',e=>errors.push(e.message)); await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url()==='https://test.invalid/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:204}));await p.goto('https://test.invalid/');await p.locator('#gdd-locale select').selectOption(lang);await p.waitForFunction(l=>document.documentElement.lang===l,lang);
 await p.locator('#titleStart').tap();await p.locator('#spectate').tap();await p.locator('#watchStart').tap();await p.locator('#watchPause').tap(); 
 const measure=()=>p.evaluate(()=>{let e=id=>document.getElementById(id),r=s=>s.getBoundingClientRect(),vis=x=>x&&r(x).width&&r(x).height&&getComputedStyle(x).display!=='none';let overflow=[];
 for(const row of document.querySelectorAll('.watch-stock-row')){let crests=[...row.querySelectorAll('.crest')].map(x=>r(x));if(crests.some(c=>Math.abs(c.top-crests[0].top)>2))overflow.push('stock-wrap');for(const crest of row.querySelectorAll('.crest'))if(crest.scrollWidth>crest.clientWidth+1)overflow.push('crest-clipped')}
 for(const id of ['watchEvent','watchDetail','hint','watchPause','watchSpeed','watchAgain','watchStock','opponentName','playerName','status','hp0','hp1']){let x=e(id);if(!vis(x))continue;let a=r(x);if(a.bottom>innerHeight+1||a.right>innerWidth+1||a.top<0||a.left<0)overflow.push(id+'-viewport');if(['opponentName','playerName','hp0','hp1'].includes(id)){let score=r(x.closest('.score'));if(a.top<score.top-.5||a.bottom>score.bottom+.5||a.left<score.left-.5||a.right>score.right+.5)overflow.push(id+'-score');}}
 let event=e('watchEvent'),dock=document.querySelector('.watch-controls'),control=e('control'),detail=e('watchDetail');
 if (vis(event)&&r(event).bottom>r(dock).top+1)overflow.push('event-over-dock');if(vis(detail)&&r(detail).bottom>r(dock).top+1)overflow.push('detail-over-dock');
 return{overflow:[...new Set(overflow)],round:S.round,phase:S.phase,units:S.units.length,event:event.textContent,stockH:r(e('watchStock')).height,controlH:r(control).height,dockY:r(dock).top,detailH:r(detail).height,boardH:r(e('board')).height}
 });
 const paused=await measure();
 await p.clock.install(); await p.locator('#watchPause').tap();await p.locator('#watchSpeed').tap(); await p.locator('#watchSpeed').tap(); 
 // Actual scheduled auto CPU turns, including real seeded roll and summon. Use virtual time to avoid long wall time.
 await p.evaluate(()=>{Math.random=(()=>{let x=22;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)})();watchFast=true;});
 const ongoing=[];for(let k=0;k<2;k++){await p.clock.runFor(2000); const m=await measure();ongoing.push(m);if(m.phase==='over')break}
 await p.evaluate(()=>{watchPaused=true;clearTimeout(watchTimer);watchTimer=null;const u=S.units.find(x=>x.hp>0);if(u)S.selected=u.uid;render()});const detail=await measure(); console.log("BOX",JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll("#control > *, #watchPanel > *")].filter(x=>x.getBoundingClientRect().height).map(x=>({id:x.id||x.className,r:x.getBoundingClientRect().toJSON(),display:getComputedStyle(x).display,flex:getComputedStyle(x).flex,position:getComputedStyle(x).position,padding:getComputedStyle(x).padding,margin:getComputedStyle(x).margin})))));
 if(w===568&&h===320&&lang==='ja')await p.screenshot({path:(process.env.GDD_QA_DIR||'/tmp')+'/'+prefix+'-land.png'});if(w===390&&h===844&&lang==='ja')await p.screenshot({path:(process.env.GDD_QA_DIR||'/tmp')+'/'+prefix+'-port.png'});
 await p.evaluate(()=>{S.round=100;S.turn=1;watchEnd(1)});const over=await measure(); console.log("OVERBOX",JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll("#control > *, #watchPanel > *")].filter(x=>x.getBoundingClientRect().height).map(x=>({id:x.id||x.className,r:x.getBoundingClientRect().toJSON(),display:getComputedStyle(x).display,flex:getComputedStyle(x).flex,position:getComputedStyle(x).position,padding:getComputedStyle(x).padding,margin:getComputedStyle(x).margin})))));if(await p.locator('#watchAgain').isVisible()){await p.locator('#watchAgain').tap()}
 const restored=await measure();console.log(JSON.stringify({prefix,w,h,lang,paused,ongoing,detail,over,restored,errors}));await p.close()
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
