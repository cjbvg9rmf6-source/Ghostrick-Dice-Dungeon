import assert from 'node:assert/strict';
import {createSkillEngine} from '../rules/skill-engine.mjs';
let n=0;
for(const power of [0,1,10,11,20,25,30,75])for(const stock of [0,1,2,3,9])for(const frozen of [false,true])for(const rules of [80,84,undefined])for(const yeti of [false,true]){
 const u={id:38,uid:1,p:0,pos:110,def:15,hp:100,max:100,skillFrozen:frozen,...(yeti?{skillStatus:{yeti:2}}:{})},a={id:5,uid:2,p:1,pos:109,atk:power,hp:100,max:100};
 const state={turn:1,units:[u,a],players:[{crest:{def:stock}},{crest:{attack:1}}],board:Array(247).fill(0),skillRules:rules};
 const eng=createSkillEngine({state,ply:1}),plan=eng.guardPlan(u,power),frost=!frozen&&rules!==80,damage=Math.max(0,power-(yeti?30:0));
 const max=frost?Math.min(stock,Math.ceil(damage/10)):stock>0?1:0;
 assert.deepEqual(plan,{frost,max});assert.equal(eng.guardOutcome(u,power,-1),null);assert.equal(eng.guardOutcome(u,power,max+1),null);assert.equal(eng.guardOutcome(u,power,0).power,power);
 for(let x=0;x<=max;x++){let g=eng.guardOutcome(u,power,x);assert.equal(g.spent,x);assert.equal(eng.adjustedDamage(u,g.power),Math.max(0,damage-(x?(frost?10*x:15):0)));n++}
 assert.equal(eng.guardOutcome(u,power,true).spent,max);
 assert.equal(eng.choices(u).length,0);
}
console.log('PASS guard counts and damage',n,'cases');
// Legacy activation, current reaction, alternate dice IDs, silence and double-crest status.
for(const rules of [70,80,84,undefined]){
 const u={id:138,uid:1,p:0,pos:110,atk:10,def:10,hp:60,max:60};
 const state={turn:0,units:[u],players:[{crest:{def:5}},{crest:{attack:1}}],skillRules:rules,board:Array(247).fill(0),skillUsed:[],winner:null};
 const eng=createSkillEngine({state,ply:0,skillIdFor:id=>id===138?38:id});
 if(rules===70||rules===80){assert.equal(eng.choices(u).length,1);assert.equal(eng.perform(u,{}),true);assert.equal(eng.effectiveDefense(u),20);assert.equal(state.players[0].crest.def,4)}
 else {assert.equal(eng.choices(u).length,0);assert.deepEqual(eng.guardPlan(u,30),{frost:true,max:3});}
}
for(const mode of ['copy','silence','double']){
 const u={id:mode==='copy'?44:38,uid:1,p:0,pos:110,hp:60,max:60,def:10};
 if(mode==='copy')u.skillCopy={id:38,until:1};
 const state={turn:1,units:[u],players:[{crest:{def:3},...(mode==='silence'?{skillStatus:{silence:1}}:mode==='double'?{skillStatus:{double:1}}:{})},{crest:{attack:1}}],skillRules:84,board:Array(247).fill(0)};
 const eng=createSkillEngine({state,ply:1});assert.equal(eng.guardPlan(u,30).frost,mode!=='silence');assert.equal(eng.guardPlan(u,30).max,mode==='silence'?1:3);
}
console.log('PASS old active Frost, changed reaction, copied/alternate-id/silence/double');
