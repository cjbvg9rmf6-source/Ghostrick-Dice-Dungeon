const fs=require('fs'),assert=require('node:assert/strict');
const script=fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const els={},document={getElementById:id=>els[id]??={classList:{toggle(){},remove(){},add(){}},scrollIntoView(){}}};
new Function('document','setTimeout','clearTimeout','confirm','assert',script+`
render=()=>{};recordFx=()=>{};markAttack=()=>{};
assert.equal(roster[67].atk,50);assert.equal(roster[49].atk,40);assert.equal(roster[13].atk,50);const profile=roster.find(d=>d?.rewardBaseId===65).id;
let checks=0;for(const id of [65,profile,dieCopyId(profile,1)])for(const side of [0,1]){
 reset();watching=true;S.phase='cpu';S.turn=side;S.players[side]=player([id]);const v=bestPlace(side);assert.ok(summon(side,id,v));
 const u=S.units[0];assert.equal(u.atk,40);assert.equal(u.hp,50);assert.equal(u.def,30);assert.equal(currentSkill(id).op,'leechFull');
 const pos=near(u.pos).find(p=>p!==masters[0]&&p!==masters[1]);S.board[pos]=1-side;S.players[side].crest.attack=1;S.players[1-side].crest.def=0;
 const e={...roster[0],id:0,uid:++seq,p:1-side,pos,hp:100,max:30,facing:'front'};S.units.push(e);
 assert.ok(attack(u,pos));assert.equal(e.hp,60);assert.equal(u.hp,60);checks++;
}
console.log('PASS',checks,'actual offline summons/attacks for canonical, face variant, and duplicate both sides');
`)(document,()=>0,()=>{},()=>true,assert);
