const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const els={},tasks=new Map();let tick=0,elapsed=0;
const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:(fn,ms)=>{tasks.set(++tick,{fn,ms});return tick},clearTimeout:n=>tasks.delete(n),confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
const run=fn=>vm.runInContext(fn,ctx);
const step=()=>{const [id,task]=tasks.entries().next().value??[];if(!task)return false;tasks.delete(id);elapsed+=task.ms??0;task.fn();return true};
const setSpeed=`while(matchSpeed!==target)$('watchSpeed').onclick();`;
function match(target,seed){
 tasks.clear();elapsed=0;
 run(`var seed=${seed},target=${target};Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};watchLevels=['normal','normal'];watchDecks=[presets[2].ids,presets[5].ids];launchWatch();${setSpeed}`);
 for(let max=7000;max&&tasks.size;max--)step();
 assert.ok(run("S.phase==='over'"));
 return {elapsed,state:run("JSON.stringify([S.winner,S.round,S.players,S.units,S.board,S.items])")};
}
for(const seed of [34,57,174]){
 const [a,b,c]=[1,2,4].map(n=>match(n,seed));
 assert.equal(a.state,b.state);assert.equal(a.state,c.state);
 assert.ok(Math.abs(a.elapsed/b.elapsed-2)<.035);
 assert.ok(Math.abs(a.elapsed/c.elapsed-4)<.075);
 console.log('same game state at simulated schedules',seed,a.elapsed,b.elapsed,c.elapsed);
}
// CPU play current speed, local timers, and isolation of actual online play.
run(`stopWatch();reset();$('gameScreen').hidden=false;offlineCpuMatch=true;render();
assert.equal($('cpuSpeed').hidden,false);assert.equal($('cpuSpeed').textContent,'速度：1倍');
$('cpuSpeed').onclick();assert.equal(pace(800),400);assert.equal(fxDuration({kind:'hit'}),625);
$('cpuSpeed').onclick();assert.equal(pace(800),200);assert.equal(fxDuration({kind:'hit'}),313);
onlineSession={seat:0};render();assert.equal($('cpuSpeed').hidden,true);assert.equal(pace(800),800);
onlineSession=null;reset();assert.equal(matchSpeed,1);
watchLevels=['normal','normal'];launchWatch();$('watchPause').onclick();$('watchSpeed').onclick();
assert.equal(watchPaused,true);assert.equal(matchSpeed,2);$('watchPause').onclick();assert.equal(watchPaused,false);stopWatch();`);
