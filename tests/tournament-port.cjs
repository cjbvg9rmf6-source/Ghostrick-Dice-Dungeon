const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const save=new Map();
function game(){
 const mk=()=>({style:{},classList:{toggle(){}},children:[],append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(){},showModal(){this.open=true},close(){this.open=false},focus(){}});const nodes={},ctx=vm.createContext({document:{documentElement:{lang:'ja'},createElement:mk,getElementById:id=>nodes[id]??=mk()},queueMicrotask:()=>{},window:{},localStorage:{getItem:k=>save.get(k)??null,setItem:(k,v)=>save.set(k,v)},assert,console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
 const run=s=>vm.runInContext(s,ctx);run(script);return run;
}
const first=game();
first(`
$('campaignOpen').onclick();assert.equal($('campaignScreen').hidden,false);assert.equal(($('campaignStages').innerHTML.match(/disabled/g)||[]).length,1);
assert.equal(selectTournament(5),false);assert.equal(selectTournament(6),false);
assert.ok(selectTournament(0));assert.ok(startCampaign());assert.ok(validTournamentRun(tourneyLive,0));assert.equal(tourneyLive.rows[0].length,16);assert.equal(difficulty,'easy');
assert.equal(rarity(S.players[1].pool),0);
function rarity(d){return d.filter(i=>roster[i].kind!=='normal').length}
const id=tourneyLive.rows[0][1];
assert.ok(tourneyLive.rows[0].includes(tourneyLive.finalist));
assert.equal(campaignRollAssist(0),true);assert.equal(campaignRollAssist(1),false);
S.phase='over';S.winner=0;render();render();
assert.equal(tournamentSave.runs[0].round,1);assert.equal(tournamentSave.cups.length,0);
assert.equal(tournamentSave.runs[0].rows[1].length,8);
const next=tournamentSave.runs[0].rows[1][1];assert.notEqual(id,next);
returnToMenu();assert.equal($('campaignScreen').hidden,false);assert.equal($('tourneyOverview').hidden,false);
assert.equal(localStorage.getItem('dice-deck-v12'),null);
`);
const app=game();
app(`
assert.ok(selectTournament(0));assert.equal(tourneyLive.round,1);assert.equal(campaignRollAssist(0),false);
const lostEnemy=tourneyLive.rows[1][1],lostIds=tourneyLive.ally.join();
S.phase='over';S.winner=1;render();render();assert.equal(tournamentSave.runs[0].lost,true);
assert.ok(!$('tourneyRestartResult').hidden);
assert.equal(localStorage.getItem('gdd-deck-library-v1'),null);
$('replay').onclick();assert.equal(tourneyLive.round,1);assert.equal(tourneyLive.attempt,1);
assert.equal(tourneyLive.rows[1][1],lostEnemy);assert.equal(tourneyLive.ally.join(),lostIds);assert.equal(tourneyLive.lost,false);
S.phase='over';S.winner=1;render();returnToMenu();assert.ok(selectTournament(0));assert.ok(!$('tourneyRetryMenu').hidden);
$('tourneyRestartMenu').onclick();assert.ok(startCampaign());assert.equal(tourneyLive.round,0);
let wins=0;
for(let id=0;id<18;id++){
 if(id!==0){assert.ok(tournamentUnlocked(id,tournamentSave.cups));assert.ok(selectTournament(id));assert.ok(startCampaign())}
 const placed=new Set();
 for(let round=0;round<4;round++){
  assert.equal(tourneyLive.round,round);const seats=tourneyLive.rows.at(-1);
  assert.equal(seats.length,16/2**round);assert.ok(!placed.has(seats[1]));placed.add(seats[1]);
  assert.equal(campaignRollAssist(0),id<6&&round===0);assert.equal(campaignRollAssist(1),id>=12);
  if(id<6)assert.ok(S.players[1].pool.every(i=>roster[i].kind==='normal'));
  if(id>=12)assert.equal(rareCount(S.players[1].pool),2);
  S.phase='over';S.winner=0;render();render();wins++;
  if(round<3){assert.equal(tournamentSave.cups.length,id);assert.equal(tournamentSave.runs[id].round,round+1);$('replay').onclick();}
  else {assert.equal(tournamentSave.cups.length,id+1);assert.equal(tournamentSave.runs[id],undefined);assert.equal(tourneyOutcome,'champion');assert.equal(tourneyBonusPackKey,'tour:champion:'+id);assert.ok(['black','rare'].includes(roster[collection.claims[tourneyBonusPackKey]].kind));}
 }
 if(id%6<4)assert.equal(tournamentUnlocked(id-id%6+5,tournamentSave.cups),false);
 if(id===4||id===10)assert.equal(tournamentUnlocked(id+2,tournamentSave.cups),false);
 returnToMenu();
}
assert.equal(wins,72);assert.equal(tournamentSave.cups.length,18);assert.equal(tournamentSave.specialOwed.length,0);
assert.ok(tournamentAll.every(t=>tournamentUnlocked(t.id,tournamentSave.cups)));
for(const row of tournamentAll)for(const c of tourneyCharacters)for(let r=0;r<4;r++){const d=tournamentEnemyDeck(row.id,c,r);assert.ok(validDeckComposition(d));assert.ok(withinLevel4Cap(d,3))}
assert.ok(selectTournament(0));assert.ok(startCampaign());assert.equal(tourneyLive.round,0);
for(let r=0;r<4;r++){
 S.phase='over';S.winner=0;render();render();
 if(r<3)$('replay').onclick();
}
assert.equal(tourneyOutcome,'champion');
assert.equal(tournamentSave.cups.length,18);assert.equal(tournamentSave.specialOwed.length,0);
assert.ok(tourneyBonusPackKey);assert.ok(['black','rare'].includes(roster[collection.claims[tourneyBonusPackKey]].kind));
const stored=JSON.stringify(collection.counts);render();assert.equal(JSON.stringify(collection.counts),stored);
const nearLow=rollTournamentBonus(()=>0),nearHigh=rollTournamentBonus(()=>.999999);
assert.equal(roster[nearLow].kind,'black');assert.equal(roster[nearHigh].kind,'rare');
assert.ok(Array.from({length:100},(_,i)=>rollRareItem(()=>i/100)).every(x=>x!==32));
assert.equal(TOURNAMENT_WALLS.length,18);assert.ok(S.board.some(i=>i===TOURNEY_WALL));
`);
console.log('18 cups / 72 recorded wins, exact gates, real 16→8→4→2 entrants, loss/replay/resume, no old-save edits, all CPU decks legal, and assist gates pass.');
