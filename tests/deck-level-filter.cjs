const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const D=process.env.GDD_QA_DIR||'/tmp/gdd-levelfilter-1223';
(async()=>{
const body=fs.readFileSync((process.env.GDD_CANDIDATE||D+'/candidate')+'/dist/index.html','utf8');
const browser=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});
let count=0;try{
for(const [width,height] of [[844,390],[568,320],[390,844],[568,280],[320,480]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url().startsWith('https://test.invalid/')?(new URL(r.request().url()).pathname==='/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:404})):r.fulfill({status:204}));
 await p.goto('https://test.invalid/');await p.locator('#titleStart').tap();await p.locator('#offline').tap();
 const fixture=await p.evaluate(()=>{collection.counts=roster.map(()=>0);deck=activeRoster.filter(d=>d.kind==='normal'&&d.lv!==4).slice(0,15).map(d=>d.id);for(const id of deck)collection.counts[id]=1;for(const d of activeRoster.filter(d=>d.kind!=='normal'&&d.id%2===0))collection.counts[d.id]=1;activePreset=-1;saveDeckLibrary();renderDeck();return [...deck]});
 await p.locator('#deckRows [data-slot="0"]').tap();
 for(const lang of ['ja','en','zh-CN']){
 await p.evaluate(l=>{document.documentElement.lang=l;renderDeckCharacterPicker()},lang);
 for(const kind of ['all','normal','black','rare'])for(const level of ['all','1','2','3','4']){
  const result=await p.evaluate(({kind,level})=>{
   document.querySelector('[data-deck-rarity="'+kind+'"]').click();document.querySelector('[data-deck-level="'+level+'"]').click();
   const groups=deckCharacterGroups(),matches=g=>(kind==='all'||g.d.kind===kind)&&(level==='all'||g.d.lv===+level);
   const expected=[...groups].filter(([k,rows])=>rows.filter(matches).some(g=>kind==='all'&&level==='all'?deckCharacterAvailable(g):true)).map(([k])=>k).sort();
   const d=$('deckCharacterPicker'),g=$('deckCharacterChoices');
   const fits=()=>d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1&&g.scrollWidth<=g.clientWidth+1&&g.scrollHeight<=g.clientHeight+1&&[...g.children].every(x=>x.getBoundingClientRect().bottom<=g.getBoundingClientRect().bottom+1);
   const actual=[];let fit=true,guard=0;
   while(true){fit&&=fits();actual.push(...[...g.querySelectorAll('[data-deck-character]')].map(x=>x.dataset.deckCharacter));if($('deckCharacterNext').disabled)break;$('deckCharacterNext').click();if(++guard>100)throw Error('page loop')}
   let variants=true;for(const key of expected){deckCharacterView=key;deckCharacterPage=0;renderDeckCharacterPicker();const want=groups.get(key).filter(matches).map(g=>g.d.id).sort((a,b)=>a-b),got=[];guard=0;while(true){fit&&=fits();got.push(...[...g.querySelectorAll('[data-deck-choice]')].map(x=>+x.dataset.deckChoice));if($('deckCharacterNext').disabled)break;$('deckCharacterNext').click();if(++guard>100)throw Error('variant page loop')}variants&&=JSON.stringify(want)===JSON.stringify(got.sort((a,b)=>a-b));$('deckCharacterBack').click();}
   return {expected,actual:actual.sort(),fit,variants,active:[$('deckCharacterRarity').querySelector('[aria-pressed=true]').dataset.deckRarity,$('deckCharacterLevel').querySelector('[aria-pressed=true]').dataset.deckLevel],grid:[g.clientHeight,g.scrollHeight]};
  },{kind,level});
  assert.deepEqual(result.actual,result.expected,JSON.stringify({width,height,lang,kind,level,result}));assert.ok(result.fit&&result.variants,JSON.stringify({width,height,lang,kind,level,result}));assert.deepEqual(result.active,[kind,level]);count++;
 }
 }
 await p.evaluate(()=>{document.documentElement.lang='ja';renderDeckCharacterPicker()});
 await p.locator('[data-deck-rarity="black"]').tap();await p.locator('[data-deck-level="1"]').tap();
 await p.screenshot({path:D+'/black-lv1-'+width+'.png'});
 assert.deepEqual(await p.evaluate(()=>deck),fixture);
 const replacement=await p.evaluate(()=>{for(const [key,rows] of deckCharacterGroups())for(const g of rows)if(g.d.kind==='black'&&g.d.lv===1&&deckCharacterAvailable(g))return {key,id:g.d.id};return null});
 assert.ok(replacement);
 await p.evaluate(({key,id})=>{deckCharacterView=key;deckCharacterPage=0;renderDeckCharacterPicker();let guard=0;while(!$('deckCharacterChoices').querySelector('[data-deck-choice="'+id+'"]')){if($('deckCharacterNext').disabled||++guard>100)throw Error('not found');$('deckCharacterNext').click()}$('deckCharacterChoices').querySelector('[data-deck-choice="'+id+'"]').click()},replacement);
 const after=await p.evaluate(()=>deck);assert.equal(after[0],replacement.id);assert.deepEqual(after.slice(1),fixture.slice(1));assert.deepEqual(errors,[]);
 console.log(width,height,'PASS 60 combinations, all pages and exact one-slot replacement');await p.close();
}
console.log('TOTAL',count);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
