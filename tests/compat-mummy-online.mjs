import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const roster=JSON.parse(readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8').split('\n').find(l=>l.startsWith('const ROSTER=')).slice(13,-1));
const unit=(id,uid,p,pos)=>({...roster[id],p,uid,pos,max:roster[id].hp,facing:p===0?'back':'front'});
async function api(action,data){const res=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify(data)}),{DB});return {status:res.status,...await res.json()}}
const deck=[46,24,0,1,2,3,4,5,6,7,8,9,10,11,12];
async function pair(version=80){
 const h=await api('create',{deck,skillRules:version});
 const g=await api('join',{code:h.code,deck,skillRules:version});
 assert.equal(g.status,200,g.error);
 return [
 (action,side,body={})=>api(action,{code:h.code,token:(side?g:h).token,...body}),
 s=>sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),h.code),
 ()=>JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(h.code).state)
 ];
}

for(const version of [80,81,82,83,84,85,86,87])for(const side of [0,1]){
 const [req,save,raw]=await pair(version);const s=raw(),at=(x,y)=>side===0?y*13+x:246-(y*13+x);
 s.turn=side;s.seq=4;s.board.fill(0);s.units=[unit(46,1,side,at(5,8)),unit(24,2,1-side,at(6,8)),unit(0,3,side,at(5,10)),unit(1,4,1-side,at(4,7))];
 s.players[side].crest.attack=3;s.players[1-side].crest.def=0;
 save(s);const before=(await req('poll',side)).state;
 const done=await req('attack',side,{rev:1,state:before,attacker:1,defender:2});assert.equal(done.status,200,done.error);
 const dmg=[82,83,86,87].includes(version)?50:30;
 assert.equal(done.state.units.find(x=>x.uid===2).hp,60-dmg);assert.equal(done.state.players[side].crest.attack,2);
 const other=await req('poll',1-side);assert.equal(other.state.units.find(x=>x.uid===2).hp,60-dmg);
 console.log('PASS rule',version,'side',side,'damage',dmg);
}
const h=await api('create',{deck,skillRules:82});assert.equal(h.status,200);
assert.equal((await api('join',{deck,code:h.code,skillRules:80})).status,409);
console.log('PASS mixed rule room blocked');
