'use strict';
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8'), scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,2);
class E{
 constructor(tag='div',id=''){this.tag=tag;this.id=id;this.nodeType=1;this.attrs={};this.childNodes=[];this.events={};this.classList={contains:x=>(this.attrs.class||'').split(' ').includes(x)}}
 append(el){el.parentElement=this;this.childNodes.push(el)}
 prepend(el){el.parentElement=this;this.childNodes.unshift(el)}
 setAttribute(k,x){this.attrs[k]=x}
 getAttribute(k){return this.attrs[k]??null}
 hasAttribute(k){return k in this.attrs}
 matches(s){return s.split(',').some(k=>k.trim()==='#'+this.id||k.trim()===this.tag)}
 closest(s){return this.matches(s)?this:this.parentElement?.closest(s)||null}
 addEventListener(name,f){this.events[name]=f}
}
const T=t=>({nodeType:3,nodeValue:t});
function make(query='',stored){
 const h=new E('html'),head=new E('head'),body=new E('body'),s=new E('section','setup'),title=new E('h1'),button=new E('button'),btitle=new E('div'),units=new E('span');
 h.append(head);h.append(body);body.append(s);s.append(title);s.append(button);s.append(btitle);s.append(units);
 const content=T('ゴーストリック・ダイス・ダンジョン'), action=T('ダイスを振る'), hint=T('選択中の3個を振る。変更する場合はダイスをタップ。'), unit=T('雪女');
 units.setAttribute('class','unit-nameplate');title.append(content);button.append(action);btitle.append(hint);units.append(unit);
 button.setAttribute('aria-label','展開図を選択');
 button.setAttribute('data-side','host');
 const saved={}; if(stored)saved['ghostrick-gdd-locale-v1']=stored;
 let observer,confirmed,preservedUrl;
 const window={confirm(s){confirmed=s;return true}};
 const ctx={window,URL,URLSearchParams,location:{search:query,href:'https://example.test/'+query},history:{state:{preserved:true},replaceState(_,__,href){preservedUrl=href}},localStorage:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v},document:{head,body,documentElement:h,createElement:t=>new E(t),getElementById:()=>s},MutationObserver:class {constructor(cb){observer=cb}observe(){}} };
 vm.runInNewContext(scripts.at(-1)[1],ctx);
 const input=s.childNodes[0].childNodes[0],change=x=>{input.value=x;input.events.change()};
 return {h,content,unit,action,hint,button,observe:m=>observer([m]),window,saved,change,get confirmed(){return confirmed},get preservedUrl(){return preservedUrl}};
}
const fixture=make();
assert.equal(fixture.h.lang,'ja');
assert.equal(fixture.action.nodeValue,'ダイスを振る');
fixture.change('en');
assert.equal(fixture.h.lang,'en');
assert.equal(fixture.action.nodeValue,'Roll Dice');
assert.equal(fixture.content.nodeValue,'Ghostrick Dice Dungeon');
assert.equal(fixture.hint.nodeValue,'Roll the 3 selected dice. Tap a die to change it.');
assert.equal(fixture.unit.nodeValue,'Yu');
assert.equal(fixture.button.getAttribute('aria-label'),'Choose a Layout');
assert.equal(fixture.button.getAttribute('data-side'),'host');
fixture.window.confirm('現在の対戦を終了してメニューへ戻りますか？');
assert.equal(fixture.confirmed,'End the current match and return to the menu?');
fixture.action.nodeValue='ルームに参加';fixture.observe({type:'characterData',target:fixture.action});
assert.equal(fixture.action.nodeValue,'Join Room');
fixture.change('zh-CN');
assert.equal(fixture.action.nodeValue,'加入房间');
assert.equal(fixture.unit.nodeValue,'雪');
assert.equal(fixture.saved['ghostrick-gdd-locale-v1'],'zh-CN');
assert.equal(make('',fixture.saved['ghostrick-gdd-locale-v1']).action.nodeValue,'掷骰');
fixture.change('ja');
assert.equal(fixture.action.nodeValue,'ルームに参加');
assert.equal(fixture.button.getAttribute('aria-label'),'展開図を選択');
const deepLink=make('?lang=zh&usage_test=1','en');
assert.equal(deepLink.h.lang,'zh-CN');
deepLink.change('ja');
assert.equal(deepLink.preservedUrl,'https://example.test/?usage_test=1');
const footer=make('?lang=en');
footer.action.nodeValue='Ghostrick Alucard';footer.observe({type:'characterData',target:footer.action});
assert.equal(footer.action.nodeValue,'Ghostrick Alucard');
console.log('GDD locales: Japanese default, English and Simplified Chinese, saved preference, query override, translated dynamic UI/alerts/accessibility, game identifiers unchanged.');
