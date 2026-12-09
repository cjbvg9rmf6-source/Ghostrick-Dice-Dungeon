const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
function fixture(def=2){
 reset();S.turn=1;S.phase='cpu';S.board[idx(6,1)]=1;S.board[idx(5,3)]=1;S.board[idx(6,3)]=0;
 const a={...roster[5],p:1,pos:idx(5,3),uid:1,max:roster[5].hp};
 const d={...roster[10],p:0,pos:idx(6,3),uid:2,max:roster[10].hp};
 const a2={...a,uid:3,pos:idx(6,2)};S.board[a2.pos]=1;S.units=[a,d,a2];S.players[1].crest.attack=2;S.players[0].crest.def=def;return {a,d};
}
let f=fixture();cpuActions();assert.equal(S.turn,1);assert.ok(localDefense);assert.equal(f.d.hp,50);assert.equal(S.players[1].crest.attack,2);assert.equal(S.players[0].crest.def,2);assert.equal($('defenseDialog').hidden,false);
assert.ok($('defenseSummary').textContent.includes('防御しない：30'));assert.ok($('defenseSummary').textContent.includes('防御する：0'));assert.equal(attack(f.a,f.d.pos),false);
$('defenseNo').onclick();assert.equal(f.d.hp,20);assert.equal(S.players[0].crest.def,2);assert.equal(S.players[1].crest.attack,1);assert.ok(localDefense);
$('defenseYes').onclick();assert.equal(f.d.hp,20);assert.equal(S.players[0].crest.def,1);assert.equal(S.players[1].crest.attack,0);assert.equal(S.turn,0);assert.equal($('defenseDialog').hidden,true);
f=fixture(0);cpuActions();assert.equal(localDefense,null);assert.equal(S.units.includes(f.d),false);assert.equal(S.turn,0);
f=fixture();attack(f.a,f.d.pos);assert.ok(localDefense);reset();assert.equal(localDefense,null);assert.equal($('defenseDialog').hidden,true);
f=fixture();S.turn=0;S.phase='action';S.players[0].crest.attack=1;S.players[1].crest.def=1;assert.ok(attack(f.d,f.a.pos));assert.equal(localDefense,null);assert.equal(S.players[1].crest.def,0);
f=fixture();S.units=[f.a];f.a.pos=masters[0]-W;S.players[1].crest.attack=1;assert.ok(attack(f.a,masters[0]));assert.equal(S.players[0].hp,2);assert.equal(S.players[0].crest.def,2);assert.equal(localDefense,null);
console.log('CPU pauses for each defense choice, reject double attack, no-spend decline, consume once, no-crest/core skip, CPU auto and reset');
`,ctx);
