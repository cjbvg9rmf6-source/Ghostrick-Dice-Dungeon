const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let action,focuses=0,html='';
const panel={hidden:true,querySelector(sel){if(sel==='[data-reward-open]'&&html.includes('data-reward-open'))return action;if(sel==='[data-reward-result]'&&html.includes('data-reward-result'))return action;if(sel==='[data-reward-title]'&&html.includes('data-reward-title'))return {focus(){focuses++;}};return null},get innerHTML(){return html},set innerHTML(s){html=s;action={disabled:false,focus(){focuses++;}}}};
const dialog={open:false,showModal(){this.open=true},close(){this.open=false}};
const nodes={rewardPanel:panel,rewardResultDialog:dialog}, storage=new Map(),calls=[];
const ctx=vm.createContext({document:{documentElement:{lang:'zh-CN'},getElementById:id=>nodes[id]??={classList:{toggle(){}}}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},window:{GDDRewardPack:{open:(reward,opt)=>new Promise((resolve,reject)=>calls.push({reward,opt,resolve,reject}))}},assert,console:{log:console.log,warn(){}},setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
const source=fs.readFileSync('dist/index.html','utf8'),blocks=[...source.matchAll(/<script>([\s\S]*?)<\/script>/g)];
for(const m of blocks)new vm.Script(m[1]);
const run=s=>vm.runInContext(s,ctx);
run(blocks[0][1]);
async function tick(){await Promise.resolve();await Promise.resolve();await Promise.resolve();}
function over(){run("reset();rewardEligible=true;S.phase='over';S.winner=1;render()");}
async function test(){
run('Math.random=()=>.9999');over();
const won=run('rewardGranted');assert.equal(run('roster[rewardGranted].rewardBaseId'),67);assert.equal(run('collection.counts[rewardGranted]'),1);
assert.equal(action.textContent,'开启奖励包');
assert(!panel.innerHTML.includes('model-art'));
const stale=action.onclick;stale();stale();
assert.equal(calls.length,1);assert(!panel.innerHTML.includes('data-reward-open'));run('render()');
assert(!panel.innerHTML.includes('data-reward-open'));
const c=calls[0];assert.equal(c.reward.id,won);assert.equal(c.opt.lang,'zh');assert.equal(c.reward.type,'rare-black');
assert.equal(c.reward.model,run('rewardCube(rewardGranted)'));assert.equal(c.reward.strip,run('faceStrip(rewardGranted)'));assert.equal(c.reward.monster,run('directionalModelArt({...roster[rewardGranted],facing:"front"})'));
assert(c.reward.monster.includes('data-model="24"'));assert(c.reward.monster.includes('data-pose="front"'));assert.equal((c.reward.model.match(/class="cube-side/g)||[]).length,6);
c.opt.onReveal();c.resolve();await tick();
assert(focuses>0);assert(!panel.innerHTML.includes('face-strip'));assert(!panel.innerHTML.includes('reward-monster'));assert(!panel.innerHTML.includes('data-reward-open'));
assert.equal(dialog.open,false);assert.equal(action.textContent,'查看开包结果');
assert.equal((panel.innerHTML.match(/<button/g)||[]).length,1);
action.onclick();assert.equal(dialog.open,true);
assert.equal(nodes.rewardResultTitle.textContent,'开包结果');
assert(nodes.rewardResultBody.innerHTML.includes('face-strip'));assert(nodes.rewardResultBody.innerHTML.includes(c.reward.monster));
dialog.close();action.onclick();assert.equal(dialog.open,true);

run('render();render();');stale();assert.equal(calls.length,1);assert(!panel.innerHTML.includes('data-reward-open'));assert.equal(run('collection.counts[rewardGranted]'),1);
over();assert.equal(dialog.open,false);stale();assert.equal(calls.length,1);assert(action.onclick);action.onclick();assert.equal(calls.length,2);calls[1].reject(Error('temporary'));await tick();assert(action.onclick);action.onclick();assert.equal(calls.length,3);
run('reset()');calls[2].resolve();await tick();assert(panel.hidden);
run("onlineSession={code:'FIRST',seat:0};reset();rewardEligible=true;onlineRewardConfirmed=true;S.phase='over';S.winner=0;renderReward();");
action.onclick();const net=calls[3];net.opt.onReveal();net.resolve();await tick();
run("collection=loadCollection();reset();rewardEligible=true;onlineRewardConfirmed=true;S.phase='over';S.winner=0;renderReward();assert.equal(collection.openedPacks['room:FIRST:0'],rewardGranted);");
assert(!panel.innerHTML.includes('data-reward-open'));assert(panel.innerHTML.includes('reward-monster'));assert.equal(run('collection.counts[rewardGranted]'),3);
run("onlineSession={code:'SECOND',seat:0};reset();rewardEligible=true;onlineRewardConfirmed=true;S.phase='over';S.winner=0;renderReward();");
assert(panel.innerHTML.includes('data-reward-open'));
run(`for(const d of roster.filter(d=>['normal','black','rare'].includes(d.kind))){
 const cube=rewardCube(d.id),faces=diceFaces(d.id),model=rewardMonster(d);
 assert.equal((cube.match(/class="cube-side/g)||[]).length,6);
 assert.deepEqual([...cube.matchAll(/data-crest="([^"]+)"/g)].map(m=>m[1]),faces);
 assert(model.includes('data-model="'+(d.baseId??d.id)+'"'));
 assert(model.includes('data-pose="front"'));
}`);
console.log('PASS: actual matching monster and exact cube faces on all reward dice; no reopen after double-click, render, close or online reconnect; next match and reversible error retry.');
}
test().catch(e=>{console.error(e);process.exitCode=1});
