const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const oldCounts=Array(69).fill(0);oldCounts[20]=7;oldCounts[56]=3;oldCounts[68]=2;oldCounts[67]=4;oldCounts[36]=2;
const oldDeck=[0,1,2,3,4,5,6,7,8,9,10,11,12,20,68],storage=new Map([['dice-collection-v18',JSON.stringify({counts:oldCounts,claims:{'room:old:0':68}})],['dice-deck-v12',JSON.stringify(oldDeck)]]);
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},window:{},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
assert.equal(activeRoster.length,66);assert.equal(activeRoster.filter(d=>d.kind==='normal').length,25);assert.equal(activeRoster.filter(d=>d.kind==='black').length,25);assert.equal(activeRoster.filter(d=>d.kind==='rare').length,6);
assert.equal(deck.length,15);assert.ok(deck.every(isActiveDie));assert.ok(deck.includes(25));assert.equal(collection.counts[67],4);assert.equal(collection.counts[36],2);
renderDeck();renderCollection();
for(const id of [20,56,68]){
 assert.equal(owned(id),false);assert.equal(collection.counts[id],0);assert.ok(!dropTiers.some(t=>t.ids.includes(id)));assert.ok(presets.every(p=>!p.ids.includes(id)));
 assert.ok(!$('deckGrid').innerHTML.includes('data-deck="'+id+'"'));assert.equal(modelId(roster[id]),null);
 reset();S.players[0].pool.push(id);assert.equal(summon(0,id,bestPlace(0)),false);assert.equal(rollDice(0,[id]).result.length,0);
}
assert.ok(!$('collectionGrid').innerHTML.includes('削除済み'));
assert.ok($('collectionSummary').textContent.includes('/ 66'));
assert.ok(presets.every(p=>p.ids.length===15&&p.ids.every(isActiveDie)));
for(const p of presets)for(const x of [0,.25,.5,.75,.999])assert.ok(materializeDeck(p.ids,true,()=>x).every(isActiveDie));
for(let i=0;i<1000;i++)assert.ok(isActiveDie(rollReward(()=>i/1000)));
console.log('Festival retired in all modes, old owned counts preserved, saved deck repaired, no rewards, summon or models');
`,ctx);
assert.ok(!fs.existsSync('assets/models/20-festival.webp'));
assert.ok(!fs.existsSync('assets/models/directions/20'));
