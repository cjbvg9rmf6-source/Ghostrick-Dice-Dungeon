import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const api=async(a,body)=>{const r=await app.fetch(new Request('https://game.test/api/room/'+a,{method:'POST',body:JSON.stringify(body)}),{DB});return {status:r.status,...await r.json()}};
const deck=[63,67,...Array.from({length:13},(_,i)=>i)];
const h=await api('create',{deck,skillRules:72});
assert.equal((await api('join',{deck,code:h.code,skillRules:71})).status,409);
const g=await api('join',{deck,code:h.code,skillRules:72});
const server=(r,action,p,args={})=>api(action,{code:h.code,token:p===0?h.token:g.token,rev:r.rev,...args});
function deploy(s,p,id,tile,hp){const pl=s.players[p];pl.pool=pl.pool.filter(v=>v!==id);pl.summons++;s.board[tile]=p;s.units.push({p,id,uid:++s.seq,pos:tile,hp,facing:'right'});return s.seq}
async function pass(r,p,s){s.turn=1-p;if(p===1)s.round++;const res=await server(r,'turn',p,{state:s});assert.equal(res.status,200);return res}
let s=g.state;const sid=deploy(s,0,63,108,30);
s.players[0].crest.magic=6;
let r=await pass(g,0,s);s=r.state;const target=deploy(s,1,67,109,60);r=await pass(r,1,s);
s=r.state;deploy(s,0,0,94,30);r=await pass(r,0,s);r=await pass(r,1,r.state);
s=r.state;deploy(s,0,1,93,20);
const attack=await server(r,'skill',0,{state:s,unit:sid,choice:{uid:target}});
assert.equal(attack.status,200);assert.equal(attack.state.units.find(v=>v.uid===target).hp,10);
assert.equal(attack.state.players[0].crest.magic,3);
const other=await server(attack,'poll',1);assert.equal(other.state.units.find(v=>v.uid===target).hp,10);
console.log('PASS v72 game rooms: version separation, three legal allies, cap 50, magic3 spent, HP10 synchronized to guest.');
