import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSkillEngine} from '../rules/skill-engine.mjs';
const pt=(x,y)=>13*y+x, unit=(id,uid,p,x,y)=>({id,uid,p,pos:pt(x,y),hp:100,max:100,atk:20,def:10,facing:'right'}), crest=()=>({move:6,attack:6,def:6,magic:6,trap:6});
function fixture(n,version,id=63){
 const a=unit(id,1,0,4,8),e=unit(2,2,1,5,8);
 const allies=Array.from({length:n-1},(_,i)=>unit(0,i+3,0,i,5));
 return {a,e,s:{skillRules:version,turn:0,winner:null,units:[a,e,...allies],players:[{hp:3,crest:crest()},{hp:3,crest:crest()}],board:Array(247).fill(0),items:Array(247).fill(null),masters:[240,6],skillUsed:[]}};
}
const engine=s=>createSkillEngine({state:s,ply:0});
for(const v of [undefined,72])for(const [n,want] of [[1,20],[2,40],[3,50],[4,50],[5,50]]){
 const {a,e,s}=fixture(n,v);assert(engine(s).perform(a,{uid:e.uid}));assert.equal(100-e.hp,want);assert.equal(s.players[0].crest.magic,3);
}
for(const v of [70,71]){const {a,e,s}=fixture(3,v);assert(engine(s).perform(a,{uid:e.uid}));assert.equal(100-e.hp,60)}
{const {a,e,s}=fixture(5,72,55);assert(engine(s).perform(a,{uid:e.uid}));assert.equal(100-e.hp,20)}
for(const [copyId,expectedCost] of [[44,4],[64,2]]){
 const {a,e,s}=fixture(4,72,copyId);s.grave=[{id:63,uid:99,p:1}];
 const rules=engine(s);assert(rules.perform(a,{id:63}));assert(rules.perform(a,{uid:e.uid},true));assert.equal(100-e.hp,50);assert.equal(s.players[0].crest.magic,6-expectedCost);
}
{const {a,s}=fixture(3,72);a.pos=pt(6,1);s.units=s.units.filter(v=>v.p===0);assert.equal(engine(s).choices(a).length,0);assert.equal(s.players[1].hp,3)}
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),bundle=readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8');
const packed=bundle.match(/^const HTML=(.+);$/m);assert.equal(JSON.parse(packed[1]),html);
const impl="case 'damageArmy':{const damage=allies(u).length*20;hurt(u,e,state.skillRules===70||state.skillRules===71?damage:Math.min(damage,50));break;}";
assert(html.includes(impl));assert(bundle.includes(impl));
for(const value of ['最大50','max 50','最多50点'])assert(html.includes(value));
assert(html.includes('skillRules:72'));assert.equal((html.match(/data-release-version="v72"/g)||[]).length,2);
console.log('PASS v72: 20/40/50 cap, both Fox copies, normal unchanged, no core targeting, v70/v71 uncapped, exact compiled client/server rule and JA/EN/zh text parity.');
