const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(process.argv[2]??'dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const save=new Map(),nodes={},ctx=vm.createContext({document:{documentElement:{lang:'ja'},getElementById:id=>nodes[id]??={style:{},classList:{toggle(){}},showModal(){this.open=true},close(){this.open=false},focus(){}}},queueMicrotask:()=>{},window:{},localStorage:{getItem:k=>save.get(k)??null,setItem:(k,v)=>save.set(k,v)},assert,console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(script,ctx);
vm.runInContext(`
assert.equal(TOURNAMENT_WALLS.length,18);
assert.equal(new Set(TOURNAMENT_WALLS.map(row=>row.map(p=>idx(...p)).sort((a,b)=>a-b).join(','))).size,18);
for(let id=0;id<18;id++){
 reset();assert.ok(S.board.every(v=>v===-1));
 applyTournamentWalls(id);
 const walls=S.board.map((v,i)=>v===TOURNEY_WALL?i:-1).filter(i=>i>=0);
 assert.equal(walls.length,TOURNAMENT_WALLS[id].length);
 for(const wall of walls){assert.ok(!masters.includes(wall));assert.ok(!walkable(wall));}
 const seen=new Set([masters[0]]),queue=[masters[0]];
 for(let j=0;j<queue.length;j++)for(const n of near(queue[j]))if(!seen.has(n)&&!walls.includes(n)){seen.add(n);queue.push(n)}
 assert.equal(seen.size,N-walls.length);
 if(id<6)assert.ok(walls.length<=5&&walls.every(i=>Math.min(...masters.map(m=>dist(i,m)))>=5));
 if(id>=12)assert.ok(walls.length>=10&&walls.filter(i=>xy(i)[1]>=10).length>walls.length/2);
 for(let p=0;p<2;p++){
  const placements=candidates(p);
  assert.equal(new Set(placements.map(v=>v.s)).size,shapes.length);
  assert.ok(placements.every(v=>valid(v.c,p)&&!v.c.some(i=>walls.includes(i))));
  const ds=cpuGoalDistances(p);
  assert.ok(walls.every(i=>ds[i]===Infinity));assert.ok(near(masters[p]).some(i=>Number.isFinite(ds[i])));
  assert.ok(placements.some(v=>v.c.some(i=>Number.isFinite(ds[i]))));
 }
}
reset();assert.ok(S.board.every(v=>v===-1));
assert.ok(selectTournament(0));assert.ok(startCampaign());
assert.equal(S.board.filter(v=>v===TOURNEY_WALL).length,2);
assert.equal(($('board').innerHTML.match(/terrain-wall/g)||[]).length,2);
assert.equal(($('board').innerHTML.match(/aria-disabled="true" title="障害物"/g)||[]).length,2);
const wall=S.board.indexOf(TOURNEY_WALL);
S.phase='summon';S.anchor=null;actCell(wall);assert.equal(S.anchor,null);
`,ctx);
console.log('18 unique connected layouts, every placement shape available at both cores, legal geometry, CPU distances and walking exclude walls, reset and actual tournament launch verified.');

