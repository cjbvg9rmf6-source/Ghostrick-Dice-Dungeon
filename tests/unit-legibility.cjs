const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
const html=fs.readFileSync('dist/index.html','utf8');
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`

for(const d of activeRoster.filter(d=>d.kind!=='item')){
 for(const p of [0,1]){
  const u={...d,p,uid:1,pos:100,max:d.hp,facing:'front'};
  const art=unitModel(u);const id=modelId(u);
  assert.ok(!art.includes('unit-nameplate'));assert.ok(art.includes('data-model="'+id+'"'));assert.ok(art.includes('owner'+p));assert.ok(art.includes('unit-hp-meter'));
 }
}
reset();const u={...roster[5],p:0,uid:1,pos:100,max:20};S.units=[u];S.board[100]=0;render();assert.ok($('board').innerHTML.includes('data-cell="100" title="魔女"'));assert.ok(!$('board').innerHTML.includes('unit-nameplate'));
S.selected=1;render();assert.ok($('detail').innerHTML.includes('魔女'));assert.ok($('detail').innerHTML.includes('model-detail'));
console.log('All character types and variants, no permanent nameplates, team identity, HP, full tooltip and details verified.');
`,ctx);
