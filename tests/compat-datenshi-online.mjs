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
const deck=[0,1,2,3,4,5,6,7,8,66,50,9,10,11,12];
async function pair(version=84){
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
 for(const last of [66,50]){
  const [req,save,raw]=await pair(version);const s=raw();
  s.turn=side;s.seq=9;s.units=deck.slice(0,9).map((id,i)=>unit(id,i+1,side,65+i));s.units.forEach(u=>s.board[u.pos]=side);
  s.players[side].summons=9;s.players[side].pool=deck.slice(9);save(s);
  const before=(await req('poll',side)).state;
  const proof=structuredClone(before);proof.winner=side;
  assert.equal((await req('turn',side,{rev:1,state:proof})).status,400);
  const tiles=[78,79,80,91,92,93];for(const p of tiles)before.board[p]=side;
  before.players[side].pool=before.players[side].pool.filter(id=>id!==last);
  before.players[side].summons++;
  before.units.push(unit(last,10,side,79));before.seq++;
  const done=await req('item-sync',side,{rev:1,state:before});assert.equal(done.status,200,done.error);
  const expected=last===66?side:null;
  assert.equal(done.state.winner,expected);assert.equal((await req('poll',1-side)).state.winner,expected);
  assert.equal(done.state.players[1-side].hp,3);
  if(last===66){assert.equal(done.state.winnerReason,'tenNamesWin');assert.equal((await req('item-sync',side,{rev:2,state:done.state})).status,409)}
 }
 const [req,save,raw]=await pair(version);const s=raw();s.turn=side;s.seq=1;s.units=[unit(50,1,side,100)];s.board[100]=s.board[101]=side;s.players[side].crest.magic=7;save(s);
 const state=(await req('poll',side)).state;
 const a=await req('skill',side,{rev:1,state,unit:1,choice:{id:27,pos:101}});assert.equal(a.status,200,a.error);
 assert.deepEqual(a.state.items[101],{id:27,revealed:false});assert.equal(a.state.players[side].crest.magic,6);
 assert.deepEqual((await req('poll',1-side)).state.items[101],{covered:true});
}
console.log('PASS built Worker / SQLite: selected item on both seats; ninth/no rare vs tenth/rare; winner sync and normal heart state');
