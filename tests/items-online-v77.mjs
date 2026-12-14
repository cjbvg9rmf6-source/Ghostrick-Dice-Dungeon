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
const deck=[66,26,30,31,35,69,...Array.from({length:9},(_,i)=>i)];
function save(code,s){sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),code)}
function raw(code){return JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(code).state)}
async function pair(){
 const host=await api('create',{deck,skillRules:77}),guest=await api('join',{code:host.code,deck,skillRules:77});
 assert.equal(guest.status,200,guest.error);assert.equal(guest.state.players[0].pool,undefined);assert.equal(guest.state.players[0].poolCount,15);
 return [host.code,[host.token,guest.token]];
}
for(const id of [26,27,28,29,30,31,33,34,35,69])for(const side of [0,1]){
 const [code,tokens]=await pair();const fx=raw(code);fx.turn=side;fx.board.fill(0);fx.seq=3;
 for(const n of [0,1])fx.players[n].crest={move:10,magic:10,attack:10,trap:3,def:3};
 // Let a v76-compatible sanitizer build the canonical roster before installing the fixture.
 const html=readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8'),line=html.split('\n').find(l=>l.startsWith('const ROSTER='));
 const roster=JSON.parse(line.slice(13,-1));
 const unit=(uid,id,p,pos,hp)=>({...roster[id],uid,p,pos,hp,max:roster[id].hp,facing:'front'});
 fx.units=[unit(1,0,side,100,25),unit(2,2,1-side,103,25)];fx.grave=[{id:2,p:side,uid:3}];
 fx.items[101]={id,side:1-side,revealed:false};
 if(id===35)fx.items[125]={id:35,side:1-side,revealed:false};
 save(code,fx);
 const request=(action,p,data={})=>api(action,{code,token:tokens[p],...data});
 const actor=await request('poll',side),owner=await request('poll',1-side);
 assert.deepEqual(actor.state.items[101],{covered:true});
 assert.deepEqual(owner.state.items[101],{id,revealed:false});
 assert.equal(actor.state.players[1-side].pool,undefined);
 const checked=await request('item-move',side,{rev:1,state:actor.state,uid:1,path:[100,101,102]});
 assert.equal(checked.status,400,checked.error);
 const fake=structuredClone(actor.state);fake.units[0].pos=102;
 assert.equal((await request('item-sync',side,{rev:1,state:fake})).status,400);
 actor.state.items[101]={id:26,revealed:true}; // masked client data cannot override the saved item.
 const moved=await request('item-move',side,{rev:1,state:actor.state,uid:1,path:[100,101]});
 assert.equal(moved.status,200,id+' '+side+' '+moved.error);
 const m=moved.state,u=m.units.find(v=>v.uid===1);assert.equal(m.itemEvent.id,id);
 assert.equal(m.players[side].crest.move,9);assert.equal((await request('poll',1-side)).state.itemEvent.id,id);
 if(id===26)assert.equal(u.atk,roster[0].atk+20);
 if(id===27)assert.equal(u.hp,Math.min(u.max,45));
 if(id===28)assert.equal(u.pos,100);
 if(id===29)assert.equal(u.hp,5);
 if(id===33)assert.equal(m.units.find(v=>v.uid===3).hp,roster[2].hp);
 if(id===34){assert.equal(u.hp,5);assert.equal(m.units.find(v=>v.uid===2).hp,5);assert.equal(m.players[side].hp,3)}
 if(id===35){assert.equal(u.pos,125);assert.deepEqual(m.items[101],{id,revealed:true});assert.deepEqual(m.items[125],{id,revealed:true})}
 if(id===69){
  assert.deepEqual(m.players[side].doubleItemRounds,[2]);
  const next=structuredClone(m);next.turn=1-side;next.round+=side;
  const turn=await request('turn',side,{rev:2,state:next});assert.equal(turn.status,200,turn.error);
  let opp=(await request('poll',1-side)).state;opp.turn=side;opp.round+=1-side;
  const again=await request('turn',1-side,{rev:3,state:opp});assert.equal(again.status,200,again.error);
  const saved=raw(code);saved.items[102]={id:30,side,revealed:false};save(code,saved);
  const got=await request('poll',side);
  const second=await request('item-move',side,{rev:4,state:got.state,uid:1,path:[101,102]});
  assert.equal(second.status,200,second.error);
  const pick=await request('item-choice',side,{rev:5,crest:'trap'});assert.equal(pick.state.itemEvent.amount,6);
 }
 if(id===30||id===31){
  assert.equal((await request('poll',1-side)).state.itemChoice,null);
  assert.equal((await request('item-choice',1-side,{rev:2,crest:'attack'})).status,409);
  assert.equal((await request('turn',side,{rev:2,state:m})).status,409);
  const crest=id===30?'trap':'attack',before=m.players[side].crest[crest];
  const pick=await request('item-choice',side,{rev:2,crest});
  assert.equal(pick.state.players[side].crest[crest],before+3);assert.equal(pick.state.itemChoice,null);
  assert.equal((await request('item-choice',side,{rev:2,crest})).state.players[side].crest[crest],before+3);
  assert.equal((await request('item-choice',side,{rev:3,crest})).status,400);
 }
}
{
 const [code,tokens]=await pair();const s=(await api('poll',{code,token:tokens[0]})).state;
 s.players[0].pool=s.players[0].pool.filter(v=>v!==26);s.players[0].summons=1;
 for(const n of [214,215,216,227,228,229])s.board[n]=0;
 s.itemDeployAnchor=228;
 const deploy=await api('item-sync',{code,token:tokens[0],rev:1,state:s});
 assert.equal(deploy.status,200,deploy.error);assert.deepEqual(deploy.state.items[228],{id:26,revealed:false});
 const guest=(await api('poll',{code,token:tokens[1]})).state;
 assert.deepEqual(guest.items[228],{covered:true});assert.equal(guest.players[0].pool,undefined);
 const again=await api('item-sync',{code,token:tokens[0],rev:2,state:deploy.state});assert.equal(again.status,200,again.error);
}
console.log('v77 actual built routes: 10 effects x both seats, item-die placement, opponent masking, new and stale revisions, two-turn double, choices, and forged snapshot protection passed.');
for(const side of [0,1]){
 const [code,tokens]=await pair(),s=raw(code);s.turn=side;s.board.fill(0);s.seq=1;s.players[side].crest.magic=7;
 const line=readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8').split('\n')[1],r=JSON.parse(line.slice(13,-1));
 s.units=[{...r[66],p:side,uid:1,pos:100,hp:r[66].hp,max:r[66].hp,facing:'front'}];
 save(code,s);
 const v=await api('poll',{code,token:tokens[side]});
 const placed=await api('skill',{code,token:tokens[side],rev:1,state:v.state,unit:1,choice:{id:69,pos:99}});
 assert.equal(placed.status,200,placed.error);
 assert.deepEqual(placed.state.items[99],{id:69,revealed:false});assert.equal(placed.state.skillItemOwners[99],1);
 const spy=await api('poll',{code,token:tokens[1-side]});
 assert.deepEqual(spy.state.items[99],{covered:true});assert.equal(spy.state.skillItemOwners[99],null);
}
