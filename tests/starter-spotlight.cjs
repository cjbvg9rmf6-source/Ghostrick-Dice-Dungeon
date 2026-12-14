const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
function make(search,n){
 const timers=[],nodes={},calls=[],map=new Map(),storage={getItem:k=>map.get(k)??null,setItem(k,v){map.set(k,v)}};
 const ctx=vm.createContext({window:{GDDRewardPack:{open:(d,o)=>new Promise(resolve=>calls.push({d,o,resolve}))}},document:{documentElement:{lang:'ja'},getElementById:id=>nodes[id]??={hidden:true,style:{},classList:{toggle(){}},focus(){}}},URLSearchParams,location:{search},console,assert,setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},confirm:()=>true,localStorage:storage});
 function run(s){return vm.runInContext(s,ctx)}
 run(js);run('Math.random=()=>'+n);
 return {run,timers,nodes,calls,map};
}
(async()=>{
 for(const [n,type] of [[0,'black'],[.999999,'rare-black']]){
  const a=make('',n);
  a.run('openStarter();openStarterBatch()');a.timers.at(-1)();
  assert.equal(a.calls.length,1);assert.equal(a.calls[0].d.type,type);
  assert.equal(a.run('starterFeaturedDie(collection.starter.pending)'),a.calls[0].d.id);
  assert.equal(a.calls[0].d.faces.length,6);assert.ok(a.calls[0].o.starterSpotlight);
  a.run('assert.equal(confirmStarter(),false);');
  a.calls[0].resolve();await Promise.resolve();await Promise.resolve();
  a.run('assert.equal(starterBusy,false);assert.equal($("starterConfirm").hidden,false);');
 }
 const p=make('?starter-preview=effects',0);
 p.map.set('dice-collection-v18',JSON.stringify({counts:[8],starter:{done:true}}));
 p.run("openStarter();assert.equal(starterEligible(),false);assert.equal(openStarterBatch(),false);");
 assert.deepEqual(JSON.parse(p.map.get('dice-collection-v18')),{counts:[8],starter:{done:true}});
 console.log('Black and Rare Black spotlight present exact earned die/faces. Existing profiles cannot enter via the private preview query.');
})().catch(e=>{console.error(e);process.exitCode=1;});
