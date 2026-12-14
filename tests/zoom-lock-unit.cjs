const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('dist/index.html','utf8');
const js=html.match(/<script data-game-zoom-lock="3">([\s\S]*?)<\/script>/)[1];
const handlers={};
vm.runInNewContext(js,{window:{addEventListener(type,fn,options){handlers[type]={fn,options}}}});
const fire=(type,props)=>{const e={cancelable:true,preventDefault(){this.prevented=true},...props};handlers[type].fn(e);return !!e.prevented};
const pos=(x,y=20)=>({clientX:x,clientY:y});
let clicks=0;
const pack={click(){clicks++}};
const close={click(){clicks++}};
const target=b=>({closest:()=>b});
const tap=(x,time,b=pack)=>{assert(!fire('touchstart',{touches:[pos(x)]}));return fire('touchend',{changedTouches:[pos(x)],touches:[],timeStamp:time,isTrusted:true,target:target(b)})};
for(const type of ['touchstart','touchmove','touchend','dblclick']){
 assert.equal(handlers[type].options.passive,false);assert.equal(handlers[type].options.capture,true);
}
for(const type of ['touchstart','touchmove']){
 assert(fire(type,{touches:[pos(1),pos(2)]}));assert(!fire(type,{touches:[pos(1)]}));assert(!fire(type,{touches:[pos(1),pos(2)],cancelable:false}));
}
assert(!tap(35,100));assert(tap(34,240));assert.equal(clicks,0);
assert(!tap(35,500));assert(tap(36,699,close));assert.equal(clicks,1);
assert(!tap(35,810));assert(!tap(35,1300));assert(!tap(100,1400));
fire('touchstart',{touches:[pos(100)]});assert(!fire('touchmove',{touches:[pos(175)]}));
assert(!fire('touchend',{changedTouches:[pos(175)],touches:[],timeStamp:1490}));
assert(!tap(100,1500));fire('touchcancel',{});assert(!tap(100,1580));
assert(fire('dblclick',{}));assert(!fire('dblclick',{cancelable:false}));
for(const type of ['gesturestart','gesturechange','gestureend'])assert.equal(fire(type),true);
assert(fire('wheel',{ctrlKey:true}));assert(!fire('wheel',{ctrlKey:false}));
assert(fire('keydown',{metaKey:true,key:'+'}));assert(!fire('keydown',{ctrlKey:true,key:'Tab'}));
assert.match(html,/\.gdd-overlay,\.gdd-overlay \*\{touch-action:manipulation;touch-action:pan-x pan-y\}/);
assert.match(html,/<meta name="viewport"[^>]*user-scalable=no/);
assert.match(html,/data-release-version="v94">v94/);
assert.match(html,/prev\?\.focus\(\{preventScroll:true\}\)/);
console.log('PASS: touch pan, pinch, cross-overlay double taps, new-button activation, focus protections');
