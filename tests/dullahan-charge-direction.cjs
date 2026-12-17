const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8'),nodes={};
const c=vm.createContext({document:{getElementById:id=>nodes[id]??={classList:{toggle(){}}}},window:{},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],c);
vm.runInContext(`
 const qaXY=(x,y)=>13*y+x;
 assert.match(effectText({...roster[62],id:62}),/選んだ進行方向（上下左右）へ最大5マス直進/);
 assert.equal(effectText({...roster[62],id:62}).includes('正面へ5'),false);
 for(const facing of ['front','back','left','right'])for(const [x,y,dir] of [[11,9,'right'],[1,9,'left'],[6,14,'front'],[6,4,'back']]){
  const u={...roster[62],id:62,uid:1,p:0,pos:qaXY(6,9),hp:50,max:50,facing};
  const state={turn:0,winner:null,units:[u],players:[{crest:{move:6}},{crest:{move:6}}],board:Array(247).fill(0),items:Array(247).fill(null),skillUsed:[],masters:[6,240]};
  const e=createSkillEngine({state,ply:0});
  assert.equal(e.choices(u).length,20);
  assert.equal(e.perform(u,{pos:qaXY(7,10)}),false);
  assert.equal(e.perform(u,e.choices(u).find(o=>o.pos===qaXY(x,y))),true);
  assert.equal(u.facing,dir);
  assert.equal(state.players[0].crest.move,4);
 }
`,c);
assert(html.includes('Move straight up to 5 tiles in the chosen cardinal direction'));
assert(html.includes('沿选定的上、下、左、右方向直行最多5格'));
console.log('PASS: display copy; all 16 combinations of facing and direction; diagonal rejected; 2 Move crests; EN and ZH strings bundled');
