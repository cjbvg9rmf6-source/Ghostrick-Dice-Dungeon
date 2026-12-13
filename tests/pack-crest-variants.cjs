const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const nodes={},storage=new Map();
const ctx=vm.createContext({
 document:{getElementById:id=>nodes[id]??={classList:{toggle(){}},style:{},checked:true}},
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
 assert,console,setTimeout:()=>1,clearTimeout(){},confirm:()=>true,
});
const source=fs.readFileSync('dist/index.html','utf8');
vm.runInContext(source.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
const amount=[0,10,10,5,1];
for(const b of activeRoster.filter(d=>d.kind!=='item')){
 const ids=rewardChoicesById.get(b.id);
 assert.equal(ids.length,amount[b.lv],b.name);
 assert.equal(new Set(ids.map(rewardFaceKey)).size,ids.length);
 for(const id of ids){
  const d=roster[id],f=diceFaces(id),crests=f.filter(c=>c!=='summon');
  assert.equal(f.length,6);assert.equal(f.filter(c=>c==='summon').length,5-b.lv);
  assert.equal(new Set(crests).size,b.lv+1);
  assert.equal(d.name,b.name);assert.equal(d.kind,b.kind);assert.equal(d.hp,b.hp);assert.equal(currentSkill(id)?.op,currentSkill(b.id)?.op);
 }
}
// Legacy launch data is preserved, including doubles, saved counts and claimed reward IDs.
const old={counts:Array(69).fill(0),claims:{'room:LEGACY:0':67},openedPacks:{'room:LEGACY:0':67}};
old.counts[4]=3;old.counts[67]=2;localStorage.setItem(collectionKey,JSON.stringify(old));collection=loadCollection();
assert.equal(collection.counts[4],3);assert.equal(collection.counts[67],2);
assert.equal(collection.openedPacks['room:LEGACY:0'],67);
assert.equal(diceFaces(4).filter(c=>c==='def').length,2);
// White and black Lantern share the name and level. Base white's Move+Attack counts as already owned.
const white=0,black=36,initial=rewardFaceKey(white),seen=new Set([initial]),won=[];
for(let i=0;i<9;i++){
 const b=i%2?black:white,id=rewardWithCrests(b,()=>.3125),key=rewardFaceKey(id);
 assert.ok(!seen.has(key));seen.add(key);collection.counts[id]++;won.push(id);
 assert.equal(roster[id].kind,roster[b].kind);
}
assert.equal(seen.size,10);saveCollection();collection=loadCollection();
assert.ok(won.every(id=>collection.counts[id]===1));
const whiteIds=rewardChoicesById.get(white);
for(let i=0;i<whiteIds.length;i++){
 const id=rewardWithCrests(white,()=>.123);
 if(whiteIds.some(id=>!owned(id)))assert.ok(!owned(id));
 collection.counts[id]++;
}
assert.ok(whiteIds.every(owned));const repeat=rewardWithCrests(white,()=>.123);assert.ok(owned(repeat));
// Two separately-collected, same-name Lantern dice in one 15-die custom deck.
const pair=won.filter(id=>roster[id].rewardBaseId===white).slice(0,2);
assert.equal(pair.length,2);assert.notEqual(rewardFaceKey(pair[0]),rewardFaceKey(pair[1]));
activePreset=-1;deck=presets[0].ids.filter(id=>id!==0&&id!==1);renderDeck();
for(const id of pair){assert.ok($('deckGrid').innerHTML.includes('data-deck="'+id+'"'));$('deckGrid').onclick({target:{closest:()=>({dataset:{deck:String(id)}})}})}
assert.ok(deckReady());assert.ok(pair.every(id=>materializeDeck(deck,false).includes(id)));
reset();S.players[0].pool=deck.slice();S.dice=[...pair,2];render();
assert.ok(pair.every(id=>$('pool').innerHTML.includes('data-die="'+id+'"')));
for(const id of pair)for(let i=0;i<6;i++){
 Math.random=()=> (i+.25)/6;const result=rollDice(0,[id]).result[0];
 assert.equal(result.id,id);assert.equal(result.faceIndex,i);assert.equal(result.type,diceFaces(id)[i]);
}
// Skill behavior is inherited from the black identity even though face IDs differ.
const blackId=won.find(id=>roster[id].rewardBaseId===black);
assert.ok(blackId);const u={...roster[blackId],uid:1,p:0,pos:40,max:20,hp:20},
 enemy={...roster[2],uid:2,p:1,pos:41,max:30,hp:30};
S.units=[u,enemy];S.turn=0;S.winner=null;S.players[0].crest.trap=1;
assert.equal(currentSkill(blackId).op,'surcharge');
assert.ok(useUnitSkill(u,{uid:2}));assert.equal(S.players[0].crest.trap,0);assert.equal(useUnitSkill(u,{uid:2}),false);
`,ctx);
console.log('PASS: all rarity+level face layouts, cross-rarity uniqueness until exhausted, migration, two same-name deck choices, face-roll parity, inherited skill.');
