const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(new URL('file:'+__dirname+'/../dist/index.html'),'utf8'),nodes={};
const c=vm.createContext({document:{getElementById:id=>nodes[id]??={classList:{toggle(){}}}},window:{},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],c);
vm.runInContext(`
{
 render=()=>{}; markAttack=()=>{}; recordFx=()=>{};
 function setup(casterId=39,side=0){
  reset();S.phase='action';S.turn=side;S.players[side].crest.magic=3;S.players[side].crest.move=3;
  const tiles=[idx(5,8),idx(6,8),idx(7,8)];S.board.fill(-1);for(const tile of tiles)S.board[tile]=0;
  const m={...roster[casterId],id:casterId,uid:1,p:side,pos:tiles[1],hp:40,max:40}, ally={...roster[0],id:0,uid:2,p:side,pos:tiles[0],hp:40,max:40};
  S.units=[m,ally];return {m,ally,tiles,p:S.players[side].crest};
 }
 for(const side of [0,1]){
  const {m,ally,tiles,p}=setup(39,side);
  assert.equal(reachable(ally).has(tiles[2]),false);
  assert.equal(cpuMirrorUseful(m),true);assert.equal(Object.hasOwn(m,'skillMirror'),false);
  assert.equal(useCpuUnitSkill(m),true);
  assert.equal(p.magic,2);
  assert.equal(m.skillMirror,true);
  assert.deepEqual(reachable(ally).paths.get(tiles[2]),tiles);
  assert.equal(stepToward(ally,tiles.reduce((goal,t,i)=>(goal[t]=2-i,goal),[])),tiles[2]);
  assert.equal(moveUnit(ally,tiles[2]),true);
  assert.equal(ally.pos,tiles[2]);assert.equal(m.pos,tiles[1]);assert.equal(p.move,1);
  S.round++;beginTurn();
  assert.equal(useUnitSkill(m,{}),false);assert.equal(p.magic,2);
 }
 for(const block of ['wall','ally-frozen','enemy','no-move','only-caster','occupied-landing']){
  const {m,ally,tiles,p}=setup();
  if(block==='wall')S.board[tiles[2]]=-1;
  if(block==='ally-frozen')ally.skillFrozen=true;
  if(block==='enemy')ally.p=1;
  if(block==='no-move')p.move=1;
  if(block==='only-caster')S.units=[m];
  if(block==='occupied-landing')S.units.push({...ally,uid:3,pos:tiles[2]});
  assert.equal(useCpuUnitSkill(m),false,block);assert.equal(p.magic,3,block);
  assert.equal(useUnitSkill(m,{}),true,block+' does not prevent manual planning');
 }
 const {m,p}=setup(44);
 m.skillCopy={id:39,until:absoluteSkillPly(),free:false,used:false};
 assert.equal(useUnitSkill(m,{},true),true);
 assert.equal(m.skillMirror,true);assert.equal(p.magic,2);
 S.round++;beginTurn();m.skillCopy={id:39,until:absoluteSkillPly(),free:true,used:false};
 assert.equal(useUnitSkill(m,{},true),false);assert.equal(m.skillCopy.used,false);
 console.log('Marie: both CPU sides pass in corridor; six non-use cases; manual activation retained; first copied effect works, repeat fails.');
}
`,c);
