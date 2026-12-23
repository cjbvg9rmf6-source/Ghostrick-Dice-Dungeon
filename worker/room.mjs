import {isItem77,viewItem77,moveItem77,chooseItem77,adoptItem77} from '../rules/item-room-v77.mjs';
import {landed,putItem,grantCrest} from '../rules/item-transitions.mjs';
import {withDieCopies} from '../rules/dice-copies.mjs';
import {createSkillEngine} from '../rules/skill-engine.mjs';
import {skillCatalog} from '../rules/skill-catalog.mjs';
const skillVersion=x=>x===70||x===71||x===72||x===73||x===74||x===75||x===76||x===77||x===78||x===79||x===80||[81,82,83,84,85,86,87,88,91,93,95].includes(x)?x:null;
const skillState=s=>skillVersion(s?.skillRules)!==null;
const itemWeights77=[[26,12],[27,22],[28,15],[29,9],[30,16],[31,16],[33,3],[34,1],[35,2],[69,4]];
function random77(rng=Math.random){let r=rng()*100;for(const [id,w] of itemWeights77){if(r<w)return id;r-=w}return 35}
const legacyItemDetails={30:{ability:'trapLoss'},31:{ability:'magicLoss'},32:{kind:'item',lv:2,hp:0,atk:0,def:0,ability:'gravity'},34:{ability:'nuke'},69:{kind:'retired'}};
const roomRoster=(roster,version)=>withDieCopies((version>=77?roster:roster.map(d=>d&&legacyItemDetails[d.id]?{...d,...legacyItemDetails[d.id]}:d)).map(d=>d&&![91,93,95].includes(version)&&(d.rewardBaseId??d.id)===65?{...d,atk:50}:d&&version!==95&&(d.rewardBaseId??d.id)===67?{...d,atk:50}:d));
function onlineSkillEngine(s,roster){
 s.masters=[240,6];
 const items=roster.filter(d=>d?.kind==='item').map(d=>d.id);
 return createSkillEngine({state:s,ply:(s.round-1)*2+s.turn,itemIds:items,skillIdFor:id=>roster[id]?.rewardBaseId??id,
 onDashLand:(u,from)=>isItem77(s)?landed(s,{uid:u.uid,from},id=>roster[id]):collectDashItem(s,roster,u,from),
 ...(isItem77(s)?{onItemPlaced:(state,i,id,side)=>putItem(state,i,id,side),onCrestGain:grantCrest}:{}),
 onSkillEffect:(marks,p,caster)=>{s.fx??=[];s.fx.push({kind:'skill-effect',marks,p,...(Number.isInteger(caster)?{caster}:{})})},
 onDashMove:(u,from,path)=>{s.fx??=[];s.fx.push({kind:'move',id:u.id,uid:u.uid,p:u.p,from,to:u.pos,path,steps:path.length-1,warp:u.pos!==path.at(-1),facing:u.facing,skillDash:true})},
 pickRandomItem:rng=>{
  if(isItem77(s))return random77(rng);
  let r=rng()*100;
  for(const [id,w] of [[26,12],[27,22],[28,15],[29,9],[30,16],[31,16],[32,4],[33,3],[34,1],[35,2]]){if(r<w)return id;r-=w}
  return 35;
 }});
}
function resolveTenNames(s,roster){
 if(!(s.skillRules>=80)||s.winner!==null||s.pendingAttack||s.itemChoice||s.skillDefeatQueue?.length)return;
 const winner=onlineSkillEngine(s,roster).tenNamesWinner();
 if(winner!==null){s.winner=winner;s.winnerReason='tenNamesWin';}
 delete s.masters;
}
function collectDashItem(s,roster,u,from){
 const i=u.pos,id=s.items[i],d=roster[id];if(d?.kind!=='item'||d.ability==='gravity')return;
 const point=n=>[n%13,Math.floor(n/13)];
 const distance=(a,b)=>{const [x,y]=point(a),[xx,yy]=point(b);return Math.abs(x-xx)+Math.abs(y-yy)};
 const walk=n=>n>=0&&n<247&&s.board[n]>=0&&!s.masters.includes(n)&&!s.units.some(v=>v.pos===n);
 const remove=v=>{s.grave??=[];if(!s.grave.some(g=>g.uid===v.uid))s.grave.push({id:v.id,uid:v.uid,p:v.p});s.units=s.units.filter(unit=>unit!==v)};
 const spend=key=>{const p=s.players[u.p].crest;p[key]=Math.max(0,p[key]-1)};
 if(d.ability==='warp'){
  const opts=s.items.flatMap((v,n)=>v===id&&n!==i&&walk(n)?[n]:[]);
  opts.sort((a,b)=>distance(a,s.masters[1-u.p])-distance(b,s.masters[1-u.p])||a-b);
  if(opts.length)u.pos=opts[0];return;
 }
 if(d.ability==='revive'){
  const dead=(s.grave??[]).filter(v=>v.p===u.p).at(-1);
  const n=[i+1,i-1,i+13,i-13].find(n=>walk(n)&&distance(i,n)===1&&s.items[n]===null);
  if(!dead||n===undefined)return;
  const base=roster[dead.id];s.grave=s.grave.filter(v=>v!==dead);s.units.push({...base,...dead,pos:n,max:base.hp,facing:u.p===0?'back':'front'});
 }
 s.items[i]=null;if(s.skillItemOwners)s.skillItemOwners[i]=null;
 switch(d.ability){
  case 'heal20':u.hp=Math.min(u.max,u.hp+20);break;
  case 'power':u.atk+=20;break;
  case 'time':if(i!==from&&walk(from))u.pos=from;break;
  case 'mine':u.hp-=20;if(u.hp<=0)remove(u);break;
  case 'trapLoss':spend('trap');break;
  case 'magicLoss':spend('magic');break;
  case 'nuke':for(const v of [...s.units])remove(v);s.items=Array(247).fill(null);s.skillItemOwners=null;break;
 }
}
function onlineHit(next,roster,u,e,use){
 const p=next.players[u.p],q=next.players[e.p],engine=onlineSkillEngine(next,roster);
 const atkCost=engine.scale(u),power=engine.effectiveAttack(u),plan=engine.guardPlan(e,power),guard=engine.guardOutcome(e,power,use);
 if(p.crest.attack<atkCost||!guard||use===true&&!plan.max||typeof use==='number'&&!plan.frost)return false;
 p.crest.attack-=atkCost;q.crest.def-=guard.spent;
 next.attacked.push(u.uid);
 const dmg=engine.hurt(u,e,guard.power);
 u.facing=e.pos===u.pos+1?'right':e.pos===u.pos-1?'left':e.pos>u.pos?'front':'back';
 next.fx=[{kind:'hit',id:u.id,uid:u.uid,p:u.p,from:u.pos,to:e.pos,target:e.id,dmg,ko:e.hp<=0,facing:u.facing}];
 delete next.pendingAttack;
 delete next.masters;
 return true;
}
function copyOnlineSkillState(next,old){
 if(!skillState(old))return next;
 next.skillRules=old.skillRules;
 if(old.skillRules>=71&&Array.isArray(old.skillItemOwners))next.skillItemOwners=old.skillItemOwners.map((owner,i)=>next.items[i]!=null&&next.items[i]===old.items[i]?owner:null);
 const fields=['skillAtk','skillDef','skillFrozen','skillStatus','skillStatusSince','skillMirror','skillCopy','skillRegenPly'];
 for(const unit of next.units){
  const previous=old.units.find(v=>v.uid===unit.uid&&v.id===unit.id&&v.p===unit.p);
  if(previous)for(const key of fields)if(previous[key]!==undefined)unit[key]=structuredClone(previous[key]);
 }
 for(let p=0;p<2;p++)for(const key of ['skillStatus','skillStatusSince','skillHorde']){
  if(old.players[p][key]!==undefined)next.players[p][key]=structuredClone(old.players[p][key]);
 }
 return next;
}

