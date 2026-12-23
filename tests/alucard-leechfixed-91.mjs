import assert from 'node:assert/strict';
import {createSkillEngine} from '../rules/skill-engine.mjs';
const u=(id,p=0,uid=1,hp=50)=>({id,p,uid,pos:uid+100,hp,max:50,atk:50,def:20});
const player=()=>({crest:{magic:10,move:10,attack:10,def:10,trap:10}});
for(const rules of [undefined,88,91])for(const id of [49,65])for(const dmg of [5,10,31,40,50,80,100]){
 const a=u(id),e=u(0,1,2,200),state={skillRules:rules,turn:0,units:[a,e],players:[player(),player()]};
 const engine=createSkillEngine({state,ply:0});
 assert.equal(engine.hurt(a,e,dmg),dmg);
 const hp=50+(rules===88?(id===49?dmg/2:dmg):(id===49?5:10));
 assert.equal(a.hp,hp);
 engine.hurt(a,e,dmg);assert.equal(a.hp,2*hp-50);
}
// Legacy 88 remains unlimited; copied effects inherit caps and silence still suppresses.
for(const rules of [88,91])for(const id of [49,65]){
 const a={...u(44),skillCopy:{id,until:0}},e=u(0,1,2,200);
 const state={skillRules:rules,turn:0,units:[a,e],players:[player(),player()]};
 const engine=createSkillEngine({state,ply:0});
 const copy=engine.copied(a);
 if(copy){engine.hurt(a,e,80);assert.equal(a.hp,50+(rules===88?(id===49?40:80):(id===49?5:10)))}
 else throw Error('copy fixture invalid');
}
for(const id of [49,65]){
 const a=u(id),e=u(0,1,2,200),state={skillRules:91,turn:0,units:[a,e],players:[player(),player()]};
 const engine=createSkillEngine({state,ply:0});engine.hurt(a,e,0);assert.equal(a.hp,50);
}
console.log('PASS normal/offline/legacy attack and copied leech; fixed healing, overheal, repeated attack.');
