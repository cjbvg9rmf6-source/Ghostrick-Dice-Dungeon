const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
for(const p of presets){assert.ok(validDeckComposition(p.ids));assert.ok(rareCount(materializeDeck(p.ids,true))<=2)}
assert.equal(rareCount(presets[6].ids),2);
for(const id of [62,63,64])collection.counts[id]=1;
activePreset=-1;deck=[...Array.from({length:12},(_,i)=>i),62,63];renderDeck();
assert.equal($('rareDeckCount').textContent,'レアブラック 2 / 2');
$('deckGrid').onclick({target:{closest:()=>({dataset:{deckGroup:'64',deckStep:'1'}})}});
assert.equal(deck.includes(64),false);assert.equal(deck.length,14);
deck.push(64);assert.equal(deckReady(),false);
deck.pop();deck.push(12);assert.equal(deckReady(),true);
$('deckGrid').onclick({target:{closest:()=>({dataset:{deckGroup:'62',deckStep:'-1'}})}});
$('deckGrid').onclick({target:{closest:()=>({dataset:{deckGroup:'64',deckStep:'1'}})}});
assert.equal(rareCount(deck),2);assert.ok(deckReady());
console.log('Rare black cap, third selection denied, removal and replacement, all presets valid');
`,ctx);
