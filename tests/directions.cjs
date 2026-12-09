const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const manifest=JSON.parse(fs.readFileSync('assets/models/directions/manifest.json','utf8'));
const poses=['front','right','left','back','front-attack','right-attack','left-attack','back-attack'];
assert.equal(manifest.length,25);
for(const row of manifest){assert.deepEqual(Object.keys(row.poses),poses);for(const p of Object.values(row.poses))assert.ok(fs.statSync(p).size>100)}
const html=fs.readFileSync('dist/index.html','utf8');assert.ok(html.includes(fs.readFileSync('assets/models/directions/atlas.webp').toString('base64')));
const els={},callbacks=[];const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:fn=>{callbacks.push(fn);return callbacks.length},clearTimeout(){},confirm:()=>true,callbacks});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
for(const d of roster){if(d.kind==='item'||d.kind==='retired')continue;
 for(const f of DIRECTIONS){const u={...d,p:0,facing:f};assert.ok(directionalModelArt(u).includes('data-pose="'+f+'"'));attackPoses.set(u,{});assert.ok(directionalModelArt(u).includes('data-pose="'+f+'-attack"'));attackPoses.delete(u)}
}
assert.equal(facingBetween(100,101),'right');assert.equal(facingBetween(100,99),'left');assert.equal(facingBetween(100,100-W),'back');assert.equal(facingBetween(100,100+W),'front');
assert.equal(rotateFacing('right'),'front');assert.equal(rotateFacing('back'),'right');
assert.equal(reverseFacing('right'),'left');assert.equal(reverseFacing('back'),'front');
reset();const u={...roster[0],uid:1,p:0,pos:100,max:roster[0].hp,guard:0};S.units=[u];S.board[100]=0;S.board[101]=0;S.players[0].crest.move=2;
assert.equal(unitFacing(u),'back');assert.ok(moveTo(u,101));assert.equal(u.facing,'right');
const enemy={...roster[1],uid:2,p:1,pos:102,max:roster[1].hp,guard:0};S.units.push(enemy);S.board[102]=1;S.players[0].crest.attack=1;assert.ok(attack(u,102));assert.ok(directionalModelArt(u).includes('data-pose="right-attack"'));callbacks.at(-1)();assert.ok(directionalModelArt(u).includes('data-pose="right"'));
assert.equal(flipState(S).units.find(x=>x.uid===1).facing,'left');
console.log('200 sprites verified; all variants and directional move, attack, timeout, mirroring checked');
`,ctx);
