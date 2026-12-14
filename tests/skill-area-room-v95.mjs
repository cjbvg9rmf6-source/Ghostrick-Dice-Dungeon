import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
async function api(action,data){
 const res=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify(data)}),{DB});
 return {status:res.status,...await res.json()};
}
function save(code,s){sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),code)}
function raw(code){return JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(code).state)}
const deck78=[48,...Array.from({length:14},(_,i)=>i)];
for(const side of [0,1]){
 const host=await api('create',{deck:deck78,skillRules:78});
 assert.equal(host.status,200,host.error);
 assert.equal((await api('join',{deck:deck78,code:host.code,skillRules:77})).status,409);
 const guest=await api('join',{deck:deck78,code:host.code,skillRules:78});
 assert.equal(guest.status,200,guest.error);
 const code=host.code,tokens=[host.token,guest.token],s=raw(code);
 const html=readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8');
 const roster=JSON.parse(html.split('\n').find(l=>l.startsWith('const ROSTER=')).slice(13,-1));
 const unit=(uid,id,p,pos)=>({...roster[id],uid,p,pos,hp:roster[id].hp,max:roster[id].hp,facing:'front'});
 const actorPos=side===0?109:137,cell=i=>side===0?i:246-i;
 assert.equal(actorPos,cell(109));
 s.turn=side;s.board.fill(0);s.seq=4;s.players[side].crest.attack=3;
 s.units=[unit(1,48,side,actorPos),unit(2,2,1-side,cell(110)),unit(3,3,side,cell(122)),unit(4,4,1-side,cell(124))];
 s.units[1].hp=4; // Lethal hit must still display its 10 damage.
 s.items[cell(125)]={id:26,side:1-side,revealed:false};
 save(code,s);
 const request=(action,p,data={})=>api(action,{code,token:tokens[p],...data});
 const actor=await request('poll',side);
 assert.deepEqual(actor.state.items[cell(125)],{covered:true});
 const cast=pos=>request('skill',side,{rev:1,state:actor.state,unit:1,choice:{pos}});
 assert.equal((await cast(cell(108))).status,400);
 assert.equal((await cast(cell(124))).status,400);
 const done=await cast(cell(123));
 assert.equal(done.status,200,done.error);
 assert.equal(done.state.players[side].crest.attack,2);
 assert.deepEqual(done.state.units.map(u=>[u.uid,s.units.find(before=>before.uid===u.uid).hp-u.hp]),[[1,0],[3,10],[4,0]]);
 const fx=(await request('poll',1-side)).state.fx.find(e=>e.kind==='skill-effect');
 assert.equal(fx.caster,actorPos);
 assert.deepEqual(fx.marks,[[110,10],[122,10]].map(([pos,dmg])=>({pos:cell(pos),tone:'damage',dmg})));
}
console.log('PASS v78 both seats: 2×2 validation, hits, effect recipients, masked items, and old-room isolation');
