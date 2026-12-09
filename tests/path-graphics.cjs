const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
const html=fs.readFileSync('dist/index.html','utf8');
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
reset();const c=idx(6,8);S.board[c]=0;
assert.ok(!pathTileArt(c).includes('path-link'));
for(const [x,y,p] of [[6,7,1],[7,8,0],[6,9,1],[5,8,0]])S.board[idx(x,y)]=p;
for(const dir of ['n','e','s','w'])assert.ok(pathTileArt(c).includes('path-link '+dir));
S.board[idx(7,8)]=-1;assert.ok(!pathTileArt(c).includes('path-link e'));
S.board[idx(12,0)]=1;S.board[idx(0,1)]=0;
assert.ok(!pathTileArt(idx(12,0)).includes('path-link e'));assert.ok(!pathTileArt(idx(0,1)).includes('path-link w'));
S.board[idx(6,1)]=1;assert.ok(pathTileArt(idx(6,1)).includes('path-link n'));
const before=JSON.stringify(S.board);render();assert.equal(JSON.stringify(S.board),before);
assert.equal(($('board').innerHTML.match(/class="path-face"/g)||[]).length,S.board.filter(v=>v>=0).length);
assert.ok($('board').innerHTML.includes('aria-hidden="true"'));
console.log('Path graphics: mixed-owner connectivity, all cardinal directions, core link, no wrap, deployed tiles only, board unchanged');
`,ctx);
