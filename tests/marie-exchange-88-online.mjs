import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const roster=JSON.parse(readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8').split('\n').find(l=>l.startsWith('const ROSTER=')).slice(13,-1));
async function api(action,data){const res=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify(data)}),{DB});return {status:res.status,...await res.json()}}
const deck=[0,1,2,3,4,5,6,7,8,39,50,9,10,11,12],kinds=['move','attack','def','magic','trap'];
let count=0;
for(const side of [0,1])for(const from of kinds)for(const to of kinds.filter(k=>k!==from)){
 const h=await api('create',{deck,skillRules:88});assert.equal(h.status,200,h.error);assert.equal((await api('join',{code:h.code,deck,skillRules:87})).status,409);const g=await api('join',{code:h.code,deck,skillRules:88});assert.equal(g.status,200,g.error);
 const raw=()=>JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(h.code).state),save=s=>sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),h.code);
 const s=raw();s.turn=side;s.seq=1;s.units=[{...roster[39],uid:1,p:side,pos:100,max:roster[39].hp,facing:'front'}];s.board.fill(0);s.players[side].crest=Object.fromEntries(kinds.map(k=>[k,k===from?2:0]));save(s);
 const req=(action,p,body={})=>api(action,{code:h.code,token:(p?g:h).token,...body});
 const v=await req('poll',side);const act=(choice)=>req('skill',side,{rev:v.rev,state:v.state,unit:1,choice});
 assert.equal((await act({from,to:from})).status,400);assert.equal((await act({from:to,to:from})).status,400);
 const applied=await act({from,to});assert.equal(applied.status,200,applied.error);assert.equal(applied.state.players[side].crest[from],0);assert.equal(applied.state.players[side].crest[to],1);assert.equal(applied.state.units[0].skillMirror,undefined);
 const opp=await req('poll',1-side);assert.equal(opp.state.players[side].crest[to],1);
 assert.equal((await req('skill',side,{rev:applied.rev,state:applied.state,unit:1,choice:{from,to}})).status,400);count++;
}
console.log('PASS',count,'room exchanges; both seats and every directed pair, invalid same type/understock, replay, mixed version rejected, other seat projection');
