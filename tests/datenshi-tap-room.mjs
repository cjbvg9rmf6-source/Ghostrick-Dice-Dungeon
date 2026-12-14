import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const req=async(action,data)=>{const res=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify(data)}),{DB});return {status:res.status,...await res.json()}};
const deck=[50,66,...Array.from({length:13},(_,i)=>i)];
for(const version of [75,76])for(const p of [0,1]){
 const host=await req('create',{deck,skillRules:version,rules:{deploymentCap:12}});
 const guest=await req('join',{deck,code:host.code,skillRules:version});
 assert.equal(guest.status,200);assert.equal(guest.state.rules.deploymentCap,12);
 const s=guest.state;
 s.turn=p;s.board.fill(p);s.board[113]=-1;
 s.players[p].pool=s.players[p].pool.filter(x=>x!==66);
 s.players[p].summons=1;s.players[p].crest.magic=7;
 s.units=[{uid:1,p,id:66,pos:100,hp:10,facing:'right'},{uid:2,p:1-p,id:0,pos:87,hp:10,facing:'left'}];
 s.seq=2;s.items[101]=27;
 sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),host.code);
 const token=p?guest.token:host.token,other=p?host.token:guest.token;
 const skill=(state,choice,rev=guest.rev)=>req('skill',{code:host.code,token,rev,state,unit:1,choice});
 if(version===76){
  for(const choice of [{id:26},{id:26,pos:101},{id:26,pos:87},{id:26,pos:113},{id:26,pos:86},{id:26,pos:98},{id:0,pos:99}])assert.equal((await skill(s,choice)).status,400,JSON.stringify(choice));
 }else{s.items[101]=null;sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),host.code)}
 const r=await skill(s,version===76?{id:26,pos:99}:{id:26});
 assert.equal(r.status,200,r.error);
 const placed=version===76?99:101;
 assert.equal(r.state.items[placed],26);assert.equal(r.state.skillItemOwners[placed],1);assert.equal(r.state.players[p].crest.magic,5);
 assert.deepEqual((await req('poll',{code:host.code,token:other})).state,r.state);
 const next=r.state;next.skillUsed=[];
 sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(next),host.code);
 assert.equal((await skill(next,version===76?{id:26,pos:99}:{id:26},r.rev)).status,400);
}
console.log('PASS: built room routes, both seats, checked destinations and item IDs, crest, placement ownership, synced state, existing old-room rules retained.');
