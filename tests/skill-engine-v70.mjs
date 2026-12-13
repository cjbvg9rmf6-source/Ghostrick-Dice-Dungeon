import assert from 'node:assert/strict';
import {skillCatalog} from '../rules/skill-catalog.mjs';
import {createSkillEngine} from '../rules/skill-engine.mjs';
const W=13,pos=(x,y)=>y*W+x;
const pool=(n=10)=>({move:n,attack:n,def:n,magic:n,trap:n});
const u=(id,uid,p,x,y,hp=50)=>({id,uid,p,pos:pos(x,y),hp,max:70,atk:20,def:10,facing:'right'});
const base=(id)=>{
 const a=u(id,1,0,5,8),b=u(1,2,1,6,8),ally=u(3,3,0,5,7,30),far=u(13,4,1,8,8);
 return {a,b,ally,far,s:{masters:[240,6],board:Array(247).fill(0),items:Array(247).fill(null),units:[a,b,ally,far],players:[{crest:pool()},{crest:pool()}],turn:0,skillRules:70,winner:null,grave:[],skillUsed:[]}};
};
const eng=(s,ply=0)=>createSkillEngine({state:s,ply,itemIds:[26,27],pickRandomItem:()=>26});
let n=0;
function check(id,pick,verify,setup){
 const f=base(id);setup?.(f);const k=skillCatalog[id].skill,e=eng(f.s);
 const choices=e.choices(f.a);
 assert.ok(choices.length,`skill ${id} eligible`);
 assert.ok(e.perform(f.a,pick?.(choices,f)??choices[0]),`skill ${id} applied`);
 assert.equal(e.perform(f.a,choices[0]),false,`skill ${id} once per turn`);
 assert.ok(Object.values(f.s.players[0].crest).every(v=>v>=0));
 assert.ok(f.s.players[0].crest[k.type]<=10-k.cost);
 verify(f,e);n++;
}
check(36,c=>c[0],({s,b})=>{assert.equal(eng(s,0).moveCost(b,1),1);assert.equal(eng(s,1).moveCost(b,1),2);assert.equal(eng(s,2).moveCost(b,1),1)});
check(37,null,({s})=>assert.deepEqual([s.players[0].crest.move,s.players[1].crest.move],[11,0]),({s})=>s.players[1].crest.move=1);
check(38,null,({a,s})=>{assert.equal(eng(s,2).effectiveDefense(a),20);assert.equal(eng(s,3).effectiveDefense(a),10)});
check(39,null,({a})=>assert.equal(a.skillMirror,true));
check(41,null,({b,s})=>{assert.equal(eng(s,3).moveCost(b,1),Infinity);assert.equal(eng(s,4).moveCost(b,1),1)});
check(42,null,({a,s})=>assert.equal(eng(s,40).effectiveAttack(a),25));
check(43,null,({a,b,s})=>{assert.equal(eng(s,40).effectiveAttack(b),15);assert.equal(eng(s,40).effectiveDefense(a),15)});
check(44,null,({s,a},e)=>{assert.equal(e.copied(a).op,'claw');assert(e.perform(a,{},true));assert.equal(s.players[0].crest.attack,9);assert.equal(e.perform(a,{},true),false)},({s})=>s.grave.push({id:42,uid:5,p:1}));
check(45,null,({s,a,ally})=>{assert.equal(eng(s,2).moveCost(ally,2),1);assert.equal(eng(s,2).moveCost(a,2),2);assert.equal(eng(s,3).moveCost(ally,2),2)});
check(47,c=>c[1],({ally,s})=>assert.equal(eng(s,50).effectiveAttack(ally),30));
check(48,null,({s,b,ally,far})=>{assert.deepEqual([b.hp,ally.hp,far.hp],[40,20,40]);assert.equal(s.players[1].hp,3)},({s})=>s.players[1].hp=3);
check(50,null,({s})=>assert.equal(s.items[pos(6,8)],26),({s,b})=>s.units=s.units.filter(x=>x!==b));
check(51,c=>c.find(x=>x.crest==='def'),({s})=>assert.equal(s.players[1].crest.def,0),({s})=>s.players[1].crest.def=1);
check(52,()=>({count:3}),({s,b,far,ally})=>assert.deepEqual([s.players[0].crest.trap,b.hp,far.hp,ally.hp],[7,44,44,30]));
check(53,c=>c[1],({s,ally})=>{assert.equal(eng(s,1).adjustedDamage(ally,45),15);assert.equal(eng(s,3).adjustedDamage(ally,45),45)});
check(54,null,({s,a})=>{assert.equal(eng(s).moveCost(a,3),1);assert.equal(eng(s,1).moveCost(a,3),3)});
check(55,null,({b})=>assert.equal(b.hp,30));
check(57,c=>c.find(x=>x.kind==='heal'&&x.uid===3),({ally})=>assert.equal(ally.hp,40));
check(57,c=>c.find(x=>x.kind==='damage'),({b})=>assert.equal(b.hp,40));
check(58,null,({s})=>assert.equal(s.players[0].crest.move,12));
check(59,null,({b,s})=>{assert.equal(eng(s).scale(b),1);assert.equal(eng(s,1).scale(b),2);assert.equal(eng(s,2).scale(b),1)});
check(60,null,({b,s})=>{assert.equal(eng(s).silenced(b),false);assert.equal(eng(s,1).silenced(b),true);assert.equal(eng(s,2).silenced(b),false)});
check(61,null,({b})=>assert.equal(b.hp,45));
check(62,c=>c.find(x=>x.hit===2),({a,b})=>{assert.equal(a.pos,pos(5,8));assert.equal(b.hp,30)});
check(62,c=>c.find(x=>x.hit===null&&x.pos===pos(10,8)),({a})=>assert.equal(a.pos,pos(10,8)),({s,b,far})=>s.units=s.units.filter(x=>x!==b&&x!==far));
check(63,null,({b})=>assert.equal(b.hp,10));
check(64,null,({s,a},e)=>{assert(e.perform(a,{},true));assert.equal(s.players[0].crest.attack,10)},({s})=>s.grave.push({id:42,uid:5,p:1}));
check(66,c=>c.find(x=>x.id===27),({s})=>assert.equal(s.items[pos(6,8)],27),({s,b})=>s.units=s.units.filter(x=>x!==b));
check(67,null,({s,a,b},e)=>{assert.equal(eng(s,1).silenced(b),true);e.regeneration(0);e.regeneration(0);assert.equal(a.hp,60);eng(s,2).regeneration(0);assert.equal(a.hp,70)});
{
 const {a,b,s}=base(40);const e=eng(s);e.hurt(b,a,100);assert.equal(s.units.includes(a),false);assert.equal(s.players[0].crest.magic,10);
 assert(e.answerDefeat(true,0));assert.equal(s.players[0].crest.magic,8);assert.equal(eng(s,20).moveCost(b,1),Infinity);assert(eng(s,20).silenced(b));
 const no=base(40);const en=eng(no.s);en.hurt(no.b,no.a,100);assert(en.answerDefeat(false,0));assert.equal(no.s.players[0].crest.magic,10);assert(!en.silenced(no.b));
}
{
 const {a,s}=base(46);assert.equal(eng(s).effectiveAttack(a),40);
 const half=base(49),full=base(65);eng(half.s).hurt(half.a,half.b,15);eng(full.s).hurt(full.a,full.b,15);
 assert.equal(half.a.hp,57.5);assert.equal(full.a.hp,65);
}
console.log(`PASS ${n} action cases plus Snow Woman defeat choice, Mummy, Alucard variants, and turn effects (isolated rules only)`);
