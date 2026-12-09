const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const poses=['front','right','left','back','front-attack','right-attack','left-attack','back-attack'];
const rules={};
for(const pose of poses){
 const prefix='.directional-art[data-model="1"][data-pose="'+pose+'"]{';
 const start=html.indexOf(prefix);assert.ok(start>=0,pose);
 const rule=html.slice(start+prefix.length,html.indexOf('}',start));
 const [normal,landscape]=rule.split(';').map(s=>s.split(':').slice(1).join(':'));
 rules[pose]={normal,landscape};
 if(pose.startsWith('back'))assert.equal(normal,'none');else{
  assert.ok(normal.startsWith('url("data:image/svg+xml,'));
  const svg=decodeURIComponent(normal.slice('url("data:image/svg+xml,'.length,-2));
  assert.ok(svg.includes('viewBox="0 0 160 160"'));
  const pupils=(svg.match(/fill="#17151d"/g)||[]).length;
  assert.equal(pupils,2,pose);
 }
}
const rotation={front:'left',right:'front',left:'back',back:'right'};
for(const pose of poses){
 const suffix=pose.endsWith('-attack')?'-attack':'';
 const rot=rotation[pose.replace('-attack','')]+suffix;
 assert.equal(rules[pose].landscape,rules[rot].normal,pose);
}
assert.ok(html.includes('.fx-duel-sprite .directional-art[data-model="1"]::after,.fx-summon-model .directional-art[data-model="1"]::after{background-image:var(--specter-eyes,none)}'));
assert.ok(html.includes('.model-art[data-model="1"]:not(.directional-art)'));
const ctx=vm.createContext({document:{getElementById(){return {classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
const specters=activeRoster.filter(d=>(d.baseId??d.id)===1);
for(const d of specters){
 assert.ok(modelArt(d).includes('data-model="1"'));
 for(const facing of DIRECTIONS){
  const u={...d,p:0,facing};
  assert.ok(directionalModelArt(u).includes('data-model="1" data-pose="'+facing+'"'));
  attackPoses.set(u,true);assert.ok(directionalModelArt(u).includes('data-model="1" data-pose="'+facing+'-attack"'));
 }
}
console.log('Specter: all normal/attack orientations, variant models, detail art, landscape rotation, and unrotated cut-ins.');
`,ctx);
