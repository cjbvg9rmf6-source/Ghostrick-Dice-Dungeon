import assert from 'node:assert/strict';
import {createSkillEngine} from '../rules/skill-engine.mjs';
const unit=(id,uid,p,pos)=>({id,uid,p,pos,hp:60,max:60,atk:40,def:20});
const player=()=>({crest:{move:10,attack:10,def:10,magic:10,trap:10}});
let count=0;
for(const rule of [undefined,95,93,91,88])for(const side of [0,1])for(const id of [60,67])for(const def of [0,1,2,5]){
 const u=unit(42,1,side,100),v=unit(42,2,side,102),m=unit(id,3,1-side,104);
 const s={skillRules:rule,turn:side,board:Array(247).fill(0),units:[u,v,m],players:[player(),player()]};
 s.players[m.p].crest.def=def;
 const e=createSkillEngine({state:s,ply:side});
 const modern=rule===undefined||[93,95].includes(rule),can=modern&&def>=2;
 assert.equal(e.choices(u).length,1);
 assert.equal(e.perform(u,{}),true);
 assert.equal(u.skillAtk??0,can?0:5);
 assert.equal(s.players[m.p].crest.def,def-(can?2:0));
 assert.equal(s.players[side].crest.attack,9);
 assert.equal(e.choices(u).length,0);
 assert(e.perform(v,{}));assert.equal(v.skillAtk,5);
 // On its own turn, reactive version is not an action; legacy silence still works.
 s.turn=m.p;s.skillUsed=[];
 const onOwn=createSkillEngine({state:s,ply:side+1});
 assert.equal(onOwn.choices(m).length,!modern&&def>=2?1:0);
 // Same opponent may trigger again next opponent turn.
 s.turn=side;s.skillUsed=[];s.players[m.p].crest.def=2;
 const next=createSkillEngine({state:s,ply:side+2});
 assert(next.perform(u,{}));assert.equal(u.skillAtk??0,(can?0:5)+(modern?0:5));
 count++;
}
for(const active of [true,false]){
 const m=unit(67,2,1,101),a=unit(65,1,0,100),v=unit(55,3,0,102);
 const s={skillRules:93,turn:0,units:[a,m,v],players:[player(),player()]};
 if(!active)m.skillFrozen=true;
 const e=createSkillEngine({state:s,ply:0});assert(e.perform(v,{uid:2}));assert.equal(m.hp,active?60:40);
 // Passive absorption and regeneration not canceled.
 e.hurt(a,m,5);assert.equal(a.hp,70);
 if(active){const heal=createSkillEngine({state:s,ply:1});heal.regeneration(1);assert.equal(m.hp,65);}
 count++;
}
console.log('PASS '+count+' reaction scenarios: both colors/seats, older versions, cost, second skill, next turn, frozen, passive heal.');
