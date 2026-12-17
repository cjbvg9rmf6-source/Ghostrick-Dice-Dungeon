import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import a from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
const dir=new URL('..',import.meta.url).pathname;
const app=(await import(dir+'/dist/server/index.js')).default;
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(dir+'/drizzle/0000_game_rooms.sql','utf8'));
const DB={prepare(q){const stmt=sql.prepare(q);return{bind(...x){return{async first(){return stmt.get(...x)},async run(){return {meta:{changes:Number(stmt.run(...x).changes)}}}}}}}};
const deck=[54,62,...Array.from({length:13},(_,i)=>i)];
const api=async(action,data)=>{const r=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify({deck,skillRules:79,...data})}),{DB});return {status:r.status,...await r.json()}};
let h=await api('create',{}), g=await api('join',{code:h.code}); a.equal(g.status,200,g.error);
const id=(x,y)=>x+13*y;
const roster=JSON.parse(readFileSync(dir+'/dist/server/index.js','utf8').split('\n').find(x=>x.startsWith('const ROSTER=')).slice(13,-1));
for(const s of [0,1]){
 const token=(s===0?h:g).token;
 const state=JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(h.code).state);
 state.turn=s;state.board.fill(0);state.units=[{id:62,uid:1,p:s,pos:id(6,8),atk:roster[62].atk,hp:roster[62].hp,facing:'front'},{id:0,uid:2,p:1-s,pos:id(8,8),atk:roster[0].atk,hp:Math.min(20,roster[0].hp),facing:'front'}];state.seq=2;state.turnStartSummons=1;state.grave=[];for(const [i,die] of [[s,62],[1-s,0]]){state.players[i].summons=1;state.players[i].pool=deck.filter(id=>id!==die);}state.players[s].crest.move=6;state.skillUsed=[];
 sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(state),h.code);
 const r=await api('poll',{code:h.code,token});a.equal(r.status,200);
 const fired=await api('skill',{code:h.code,token,rev:r.rev,state:r.state,unit:1,choice:{pos:id(7,8),hit:2}});
 a.equal(fired.status,200,fired.error);a.equal(fired.state.units[0].pos,id(7,8));a.equal(fired.state.units[0].facing,'right');a.equal(fired.state.players[s].crest.move,4);a.equal(fired.state.units.some(x=>x.uid===2),false);a.equal(fired.state.fx.some(e=>e.kind==='move'&&e.skillDash),true);
 console.log('authoritative room seat',s,'accepted side charge and damage');
}
