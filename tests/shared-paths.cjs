const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
const unit=(p,pos,uid=1)=>({...roster[0],uid,p,pos,max:20,guard:0});
const a=idx(4,8),b=idx(5,8),c=idx(6,8),d=idx(6,7),e=idx(6,6),gap=idx(7,8),isolated=idx(8,8);
for(const p of [0,1]){
 reset();S.phase='action';const u=unit(p,a);S.units=[u];S.board[a]=p;S.board[b]=1-p;S.board[c]=1-p;S.board[d]=p;S.board[e]=1-p;S.board[isolated]=p;S.players[p].crest.move=4;
 assert.equal(reachable(u).get(b),1);assert.equal(reachable(u).get(c),2);assert.equal(reachable(u).get(d),3);assert.equal(reachable(u).get(e),4);assert.ok(!reachable(u).has(gap)&&!reachable(u).has(isolated));
 let block=unit(p,b,2);S.units.push(block);assert.ok(!reachable(u).has(c));block.p=1-p;assert.ok(!reachable(u).has(c));S.units.pop();
 S.players[p].crest.move=2;assert.ok(!reachable(u).has(d));assert.ok(moveTo(u,c));assert.equal(u.pos,c);assert.equal(S.players[p].crest.move,0);assert.equal(S.board[c],1-p);
 render();assert.ok($('board').innerHTML.includes('unit owner'+p));assert.ok($('board').innerHTML.includes((p?'CPU':'PLAYER')+' '+u.name));
}
reset();S.phase='action';const u=unit(0,a);S.units=[u];S.board[a]=0;S.board[b]=1;S.board[c]=1;S.players[0].crest.move=2;actCell(a);actCell(c);assert.equal(u.pos,c);assert.equal(S.board[c],1);
reset();const cpu=unit(1,idx(6,13));S.units=[cpu];for(let y=13;y<=17;y++)S.board[idx(6,y)]=y===13?1:0;S.players[1].crest.move=5;S.players[1].crest.attack=1;
assert.equal(stepToward(cpu),idx(6,14));assert.ok(moveUnit(cpu,idx(6,14)));assert.equal(S.board[cpu.pos],0);S.phase='cpu';S.turn=1;cpuActions();assert.equal(cpu.pos,idx(6,17));assert.equal(S.players[0].hp,2);
assert.equal(walkable(masters[0]),false);assert.equal(walkable(masters[1]),false);
console.log('Shared paths: both teams, direct taps, mixed-color BFS, occupied and disconnected tiles blocked, original ownership retained, CPU reaches player core');
`,ctx);
