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
const deck=[46,38,57,0,1,2,3,4,5,6,7,8,9,10,11];
let checks=0;
for(const version of [80,81,82,83,84,85,86,87,88]){
 const h=await api('create',{deck,skillRules:version});assert.equal(h.status,200);
 for(const incompatible of [80,81,82,83,84,85,86,87,88].filter(x=>x!==version)){
  const bad=await api('join',{code:h.code,deck,skillRules:incompatible});assert.equal(bad.status,409);checks++;
 }
 const g=await api('join',{code:h.code,deck,skillRules:version});assert.equal(g.status,200);
}
for(const version of [80,81,82,83,84,85,86,87,88])for(const side of [0,1]){
 const h=await api('create',{deck,skillRules:version});const g=await api('join',{code:h.code,deck,skillRules:version});assert.equal(g.status,200);
 const raw=()=>JSON.parse(sql.prepare('SELECT state FROM game_rooms WHERE code=?').get(h.code).state);
 const save=s=>sql.prepare('UPDATE game_rooms SET state=? WHERE code=?').run(JSON.stringify(s),h.code);
 const req=(action,p,body={})=>api(action,{code:h.code,token:(p?g:h).token,...body});
 const s=raw();s.turn=side;s.seq=5;s.board.fill(0);
 const a=unit(46,1,side,109),f=unit(38,2,1-side,110),fairy=unit(57,3,1-side,111),m2=unit(0,4,side,135),m3=unit(1,5,side,82);
 s.units=[a,f,fairy,m2,m3];s.players[side].crest.attack=2;s.players[1-side].crest.def=6;s.players[1-side].crest.magic=6;
 // Maximum hp before the attack: black Frost 20; use previous authorized heal only in schemas with HP overflow.
 const hp=[81,83,85,87,88].includes(version),range=[82,83,86,87,88].includes(version),guard=version>=84;
 // Let the normal Frost survive 30+ damage by testing full guards; legacy normal DEF only may KO at 40/50. Use Yeti mitigation to isolate relevant combinations.
 f.skillStatus={yeti:99};if(hp)f.hp=60;
 save(s);const v=await req('poll',side);const hit=await req('attack',side,{rev:v.rev,state:v.state,attacker:1,defender:2});assert.equal(hit.status,200,hit.error);
 const expectedRaw=range?50:30;
 const spend=guard?Math.ceil(Math.max(0,expectedRaw-30)/10):1;
 let done=hit;if(hit.state.pendingAttack){done=await req('defense',1-side,{rev:hit.rev,...(guard?{crestCount:spend}:{use:true})});assert.equal(done.status,200,done.error)}
 const expectedDamage=guard?0:Math.max(0,expectedRaw-f.def-30);
 assert.equal(done.state.fx[0].dmg,expectedDamage);
 const target=done.state.units.find(x=>x.uid===2);
 assert.equal(target.hp,(hp?60:20)-expectedDamage);
 assert.equal(done.state.players[1-side].crest.def,6-(hit.state.pendingAttack?spend:0));
 const active=await req("poll",side);const next=structuredClone(active.state);next.turn=1-side;next.round+=side;next.fx=[];
 const ended=await req('turn',side,{rev:done.rev,state:next});assert.equal(ended.status,200,ended.error);
 const defender=await req('poll',1-side);
 const healed=await req('skill',1-side,{rev:defender.rev,state:defender.state,unit:3,choice:{uid:2,kind:'heal'}});
 assert.equal(healed.status,hp||target.hp<20?200:400,healed.error);
 if(healed.status===200)assert.equal(healed.state.units.find(x=>x.uid===2).hp,hp?target.hp+10:Math.min(20,target.hp+10));
 console.log('PASS combined effects',version,side,'Mummy',expectedRaw,'Frost spend',hit.state.pendingAttack?spend:0,'damage',expectedDamage,'HP overflow',hp);checks++;
}
console.log('PASS mixed-version rejections and cross-effect matches',checks);
