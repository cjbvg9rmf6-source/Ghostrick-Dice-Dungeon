const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dom={},ctx=vm.createContext({document:{getElementById:n=>dom[n]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
const html=fs.readFileSync('dist/index.html','utf8');vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
for(const prefix of ['offline','watch','room'])assert.ok(html.includes('id="'+prefix+'DeployCap"><option value="10">10</option><option value="11">11</option><option value="12">12</option>'));
vm.runInContext(`
for(const prefix of ['offline','watch','room'])for(const limit of [10,11,12]){
 $(prefix+'DeployCap').value=String(limit);matchRules=readRules(prefix);reset();assert.equal(deployCap(),limit);
 S.players[0].summons=limit-1;render();assert.equal($('deploymentRemaining').textContent,'残り展開 1/'+limit);
 const p=S.players[0],d=p.pool[0];const chosen=[{id:d,lv:roster[d].lv,type:'summon'},{id:d,lv:roster[d].lv,type:'summon'}];
 assert.ok(summonChoices(0,chosen).opts.length);
 assert.ok(summon(0,d,bestPlace(0)));assert.equal(p.summons,limit);
 beginTurn();render();assert.equal($('deploymentRemaining').textContent,'残り展開 0/'+limit);
 assert.equal(summonChoices(0,chosen).opts.length,0);
 assert.equal(summon(0,p.pool[0],bestPlace(0)),false);
 const before=p.crest.move;bankCrests(0,[{type:'move'}]);assert.equal(p.crest.move,before+1);
 if(prefix==='watch'){watching=true;render();assert.ok($('watchStock').innerHTML.includes('残り展開 0/'+limit));watching=false}
}
`,ctx);
console.log('PASS: same 10/11/12 selector in three modes, display 1→0, cap and continued normal crest rolls.');
