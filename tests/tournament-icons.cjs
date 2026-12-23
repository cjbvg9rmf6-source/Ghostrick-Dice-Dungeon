const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync('dist/index.html','utf8');
(async()=>{
 const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});
 try{for(const [w,h] of [[844,390],[568,320]])for(const lang of ['ja','en','zh-CN']){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:2});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url().startsWith('https://test.invalid/')?(new URL(r.request().url()).pathname==='/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:404})):r.fulfill({status:204}));await p.goto('https://test.invalid/');
 await p.evaluate(lang=>{document.documentElement.lang=lang;$('campaignOpen').onclick();selectTournament(0);if(!startCampaign())throw Error('start failed')},lang);
 await p.locator('#gddTourneyScene').waitFor({state:'visible'});const portrait=p.locator('#tourneyScenePortrait .tourney-dialogue-icon');assert.equal(await portrait.count(),1);assert(await portrait.evaluate(img=>img.complete&&img.naturalWidth>0));assert.equal(await p.locator('#tourneyScenePortrait .model-art').count(),0);assert(await p.locator('#tourneySceneSpeaker').isHidden());assert((await p.locator('#tourneySceneSpeech').innerText()).length>0);if(lang==='ja'&&w===844)await p.screenshot({path:'/tmp/GDD_トーナメント_顔会話版.png'});
 for(let round=0;round<4;round++){
  for(const win of [false,true]){
   const expected=await p.evaluate(win=>{const run=tourneyLive,res=tournamentAdvance(run,win);showTourneyDialogue(run,res.state,res.next);showTourneyRise(run,res.state,res.next);return {total:[...run.rows,res.next].reduce((n,a)=>n+a.length,0),name:tourneyName(TOURNEY_PLAYER),opponent:tourneyName(run.rows.at(-1)[1]),round:run.round}},win);
   const count=await p.locator('#tourneySceneSvg image[data-bracket-avatar]').count();assert.equal(count,expected.total);
   assert.equal(await p.locator('#tourneySceneSvg text').count(),4);assert(await p.locator('#tourneyScenePlayer').isHidden());assert(await p.locator('#tourneySceneMatch').isHidden());assert.equal(await p.locator('#tourneySceneSvg [data-winner-edge]').count(),16>>round>>1);
   const fit=await p.locator('#gddTourneyScene').evaluate(e=>{const r=e.getBoundingClientRect(),b=document.getElementById('tourneySceneNext').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&b.bottom<=innerHeight+1&&e.scrollHeight<=e.clientHeight+1});assert(fit,'overflow '+w+' '+h+' '+lang+' round '+round);
   if(win&&lang==='ja'&&((w===844&&round===0)||(w===568&&round===3))){await p.waitForTimeout(950);await p.screenshot({path:'/tmp/GDD_トーナメント_顔アイコン_'+w+'_round'+round+'.png'})}
  }
  if(round<3)await p.evaluate(()=>{const res=tournamentAdvance(tourneyLive,true);tournamentSave.runs[tourneyLive.id]=res.run;tourneyLive=res.run});
 }
 assert.deepEqual(errors,[]);console.log('PASS',w,h,lang,'8 win/loss bracket scenes, face icon dialogue, no names, no scroll');await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
