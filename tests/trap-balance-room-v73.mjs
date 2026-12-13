import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const api=async(a,body)=>{const r=await app.fetch(new Request('https://game.test/api/room/'+a,{method:'POST',body:JSON.stringify(body)}),{DB});return {status:r.status,...await r.json()}};
const deck=[36,44,51,64,...Array.from({length:11},(_,i)=>i)];
for(const version of [72,73]){
 const h=await api('create',{deck,skillRules:version});assert.equal(h.status,200);
 assert.equal((await api('join',{deck,code:h.code,skillRules:version===72?73:72})).status,409);
 const g=await api('join',{deck,code:h.code,skillRules:version});assert.equal(g.status,200);
 let r=g;
 const s=g.state;
 const place=(id,tile)=>{const p=s.players[0];p.pool=p.pool.filter(x=>x!==id);p.summons++;s.board[tile]=0;s.units.push({p:0,id,uid:++s.seq,pos:tile,hp:30,facing:'right'});return s.seq};
 const uid=place(51,108);
 s.players[0].crest.magic=3;s.players[0].crest.trap=3;s.players[1].crest.move=3;
 r=await api('skill',{code:h.code,token:h.token,rev:r.rev,state:s,unit:uid,choice:{crest:'move'}});
 assert.equal(r.status,200,JSON.stringify(r));
 assert.equal(r.state.players[0].crest.magic,version===72?2:3);
 assert.equal(r.state.players[0].crest.trap,version===73?2:3);
 const other=await api('poll',{code:h.code,token:g.token});assert.deepEqual(other.state.players[0].crest,r.state.players[0].crest);
}
console.log('PASS: v73 room uses Trap; v72 still uses Magic. Two-seat results synchronized.');
