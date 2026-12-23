import assert from 'node:assert/strict';
import {createSkillEngine} from '../rules/skill-engine.mjs';
const kinds=['move','attack','def','magic','trap'];
let count=0;
function fixture(version,source,stock,{copy=false,free=false,doubled=false,surcharge=false,frozen=false,used=false}={}){
 const u={id:copy?44:39,uid:1,p:0,pos:100,hp:30,atk:20,def:10,skillFrozen:frozen};
 if(copy)u.skillCopy={id:39,until:0,free,used:false};
 if(surcharge)u.skillStatus={surcharge:0};
 const p={crest:Object.fromEntries(kinds.map(k=>[k,k===source?stock:0]))};
 if(doubled)p.skillStatus={double:0};
 const s={skillRules:version,players:[p,{crest:{}}],units:[u],turn:0,winner:null,board:Array(247).fill(0),skillUsed:used?[1]:[]};
 return {u,p,s,e:createSkillEngine({state:s,ply:0,onCrestGain:()=>{throw Error('1 crest conversion must not be doubled by item');}})};
}
for(const version of [88,undefined])for(const from of kinds)for(const to of kinds)for(const stock of [0,1,2,3,10])for(const copy of [false,true])for(const doubled of [false,true])for(const surcharge of [false,true]){
 const {u,p,e}=fixture(version,from,stock,{copy,free:copy,doubled,surcharge});const price=(2+(surcharge?1:0))*(doubled?2:1);
 const valid=from!==to&&stock>=price;assert.equal(e.perform(u,{from,to},copy),valid);
 assert.equal(p.crest[from],stock-(valid?price:0));if(from!==to)assert.equal(p.crest[to],valid?1:0);
 if(valid)assert(!e.perform(u,{from,to},copy));assert(!u.skillMirror);count++;
}
for(const version of [70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87]){
 const {u,p,e}=fixture(version,'magic',2);assert(e.perform(u,{}));assert.equal(p.crest.magic,1);assert.equal(u.skillMirror,true);count++;
}
for(const x of [{frozen:true},{used:true}]){const {u,e}=fixture(88,'magic',2,x);assert(!e.perform(u,{from:'magic',to:'attack'}));count++;}
console.log('PASS',count,'exchange, copied, cost modifiers, same-kind/understock/reuse, and legacy mirror scenarios');
