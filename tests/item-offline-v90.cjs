const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const text=fs.readFileSync('dist/index.html','utf8'),js=text.match(/<script>([\s\S]*?)<\/script>/)[1];const nodes={};
const c=vm.createContext({assert,console,document:{getElementById:id=>nodes[id]??={classList:{toggle(){}},style:{}}},window:{},setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(js,c);
vm.runInContext(`
function fixture(id,side=1){
 reset();S.board.fill(0);S.turn=0;S.phase='action';S.players=[player([]),player([])];
 const u={...roster[0],uid:1, p:0,pos:101,max:50,hp:25,atk:30};
 S.units=[u,{...roster[1],p:1,uid:2,pos:102,hp:22}];S.grave=[];
 markItemPlacement(S,101,id,side);return u;
}
render=()=>{};
assert.equal(new Set(activeRoster.filter(d=>d.kind==='item').map(d=>itemModel(d.id))).size,10);
for(const id of [26,27,28,29,30,31,33,34,35,69]){
 const u=fixture(id);
 assert.equal(itemVisible(101),false);assert.equal(canSeeBoardItem(101,1),true);
 assert.equal(canSeeBoardItem(101,null),false); assert.equal(itemLabel(101),'未確認のアイテム');
 if(id===33)S.grave=[{id:2,p:0,uid:3}];
 if(id===35)markItemPlacement(S,125,35,0);
 assert.equal(collectItem(u,100),true); assert.equal($('itemToast').hidden,id===30||id===31);
 if(id===26)assert.equal(u.atk,50);
 if(id===27)assert.equal(u.hp,45);
 if(id===28)assert.equal(u.pos,100);
 if(id===29)assert.equal(u.hp,5);
 if(id===30||id===31){
  assert(defenseBlocked());assert.equal($('itemChoiceDialog').hidden,false);
  const key=id===30?'trap':'attack'; const b={dataset:{itemCrest:1}};
  $('itemChoiceDialog').onclick({target:{closest:()=>b}}); assert.equal(S.players[0].crest[key],3); assert.equal($('itemChoiceDialog').hidden,true);
  $('itemChoiceDialog').onclick({target:{closest:()=>b}}); assert.equal(S.players[0].crest[key],3);
 }
 if(id===33)assert.ok(S.units.some(v=>v.uid===3));
 if(id===34){assert.equal(S.units[1].hp,2);assert.equal(u.hp,5);assert.equal(S.players[0].hp,3);}
 if(id===35){assert.equal(u.pos,125);assert.equal(itemAt(101),35);assert.equal(itemAt(125),35);assert.equal(itemVisible(101),true);assert.equal(canSeeBoardItem(101,null),true);}
 if(id===69){
  assert.equal(crestGain(0,'move',1),1);
  S.turn=1; assert.equal(crestGain(1,'def',1),1);
  S.turn=0;S.round++;bankCrests(0,[{type:'def'},{type:'move'},{type:'summon'}]);assert.equal(S.players[0].crest.def,2);assert.equal(S.players[0].crest.move,3);
  S.round++;assert.equal(crestGain(0,'attack',1),1);
 }
}
`,c);
console.log('10 offline effects, asset models, concealed/visible identity, toast, one-time crest chooser, and next-own-turn double-up passed.');
