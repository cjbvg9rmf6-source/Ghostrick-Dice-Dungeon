const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},tasks=new Map();let tick=0;
const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:fn=>{tasks.set(++tick,fn);return tick},clearTimeout:id=>tasks.delete(id),confirm:()=>true});
const html=fs.readFileSync('dist/index.html','utf8');vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
const run=code=>vm.runInContext(code,ctx);
run(`
assert.equal(S.rules.doubleDice,true);assert.equal(S.rules.tripleCrest,true);
for(const prefix of ['offline','watch','room']){assert.equal(readRules(prefix).doubleDice,true);$(prefix+'Double').checked=false;assert.equal(readRules(prefix).doubleDice,false);assert.equal(readRules(prefix).tripleCrest,true);$(prefix+'Double').checked=true}
function setup(rules={doubleDice:true,tripleCrest:true},pool=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]){
 matchRules=rules;reset();S.round=2;S.players[0]=player(pool);S.dice=pool.slice(0,3);Math.random=()=>0;render();
}
setup();assert.equal(rollsRemaining(),2);doRoll();assert.equal(S.phase,'summon');assert.equal(rollsRemaining(),1);assert.ok(S.triple);assert.ok($('summonList').innerHTML.includes('レベルアップ召喚'));assert.ok($('tripleNotice').textContent.includes('トリプルクレスト！'));
const first=S.normalOptions[0];$('confirm').onclick();assert.equal(S.players[0].summons,1);assert.equal(S.phase,'roll');assert.equal(S.dice.length,3);assert.ok(!S.dice.includes(first));assert.equal(S.players[0].pool.length,14);
$('skip').onclick();assert.equal(S.phase,'roll');assert.equal(rollsRemaining(),1);assert.equal(S.players[0].summons,1);
doRoll();assert.equal(S.phase,'action');assert.equal(rollsRemaining(),0);assert.equal(S.options.length,0);assert.equal(S.upgradeOptions.length,0);assert.ok(S.triple);assert.equal(S.players[0].summons,1);assert.equal(S.players[0].pool.length,14);assert.ok(!summon(0,S.players[0].pool[0],bestPlace(0)));doRoll();assert.equal(S.players[0].summons,1);
// The second roll may summon when first failed or was skipped; choose an upgrade.
setup();Math.random=()=>.99;doRoll();assert.equal(S.phase,'roll');Math.random=()=>0;doRoll();assert.equal(S.phase,'summon');const up=S.upgradeOptions[0];assert.equal(roster[up].lv,2);$('summonList').onclick({target:{closest:()=>({dataset:{summon:up,upgrade:'true'}})}});$('confirm').onclick();assert.equal(S.phase,'action');assert.equal(S.players[0].summons,1);assert.ok(!S.players[0].pool.includes(up));
setup();doRoll();$('skip').onclick();assert.equal(S.phase,'roll');doRoll();assert.equal(S.phase,'summon');$('confirm').onclick();assert.equal(S.players[0].summons,1);
setup();doRoll();$('confirm').onclick();Math.random=()=>.99;doRoll();assert.equal(S.phase,'action');assert.equal(Object.values(S.players[0].crest).reduce((a,b)=>a+b,0),3);assert.equal(S.players[0].summons,1);beginTurn();assert.equal(turnSummoned(0),false);assert.ok(summon(0,S.players[0].pool[0],bestPlace(0)));
// Item-only deployment also consumes the single shared allowance without spawning a unit.
setup(undefined,[26,0,1,2,3,4,5]);doRoll();assert.ok(S.normalOptions.includes(26));$('confirm').onclick();assert.equal(S.players[0].summons,1);assert.equal(S.units.length,0);assert.ok(S.items.includes(26));doRoll();assert.equal(S.phase,'action');assert.equal(S.players[0].summons,1);assert.equal(S.units.length,0);
// With triples disabled, matching pairs on two rolls still permit only one summon.
setup({doubleDice:true,tripleCrest:false});doRoll();$('confirm').onclick();doRoll();assert.equal(S.phase,'action');assert.equal(S.players[0].summons,1);
// Mixed levels are not a triple; only a matching pair may summon normally.
setup();S.dice=[0,5,10];doRoll();assert.equal(S.phase,'roll');assert.equal(S.triple,false);assert.equal(S.normalOptions.length,0);assert.equal(S.upgradeOptions.length,0);doRoll();assert.equal(S.phase,'action');
setup();S.dice=[0,1,5];doRoll();assert.equal(S.phase,'summon');assert.equal(S.triple,false);assert.equal(S.normalOptions.join(),'0,1');assert.equal(S.upgradeOptions.length,0);
setup();S.dice=[5,6,10];doRoll();assert.equal(S.normalOptions.join(),'5,6');assert.equal(S.triple,false);assert.equal(S.upgradeOptions.length,0);
// Exhaustively verify all 64 ordered level combinations, both seats and both rule settings.
for(const tripleCrest of [false,true]){
 setup({doubleDice:true,tripleCrest});
 for(const p of [0,1]){
  S.players[p]=player(activeRoster.filter(d=>d.kind!=='item').map(d=>d.id));
  for(let a=1;a<=4;a++)for(let b=1;b<=4;b++)for(let c=1;c<=4;c++){
   const levels=[a,b,c], used=new Set();
   const result=levels.map(lv=>{const d=activeRoster.find(d=>d.lv===lv&&d.kind!=='item'&&!used.has(d.id));used.add(d.id);return {lv,id:d.id,type:'summon'}});
   const choice=summonChoices(p,result),triple=tripleCrest&&a===b&&b===c;
   assert.equal(choice.triple,triple);
   assert.equal(choice.opts.join(),result.filter(d=>levels.filter(lv=>lv===d.lv).length>=2).map(d=>d.id).join());
   assert.equal(choice.upgrades.length>0,triple&&a<4);
   assert.ok(choice.upgrades.every(id=>roster[id].lv===a+1&&roster[id].kind!=='item'));
  }
 }
}
setup({doubleDice:false,tripleCrest:true},[0,1,2,3,4,29]);doRoll();assert.ok(S.triple);assert.equal(S.upgradeOptions.length,0);assert.ok($('tripleNotice').textContent.includes('通常召喚のみ'));assert.equal($('summonList').innerHTML.includes('レベルアップ召喚'),false);$('skip').onclick();assert.equal(S.phase,'action');
// Only triple disabled: mixed roll is not summonable, even with three summon crests.
setup({doubleDice:true,tripleCrest:false});S.dice=[0,5,10];doRoll();assert.equal(S.phase,'roll');assert.equal(rollsRemaining(),1);assert.equal(S.triple,false);assert.equal(S.upgradeOptions.length,0);doRoll();assert.equal(S.phase,'action');
// Both disabled: one roll, old same-level rule, no upgrades.
setup({doubleDice:false,tripleCrest:false});doRoll();assert.equal(S.phase,'summon');assert.equal(S.triple,false);assert.equal(S.upgradeOptions.length,0);$('confirm').onclick();assert.equal(S.phase,'action');assert.equal(S.players[0].summons,1);
// Accumulation once per roll; no summon crests stored; partial pool and empty pool.
setup();Math.random=()=>.99;doRoll();const crestTotal=()=>Object.values(S.players[0].crest).reduce((a,b)=>a+b,0);assert.equal(crestTotal(),3);$('skip').onclick();assert.equal(crestTotal(),3);doRoll();assert.equal(crestTotal(),6);assert.equal(S.phase,'action');assert.equal('summon' in S.players[0].crest,false);
setup(undefined,[0,1,2]);doRoll();$('confirm').onclick();assert.equal(S.dice.length,2);doRoll();assert.equal(S.result.length,2);assert.equal(S.triple,false);$('confirm').onclick();assert.equal(S.phase,'action');assert.equal(S.players[0].summons,1);
setup(undefined,[]);doRoll();assert.equal(S.phase,'action');assert.equal(S.result.length,0);
setup();S.board.fill(0);doRoll();assert.equal(S.phase,'roll');doRoll();assert.equal(S.phase,'action');
// CPU can upgrade once only, but finishes both rolls.
setup();S.players[1]=player([0,1,2,3,4,5,6,7,8,9,10]);S.turn=1;S.phase='cpu';beginTurn();difficulty='easy';cpuTurn();assert.equal(S.players[1].summons,1);assert.equal(S.units.filter(u=>u.p===1&&u.lv===2).length,1);assert.equal(S.turn,0);assert.equal(rollsRemaining(),2);
`);
run(`setup();watchDecks=[[0,1,2,3,4,5,6,7,8,9,10],[0,1,2,3,4,5,6,7,8,9,10]];watchLevels=['easy','easy'];launchWatch();watchFast=true;`);
for(let i=0;i<100&&tasks.size&&run("S.turn===0");i++){const [id,fn]=tasks.entries().next().value;tasks.delete(id);fn()}
run("assert.equal(S.turn,1);assert.equal(S.players[0].summons,1);assert.equal(S.units.filter(u=>u.p===0&&u.lv===2).length,1);assert.equal(rollsRemaining(),2);stopWatch()");
console.log('Advanced rules: defaults, independent toggles, both rolls and refill, same-level triples and mixed-level rejection, upgrades/skip/cap, partial and empty dice, crest accounting, CPU and spectate');
