const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
reset();S.phase='action';S.turn=0;
const a={...roster[5],uid:1,p:0,pos:idx(5,8),max:roster[5].hp},b={...roster[5],uid:2,p:0,pos:idx(7,8),max:roster[5].hp},e={...roster[10],uid:3,p:1,pos:idx(6,8),max:roster[10].hp};
S.units=[a,b,e];[a,b,e].forEach(u=>S.board[u.pos]=u.p);S.board[idx(5,9)]=0;S.players[0].crest.attack=5;S.players[0].crest.move=2;S.players[1].crest.def=1;
assert.ok(attack(a,e.pos));assert.equal(e.hp,50);assert.ok(attackSpent(a));assert.ok(unitModel(a).includes('attack-spent'));assert.deepEqual(targets(a),[]);assert.equal(attack(a,e.pos),false);assert.equal(S.players[0].crest.attack,4);
assert.ok(moveUnit(a,idx(5,9)));assert.ok(moveUnit(a,idx(5,8)));assert.equal(attack(a,e.pos),false);
assert.ok(attack(b,e.pos));assert.equal(e.hp,20);assert.equal(S.players[0].crest.attack,3);
beginTurn();assert.ok(!attackSpent(a));assert.ok(!unitModel(a).includes('attack-spent'));assert.ok(attack(a,e.pos));assert.ok(!S.units.includes(e));
reset();S.phase='action';a.pos=masters[1]+W;S.units=[a];S.players[0].crest.attack=3;
assert.ok(attack(a,masters[1]));assert.equal(attack(a,masters[1]),false);assert.equal(S.players[1].hp,2);assert.equal(S.players[0].crest.attack,2);beginTurn();assert.ok(attack(a,masters[1]));assert.equal(S.players[1].hp,1);
console.log('One normal attack per unit per turn: defender blocks, repeated attack denied without cost, movement permitted, another attacker allowed, new turn resets, core included.');
`,ctx);
