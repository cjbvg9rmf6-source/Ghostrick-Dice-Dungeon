const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const D=process.env.GDD_QA_DIR||'/tmp/gdd-deckrarity-1223';
(async()=>{
const body=fs.readFileSync((process.env.GDD_CANDIDATE||D+'/candidate')+'/dist/index.html','utf8');
const browser=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});
try{
for(const [width,height] of [[844,390],[568,320],[390,844]]){
const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1});
const errors=[];p.on('pageerror',e=>errors.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
await p.route('**/*',r=>r.request().url().startsWith('https://test.invalid/')?(new URL(r.request().url()).pathname==='/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:404})):r.fulfill({status:204}));
await p.goto('https://test.invalid/');await p.locator('#titleStart').tap();await p.locator('#offline').tap();
const fixture=await p.evaluate(()=>{
collection.counts=roster.map(()=>0);
const normal=activeRoster.filter(d=>d.kind==='normal'&&d.lv!==4).slice(0,15);deck=normal.map(d=>d.id);
for(const d of normal)collection.counts[d.id]=1;
const rare=activeRoster.find(d=>d.kind==='rare'&&d.lv<4&&!normal.some(n=>n.name===d.name));
const black=activeRoster.find(d=>d.kind==='black'&&d.name!==rare.name&&d.lv<4);
collection.counts[rare.id]=1;collection.counts[black.id]=1;
activePreset=-1;saveDeckLibrary();renderDeck();
return {deck:[...deck],rare:rare.id,rareKey:deckCharacterKey(rare),black:black.id,blackKey:deckCharacterKey(black)};
});
await p.locator('#deckRows [data-slot="0"]').tap();
const filter=p.locator('#deckCharacterRarity');
const layout=async()=>{const m=await p.evaluate(()=>{const d=$('deckCharacterPicker'),g=$('deckCharacterChoices'),r=$('deckCharacterRarity');return {dialog:[d.clientWidth,d.clientHeight,d.scrollWidth,d.scrollHeight],grid:[g.clientWidth,g.clientHeight,g.scrollWidth,g.scrollHeight],rank:[r.clientWidth,r.scrollWidth]}});assert.ok(m.dialog[2]<=m.dialog[0]+1&&m.dialog[3]<=m.dialog[1]+1,JSON.stringify(m));assert.ok(m.grid[2]<=m.grid[0]+1&&m.grid[3]<=m.grid[1]+1,JSON.stringify(m));assert.ok(m.rank[1]<=m.rank[0]+1)};
for(const [lang,labels] of [['ja',['全て','白','黒','レアブラック']],['en',['All','White','Black','Rare Black']],['zh-CN',['全部','白','黑','稀有黑']]]){
await p.evaluate(l=>{document.documentElement.lang=l;renderDeckCharacterPicker()},lang);
assert.deepEqual(await filter.locator('button').allTextContents(),labels);
for(const kind of ['normal','black','rare','all']){
await filter.locator('[data-deck-rarity="'+kind+'"]').tap();
assert.equal(await filter.locator('[data-deck-rarity="'+kind+'"]').getAttribute('aria-pressed'),'true');
await layout();
if(kind==='rare'||kind==='black'){
 const key=kind==='rare'?fixture.rareKey:fixture.blackKey;
 assert.deepEqual(await p.locator('[data-deck-character]').evaluateAll(a=>a.map(x=>x.dataset.deckCharacter)),[key]);
 await p.locator('[data-deck-character]').tap();assert.equal(await filter.isVisible(),false);await layout();
 assert.deepEqual(await p.locator('[data-deck-choice]').evaluateAll(a=>a.map(x=>x.dataset.kind)),[kind]);
 if(lang==='ja'&&kind==='rare')await p.screenshot({path:D+'/rare-variants-'+width+'.png'});
 await p.locator('#deckCharacterBack').tap();assert.equal(await filter.locator('[data-deck-rarity="'+kind+'"]').getAttribute('aria-pressed'),'true');
}
}
}
await p.evaluate(()=>{document.documentElement.lang='ja';renderDeckCharacterPicker()});
await filter.locator('[data-deck-rarity="rare"]').tap();await p.screenshot({path:D+'/rare-filter-'+width+'.png'});
await p.locator('#deckCharacterCancel').tap();assert.deepEqual(await p.evaluate(()=>deck),fixture.deck);
await p.locator('#deckRows [data-slot="0"]').tap();assert.equal(await filter.locator('[data-deck-rarity="all"]').getAttribute('aria-pressed'),'true');
await filter.locator('[data-deck-rarity="rare"]').tap();await p.locator('[data-deck-character]').tap();await p.locator('[data-deck-choice]').tap();
const after=await p.evaluate(()=>deck);assert.equal(after[0],fixture.rare);assert.deepEqual(after.slice(1),fixture.deck.slice(1));assert.equal(after.length,15);
assert.deepEqual(errors,[]);console.log(width,height,'PASS rarity tabs JA/EN/ZH, owned-only, filtered variants, back/cancel, one-slot exact swap, no scroll');
await p.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
