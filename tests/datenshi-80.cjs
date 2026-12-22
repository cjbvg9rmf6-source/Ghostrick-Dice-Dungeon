const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const els={},storage=new Map(),ctx=vm.createContext({document:{documentElement:{lang:'ja'},getElementById:id=>els[id]??={style:{},classList:{toggle(){}}}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},window:{},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
assert.equal(roster[50].name,'駄天使');assert.equal(roster[66].name,'駄天使');
assert.equal(skillForRules(50,79).op,'randomItem');assert.equal(skillForRules(66,79).op,'chosenItem');
assert.equal(skillForRules(50,80).op,'chosenItem');assert.equal(skillForRules(66,80).trigger,'passive');
$('difficultyScreen').onclick({target:{closest:()=>({dataset:{level:'normal'}})}});
function mk(id,uid,p,pos){return {...roster[id],uid,p,pos,max:roster[id].hp,facing:'front'}}
const black=mk(50,1,0,idx(6,8));S.board.fill(0);S.units=[black];S.phase='action';S.turn=0;S.players[0].crest.magic=7;
const click=i=>$('board').onclick({target:{closest:()=>({dataset:{cell:i}})}});
const check=idx(5,8);
render();click(black.pos);$('unitSkill').onclick();
assert.ok(pendingSkillChoice.opts.some(o=>o.id===27));
const idxItem=pendingSkillChoice.opts.findIndex(o=>o.id===27);
$('skillChoiceList').value=String(idxItem);$('skillChoiceConfirm').onclick();
assert.equal(S.items[check],null);assert.ok(skillItemTapChoices(black).some(o=>o.pos===check));
click(check);assert.equal(S.items[check],27);assert.equal(S.players[0].crest.magic,6);assert.equal(skillEngine().choices(black).length,0);
function fixture(ids,p=0){
 reset();S.board.fill(0);S.units=ids.map((id,i)=>mk(id,i+1,p,80+i));S.phase='action';S.turn=p;
}
fixture([66,0,1,2,3,4,5,6,7]);render();assert.equal(S.winner,null);
const other=mk(8,10,1,120);S.units.push(other);S.grave=[{id:9,p:0,uid:11}];render();assert.equal(S.winner,null);
S.units.push(mk(50,12,0,121));render();assert.equal(S.winner,null,'rare and black share the same name');
S.units.push({...mk(8,13,0,122),hp:0});render();assert.equal(S.winner,null,'defeated unit does not count');
fixture([50,0,1,2,3,4,5,6,7,8]);render();assert.equal(S.winner,null,'requires rare out');
fixture([66,0,1,2,3,4,5,6,7,8]);S.units[0].skillFrozen=true;render();assert.equal(S.winner,null);
delete S.units[0].skillFrozen;render();assert.equal(S.winner,0);assert.equal(S.phase,'over');assert.equal(S.players[1].hp,3);assert.equal(S.winnerReason,'tenNamesWin');assert.ok(S.log[0].includes('十の同盟'));completePlayerRoll([]);assert.equal(S.phase,'over');
fixture([66,0,1,2,3,4,5,6,7,8],1);render();assert.equal(S.winner,1);
fixture([0,1,2,3,4,5,6,7,8]);S.board=Array(N).fill(-1);S.units.forEach(u=>{S.board[u.pos]=0});seq=9;S.players[0].summons=9;S.players[0].pool=[66,12,13,14,15,16];S.turnDeployments=[0,0];S.phase='summon';
const v=bestPlace(0);assert.ok(v);assert.ok(summon(0,66,v));render();assert.equal(S.winner,0);assert.equal(S.units.length,10);assert.ok(S.items.some(i=>Number.isInteger(i)),'generic rare item unchanged');
fixture([66,0,1,2,3,4,5,6,7]);S.items[100]=33;S.grave=[{id:8,uid:10,p:0}];const u=S.units[1];u.pos=99;S.players[0].crest.move=10;assert.ok(moveTo(u,100));render();assert.equal(S.winner,0,'revival can complete the condition');
console.log('PASS offline item selection then board tap; 9/10 names, duplicates, defeat, both sides, summon and revival, former rules');
`,ctx);
