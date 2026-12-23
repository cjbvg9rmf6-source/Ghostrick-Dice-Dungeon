import {skillCatalog} from './skill-catalog.mjs';

// Side numbers are local to the supplied board. ply is absolute (host/first side = even).
// Only integer stat/status values are stored so board state can make a round trip.
const hasSteinSquare=rules=>rules===undefined||rules>=78;
const hasMummyRange=rules=>rules===undefined||[82,83,86,87,88,91,93,95].includes(rules);
const hasFrostGuard=rules=>rules===undefined||[84,85,86,87,88,91,93,95].includes(rules);
function skillForRules(id,rules){
 let skill=skillCatalog[id]?.skill;
 if((id===60||id===67)&&(rules===undefined||[93,95].includes(rules)))return {...skill,name:'効果無効',op:'negateActivation',trigger:'reaction',desc:'相手ターンに相手が行動効果を発動した時、防御クレスト2個を消費して自動で無効（各相手ターン1回）'};
 if(id===39&&(rules===undefined||(rules===88||[91,93,95].includes(rules))))return {name:'クレスト交換',op:'crestExchange',desc:'同じ種類のクレスト2個を消費し、異なる種類のクレスト1個を得る',trigger:'action'};
 if((id===49||id===65)&&(rules===undefined||[91,93,95].includes(rules))){const amount=id===49?5:10;return {...skill,fixedHeal:amount,desc:'相手モンスターにダメージを与えるたびHPを'+amount+'回復'};}
 if(id===38&&hasFrostGuard(rules))return {name:'雪の城壁',op:'frostGuard',desc:'通常攻撃を受ける時、防御クレストを任意の数だけ消費し、1個につき10ダメージ軽減。0ダメージになる分まで使用可能',trigger:'defense'};
 if(rules!==undefined&&rules<80){
  if(id===50)skill={...skill,op:'randomItem',desc:skill.desc.replace('選んだ','ランダムな')};
  if(id===66)skill={...skill,trigger:'action',name:'魅惑の謀略',type:'magic',cost:2,op:'chosenItem',desc:skillCatalog[50].skill.desc};
 }
 if(id===46&&!hasMummyRange(rules))return {...skill,desc:'隣接するモンスター1体につき自身の攻撃力＋10'};
 if(skill?.op==='area'&&!hasSteinSquare(rules))return {...skill,desc:'自身の周囲'+(rules===70?'9×9':'7×7')+'マスに10ダメージ'};
 if(skill&&rules!==undefined&&!(rules>=76)&&['randomItem','chosenItem'].includes(skill.op))return {...skill,desc:skill.desc.replace('上下左右の空いている通路マス','自身の正面')};
 return skill&&[36,44,51,64].includes(id)&&(rules==null||rules>=73)?{...skill,type:'trap'}:skill;
}
export function createSkillEngine({state,ply,width=13,height=19,random=Math.random,itemIds=[],pickRandomItem,onDashLand,onDashMove,onCrestGain,onItemPlaced,onSkillEffect,canDamage=()=>true,passesLayer=()=>false,skillIdFor=id=>id,notify=()=>{}}){
 let batch=null;
 const mark=(v,tone,dmg)=>{if(!v)return;const point={pos:v.pos,tone,...(dmg===undefined?{}:{dmg})};if(batch)batch.set(v.uid,point);else onSkillEffect?.([point],state.turn)};
 const W=width,H=height,isLegacy=state.skillRules===70;
 const tapSkillItems=state.skillRules===undefined||state.skillRules>=76;
 const sk=u=>skillForRules(skillIdFor(u?.id),state.skillRules);
 const units=()=>state.units;
 const alive=u=>!!u&&units().includes(u)&&u.hp>0;
 const status=(u,k)=>!!u && (u.skillStatusSince?.[k]??0)<=ply && (u.skillStatus?.[k]??-1)>=ply;
 const playerStatus=(p,k)=>status(state.players[p],k);
 const flag=(u,k,expiry,from=ply)=>{const was=status(u,k);(u.skillStatus??={})[k]=Math.max(u.skillStatus[k]??-1,expiry);if(!was)(u.skillStatusSince??={})[k]=from;};
 const flagSide=(p,k,expiry,from)=>flag(state.players[p],k,expiry,from);
 const adjacent=(a,b)=>Math.abs(a%W-b%W)+Math.abs(Math.floor(a/W)-Math.floor(b/W))===1;
 const around=(a,b,r=4)=>Math.abs(a%W-b%W)<=r&&Math.abs(Math.floor(a/W)-Math.floor(b/W))<=r;
 // A choice's pos is the corner diagonally opposite the caster, so it rotates like any other position.
 const square=u=>[-1,1].flatMap(dy=>[-1,1].map(dx=>{
  const x=u.pos%W+dx,y=Math.floor(u.pos/W)+dy;
  return x>=0&&x<W&&y>=0&&y<H?{pos:y*W+x}:null;
 }).filter(Boolean));
 function areaTiles(u,k,option){
  if(!u||!k)return [];
  if(k.op==='area'&&hasSteinSquare(state.skillRules)){
   const end=square(u).find(o=>o.pos===option?.pos)?.pos;
   return end===undefined?[]:[u.pos,Math.floor(u.pos/W)*W+end%W,Math.floor(end/W)*W+u.pos%W,end];
  }
  if(k.op==='area'||k.op==='roar'){
   const x=u.pos%W,y=Math.floor(u.pos/W),r=k.op==='roar'||isLegacy?4:3,res=[];
   for(let yy=Math.max(0,y-r);yy<=Math.min(H-1,y+r);yy++)for(let xx=Math.max(0,x-r);xx<=Math.min(W-1,x+r);xx++)res.push(yy*W+xx);
   return res;
  }
  if(k.op==='rush'||k.op==='charge')return option?[...option.path,...(option.hit==null?[]:[target(option.hit)?.pos].filter(Number.isInteger))]:[];
  return [];
 }
 const itemLockPos=u=>state.skillItemOwners?.findIndex((owner,i)=>owner===u?.uid&&state.items?.[i]!=null)??-1;
 const at=i=>units().find(v=>v.pos===i);
 const tileOK=i=>Number.isInteger(i)&&i>=0&&i<W*H&&state.board[i]>=0&&!at(i)&&!state.masters?.includes(i);
 const adjacentEnemies=u=>units().filter(v=>v.p!==u.p&&adjacent(u.pos,v.pos)&&v.hp>0);
 const allies=u=>units().filter(v=>v.p===u.p&&v.hp>0);
 const target=uid=>units().find(v=>v.uid===uid&&v.hp>0);
 const pool=u=>state.players[u.p].crest;
 const enemyPool=u=>state.players[1-u.p].crest;
 const kinds=['move','attack','def','magic','trap'];
 const silenced=u=>!!u.skillFrozen||playerStatus(u.p,'silence');
 const stopped=u=>!!u.skillFrozen||status(u,'root');
 const gain=(p,k,n)=>{const side=state.players.findIndex(v=>v.crest===p);if(n>0&&onCrestGain&&side>=0)return onCrestGain(side,k,n,state);return p[k]=Math.max(0,(p[k]??0)+n)};
 const scale=u=>playerStatus(u.p,'double')?2:1;
 const turnOnly=n=>ply+n;
 const faceDirection=u=>({right:[1,0],left:[-1,0],front:[0,1],back:[0,-1]}[u.facing]??[0,u.p===0?-1:1]);
 function straight(u,n,dir=faceDirection(u)){
  const x=u.pos%W+dir[0]*n,y=Math.floor(u.pos/W)+dir[1]*n;
  return x>=0&&x<W&&y>=0&&y<H?y*W+x:-1;
 }
 const capHp=u=>u.max??u.hp;
 const canOverheal=state.skillRules===undefined||[81,83,85,87,88,91,93,95].includes(state.skillRules);
 const heal=(u,n)=>{const prev=u.hp;u.hp=canOverheal?u.hp+n:Math.min(capHp(u),u.hp+n);if(u.hp>prev)mark(u,'heal');return u.hp-prev};
 const effectiveAttack=u=>Math.max(0,u.atk+(u.skillAtk??0)+((sk(u)?.op==='dance'||copied(u)?.op==='dance')&&!u.skillFrozen?units().filter(v=>v!==u&&v.hp>0&&Math.abs(u.pos%W-v.pos%W)+Math.abs(Math.floor(u.pos/W)-Math.floor(v.pos/W))<=(hasMummyRange(state.skillRules)?2:1)).length*10:0));
 const effectiveDefense=u=>Math.max(0,u.def+(u.skillDef??0)+(status(u,'frost')?10:0));
 const adjustedDamage=(u,n)=>Math.max(0,n-(status(u,'yeti')?30:0));
 // A Frost guard replaces the ordinary DEF subtraction on this normal attack.
 function guardPlan(u,power){
  const stock=Math.max(0,pool(u).def??0);
  const frost=!silenced(u)&&[sk(u)?.op,copied(u)?.op].includes('frostGuard');
  const max=frost?Math.min(stock,Math.ceil(adjustedDamage(u,power)/10)):stock>=scale(u)?scale(u):0;
  return {frost,max};
 }
 function guardOutcome(u,power,selection){
  const {frost,max}=guardPlan(u,power);
  const spent=selection===true?max:selection===false?0:selection;
  if(!Number.isInteger(spent)||spent<0||spent>max||!frost&&spent!==0&&spent!==max)return null;
  return {spent,frost,power:Math.max(0,power-(spent?(frost?spent*10:effectiveDefense(u)):0))};
 }
 const moveBundle=u=>status(u,'rush')?3:state.players[u.p].skillHorde?.source!==u.uid&&playerStatus(u.p,'horde')?2:1;
 const moveCost=(u,steps,tileMultiplier=1)=>stopped(u)?Infinity:(Math.ceil(steps/moveBundle(u))*tileMultiplier+(status(u,'surcharge')?1:0))*scale(u);
 function remove(u){
  state.grave??=[];
  if(!state.grave.some(v=>v.uid===u.uid))state.grave.push({id:u.id,uid:u.uid,p:u.p});
  state.units=units().filter(v=>v!==u);if(state.selected===u.uid)state.selected=null;
 }
 function dealt(u,n){if(!alive(u)||silenced(u)||n<=0)return;const ks=[sk(u),copied(u)],full=ks.find(k=>k?.op==='leechFull'),half=ks.find(k=>k?.op==='leechHalf');if(full)heal(u,full.fixedHeal??n);else if(half)heal(u,half.fixedHeal??n/2)}
 function hurt(actor,v,n){
  if(!alive(v)||n<=0||!canDamage(actor,v))return 0;
  const dmg=adjustedDamage(v,n);
  if(batch)mark(v,dmg>0?'damage':'buff',dmg);
  v.hp-=dmg;if(actor?.p!==v.p)dealt(actor,dmg);
  if(v.hp<=0){
   const own=sk(v)?.op==='freeze',copy=copied(v)?.op==='freeze',price=cost(v,skillCatalog[40].skill,!own&&copy);
   const wants=(own||copy)&&alive(actor)&&actor.p!==v.p&&!silenced(v)&&pool(v).magic>=price;
   if(wants){(state.skillDefeatQueue??=[]).push({defeated:v.uid,side:v.p,source:actor.uid,cost:price,pos:v.pos});}
   remove(v);
  }
  return dmg;
 }
 function answerDefeat(use,side){
  const q=state.skillDefeatQueue??[],offer=q[0];if(!offer||offer.side!==side)return false;
  q.shift();
  const a=target(offer.source),p=state.players[side].crest;
  if(use&&a&&p.magic>=offer.cost){p.magic-=offer.cost;a.skillFrozen=true;onSkillEffect?.([{pos:a.pos,tone:'debuff'}],side,offer.pos);notify('氷の呪縛 発動');}
  return true;
 }
 function copied(u){
  const m=u.skillCopy;if(!m||m.until!==ply)return null;
  const k=skillForRules(skillIdFor(m.id),state.skillRules);return k&&!['copy','copyFree'].includes(k.op)?k:null;
 }
 const cost=(u,k,isCopied)=>((isCopied&&u.skillCopy.free?0:k.cost)+(status(u,'surcharge')?1:0))*scale(u);
 const exchangeCost=u=>(2+(status(u,'surcharge')?1:0))*scale(u);
 function nextFront(u){return straight(u,1)}
 function moveChoices(u){
  const all=[];
  for(const dir of [[1,0],[-1,0],[0,1],[0,-1]]){
   let path=[u.pos];
   for(let i=1;i<=5;i++){
    const j=straight(u,i,dir);if(j<0||state.masters?.includes(j)||state.board[j]<0)break;
    const other=at(j);if(other){
     if(!at(path.at(-1))||path.length===1){if(other.p!==u.p&&other.hp>0&&canDamage(u,other))all.push({pos:path.at(-1),hit:other.uid,path:[...path]});}
     if(!passesLayer(u,other))break;path.push(j);continue;
    }
    path.push(j);all.push({pos:j,hit:null,path:[...path]});
    if((state.skillRules===undefined||state.skillRules>=77)&&state.items?.[j]!=null)break;
   }
  }
  return all;
 }
 function rushChoices(u){
  const all=[];
  for(const dir of [[1,0],[-1,0],[0,1],[0,-1]]){
   const path=[u.pos];
   for(let i=1;i<=3;i++){
    const j=straight(u,i,dir);if(j<0||state.masters?.includes(j)||state.board[j]<0)break;
    const other=at(j);if(other){if(!passesLayer(u,other))break;path.push(j);continue;}
    path.push(j);all.push({pos:j,path:[...path]});
    if(state.items?.[j]!=null&&state.items[j]!==32)break;
   }
  }
  return all;
 }
 function placeSkillItem(u,id,i){
  if(onItemPlaced)onItemPlaced(state,i,id,u.p);else (state.items??=Array(W*H).fill(null))[i]=id;
  if(!isLegacy)(state.skillItemOwners??=Array(W*H).fill(null))[i]=u.uid;
 }
 function rushTo(u,selected){
  const from=u.pos,diff=selected.path[1]-from;
  u.pos=selected.pos;u.facing=diff===1?'right':diff===-1?'left':diff===W?'front':'back';
  onDashLand?.(u,from);
  onDashMove?.(u,from,selected.path);
 }
 function list(u,k){
  const es=adjacentEnemies(u);
  switch(k.op){
   case 'surcharge':case 'root':return units().filter(v=>v.p!==u.p&&v.hp>0).map(v=>({uid:v.uid}));
   case 'ambush':return es.length&&enemyPool(u).move>0?[{}]:[];
   case 'thread':return es.map(v=>({uid:v.uid}));
   case 'copy':case 'copyFree':return [...new Set([...units(),...(state.grave??[])].map(v=>v.id))].filter(id=>{
    const m=skillForRules(skillIdFor(id),state.skillRules);return !!m&&!['copy','copyFree'].includes(m.op);
   }).map(id=>({id}));
   case 'ghoul':case 'yeti':return allies(u).map(v=>({uid:v.uid}));
   case 'damage5':return es.filter(v=>canDamage(u,v)).map(v=>({uid:v.uid}));
   case 'damage20':case 'damageArmy':return units().filter(v=>v.hp>0&&adjacent(u.pos,v.pos)&&canDamage(u,v)).map(v=>({uid:v.uid}));
   case 'crestExchange':return kinds.filter(from=>(pool(u)[from]??0)>=exchangeCost(u)).flatMap(from=>kinds.filter(to=>to!==from).map(to=>({from,to})));
   case 'mirror':return u.skillMirror?[]:[{}];
   case 'fairy':return [...allies(u).filter(v=>(canOverheal||v.hp<capHp(v))&&(v===u||adjacent(u.pos,v.pos))).map(v=>({uid:v.uid,kind:'heal'})),...es.filter(v=>canDamage(u,v)).map(v=>({uid:v.uid,kind:'damage'}))];
   case 'sickle':return kinds.filter(k=>enemyPool(u)[k]>0).map(crest=>({crest}));
   case 'area':return hasSteinSquare(state.skillRules)?square(u):[{}];
   case 'roar':{const limit=Math.floor(pool(u).trap/scale(u));return limit>0&&units().some(v=>v.p!==u.p&&around(u.pos,v.pos))?[{min:1,max:limit}]:[];}
   case 'randomItem':case 'chosenItem':{
    if((!isLegacy&&itemLockPos(u)>=0)||!itemIds.length)return [];
    const front=nextFront(u),positions=(tapSkillItems?[front,...[[0,-1],[-1,0],[1,0],[0,1]].map(dir=>straight(u,1,dir)).filter(i=>i!==front)]:[front])
     .filter(i=>tileOK(i)&&state.items?.[i]==null);
    return positions.flatMap(pos=>k.op==='randomItem'?[tapSkillItems?{pos}:{}]:itemIds.map(id=>tapSkillItems?{id,pos}:{id}));
   }
   case 'rush':return isLegacy?[{}]:rushChoices(u);
   case 'charge':return moveChoices(u);
   default:return [{}];
  }
 }
 function choices(u,isCopied=false){
  const k=isCopied?copied(u):sk(u);
  if(!k||k.trigger!=='action'||!alive(u)||state.turn!==u.p||state.winner!=null||state.skillDefeatQueue?.length||silenced(u)||k.op!=='crestExchange'&&pool(u)[k.type]<cost(u,k,isCopied))return [];
  if((k.op==='charge'||k.op==='rush'&&!isLegacy)&&stopped(u))return [];
  if(isCopied?u.skillCopy.used:(state.skillUsed??[]).includes(u.uid))return [];
  return list(u,k);
 }
 function perform(u,choice={},isCopied=false){
  const k=isCopied?copied(u):sk(u), opts=choices(u,isCopied);
  if(!opts.length)return false;
  let selected=opts.find(q=>k.op==='roar'?Number.isInteger(choice.count)&&choice.count>=q.min&&choice.count<=q.max:Object.entries(q).every(([name,value])=>name==='path'||choice[name]===value));
  if(!selected)return false;
  const p=pool(u),e=target(selected.uid);
  if(k.op==='crestExchange')p[selected.from]-=exchangeCost(u);else p[k.type]-=cost(u,k,isCopied);
  if(isCopied)u.skillCopy.used=true;else (state.skillUsed??=[]).push(u.uid);
  // Counter only a committed, legal action. Costs and the action usage are not refunded.
  if(k.op==='roar')p.trap-=choice.count*scale(u);
  const counter=units().filter(v=>v.p!==u.p&&v.hp>0&&!silenced(v)&&sk(v)?.op==='negateActivation'&&!status(v,'negatedActivation')).sort((a,b)=>a.uid-b.uid).find(v=>pool(v).def>=cost(v,sk(v),false));
  if(counter){
   pool(counter).def-=cost(counter,sk(counter),false);
   flag(counter,'negatedActivation',ply);
   onSkillEffect?.([{pos:counter.pos,tone:'buff'},{pos:u.pos,tone:'debuff'}],counter.p,counter.pos);
   notify('効果無効');
   return true;
  }
  batch=new Map();
  switch(k.op){
   case 'surcharge':flag(e,'surcharge',turnOnly(1),turnOnly(1));break;
   case 'ambush':gain(enemyPool(u),'move',-2);gain(p,'move',1);break;
   case 'frost':flag(u,'frost',turnOnly(2));break;
   case 'crestExchange':p[selected.to]=(p[selected.to]??0)+1;break;
   case 'mirror':u.skillMirror=true;break;
   case 'root':flag(e,'root',turnOnly(3));break;
   case 'claw':u.skillAtk=(u.skillAtk??0)+5;break;
   case 'thread':e.skillAtk=(e.skillAtk??0)-5;u.skillDef=(u.skillDef??0)+5;break;
   case 'copy':case 'copyFree':u.skillCopy={until:ply,id:selected.id,free:k.op==='copyFree',used:false};break;
   case 'horde':flagSide(u.p,'horde',turnOnly(2));state.players[u.p].skillHorde={source:u.uid};break;
   case 'ghoul':e.skillAtk=(e.skillAtk??0)+allies(u).length*5;break;
   case 'area':{const cells=new Set(areaTiles(u,k,selected));for(const v of [...units()])if(v!==u&&cells.has(v.pos))hurt(u,v,10);break;}
   case 'randomItem':case 'chosenItem':placeSkillItem(u,selected.id??pickRandomItem?.(random)??itemIds[Math.floor(random()*itemIds.length)],selected.pos??nextFront(u));break;
   case 'sickle':gain(enemyPool(u),selected.crest,-2);break;
   case 'roar':for(const v of [...units()])if(v.p!==u.p&&around(u.pos,v.pos))hurt(u,v,choice.count*2);break;
   case 'yeti':flag(e,'yeti',turnOnly(2));break;
   case 'rush':if(isLegacy)flag(u,'rush',ply);else rushTo(u,selected);break;
   case 'damage5':hurt(u,e,5);break;
   case 'damage20':hurt(u,e,20);break;
   case 'damageArmy':{const damage=allies(u).length*20;hurt(u,e,state.skillRules===70||state.skillRules===71?damage:Math.min(damage,50));break;}
   case 'fairy':if(selected.kind==='heal')heal(e,10);else hurt(u,e,10);break;
   case 'gain':gain(p,'move',2);break;
   case 'double':flagSide(1-u.p,'double',turnOnly(1),turnOnly(1));break;
   case 'silence':flagSide(1-u.p,'silence',turnOnly(1),turnOnly(1));break;
   case 'charge':{
    if(selected.path.length>1&&(state.skillRules===undefined||state.skillRules>=77))rushTo(u,selected);
    else{u.pos=selected.pos;if(selected.path.length>1){const diff=selected.path[1]-selected.path[0];u.facing=diff===1?'right':diff===-1?'left':diff===W?'front':'back'}}
    if(selected.hit!==null&&alive(u))hurt(u,target(selected.hit),20);break;
   }
  }
  if(['surcharge','root','thread'].includes(k.op))mark(e,'debuff');
  if(['ghoul','yeti'].includes(k.op))mark(e,'buff');
  if(['crestExchange','frost','mirror','claw','thread','copy','copyFree','rush'].includes(k.op)||k.op==='charge'&&alive(u))mark(u,'buff');
  if(k.op==='horde')allies(u).filter(v=>v!==u).forEach(v=>mark(v,'buff'));
  if(['double','silence'].includes(k.op))units().filter(v=>v.p!==u.p&&v.hp>0).forEach(v=>mark(v,'debuff'));
  const applied=[...batch.values()];batch=null;
  onSkillEffect?.(applied,u.p,u.pos);
  notify(k.name??'効果発動不可');
  return true;
 }
 function regeneration(side){
  for(const u of units()){const regen=sk(u)?.ongoing??copied(u)?.ongoing;if(alive(u)&&!silenced(u)&&regen?.op==='regen'&&u.skillRegenPly!==ply){u.skillRegenPly=ply;heal(u,regen.n);}}
 }
 function tenNamesWinner(){
  if(state.winner!=null)return null;
  for(const p of [state.turn,1-state.turn]){
   const own=units().filter(u=>u.p===p&&u.hp>0&&u.kind!=='item'&&u.kind!=='retired');
   if(own.some(u=>sk(u)?.op==='tenNamesWin'&&!silenced(u))&&new Set(own.map(u=>u.name).filter(Boolean)).size>=10)return p;
  }
  return null;
 }
 return {tenNamesWinner,choices,areaTiles,perform,itemLockPos,answerDefeat,regeneration,moveCost,moveBundle,effectiveAttack,effectiveDefense,adjustedDamage,guardPlan,guardOutcome,silenced,stopped,scale,hurt,dealt,remove,copied};
}
