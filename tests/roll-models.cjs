const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},timers=[];const element=()=>({classList:{toggle(){},add(){},remove(){}},querySelector(){return null}});
const document={createElement:element,getElementById(id){return els[id]??=element()}};
const ctx=vm.createContext({document,console,setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length},clearTimeout(){},confirm:()=>true,assert,timers});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
matchRules={doubleDice:false,tripleCrest:false};

const original=Math.random;
for(const d of activeRoster)for(let i=0;i<6;i++){
 Math.random=()=>(i+.1)/6;
 const result=rollDice(0,[d.id]).result[0];
 assert.equal(result.faceIndex,i);assert.equal(result.type,diceFaces(d.id)[i]);
 const html=rollModel(result,0);assert.equal((html.match(/class="cube-side /g)||[]).length,6);assert.ok(html.includes('side-'+i+' result-side" data-crest="'+result.type+'"'));assert.ok(html.includes('data-result-face="'+i+'"'));
}
reset();Math.random=()=>0;doRoll();assert.equal(rollBusy,true);assert.equal(S.phase,'roll');assert.equal($('rollScene').hidden,false);assert.equal(($('rollTray').innerHTML.match(/class="roll-model"/g)||[]).length,3);
const count=timers.length;doRoll();assert.equal(timers.length,count);timers.at(-2).fn();assert.equal($('rollCaption').textContent,'出目確定！');timers.at(-1).fn();assert.equal(rollBusy,false);assert.equal(S.phase,'summon');assert.equal(S.result.length,3);
reset();doRoll();const completion=timers.at(-1);reset();completion.fn();assert.equal(S.phase,'roll');assert.equal(S.result.length,0);
reset();S.phase='cpu';S.turn=1;cpuTurn();assert.equal($('rollScene').className,'roll-scene enemy');assert.equal(($('rollTray').innerHTML.match(/class="roll-model"/g)||[]).length,3);assert.equal(S.turn,1);
// No DOM geometry is used for deployment in this fixture; omit summon options to finish CPU.
reset();Math.random=()=>.99;S.phase='cpu';S.turn=1;cpuTurn();timers.at(-1).fn();assert.equal(rollBusy,false);assert.equal(S.turn,0);assert.equal(S.phase,'roll');Math.random=original;
console.log('All 90 face outcomes match 3D model; 3 models for PLAYER/CPU; roll lock, result hold and reset cancellation passed');
`,ctx);
