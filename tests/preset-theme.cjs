const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes={},storage=new Map(),ctx=vm.createContext({document:{getElementById:id=>nodes[id]??={style:{},classList:{toggle(){}}}},window:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},assert,console,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
const exposure=new Set();
const namesOK=ids=>{const ns=ids.map(id=>roster[id].name).filter(x=>x!=='駄天使');return new Set(ns).size===ns.length};
const faceCounts=ids=>{const c={summon:0,move:0,attack:0,def:0,magic:0,trap:0}; for(const id of ids)for(const f of diceFaces(id))c[f]++;return c};
const counts=(ids,kind)=>ids.filter(id=>roster[id].kind===kind).length;
assert.equal(presetRareIds.length,6);assert.equal(presets.length,7);
for(const [i,p] of presets.entries()){
 activePreset=i;deck=[...p.ids];renderDeck();assert.ok(deckReady(),'unowned preset profiles remain borrowable');
 assert.ok($('deckHint').textContent.includes('ランダムなレアブラック'));
 assert.ok(validDeckComposition(p.ids)&&namesOK(p.ids),p.name+': '+p.ids.map(x=>roster[x].name));
 assert.ok(p.ids.every(id=>roster[id].kind!=='rare'));assert.ok(withinLevel4Cap(p.ids,3));
 p.ids.forEach(id=>{if(roster[id].kind!=='item')exposure.add(roster[id].name)});
 const faces=faceCounts(p.ids);
 assert.equal(Object.values(faces).reduce((a,b)=>a+b),90);
 if(i<=1){assert.equal(counts(p.ids,'normal'),15);assert.ok((faces.move+faces.attack+faces.def)/(90-faces.summon)>.8)}
 else assert.ok(counts(p.ids,'black')>=9);
 const seen=new Set();
 for(let j=0;j<6;j++){
 const ids=materializeDeck(p.ids,true,()=> (j+.5)/6);
 const ix=ids.findIndex(id=>roster[id].kind==='rare');assert.notEqual(ix,-1);seen.add(ids[ix]);
 assert.equal(ids.filter((x,id)=>x!==p.ids[id]).length,1);
 assert.equal(ids[ix],presetRareIds[j]);
 assert.ok(validDeckComposition(ids)&&namesOK(ids)&&withinLevel4Cap(ids,3));
 assert.equal(rareCount(ids),1);
 ids.forEach(id=>{if(roster[id].kind!=='item')exposure.add(roster[id].name)});
 }
 assert.deepEqual([...seen],presetRareIds);
}
const target=activeRoster.filter(d=>d.kind==='normal').map(d=>d.name);
assert.deepEqual(target.filter(n=>!exposure.has(n)),[]);
const all=presets.map(p=>faceCounts(p.ids));
assert.ok(all[1].move>all[0].move);
assert.ok(all[2].attack>=15);assert.ok(all[3].def>=15);assert.ok(all[4].magic>=12);assert.ok(all[5].trap>=12);assert.ok(all[6].magic>=8);
assert.ok(counts(presets[6].ids,'item')>=3);
const manual=[0,dieCopyId(0,1),...presets[0].ids.filter(id=>id!==0).slice(0,13)];
assert.deepEqual(materializeDeck(manual,false,()=>{throw new Error('must not roll')}),manual);
console.log('7 presets, 42 rare outcomes, '+new Set(target).size+' Ghostricks across presets, 15 dice, at most 3 Lv4; manual decks unchanged.',JSON.stringify(all));
`,ctx);
