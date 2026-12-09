const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
assert.ok(html.includes('height:100svh'));
assert.match(html,/#gameScreen\{display:grid;grid-template-columns:minmax\(0,1fr\);grid-template-rows:minmax\(0,1fr\) clamp\(176px,34%,294px\)\}/);
assert.match(html,/#gameScreen \.boardwrap\{grid-template-rows:42px minmax\(0,1fr\) 29px\}/);
assert.match(html,/#gameScreen \.cockpit\{[^}]*overflow-y:auto/);
const controls={scrollTop:0},els={control:{parentElement:controls}};const ctx=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert,controls});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
reset();controls.scrollTop=100;render();assert.equal(controls.scrollTop,100);
S.phase='summon';render();assert.equal(controls.scrollTop,0);
controls.scrollTop=150;render();assert.equal(controls.scrollTop,150);
S.phase='action';render();assert.equal(controls.scrollTop,0);
controls.scrollTop=55;S.phase='cpu';S.turn=1;render();assert.equal(controls.scrollTop,0);
console.log('Stable arena layout tracks, stable viewport units and independently scrolling controls across phases');
`,ctx);
