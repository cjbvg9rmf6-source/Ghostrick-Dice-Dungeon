'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const rect=(left,top,width,height)=>({left,top,width,height}),nodes={},layers=[];
const arena={getBoundingClientRect:()=>rect(0,0,450,330),appendChild:child=>layers.push(child)};
const doc={querySelectorAll:()=>[],getElementById:id=>nodes[id]??={
 classList:{toggle(){}},setAttribute(){},removeAttribute(){},
 ...(id==='board'?{parentElement:arena,querySelector:sel=>{const pos=+sel.match(/"([0-9]+)"/)[1];return {getBoundingClientRect:()=>rect(pos%13*19,Math.floor(pos/13)*17,18,16)}}}:{})
}};
const ctx=vm.createContext({document:doc,console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,layers});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
 const click=i=>$('board').onclick({target:{closest:()=>({dataset:{cell:i}})}});
 $('difficultyScreen').onclick({target:{closest:()=>({dataset:{level:'normal'}})}});
 const u=(id,uid,p,pos)=>({...roster[id],uid,p,pos,max:roster[id].hp,facing:'right'});
 S.players[0].crest={move:5,attack:6,def:4,magic:8,trap:4};S.units=[u(48,1,0,109),u(42,2,1,110),u(42,3,1,122),u(42,4,1,124),u(58,5,0,126)];
 const [stein,lethal,guarded,other,noMark]=S.units;
 lethal.hp=2;guarded.skillStatus={yeti:2};
 S.board.fill(0);S.phase='action';S.turn=0;render();
 click(stein.pos);assert.equal($('detail').hidden,false);assert.match($('detail').innerHTML,/HP .*ATK .*DEF .*うっかり力持ち/);
 click(other.pos);assert.equal(detailUnitId,other.uid);assert.equal(S.selected,stein.uid);assert.equal(S.players[0].crest.attack,6);
 document.querySelector=()=>null;document.createElement=()=>({setAttribute(){},style:{setProperty(){}},remove(){}});
 $('unitSkill').onclick();assert.equal($('detail').hidden,true);click(123);click(123);
 assert.equal(S.units.includes(lethal),false);
 assert.equal(fxActive.caster,stein.pos);assert.deepEqual(fxActive.marks.map(m=>[m.pos,m.dmg]),[[110,10],[122,0]]);
 assert.equal(layers.length,1);assert.match(layers[0].innerHTML,/skill-cast-aura/);
 assert.match(layers[0].innerHTML,/skill-damage-number"[^>]*>−10/);
 assert.match(layers[0].innerHTML,/skill-damage-number blocked"[^>]*>0/);
 assert(!layers[0].innerHTML.includes('−2'));
 assert.equal($('detail').hidden,false);assert.match($('detail').innerHTML,new RegExp(other.name));
 render();assert.equal(layers[0],fxLayer);assert.equal(S.players[0].crest.attack,5);
 const guest=flipFx(fxActive);assert.equal(guest.caster,N-1-109);assert.deepEqual(guest.marks.map(m=>[m.pos,m.dmg]),[[N-1-110,10],[N-1-122,0]]);
 clearFx();assert.equal(playSkillEffect(guest),true);assert.match(layers.at(-1).innerHTML,/skill-cast-aura.*−10/);
 clearFx();S.selected=noMark.uid;document.createElement=()=>({setAttribute(){},style:{setProperty(){}},remove(){}});
 assert.equal(useUnitSkill(noMark,{}),true);assert.equal(fxActive.caster,noMark.pos);assert.equal(fxActive.marks.length,0);
 assert.match(layers.at(-1).innerHTML,/skill-cast-aura/);assert(!layers.at(-1).innerHTML.includes('skill-damage-number'));
 console.log('PASS rendered skill FX: caster aura even without targets, lethal and zero damage, guest rotation, inline card and effect persistence');
`,ctx);
