const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){},remove(){},add(){}},scrollIntoView(){}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
render=()=>{};recordFx=()=>{};markAttack=()=>{};
function unit(p,pos,id,uid,hp){return {...roster[id],p,pos,uid,hp:hp??roster[id].hp,max:roster[id].hp}}
for(const side of [0,1]){
 const cell=(x,y)=>side===1?idx(x,y):N-1-idx(x,y);
 reset();watching=true;watchFast=true;watchLevels=['normal','normal'];S.turn=side;S.phase='cpu';S.round=1;
 for(let y=1;y<18;y++)S.board[cell(6,y)]=side;
 const yeti=unit(side,cell(6,2),53,1),ally=unit(side,cell(6,8),18,2,15),enemy=unit(1-side,cell(6,9),65,3);
 S.units=[yeti,ally,enemy];S.players[side].crest.def=6;S.players[1-side].crest.move=0;
 const k=currentSkill(yeti.id),options=skillEngine().choices(yeti);
 assert.equal(cpuYetiTarget(yeti,options).uid,ally.uid);
 assert.ok(useCpuUnitSkill(yeti));assert.equal(S.players[side].crest.def,4);
 assert.equal(skillEngine().adjustedDamage(ally,40),10);assert.equal(skillEngine().adjustedDamage(yeti,40),40);
 assert.equal(cpuYetiTarget(yeti,[{uid:ally.uid},{uid:yeti.uid}]),null);
 // Actual manually selected ally isn't auto-overridden.
 S.skillUsed=[];delete ally.skillStatus;delete ally.skillStatusSince;enemy.pos=cell(6,14);
 assert.equal(cpuYetiTarget(yeti,[{uid:ally.uid},{uid:yeti.uid}]),null);
 assert.ok(useUnitSkill(yeti,{uid:yeti.uid}));assert.equal(skillEngine().adjustedDamage(yeti,40),10);
 // Reachable attack opportunity triggers shielding without direct contact.
 delete yeti.skillStatus;delete yeti.skillStatusSince;enemy.pos=cell(6,10);S.players[1-side].crest.move=1;
 assert.equal(cpuYetiTarget(yeti,[{uid:ally.uid},{uid:yeti.uid}]).uid,ally.uid);
}
console.log('Both sides: endangered ally, cost, 30 prevention, no redundant shield, no distant cast, manual choice, reachable threat.');
`,ctx);
