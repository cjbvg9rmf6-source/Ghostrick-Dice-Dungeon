import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
import {withDieCopies} from '../rules/dice-copies.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return{bind(...p){return{async first(){return st.get(...p)},async run(){return{meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const roster=withDieCopies(JSON.parse(readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8').split('\n').find(l=>l.startsWith('const ROSTER=')).slice(13,-1)));
const profile=roster.find(d=>d?.rewardBaseId===65).id, ids=[65,profile,65536+profile*16+1];
assert.equal(roster[67].atk,50);assert.equal(roster[49].atk,40);assert.equal(roster[13].atk,50);
for(const id of ids){assert.equal(roster[id].atk,40);assert.equal(roster[id].hp,50);assert.equal(roster[id].def,30);assert.equal(roster[id].name,'アルカード');}
async function api(action,data){const res=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify(data)}),{DB});return {status:res.status,...await res.json()}}
let checks=0;
for(const version of [88,91])for(const side of [0,1])for(const id of ids){
 const deck=[id,0,1,2,3,4,5,6,7,8,9,10,11,12,39];
 const h=await api('create',{deck,skillRules:version});assert.equal(h.status,200,h.error);
 assert.equal((await api('join',{code:h.code,deck,skillRules:version===88?91:88})).status,409);
 const g=await api('join',{code:h.code,deck,skillRules:version});assert.equal(g.status,200,g.error);
 const raw=()=>JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(h.code).state),save=s=>sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),h.code);
 let s=raw();s.turn=side;save(s);
 const req=(action,p,body={})=>api(action,{code:h.code,token:(p?g:h).token,...body});
 let v=await req('poll',side);let next=structuredClone(v.state);next.turn=1-side;next.round+=side;const cells=side===0?[226,227,228,213,214,215]:[18,19,20,31,32,33];const pos=cells[1];cells.forEach(i=>next.board[i]=side);next.players[side].pool=next.players[side].pool.filter(x=>x!==id);next.players[side].summons++;next.seq=1;
 const atk=version===91?40:50;
 next.units=[{id,p:side,pos,uid:1,hp:50,atk,facing:side===0?'back':'front'}];
 let bad=structuredClone(next);bad.units[0].atk=version===91?50:40;
 assert.equal((await req('turn',side,{rev:v.rev,state:bad})).status,400);
 let applied=await req('turn',side,{rev:v.rev,state:next});assert.equal(applied.status,200,applied.error);
 assert.equal(applied.state.units[0].atk,atk);assert.equal(applied.state.units[0].max,50);assert.equal(applied.state.units[0].def,30);
 let seen=await req('poll',1-side);assert.equal(seen.state.units[0].atk,atk);assert.equal(seen.state.skillRules,version);
 // Controlled attack fixture, use an overhealed enemy (existing rules) to avoid knockout.
 s=raw();s.round+=1;s.turn=side;s.seq=2;s.attacked=[];s.skillUsed=[];s.players[side].crest.attack=1;s.players[1-side].crest.def=0;
 const epos=pos-1;s.board[epos]=1-side;s.units[1]={...roster[0],id:0,p:1-side,pos:epos,uid:2,hp:100,max:30,facing:'front'};save(s);
 v=await req('poll',side);
 const hit=await req('attack',side,{rev:v.rev,state:v.state,attacker:1,defender:2});assert.equal(hit.status,200,hit.error);
 assert.equal(hit.state.units.find(x=>x.uid===2).hp,100-atk);assert.equal(hit.state.units.find(x=>x.uid===1).hp,50+(version===91?10:atk));
 checks++;
}
console.log('PASS',checks,'real room summons+attacks, base/reward/copy both seats, 88=50/91=40, invalid & mixed rejected');
