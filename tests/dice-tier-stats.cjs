const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){},remove(){},add(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
for(const d of activeRoster){
 if(d.kind==='item'){assert.equal(d.hp+d.atk+d.def,0);continue}
 if(d.kind==='normal'){
  assert.equal(d.ability,'');assert.equal(d.effect,'');assert.equal(unitSkills[d.id],undefined);assert.equal(typeLabel(d),'白');
  const black=roster[d.id+36];for(const stat of ['hp','atk','def'])assert.equal(d[stat],black[stat]+10);
 }else{
  assert.ok(d.ability);assert.ok(d.effect);const white=roster[d.baseId];
  for(const stat of ['hp','atk','def'])assert.equal(d[stat],white[stat]-(d.kind==='black'?10:0)-(d.id===65&&stat==='atk'?10:0));
 }
 for(const p of [0,1]){
  reset();S.players[p].pool=[d.id];const v=bestPlace(p);assert.ok(summon(p,d.id,v));
  const u=S.units[0];for(const stat of ['hp','atk','def'])assert.equal(u[stat],d[stat]);assert.equal(u.max,d.hp);
  assert.equal(Object.values(S.players[p].crest).reduce((a,b)=>a+b,0),d.kind==='normal'?0:1);
  assert.equal(S.items.filter(x=>x!==null).length,d.kind==='rare'?1:0);
 }
}
assert.equal(roster[0].hp,30);assert.equal(roster[36].hp,20);assert.equal(roster[62].hp,30);
for(const id of [20,56,68])assert.equal(roster[id].hp+roster[id].atk+roster[id].def,0);
console.log('White, black and rare-black stats, abilities, summon HP, crest rewards and rare item tiles validated on both sides.');
`,ctx);
