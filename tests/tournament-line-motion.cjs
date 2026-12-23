const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync('dist/index.html','utf8');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});try{
for(const [width,height] of [[844,390],[568,320]])for(const reducedMotion of ['no-preference','reduce']){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url()==='https://test.invalid/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:204}));await p.goto('https://test.invalid/');
 await p.evaluate(()=>{$('campaignOpen').onclick();selectTournament(0);if(!startCampaign())throw Error('start failed')});
 const test=async(win,round)=>{
 await p.evaluate(win=>{const run=tourneyLive,res=tournamentAdvance(run,win);showTourneyDialogue(run,res.state,res.next)},win);
 await p.waitForTimeout(350);await p.locator('#tourneySceneNext').tap();await p.locator('#tourneySceneSvg.rise-running').waitFor();
 const motion=()=>p.evaluate(()=>{const edge=$('tourneySceneSvg').querySelector('[data-winner-edge]'),avatar=$('tourneySceneSvg').querySelector('[data-advancing-name]'),e=getComputedStyle(edge);return {length:edge.getTotalLength(),offset:parseFloat(e.strokeDashoffset),avatar:Number(getComputedStyle(avatar).opacity),animation:e.animationName,frame:$('gddTourneyScene').scrollHeight<=$('gddTourneyScene').clientHeight+1}});
 const start=await motion();assert(start.frame);assert(start.length>1);
 if(reducedMotion==='reduce'){assert.equal(start.offset,0);assert.equal(start.avatar,1);console.log(width,height,reducedMotion,round,win,'final frame as requested');await p.waitForTimeout(350);return}
 assert(start.offset>start.length*.92);assert.equal(start.avatar,0);
 if(win&&round===0&&width===568)await p.screenshot({path:'/tmp/gdd-bracketmotion-1223/line-start.png'});
 await p.waitForTimeout(970);const middle=await motion();assert(middle.offset<start.offset*.9&&middle.offset>start.length*.15,JSON.stringify({start,middle}));assert.equal(middle.avatar,0);
 if(win&&round===0&&width===568)await p.screenshot({path:'/tmp/gdd-bracketmotion-1223/line-middle.png'});
 await p.waitForTimeout(1380);const end=await motion();assert.equal(end.offset,0);assert.equal(end.avatar,1);
 if(win&&round===0&&width===568)await p.screenshot({path:'/tmp/gdd-bracketmotion-1223/line-end.png'});
 console.log(width,height,reducedMotion,round,win,'offset',start.offset,middle.offset,end.offset,'avatar',start.avatar,middle.avatar,end.avatar);
 };
 for(let r=0;r<4;r++){
 for(const win of [true,false])await test(win,r);
 if(r<3)await p.evaluate(()=>{const res=tournamentAdvance(tourneyLive,true);tourneyLive=res.run});
 }
 assert.deepEqual(errors,[]);console.log('PASS',width,height,reducedMotion,'4 rounds × win/loss, no overflow');await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
