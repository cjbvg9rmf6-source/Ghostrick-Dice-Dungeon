const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
assert.equal(presets.length,7);for(let i=0;i<7;i++){activePreset=i;deck=[...presets[i].ids];renderDeck();assert.equal(deckReady(),true);assert.equal($('deckNext').disabled,false);assert.equal(deck.length,15);assert.equal(new Set(deck).size,15);assert.ok(deck.every(isActiveDie));}
assert.equal(owned(62),false);assert.ok($('deckGrid').innerHTML.includes('デッキ貸出'));activePreset=-1;assert.equal(deckReady(),false);assert.equal(owned(62),false);
activePreset=4;deck=[...presets[4].ids];renderDeck();$('deckGrid').onclick({target:{closest:()=>({dataset:{deck:'41'}})}});assert.ok(!deck.includes(41));assert.equal(deckReady(),false);
for(const id of Object.keys(unitSkills).map(Number)){
 reset();S.board.fill(0);S.turn=0;S.phase='action';
 const a=idx(6,9),b=idx(7,9),k=unitSkills[id];
 const u={...roster[id],uid:1,p:0,pos:a,max:roster[id].hp,hp:5,facing:'left'},enemy={...roster[0],uid:2,p:1,pos:b,max:30,hp:30};S.units=[u,enemy];S.grave=[{id:42,uid:3,p:1}];
 for(const p of S.players)for(const c of Object.keys(p.crest))p.crest[c]=10;
 S.selected=1;render();
 if(k.trigger!=='action'){assert.equal($('unitSkill').hidden,true);continue}
 assert.equal($('unitSkill').hidden,false);assert.equal($('unitSkill').disabled,false);
 const before=S.players[0].crest[k.type];$('unitSkill').onclick();
 if(!$('skillChoiceBox').hidden){$('skillChoiceList').value='0';$('skillTrapAmount').value='1';$('skillChoiceConfirm').onclick()}
 assert.equal(S.skillUsed.includes(u.uid),true,'skill not consumed '+id);assert.ok(S.players[0].crest[k.type]<=before-k.cost);assert.equal(canUseSkill(u),false);assert.equal(useUnitSkill(u),false);
}
console.log('All seven presets playable, temporary loans, manual/defeat/passive UI separated, once-per-turn and costs checked for all active skill buttons.');
`,ctx);
