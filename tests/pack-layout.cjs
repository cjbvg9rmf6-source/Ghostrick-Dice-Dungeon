const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const rules=sel=>Array.from(html.matchAll(/([^{}]+)\{([^{}]*)\}/g)).filter(m=>m[1].trim().endsWith(sel)).map(m=>m[2]);
const inline=sel=>rules(sel).at(-1);
const percent=(rule,key)=>Number(rule.match(new RegExp('(?:^|;)'+key+':([0-9.]+)%'))[1]);
const portrait=inline('.gdd-pack.foil-pack .foil-hero');
const logo=inline('.gdd-pack.foil-pack .foil-type');
// Wrapper is .66 wide/high. The hero's transparent pad and logo's SVG margin provide extra separation.
const portraitBottom=percent(portrait,'top')+.66*percent(portrait,'width');
assert.ok(percent(logo,'top')>=portraitBottom-1);
assert.ok(percent(portrait,'left')+percent(portrait,'width')<100);
assert.equal(inline('.gdd-overlay[data-phase="result"] .gdd-pack.foil-pack'),'display:none');
assert.ok(rules('.gdd-overlay[data-phase="result"] .gdd-scene').some(rule=>rule.includes('grid-template-rows:auto auto')));
assert.ok(html.includes(fs.readFileSync('booster-wordmark-full.svg','utf8').trim()),'full pack wordmark maintained');
console.log('Pack art fits horizontally, title sits below it, and wrapper yields to the reward.');
