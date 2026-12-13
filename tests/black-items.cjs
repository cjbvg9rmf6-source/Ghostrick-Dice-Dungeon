const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
const newDeck=[0,1,2,3,5,9,21,22,23,24,25,26,28,29,35];assert.equal(roster.filter(d=>d.kind==='item').length,10);assert.equal(new Set(roster.slice(0,69).map(d=>d.id)).size,69);
for(const id of [57,58,59,60,61,62,63,64,65,66,67]){
 deck=[...newDeck.slice(0,14),id];reset();const d=roster[id],v=bestPlace(0);assert.ok(summon(0,id,v));const u=S.units[0];assert.equal(S.players[0].pool.length,14);assert.equal(u.kind,d.kind);
 assert.equal(S.players[0].crest[d.ability],1);assert.equal(u.guard,undefined);
 if(d.kind==='rare'){const it=itemTile(id,v);assert.ok(v.c.includes(it)&&it!==v.a);assert.equal(roster[S.items[it]].kind,'item');assert.equal(S.items.filter(x=>x!==null).length,1);assert.equal((faceStrip(id).match(/rare-mark/g)||[]).length,5-d.lv);render();assert.ok($('board').innerHTML.includes('has-item'))}else assert.equal(S.items.filter(x=>x!==null).length,0);
}
for(const id of [26,27,28,29,30,31,32,33,34,35]){
 deck=[...newDeck.filter(x=>x!==26)].concat(id).filter((x,i,a)=>a.indexOf(x)===i);if(deck.length<15)deck.push(4);reset();const v=bestPlace(0);
 assert.ok(summon(0,id,v));assert.equal(S.units.length,0);assert.equal(S.items[v.a],id);assert.equal(S.players[0].summons,1);assert.equal(S.players[0].pool.length,14);assert.equal(S.board.filter(x=>x===0).length,6);
}
function pickup(id,side){
 reset();const y=side===0?10:5,from=idx(6,y),to=idx(6,y+(side===0?-1:1)),next=idx(6,y+(side===0?-2:2)),far=idx(6,y+(side===0?-3:3));for(const x of [from,to,next,far])S.board[x]=side;S.board[to]=1-side;S.items[to]=id;
 const u={...roster[12],p:side,uid:1,pos:from,hp:5,max:roster[12].hp};S.units=[u];const c=S.players[side].crest;c.move=2;c.trap=3;c.magic=3;S.players[1-side].crest.trap=3;S.players[1-side].crest.magic=3;
 if(id===33)S.grave=[{id:0,uid:2,p:side}];
 if(id===35)S.items[far]=35;
 if(id===32){assert.equal(movementCost(),2);assert.equal(reachable(u).get(to),2);c.move=1;assert.equal(moveUnit(u,to),false);c.move=2;}
 assert.ok(side===0?moveTo(u,to):moveUnit(u,to));assert.equal(S.items[to],id===32||id===35?id:null);
 if(id===26)assert.equal(u.atk,roster[12].atk+20);
 if(id===27)assert.equal(u.hp,Math.min(u.max,25));
 if(id===28)assert.equal(u.pos,from);
 if(id===29){assert.equal(S.units.length,0);assert.equal(S.grave[0].uid,1)}
 if(id===30)assert.equal(c.trap,2);
 if(id===31)assert.equal(c.magic,2);
 if(id===32)assert.equal(c.move,0);
 if(id===33){assert.equal(S.units.length,2);assert.equal(S.grave.length,0);assert.equal(S.units[1].hp,roster[0].hp)}
 if(id===34){assert.equal(S.units.length,0);assert.equal(S.grave.length,1);assert.ok(S.items.every(x=>x===null));assert.equal(S.board[to],1-side)}
 if(id===35){assert.equal(u.pos,far);assert.equal(S.items[far],35)}
 assert.equal(S.players[1-side].crest.trap,3);assert.equal(S.players[1-side].crest.magic,3);
}
for(let id=26;id<36;id++){pickup(id,0);pickup(id,1)}
assert.equal(rareItemWeights.reduce((n,x)=>n+x[1],0),100);assert.equal(rollRareItem(()=>0),26);assert.equal(rollRareItem(()=>.999),35);
reset();const start=idx(6,10),middle=idx(6,9),end=idx(6,8);for(const i of [start,middle,end])S.board[i]=0;S.items[middle]=29;const unit={...roster[12],uid:1,p:0,pos:start,max:roster[12].hp};S.units=[unit];S.players[0].crest.move=2;assert.ok(reachable(unit).has(middle));assert.equal(reachable(unit).has(end),false);
reset();S.board[12]=1;S.items[12]=26;assert.equal(itemLabel(12),'未確認のアイテム');S.board[12]=0;assert.equal(itemLabel(12),'パワーアップゾーン');
deck=[...newDeck];reset();Math.random=()=>0;let a=rollDice(0,[26,28,0]);assert.deepEqual(Array.from(a.opts),[26,28,0]);assert.ok(cpuSummonPlan(0,[26]).id===26);assert.equal(cpuSummonPlan(0,[26,0]).id,0);
S.players[0].summons=10;assert.equal(cpuSummonPlan(0,[26]),null);
reset();S.items[12]=26;S.board[12]=0;const state={board:S.board,items:S.items,players:S.players,units:S.units,turn:0,winner:null};assert.equal(flipState(state).items[N-13],26);assert.deepEqual(flipState(flipState(state)).items,state.items);
renderDeck();assert.ok($('deckGrid').innerHTML.includes('アイテム専用'));assert.ok($('deckGrid').innerHTML.includes('レアブラック'));
console.log('Three black categories, all ten item effects on both sides, red marks, shared activation, deployment and mirror validated');
`,ctx);
