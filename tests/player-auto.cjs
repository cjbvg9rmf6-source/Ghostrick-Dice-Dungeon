const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const els=new Map(),queue=new Map();
let serial=0, now=0;
const context=vm.createContext({assert, console, window:{}, document:{getElementById(id){
 if(!els.has(id))els.set(id,{attributes:{},classList:{toggle(){}},setAttribute(name,value){this.attributes[name]=value}});
 return els.get(id)
}},setTimeout(fn,ms){const id=++serial;queue.set(id,{fn,at:now+ms});return id},clearTimeout(id){queue.delete(id)},confirm:()=>true,localStorage:{getItem:()=>null,setItem(){}}});
const run=s=>vm.runInContext(s,context);
context.drainUntil=(cond,max=400)=>{
 for(let i=0;i<max;i++){if(cond())return;const next=[...queue].sort((a,b)=>a[1].at-b[1].at)[0];assert(next,'timer queue exhausted');const [id,{at,fn}]=next;queue.delete(id);now=at;fn()}
 assert.fail('condition not reached');
};
run(readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);
run(`
const btn=$('playerAutoToggle');
const launch=()=>{
 $('titleStart').onclick();$('offline').onclick();$('deckNext').onclick();
 $('cpuDeck').value='2';$('difficultyScreen').onclick({target:{closest:()=>({dataset:{level:'normal'}})}});
};
assert.equal(playerAutoAvailable(),false);launch();
assert.equal(btn.hidden,false);assert.equal(btn.attributes['aria-pressed'],'false');assert.equal(S.turn,0);assert.equal(S.phase,'roll');
btn.onclick();assert.equal(btn.attributes['aria-pressed'],'true');assert(playerAutoTimer!==null);
btn.onclick();assert.equal(playerAutoTimer,null);assert.equal(S.rollsUsed,0);assert.equal($('rollPanel').hidden,false);
// Confirm normal Auto makes legal player decisions and does not change either deck's identity.
const opponentStart=S.players[1].pool.join();
Math.random=()=>0;btn.onclick();drainUntil(()=>S.turn===1);
assert.equal(S.turn,1);assert(S.players[0].summons<=1);assert.equal(S.players[1].pool.join(),opponentStart);
assert(S.log.some(x=>x.startsWith('あなたのダイス')));assert.equal(btn.hidden,false);
btn.onclick();assert(!playerAuto);drainUntil(()=>S.turn===0);
assert.equal(S.round,2);assert.equal(S.phase,'roll');assert.equal(S.rollsUsed,0);
assert.equal($('rollPanel').hidden,false);assert.equal(btn.attributes['aria-pressed'],'false');
// Keep auto on across both CPU and player turns, then stop at the next safe manual phase.
btn.onclick();drainUntil(()=>S.round===3);
assert(playerAuto);assert.equal(S.turn,0);btn.onclick();assert.equal(S.phase,'roll');
assert.equal(S.rollsUsed,0);assert.equal($('rollPanel').hidden,false);
// Return to menu cancels a queued action; no stale timer or persistence on a new match.
btn.onclick();returnToMenu();assert(!playerAuto);assert.equal(playerAutoTimer,null);launch();
assert.equal(btn.attributes['aria-pressed'],'false');assert.equal(S.rollsUsed,0);
// Toggling during a manually initiated roll marks the mode without re-rolling.
const oldAnimateRoll=animateRoll;let completeManual=null;
animateRoll=(p,r,done)=>{assert.equal(p,0);rollBusy=true;completeManual=()=>{rollBusy=false;done()}};
doRoll();assert.equal(S.rollsUsed,1);btn.onclick();assert(playerAuto);
btn.onclick();completeManual();assert.equal(S.rollsUsed,1);assert.equal(btn.attributes['aria-pressed'],'false');
assert(['summon','action'].includes(S.phase));
animateRoll=oldAnimateRoll;
if(S.phase==='summon'){btn.onclick();drainUntil(()=>S.phase!=='summon');assert(S.players[0].summons<=1);btn.onclick();}
returnToMenu();launch();
S.turn=1;S.phase='cpu';const a={...roster[5],p:1,pos:idx(5,3),uid:1,max:roster[5].hp};
const d={...roster[10],p:0,pos:idx(6,3),uid:2,max:roster[10].hp};
S.board[a.pos]=1;S.board[d.pos]=0;S.units=[a,d];
S.players[1].crest.attack=2;S.players[0].crest.def=2;
assert(attack(a,d.pos));assert(localDefense);assert.equal(S.players[0].crest.def,2);
btn.onclick();drainUntil(()=>!localDefense);
assert.equal(S.players[0].crest.def,1);assert.equal(S.players[1].crest.attack,1);assert($('defenseDialog').hidden);
S.attacked=[];assert(attack(a,d.pos));assert(!localDefense);assert.equal(S.players[0].crest.def,0);
btn.onclick();assert(!playerAuto);
// A real CPU action on the player's side can win; winner handling clears Auto.
beginTurn();S.turn=0;S.phase='action';S.units=[d];d.pos=masters[1]+W;S.board[d.pos]=0;
S.players[0].crest.attack=1;S.players[1].hp=1;
btn.onclick();drainUntil(()=>S.phase==='over');
assert.equal(S.winner,0);assert(btn.hidden);assert(!playerAuto);assert.equal(playerAutoTimer,null);
returnToMenu();$('spectate').onclick();$('watchStart').onclick();
assert(watching);assert(btn.hidden);btn.onclick();assert(!playerAuto);
returnToMenu();gameMode='online';reset();onlineSession={seat:0};showGame();assert(btn.hidden);btn.onclick();assert(!playerAuto);
`);
const localeSource=readFileSync('locales/gdd-pairs.txt','utf8');
assert(localeSource.includes('オート OFF|Auto OFF|自动关')&&localeSource.includes('オート ON|Auto ON|自动开'));
console.log('Offline player Auto OFF by default, on/off at roll and summon, player/CPU transitions, safe in-flight roll handoff, menu cancellation, and no spectator/online button passed.');
