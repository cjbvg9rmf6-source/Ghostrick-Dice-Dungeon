const fs=require('fs'),vm=require('vm');
const els={};const ctx=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
matchRules={doubleDice:false,tripleCrest:false};

const check=(v,m)=>{if(!v)throw Error(m)};
for(const d of activeRoster){let faces=diceFaces(d.id);check(faces.length===6,'six faces');check(faces.filter(x=>x==='summon').length===5-d.lv,'summon count');check((faceStrip(d.id).match(/class="die-face"/g)||[]).length===6,'icons six');for(let n=0;n<6;n++){const orig=Math.random;Math.random=()=> (n+.1)/6;const r=rollDice(0,[d.id]);Math.random=orig;check(r.result[0].type===faces[n],'roll matches shown face')}}
reset();let r=Math.random;Math.random=()=>0;doRoll();Math.random=r;check(S.phase==='summon','summon phase');for(let s=0;s<10;s++){chooseShape(s);check(S.shape===s,'shape selected');if(S.anchor!==null){const v={a:S.anchor,c:coords(S.anchor,S.shape,S.rotation)},plan=foldPlan(v);check(valid(v.c,0),'chosen placement');check(plan.length===6&&new Set(plan.map(x=>x.i)).size===6,'six unfold faces');check(plan.every(x=>x.parent===null||near(x.parent).includes(x.i)),'hinge adjacency')}}
const v=bestPlace(0);S.anchor=v.a;S.shape=v.s;S.rotation=v.r;$('confirm').onclick();check(S.players[0].summons===1&&S.phase==='action','after deployment');
console.log('15 dice x 6 faces match roll, 10 shape choices, six connected unfolding faces, summon confirmed')
`,ctx)
