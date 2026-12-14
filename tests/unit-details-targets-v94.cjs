'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
 const click=i=>$('board').onclick({target:{closest:()=>({dataset:{cell:i}})}});
 $('difficultyScreen').onclick({target:{closest:()=>({dataset:{level:'normal'}})}});
 S.board.fill(0);S.phase='action';S.turn=0;
 S.players[0].crest={move:5,attack:6,def:4,magic:8,trap:4};
 const make=(op,uid,p,x,y)=>{
  const d=roster.find(d=>currentSkill(d.id)?.op===op);
  return {...d,p,uid,pos:idx(x,y),max:d.hp,facing:'right'};
 };
 const witch=make('root',1,0,5,8),enemy=make('claw',2,1,6,8),second=make('mirror',3,1,8,8);
 S.units=[witch,enemy,second];render();
 click(witch.pos);
 assert.equal(S.selected,1);
 assert.equal($('detail').hidden,false);
 assert.match($('detail').innerHTML,/HP .*ATK .*DEF /);assert.match($('detail').innerHTML,/呪縛/);
 click(second.pos);assert.equal(detailUnitId,3);assert.match($('detail').innerHTML,/鏡界/);
 $('inspectBoard').onclick();click(enemy.pos);assert.equal(detailUnitId,2);assert.equal(S.players[0].crest.attack,6);assert.equal(S.selected,1);
 $('unitSkill').onclick();assert.equal(pendingSkillChoice.boardTarget,true);assert.equal($('skillChoiceInputs').hidden,true);assert.equal($('skillChoiceConfirm').hidden,true);
 click(idx(4,8));assert.equal(witch.pos,idx(5,8));assert.equal($('skillChoiceConfirm').hidden,true);
 $('skillChoiceConfirm').onclick();assert.equal(S.players[0].crest.magic,8);
 assert.equal(S.players[0].crest.attack,6);
 $('skillChoiceCancel').onclick();assert(!$('board').innerHTML.includes('skill-unit-target'));assert.equal(S.players[0].crest.magic,8);
 $('unitSkill').onclick();click(second.pos);assert.equal($('skillChoiceBox').hidden,true);
 assert.equal(skillEngine().stopped(second),true);assert.equal(skillEngine().stopped(enemy),false);assert.equal(S.players[0].crest.magic,6);
 S.turn=1;S.phase='cpu';click(second.pos);assert.match($('detail').innerHTML,/移動不可/);
 // The authoritative engine identifies actual recipients, including multiple area targets.
 const marks=[];
 S.skillRules=77; // Preserve v94 room rules in this regression.
 const engine=createSkillEngine({state:S,ply:1,width:W,height:H,onSkillEffect:(m,p)=>marks.push({m,p})});
 const stein=make('area',4,1,6,7);S.units.push(stein);S.players[1].crest.attack=6;
 assert.equal(engine.perform(stein,{}),true);
 assert.equal(marks.length,1);
 assert.deepEqual(marks[0].m.map(v=>v.pos),[witch.pos,enemy.pos,second.pos]);
 assert(marks[0].m.every(v=>v.tone==='damage'));
 assert.equal(flipFx({kind:'skill-effect',p:0,marks:[{pos:12,tone:'heal'}]}).marks[0].pos,N-13);
 console.log('PASS: details, read-only inspection, target highlight and cancel, confirmation, area impact recipients and flipped effects');
`,ctx);
