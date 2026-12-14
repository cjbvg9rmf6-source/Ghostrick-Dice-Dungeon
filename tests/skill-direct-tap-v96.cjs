'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const els={},ctx=vm.createContext({document:{getElementById:id=>els[id]??={classList:{toggle(){}}}},console,assert,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
const check=vm.runInContext(`
(async()=>{
 const click=i=>$('board').onclick({target:{closest:()=>({dataset:{cell:i}})}});
 $('difficultyScreen').onclick({target:{closest:()=>({dataset:{level:'normal'}})}});
 S.board.fill(0);S.phase='action';S.turn=0;S.players[0].crest={move:5,attack:6,def:4,magic:8,trap:4};
 const unit=(id,uid,p,x,y)=>{const d=roster[id];return {...d,p,uid,pos:idx(x,y),max:d.hp,facing:'right'}};
 const witch=unit(41,1,0,5,8),stein=unit(48,2,0,6,9),enemy=unit(0,3,1,7,9),other=unit(1,4,1,4,7);
 S.units=[witch,stein,enemy,other];render();
 click(witch.pos);$('unitSkill').onclick();assert.equal(pendingSkillChoice.directUnit,true);
 assert.equal($('skillChoiceConfirm').hidden,true);assert.match($('skillPlaceHint').textContent,/タップすると発動/);
 click(idx(5,7));assert.equal(S.players[0].crest.magic,8);assert.equal($('skillChoiceBox').hidden,false);
 click(other.pos);assert.equal(S.players[0].crest.magic,6);assert.equal(skillEngine().stopped(other),true);
 assert.equal(skillEngine().stopped(enemy),false);assert.equal($('skillChoiceBox').hidden,true);
 click(stein.pos);$('unitSkill').onclick();
 const southeast=idx(7,10),northwest=idx(5,8);
 click(northwest);assert.match($('skillPlaceHint').textContent,/もう一度/);assert.equal(S.players[0].crest.attack,6);
 click(southeast);assert.deepEqual(pendingSkillAreaTiles(stein),[123,124,136,137]);assert.equal(S.players[0].crest.attack,6);
 click(southeast);assert.equal(S.players[0].crest.attack,5);assert.equal(enemy.max-enemy.hp,10);
 assert.equal(witch.max-witch.hp,0);assert.equal($('skillChoiceBox').hidden,true);
 // Guest request sends canonical coordinates for directional skills and stable UIDs for units.
 onlineSession={code:'TEST',token:'guest',seat:1,rev:3};S.skillRules=78;S.skillUsed=[];S.selected=witch.uid;
 let release,calls=[];
 roomApi=(action,body)=>{calls.push({action,body});return new Promise(resolve=>{release=resolve})};
 const receive=receiveRoom;receiveRoom=reply=>{onlineSkillWait=false;onlineSession.rev=reply.rev};
 render();$('unitSkill').onclick();click(other.pos);click(other.pos);click(enemy.pos);
 assert.equal(calls.length,1);assert.equal(calls[0].action,'skill');assert.equal(calls[0].body.choice.uid,other.uid);
 assert.equal(calls[0].body.choice.pos,undefined);
 release({rev:4});await Promise.resolve();await Promise.resolve();
 assert.equal($('skillChoiceBox').hidden,true);
 S.selected=stein.uid;render();$('unitSkill').onclick();click(southeast);
 assert.equal(calls.length,1);click(southeast);click(southeast);
 assert.equal(calls.length,2);assert.equal(calls[1].body.choice.pos,N-1-southeast);
 release({rev:5});await Promise.resolve();await Promise.resolve();
 assert.equal($('skillChoiceBox').hidden,true);
 receiveRoom=receive;
 console.log('PASS one tap on units; range preview/reselect then repeat tap; no duplicate in-flight online submissions; stable UID/canonical guest coordinates');
})()
`,ctx);
check.catch(e=>{console.error(e);process.exitCode=1});
