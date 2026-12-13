const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const html=fs.readFileSync('dist/index.html','utf8');
const asset=name=>fs.readFileSync('assets/models/specter-motion/'+name+'.webp');
const hash=name=>createHash('sha256').update(asset(name)).digest('hex');
const poses=['front','right','left','back'];
const phases=['rest','rise','glide','strike'];
assert.equal(new Set(poses.flatMap(direction=>phases.map(phase=>hash(phase+'-'+direction)))).size,16);
assert.ok(!html.includes('--specter-eyes')&&!html.includes('.model-art[data-model="1"]::after'));
assert.ok(html.includes('data:image/webp;base64,'+asset('front').toString('base64')));
assert.ok(html.includes('data:image/webp;base64,'+asset('atlas').toString('base64')));
assert.match(html,/background-size:400% 400%;background-position:var\(--specter-x,0%\) 0/);
assert.match(html,/\.fx-route~\.fx-actor \.directional-art\[data-model="1"\]\{background-position-y:0\}/);
assert.doesNotMatch(html,/specterFloatFrames|specterGlideFrames|specterStrikeFrames/);
assert.match(html,/@keyframes specterGentleFloat\{0%,100%\{translate:0 0\}50%\{translate:0 -1px\}\}/);
assert.match(html,/@keyframes specterSingleStrike\{0%\{background-position-y:0\}21%\{background-position-y:100%\}69%,100%\{background-position-y:0\}\}/);
assert.match(html,/\.fx-duel-sprite:has\(>\.directional-art\[data-model="1"\]\)\{animation:specterDuelNudge/);
assert.match(html,/\.fx-duel-sprite \.directional-art\[data-model="1"\]\[data-pose\$="-attack"\]\{animation:specterSingleStrike/);
assert.match(html,/#collectionGrid \.collection-portrait \.directional-art\[data-model="1"\]\{animation:specterGentleFloat/);
assert.match(html,/@media\(prefers-reduced-motion:no-preference\)/);
const pows=pos=>{const needle='.directional-art[data-model="1"][data-pose="'+pos+'-attack"]{--specter-x:';return html.split(needle).slice(1).map(s=>parseFloat(s.slice(0,s.indexOf('%'))))};
for(let i=0;i<poses.length;i++)assert.deepEqual(pows(poses[i]).slice(0,2),[i/3*100,[2,0,3,1][i]/3*100]);
const ctx=vm.createContext({document:{getElementById(){return {classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
 for(const d of activeRoster.filter(x=>(x.baseId??x.id)===1)){
   assert.ok(modelArt(d).includes('data-model="1"'));
   for(const facing of DIRECTIONS){
     assert.ok(fxActor({...d,p:0,facing}).includes('data-model="1" data-pose="'+facing+'"'));
     assert.ok(fxActor({...d,p:0,facing},true).includes('data-model="1" data-pose="'+facing+'-attack"'));
   }
 }
`,ctx);
console.log('Validated 16 unique authored frames, actual CSS movement/attack/idle hooks, facing mappings, visual-only sprites and no pasted face overlay.');
