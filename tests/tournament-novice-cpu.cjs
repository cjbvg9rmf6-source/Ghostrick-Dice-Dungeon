const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync('dist/index.html','utf8');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});try{
for(const [width,height] of [[844,390],[568,320]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url()==='https://test.invalid/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:204}));await p.goto('https://test.invalid/');
 const checks=await p.evaluate(()=>{
  const data=[];tournamentSave.cups=tournamentAll.map(t=>t.id);
  for(const t of tournamentAll){
   for(let r=0;r<4;r++){
    const run=makeTournamentRun(t.id,presets[0].ids,3,72193+t.id);let next=run;
    for(let i=0;i<r;i++)next=tournamentAdvance(next,true).run;
    tournamentSave.runs[t.id]=next;if(!launchTournamentMatch(t.id))throw Error('launch '+t.id+' round '+r);
    const expected=t.tier===0?'easy':t.tier===2||t.tier===1&&r===3?'hard':'normal';
    if(cpuLevel(1)!==expected)throw Error('CPU difficulty '+t.id+' '+r);
    if(cpuLevel(0)!==(t.tier===0&&r>0?'normal':expected))throw Error('player auto regression');
    if(campaignRollAssist(0)!==(t.tier===0&&r===0)||campaignRollAssist(1)!==(t.tier===2))throw Error('roll assist regression');
    if(t.tier===0){
     const before=candidates(1);const best=Math.min(...before.map(v=>Math.min(...v.c.map(i=>dist(i,masters[0])))));
     const random=Math.random;Math.random=()=>.7;const relaxed=noviceTournamentPlace(1);Math.random=random;
     if(!relaxed||!before.includes(relaxed)&&!before.some(v=>v.a===relaxed.a&&v.s===relaxed.s&&v.r===relaxed.r))throw Error('illegal novice placement');
     const distNow=Math.min(...relaxed.c.map(i=>dist(i,masters[0])));
     if(before.some(v=>{const d=Math.min(...v.c.map(i=>dist(i,masters[0])));return d>=best+2&&d<=best+4})&&distNow<best+2)throw Error('no relaxed placement');
    }
    data.push([t.id,r,expected]);
   }
  }
  return data;
 });
 assert.equal(checks.length,72);assert.deepEqual(errors,[]);console.log(width,height,'PASS 72 actual launches: all 24 novice easy, middle and hard unchanged, player auto unchanged, legal relaxed route, roll-assist unchanged');
 await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
