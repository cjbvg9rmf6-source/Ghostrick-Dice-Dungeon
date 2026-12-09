const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
assert.equal(presets.length,7);for(let i=0;i<7;i++){activePreset=i;deck=[...presets[i].ids];renderDeck();assert.equal(deckReady(),true);assert.equal($('deckNext').disabled,false);assert.equal(deck.length,15);assert.equal(new Set(deck).size,15);assert.ok(deck.every(isActiveDie));}
assert.equal(owned(62),false);assert.ok($('deckGrid').innerHTML.includes('デッキ貸出'));activePreset=-1;assert.equal(deckReady(),false);assert.equal(owned(62),false);
activePreset=4;deck=[...presets[4].ids];renderDeck();$('deckGrid').onclick({target:{closest:()=>({dataset:{deck:'41'}})}});assert.ok(!deck.includes(41));assert.equal(deckReady(),false);
for(const id of Object.keys(unitSkills).map(Number)){
 reset();const a=idx(6,9),b=idx(6,8),k=unitSkills[id];S.board[a]=0;S.board[b]=1;S.turn=0;S.phase='action';
 const u={...roster[id],uid:1,p:0,pos:a,max:roster[id].hp,hp:5},enemy={...roster[0],uid:2,p:1,pos:b,max:20};S.units=[u,enemy];S.players[0].crest[k.type]=2;S.players[1].crest.move=3;S.players[1].crest.attack=3;S.players[1].crest.def=3;S.selected=1;render();assert.equal($('unitSkill').hidden,false);assert.equal($('unitSkill').disabled,false);
 const before=S.players[0].crest[k.key]??0,enemyBefore=S.players[1].crest[k.key]??0;
 $('unitSkill').onclick();assert.equal(S.players[0].crest[k.type],1);assert.equal(canUseSkill(u),false);assert.equal(useUnitSkill(u),false);
 if(k.action==='heal')assert.equal(u.hp,15);else if(k.action==='drain'){assert.equal(S.players[1].crest[k.key],enemyBefore-k.n);assert.equal(S.players[0].crest[k.bonus],1)}else assert.equal(S.players[0].crest[k.key],before+k.n);
 beginTurn();assert.ok(canUseSkill(u));assert.ok(useUnitSkill(u))
}
console.log('All seven presets playable, loans temporary, eleven character skills, costs and once-per-turn limits validated');
`,ctx);
