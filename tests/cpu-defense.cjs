const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
function fixture(side){
 reset();watching=true;watchFast=true;watchLevels=['normal','normal'];S.turn=side;S.phase='cpu';
 const cell=(x,y)=>side===1?idx(x,y):N-1-idx(x,y);
 for(let y=1;y<18;y++)S.board[cell(6,y)]=side;
 return cell
}
function unit(p,pos,id,uid){return {...roster[id],p,pos,uid,max:roster[id].hp}}
for(const side of [0,1]){
 const enemy=1-side;
 let c=fixture(side),guard=unit(side,c(6,2),18,1),invader=unit(enemy,c(6,4),0,2);S.units=[guard,invader];S.players[side].crest.move=3;
 let plan=cpuDefensePlan(side);assert.equal(plan.guard,guard);assert.equal(plan.target,c(6,1));assert.ok(cpuStep(side));assert.equal(guard.pos,c(6,1));assert.equal(cpuStep(side),null);assert.equal(guard.pos,c(6,1));
 c=fixture(side);guard=unit(side,c(6,2),12,1);invader=unit(enemy,c(6,1),0,2);const raider=unit(side,c(6,17),18,3);S.units=[guard,invader,raider];S.players[side].crest.attack=1;S.players[enemy].crest.def=0;
 assert.ok(cpuStep(side));assert.ok(!S.units.includes(invader));assert.equal(S.players[enemy].hp,3);
 // An immediately winning attack must not be delayed by a threat.
 c=fixture(side);guard=unit(side,c(6,2),12,1);invader=unit(enemy,c(6,1),0,2);const winner=unit(side,c(6,17),18,3);S.units=[guard,invader,winner];S.players[enemy].hp=1;S.players[side].crest.attack=1;assert.ok(cpuStep(side));assert.equal(S.winner,side);
 // Defending is symmetric; reinforcement seeks a position near the home core.
 c=fixture(side);S.units=[unit(enemy,c(6,2),0,1),unit(side,c(6,14),18,2)];plan=cpuDefensePlan(side);assert.ok(plan.needGuard);const v=cpuBestPlace(side);assert.ok(v);assert.ok(dist(v.a,masters[side])<6);
}
console.log('CPU guards entrance, intercepts invaders, preserves lethal priority and deploys reinforcements on both sides.');
`,ctx);
