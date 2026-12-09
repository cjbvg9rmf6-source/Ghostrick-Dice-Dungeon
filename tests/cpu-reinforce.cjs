const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
matchRules={doubleDice:false,tripleCrest:false};

function connected(side){
 reset();for(let y=1;y<H-1;y++)S.board[idx(6,y)]=side;
 S.units=[{...roster[0],uid:1,p:side,pos:idx(6,9),max:roster[0].hp,guard:0}];seq=1;
 S.players[side].summons=1;S.players[side].pool=presets[0].ids.filter(x=>x!==0);
 S.turn=side;S.phase='cpu';assert.equal(cpuNetwork([],side).gap,1)
}
for(const level of ['easy','normal','hard']){
 difficulty=level;connected(1);const result=[{id:1,lv:1,type:'summon'},{id:2,lv:1,type:'summon'},{id:3,lv:1,type:'summon'}];
 S.rollsUsed=1;finishCpuRoll(result,[1,2,3]);assert.equal(S.players[1].summons,2);assert.equal(S.units.filter(u=>u.p===1).length,2);
 for(const side of [0,1]){
  watching=false;connected(side);watching=true;watchFast=true;watchLevels=[level,level];watchSummon(side,[1,2,3]);assert.equal(S.players[side].summons,2);assert.equal(S.units.filter(u=>u.p===side).length,2);stopWatch();
 }
}
connected(1);S.players[1].summons=10;assert.equal(cpuSummonPlan(1,[1,2]),null);
connected(1);S.board.fill(1);assert.equal(cpuSummonPlan(1,[1,2]),null);
connected(1);assert.equal(cpuSummonPlan(1,[]),null);
assert.equal(cpuSummonPlan(1,[0]),null);
console.log('Additional summons after path connects, both CPU seats and all difficulty levels; full board, cap, empty/used summon options rejected.');
`,ctx)
