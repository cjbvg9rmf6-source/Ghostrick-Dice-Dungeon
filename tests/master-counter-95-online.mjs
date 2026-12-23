import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const roster=JSON.parse(readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8').split('\n').find(l=>l.startsWith('const ROSTER=')).slice(13,-1));
const unit=(id,uid,p,pos)=>({...roster[id],p,uid,pos,max:roster[id].hp,facing:'front'});
async function api(action,data){const res=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify(data)}),{DB});return {status:res.status,...await res.json()}}
const deck=[0,1,2,3,4,5,6,7,8,66,50,9,10,11,12];
async function pair(version,side,units){
 const h=await api('create',{deck,skillRules:version}); const wrong=await api('join',{code:h.code,deck,skillRules:version===81?80:81});assert.equal(wrong.status,409);
 const g=await api('join',{code:h.code,deck,skillRules:version});assert.equal(g.status,200,g.error);
 const save=s=>sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),h.code);
 const raw=()=>JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(h.code).state);
 const s=raw();s.turn=side;s.seq=units.length;s.units=units;s.board.fill(0);s.players[side].crest={move:10,attack:10,magic:10,def:0,trap:0};s.players[1-side].crest.def=0;save(s);
 const req=(action,p,body={})=>api(action,{code:h.code,token:(p?g:h).token,...body});
 const state=await req('poll',side);return {req,save,raw,state};
}

for(const side of [0,1])for(const version of [91,93,95])for(const id of [60,67]){
 const a=unit(42,1,side,100),b=unit(42,2,side,102),m=unit(id,3,1-side,104); if(id===67&&version!==95)m.atk=50;
 const x=await pair(version,side,[a,b,m]);let s=x.raw();s.players[side].crest.attack=3;s.players[1-side].crest.def=4;x.save(s);
 let q=await x.req('poll',side);
 for(const uid of [1,2]){
  q=await x.req('skill',side,{rev:q.rev,state:q.state,unit:uid,choice:{}});assert.equal(q.status,200,q.error);
  assert.equal(q.state.units.find(u=>u.uid===uid).skillAtk??0,[93,95].includes(version)&&uid===1?0:5);
  assert.equal(q.state.players[1-side].crest.def,[93,95].includes(version)?2:4);
  const other=await x.req('poll',1-side);
  assert.equal(other.state.units.find(u=>u.uid===uid).skillAtk??0,[93,95].includes(version)&&uid===1?0:5);
 }
 console.log('PASS seat',side,'rule',version,'master',id);
}
