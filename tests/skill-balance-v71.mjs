import assert from 'node:assert/strict';
import {createSkillEngine} from '../rules/skill-engine.mjs';
const W=13,at=(x,y)=>y*W+x;
const unit=(id,uid,p,x,y,facing='right')=>({id,uid,p,pos:at(x,y),hp:50,max:50,atk:20,def:10,facing});
const crest=()=>({move:6,attack:6,def:6,magic:6,trap:6});
function board(...units){return {skillRules:71,turn:0,winner:null,units,players:[{hp:3,crest:crest()},{hp:3,crest:crest()}],board:Array(247).fill(0),items:Array(247).fill(null),masters:[240,6],skillUsed:[]}}
const e=(state,ply=0,extra={})=>createSkillEngine({state,ply,itemIds:[26,27],pickRandomItem:()=>26,...extra});
{
 const a=unit(50,1,0,5,8),b=unit(66,2,0,5,10),s=board(a,b);
 s.items[at(5,7)]=27; // Existing item from ordinary rare summon, not attributed to a skill.
 assert(e(s).perform(b,{id:27}));assert(e(s).perform(a,{}));
 const first=at(6,8),second=at(6,10);
 assert.equal(e(s).itemLockPos(a),first);assert.equal(e(s).itemLockPos(b),second);assert.equal(s.players[0].crest.magic,3);
 a.pos=at(4,8);b.pos=at(4,10);s.skillUsed=[];
 assert.deepEqual(e(s,2).choices(a),[]);assert.deepEqual(e(s,2).choices(b),[]);
 s.items[first]=null;
 assert(e(s,2).perform(a,{}));assert.deepEqual(e(s,2).choices(b),[]);
 assert.equal(s.items[at(5,7)],27);
 const old=board(unit(50,1,0,5,8));old.skillRules=70;assert(e(old).perform(old.units[0],{}));old.units[0].pos--;old.skillUsed=[];
 assert(e(old,2).perform(old.units[0],{}));
}
{
 const d=unit(54,1,0,5,8), foe=unit(50,2,1,7,8),s=board(d,foe);
 s.board[at(5,6)]=-1;
 const ed=e(s);const options=ed.choices(d).map(o=>o.pos);
 assert(options.includes(at(5,11)));assert(options.includes(at(6,8)));
 for(const i of [at(7,8),at(8,8),at(6,9),at(5,6),at(5,12)])assert(!options.includes(i));
 assert.equal(ed.perform(d,{pos:at(6,9)}),false);assert.equal(s.players[0].crest.move,6);
 assert(ed.perform(d,{pos:at(5,11)}));assert.equal(d.pos,at(5,11));assert.equal(s.players[0].crest.move,5);assert.equal(foe.hp,50);
 assert.equal(ed.moveCost(d,3),3);assert.equal(ed.perform(d,{pos:at(5,14)}),false);
 d.skillFrozen=true;s.skillUsed=[];assert.deepEqual(ed.choices(d),[]);
}
{
 const d=unit(54,1,0,5,8),s=board(d);s.items[at(6,8)]=26;
 let landing;const ed=e(s,0,{onDashLand:(u,from)=>{landing=[u.pos,from]}});
 assert(ed.choices(d).some(o=>o.pos===at(6,8)));assert(!ed.choices(d).some(o=>o.pos===at(7,8)));
 assert(ed.perform(d,{pos:at(6,8)}));assert.deepEqual(landing,[at(6,8),at(5,8)]);
}
{
 const a=unit(48,1,0,6,3),near=unit(42,2,1,9,6),far=unit(42,3,1,10,3),friend=unit(42,4,0,6,4),s=board(a,near,far,friend);
 assert(e(s).perform(a,{}));assert.deepEqual([near.hp,far.hp,friend.hp,s.players[1].hp,s.players[0].crest.attack],[40,50,40,3,5]);
}
{
 const d=unit(62,1,0,5,8),foe=unit(50,2,1,10,8),s=board(d,foe);
 assert(e(s).perform(d,{pos:at(9,8),hit:2}));assert.equal(foe.hp,30);assert.equal(s.players[0].crest.move,4);
}
console.log('PASS v71: skill item identity and rare-summon exception; Dullahan straight paths, obstacles, hard stop, limits and actual movement cost; Stein 7×7 boundary vs core, rare charge unchanged.');
