const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
matchRules={doubleDice:false,tripleCrest:false};

function setup(){reset();const random=Math.random;Math.random=()=>0;doRoll();Math.random=random;assert.equal(S.phase,'summon');assert.equal(S.tapAnchor,null)}
setup();const auto=S.anchor;actCell(auto);assert.equal(S.players[0].summons,0);assert.equal(S.tapAnchor,auto);assert.ok($('hint').textContent.includes('もう一度'));assert.ok($('board').innerHTML.includes('confirm-anchor'));actCell(auto);assert.equal(S.players[0].summons,1);assert.equal(S.phase,'action');assert.equal(S.units[0].pos,auto);assert.equal(S.board.filter(i=>i===0).length,6);actCell(auto);assert.equal(S.players[0].summons,1);
setup();const a=S.anchor;const b=Array.from({length:N},(_,i)=>i).find(i=>i!==a&&valid(coords(i,S.shape,S.rotation),0));assert.notEqual(b,undefined);actCell(a);actCell(b);assert.equal(S.players[0].summons,0);assert.equal(S.tapAnchor,b);actCell(b);assert.equal(S.units[0].pos,b);
setup();actCell(masters[0]);actCell(masters[0]);assert.equal(S.players[0].summons,0);assert.equal(S.tapAnchor,null);assert.equal($('confirm').disabled,true);
for(const change of [()=>$('rotate').onclick(),()=>$('mirrorShape').onclick(),()=>chooseShape((S.shape+1)%10),()=>$('autoPlace').onclick(),()=>$('summonList').onclick({target:{closest(){return {dataset:{summon:S.options[1]}}}}})]){
 setup();actCell(S.anchor);change();assert.equal(S.tapAnchor,null);assert.equal(S.players[0].summons,0);actCell(S.anchor);assert.equal(S.players[0].summons,0);actCell(S.anchor);assert.equal(S.players[0].summons,1);
}
setup();$('confirm').onclick();assert.equal(S.players[0].summons,1);
setup();actCell(S.anchor);$('skip').onclick();assert.equal(S.tapAnchor,null);assert.equal(S.players[0].summons,0);
console.log('Two taps: initial recommendation, changed position, invalid position, rotation/shape/monster change reset, button and skip passed');
`,ctx);
