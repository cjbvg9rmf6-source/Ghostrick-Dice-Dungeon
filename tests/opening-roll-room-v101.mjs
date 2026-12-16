import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../drizzle/0000_game_rooms.sql',import.meta.url),'utf8'));
const DB={prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {async first(){return stmt.get(...args)},async run(){return {meta:{changes:Number(stmt.run(...args).changes)}}}}}}}};
const deck=Array.from({length:15},(_,i)=>i);
async function api(action,payload){
 const res=await app.fetch(new Request('https://game.test/api/room/'+action,{method:'POST',body:JSON.stringify({deck,skillRules:79,...payload})}),{DB});
 return [res.status,await res.json()];
}
for(const [hostRules,guestRules,expected] of [
 [{},{openingRolls:2},undefined],
 [{openingRolls:2},{openingRolls:1},2],
 [{doubleDice:false,openingRolls:2},{openingRolls:2},undefined],
 [{openingRolls:'2'},{},undefined]
]){
 const [created,host]=await api('create',{rules:hostRules});assert.equal(created,200);
 const [status,guest]=await api('join',{code:host.code,rules:guestRules});assert.equal(status,200);
 const hr={code:host.code,token:host.token,rev:1};
 const [pollStatus,poll]=await api('poll',hr);assert.equal(pollStatus,200);
 assert.equal(guest.state.skillRules,79);
 assert.equal(guest.state.rules.openingRolls,expected);
 assert.deepEqual(poll.state.rules,guest.state.rules);
 const state={...poll.state,turn:1};
 assert.equal((await api('turn',{...hr,state:{...state,rules:{...state.rules,openingRolls:expected===2?1:2}}}))[0],400);
 const [sent,next]=await api('turn',{...hr,state});
 assert.equal(sent,200);assert.equal(next.state.rules.openingRolls,expected);
}
const [,old]=await api('create',{skillRules:78,rules:{openingRolls:2}});
assert.equal((await api('join',{code:old.code}))[0],409);
const [status,legacy]=await api('join',{code:old.code,skillRules:78});
assert.equal(status,200);assert.equal(legacy.state.rules.openingRolls,undefined);
console.log('v101 room rules: host-only selection, default once, setting retained across seats, existing rooms unchanged');
