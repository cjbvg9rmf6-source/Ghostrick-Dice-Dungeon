const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes={},ctx=vm.createContext({assert,console,document:{documentElement:{lang:'ja'},getElementById:id=>nodes[id]??={style:{},classList:{toggle(){}}}},setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync(process.argv[2]??'dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
function die(type,p,uid,pos){const base=activeRoster.find(d=>d.kind==='normal'&&movementType(d)===type);return {...base,p,uid,pos,max:base.hp,facing:'right'}}
function passage(a,b,side=0,owner=1-side){
 reset();campaignBattle=0;S.turn=side;S.phase='action';S.players[side].crest.move=4;
 S.units=[die(a,side,1,100),die(b,owner,2,101)];if(owner===side)S.units[1].skillMirror=false;
 S.board[100]=S.board[101]=S.board[102]=S.board[103]=0;
 return S.units;
}
for(const a of ['ground','flying','burrow'])for(const b of ['ground','flying','burrow'])for(const side of [0,1])for(const same of [true,false]){
 const [u,v]=passage(a,b,side,same?side:1-side);
 const pass=(a==='burrow')!==(b==='burrow')||!same&&a==='flying'&&b==='ground';
 assert.equal(reachable(u).has(v.pos),false);
 assert.equal(reachable(u).has(102),pass,[a,b,side,same].join('/'));
 if(pass){assert.equal(reachable(u).get(102),2);assert.deepEqual(reachable(u).paths.get(102),[100,101,102]);}
 if(pass){const g=Array(N).fill(10);g[102]=0;assert.equal(stepToward(u,g),102)}
 campaignBattle=null;
 assert.equal(reachable(u).has(102),false);assert.equal(reachable(u).has(101),false);
}
const [g]=passage('ground','burrow');S.units.push(die('burrow',0,3,102));
assert.equal(reachable(g).has(101),false);assert.equal(reachable(g).has(102),false);
assert.equal(reachable(g).get(103),3);assert.deepEqual(reachable(g).paths.get(103),[100,101,102,103]);
S.players[0].crest.move=2;assert.equal(reachable(g).has(103),false);
S.players[0].crest.move=4;S.board[103]=TOURNEY_WALL;assert.equal(reachable(g).has(103),false);
let [u,e]=passage('flying','burrow');S.players[0].crest.attack=4;
assert.equal(resolveAttack(u,e.pos,false),false);assert.equal(S.players[0].crest.attack,4);
assert.ok(moveTo(u,102));assert.equal(S.players[0].crest.move,2);
const rushId=Number(Object.keys(skillCatalog).find(id=>skillCatalog[id].skill.op==='rush'));
[u,e]=passage('ground','burrow');
Object.assign(u,{...roster[rushId],uid:1,p:0,pos:100,facing:'right'});S.players[0].crest.move=4;
assert.equal(skillEngine().choices(u).some(o=>o.pos===101),false);
assert.ok(skillEngine().choices(u).some(o=>o.pos===102));assert.ok(skillEngine().perform(u,{pos:102}));assert.equal(u.pos,102);
const chargeId=Number(Object.keys(skillCatalog).find(id=>skillCatalog[id].skill.op==='charge'));
[u,e]=passage('ground','burrow');Object.assign(u,{...roster[chargeId],uid:1,p:0,pos:100,facing:'right'});S.players[0].crest.move=4;
const landed=skillEngine().choices(u);
assert.ok(landed.some(o=>o.pos===102&&o.hit===null));
assert.ok(landed.some(o=>o.pos===100&&o.hit===e.uid));
assert.ok(!landed.some(o=>o.pos===101));
`,ctx);
console.log('36 matchup-side cases, enemy/allied passage, chain, cost, wall, CPU route and rush/charge verified; no overlap or attack changes.');
