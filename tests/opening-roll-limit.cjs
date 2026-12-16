const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},tasks=new Map();let tick=0;
const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:fn=>{tasks.set(++tick,fn);return tick},clearTimeout:id=>tasks.delete(id),confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
const run=code=>vm.runInContext(code,ctx);
run(`
matchRules={doubleDice:true,tripleCrest:true};
reset();Math.random=()=>.99;assert.equal(ruleLimit(),1);render();assert.ok($('rollRemaining').textContent.includes('残りロール 1/1'));
doRoll();assert.equal(S.phase,'action');assert.equal(S.rollsUsed,1);const total=()=>Object.values(S.players[0].crest).reduce((a,b)=>a+b,0);assert.equal(total(),3);doRoll();assert.equal(total(),3);
reset();Math.random=()=>0;doRoll();assert.equal(S.phase,'summon');$('confirm').onclick();assert.equal(S.phase,'action');assert.equal(S.rollsUsed,1);assert.equal(S.players[0].summons,1);
reset();Math.random=()=>0;doRoll();$('skip').onclick();assert.equal(S.phase,'action');
for(const seat of [null,0,1]){
 reset();onlineSession=seat===null?null:{seat,code:'TEST',token:'test',rev:1};
 for(const round of [1,2,3])for(const turn of [0,1])for(const doubleDice of [true,false])for(const openingRolls of [undefined,1,2]){
  S.round=round;S.turn=turn;S.rules.doubleDice=doubleDice;S.rules.openingRolls=openingRolls;beginTurn();
  assert.equal(ruleLimit(),doubleDice&&(openingRolls===2||!(round===1&&turn===(seat===1?1:0)))?2:1);
 }
}
onlineSession=null;
const actual=rollDice,trace=[];rollDice=(p,ids)=>{trace.push([S.round,p]);return actual(p,ids)};
watchDecks=[presets[0].ids,presets[0].ids];watchLevels=['easy','easy'];launchWatch();watchFast=true;Math.random=()=>.99;
`);
for(let i=0;i<200&&tasks.size&&run('trace.length<5');i++){const [id,fn]=tasks.entries().next().value;tasks.delete(id);fn()}
run(`assert.equal(JSON.stringify(trace),JSON.stringify([[1,0],[1,1],[1,1],[2,0],[2,0]]));stopWatch();console.log('Opening single roll, summon/skip, manual second roll denied, online host and guest perspective, all rules and actual spectator trace validated.');`);

run(`
matchRules={doubleDice:true,tripleCrest:true,openingRolls:2};
reset();Math.random=()=>.99;doRoll();assert.equal(S.phase,'roll');assert.equal(rollsRemaining(),1);doRoll();assert.equal(S.phase,'action');assert.equal(S.rollsUsed,2);
reset();Math.random=()=>0;doRoll();assert.equal(S.phase,'summon');$('confirm').onclick();assert.equal(S.phase,'roll');doRoll();assert.equal(S.phase,'action');assert.equal(S.players[0].summons,1);
trace.length=0;
launchWatch();watchFast=true;Math.random=()=>.99;
`);
for(let i=0;i<200&&tasks.size&&run('trace.length<6');i++){const [id,fn]=tasks.entries().next().value;tasks.delete(id);fn()}
run(`assert.deepEqual(JSON.stringify(trace),JSON.stringify([[1,0],[1,0],[1,1],[1,1],[2,0],[2,0]]));stopWatch();console.log('Optional two-roll opening, one-summon limit and spectator trace passed.');`);
