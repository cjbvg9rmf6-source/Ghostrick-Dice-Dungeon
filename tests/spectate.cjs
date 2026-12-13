const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},tasks=new Map();let tick=0;
const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},window:{},localStorage:{getItem:()=>null},console,assert,setTimeout:fn=>{tasks.set(++tick,fn);return tick},clearTimeout:id=>tasks.delete(id),confirm:()=>true});
const html=fs.readFileSync('dist/index.html','utf8');vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
const run=code=>vm.runInContext(code,ctx);
const step=()=>{const [id,fn]=tasks.entries().next().value??[];if(!fn)return false;tasks.delete(id);fn();return true};
run(`
var rng=42;Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};$('titleStart').onclick();$('spectate').onclick();assert.equal($('watchSetup').hidden,false);assert.equal($('watchDeck0').value,'random');assert.equal($('watchDeck1').value,'random');$('watchDeck0').value='0';$('watchDeck1').value='2';
$('watchLevel0').value='hard';$('watchLevel1').value='easy';$('watchStart').onclick();
assert.equal(watching,true);assert.equal(S.phase,'cpu');assert.equal(S.players[0].pool.map(id=>roster[id].baseId??id).join(),presets[0].ids.join());assert.equal(S.players[1].pool.map(id=>roster[id].baseId??id).join(),presets[2].ids.map(id=>roster[id].baseId??id).join());assert.equal($('watchPanel').hidden,false);assert.equal($('rollPanel').hidden,true);assert.equal($('watchStock').hidden,false);assert.equal($('playerName').textContent,'CPU A');
$('watchPause').onclick();assert.equal(watchPaused,true);assert.equal($('watchPause').textContent,'再開');assert.equal(S.round,1);
`);
assert.equal(tasks.size,0);run("$('watchPause').onclick()");assert.equal(tasks.size,1);
for(let i=0;i<15;i++)assert.ok(step());
run("assert.equal(watchPaused,false);$('watchSpeed').onclick();assert.equal(matchSpeed,2);assert.equal($('watchSpeed').textContent,'速度：2倍');");
let spins=0;while(tasks.size&&spins++<10000)step();
run("assert.equal(S.phase,'over');assert.ok(S.winner!==null||watchDraw);assert.ok(S.players.every(p=>p.summons>0));assert.ok(S.log.some(t=>t.includes('CPU A'))&&S.log.some(t=>t.includes('CPU B')));assert.equal($('watchAgain').hidden,false)");
let results=[];
for(let seed=1;seed<=8;seed++){
 run(`var rng=${seed};Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};watchLevels=['normal','normal'];watchDecks=[presets[0].ids,presets[0].ids];launchWatch();watchFast=true;`);
 for(let i=0;tasks.size&&i<10000;i++)step();
 let stats=run("({over:S.phase==='over',winner:S.winner,draw:watchDraw,round:S.round,summons:S.players.map(p=>p.summons),hp:S.players.map(p=>p.hp)})");
 assert.ok(stats.over);assert.ok(stats.summons.every(x=>x>0));assert.ok(stats.winner!==null||stats.draw);results.push(stats);
}
// Exercise real auto play with the added black/item deck, and inspect board state during each step.
run("rng=19;watchPresetFlags=[false,false];watchDecks=Array.from({length:2},()=>[36,37,38,39,40,54,55,61,62,26,28,30,31,32,33]);watchLevels=['hard','hard'];launchWatch();watchFast=true;");
let specialSeen=false,itemSeen=false;
for(let i=0;tasks.size&&i<10000;i++){step();specialSeen||=run("S.units.some(u=>u.kind==='black'||u.kind==='rare')");itemSeen||=run("S.items.some(v=>v!==null)")}
assert.ok(run("S.phase==='over'"));assert.ok(specialSeen);assert.ok(itemSeen);
run("$('watchAgain').onclick();clearTimeout(watchTimer);watchTimer=null;S.round=100;S.turn=1;watchEnd(1);assert.equal(watchDraw,true);assert.equal($('status').textContent,'引き分け');assert.equal($('watchAgain').hidden,false);$('watchAgain').onclick();assert.equal(S.round,1);assert.equal(S.players[0].hp,3);assert.equal(S.players[1].hp,3);returnToMenu();assert.equal(watching,false);assert.equal($('modeScreen').hidden,false)");
assert.equal(tasks.size,0);
console.log('Spectator complete; controls, both CPUs, match cap, replay and cancellation:',JSON.stringify(results));
