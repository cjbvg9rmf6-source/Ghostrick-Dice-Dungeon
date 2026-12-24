// Browser adapter for the staged GDD skill rules. Keep room wiring separate until proven.
const absoluteSkillPly=()=>Math.max(0,(S.round-1)*2+(onlineSession?.seat===1?1-S.turn:S.turn));
const skillEngine=()=>{S.masters=masters;return createSkillEngine({state:S,ply:absoluteSkillPly(),width:W,height:H,skillIdFor:id=>roster[id]?.rewardBaseId??id,itemIds:activeRoster.filter(d=>d.kind==='item').map(d=>d.id),pickRandomItem:rollRareItem,onDashLand:collectItem,onItemPlaced:markItemPlacement,onCrestGain:crestGain,onSkillEffect:skillEffectFx,canDamage:canAttackMovement,passesLayer:passesBurrowLayer,onDashMove:(u,from,path)=>moveFx(u,from,path,path.length-1),notify:name=>addLog(name+' 発動！')})};
const currentSkill=id=>skillForRules(roster[id]?.rewardBaseId??id,onlineSession?S.skillRules:undefined);
const canUseSkill=(u,isCopied=false)=>!!u&&skillEngine().choices(u,isCopied).length>0;
function cpuMirrorUseful(caster){
 if(!S.players[caster.p].crest.move)return false;
 return S.units.some(ally=>{
  if(ally===caster||ally.p!==caster.p||ally.hp<=0)return false;
  const after=reachable(ally,caster),before=reachable(ally);
  for(const [end,cost] of after){
   if(cost<(before.get(end)??Infinity)&&after.paths.get(end).slice(1,-1).includes(caster.pos))return true;
  }
  return false;
 });
}
function cpuYetiTarget(u,opts){
 const engine=skillEngine(),nextPly=absoluteSkillPly()+1;
 const enemies=S.units.filter(e=>e.p!==u.p&&e.hp>0);
 const reach=new Map(enemies.map(e=>[e,reachable(e)]));
 let best=null,bestScore=0;
 for(const o of opts){
  const t=S.units.find(v=>v.uid===o.uid);if(!t||t.hp<=0||(t.skillStatus?.yeti??-1)>=nextPly)continue;
  const threat=enemies.map(e=>{
   if(!canAttackMovement(e,t))return 0;
   let adj=dist(e.pos,t.pos)===1;
   if(!adj&&!near(t.pos).some(p=>reach.get(e).has(p)))return 0;
   const power=cpuDamage(e,t);
   return Math.min(30,power)*(adj?1:.6)+(power>=t.hp&&power-30<t.hp?30:0);
  });
  const score=threat.reduce((a,b)=>a+b,0);
  if(score>bestScore){best=o;bestScore=score;}
 }
 return best;
}

