const fs=require('fs'),vm=require('vm');
const els={};const context=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true});
vm.runInContext(fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1],context);
vm.runInContext(`
matchRules={doubleDice:false,tripleCrest:false};

const check=(v,m)=>{if(!v)throw Error(m)};
reset();openDice(0);chooseDie(5);check(S.dice[0]===0,'draft remains isolated');commitDice();check(S.dice[0]===5&&new Set(S.dice).size===3,'draft commit');
openDice(0);chooseDie(6);$('closeDice').onclick();check(S.dice[0]===5,'cancel selection');
reset();const r=Math.random;Math.random=()=>0;doRoll();Math.random=r;check(S.phase==='summon'&&valid(coords(S.anchor,S.shape,S.rotation),0),'automatic valid placement');$('confirm').onclick();check(S.phase==='action'&&S.players[0].summons===1,'confirm placement');
reset();S.phase='action';let u={...roster[0],p:0,uid:1,pos:100,max:20,guard:0};S.units=[u];S.board[100]=0;S.board[101]=0;S.board[102]=0;S.board[103]=0;
S.players[0].crest.move=2;check(reachable(u).get(102)===2&&!reachable(u).has(103),'reach budget');actCell(100);actCell(102);check(u.pos===102&&S.players[0].crest.move===0,'tap multi move');
const e={...roster[1],p:1,uid:2,pos:103,max:10,guard:0};S.units.push(e);S.players[0].crest.attack=1;actCell(103);check(!S.units.includes(e)&&S.players[0].crest.attack===0,'direct attack');
reset();S.dice=[5,6,7];S.phase='cpu';S.turn=1;cpuTurn();check(S.dice.join(',')==='5,6,7','retain dice');
console.log('UX: draft/confirm/cancel, legal auto placement, direct move/attack, retained dice passed');
`,context);
