import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(q){const st=sql.prepare(q);return{bind(...p){return{async first(){return st.get(...p)},async run(){return{meta:{changes:Number(st.run(...p).changes)}}}}}}}};
const js=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const nodes={},ctx=vm.createContext({document:{getElementById:id=>nodes[id]??={classList:{toggle(){}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(js,ctx);
const pools=JSON.parse(vm.runInContext('JSON.stringify(presets.map(p=>presetRareIds.map((_,i)=>materializeDeck(p.ids,true,()=>(i+.5)/6))))',ctx));
const req=async(action,data)=>{const r=await app.fetch(new Request('https://gdd.test/api/room/'+action,{method:'POST',body:JSON.stringify({skillRules:75,...data})}),{DB});return {status:r.status,...await r.json()}};
for(let i=0;i<pools.length;i++)for(let j=0;j<pools[i].length;j++){
 const deck=pools[i][j],opponent=pools[(i+1)%7][(j+1)%6];
 const room=await req('create',{deck});assert.equal(room.status,200,room.error);
 const guest=await req('join',{code:room.code,deck:opponent});assert.equal(guest.status,200,guest.error);
 assert.equal(guest.state.rules.level4Cap,3);
 assert.deepEqual(guest.state.players.map(p=>p.pool),[deck,opponent]);
 const host=await req('poll',{code:room.code,token:room.token});
 assert.deepEqual(host.state.players.map(p=>p.pool),[deck,opponent]);
}
console.log('42 simulated online rooms: both seats accept and retain exact preset dice including rolled rarity and crest variant IDs.');
