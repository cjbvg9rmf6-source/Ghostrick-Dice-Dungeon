const fs=require('fs'),vm=require('vm'),assert=require('assert');const els={};
const document={getElementById(id){return els[id]??={classList:{toggle(){}},scrollIntoView(){}}}};
const ctx=vm.createContext({document,console,window:{},setTimeout:()=>0,clearTimeout(){},confirm:()=>true,localStorage:{getItem:()=>null,setItem(){}}});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
function check(b,msg){if(!b)throw Error(msg)}
check(!$('titleScreen').hidden&&$('gameScreen').hidden,'title gate');
$('titleStart').onclick();check(!$('modeScreen').hidden,'mode');
$('offline').onclick();check(!$('deckScreen').hidden,'deck');
check(activeRoster.length===66,'roster');check(presets.every(p=>p.ids.length===15&&new Set(p.ids).size===15),'presets');
for(let i=0;i<presets.length;i++){deck=[...presets[i].ids];reset();check(S.players[0].pool.join()===deck.join(),'deck in game')}
$('deckClear').onclick();check($('deckNext').disabled,'invalid count');deck=[...presets[2].ids];renderDeck();$('deckNext').onclick();check(!$('difficultyScreen').hidden,'difficulty');
$('difficultyScreen').onclick({target:{closest:()=>({dataset:{level:'hard'}})}});check(difficulty==='hard'&&!$('gameScreen').hidden&&S.players[0].pool.join()===deck.join(),'hard game');
returnToMenu();$('online').onclick();$('deckNext').onclick();check(!$('roomScreen').hidden,'online room');
const data={board:Array(N).fill(-1),players:[player(presets[0].ids),player(presets[1].ids)],units:[],turn:0,round:1,seq:0,winner:null};
data.board[10]=0;data.units.push({...roster[2],p:0,pos:10,uid:1,max:20,guard:0});
const flipped=flipState(data);check(flipped.board[N-11]===1&&flipped.units[0].p===1&&flipped.turn===1,'guest view');check(JSON.stringify(flipState(flipped))===JSON.stringify(data),'flip involution');
`,ctx);console.log('Title/menu/deck/CPU level/online lobby and mirror perspective passed');
