const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const ctx=vm.createContext({document:{getElementById(){return {classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
const base=activeRoster.filter(d=>d.kind!=='item'&&d.baseId==null);
assert.equal(base.length,25);
assert.equal(Object.keys(attackProfiles).length,25);
const keys=new Set(),art=new Set();
for(const d of base){
 const [name,motion,key,color,motif]=attackProfile(d.id);
 assert.ok(attackProfiles[d.id]);assert.ok(name&&motion&&key&&color&&motif);
 assert.ok(!keys.has(key));keys.add(key);
 const shapes=signatureArt(motif);assert.equal(shapes.length,2);assert.ok(shapes.every(s=>s.includes('<path')||s.includes('<circle')));
 assert.ok(!art.has(shapes.join('')));art.add(shapes.join(''));
}
for(const d of activeRoster.filter(d=>d.kind!=='item')){
 assert.equal(attackProfile(d.id),attackProfiles[d.baseId??d.id]);
 for(const p of [0,1]){
   const cut=battleCutin({id:d.id,p,target:1,dmg:10},d.name,roster[1].name,'−10');
   const [name,motion,key]=attackProfile(d.id);
   assert.ok(cut.includes(name));assert.ok(cut.includes('data-motion="'+motion+'"'));assert.ok(cut.includes('data-signature="'+key+'"'));
   assert.ok(cut.includes('sig-flight'));assert.ok(cut.includes('sig-hit'));assert.ok(cut.includes('data-pose="right-attack"'));assert.ok(cut.includes('fx-number'));
 }
}
assert.equal(attackProfile(5)[0],'箒打ち');assert.equal(attackProfile(5)[1],'sweep');
assert.equal(attackProfile(8)[0],'狐火');assert.equal(attackProfile(8)[4],'foxfire');
assert.ok(signatureAttack({id:8}).includes('sig-ranged'));assert.ok(signatureAttack({id:5}).includes('sig-melee'));
console.log('Signature attacks: 25 unique visual motifs; all '+activeRoster.filter(d=>d.kind!=='item').length+' monster dice, both teams, original poses and damage display.');
`,ctx);
for (const name of ['Cast','Float','Throw','Sweep','Claw','Hop','Whip','Bite','Slam','Dash','Charge','FoxFlight','FoxBurn','SnowArc','Beam','Flutter','Echo'])assert.ok(html.includes('@keyframes sig'+name));
