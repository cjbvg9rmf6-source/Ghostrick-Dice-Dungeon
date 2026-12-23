const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync('dist/index.html','utf8');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});try{
for(const [width,height] of [[844,390],[568,320]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url()==='https://test.invalid/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:204}));await p.goto('https://test.invalid/');
 const checks=await p.evaluate(()=>{
 const expected={0:'ランタン',1:'フロスト',2:'マリー',3:'猫娘',4:'妖精',6:'人形',7:'妖狐',8:'サキュバス',15:'駄天使',17:'マスターアルカード'};
 const out={named:0,generic:0,actual:[]};
 tournamentSave.cups=tournamentAll.map(t=>t.id);
 for(const t of tournamentAll){
 const name=expected[t.id],named=tournamentNamedFinalist(t.id);
 if(name&&roster[named]?.name!==name)throw Error('name '+t.id);
 if(!name&&named!==null)throw Error('generic mapped unexpectedly');
 for(let seed=0;seed<100;seed++){
 let run=makeTournamentRun(t.id,presets[0].ids,3,20261223+seed*37);
 const initial=run.rows[0].slice();if(new Set(initial).size!==16||!validTournamentRun(run,t.id))throw Error('bad initial');
 if(name&&run.finalist!==named)throw Error('wrong named finalist');
 if(!name&&run.finalist!==tourneyCharacters[(t.id*7+5)%tourneyCharacters.length])throw Error('generic changed');
 for(let r=0;r<3;r++){
 if(name&&run.rows.at(-1)[1]===named)throw Error('named appears before final');
 const res=tournamentAdvance(run,true);run=res.run;
 if(!validTournamentRun(run,t.id))throw Error('bad run');
 }
 if(name&&run.rows.at(-1)[1]!==named)throw Error('wrong final '+t.id+' seed '+seed);
 if(name)out.named++;else out.generic++;
 if(seed===0){
 tournamentSave.runs[t.id]=run;if(!launchTournamentMatch(t.id))throw Error('launch '+t.id);
 const finalOpponent=tourneyLive.rows.at(-1)[1],actualName=roster[finalOpponent].name;
 if(name&&actualName!==name)throw Error('actual wrong opponent');
 if(name&&!S.players[1].pool.some(i=>roster[i].name===name))throw Error('opponent missing from deck '+name);
 if(!validDeckComposition(S.players[1].pool)||!withinLevel4Cap(S.players[1].pool,3))throw Error('invalid enemy deck');
 if(name)out.actual.push([t.id,t.name,actualName]);
 }
 }
 }
 // Existing legacy runs still validate and preserve original seeded bracket, even if they have different finalists.
 const legacy=makeTournamentRun(0,presets[0].ids,3,9);const wrong=5;
 const a=legacy.rows[0].indexOf(wrong);if(a>0)legacy.rows[0][a]=legacy.finalist;else legacy.rows[0][15]=wrong;
 legacy.rows[0][15]=wrong;legacy.finalist=wrong;
 if(!validTournamentRun(legacy,0))throw Error('legacy fixture malformed');
 tournamentSave.runs[0]=legacy;if(!launchTournamentMatch(0))throw Error('legacy blocked');
 if(tourneyLive.rows[0][15]!==wrong)throw Error('legacy mutated');
 return out;
 });
 assert.equal(checks.named,1000);assert.equal(checks.generic,800);assert.deepEqual(errors,[]);console.log(width,height,JSON.stringify(checks));
 await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
