const fs=require('fs');
const script=fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace('const ruleLimit=()=>S.rules?.doubleDice&&!isOpeningFirstTurn()?2:1;','const ruleLimit=()=>S.rules?.doubleDice?2:1;');
const els={},document={getElementById:id=>els[id]??={classList:{toggle(){}}}};
const run=new Function('document','setTimeout','clearTimeout','confirm',script+`
render=()=>{};recordFx=()=>{};markAttack=()=>{};
const randomFrom=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function simulate(deckIndex,seed,starter,mode){
 const rngs=[randomFrom(seed),randomFrom(seed^0x9e3779b9)];
 reset();watching=true;watchLevels=['normal','normal'];watchFast=true;S.rules={doubleDice:true,tripleCrest:true};
 S.players=[0,1].map(i=>player(materializeDeck(presets[deckIndex].ids,true,rngs[i])));S.phase='cpu';
 let firstSummon=null,firstConnect=null,firstHit=null,firstHitRound=null,openingSummons=[0,0],openingMoves=[0,0],terminal=null,replyLethal=false;
 function turn(side,round){
  Math.random=rngs[side];S.turn=side;beginTurn();
  const opening=round===1&&side===starter;
  if(opening&&mode==='single')S.rules.doubleDice=false;
  while(rollsRemaining()&&S.players[side].pool.length){
   const ids=autoRollDice(side);S.rollsUsed++;const {result,opts,upgrades,triple}=rollDice(side,ids);recordRoll(side,result,triple);
   const plan=cpuSummonPlan(side,opts,upgrades);if(plan&&summon(side,plan.id,plan.v)){
    if(firstSummon===null&&roster[plan.id].kind!=='item')firstSummon=side;
    if(firstConnect===null&&cpuNetwork([],side).gap===1)firstConnect=side;
   }bankCrests(side,result);
  }
  S.rules.doubleDice=true;
  if(round===1){openingSummons[side]=S.players[side].summons;openingMoves[side]=S.players[side].crest.move;}
  const hp=S.players[1-side].hp;
  if(!(opening&&mode==='no-action')){
   const goal=cpuGoalDistances(side);for(let n=0;n<100&&S.winner===null;n++)if(!cpuStep(side,goal))break;
  }
  if(firstHit===null&&S.players[1-side].hp<hp){firstHit=side;firstHitRound=round}
 }
 for(let round=1;round<=100;round++){
  S.round=round;
  const roundStarter=mode==='alternating'&&round%2===0?1-starter:starter;
  for(const side of [roundStarter,1-roundStarter]){
   turn(side,round);
   if(S.winner!==null){
    terminal={winner:S.winner,round};
    // Diagnostic only: allow the other player its unused turn of this round.
    if(side===starter&&mode==='baseline'){S.winner=null;S.phase='cpu';turn(1-starter,round);replyLethal=S.winner===1-starter;}
    return {...terminal,firstSummon,firstConnect,firstHit,firstHitRound,openingSummons,openingMoves,replyLethal};
   }
  }
 }
 return {winner:null,round:100,firstSummon,firstConnect,firstHit,firstHitRound,openingSummons,openingMoves,replyLethal};
}
return {simulate,presets};
`)(document,()=>0,()=>{},()=>true);
const n=Number(process.argv[2]??10),seedBase=Number(process.argv[3]??20261214);
const modes=process.argv[4]?.split(',')??['baseline','single','no-action','alternating'],out={n,seedBase,modes:{}};
for(const mode of modes){
 const o={firstWins:0,secondWins:0,draws:0,firstSummon:[0,0,0],firstConnect:[0,0,0],firstHit:[0,0,0],hitThenWon:[0,0],openingSummons:[0,0],openingMoves:[0,0],firstHitRound:[0,0],lethalReply:0,bySeat:[{firstWins:0,secondWins:0},{firstWins:0,secondWins:0}]};
 for(let deck=0;deck<run.presets.length;deck++){
  for(let j=0;j<n;j++)for(const starter of [0,1]){
   const r=run.simulate(deck,seedBase+10007*deck+7919*j,starter,mode);
   const rel=s=>s===null?2:s===starter?0:1;
   if(r.winner===null)o.draws++;else if(r.winner===starter){o.firstWins++;o.bySeat[starter].firstWins++}else{o.secondWins++;o.bySeat[starter].secondWins++}
   for(const k of ['firstSummon','firstConnect','firstHit'])o[k][rel(r[k])]++;
   const h=rel(r.firstHit);if(h<2){if(r.firstHit===r.winner)o.hitThenWon[h]++;o.firstHitRound[h]+=r.firstHitRound}
   o.openingSummons[0]+=r.openingSummons[starter];o.openingSummons[1]+=r.openingSummons[1-starter];
   o.openingMoves[0]+=r.openingMoves[starter];o.openingMoves[1]+=r.openingMoves[1-starter];
   if(r.replyLethal)o.lethalReply++;
  }
  console.error(mode,deck,o.firstWins,o.secondWins);
 }
 out.modes[mode]=o;
}
console.log(JSON.stringify(out,null,2));
