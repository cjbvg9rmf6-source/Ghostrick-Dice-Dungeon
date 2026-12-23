const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const body=fs.readFileSync('dist/index.html','utf8'),b=await chromium.launch({executablePath:'/tmp/chromium',args:['--no-sandbox','--disable-gpu']});try{
for(const [width,height] of [[390,844],[568,320],[844,390]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1});let errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.addInitScript(()=>localStorage.setItem('dice-collection-v18',JSON.stringify({starter:{done:true},counts:[]})));
 await p.route('**/*',r=>r.request().url().startsWith('https://test.invalid/')?(new URL(r.request().url()).pathname==='/'?r.fulfill({body,contentType:'text/html;charset=UTF-8'}):r.fulfill({status:404})):r.fulfill({status:204}));
 await p.goto('https://test.invalid/');await p.locator('#titleStart').tap();await p.locator('#offline').tap();
 const result=await p.evaluate(()=>{const names=['ランタン','マリー','フロスト','魔女','デュラハン','スパンキー','妖精','ワーウルフ','駄天使','パワーアップ','セイレーン','蘇生の秘宝','マスターアルカード','シュタイン','人形'];const kinds=['normal','black','normal','normal','normal','normal','black','normal','black','item','normal','item','normal','normal','normal'];deck=names.map((n,i)=>activeRoster.find(d=>d.name===n&&d.kind===kinds[i]).id);collection.counts=roster.map(()=>0);for(const id of deck)collection.counts[id]=1;const target=deck[12];collection.counts[target]=0;activePreset=-1;renderDeck();return {deck:deck.slice(),ready:deckReady(),disabled:$('deckNext').disabled,label:$('deckNext').textContent,hint:$('deckHint').textContent,marked:[...$('deckRows').querySelectorAll('[data-unowned]')].map(x=>x.innerText),rare:rareCount(deck),lv4:level4Count(deck),reason:deckUnavailableReason()}});
 assert.equal(result.deck.length,15);assert.equal(result.rare,0);assert.equal(result.lv4,2);assert.equal(result.ready,false);assert.equal(result.disabled,true);assert.equal(result.label,'未所持あり');assert.equal(result.marked.length,1);assert.match(result.marked[0],/マスターアルカード/);
 await p.screenshot({path:'/tmp/gdd-deckready-1223/missing-'+width+'.png'});
 const fixed=await p.evaluate(()=>{collection.counts[deck[12]]=1;renderDeck();return {ready:deckReady(),disabled:$('deckNext').disabled,marked:$('deckRows').querySelectorAll('[data-unowned]').length,reason:deckUnavailableReason()}});
 assert.deepEqual(fixed,{ready:true,disabled:false,marked:0,reason:null});assert.deepEqual(await p.evaluate(()=>deck),result.deck);
 const loan=await p.evaluate(()=>{const pr=loanPresets()[0];deck=[...pr.ids];activePreset=0;collection.counts=roster.map(()=>0);renderDeck();return {ready:deckReady(),label:$('deckNext').textContent,marked:$('deckRows').querySelectorAll('[data-unowned]').length}});
 assert.deepEqual(loan,{ready:true,label:'デッキ決定',marked:0});assert.deepEqual(errors,[]);
 console.log(width,height,'PASS exact screenshot names, ownership gate, valid custom and unchanged loan; no rules changed');await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
