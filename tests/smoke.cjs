const fs=require('fs'),vm=require('vm'),assert=require('assert');const els={};const document={getElementById(id){return els[id]??={classList:{toggle(){}},scrollIntoView(){}}}};const ctx=vm.createContext({document,console,setTimeout:()=>0,clearTimeout(){},innerWidth:1024,confirm:()=>true});const script=fs.readFileSync('dist/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];vm.runInContext(script,ctx);
vm.runInContext(`
function check(b,msg){if(!b)throw Error(msg)}
check(S.board.length===247,'board');check(S.players[0].pool.length===15,'pool');
check(shapes.length===22&&shapeChoices.length===11&&shapes.every(s=>s.length===6),'nets');
let keys=new Set(); for(let s=0;s<shapes.length;s++)for(let r=0;r<4;r++){let c=coords(6+9*W,s,r).map(xy);let mnx=Math.min(...c.map(p=>p[0])),mny=Math.min(...c.map(p=>p[1]));keys.add(c.map(([x,y])=>[x-mnx,y-mny].join(',')).sort().join(';'))}
check(keys.size===64,'distinct rotations');
let v=bestPlace(0);check(v&&valid(v.c,0),'initial placement');check(summon(0,0,v),'summon');check(S.players[0].pool.length===14&&S.units.length===1,'spent die');check(!valid(v.c,0),'overlap rejected');
let u=S.units[0];let m=moves(u)[0];S.players[0].crest.move=1;check(moveUnit(u,m)&&u.pos===m&&S.players[0].crest.move===0,'move');
reset();S.units.push({...roster[0],uid:1,p:0,pos:masters[1]+W,max:20,guard:0});S.players[0].crest.attack=3;for(let i=0;i<3;i++){beginTurn();check(attack(S.units[0],masters[1]),'core attack');}check(S.winner===0&&S.phase==='over','victory');
reset();S.phase='cpu';S.turn=1;cpuTurn();check(S.turn===0&&S.phase==='roll'&&S.round===2,'cpu turn returns');
reset();let reached=0;for(let t=0;t<100&&S.winner===null;t++){S.turn=1;S.phase='cpu';cpuTurn();reached=t+1}check(S.players[1].summons>0,'cpu summons');console.log('CPU solo simulation:',reached,'turns; summons:',S.players[1].summons,'winner:',S.winner);check(S.winner===1,'CPU can win');
`,ctx);console.log('Smoke tests passed');
