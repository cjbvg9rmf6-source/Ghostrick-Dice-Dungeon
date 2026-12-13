const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes={},storage=new Map();
const ctx=vm.createContext({document:{getElementById:id=>nodes[id]??={classList:{toggle(){}},style:{},checked:true}},
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},assert,console,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
const script=fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInContext(script,ctx);
vm.runInContext(`
const profile=rewardChoicesById.get(51).find(id=>id!==51);
const extra=dieCopyId(profile,1),third=dieCopyId(profile,2),existing=dieCopyId(0,1);
assert.ok(isActiveDie(extra));assert.equal(owned(extra),false);
collection.counts[profile]=2;collection.counts[0]=2;saveCollection();collection=loadCollection();
assert.ok(owned(profile)&&owned(extra)&&owned(existing));
assert.equal(owned(third),false);
assert.deepEqual(diceFaces(extra),diceFaces(profile));
assert.deepEqual(diceFaces(existing),diceFaces(0));
assert.equal(currentSkill(extra).op,currentSkill(profile).op);
assert.equal(roster[extra].kind,roster[profile].kind);assert.equal(roster[extra].atk,roster[profile].atk);
assert.equal(roster[extra].rewardCrestMask,roster[profile].rewardCrestMask);
activePreset=-1;deck=presets[0].ids.slice(0,13);renderDeck();
const group=deckEditorGroups().find(g=>g.d.id===profile);
assert.equal(group.qty,2);assert.equal(group.addId,profile);
assert.ok($('deckGrid').innerHTML.includes('data-deck-group-card="'+profile+'"'));
assert.ok(!$('deckGrid').innerHTML.includes('data-deck-group-card="'+extra+'"'));
const pick=(id,step)=>$('deckGrid').onclick({target:{closest:()=>({dataset:{deckGroup:String(id),deckStep:String(step)}})}});
pick(third,1);assert.ok(!deck.includes(third));pick(profile,1);pick(profile,1);pick(profile,1);
assert.ok(deckReady());assert.ok(deck.includes(profile)&&deck.includes(extra));
assert.deepEqual(materializeDeck(deck,false),deck);
const forgotten=deck.slice();collection.counts[profile]=1;assert.equal(deckReady(),false);
collection.counts[profile]=2;assert.ok(deckReady());deck=forgotten;reset();
S.players[0].pool=deck.slice();S.dice=[profile,extra,2];render();
assert.ok($('pool').innerHTML.includes('data-die="'+extra+'"'));
for(let i=0;i<6;i++){
 Math.random=()=>(i+.33)/6;
 const rolled=rollDice(0,[profile,extra]).result;
 assert.equal(rolled.length,2);assert.notEqual(rolled[0].id,rolled[1].id);
 assert.equal(rolled[0].type,rolled[1].type);assert.equal(rolled[1].type,diceFaces(profile)[i]);
}
// Unfold and consume both independent IDs in successive turns.
const one=candidates(0)[0];assert.ok(one);assert.ok(summon(0,profile,one));
assert.ok(!S.players[0].pool.includes(profile)&&S.players[0].pool.includes(extra));
S.turnDeployments=[0,0];S.round++;
const two=candidates(0)[0];assert.ok(two);assert.ok(summon(0,extra,two));
assert.ok(!S.players[0].pool.includes(extra));assert.ok(S.units.some(u=>u.id===profile)&&S.units.some(u=>u.id===extra));
assert.equal(new Set(S.units.map(u=>u.uid)).size,2);
renderCollection();assert.ok(!$('collectionGrid').innerHTML.includes('data-deck="'+extra+'"'));
localStorage.setItem('dice-deck-v12',JSON.stringify(deck));
`,ctx);
const reload=vm.createContext({...ctx,window:{}});
vm.runInContext(script,reload);
vm.runInContext(`
assert.ok(deckReady());assert.equal(activePreset,-1);
const profile=rewardChoicesById.get(51).find(id=>id!==51),extra=dieCopyId(profile,1);
assert.ok(deck.includes(profile)&&deck.includes(extra));
`,reload);
console.log('PASS: actual count gates virtual copies and survives reload; equip, roll and consume two identical copies independently; their faces, effect and stats match.');
