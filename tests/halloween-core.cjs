const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
const html=fs.readFileSync('dist/index.html','utf8');
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
reset();render();
assert.ok(coreArt(0).includes('data-core-team="0"'));assert.ok(coreArt(1).includes('data-core-team="1"'));
assert.equal(($('board').innerHTML.match(/class="core-art"/g)||[]).length,2);
for(const p of [0,1]){
 const cut=battleCutin({kind:'hit',id:0,uid:1,p,from:masters[1-p]+(p?-W:W),to:masters[1-p],target:null,dmg:1,ko:false,facing:'back'},roster[0].name,'コア','LP −1');
 assert.ok(cut.includes('data-core-team="'+(1-p)+'"'));assert.ok(cut.includes('LP −1'));
}
assert.ok(!$('board').innerHTML.includes('♛'));
console.log('Halloween core: both sides render the altar, battle closeups use the defending side, core damage unchanged.');
`,ctx);
