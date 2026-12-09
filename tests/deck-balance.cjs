const fs=require('fs'),assert=require('node:assert/strict');
const script=fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const els={},document={getElementById:id=>els[id]??={classList:{toggle(){}}}};
const run=new Function('document','setTimeout','clearTimeout','confirm',script+`
render=()=>{};recordFx=()=>{};markAttack=()=>{};
function simulate(a,b,seed){
 let rng=seed>>>0;Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 reset();watching=true;watchLevels=['normal','normal'];watchFast=true;
 S.players=[a,b].map(i=>player(materializeDeck(presets[i].ids,true)));S.phase='cpu';
 for(let round=1;round<=100;round++){S.round=round;
  for(let side=0;side<2;side++){S.turn=side;beginTurn();
   while(rollsRemaining()&&S.players[side].pool.length){const ids=autoRollDice(side);S.rollsUsed++;
    const {result,opts,upgrades,triple}=rollDice(side,ids);recordRoll(side,result,triple);
    const plan=cpuSummonPlan(side,opts,upgrades);if(plan)summon(side,plan.id,plan.v);bankCrests(side,result);
   }
   const goal=cpuGoalDistances(side);for(let n=0;n<100&&S.winner===null;n++)if(!cpuStep(side,goal))break;
   if(S.winner!==null)return {winner:S.winner,round};
  }
 }
 return {winner:null,round:100};
}
return {simulate,presets,roster,diceFaces,unitSkills};
`)(document,()=>0,()=>{},()=>true);
const n=Number(process.argv[2]??10),seedBase=Number(process.argv[3]??20261208);
const {presets,simulate,roster,diceFaces}=run;
const rows=presets.map(p=>({name:p.name,w:0,l:0,d:0,firstW:0,secondW:0,firstN:0,secondN:0,rounds:0}));
let first=0,second=0,draw=0;const matrix=Array.from({length:presets.length},()=>Array.from({length:presets.length},()=>({w:0,l:0,d:0})));
for(let a=0;a<presets.length;a++)for(let b=a+1;b<presets.length;b++){
 for(let j=0;j<n;j++)for(const [x,y] of [[a,b],[b,a]]){
   const r=simulate(x,y,seedBase+10007*a+1009*b+7919*j);rows[x].firstN++;rows[y].secondN++;
   rows[x].rounds+=r.round;rows[y].rounds+=r.round;
   if(r.winner===0){first++;rows[x].w++;rows[y].l++;rows[x].firstW++;matrix[x][y].w++;matrix[y][x].l++}
   else if(r.winner===1){second++;rows[y].w++;rows[x].l++;rows[y].secondW++;matrix[y][x].w++;matrix[x][y].l++}
   else{draw++;rows[x].d++;rows[y].d++;matrix[x][y].d++;matrix[y][x].d++}
 }
 console.error(a,b,matrix[a][b]);
}
const profile=presets.map(p=>{const faces={};for(const id of p.ids)for(const x of diceFaces(id))faces[x]=(faces[x]||0)+1;return {name:p.name,faces,ids:p.ids,levels:[1,2,3,4].map(l=>p.ids.filter(i=>roster[i].lv===l).length)}});
console.log(JSON.stringify({n,seedBase,first,second,draw,rows,matrix,profile},null,2));
