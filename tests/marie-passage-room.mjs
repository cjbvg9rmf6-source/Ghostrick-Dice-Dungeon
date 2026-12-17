import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return {bind(...p){return {async first(){return st.get(...p)},async run(){return {meta:{changes:Number(st.run(...p).changes)}}}}}}}};
async function api(action,data){
 const res=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify(data)}),{DB});
 return {status:res.status,...await res.json()};
}
function save(code,s){sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),code)}
function raw(code){return JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(code).state)}
const deck=[39,...Array.from({length:14},(_,i)=>i)];
const html=readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8');
const roster=JSON.parse(html.split('\n').find(l=>l.startsWith('const ROSTER=')).slice(13,-1));
for(const side of [0,1]){
 const host=await api('create',{deck,skillRules:79}),guest=await api('join',{code:host.code,deck,skillRules:79});
 assert.equal(guest.status,200,guest.error);
 const code=host.code,tokens=[host.token,guest.token],s=raw(code);
 const unit=(uid,id,pos)=>({...roster[id],uid,p:side,pos,hp:roster[id].hp,max:roster[id].hp,facing:'front'});
 const cells=side===0?[108,109,110]:[138,137,136];
 s.turn=side;s.board.fill(-1);for(const i of cells)s.board[i]=side;s.seq=2;
 s.units=[unit(1,39,cells[1]),unit(2,0,cells[0])];
 s.players[side].crest.magic=3;s.players[side].crest.move=3;
 s.players[side].summons=2;s.players[side].pool=deck.filter(id=>id!==39&&id!==0);
 save(code,s);
 const request=(action,who,data={})=>api(action,{code,token:tokens[who],...data});
 const move=view=>request('item-move',side,{rev:view.rev,state:view.state,uid:2,path:cells});
 const cast=view=>request('skill',side,{rev:view.rev,state:view.state,unit:1,choice:{}});
 const first=await request('poll',side);
 assert.equal((await move(first)).status,400);
 const done=await cast(first);assert.equal(done.status,200,done.error);
 assert.equal(done.state.units[0].skillMirror,true);assert.equal(done.state.players[side].crest.magic,2);
 const movement=await move(done);assert.equal(movement.status,200,movement.error);
 assert.equal(movement.state.units[1].pos,cells[2]);assert.equal(movement.state.players[side].crest.move,1);
 for(const who of [side,1-side]){
  const prev=await request('poll',who);const next=prev.state;next.turn=1-who;next.round+=who;
  const ended=await request('turn',who,{rev:prev.rev,state:next});assert.equal(ended.status,200,ended.error);
 }
 const turn=await request('poll',side);
 assert.equal(turn.state.units[0].skillMirror,true);
 assert.equal((await cast(turn)).status,400);
 assert.equal(raw(code).players[side].crest.magic,2);
 console.log('Room seat',side,': no passage before cast, confirmed after cast and repeat rejected next turn without charging');
}
