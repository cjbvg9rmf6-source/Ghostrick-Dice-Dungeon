const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('dist/index.html','utf8');
const js=html.match(/<script data-game-zoom-lock="2">([\s\S]*?)<\/script>/)[1];
const handlers={};
vm.runInNewContext(js,{window:{addEventListener(type,fn,options){handlers[type]={fn,options}}}});
const fire=(type,props)=>{const e={cancelable:true,preventDefault(){this.prevented=true},...props};handlers[type].fn(e);return !!e.prevented};
for(const type of ['touchstart','touchmove']){
 assert.equal(handlers[type].options.passive,false);
 assert.equal(handlers[type].options.capture,true);
 for(const n of [0,1,2,3])assert.equal(fire(type,{touches:{length:n}}),n>1);
 assert.equal(fire(type,{touches:{length:2},cancelable:false}),false);
}
assert.equal(handlers.touchend,undefined);
for(const type of ['gesturestart','gesturechange','gestureend'])assert.equal(fire(type),true);
assert.equal(fire('wheel',{ctrlKey:true}),true);
assert.equal(fire('wheel',{ctrlKey:false}),false);
assert.equal(fire('keydown',{metaKey:true,key:'+'}),true);
assert.equal(fire('keydown',{ctrlKey:true,key:'Tab'}),false);
assert.match(html,/:where\(html,body,body \*\)\{touch-action:manipulation;touch-action:pan-x pan-y\}/);
assert.match(html,/<meta name="viewport"[^>]*user-scalable=no/);
assert.match(html,/data-release-version="v80">v80/);
console.log('Zoom guard unit checks passed');
