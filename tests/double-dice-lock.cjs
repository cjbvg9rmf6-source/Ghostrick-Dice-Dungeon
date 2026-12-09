const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},tasks=new Map();let tick=0;
const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:fn=>{tasks.set(++tick,fn);return tick},clearTimeout:id=>tasks.delete(id),confirm:()=>true});
const html=fs.readFileSync('dist/index.html','utf8');
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
const run=code=>vm.runInContext(code,ctx);
run(`
const pool=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14];
const firstDice=[2,0,1];
function setup(triple=false){matchRules={doubleDice:true,tripleCrest:triple};reset();S.round=2;S.players[0]=player(pool);S.players[1]=player(pool);S.dice=[...firstDice];Math.random=()=>.99}
const equalIds=(a,b)=>assert.equal(a.join(','),b.join(','));
setup();openDice(0);assert.ok(draftDice);doRoll();assert.equal(S.phase,'roll');assert.equal(draftDice,null);assert.equal($('diceDialog').hidden,true);assert.equal($('editDice').disabled,true);
equalIds(S.dice,firstDice);assert.equal(S.result.map(d=>d.id).join(','),firstDice.join(','));
openDice(0);assert.equal(draftDice,null);
// Even if a stale dialog event occurs, selection is protected.
draftDice=[5,6,7];chooseDie(8);$('lowDice').onclick();commitDice();equalIds(S.dice,firstDice);assert.equal(draftDice.join(','),'5,6,7');
doRoll();equalIds(S.result.map(d=>d.id),firstDice);assert.equal(S.phase,'action');
beginTurn();S.phase='roll';openDice();assert.ok(draftDice);assert.equal($('editDice').disabled,false);
setup();Math.random=()=>0;doRoll();assert.equal(S.phase,'summon');$('skip').onclick();equalIds(S.dice,firstDice);doRoll();equalIds(S.result.map(d=>d.id),firstDice);
setup();Math.random=()=>0;doRoll();assert.equal(S.phase,'summon');const used=S.summon;$('confirm').onclick();assert.equal(S.players[0].summons,1);equalIds(S.dice,[...firstDice.filter(id=>id!==used),3]);doRoll();equalIds(S.result.map(d=>d.id),[...firstDice.filter(id=>id!==used),3]);assert.equal(S.players[0].summons,1);
setup(true);Math.random=()=>0;doRoll();const up=S.upgradeOptions[0];assert.ok(!firstDice.includes(up));$('summonList').onclick({target:{closest:()=>({dataset:{summon:up,upgrade:'true'}})}});$('confirm').onclick();equalIds(S.dice,firstDice);doRoll();equalIds(S.result.map(d=>d.id),firstDice);
setup();S.players[0]=player(firstDice);Math.random=()=>0;doRoll();const consumed=S.summon;$('confirm').onclick();equalIds(S.dice,firstDice.filter(id=>id!==consumed));doRoll();assert.equal(S.result.length,2);
// Record actual CPU roll IDs; the chooser would return a different set if called twice.
const actualRoll=rollDice,actualChooser=chooseCpuDice,rollTrace=[];
let chooses=0;
chooseCpuDice=()=>++chooses===1?[2,0,1]:[7,8,9];
rollDice=(p,ids)=>{rollTrace.push([p,[...ids]]);return actualRoll(p,ids)};
setup();S.turn=1;S.phase='cpu';beginTurn();cpuTurn();assert.equal(chooses,1);assert.equal(rollTrace.length,2);equalIds(rollTrace[0][1],firstDice);equalIds(rollTrace[1][1],firstDice);
setup();chooses=0;rollTrace.length=0;Math.random=()=>0;S.turn=1;S.phase='cpu';beginTurn();cpuTurn();assert.equal(chooses,1);assert.equal(rollTrace.length,2);
const cpuUsed=firstDice.find(id=>!S.players[1].pool.includes(id));assert.ok(cpuUsed!==undefined);equalIds(rollTrace[1][1],[...firstDice.filter(id=>id!==cpuUsed),3]);
setup();chooses=0;rollTrace.length=0;watchDecks=[pool,pool];watchLevels=['easy','easy'];launchWatch();S.round=2;watchFast=true;Math.random=()=>.99;
`);
for(let i=0;i<150&&tasks.size&&run("rollTrace.length<2");i++){const [id,fn]=tasks.entries().next().value;tasks.delete(id);fn()}
run(`assert.equal(chooses,1);assert.equal(rollTrace.length,2);equalIds(rollTrace[0][1],firstDice);equalIds(rollTrace[1][1],firstDice);stopWatch();console.log('Double dice: player locked after first roll, skip, normal refill, external upgrade, partial pool, CPU and full-auto keep same dice, unlock next turn.');`);
