const fs=require('fs'),cp=require('child_process');
const source=fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const opening=process.argv[5]==='opening';
const current=opening?source.replace('const isOpeningFirstTurn=()=>S.round===1&&S.turn===(onlineSession?.seat===1?1:0);','let simulationStarter=0;const isOpeningFirstTurn=()=>S.round===1&&S.turn===simulationStarter;'):source.replace('const ruleLimit=()=>S.rules?.doubleDice&&!isOpeningFirstTurn()?2:1;','const ruleLimit=()=>S.rules?.doubleDice?2:1;');
const prior=cp.execFileSync('git',['show','274ee31035837240ccb97962efc657093635675d:dist/index.html'],{maxBuffer:16*1024*1024}).toString().match(/<script>([\s\S]*?)<\/script>/)[1];
const extract=(name,end)=>prior.slice(prior.indexOf('function '+name+'('),prior.indexOf('function '+end+'(')).replace('function '+name+'(','function old_'+name+'(');
const old=extract('cpuBestPlace','cpuGoalDistances')+extract('chooseCpuDice','cpuTurn')+extract('cpuSummonPlan','finishCpuRoll')+extract('cpuStep','cpuActions');
const els={},document={getElementById:id=>els[id]??={classList:{toggle(){}}}};
const run=new Function('document','setTimeout','clearTimeout','confirm',current+old+`
render=()=>{};recordFx=()=>{};markAttack=()=>{};
const nextRng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const upgraded=[chooseCpuDice,cpuSummonPlan,cpuBestPlace,cpuStep],legacy=[old_chooseCpuDice,old_cpuSummonPlan,old_cpuBestPlace,old_cpuStep];
function simulate(deckIndex,seed,starter,newSeat,mode){
 const r=[nextRng(seed),nextRng(seed^0x9e3779b9)];
 reset();if(typeof simulationStarter!=='undefined')simulationStarter=starter;watching=true;watchLevels=['normal','normal'];watchFast=true;S.rules={doubleDice:true,tripleCrest:true};S.players=[0,1].map(i=>player(materializeDeck(presets[deckIndex].ids,true,r[i])));S.phase='cpu';
 let firstHit=null,kills=[0,0],guardMoves=[0,0],oldLog=addLog;
 addLog=(msg)=>{if(msg.includes('がコアを防衛'))guardMoves[S.turn]++;oldLog(msg)};
 for(let round=1;round<=100;round++){
  S.round=round;
  for(const side of [starter,1-starter]){
   [chooseCpuDice,cpuSummonPlan,cpuBestPlace,cpuStep]=mode==='mirror'||mode==='mixed'&&side===newSeat?upgraded:legacy;
   Math.random=r[side];S.turn=side;beginTurn();
   while(rollsRemaining()&&S.players[side].pool.length){
    const ids=autoRollDice(side);S.rollsUsed++;const {result,opts,upgrades,triple}=rollDice(side,ids);recordRoll(side,result,triple);
    const plan=cpuSummonPlan(side,opts,upgrades);if(plan)summon(side,plan.id,plan.v);bankCrests(side,result);
   }
   const hp=S.players[1-side].hp,goal=cpuGoalDistances(side);
   for(let n=0;n<100&&S.winner===null;n++) {const before=S.units.filter(u=>u.p===1-side).length;if(!cpuStep(side,goal))break;kills[side]+=Math.max(0,before-S.units.filter(u=>u.p===1-side).length)}
   if(firstHit===null&&S.players[1-side].hp<hp)firstHit=side;
   if(S.winner!==null){addLog=oldLog;return {winner:S.winner,round,firstHit,kills,guardMoves}}
  }
 }
 addLog=oldLog;return {winner:null,round:100,firstHit,kills,guardMoves};
}
return {simulate,presets};
`)(document,()=>0,()=>{},()=>true);
const n=Number(process.argv[2]??10),seed=Number(process.argv[3]??20261214),modes=process.argv[4]?.split(',')??['mixed','mirror','legacy'];
const result={n,seed,opening,modes:{}};
for(const mode of modes){
 let stats={first:0,second:0,draw:0,newWins:0,oldWins:0,newFirstWins:0,newSecondWins:0,firstHit:[0,0,0],firstHitWinner:0,kills:[0,0],guardMoves:[0,0],rounds:0,deck:[]};
 for(let d=0;d<run.presets.length;d++){
  let wins=0,loss=0,draw=0;
  for(let j=0;j<n;j++)for(const starter of [0,1]){
   const newSeat=j%2;const r=run.simulate(d,seed+10007*d+7919*j,starter,newSeat,mode);
   if(r.winner===null){stats.draw++;draw++}else {if(r.winner===starter)stats.first++;else stats.second++;if(r.winner===newSeat){stats.newWins++;wins++;if(newSeat===starter)stats.newFirstWins++;else stats.newSecondWins++}else{stats.oldWins++;loss++}}
   stats.firstHit[r.firstHit===null?2:r.firstHit===starter?0:1]++;if(r.firstHit!==null&&r.firstHit===r.winner)stats.firstHitWinner++;
   stats.kills[0]+=r.kills[newSeat];stats.kills[1]+=r.kills[1-newSeat];
   stats.guardMoves[0]+=r.guardMoves[newSeat];stats.guardMoves[1]+=r.guardMoves[1-newSeat];stats.rounds+=r.round;
  }
  stats.deck.push({name:run.presets[d].name,wins,loss,draw});console.error(mode,d,wins,loss,draw,stats.first,stats.second);
 }
 result.modes[mode]=stats;
}
console.log(JSON.stringify(result,null,2));
