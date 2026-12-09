const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},window:{},localStorage:{getItem:()=>null},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
reset();assert.equal($('deckRemain0').textContent,'15/15');assert.equal($('deckRemain1').textContent,'15/15');
assert.ok(summon(0,0,bestPlace(0)));render();assert.equal($('deckRemain0').textContent,'14/15');assert.equal($('deckRemain1').textContent,'15/15');
S.units=[];render();assert.equal($('deckRemain0').textContent,'14/15');
assert.ok(summon(1,1,bestPlace(1)));render();assert.equal($('deckRemain0').textContent,'14/15');assert.equal($('deckRemain1').textContent,'14/15');
watchDecks=[presets[0].ids,presets[2].ids];watchLevels=['normal','normal'];launchWatch();assert.equal($('deckRemain0').textContent,'15/15');assert.ok(summon(1,S.players[1].pool[0],bestPlace(1)));render();assert.equal($('deckRemain1').textContent,'14/15');assert.equal($('deckRemain0').textContent,'15/15');
stopWatch();reset();onlineSession={seat:1,rev:0};const state={board:Array(N).fill(-1),players:[player(),player()],units:[],turn:0,round:1,winner:null,seq:0};state.players[0].pool.pop();state.players[0].summons=1;receiveRoom({rev:2,state});assert.equal($('deckRemain1').textContent,'14/15');assert.equal($('deckRemain0').textContent,'15/15');stopOnline();
console.log('Remaining dice: initial, both summons, destruction, reset, spectator, mirrored online state passed');
`,ctx);
