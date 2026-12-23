const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync('dist/index.html','utf8');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});try{
for(const [w,h] of [[844,390],[568,320]])for(const mode of ['cpu','tournament','online-mock','champion-first','champion-repeat']){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true,reducedMotion:'reduce'});let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url().startsWith('https://test.invalid/')?(new URL(r.request().url()).pathname==='/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:404})):r.fulfill({status:204}));await p.goto('https://test.invalid/');
 const scenario=await p.evaluate(mode=>{
  $('campaignOpen').onclick();selectTournament(0);if(!startCampaign())throw Error('start failed');nextTourneyScene();
  S.phase='over';S.winner=0;rewardEligible=true;rewardGranted=null;rewardPackState='ready';onlineRewardConfirmed=true;
  if(mode==='cpu'||mode==='online-mock'){tourneyLive=null;campaignBattle=null;if(mode==='online-mock')onlineSession={code:'QA-'+Math.random(),seat:0}}
  if(mode.startsWith('champion')){tourneyBonusPackKey=mode==='champion-first'?'tour:champion:0':'tour:champion:repeat:test';ensureTournamentBonus(tourneyBonusPackKey);renderTournamentBonus();return {id:collection.claims[tourneyBonusPackKey],key:tourneyBonusPackKey,bonus:true}}
  renderReward();return {id:rewardGranted,key:onlineSession?'room:'+onlineSession.code+':'+onlineSession.seat:tourneyLive?tournamentMatchKey(tourneyLive):null,bonus:false}
 },mode);
 const sel=scenario.bonus?'#tourneyBonusPanel':'#rewardPanel',open=scenario.bonus?'[data-tourney-open]':'[data-reward-open]',result=scenario.bonus?'[data-tourney-result]':'[data-reward-result]';
 const panel=p.locator(sel);await panel.locator(open).waitFor({state:'visible'});
 const before=await panel.evaluate(e=>e.getBoundingClientRect().height);const count=await p.evaluate(id=>collection.counts[id],scenario.id);
 await panel.locator(open).tap();await p.locator('.gdd-overlay').waitFor({state:'visible'});
 const pack=p.locator('.gdd-pack');if(await pack.count())await pack.tap();
 await p.locator('.gdd-overlay[data-phase=result]').waitFor({state:'visible'});await p.locator('.gdd-action').tap();
 await panel.locator(result).waitFor({state:'visible'});assert.equal(await panel.locator('.reward-monster,.model-art,.crest-symbol').count(),0);assert((await panel.evaluate(e=>e.getBoundingClientRect().height))<=before+2,'panel expanded');
 if(scenario.key)assert.equal(await p.evaluate(k=>collection.openedPacks[k],scenario.key),scenario.id);
 assert.equal(await p.evaluate(id=>collection.counts[id],scenario.id),count,'must not duplicate reward');
 await panel.locator(result).tap();await p.locator('#rewardResultDialog').waitFor({state:'visible'});assert.equal(await panel.locator('.model-art,.crest-symbol').count(),0);assert((await p.locator('#rewardResultBody').innerText()).includes('Lv'));
 if(mode==='tournament'&&w===844)await p.screenshot({path:'/tmp/GDD_大会_開封結果ポップアップ.png'});
 await p.locator('#rewardResultClose').tap();await p.locator('#rewardResultDialog').waitFor({state:'hidden'});assert.equal(await panel.locator(result).count(),1);assert.equal(await panel.locator('.reward-monster,.model-art,.crest-symbol').count(),0);
 if(mode==='tournament'&&w===844)await p.screenshot({path:'/tmp/GDD_大会_開封結果ボタン.png'});
 if(scenario.key){await p.evaluate(bonus=>bonus?renderTournamentBonus():renderReward(),scenario.bonus);assert.equal(await panel.locator(result).count(),1)}
 assert.deepEqual(errors,[]);console.log('PASS',w,h,mode,'real opening → result button → dialog → same panel, no duplicate');
 await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
