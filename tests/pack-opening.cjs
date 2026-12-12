const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const panel={hidden:true,querySelector:()=>action}, action={focus(){}}, calls=[];
const nodes={rewardPanel:panel}, storage=new Map();
const ctx=vm.createContext({document:{documentElement:{lang:'zh-CN'},getElementById:id=>nodes[id]??={classList:{toggle(){}}}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},window:{GDDRewardPack:{open:(reward,opt)=>{calls.push({reward,opt});return Promise.resolve(reward);}}},assert,console,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
const html=fs.readFileSync('dist/index.html','utf8'), blocks=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
for(const m of blocks)new vm.Script(m[1]);
const run=s=>vm.runInContext(s,ctx);
run(blocks[0][1]);
run(`Math.random=()=>.9999;reset();rewardEligible=true;S.phase='over';S.winner=1; render(); assert.equal(collection.counts[67],1); assert(!\$('rewardPanel').innerHTML.includes('face-strip'));`);
assert.equal(action.textContent,'开启奖励包');
action.onclick();assert.equal(calls.length,1);assert.equal(calls[0].reward.faces.length,6);assert.equal(calls[0].opt.lang,'zh');assert.equal(calls[0].reward.type,'rare-black');assert.equal(calls[0].reward.id,67);const actual=run('rollModel({id:67,lv:roster[67].lv,type:diceFaces(67)[0],faceIndex:0},0,false)');assert.equal(calls[0].reward.model,actual);assert.equal((actual.match(/class="cube-side/g)||[]).length,6);assert.equal(calls[0].reward.strip,run('faceStrip(67)'));assert.equal(calls[0].reward.isNew,true);
Promise.resolve().then(()=>{run("assert(\$('rewardPanel').innerHTML.includes('face-strip'));assert.equal(collection.counts[67],1);render();assert.equal(collection.counts[67],1);reset();assert(\$('rewardPanel').hidden);");console.log('PASS: acquired reward opens host pack (all six faces, zh-CN, new Rare Black), no pre-reveal and no duplicate grant.');});
run(`for(const kind of ['normal','black','rare']){
 const dice=roster.filter(d=>d.kind===kind&&isActiveDie(d.id));assert(dice.length>0);
 for(const d of dice){
   const cube=rewardCube(d.id),faces=diceFaces(d.id);
   assert.equal((cube.match(/class="cube-side/g)||[]).length,6);
   assert.deepEqual([...cube.matchAll(/data-crest="([^"]+)"/g)].map(m=>m[1]),faces);
   assert(cube.includes('data-kind="'+kind+'"'));
   for(const face of new Set(faces))assert(cube.includes(dieCrest(d.id,face)));
 }
}
console.log('Exact six-crest shared 3D model checked for all active white, black and rare dice.');`);
