const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
const html=fs.readFileSync('dist/index.html','utf8');
const manifest=JSON.parse(fs.readFileSync('assets/models/manifest.json','utf8'));
assert.equal(manifest.length,25);
assert.equal(new Set(manifest.map(d=>d.id)).size,25);
assert.ok(html.includes(fs.readFileSync('assets/models/atlas.webp').toString('base64')));
assert.equal(manifest.filter(d=>d.provisional).length,0);
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
for(const d of roster){
 if(d.kind==='item'||d.kind==='retired'){assert.equal(modelId(d),null);continue}
 const id=d.baseId??d.id;assert.equal(modelId(d),id);
 for(const p of [0,1]){reset();let u={...d,p,uid:1,pos:100,max:d.hp,guard:0};S.units=[u];S.board[100]=p;S.selected=u.uid;render();assert.ok($('board').innerHTML.includes('data-model="'+id+'"'));assert.ok($('board').innerHTML.includes('unit owner'+p+' model-unit'));assert.ok(!$('board').innerHTML.includes('<em>'));assert.ok($('board').innerHTML.includes('unit-hp-meter'));assert.ok($('board').innerHTML.includes('--hp-percent:100%'));assert.ok($('board').innerHTML.includes('--hp-color:'+(p===1?'#ff806e':'#59e5ed')));assert.ok($('board').innerHTML.includes('--hp-track:'+(p===1?'#592620':'#16444c')));assert.ok($('board').innerHTML.includes('HP '+d.hp+'/'+d.hp));assert.ok($('detail').innerHTML.includes('model-detail'));}
}
reset();S.phase='action';S.players[0].pool=[0,...S.players[0].pool.filter(x=>x!==0)];let placed=bestPlace(0);assert.ok(summon(0,0,placed));render();assert.ok($('board').innerHTML.includes('data-model="0"'));S.units=[];render();assert.ok(!$('board').innerHTML.includes('data-model="0"'));
assert.ok(unitHpMeter({hp:12,max:40}).includes('--hp-percent:30%'));for(const hp of [40,20,5,0]){assert.ok(unitHpMeter({p:0,hp,max:40}).includes('--hp-color:#59e5ed'));assert.ok(unitHpMeter({p:1,hp,max:40}).includes('--hp-color:#ff806e'));}assert.ok(unitHpMeter({hp:0,max:40}).includes('--hp-percent:0%'));assert.ok(unitHpMeter({hp:50,max:40}).includes('--hp-percent:100%'));
console.log('All 56 monster dice display canonical miniature, both teams, HP and selection details, summon/removal');
`,ctx);
