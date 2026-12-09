const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
const unit=(p,i,id=0,uid=1)=>({...roster[id],uid,p,pos:i,max:roster[id].hp,guard:0});
const path=arr=>arr.map(([x,y])=>idx(x,y));
const start=idx(6,14),detour=path([[6,14],[6,13],[5,13],[4,13],[4,14],[4,15],[4,16],[4,17],[5,17],[6,17]]);
reset();detour.forEach((i,j)=>S.board[i]=j%2);let u=unit(1,start);S.units=[u];S.players[1].crest.move=10;S.players[1].crest.attack=2;assert.equal(stepToward(u),idx(6,13));S.phase='cpu';S.turn=1;cpuActions();assert.equal(u.pos,idx(6,17));assert.equal(S.players[0].hp,2);assert.equal(S.players[1].crest.move,1);assert.equal(S.players[1].crest.attack,1);
reset();let line=path([[6,14],[6,15],[6,16],[6,17]]);line.forEach((i,j)=>S.board[i]=j%2);u=unit(1,line[0]);const strong=unit(0,line[1],14,2);strong.hp=10;S.units=[u,strong];S.players[1].crest.move=3;S.players[1].crest.attack=2;S.phase='cpu';S.turn=1;cpuActions();assert.ok(!S.units.includes(strong));assert.equal(u.pos,line[3]);assert.equal(S.players[0].hp,3);
reset();u=unit(1,idx(6,17));S.units=[u,unit(0,idx(5,17),0,2)];S.board[u.pos]=0;S.board[idx(5,17)]=0;S.players[1].crest.attack=1;S.phase='cpu';S.turn=1;cpuActions();assert.equal(S.players[0].hp,2);assert.equal(S.units.length,2);
const oldRandom=Math.random;let wins=0,turnSum=0,slowest=0;
for(let seed=1;seed<=24;seed++){let state=seed;Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 reset();let t=0;
 // Player builds three legal corridors, but doesn't move or attack.
 for(;t<60&&S.winner===null;t++){
  if(t<3){const v=bestPlace(0);if(v)summon(0,t,v)}
  S.turn=1;S.phase='cpu';cpuTurn()
 }
 if(S.winner===1){wins++;turnSum+=t;slowest=Math.max(slowest,t)}
}
Math.random=oldRandom;assert.equal(wins,24);
console.log('CPU aggression: winding mixed route, stronger blocker, direct LP priority; '+wins+'/24 matches won, average '+(turnSum/wins).toFixed(1)+' turns, slowest '+slowest);
`,ctx);
