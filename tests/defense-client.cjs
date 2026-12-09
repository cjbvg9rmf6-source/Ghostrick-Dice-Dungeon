const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
(async()=>{
await vm.runInContext(`(async()=>{
reset();onlineSession={seat:0,code:'TEST',token:'test',rev:1};S.turn=0;S.phase='action';S.rollsUsed=2;S.turnDeployments=[1,0];
const a={...roster[10],p:0,pos:100,uid:1,max:40},d={...roster[5],p:1,pos:101,uid:2,max:20};S.units=[a,d];seq=2;S.board[100]=0;S.board[101]=1;S.selected=a.uid;S.players[0].crest.attack=2;S.players[1].crest.def=1;
let pending;
roomApi=async(action,payload)=>{assert.equal(action,'attack');assert.equal(payload.state.turn,0);assert.equal(payload.attacker,1);assert.equal(payload.defender,2);pending={...payload.state,pendingAttack:{p:0,attacker:1,defender:2}};return {rev:2,state:pending}};
assert.ok(attack(a,d.pos));assert.equal(onlineAttackWait,true);assert.equal(S.players[0].crest.attack,2);
await Promise.resolve();await Promise.resolve();assert.equal(onlineSession.rev,2);assert.ok(S.pendingAttack);assert.equal(S.phase,'action');assert.equal($('end').disabled,true);
const done=JSON.parse(JSON.stringify(pending));delete done.pendingAttack;done.attacked=[1];done.players[0].crest.attack--;done.players[1].crest.def--;done.units[1].hp=10;done.fx=[{kind:'hit',p:0,id:10,uid:1,from:100,to:101,target:5,dmg:10,ko:false,facing:'right'}];
receiveRoom({rev:3,state:done});assert.equal(onlineAttackWait,false);assert.equal(S.phase,'action');assert.equal(S.rollsUsed,2);assert.equal(S.turnDeployments[0],1);assert.equal(S.selected,1);assert.equal(S.players[0].crest.attack,1);assert.equal(S.units[1].hp,10);assert.equal($('end').disabled,false);assert.equal(turnFx.length,0);assert.ok(attackSpent(S.units[0]));assert.equal(attack(S.units[0],S.units[1].pos),false);
stopOnline();reset();onlineSession={seat:1,code:'TEST',token:'guest',rev:1};receiveRoom({rev:2,state:pending});assert.equal(S.pendingAttack.p,1);assert.equal($('defenseDialog').hidden,false);assert.ok($('defenseSummary').textContent.includes('防御クレスト残り 1'));
roomApi=async(action,payload)=>{assert.equal(action,'defense');assert.equal(payload.use,true);assert.equal(payload.rev,2);return {rev:3,state:done}};
await sendOnlineDefense(true);assert.equal($('defenseDialog').hidden,true);assert.equal(S.turn,1);assert.equal(S.phase,'cpu');assert.equal(S.players[0].crest.def,0);assert.equal(S.units.find(u=>u.uid===2).hp,10);stopOnline();
console.log('Online client: attack checkpoint, locks controls, resumes same turn without re-roll/summon, mirrored defender dialog and reply.');
})()`,ctx)
})().catch(e=>{console.error(e);process.exitCode=1});
