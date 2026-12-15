const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const els={},timers=[];const element=()=>({style:{cssText:''},children:[],classList:{toggle(){},add(){},remove(){}},appendChild(e){this.children.push(e)},remove(){}});
const document={body:element(),createElement:element,getElementById(id){return els[id]??=element()}};
const ctx=vm.createContext({document,console,setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length},clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
ctx.assert=assert;ctx.timers=timers;
vm.runInContext(`
$('board').querySelector=selector=>({getBoundingClientRect(){const i=+selector.match(/\\d+/)[0],[x,y]=xy(i);return {left:x*24,top:y*24,width:23,height:23}}});
function checkTimeline(timeline,v){
 assert.equal(timeline.length,6);assert.equal(timeline[0].delay,540);
 const seen=new Set([v.a]);let frontier=[v.a],depth=0;
 while(frontier.length){
   const actual=timeline.filter(n=>n.delay===DEPLOY_LAND_MS+depth*DEPLOY_STEP_MS);
   assert.deepEqual(Array.from(actual,n=>n.i).sort((a,b)=>a-b),Array.from(frontier).sort((a,b)=>a-b));
   assert.ok(actual.every(n=>n.depth===depth));
   const next=new Set();for(const i of frontier)for(const n of near(i))if(v.c.includes(n)&&!seen.has(n))next.add(n);
   frontier=[...next];frontier.forEach(i=>seen.add(i));depth++;
 }
 assert.equal(seen.size,6);
 assert.ok(timeline.slice(1).every(n=>timeline.find(m=>m.i===n.parent).delay===n.delay-DEPLOY_STEP_MS));
}
for(let s=0;s<shapes.length;s++)for(let r=0;r<4;r++){const a=idx(6,9),v={a,c:coords(a,s,r)};checkTimeline(deploymentTimeline(v),v)}
for(const p of [0,1]){
 reset();const v=bestPlace(p),timeline=deploymentTimeline(v);assert.equal(timeline.length,6);assert.equal(timeline[0].i,v.a);
 assert.equal(new Set(timeline.map(n=>n.i)).size,6);assert.ok(timeline.every((n,j)=>n.parent===null||timeline.slice(0,j).some(m=>m.i===n.parent)));
 checkTimeline(timeline,v);assert.ok(DEPLOY_STEP_MS>DEPLOY_FACE_MS);
 let done=0;animateDeployment(p,0,v,()=>{done++;summon(p,0,v)});assert.equal(deploymentBusy,true);assert.equal(S.players[p].summons,0);
 assert.equal(deployLayer.children[0].className,'deploy-cube');assert.equal(deployLayer.children.length,7);assert.ok(!deployLayer.children.some(e=>e.className==='deploy-emergence'));assert.deepEqual(Array.from(deployLayer.children.slice(1,7),e=>+e.style.cssText.match(/animation-delay:(\\d+)ms/)[1]),Array.from(timeline,n=>n.delay));
 assert.equal(timers.at(-1).ms,timeline.at(-1).delay+DEPLOY_FACE_MS+120);timers.at(-1).fn();assert.equal(done,1);assert.equal(deploymentBusy,false);assert.equal(S.players[p].summons,1);assert.equal(S.board.filter(i=>i===p).length,6);
}
reset();const v=bestPlace(0);let called=false;animateDeployment(0,0,v,()=>called=true);const pending=timers.at(-1);reset();pending.fn();assert.equal(called,false);
console.log('PLAYER / CPU: cube, simultaneous connected frontier at every depth (all 88 shape, mirror and rotation combinations), delayed commit and reset cancellation passed');
`,ctx);
vm.runInContext(`
reset();const replayPlacement=bestPlace(1);for(const i of replayPlacement.c)S.board[i]=1;const boardBefore=JSON.stringify(S.board);let replayFinished=0;
animateDeployment(1,0,replayPlacement,()=>replayFinished++,true);assert.equal(deploymentBusy,true);assert.ok(!deployLayer.children.some(e=>e.className==='deploy-emergence'));timers.at(-1).fn();assert.equal(replayFinished,1);assert.equal(JSON.stringify(S.board),boardBefore);assert.equal(S.units.length,0);
reset();const item=activeRoster.find(d=>d.kind==='item'),ip=bestPlace(0);animateDeployment(0,item.id,ip,()=>{});assert.equal(deployLayer.children.length,7);assert.ok(!deployLayer.children.some(e=>e.className==='deploy-emergence'));timers.at(-1).fn();
console.log('Remote replay unfolds real cells without changing state; item-only cube does not create a monster');
`,ctx);
