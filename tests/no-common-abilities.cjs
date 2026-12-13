const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const ctx=vm.createContext({document:{getElementById(){return {classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
assert.ok(!html.includes('id="magic"'));assert.ok(!html.includes('id="trap"'));assert.ok(!html.includes('守護'));
vm.runInContext(`
assert.equal(typeof special,'undefined');assert.equal(typeof cpuPrepare,'undefined');
assert.ok(activeRoster.every(d=>d.ability!=='guard'));
for(const id of [40,46,50,54,60,62,67]){
 reset();S.players[0].pool=[id];assert.ok(summon(0,id,bestPlace(0)));assert.equal(S.players[0].crest[({50:'magic',54:'move',62:'move'})[id]??'def'],1);assert.equal(S.units[0].guard,undefined);
}
reset();S.phase='action';S.turn=0;
const a=idx(5,8),b=idx(6,8);
S.board[a]=S.board[b]=0;
const u={...roster[5],uid:1,p:0,pos:a,max:roster[5].hp},e={...roster[10],uid:2,p:1,pos:b,max:roster[10].hp,guard:5};
S.units=[u,e];S.players[0].crest.attack=2;S.players[1].autoDef=true;S.players[1].crest.def=1;
assert.ok(attack(u,b));assert.equal(e.hp,50);assert.equal(S.players[1].crest.def,0);
beginTurn();assert.ok(attack(u,b));assert.equal(e.hp,20); // Legacy guard ignored completely.
reset();S.players[1].crest.magic=2;S.players[1].crest.trap=2;S.phase='cpu';S.turn=1;difficulty='hard';S.board[b]=1;
const injured={...roster[10],uid:1,p:1,pos:b,hp:10,max:roster[10].hp};S.units=[injured];
cpuActions();assert.equal(injured.hp,10);assert.equal(S.players[1].crest.magic,2);assert.equal(S.players[1].crest.trap,2);
console.log('No universal healing/guard, normal defense retained, old guard inert, CPU preserves magic/trap, former guard dice only award their designated summon crests.');
`,ctx);
