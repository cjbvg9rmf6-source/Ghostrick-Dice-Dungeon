const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const els=new Map();
const context=vm.createContext({assert,console,window:{},document:{getElementById(id){if(!els.has(id))els.set(id,{classList:{toggle(){}}});return els.get(id)}},setTimeout:()=>0,clearTimeout(){},confirm:()=>true,localStorage:{getItem:()=>null,setItem(){}}});
const run=s=>vm.runInContext(s,context);
run(readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);
run(`
const matches=(ids,preset)=>{
 assert.equal(ids.length,15);
 const changes=ids.map((id,i)=>id!==preset.ids[i]?i:-1).filter(i=>i>=0);
 assert.equal(changes.length,1);
 assert.equal(roster[ids[changes[0]]].kind,'rare');
 assert.equal(rareCount(ids),1);
 assert.ok(withinLevel4Cap(ids,3));
};
$('titleStart').onclick();$('offline').onclick();$('deckNext').onclick();
assert.equal($('cpuDeck').value,'random');
assert.equal(($('cpuDeck').innerHTML.match(/<option/g)||[]).length,8);
for (let i=0;i<presets.length;i++){
 assert.equal(pickPreset('random',()=>(i+.5)/presets.length),i);
 $('cpuDeck').value=String(i);
 $('difficultyScreen').onclick({target:{closest:()=>({dataset:{level:'hard'}})}});
 assert.equal(difficulty,'hard');matches(S.players[1].pool,presets[i]);
 assert.ok(S.log.some(x=>x.endsWith(presets[i].name)));
}
$('cpuDeck').value='random'; Math.random=()=>.999;
$('difficultyScreen').onclick({target:{closest:()=>({dataset:{level:'easy'}})}});
assert.equal(difficulty,'easy');matches(S.players[1].pool,presets[6]);
returnToMenu();$('spectate').onclick();
$('watchDeck0').value='random'; $('watchDeck1').value='3';
Math.random=()=>0; $('watchStart').onclick();
assert.equal(watchDecks[0].join(),presets[0].ids.join());matches(S.players[1].pool,presets[3]);
Math.random=()=>.999; $('watchAgain').onclick();
assert.equal(watchDecks[0].join(),presets[6].ids.join());matches(S.players[1].pool,presets[3]);
$('watchDeck0').value='4'; $('watchDeck1').value='random';
Math.random=()=>.2; $('watchStart').onclick();
matches(S.players[0].pool,presets[4]);assert.equal(watchDecks[1].join(),presets[1].ids.join());
`);
console.log('All seven preset options; CPU difficulty independent; random buckets and spectator reroll with fixed deck preserved');
