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
for(const side of [0,1])for(const version of [88,91]){
 // Full health Fairy target and cure, then new turn; snapshots cannot forge HP.
 const f=unit(57,1,side,100),a=unit(11,2,side,101),r=unit(67,3,side,104);
 const x=await pair(version,side,[f,a,r]);let s=x.raw();s.items[102]={id:27,side,revealed:false};x.save(s);
 let v=await x.req('poll',side);
 const healing=await x.req('skill',side,{rev:v.rev,state:v.state,unit:1,choice:{uid:2,kind:'heal'}});
 assert.equal(healing.status,[88,91].includes(version)?200:400,healing.error);
 v=await x.req('poll',side);
 assert.equal(v.state.units.find(u=>u.uid===2).hp,a.hp+([88,91].includes(version)?10:0));
 const move=await x.req('item-move',side,{rev:v.rev,state:v.state,uid:2,path:[101,102]});
 assert.equal(move.status,200,move.error);assert.equal(move.state.units.find(u=>u.uid===2).hp,a.hp+([88,91].includes(version)?30:0));
 const fake=structuredClone(move.state);fake.units.find(u=>u.uid===2).hp+=999;
 assert.equal((await x.req('item-sync',side,{rev:move.rev,state:fake})).status,400);
 let next=structuredClone(move.state);next.turn=1-side;next.round+=side;
 const turn=await x.req('turn',side,{rev:move.rev,state:next});assert.equal(turn.status,200,turn.error);
 const other=await x.req('poll',1-side);
 assert.equal(other.state.units.find(u=>u.uid===2).hp,a.hp+([88,91].includes(version)?30:0));
 assert.equal(other.state.units.find(u=>u.uid===3).hp,r.hp+([88,91].includes(version)?10:0));
 assert.equal(other.state.players[side].hp,3);
 for(const id of [49,65]){
  const actor=unit(id,1,side,100),enemy=unit(11,2,1-side,101);actor.atk+=40+(id===65&&version===88?10:0);enemy.hp=200;
  const y=await pair(version,side,[actor,enemy]);const q=y.state;
  const hit=await y.req('attack',side,{rev:q.rev,state:q.state,attacker:1,defender:2});assert.equal(hit.status,200,hit.error);
  const dmg=hit.state.fx.find(e=>e.kind==='hit').dmg;assert(dmg>0);
  const expect=actor.hp+(version===91?(id===49?5:10):dmg*(id===49?.5:1));
  assert.equal(hit.state.units.find(u=>u.uid===1).hp,expect);
  const poll=await y.req('poll',1-side);assert.equal(poll.state.units.find(u=>u.uid===1).hp,expect);
 }
 console.log('PASS seat',side,'rules',version,'Fairy',healing.status,'Cure + regen + leech, forged HP reject, room switch and old compatibility');
}
