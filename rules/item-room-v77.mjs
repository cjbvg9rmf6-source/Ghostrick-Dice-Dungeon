import {landed,projectItems,resolveItemChoice,putItem} from './item-transitions.mjs';
export const isItem77=s=>s?.skillRules===77||s?.skillRules===78||s?.skillRules===79||s?.skillRules===80||[81,82,83,84,85,86,87,88,91,93,95].includes(s?.skillRules);
const sideOK=p=>p===0||p===1;
const N=247,W=13,cores=new Set([6,240]);
const loc=n=>Number.isInteger(n)&&n>=0&&n<N;
const step=(a,b)=>Math.abs(a%W-b%W)+Math.abs(Math.floor(a/W)-Math.floor(b/W))===1;
export function viewItem77(s,p){
 if(!isItem77(s))return s;
 const mine=sideOK(p)?p:null;
 const {items,itemEvent,itemChoice,skillItemOwners,players,...game}=s;
 return {...game,...projectItems(s,mine),skillItemOwners:skillItemOwners?.map((uid,i)=>mine!==null&&items[i]?.side===mine?uid:null),
 players:players.map((v,i)=>{if(i===mine)return v;const {pool,...rest}=v;return {...rest,poolCount:pool.length}})};
}
function actionOK(s,p){return isItem77(s)&&sideOK(p)&&s.turn===p&&s.winner===null&&!s.pendingAttack&&!s.skillDefeatQueue?.length;}
export function moveItem77(s,p,input,engine,getRoster){
 const {uid,path}=input??{};
 if(!actionOK(s,p)||s.itemChoice||!Array.isArray(path)||path.length<2||path.length>N||new Set(path).size!==path.length||!path.every(loc))return false;
 const u=s.units.find(v=>v.uid===uid&&v.p===p&&v.hp>0);
 if(!u||path[0]!==u.pos||engine.stopped(u))return false;
 for(let j=1;j<path.length;j++){
  const i=path[j],before=path[j-1],v=s.units.find(x=>x.pos===i);
  if(!step(before,i)||cores.has(i)||s.board[i]<0)return false;
  if(v){
   const after=path[j+1];
   if(v.p!==p||!v.skillMirror||engine.silenced(v)||!loc(after)||after-i!==i-before||!step(i,after)||cores.has(after)||s.board[after]<0||s.units.some(x=>x.pos===after))return false;
   ++j;if(j<path.length-1&&s.items[after]!=null)return false;
  }else if(j<path.length-1&&s.items[i]!=null)return false;
 }
 const cost=engine.moveCost(u,path.length-1,1);
 if(!Number.isSafeInteger(cost)||cost<1||s.players[p].crest.move<cost)return false;
 const from=u.pos,to=path.at(-1),diff=to-path.at(-2);
 u.pos=to;u.facing=diff===1?'right':diff===-1?'left':diff===W?'front':'back';
 s.players[p].crest.move-=cost;s.itemEvent=null;
 landed(s,{uid,from},getRoster);
 s.fx=[{kind:'move',id:u.id,uid,p,from,to:u.pos,path:[...path],steps:path.length-1,warp:u.pos!==to,facing:u.facing}];
 return true;
}
export function chooseItem77(s,p,key){return !!(actionOK(s,p)&&resolveItemChoice(s,p,key));}


// An item can enter the board only through a newly consumed deck die or a server
// skill. Existing objects never round-trip through an untrusted client.
export function adoptItem77(next,old,seat,snapshot,roster,random){
 const prev=old.players[seat],curr=next.players[seat],diff=[];
 const other=next.players[1-seat],oldOther=old.players[1-seat];
 if(Object.keys(oldOther.crest).some(k=>other.crest[k]!==oldOther.crest[k])||other.summons!==oldOther.summons||other.hp>oldOther.hp||curr.hp!==prev.hp)return false;
 if(next.round!==old.round+(next.turn!==old.turn&&old.turn===1?1:0))return false;
 if(next.grave.length!==old.grave.length||old.grave.some(g=>!next.grave.some(v=>v.uid===g.uid&&v.p===g.p&&v.id===g.id)))return false;
 for(const u of old.units)if(!next.units.some(v=>u.uid===v.uid&&u.p===v.p&&u.id===v.id&&u.pos===v.pos&&u.hp===v.hp&&u.atk===v.atk))return false;
 const extra=next.units.filter(u=>!old.units.some(v=>v.uid===u.uid));
 for(let i=0;i<N;i++)if(old.board[i]!==next.board[i]){
  if(old.board[i]!==-1||next.board[i]!==seat||cores.has(i))return false;
  diff.push(i);
 }
 if(other.hp<oldOther.hp){
  const core=seat===0?6:240;
  const hits=next.fx.filter(e=>e.kind==='hit'&&e.target===null&&e.to===core&&e.dmg===1&&old.units.some(u=>u.uid===e.uid&&u.p===seat&&step(u.pos,core))&&!old.attacked.includes(e.uid));
  if(hits.length!==oldOther.hp-other.hp||new Set(hits.map(e=>e.uid)).size!==hits.length)return false;
 }
 next.items=structuredClone(old.items);
 next.skillItemOwners=old.skillItemOwners?.slice()??Array(N).fill(null);
 next.itemEvent=old.itemEvent??null;
 next.itemSerial=old.itemSerial??0;
 next.itemChoice=old.itemChoice??null;
 for(let i=0;i<2;i++)next.players[i].doubleItemRounds=old.players[i].doubleItemRounds?.filter(r=>r>=next.round)??[];
 if(curr.summons===prev.summons)return !diff.length&&!extra.length&&next.seq===old.seq;
 const removed=prev.pool.filter(id=>!curr.pool.includes(id));
 if(removed.length!==1||diff.length!==6||!diff.some(i=>[...old.board.keys()].some(j=>(old.board[j]===seat||j===(seat===0?240:6))&&step(i,j))))return false;
 const reachable=new Set([diff[0]]);for(const i of reachable)for(const j of diff)if(step(i,j))reachable.add(j);
 if(reachable.size!==6)return false;
 const d=roster[removed[0]],anchor=snapshot.itemDeployAnchor;
 if(d.kind==='item'){
  return extra.length===0&&next.seq===old.seq&&diff.includes(anchor)&&putItem(next,anchor,d.id,seat);
 }
 const u=extra[0];
 if(extra.length!==1||u.id!==d.id||u.p!==seat||u.uid!==old.seq+1||next.seq!==u.uid||u.hp!==d.hp||u.atk!==d.atk||!diff.includes(u.pos))return false;
 if(d.kind==='rare'){
  const i=diff.find(n=>step(n,u.pos))??diff.find(n=>n!==u.pos);
  return putItem(next,i,random(),seat);
 }
 return true;
}