const N=247;
const deploymentCap=(r,v)=>v>=75&&[11,12].includes(r?.deploymentCap)?r.deploymentCap:10;
const rulesOf=(r,v,defaultLv4)=>({...(r?.level4Cap===0||r?.level4Cap===3?{level4Cap:r.level4Cap}:defaultLv4===3?{level4Cap:3}:{}),doubleDice:r?.doubleDice!==false,tripleCrest:r?.tripleCrest!==false,...(v>=79&&r?.doubleDice!==false&&r?.openingRolls===2?{openingRolls:2}:{}),...(deploymentCap(r,v)!==10?{deploymentCap:deploymentCap(r,v)}:{})});
const legacyRules={doubleDice:false,tripleCrest:false};
const validDeck=(d,roster,version)=>Array.isArray(d)&&d.length===15&&new Set(d).size===15&&d.every(x=>Number.isInteger(x)&&x>=0&&!!roster[x]&&roster[x].kind!=='retired'&&(version>=74||roster[x].rewardBaseId===undefined))&&d.filter(x=>roster[x]?.kind==='rare').length<=2;
const validLevel4=(deck,roster,rules)=>rules?.level4Cap!==3||deck.filter(id=>roster[id]?.lv===4).length<=3;
const makePlayer=pool=>({hp:3,pool,crest:{move:0,attack:0,def:0,magic:0,trap:0},summons:0,autoDef:true});
const token=()=>crypto.randomUUID()+crypto.randomUUID();
const code=()=>crypto.randomUUID().replace(/-/g,'').slice(0,8).toUpperCase();
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const err=(message,status=400)=>json({error:message},status);
const num=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
function cleanState(s,roster,seat,old,mid=false){
 const limit=deploymentCap(old.rules,old.skillRules),totalLimit=2*limit;
 if(!s||!Array.isArray(s.board)||s.board.length!==N||!s.board.every(v=>[-1,0,1].includes(v))||!Array.isArray(s.players)||s.players.length!==2||!Array.isArray(s.units)||s.units.length>totalLimit||!num(s.seq,0,totalLimit)||!num(s.round,1,100000)||!(s.winner===null||s.winner===seat)||s.turn!==(mid?seat:s.winner===null?1-seat:seat)||(mid&&s.winner!==null))return null;
 // Restrict submitted content to numeric game fields and trusted roster metadata. No client HTML.
 const authoritative=isItem77(old);
 const players=[];
 for(let i=0;i<2;i++){const raw=s.players[i],p=authoritative&&i!==seat&&raw?{...raw,pool:old.players[i].pool}:raw;if(!p||!num(p.hp,0,3)||!num(p.summons,0,limit)||!Array.isArray(p.pool)||p.pool.length!==15-p.summons||new Set(p.pool).size!==p.pool.length||!p.pool.every(id=>old.players[i].pool.includes(id)&&roster[id]?.kind!=='retired')||typeof p.autoDef!=='boolean')return null;const crest={};for(const k of ['move','attack','def','magic','trap']){if(!num(p.crest?.[k],0,300000))return null;crest[k]=p.crest[k]}players.push({hp:p.hp,pool:p.pool,crest,summons:p.summons,autoDef:p.autoDef})}
 const rules=old.rules??legacyRules;
 const turnStartSummons=old.turnStartSummons??old.players[seat].summons;
 if(players[seat].summons-turnStartSummons>1||players[seat].summons<old.players[seat].summons||players[1-seat].summons!==old.players[1-seat].summons)return null;
 if(s.rules&&(s.rules.doubleDice!==rules.doubleDice||s.rules.tripleCrest!==rules.tripleCrest||(s.rules.openingRolls??1)!==(rules.openingRolls??1)||(s.rules.deploymentCap??10)!==limit||(s.rules.level4Cap??null)!==(rules.level4Cap??null)))return null;
 const items=authoritative?Array(N).fill(null):s.items??Array(N).fill(null);if(!Array.isArray(items)||items.length!==N||!items.every((id,i)=>id===null||(Number.isInteger(id)&&roster[id]?.kind==='item'&&s.board[i]>=0&&i!==6&&i!==240)))return null;
 const units=[],uids=new Set(),positions=new Set();
 for(const u of s.units){const d=roster[u?.id];if(!d||d.kind==='retired'||d.kind==='item'||!num(u.uid,1,s.seq)||uids.has(u.uid)||!num(u.p,0,1)||!num(u.pos,0,N-1)||positions.has(u.pos)||s.board[u.pos]===-1||!(skillState(old)?Number.isFinite(u.hp)&&u.hp>0&&([81,83,85,87,88,91,93,95].includes(old.skillRules)?Number.isSafeInteger(u.hp*2):u.hp<=d.hp&&Number.isInteger(u.hp*2)):num(u.hp,1,d.hp)))return null;uids.add(u.uid);positions.add(u.pos);if(u.atk!==undefined&&(!num(u.atk,d.atk,d.atk+400)||(u.atk-d.atk)%20!==0))return null;units.push({...d,atk:u.atk??d.atk,uid:u.uid,p:u.p,pos:u.pos,hp:u.hp,max:d.hp,facing:['front','right','left','back'].includes(u.facing)?u.facing:u.p===0?'back':'front'})}
 const grave=[];if(!Array.isArray(s.grave??[])||(s.grave??[]).length>totalLimit)return null;
 for(const u of s.grave??[]){const d=roster[u?.id];if(!d||['retired','item'].includes(d.kind)||!num(u.uid,1,s.seq)||uids.has(u.uid)||!num(u.p,0,1))return null;uids.add(u.uid);grave.push({id:u.id,uid:u.uid,p:u.p})}
 // Optional, cosmetic-only replay data. Drop malformed events rather than rejecting a legal turn.
 const fx=[];const dirs=['front','right','left','back'];const adjacent=(a,b)=>Math.abs(a%13-b%13)+Math.abs(Math.floor(a/13)-Math.floor(b/13))===1;
 if(Array.isArray(s.fx))for(const e of s.fx.slice(0,80)){
  if(!e||e.p!==seat||!Number.isSafeInteger(e.id)||!roster[e.id]||['item','retired'].includes(roster[e.id].kind)||!num(e.uid,1,s.seq)||!num(e.from,0,N-1)||!num(e.to,0,N-1)||!dirs.includes(e.facing))continue;
  const base={kind:e.kind,id:e.id,uid:e.uid,p:seat,from:e.from,to:e.to,facing:e.facing};
  if(e.kind==='move'&&Array.isArray(e.path)&&e.path.length>=2&&e.path.length<=N&&e.path[0]===e.from&&e.path.every((n,i)=>num(n,0,N-1)&&(!i||adjacent(n,e.path[i-1])))&&e.steps===e.path.length-1&&typeof e.warp==='boolean'&&(e.warp||e.path.at(-1)===e.to)){fx.push({...base,path:e.path,steps:e.steps,warp:e.warp})}
  else if(e.kind==='summon'&&e.from===e.to&&s.board[e.to]===seat&&old.players[seat].pool.includes(e.id)&&!players[seat].pool.includes(e.id)&&units.some(u=>u.uid===e.uid&&u.id===e.id&&u.p===seat)){
   const c=e.cells;let cells;
   if(Array.isArray(c)&&c.length===6&&new Set(c).size===6&&c.includes(e.to)&&c.every(n=>num(n,0,N-1)&&s.board[n]===seat&&old.board[n]===-1)){
    const seen=new Set([e.to]),q=[e.to];for(let j=0;j<q.length;j++)for(const n of c)if(!seen.has(n)&&adjacent(n,q[j])){seen.add(n);q.push(n)}if(seen.size===6)cells=c;
   }
   fx.push({...base,...(cells?{cells}:{})});
  }
  else if(e.kind==='hit'&&adjacent(e.from,e.to)&&(e.target===null?(e.to===(seat===0?6:240)&&e.dmg===1):Number.isSafeInteger(e.target)&&!!roster[e.target]&&!['item','retired'].includes(roster[e.target].kind)&&(skillState(old)?Number.isFinite(e.dmg)&&e.dmg>=0&&Number.isInteger(e.dmg*2):num(e.dmg,0,roster[e.id].atk+400)))&&typeof e.ko==='boolean')fx.push({...base,target:e.target,dmg:e.dmg,ko:e.ko});
 }
 // Track normal attacks per UID across same-turn defense checkpoints.
 const prior=old.attacked??[],submitted=s.attacked??prior;
 if(!Array.isArray(submitted)||submitted.length>limit||new Set(submitted).size!==submitted.length||!submitted.every(uid=>[...units,...grave].some(u=>u.uid===uid&&u.p===seat))||!prior.every(uid=>submitted.includes(uid)))return null;
 const hits=fx.filter(e=>e.kind==='hit').map(e=>e.uid);
 if(new Set(hits).size!==hits.length||hits.some(uid=>prior.includes(uid)))return null;
 const attacked=[...new Set([...submitted,...hits.filter(uid=>units.some(u=>u.uid===uid&&u.p===seat))])];
 const isActionSkill=id=>{const base=roster[id]?.rewardBaseId??id;return base===38?![84,85,86,87,88,91,93,95].includes(old.skillRules):(base===66&&old.skillRules<80)||skillCatalog[base]?.skill.trigger==='action';};
 const skillIds=new Set([39,41,55,57,37,43,44,45,40,46,58]),priorSkills=old.skillUsed??[],skillUsed=skillState(old)?priorSkills:s.skillUsed??priorSkills;
 if(!Array.isArray(skillUsed)||skillUsed.length>15||new Set(skillUsed).size!==skillUsed.length||!skillUsed.every(uid=>[...units,...grave].some(u=>u.uid===uid&&u.p===seat&&(skillState(old)?isActionSkill(u.id):skillIds.has(u.id))))||!priorSkills.every(uid=>skillUsed.includes(uid)))return null;
 const next=copyOnlineSkillState({board:s.board,items,grave,players,units,skillUsed:mid?skillUsed:[],turn:s.turn,winner:s.winner,seq:s.seq,round:s.round,rules,fx,attacked:mid?attacked:[],...(mid?{turnStartSummons}: {})},old);
 if(authoritative&&!adoptItem77(next,old,seat,s,roster,random77))return null;
 if(old.skillRules>=80&&s.winner!==null&&next.players[1-seat].hp!==0)return null;
 return next;
}
export async function handleRoom(request,env,roster){
 const catalog=roster;
 if(request.method!=='POST')return err('POSTのみ対応',405);
 if(!env.DB)return err('オンライン接続を準備中です。',503);
 let input;try{if(Number(request.headers.get('content-length'))>50000)return err('データが大きすぎます',413);const raw=await request.text();if(raw.length>50000)return err('データが大きすぎます',413);input=JSON.parse(raw)}catch{return err('入力が不正です')}
 if(!input||typeof input!=='object')return err('入力が不正です');
 const action=new URL(request.url).pathname.split('/').at(-1),db=env.DB;
 try{
 if(action==='create'){
  roster=roomRoster(catalog,skillVersion(input.skillRules));
  if(!validDeck(input.deck,roster,skillVersion(input.skillRules)))return err('デッキは15個、レアブラックは2個まで選択してください');
  const rules=rulesOf(input.rules,skillVersion(input.skillRules),3);
  if(!validLevel4(input.deck,roster,rules))return err('レベル4を3個以下にしてください。');
  const id=code(),host=token();await db.prepare('INSERT INTO game_rooms (code,host_token,host_deck,updated_at) VALUES (?,?,?,?)').bind(id,host,JSON.stringify({deck:input.deck,rules,...(skillVersion(input.skillRules)?{skillRules:input.skillRules}:{})}),Date.now()).run();
  return json({code:id,token:host,seat:0,rev:0,state:null});
 }
 const id=input.code;if(typeof id!=='string'||!(/^[A-F0-9]{8}$/).test(id))return err('8桁のルームコードを入力してください');
 const room=await db.prepare('SELECT * FROM game_rooms WHERE code=?').bind(id).first();
 if(!room||Date.now()-room.updated_at>86400000)return err('ルームが見つかりません（有効期限24時間）',404);
 if(action==='join'){
  roster=roomRoster(catalog,skillVersion(input.skillRules));
  if(!validDeck(input.deck,roster,skillVersion(input.skillRules)))return err('デッキは15個、レアブラックは2個まで選択してください');
  if(room.guest_token)return err('ルームは既に満員です',409);
  const hostData=JSON.parse(room.host_deck),hostDeck=Array.isArray(hostData)?hostData:hostData.deck,rules=Array.isArray(hostData)?legacyRules:rulesOf(hostData.rules,skillVersion(hostData.skillRules));
  if(!validDeck(hostDeck,roster,skillVersion(hostData.skillRules)))return err('旧デッキを使用したルームです。新しく作成してください',409);
  if(skillVersion(hostData.skillRules)!==skillVersion(input.skillRules))return err('対戦ルールの版が異なります。同じ版でルームを作り直してください。',409);
  if(!validLevel4(hostDeck,roster,rules))return err('旧デッキを使用したルームです。新しく作成してください',409);
  if(!validLevel4(input.deck,roster,rules))return err('作成者のルールではレベル4は各3個までです。');
  const guest=token(),state={rules,...(skillVersion(input.skillRules)?{skillRules:input.skillRules}:{}),board:Array(N).fill(-1),items:Array(N).fill(null),grave:[],players:[makePlayer(hostDeck),makePlayer(input.deck)],units:[],attacked:[],skillUsed:[],turn:0,round:1,seq:0,winner:null};
  const result=await db.prepare('UPDATE game_rooms SET guest_token=?,state=?,rev=1,updated_at=? WHERE code=? AND guest_token IS NULL').bind(guest,JSON.stringify(state),Date.now(),id).run();
  if(!result.meta.changes)return err('ルームは既に満員です',409);
  return json({code:id,token:guest,seat:1,rev:1,state:viewItem77(state,1)});
 }
 const seat=input.token===room.host_token?0:room.guest_token&&input.token===room.guest_token?1:-1;
 if(seat<0)return err('ルームへのアクセス権がありません',403);
 const state=room.state?JSON.parse(room.state):null;
 roster=roomRoster(catalog,state?.skillRules);
 const projected=(s,rev=room.rev)=>json({rev,state:viewItem77(s,seat)});
 if(state&&(state.players.some(p=>p.pool.some(id=>roster[id]?.kind==='retired'))||state.units.some(u=>roster[u.id]?.kind==='retired')))return err('削除されたダイスを含む旧ルームです。新しく作成してください',409);
 if(action==='poll')return projected(state);
 if(['item-sync','item-move','item-choice'].includes(action)){
  if(!isItem77(state)||state.turn!==seat||state.winner!==null||state.pendingAttack||state.skillDefeatQueue?.length)return err('現在は操作できません',409);
  if(input.rev!==room.rev)return num(input.rev,0,100000)&&input.rev<room.rev?projected(state):err('手番が更新されています',409);
  const next=action==='item-choice'?state:!state.itemChoice?cleanState(input.state,roster,seat,state,true):null;
  if(!next)return err('手番データが不正です');
  if(action==='item-move'&&!moveItem77(next,seat,input,onlineSkillEngine(next,roster),id=>roster[id]))return err('そのマスには移動できません');
  if(action==='item-choice'&&!chooseItem77(next,seat,input.crest))return err('クレストを選べません');
  if(action==='item-choice')next.fx=[];
  delete next.masters;
  resolveTenNames(next,roster);
  const result=await db.prepare('UPDATE game_rooms SET state=?,rev=rev+1,updated_at=? WHERE code=? AND rev=?').bind(JSON.stringify(next),Date.now(),id,room.rev).run();
  if(!result.meta.changes)return err('手番が更新されています',409);
  return projected(next,room.rev+1);
 }
 if(state&&!skillState(state)){
  const levels={42:2,49:4,53:3,59:3,66:3};
  const crests={36:'move',44:'trap',45:'def',50:'def',51:'def',54:'def',59:'attack',61:'move',62:'def',64:'trap',66:'def'};
  const labels={move:'移動',attack:'攻撃',def:'防御',magic:'魔法',trap:'罠'};
  roster=roster.map(d=>d&&({...d,lv:levels[d.id]??d.lv,...(crests[d.id]?{ability:crests[d.id],effect:'召喚時：'+labels[crests[d.id]]+'クレスト +1'}:{})}));
 }
 if(action==='skill'||action==='skill-reaction'){
  if(!skillState(state)||state.winner!==null||state.pendingAttack||state.itemChoice)return err('スキルを発動できません',409);
  if(input.rev!==room.rev){if(num(input.rev,0,100000)&&input.rev<room.rev)return projected(state);return err('手番が更新されています',409)}
  let next;
  if(action==='skill'){
   if(state.turn!==seat||state.skillDefeatQueue?.length)return err('入力を待っています',409);
   next=cleanState(input.state,roster,seat,state,true);
   if(!next||next.round!==state.round)return err('手番データが不正です');
   const u=next.units.find(v=>v.uid===input.unit&&v.p===seat),engine=onlineSkillEngine(next,roster);
   if(!engine.perform(u,input.choice??{},input.copied===true))return err('この対象にはスキルを発動できません');
  }else{
   next=state;
   next.fx=[];
   if(typeof input.use!=='boolean'||!onlineSkillEngine(next,roster).answerDefeat(input.use,seat))return err('反応を選択できません',409);
  }
  delete next.masters;
  resolveTenNames(next,roster);
  const result=await db.prepare('UPDATE game_rooms SET state=?,rev=rev+1,updated_at=? WHERE code=? AND rev=?').bind(JSON.stringify(next),Date.now(),id,room.rev).run();
  if(!result.meta.changes)return err('手番が更新されています',409);
  return projected(next,room.rev+1);
 }
 // A defense request checkpoints the active player's turn without passing it.
 if(action==='attack'||action==='defense'){
  if(!state)return err('相手がまだ参加していません',409);
  if(state.itemChoice)return err('クレストの選択を待っています',409);
  if(input.rev!==room.rev){if(num(input.rev,0,100000)&&input.rev<room.rev)return projected(state);return err('手番が更新されています',409)}
  if(state.winner!==null)return err('対戦は終了しています',409);
  let next;
  if(action==='attack'){
   if(state.turn!==seat||state.pendingAttack||state.skillDefeatQueue?.length)return err('攻撃を開始できません',409);
   next=cleanState(input.state,roster,seat,state,true);if(!next||next.round!==state.round)return err('攻撃データが不正です');
   const u=next.units.find(u=>u.uid===input.attacker&&u.p===seat),e=next.units.find(u=>u.uid===input.defender&&u.p===1-seat);
   if(!u||!e||Math.abs(u.pos%13-e.pos%13)+Math.abs(Math.floor(u.pos/13)-Math.floor(e.pos/13))!==1||next.attacked.includes(u.uid)||next.players[seat].crest.attack<1||!skillState(next)&&next.players[1-seat].crest.def<1)return err('防御確認が必要な攻撃ではありません');
   if(skillState(next)){
    const engine=onlineSkillEngine(next,roster);
    if(next.players[seat].crest.attack<engine.scale(u))return err('攻撃クレストが足りません');
    if(engine.guardPlan(e,engine.effectiveAttack(u)).max>0)next.pendingAttack={attacker:u.uid,defender:e.uid,p:seat};
    else if(!onlineHit(next,roster,u,e,false))return err('攻撃状態が不正です');
    delete next.masters;
   }else next.pendingAttack={attacker:u.uid,defender:e.uid,p:seat};
  }else{
   const pending=state.pendingAttack,hasCount=Object.hasOwn(input,'crestCount'),selection=hasCount?input.crestCount:input.use;
   if(!pending||pending.p===seat||state.turn!==pending.p||hasCount&&(Object.hasOwn(input,'use')||![84,85,86,87,88,91,93,95].includes(state.skillRules)||!Number.isInteger(selection))||!hasCount&&typeof selection!=='boolean')return err('防御を選択できません',409);
   next=state;
   const u=next.units.find(u=>u.uid===pending.attacker&&u.p===pending.p),e=next.units.find(u=>u.uid===pending.defender&&u.p===seat);
   if(skillState(next)){if(!u||!e||!onlineHit(next,roster,u,e,selection))return err('攻撃状態が不正です');}else{
   const p=next.players[pending.p],q=next.players[seat];
   if(!u||!e||p.crest.attack<1||input.use&&q.crest.def<1)return err('攻撃状態が不正です');
   p.crest.attack--;next.attacked=[...(next.attacked||[]),u.uid];if(input.use)q.crest.def--;
   const dmg=Math.max(0,u.atk-(input.use?e.def:0));e.hp-=dmg;
   const facing=e.pos===u.pos+1?'right':e.pos===u.pos-1?'left':e.pos>u.pos?'front':'back';
   u.facing=facing;const ko=e.hp<=0;if(ko){next.grave??=[];next.grave.push({id:e.id,uid:e.uid,p:e.p});next.units=next.units.filter(v=>v.uid!==e.uid)}
   next.fx=[{kind:'hit',id:u.id,uid:u.uid,p:u.p,from:u.pos,to:e.pos,target:e.id,dmg,ko,facing}];
   delete next.pendingAttack;}
  }
  resolveTenNames(next,roster);
  const result=await db.prepare('UPDATE game_rooms SET state=?,rev=rev+1,updated_at=? WHERE code=? AND rev=?').bind(JSON.stringify(next),Date.now(),id,room.rev).run();
  if(!result.meta.changes)return err('手番が更新されています',409);
  return projected(next,room.rev+1);
 }
 if(action==='turn'){
  if(!state)return err('相手がまだ参加していません',409);
  if(state.itemChoice)return err('クレストの選択を待っています',409);
  if(input.rev!==room.rev){if(num(input.rev,0,100000)&&input.rev<room.rev)return projected(state);return err('手番が更新されています',409)}
  if(state.turn!==seat||state.winner!==null||state.pendingAttack||state.skillDefeatQueue?.length)return err('現在はあなたの手番ではありません',409);
  const next=cleanState(input.state,roster,seat,state);if(!next)return err('手番データが不正です');if(skillState(next)&&next.winner===null){onlineSkillEngine(next,roster).regeneration(next.turn);delete next.masters;}
  resolveTenNames(next,roster);
  const result=await db.prepare('UPDATE game_rooms SET state=?,rev=rev+1,updated_at=? WHERE code=? AND rev=?').bind(JSON.stringify(next),Date.now(),id,room.rev).run();
  if(!result.meta.changes)return err('手番が更新されています',409);
  return projected(next,room.rev+1);
 }
 return err('無効な操作',404);
 }catch(e){console.error('room API failed',e?.message);return err('オンライン接続に失敗しました。時間をおいて再試行してください。',503)}
}
