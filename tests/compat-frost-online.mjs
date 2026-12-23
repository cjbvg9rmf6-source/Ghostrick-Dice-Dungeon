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
const deck=[0,1,2,3,4,5,6,7,8,66,50,38,9,10,11];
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

for(const side of [0,1])for(const rules of [80,81,82,83,84,85,86,87])for(const stock of [0,1,2,5])for(const count of [0,1,2,3]){
 const [req,save,raw]=await pair(rules);const s=raw();s.turn=side;s.seq=2;
 const a=unit(5,1,side,109),d=unit(38,2,1-side,110);s.units=[a,d];s.board[109]=side;s.board[110]=1-side;
 s.players[side].crest.attack=2;s.players[1-side].crest.def=stock;
 s.players[side].summons=1;s.players[1-side].summons=1;
 s.players[side].pool=s.players[side].pool.filter(id=>id!==5);s.players[1-side].pool=s.players[1-side].pool.filter(id=>id!==38);
 save(s);const before=(await req('poll',side)).state;
 const hit=await req('attack',side,{rev:1,state:before,attacker:1,defender:2});assert.equal(hit.status,200,hit.error);
 if(!stock){assert.equal(hit.state.pendingAttack,undefined);assert.equal(hit.state.fx[0].dmg,a.atk);continue;}
 assert.ok(hit.state.pendingAttack);
 if(rules<84){
  assert.notEqual((await req('defense',1-side,{rev:2,crestCount:1})).status,200);
  const done=await req('defense',1-side,{rev:2,use:!!count});assert.equal(done.status,200,done.error);
  assert.equal(done.state.fx[0].dmg,Math.max(0,a.atk-(count?d.def:0)));continue;
 }
 const max=Math.min(stock,Math.ceil(a.atk/10));
 for(const bad of [-1,0.5,max+1])assert.notEqual((await req('defense',1-side,{rev:2,crestCount:bad})).status,200);
 assert.notEqual((await req('defense',side,{rev:2,crestCount:0})).status,200);
 assert.notEqual((await req('defense',1-side,{rev:2,use:false,crestCount:0})).status,200);
 const spend=Math.min(max,count),done=await req('defense',1-side,{rev:2,crestCount:spend});assert.equal(done.status,200,done.error);
 assert.equal(done.state.fx[0].dmg,Math.max(0,a.atk-10*spend));
 assert.equal(done.state.players[1-side].crest.def,stock-spend);assert.equal(done.state.players[side].crest.attack,1);
 assert.equal(done.state.pendingAttack,undefined);assert.equal((await req('poll',side)).state.fx[0].dmg,done.state.fx[0].dmg);
 const replay=await req('defense',1-side,{rev:2,crestCount:spend});assert.equal(replay.state.players[1-side].crest.def,stock-spend);
}
console.log('PASS SQLite Worker 256 attack fixtures: both seats, rules80–87, 0/1/2/5 stock, partial/zero/full guard, forgery and replay rejection');
