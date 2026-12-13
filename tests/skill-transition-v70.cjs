'use strict';
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path'), assert=require('node:assert/strict');
function load(dir){
 const html=fs.readFileSync(path.join(dir,'dist/index.html'),'utf8');
 const server=fs.readFileSync(path.join(dir,'dist/server/index.js'),'utf8');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1], els={};
 const ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
 vm.runInContext(script,ctx);
 const reports=vm.runInContext(`JSON.stringify({roster,faces:Object.fromEntries(activeRoster.map(d=>[d.id,diceFaces(d.id)])),manualNames:Object.fromEntries(Object.entries(unitSkills).map(([id,k])=>[id,k.name]))})`,ctx);
 const snapshot=JSON.parse(reports);
 const packed=server.split('\n').find(l=>l.startsWith('const ROSTER='));
 assert.deepEqual(JSON.parse(packed.slice('const ROSTER='.length,-1)),snapshot.roster,'browser and built online roster disagree');
 return snapshot;
}
const relevant = d=>['normal','black','rare','item'].includes(d.kind);
const unchanged=['id','name','kind','baseId','hp','atk','def'];
const lockedLevels={
 black:{'猫娘':1,'イエティ':2,'アルカード':3,'セイレーン':4},
 rare:{'駄天使':4}
};
const sum=(arr,t)=>arr.filter(x=>x===t).length;
const stats=(d)=>[d.hp,d.atk,d.def];
function inv(a){
 const counts={normal:25,black:25,rare:6,item:10};
 for(const [k,n] of Object.entries(counts))assert.equal(a.roster.filter(d=>d.kind===k).length,n,k);
 for(const d of a.roster.filter(relevant)){
  const face=a.faces[d.id]; assert.equal(face.length,6,d.name);
  assert.equal(sum(face,'summon'),5-d.lv,d.name);
  if(d.kind==='normal'){
   assert.ok(!d.ability&&!d.effect&&!a.manualNames[d.id],d.name+' white effect');
   assert.deepEqual(stats(d),stats(a.roster[d.id+36]).map(v=>v+10),d.name+' white stats');
  }else if(d.kind==='rare'){
   assert.deepEqual(stats(d),stats(a.roster[d.baseId]),d.name+' rare stats');
  }
 }
}
const main=process.argv[3]?path.resolve(process.argv[3]):path.resolve(__dirname,'../..','v69');
const base=load(main); inv(base);
assert.equal(Object.keys(base.manualNames).length,11,'v69 pinned baseline named skills');
const planned=base.roster.flatMap(d=>{
 const next=lockedLevels[d.kind]?.[d.name];
 return next===undefined?[]:[{id:d.id,name:d.name,variant:d.kind,previous:d.lv,next,oldFaces:base.faces[d.id],oldSummon:5-d.lv,newSummon:5-next}];
});
assert.equal(planned.length,5); assert.equal(planned.filter(r=>r.previous===r.next).length,0);
const candidate=process.argv[2];
if(!candidate){
 console.log(JSON.stringify({baseline:'4a93c99b49186d002993176e721f0a9146ca06fc',counts:{normal:25,black:25,rare:6,item:10},planned},null,2));
 console.log('PASS pinned v69 invariants and five explicit skill-spec level deltas');
}else{
 const next=load(path.resolve(candidate));inv(next);
 assert.equal(next.roster.length,base.roster.length);
 for(const d of base.roster.filter(relevant)){
  const e=next.roster[d.id]; for(const key of unchanged)assert.deepEqual(e[key],d[key],d.name+' '+key);
  if(d.kind==='normal'){
   // White counterpart levels are not asserted until mirror behavior is decided.
   if(d.lv===e.lv)assert.deepEqual(next.faces[d.id],base.faces[d.id],d.name+' white face changed without a level change');
  }else{
   assert.equal(e.lv,lockedLevels[d.kind]?.[d.name]??d.lv,d.name+' '+d.kind+' level');
   if(d.lv===e.lv)assert.deepEqual(next.faces[d.id],base.faces[d.id],d.name+' '+d.kind+' face changed without a level change');
  }
 }
 console.log('PASS roster identity, unchanged stats, explicit levels, unaffected faces, white rules and online parity');
}
