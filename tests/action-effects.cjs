const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const els={};const ctx=vm.createContext({document:{getElementById(id){return els[id]??={classList:{toggle(){}}}}},console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,assert});
const html=fs.readFileSync('dist/index.html','utf8');
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
reset();S.phase='action';S.turn=0;onlineSession={seat:0};const start=idx(3,9),corner=idx(4,9),next=idx(4,8),end=idx(5,8),target=idx(6,8);
const u={...roster[0],uid:1,p:0,pos:start,max:20,guard:0};S.units=[u];for(const i of [start,corner,next,end,target])S.board[i]=0;
S.players[0].crest.move=3;assert.deepEqual(movementPath(start,end,reachable(u)),[start,corner,next,end]);
assert.ok(moveTo(u,end));assert.equal(u.pos,end);assert.equal(turnFx.length,1);assert.equal(turnFx[0].steps,3);assert.deepEqual(turnFx[0].path,[start,corner,next,end]);assert.equal(turnFx[0].kind,'move');assert.equal(S.players[0].crest.move,0);
const e={...roster[1],uid:2,p:1,pos:target,hp:1,max:20,guard:0};S.units.push(e);S.players[0].crest.attack=1;S.players[1].autoDef=false;
assert.ok(attack(u,target));assert.equal(turnFx.length,2);assert.equal(turnFx[1].dmg,u.atk);assert.equal(turnFx[1].ko,true);assert.equal(turnFx[1].target,e.id);assert.ok(!S.units.includes(e));
const original=turnFx[0];assert.deepEqual(flipFx(flipFx(original)),original);assert.equal(flipFx(original).p,1);assert.equal(flipFx(original).from,N-1-start);
onlineSession=null;reset();assert.equal(turnFx.length,0);assert.equal(fxBusy(),false);
console.log('Action FX: exact multi-tile route, real damage and destruction, mirror, cancellation, unchanged crest cost');
`,ctx);
for(const cls of ['fx-route','fx-actor','fx-cut','fx-impact','fx-slash','fx-number','fx-defeated'])assert.ok(html.includes('.'+cls));
// Exercise the real visual-layer code with a minimal geometry-aware DOM fixture.
vm.runInContext(`
const layerList=[],removed=[],animated=[];
const classList={add(){},remove(){}};
const box={getBoundingClientRect:()=>({left:0,top:0,width:400,height:600}),appendChild(e){layerList.push(e)}};
const board=$('board');board.parentElement=box;board.setAttribute=()=>{};board.removeAttribute=()=>{};
board.querySelector=q=>{const i=Number(q.match(/\\"(\\d+)\\"/)[1]);return {classList,getBoundingClientRect:()=>({left:(i%W)*28,top:Math.floor(i/W)*28,width:27,height:27})}};
document.querySelector=()=>null;document.querySelectorAll=()=>[];document.createElement=()=>({style:{setProperty(){}},setAttribute(){},remove(){removed.push(this)},querySelector(){return {style:{},innerHTML:'',animate(frames,options){animated.push({frames,options})}}}});
reset();S.phase='action';const a=idx(5,8),b=idx(6,8),c=idx(7,8);
S.board[a]=S.board[b]=S.board[c]=0;const mover={...roster[0],uid:1,p:0,pos:a,max:20,guard:0};S.units=[mover];S.players[0].crest.move=2;assert.ok(moveTo(mover,b));assert.equal(fxBusy(),true);assert.ok(layerList.at(-1).innerHTML.includes('fx-route'));assert.ok(layerList.at(-1).innerHTML.includes('移動'));assert.ok(animated.length>0);clearFx();
S.units.push({...roster[1],uid:2,p:1,pos:c,hp:1,max:20,guard:0});S.players[0].crest.attack=1;S.players[1].autoDef=false;assert.ok(attack(mover,c));assert.ok(layerList.at(-1).innerHTML.includes('fx-impact'));assert.ok(layerList.at(-1).innerHTML.includes('fx-number'));assert.ok(layerList.at(-1).innerHTML.includes('fx-defeated'));assert.ok(layerList.at(-1).innerHTML.includes('撃破'));clearFx();assert.equal(fxBusy(),false);
console.log('FX overlay DOM fixture: movement route, animation, attack impact, damage, defeat and reset');
`,ctx);
vm.runInContext(`
const duel={kind:'hit',id:0,uid:1,p:0,from:idx(6,8),to:idx(6,7),target:1,dmg:10,ko:false,facing:'back'};
let cut=battleCutin(duel,roster[0].name,roster[1].name,'−10');
assert.ok(cut.includes('data-battle-closeup="true"'));
assert.equal((cut.match(/data-model=/g)||[]).length,2);
assert.ok(cut.includes('data-pose="right-attack"'));assert.ok(cut.includes('data-pose="left"'));
assert.ok(cut.includes('fx-duel-attacker team0'));assert.ok(cut.includes('fx-duel-defender team1'));
assert.ok(cut.includes('−10'));assert.ok(!cut.includes('fx-defeated'));
cut=battleCutin({...duel,p:1,dmg:0},roster[0].name,roster[1].name,'GUARD');assert.ok(cut.includes('fx-duel-attacker team1'));assert.ok(cut.includes('fx-duel-defender team0'));assert.ok(cut.includes('GUARD · ダメージなし'));
cut=battleCutin({...duel,ko:true},roster[0].name,roster[1].name,'−10 / 撃破');assert.ok(cut.includes('fx-defeated'));assert.equal((cut.match(/data-model=/g)||[]).length,2);
cut=battleCutin({...duel,target:null,dmg:1},roster[0].name,'コア','LP −1');assert.ok(cut.includes('fx-duel-core'));assert.ok(cut.includes('LP −1'));assert.equal((cut.match(/data-model=/g)||[]).length,1);
assert.equal(fxDuration(duel),1250);
console.log('Battle close-up: both opposing models at once, correct facing/team, guard, damage, defeated unit, core, duration');
`,ctx);
assert.ok(html.includes('--portrait:min(37cqw,43cqh,190px)'));
vm.runInContext(`
reset();S.phase='summon';S.turn=0;onlineSession={seat:0};const summonId=S.players[0].pool.find(id=>roster[id].kind!=='item'),place=bestPlace(0);
const callbacks=[];setTimeout=(fn,ms)=>{callbacks.push({fn,ms});return callbacks.length};
const cellsByIndex=new Map(),oldQuery=board.querySelector;
board.querySelector=q=>{if(!cellsByIndex.has(q)){const el=oldQuery(q),flags=new Set();el.classList={add:k=>flags.add(k),remove:k=>flags.delete(k),contains:k=>flags.has(k)};cellsByIndex.set(q,el)}return cellsByIndex.get(q)};
document.querySelectorAll=q=>[...cellsByIndex.values()].filter(el=>el.classList.contains(q.slice(1)));
const spawnCell=board.querySelector('[data-cell="'+place.a+'"]');
assert.ok(summon(0,summonId,place));assert.equal(turnFx.length,1);const reveal=turnFx[0];assert.equal(reveal.kind,'summon');assert.equal(reveal.from,place.a);assert.equal(reveal.to,place.a);assert.equal(fxBusy(),true);
assert.ok(spawnCell.classList.contains('fx-moving'));const glow=layerList.at(-1).innerHTML;assert.ok(glow.includes('fx-summon-tile-light'));assert.ok(glow.includes('fx-summon-origin'));assert.ok(!glow.includes('data-summon-id'));assert.ok(!glow.includes('data-model='));
let phaseContinued=0;afterFx(()=>phaseContinued++);assert.equal(phaseContinued,0);
assert.equal(callbacks.at(-3).ms,500);assert.equal(callbacks.at(-2).ms,1700);assert.equal(callbacks.at(-1).ms,1920);callbacks.at(-3).fn();assert.ok(spawnCell.classList.contains('fx-moving'));
const revealHtml=layerList.at(-1).innerHTML;assert.ok(revealHtml.includes('data-summon-id="'+summonId+'"'));assert.ok(revealHtml.includes(roster[summonId].name));assert.ok(revealHtml.includes('data-pose="front"'));assert.ok(!revealHtml.includes('fx-summon-origin'));assert.ok(revealHtml.includes('モンスター召喚'));assert.ok(revealHtml.includes('Lv'+roster[summonId].lv));assert.ok(revealHtml.includes('ATK'));assert.equal(phaseContinued,0);assert.equal(fxBusy(),true);
callbacks.at(-2).fn();assert.ok(layerList.at(-1).innerHTML.includes('fx-summon-board-unit'));assert.ok(!layerList.at(-1).innerHTML.includes('data-summon-id'));assert.ok(spawnCell.classList.contains('fx-moving'));assert.equal(phaseContinued,0);callbacks.at(-1).fn();assert.equal(phaseContinued,1);assert.equal(fxBusy(),false);assert.ok(!spawnCell.classList.contains('fx-moving'));
assert.deepEqual(flipFx(flipFx(reveal)),reveal);
// Remote state is already synchronized; hide the true unit even if it moved later in the turn.
const remote={...roster[0],uid:99,p:1,pos:idx(4,6),max:roster[0].hp};S.units.push(remote);const remoteCell=board.querySelector('[data-cell="'+remote.pos+'"]');fxActive={kind:'summon',p:1,uid:99,replay:true,from:idx(5,6),to:idx(5,6)};fxVisibility();assert.ok(remoteCell.classList.contains('fx-moving'));clearFx();assert.ok(!remoteCell.classList.contains('fx-moving'));
onlineSession=null;reset();const itemId=activeRoster.find(d=>d.kind==='item').id;S.players[0].pool=[itemId];assert.ok(summon(0,itemId,bestPlace(0)));assert.equal(fxBusy(),false);assert.equal(S.units.length,0);
reset();assert.ok(summon(0,0,bestPlace(0)));let stale=0;afterFx(()=>stale++);const pending=callbacks.at(-1);clearFx();pending.fn();assert.equal(stale,0);assert.equal(fxBusy(),false);
console.log('Summon reveal: real summon model, name, location and stats; delay next phase, mirror, skip item, cancel safely');
`,ctx);
vm.runInContext(`
for(const d of activeRoster.filter(d=>d.kind!=='item')){
 const art=summonCutin({id:d.id,p:0,uid:1,facing:'back'},'PLAYER');
 assert.ok(art.includes('data-summon-id="'+d.id+'"'));assert.ok(art.includes('fx-summon-arrived'));
 assert.ok(!art.includes('shell-lid'));assert.ok(art.includes('data-pose="front"'));assert.ok(art.includes(d.name));
}
assert.equal(fxDuration({kind:'summon'}),1920);
const arrived={kind:'summon',id:0,p:0,uid:1,from:200,to:200,cells:[200,201,202,213,214,215],facing:'back'};
assert.deepEqual(flipFx(arrived).cells,arrived.cells.map(i=>N-1-i));assert.deepEqual(flipFx(flipFx(arrived)),arrived);
console.log('Four-stage summon: unfold only, 500ms position glow, 1200ms identity panel, release board unit; all variants and mirrored cells');
`,ctx);
