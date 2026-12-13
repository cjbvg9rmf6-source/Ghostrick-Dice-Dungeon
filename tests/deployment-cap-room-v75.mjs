import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const req=async(action,data)=>{const res=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify(data)}),{DB});return {status:res.status,...await res.json()}};
const deck=Array.from({length:15},(_,n)=>n);
for(const [version,chosen,limit] of [[74,12,10],[75,undefined,10],[75,11,11],[75,12,12]]){
 const host=await req('create',{deck,skillRules:version,rules:{deploymentCap:chosen}});
 assert.equal(host.status,200);
 const guest=await req('join',{deck,code:host.code,skillRules:version,rules:{deploymentCap:10}});
 assert.equal(guest.status,200);assert.equal(guest.state.rules.deploymentCap??10,limit);
 const turn=(r,p,state)=>req('turn',{code:host.code,token:p===0?host.token:guest.token,rev:r.rev,state});
 let last=guest;
 const next=(r,p,placements=1)=>{const s=structuredClone(r.state);for(let j=0;j<placements;j++){const unit=s.players[p].pool.shift();s.players[p].summons++;const pos=40+s.seq;s.board[pos]=p;s.units.push({uid:++s.seq,id:unit,pos,p,hp:10})}s.turn=1-p;s.round+=p;return s};
 if(version===75){const amended=next(last,0,0);amended.rules.deploymentCap=limit===10?12:10;assert.equal((await turn(last,0,amended)).status,400);}
 for(let i=0;i<limit;i++)for(const side of [0,1]){
  const r=await turn(last,side,next(last,side));
  assert.equal(r.status,200,String(i+1)+' / '+limit+': '+r.error);
  assert.equal(r.state.players[side].summons,i+1);
  last=r;
 }
 assert.equal(last.state.seq,2*limit);assert.equal(last.state.units.length,2*limit);
 assert.equal(last.state.players[0].pool.length,15-limit);
 assert.equal((await turn(last,0,next(last,0))).status,400);
 const poll=await req('poll',{code:host.code,token:guest.token});assert.deepEqual(poll.state,last.state);
}
console.log('PASS: default 10 and selected 11/12, 1 deployment per turn, both seats synced, 24 units supported, host choice immutable, legacy room stays 10.');
