const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2],'utf8');
let script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const patch=(from,to)=>{assert(script.includes(from),from);script=script.replace(from,to)};
patch('pl.crest[d.ability]++;','pl.crest[d.ability]++;if(current) current[p].summon[d.ability]++;');
patch('p[k.type]-=cost(u,k,isCopied);','if(current){current[u.p].skill[k.type]+=cost(u,k,isCopied);current[u.p].casts[k.type]++}p[k.type]-=cost(u,k,isCopied);');
patch('p.trap-=choice.count*scale(u);','if(current)current[u.p].skill.trap+=choice.count*scale(u);p.trap-=choice.count*scale(u);');
const nodes={},document={getElementById:id=>nodes[id]??={classList:{toggle(){}}}};
const run=new Function('document','setTimeout','clearTimeout','confirm',script+`
render=()=>{};recordFx=()=>{};markAttack=()=>{};
const keys=['move','attack','def','magic','trap'];
const blank=()=>Object.fromEntries(keys.map(k=>[k,0]));
const metrics=()=>({roll:blank(),summon:blank(),skill:blank(),casts:blank()});
let current=null;
const basicBank=bankCrests;
bankCrests=(side,dice)=>{if(current) for(const die of dice) if(die.type!=='summon')current[side].roll[die.type]++;return basicBank(side,dice)};
function simulate(a,b,seed){
 let rng=seed>>>0;Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 reset();watching=true;watchLevels=['normal','normal'];watchFast=true;
 S.players=[a,b].map(i=>player(materializeDeck(presets[i].ids,true)));S.phase='cpu';current=[metrics(),metrics()];
 for(let round=1;round<=70;round++){S.round=round;
  for(let side=0;side<2;side++){S.turn=side;beginTurn();
   while(rollsRemaining()&&S.players[side].pool.length){const ids=autoRollDice(side);S.rollsUsed++;
    const {result,opts,upgrades,triple}=rollDice(side,ids);recordRoll(side,result,triple);
    const plan=cpuSummonPlan(side,opts,upgrades);if(plan)summon(side,plan.id,plan.v);bankCrests(side,result);
   }
   const goal=cpuGoalDistances(side);for(let n=0;n<100&&S.winner===null;n++)if(!cpuStep(side,goal))break;
   if(S.winner!==null)return {won:S.winner,current,round};
  }
 }
 return {won:null,current,round:70};
}
return {simulate,metrics,presets,diceFaces,roster};
`)(document,()=>0,()=>{},()=>true);
const {simulate,metrics,presets,diceFaces,roster}=run;
const seedBase=+(process.argv[5]||914992);
const rows=presets.map(p=>{const faces={summon:0,move:0,attack:0,def:0,magic:0,trap:0};const fixedSummon=metrics().summon;for(const id of p.ids){for(const c of diceFaces(id))faces[c]++;if(roster[id].kind!=='item'&&roster[id].ability)fixedSummon[roster[id].ability]++;}
assert.equal(Object.values(faces).reduce((a,b)=>a+b,0),90);
return {name:p.name,ids:p.ids,faces,fixedSummon,matches:0,wins:0,draws:0,rounds:0,...metrics()};});
const n=+(process.argv[3]||8);const matchups=[];
for(let a=0;a<presets.length;a++)for(let b=a+1;b<presets.length;b++) {
 let wa=0,wb=0,d=0;
 for(let j=0;j<n;j++)for(const [x,y] of [[a,b],[b,a]]){
   const r=simulate(x,y,seedBase+10007*a+1009*b+7919*j);
   if(r.won==null)d++;else if([x,y][r.won]===a)wa++;else wb++;
   [x,y].forEach((idx,seat)=>{const target=rows[idx];target.matches++;target.rounds+=r.round;target.wins+=+(r.won===seat);target.draws+=+(r.won===null);for(const key of Object.keys(r.current[seat]))for(const c of Object.keys(r.current[seat][key]))target[key][c]+=r.current[seat][key][c];});
 }
 matchups.push({a,b,wa,wb,d}); 
}
console.log(JSON.stringify({games:matchups.length*n*2,rows,matchups},null,2));
