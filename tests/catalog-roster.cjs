const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
const catalog=['マリー','スパンキー','スペクター','ランタン','フロスト','妖精','猫娘','魔女','雪女','人形','キョンシー','シュタイン','グール','イエティ','スケルトン','マミー','リッチー','ワーウルフ','セイレーン','デュラハン','サキュバス','妖狐','アルカード','駄天使','マスターアルカード'];
assert.equal(activeRoster.filter(x=>x.kind==='normal').length,25);assert.equal(new Set(activeRoster.map(x=>x.name)).size,35);
assert.ok(catalog.every(name=>roster.some(x=>x.name===name)));assert.equal(roster[20].kind,'retired');
const newIds=[21,22,23,24,25];assert.ok(newIds.every(id=>activeRoster.some(d=>d.id===id)));
for(const id of newIds){
 deck=[0,1,2,3,4,5,6,7,8,9,...newIds];reset();assert.ok(S.players[0].pool.includes(id));const data=roster[id];
 assert.equal(diceFaces(id).length,6);assert.ok(diceFaces(id).includes('summon'));
 const place=bestPlace(0);assert.ok(summon(0,id,place));assert.equal(S.units[0].name,data.name);assert.equal(S.units[0].hp,data.hp);assert.equal(S.players[0].pool.includes(id),false);
 renderDeck();assert.ok($('deckGrid').innerHTML.includes(data.name));
}
watchPresetFlags=[false,false];watchDecks=[deck,deck];watchLevels=['normal','normal'];launchWatch();assert.ok(newIds.every(id=>S.players.every(p=>p.pool.includes(id))));stopWatch();
console.log('All 25 source-catalog entries; five new dice in setup, watch preset, roll and summon validated');
`,ctx);