function rankSkillChoice(u,k,opts){
 if(k.op==='yeti')return cpuYetiTarget(u,opts);
 if(k.op==='crestExchange'){
  const p=S.players[u.p].crest,allies=S.units.filter(v=>v.p===u.p&&v.hp>0),ready=allies.some(v=>targets(v).length>0&&!S.attacked.includes(v.uid)),need=ready?'attack':'move';
  const wanted=p[need]===0?need:p.attack===0?'attack':p.def===0?'def':null;
  if(!wanted)return null;
  const price=(2+((u.skillStatus?.surcharge??-1)>=absoluteSkillPly()&&(u.skillStatusSince?.surcharge??0)<=absoluteSkillPly()?1:0))*skillEngine().scale(u);
  const reserve={move:3,attack:2,def:1,magic:2,trap:2};
  const chosen=opts.filter(o=>o.to===wanted&&p[o.from]-price>=reserve[o.from]).sort((a,b)=>(p[b.from]-reserve[b.from])-(p[a.from]-reserve[a.from]))[0];
  return chosen??null;
 }
 if(k.op==='mirror')return cpuMirrorUseful(u)?opts[0]:null;
 const engine=skillEngine();
 if(k.op==='roar')return {count:Math.min(opts[0].max,Math.max(1,Math.ceil(Math.max(0,...S.units.filter(v=>v.p!==u.p&&Math.abs(v.pos%W-u.pos%W)<=4&&Math.abs(Math.floor(v.pos/W)-Math.floor(u.pos/W))<=4).map(v=>v.hp))/2)))};
 const target=o=>S.units.find(v=>v.uid===o.uid);
 const score=o=>{
  const t=target(o);
  if(k.op==='sickle')return o.crest==='attack'?6:o.crest==='move'?5:4;
  if(k.op==='charge'||k.op==='rush')return (o.hit!=null?25:0)+dist(u.pos,masters[1-u.p])-dist(o.pos,masters[1-u.p]);
  if(k.op==='chosenItem')return o.id===26?5:o.id===27?4:1;
  if(k.op==='copy'||k.op==='copyFree')return ({damageArmy:8,silence:7,double:6,damage20:5,thread:4,gain:3})[currentSkill(o.id)?.op]??0;
  if(!t)return 0;
  if(o.kind==='heal')return S.skillRules===undefined||[81,83,85,87,88,91,93,95].includes(S.skillRules)?10+Math.min(10,Math.max(0,t.max-t.hp)):Math.min(10,t.max-t.hp);
  if(o.kind==='damage'||k.op.startsWith('damage'))return t.p===u.p?-100:t.hp<=10?20:12;
  if(k.op==='root'||k.op==='surcharge')return engine.effectiveAttack(t)+Math.max(0,12-dist(t.pos,masters[u.p]));
  if(k.op==='ghoul'||k.op==='yeti')return t.hp+engine.effectiveAttack(t)-dist(t.pos,masters[1-u.p]);
  return 0;
 };
 if(k.op==='area'){
  const net=o=>{
   const cells=new Set(engine.areaTiles(u,k,o));
   return S.units.filter(v=>v!==u&&cells.has(v.pos)).reduce((n,v)=>n+(v.p===u.p?-1:1),0);
  };
  const picked=[...opts].sort((a,b)=>net(b)-net(a))[0];
  return net(picked)>0?picked:null;
 }
 const best=[...opts].sort((a,b)=>score(b)-score(a))[0];
 if(k.op.startsWith('damage')&&target(best)?.p===u.p)return null;
 if((k.op==='charge'||k.op==='rush')&&score(best)<=0)return null;
 return best;
}
function useUnitSkill(u,choice,isCopied=false){
 if(!u||!S.units.includes(u)||S.turn!==u.p)return false;
 const engine=skillEngine(), k=isCopied?engine.copied(u):currentSkill(u.id), opts=engine.choices(u,isCopied);
 if(!opts.length)return false;
 const picked=choice??rankSkillChoice(u,k,opts);
 return !!picked&&engine.perform(u,picked,isCopied);
}
function useCpuUnitSkill(u){return useUnitSkill(u,undefined,true)||useUnitSkill(u)}
const currentStats=u=>{const e=skillEngine();return [e.effectiveAttack(u),e.effectiveDefense(u)]};
const statAtk=u=>skillEngine().effectiveAttack(u),statDef=u=>skillEngine().effectiveDefense(u);
const actionCircle=(u,kind)=>skillEngine().scale(u);
function settleSkillDefeats(){
 if(onlineSession)return;
 while(S.skillDefeatQueue?.length){
  const offer=S.skillDefeatQueue[0],isCpu=watching||offer.side===1||playerAuto;
  // Automated play chooses consistently. Manual play always gets a choice.
  const yes=isCpu||confirm('雪女が倒されました。魔法クレスト'+offer.cost+'個で「氷の呪縛」を発動しますか？');
  skillEngine().answerDefeat(yes,offer.side);
 }
}
function skillOptionLabel(o){
 const t=S.units.find(v=>v.uid===o.uid);
 if(t)return t.name;
 if(o.id!==undefined){const d=roster[o.id];return d.name+(d.kind==='item'?'':'：'+displaySkillName(currentSkill(o.id)))}
 if(o.from&&o.to)return names[o.from]+'→'+names[o.to];
 if(o.crest)return names[o.crest];
 if(o.pos!==undefined){const q=xy(o.pos);return q.map(i=>i+1).join(', ') +(o.hit!=null?'・敵に命中':'')}
 return '発動する';
}
let pendingSkillChoice=null,skillPickReceipt=null;
function skillRecipients(u,k,opt){
 if(!u||!k)return [];
 const alive=S.units.filter(v=>v.hp>0);
 if(opt?.uid!=null||opt?.hit!=null)return alive.filter(v=>v.uid===(opt.uid??opt.hit));
 if(k.op==='area'||k.op==='roar'){
  const cells=new Set(skillEngine().areaTiles(u,k,opt));
  return alive.filter(v=>v!==u&&(k.op!=='roar'||v.p!==u.p)&&cells.has(v.pos));
 }
 return [];
}
function clearSkillPickReceipt(){
 skillPickReceipt=null;
 $('board').querySelectorAll?.('.skill-locked-target').forEach(el=>el.remove());
}
function rememberSkillSelection(recipients){
 if(!recipients.length)return;
 const receipt={scope:fxGeneration,until:Date.now()+900,units:recipients.map(v=>({uid:v.uid,pos:v.pos}))};
 skillPickReceipt=receipt;
 setTimeout(()=>{
  if(skillPickReceipt!==receipt)return;
  clearSkillPickReceipt();
 },900);
}
function skillTargetMarker(u,pos,preview){
 const receipt=skillPickReceipt,active=receipt&&receipt.scope===fxGeneration&&receipt.until>Date.now();
 const locked=active&&receipt.units.some(v=>u?v.uid===u.uid:v.pos===pos&&!S.units.some(current=>current.uid===v.uid));
 if(!locked&&(!u||!preview.has(u.uid)))return '';
 return '<span class="skill-monster-target'+(locked?' skill-locked-target':'')+'" role="img" aria-label="効果の対象"></span>';
}
function showSkillOptions(u,isCopied=false){
 const engine=skillEngine(),opts=engine.choices(u,isCopied),k=isCopied?engine.copied(u):currentSkill(u.id);
 if(!opts.length)return;
 clearSkillPickReceipt();
 $('skillChoiceBox').classList.toggle('crest-exchange',k.op==='crestExchange');
 const boardItem=['randomItem','chosenItem'].includes(k.op)&&opts[0].pos!==undefined;
 if(boardItem&&k.op==='randomItem'){beginSkillItemTap(u,isCopied);return}
 if(opts.length===1&&JSON.stringify(opts[0])==='{}'&&k.op!=='area'){humanSkillCommit(u,opts[0],isCopied);return}
 if(!boardItem&&opts.every(o=>o.uid!=null||Number.isInteger(o.pos))){
  const directUnit=opts.every(o=>o.uid!=null);
  pendingSkillChoice={uid:u.uid,isCopied,boardTarget:true,directUnit,picked:null};
  $('skillChoiceInputs').hidden=true;
  $('skillChoiceConfirm').textContent='発動';
  $('skillChoiceConfirm').hidden=directUnit;
  $('skillPlaceHint').hidden=false;
  $('skillChoiceBox').hidden=false;
  render();return;
 }
 const displayOpts=boardItem?[...new Set(opts.map(o=>o.id))].map(id=>({id})):opts;
 pendingSkillChoice={uid:u.uid,isCopied,opts:displayOpts,roar:k.op==='roar',boardItem,fixedArea:['area','roar'].includes(k.op)};
 $('skillChoiceInputs').hidden=false;
 $('skillChoiceConfirm').hidden=false;
 $('skillChoiceConfirm').textContent=boardItem?'設置マスを選ぶ':'発動';
 $('skillPlaceHint').hidden=true;
 const select=$('skillChoiceList');
 if(k.op==='crestExchange')select.setAttribute('aria-label','クレスト交換');else select.removeAttribute('aria-label');
 select.innerHTML=k.op==='roar'?'':displayOpts.map((o,i)=>'<option value="'+i+'">'+skillOptionLabel(o)+'</option>').join('');
 select.hidden=k.op==='roar';
 const number=$('skillTrapAmount');number.hidden=k.op!=='roar';
 if(!number.hidden){number.min=opts[0].min;number.max=opts[0].max;number.value=number.min}
 $('skillChoiceBox').hidden=false;
 if(pendingSkillChoice.fixedArea){
  $('skillChoiceInputs').hidden=k.op==='area';
  $('skillPlaceHint').hidden=false;
  $('skillPlaceHint').textContent='光っているマスが効果範囲です';
  render();
 }
}
function beginSkillItemTap(u,isCopied,id){
 pendingSkillChoice={uid:u.uid,isCopied,boardTap:true,id};
 $('skillChoiceInputs').hidden=true;
 $('skillChoiceConfirm').hidden=true;
 $('skillPlaceHint').textContent=id===undefined?'光るマスをタップしてアイテムを設置':roster[id].name+'：光るマスをタップして設置';
 $('skillPlaceHint').hidden=false;
 $('skillChoiceBox').hidden=false;
 render();
}
function skillItemTapChoices(u){
 const chosen=pendingSkillChoice;
 return chosen?.boardTap&&u?.uid===chosen.uid&&u.p===0
  ?skillEngine().choices(u,chosen.isCopied).filter(o=>o.id===chosen.id&&Number.isInteger(o.pos)):[];
}
function handleSkillItemTap(i){
 const chosen=pendingSkillChoice;
 if(!chosen?.boardTap)return false;
 if(onlineBusy)return true;
 const u=S.units.find(v=>v.uid===chosen.uid),opt=skillItemTapChoices(u).find(o=>o.pos===i);
 if(opt)humanSkillCommit(u,opt,chosen.isCopied);
 return true;
}
function skillBoardTargets(u){
 const pick=pendingSkillChoice;
 if(!pick?.boardTarget||!u||u.uid!==pick.uid||u.p!==0)return new Map();
 return new Map(skillEngine().choices(u,pick.isCopied).map(o=>[S.units.find(v=>v.uid===(o.uid??o.hit))?.pos??o.pos,o]));
}
function pendingSkillPreview(u,targets){
 const pick=pendingSkillChoice;
 if((!pick?.boardTarget&&!pick?.fixedArea)||!u||u.uid!==pick.uid||u.p!==0)return {tiles:[],recipients:[]};
 const e=skillEngine(),k=pick.isCopied?e.copied(u):currentSkill(u.id);
 const opt=pick.boardTarget?[...(targets??skillBoardTargets(u)).values()].find(o=>skillPickKey(o)===pick.picked):pick.opts[0];
 if(pick.boardTarget&&!opt)return {tiles:[],recipients:[]};
 return {tiles:e.areaTiles(u,k,opt),recipients:skillRecipients(u,k,opt)};
}
const pendingSkillAreaTiles=u=>pendingSkillPreview(u).tiles;
function skillPickKey(opt){return opt?JSON.stringify([opt.uid,opt.kind,opt.pos,opt.hit]):null}
function canCommitHumanSkill(u){
 return !!u&&u.p===0&&u.uid===S.selected&&S.phase==='action'&&S.turn===0&&!onlineBusy&&!onlineSkillSending&&!defenseBlocked()&&!fxBusy();
}
function handleSkillBoardTarget(i){
 const pick=pendingSkillChoice;
 if(!pick?.boardTarget)return !!pick?.fixedArea;
 const u=S.units.find(v=>v.uid===pick.uid);
 if(!canCommitHumanSkill(u))return true;
 const opt=skillBoardTargets(u).get(i);
 if(opt){
  const key=skillPickKey(opt);
  if(pick.directUnit||pick.picked===key)humanSkillCommit(u,opt,pick.isCopied);
  else {pick.picked=key;render()}
 }
 return true;
}
function closeSkillOptions(){pendingSkillChoice=null;$('skillChoiceBox').hidden=true;$('skillChoiceBox').classList.remove('crest-exchange')}
$('skillChoiceCancel').onclick=()=>{const redraw=pendingSkillChoice?.boardTap||pendingSkillChoice?.boardTarget||pendingSkillChoice?.fixedArea;closeSkillOptions();if(redraw)render()};
$('skillChoiceConfirm').onclick=()=>{
 const chosen=pendingSkillChoice;if(!chosen)return;
 const u=S.units.find(v=>v.uid===chosen.uid);
 if(!canCommitHumanSkill(u))return;
 if(chosen.boardTarget){
  if(chosen.directUnit)return;
  const opt=[...skillBoardTargets(u).values()].find(o=>skillPickKey(o)===chosen.picked);
  if(opt)humanSkillCommit(u,opt,chosen.isCopied);
  return;
 }
 const opt=chosen.roar?{count:Number($('skillTrapAmount').value)}:chosen.opts[Number($('skillChoiceList').value)];
 if(opt&&u){if(chosen.boardItem)beginSkillItemTap(u,chosen.isCopied,opt.id);else humanSkillCommit(u,opt,chosen.isCopied)}
};
$('unitCopiedSkill').onclick=()=>{const u=S.units.find(v=>v.uid===S.selected&&v.p===0);if(u&&S.phase==='action'&&!defenseBlocked()&&!fxBusy())showSkillOptions(u,true)};
function renderSkillButtons(sel,a){
 const k=sel?.p===0?currentSkill(sel.id):null;
 const copied=sel?.p===0?skillEngine().copied(sel):null;
 const btn=$('unitSkill'),cpy=$('unitCopiedSkill'),targeting=(pendingSkillChoice?.boardTap||pendingSkillChoice?.boardTarget||pendingSkillChoice?.fixedArea)&&pendingSkillChoice.uid===sel?.uid;
 btn.hidden=!a||k?.trigger!=='action';btn.disabled=targeting||onlineSkillSending||btn.hidden||!canUseSkill(sel)||defenseBlocked()||fxBusy();
 if(k?.trigger==='action'){const label=k.op==='crestExchange'?'交換':displaySkillName(k);btn.title=label;btn.innerHTML='<span class="skill-action-name">'+label+'</span><span class="skill-action-short">固有効果</span><span class="skill-action-cost">'+skillCostBadge(sel,k,false,true)+'</span>'}else btn.textContent='固有効果';
 const mine=sel?.p===0?skillEngine().itemLockPos(sel):-1;
 const lock=$('skillItemLock');lock.hidden=mine<0||!a;
 cpy.hidden=!a||copied?.trigger!=='action';cpy.disabled=targeting||onlineSkillSending||cpy.hidden||!canUseSkill(sel,true)||defenseBlocked()||fxBusy();
 if(copied){cpy.title='コピー：'+displaySkillName(copied);cpy.innerHTML='<span class="skill-action-name">コピー：'+displaySkillName(copied)+'</span><span class="skill-action-short">コピー効果</span><span class="skill-action-cost">'+skillCostBadge(sel,copied,true,true)+'</span>'}else cpy.textContent='コピー効果';
 if(!a||pendingSkillChoice?.uid!==sel?.uid||pendingSkillChoice?.boardTap&&!skillItemTapChoices(sel).length||pendingSkillChoice?.boardTarget&&!skillBoardTargets(sel).size)closeSkillOptions();
 const pick=pendingSkillChoice;
 if(pick?.boardTarget){
  const entry=[...skillBoardTargets(sel)].find(([,o])=>skillPickKey(o)===pick.picked);
  $('skillChoiceConfirm').disabled=!entry||onlineBusy||defenseBlocked()||fxBusy();
  const op=(pick.isCopied?copied:k)?.op;
  $('skillPlaceHint').textContent=pick.directUnit?'光るモンスターをタップすると発動':entry?'同じマスをもう一度タップすると発動':op==='area'?'斜めの金枠をタップして2×2を選択':'光るマスをタップして範囲を確認';
 }else $('skillChoiceConfirm').disabled=false;
}
const effectText=d=>{
 const k=currentSkill(d.id);if(!k)return d.effect;
 const cost=k.op==='crestExchange'?'同種2個':k.type?names[k.type]+k.cost:'';
 const phase=k.trigger==='passive'?'永続':k.trigger==='defeat'?'撃破された時':k.trigger==='defense'?'通常攻撃を受ける時':k.trigger==='reaction'?'相手の効果発動時':'行動中';
 return [d.effect,phase+'：'+displaySkillName(k)+(cost?'［'+cost+'］':'')+'（'+k.desc+'）',k.ongoing?'永続：'+k.ongoing.desc:'',d.kind==='rare'?'特殊マス：ランダムアイテム':''].filter(Boolean).join(' ／ ');
};
// Server owns new online effects; client submits target choice, not effect deltas.
let onlineSkillSending=false,onlineSkillWait=false;
const myDefeatChoice=()=>onlineSession&&S.skillDefeatQueue?.[0]?.side===0;
function renderSkillReaction(){
 const yes=$('skillReactionYes'),no=$('skillReactionNo'),box=$('skillReactionBox'),offer=myDefeatChoice()?S.skillDefeatQueue[0]:null;
 box.hidden=!offer;yes.disabled=no.disabled=onlineSkillSending;
 if(offer)$('skillReactionText').textContent='雪女が倒されました。魔法クレスト'+offer.cost+'個で「氷の呪縛」を発動しますか？';
}
async function onlineSkillRequest(u,choice,isCopied){
 if(!onlineSession||onlineBusy||onlineSkillSending||S.turn!==0)return false;
 onlineSkillSending=true;onlineBusy=true;
 const stamp=onlineEpoch,session=onlineSession,canonical={...choice};
 if(choice.pos!==undefined&&session.seat===1)canonical.pos=N-1-choice.pos;
 delete canonical.path;
 try{
  const reply=await roomApi('skill',{code:session.code,token:session.token,rev:session.rev,state:roomSnapshot(true),unit:u.uid,choice:canonical,copied:isCopied});
  if(stamp!==onlineEpoch)return false;
  onlineSkillWait=true;closeSkillOptions();receiveRoom(reply);return true;
 }catch(e){if(stamp===onlineEpoch)$('hint').textContent=e.message;return false}
 finally{if(stamp===onlineEpoch){onlineSkillSending=false;onlineBusy=false;renderSkillReaction();renderSkillButtons(S.units.find(v=>v.uid===S.selected),S.phase==='action'&&S.turn===0);}}
}
async function onlineSkillReaction(use){
 if(!myDefeatChoice()||onlineSkillSending||onlineBusy)return;
 onlineSkillSending=true;onlineBusy=true;renderSkillReaction();
 const stamp=onlineEpoch,session=onlineSession;
 try{
  const reply=await roomApi('skill-reaction',{code:session.code,token:session.token,rev:session.rev,use});
  if(stamp===onlineEpoch)receiveRoom(reply)
 }catch(e){if(stamp===onlineEpoch)$('skillReactionText').textContent=e.message}
 finally{if(stamp===onlineEpoch){onlineSkillSending=false;onlineBusy=false;renderSkillReaction()}}
}
$('skillReactionYes').onclick=()=>onlineSkillReaction(true);
$('skillReactionNo').onclick=()=>onlineSkillReaction(false);
function humanSkillCommit(u,opt,copied){
 const k=copied?skillEngine().copied(u):currentSkill(u.id);
 const recipients=skillRecipients(u,k,opt);
 if(onlineSession){
  rememberSkillSelection(recipients);
  void onlineSkillRequest(u,opt,copied);
  if(recipients.length)render();
  return;
 }
 if(useUnitSkill(u,opt,copied)){
  rememberSkillSelection(recipients);closeSkillOptions();settleSkillDefeats();render();
 }
}
