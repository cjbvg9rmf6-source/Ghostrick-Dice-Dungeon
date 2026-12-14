const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8'),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
for(const [,script] of scripts)new vm.Script(script);
const make=(map=new Map(),deny=false)=>{
 const nodes={},storage={getItem:k=>map.get(k)??null,setItem(k,v){if(deny)throw Error('blocked');map.set(k,v)}};
 const timers=[];const ctx=vm.createContext({window:{},document:{getElementById:id=>nodes[id]??={hidden:true,style:{},classList:{toggle(){}},focus(){}}},console,assert,setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},confirm:()=>true,localStorage:storage});
 const run=s=>vm.runInContext(s,ctx);run(scripts[0][1]);return {run,timers,nodes,storage,map};
};
const a=make();
a.run(`
assert.equal(starterEligible(),true);
const countsBefore=JSON.stringify(collection.counts);
const specialKinds=new Set();
for(let i=0;i<600;i++){
 let x=i+39;const rng=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/2**32);
 const ids=rollStarterBatch(rng);assert.ok(validStarterPack(ids));
 ids.filter(d=>roster[d].kind!=='normal').forEach(id=>specialKinds.add(roster[id].kind));
}
assert.equal(specialKinds.size,2);
const minimum=rollStarterBatch(()=>0);
assert.equal(minimum.filter(id=>roster[id].kind!=='normal').length,1);
assert.equal(roster[minimum[0]].kind,'black');
assert.equal(roster[rollReward(()=>0)].kind,'normal');assert.equal(roster[rollReward(()=>.999999)].kind,'rare');
$('titleStart').onclick();assert.equal($('starterScreen').hidden,false);assert.equal($('modeScreen').hidden,true);
assert.equal($('starterOpen').hidden,false);assert.equal($('starterConfirm').hidden,true);
Math.random=()=>0;assert.equal(openStarterBatch(),true);
assert.equal(openStarterBatch(),false);assert.equal(confirmStarter(),false);assert.equal($('starterSkip').hidden,false);
assert.equal(JSON.stringify(collection.counts),countsBefore);
`);
const b=make(a.map);
b.run(`
$('titleStart').onclick();assert.equal($('starterConfirm').hidden,false);
assert.equal($('starterReroll').hidden,false);assert.equal($('starterSkip').hidden,true);
assert.equal($('starterGrid').innerHTML.match(/data-starter-die=/g).length,15);
assert.equal($('starterGrid').innerHTML.match(/class="die-face"/g).length,90);
const old=collection.starter.pending.slice(),before=collection.counts.slice();Math.random=()=>.999999;
assert.equal(openStarterBatch(),true);$('starterSkip').onclick();
const current=collection.starter.pending.slice();
assert.notDeepEqual(current,old);assert.ok(current.every(id=>roster[id].kind==='rare'));
assert.equal(JSON.stringify(collection.counts),JSON.stringify(before));
assert.deepEqual([...$('starterGrid').innerHTML.matchAll(/data-starter-die="(\\d+)"/g)].map(m=>+m[1]),current);
assert.equal(confirmStarter(),true);assert.equal($('modeScreen').hidden,false);
for(const id of new Set(current))assert.equal(collection.counts[id],before[id]+current.filter(x=>x===id).length);
assert.equal(confirmStarter(),false);assert.equal(starterEligible(),false);
`);
a.run('finishStarterReveal();assert.equal(confirmStarter(),false);assert.equal($("modeScreen").hidden,false);');
const c=make(a.map);
c.run('assert.equal(starterEligible(),false);assert.equal(collection.starter.done,true);$("titleStart").onclick();assert.equal($("modeScreen").hidden,false);');
const existing=make(new Map([['dice-collection-v18',JSON.stringify({counts:[5],claims:{},openedPacks:{}})]]));
existing.run('assert.equal(starterEligible(),false);assert.equal(collection.counts[0],5);');
const oldDeck=make(new Map([['dice-deck-v12',JSON.stringify(Array.from({length:15},(_,i)=>i))]]));
oldDeck.run('assert.equal(starterEligible(),false);');
const fail=make(new Map(),true);
fail.run('assert.equal(openStarterBatch(),false);assert.equal(collection.starter,undefined);');
console.log('15-pack guarantee, no provisional grants, exact faces/IDs, repeat roll, reload, stale tab, once-only confirm and existing players pass.');
