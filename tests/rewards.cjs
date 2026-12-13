const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');const els={},storage=new Map();
const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},assert,console,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
assert.equal(dropTiers.length,12);
assert.ok(Math.abs(dropTiers.reduce((s,t)=>s+t.weight,0)-100)<1e-9);
let edge=0;for(const [i,t] of dropTiers.entries()){assert.ok(t.ids.length);if(i>0)assert.ok(dropTiers[i-1].weight>t.weight);let j=0;const id=rollReward(()=>j++===0?(edge+t.weight/2)/100:0);assert.equal(roster[id].kind,t.kind);assert.equal(roster[id].lv,t.lv);edge+=t.weight;}
assert.equal(activeRoster.filter(d=>d.kind==='rare').map(d=>d.name+':'+d.lv).join(','),'デュラハン:1,サキュバス:2,妖狐:2,アルカード:3,駄天使:4,マスターアルカード:4');
for(const p of presets){for(const x of [0,.4,.999]){const m=materializeDeck(p.ids,true,()=>x);assert.equal(m.length,15);assert.equal(new Set(m).size,15);assert.equal(m.filter(id=>roster[id].kind==='black').length,1+p.ids.filter(id=>roster[id].kind==='black').length);assert.ok(m.every((id,i)=>id===p.ids[i]||roster[id].baseId===p.ids[i]));assert.equal(materializeDeck(p.ids,false).join(),p.ids.join());}}
assert.equal(collection.counts.filter(n=>n>0).length,35);
assert.equal(owned(67),false);renderDeck();assert.ok($('deckGrid').innerHTML.includes('未取得'));
Math.random=()=>.9999;reset();rewardEligible=true;S.phase='over';S.winner=1;render();const won=rewardGranted;assert.equal(roster[won].rewardBaseId,67);assert.equal(owned(won),true);assert.equal(collection.counts[won],1);assert.equal($('rewardPanel').hidden,false);
render();render();assert.equal(collection.counts[won],1);assert.equal(loadCollection().counts[won],1);
reset();assert.equal($('rewardPanel').hidden,true);assert.equal(collection.counts[won],1);
deck=deck.slice(0,14);$('deckGrid').onclick({target:{closest:()=>({dataset:{deck:String(won)}})}});assert.ok(deck.includes(won));
$('titleCollection').onclick();assert.ok($('collectionSummary').textContent.includes('36 / 66'));
reset();rewardEligible=true;onlineSession={code:'TEST',seat:0};S.phase='over';S.winner=0;renderReward();assert.equal(collection.counts[won],1);onlineRewardConfirmed=true;renderReward();assert.equal(collection.counts[won],2);
rewardGranted=null;renderReward();assert.equal(collection.counts[won],2);
console.log('Reward weights, exact rare roster, preset conversion, persistent unlock, duplicate protection, online confirmation passed');
`,ctx);
