(() => {
  'use strict';
  const dictionaries = Object.freeze(__GDD_PAIRS__);
  const supported=['ja','en','zh-CN'];
  const origin = new WeakMap(), attributes = new WeakMap();
  const key='ghostrick-gdd-locale-v1';
  const raw = new URLSearchParams(location.search).get('lang');
  const normalize=x=>x==='zh'? 'zh-CN':supported.includes(x)?x:null;
  let lang=normalize(raw);
  if(!lang){try{lang=normalize(localStorage.getItem(key));}catch{}}
  lang ||= 'ja';
  const rulesCache=Object.create(null);
  const extras={"効果の対象": ["Selected effect target", "选中的效果目标"],"光るモンスターをタップすると発動": ["Tap a highlighted monster to activate", "点击高亮怪兽发动效果"], "同じマスをもう一度タップすると発動": ["Tap the same tile again to activate", "再次点击同一格发动效果"], "光るマスをタップして範囲を確認": ["Tap a highlighted tile to preview the area", "点击高亮格查看效果范围"], "タップで効果発動": ["Tap to activate the effect", "点击发动效果"], "再タップで効果発動": ["Tap again to activate the effect", "再次点击发动效果"], "斜めの金枠をタップして2×2を選択": ["Tap a gold corner to select a 2×2 area", "点击金色对角格选择2×2范围"], "光っている4マスが効果範囲です": ["The four highlighted tiles are in range", "高亮的四格为效果范围"], "光っているマスが効果範囲です": ["Highlighted tiles are in range", "高亮格为效果范围"], "効果範囲": ["Effect range", "效果范围"], "効果の選択候補": ["Effect target option", "可选效果目标"],
   'HOW TO PLAY':['How to Play','玩法说明'],'GAME MODE':['Game Mode','游戏模式'],
   'COLLECTION':['Collection','收藏'],'CPU LEVEL':['CPU Difficulty','电脑难度'],
   'ONLINE ROOM':['Online Room','在线房间'],'SPECTATOR MODE':['Spectator Mode','观战模式'],
   'DICE ROLL':['Dice Roll','掷骰'],'DEFENSE DECISION':['Defense Decision','防御选择'],
   'STEP 2 / 3 · DECK':['STEP 2 / 3 · DECK','第 2 / 3 步 · 卡组'],
   'GHOSTRICK DICE':['Ghostrick Dice','鬼计骰子'],
   'DICE TACTICS':['Dice tactics','骰子战术'],
   'CPU A · 青':['CPU A · Blue','电脑 A · 蓝方'],'CPU B · 赤':['CPU B · Red','电脑 B · 红方'],
   'PLAYER':['PLAYER' ,'玩家'],'OPPONENT':['OPPONENT','对手'],'GHOSTRICK DICE DUNGEON':['GHOSTRICK DICE DUNGEON','GHOSTRICK DICE DUNGEON'],
   'STEP 1 / 3':['STEP 1 / 3','第 1 / 3 步'],'STEP 2 / 3':['STEP 2 / 3','第 2 / 3 步'],'STEP 3 / 3':['STEP 3 / 3','第 3 / 3 步']
  };
  const dynamic = [
   [/^残りロール ([0-9]+)\/([0-9]+) · 召喚 (0|1)\/1 · トリプル (ON|OFF)$/, (a,b,c,d)=>`Rolls ${a}/${b} · Summon ${c}/1 · Triple ${d}`, (a,b,c,d)=>`掷骰 ${a}/${b} · 召唤 ${c}/1 · 三重${d==='ON'?'开':'关'}`],
   [/^所持 (\d+) 個$/,n=>`Owned: ${n}`,n=>`持有 ${n} 枚`],
   [/^TURN (\d+) · (.+)$/, (n,k)=>`Turn ${n} · ${translate(k,'en')}`, (n,k)=>`第 ${n} 回合 · ${translate(k,'zh-CN')}`],
   [/^選択中の(\d+)個を振る。変更する場合はダイスをタップ。$/,n=>`Roll the ${n} selected dice. Tap a die to change it.`,n=>`投掷选中的${n}枚骰子。点击骰子可更换。`],
   [/^(\d+)個のダイスを振っています…$/,n=>`Rolling ${n} dice…`,n=>`正在掷${n}枚骰子…`],
   [/^あと\s*(\d+)\s*個選択$/,n=>`Choose ${n} more`,n=>`还需选择${n}枚`],
   [/^編成\s*(\d+)\s*\/\s*15$/,n=>`Deck: ${n} / 15`,n=>`已选：${n} / 15`],
   [/^残りロール\s*(\d+)\s*\/\s*(\d+)\s*回 · 召喚 (1\/1 済|0\/1) · トリプル (ON|OFF)$/, (a,b,c,d)=>`Rolls: ${a}/${b} · Summon: ${c.startsWith('1')?'Used':'Available'} · Triple: ${d}`, (a,b,c,d)=>`剩余掷骰：${a}/${b} · 召唤：${c.startsWith('1')?'已用':'可用'} · 三重：${d==='ON'?'开':'关'}`],
   [/^\s*(\d+)種類から選択。金色の面がユニットの召喚位置です。選択後、盤面で回転・位置調整できます。$/,n=>`Choose from ${n} layouts. The golden face marks the summoning tile. Rotate or reposition on the board.`,n=>`从${n}种展开图中选择。金色面为召唤位置。选定后可在棋盘上旋转和调整位置。`]
  ];
  function translate(source,l=lang){
   if(l==='ja'||typeof source!=='string'||!source.trim())return source;
   const index=l==='en'?0:1, clean=source.trim();
   const exact=dictionaries[clean]?.[index]??extras[clean]?.[index];
   if(exact!=null)return source.replace(clean,()=>exact.trim());
   for(const [pattern,english,chinese] of dynamic){
    const m=clean.match(pattern);
    if(m)return source.replace(clean,()=>[english,chinese][index](...m.slice(1)));
   }
   if(!/[\u3040-\u30ff\u3400-\u9fff]/.test(source))return source;
   if(!rulesCache.re){const esc=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');rulesCache.re=new RegExp(Object.keys(dictionaries).filter(s=>s.length>1).sort((a,b)=>b.length-a.length).map(esc).join('|'),'g')}
   return source.replace(rulesCache.re,match=>dictionaries[match][index]).replace(/ {2,}/g,' ');
  }
  const short={
   'ラン':['Ln','灯'],'スペ':['Sp','幽'],'フロ':['Jf','霜'],'マリ':['Ma','玛'],'雪女':['Yu','雪'],
   '魔女':['Wi','魔'],'猫娘':['Ne','猫'],'人形':['Do','偶'],'妖狐':['Fo','狐'],'キョ':['Ji','跳'],
   'マミ':['Mu','尸'],'グル':['Gh','食'],'シュ':['St','怪'],'アル':['Al','阿'],'駄天':['An','惰'],
   'スケ':['Sk','骷'],'狼男':['We','狼'],'イエ':['Ye','雪人'],'デュ':['Du','骑'],'サキ':['So','梦'],
   '妖精':['Fa','妖'],'リチ':['Li','巫'],'セイ':['Si','塞'],'マス':['Mx','尊'],'スパ':['Sy','斯']
  };
  const tag=document.createElement('label');tag.id='gdd-locale';
  const select=document.createElement('select');select.setAttribute('aria-label','Language / 言語 / 语言');
  for(const [code,label] of [['ja','日本語'],['en','English'],['zh-CN','简体中文']]){
   const opt=document.createElement('option'); opt.value=code; opt.textContent=label;select.append(opt);
  }
  select.value=lang;tag.append(select);document.getElementById('setup').prepend(tag);
  window.GDDTranslateRewardName=name=>translate(name);
  const translatedAttributes=['title','aria-label','placeholder','alt'];
  function setText(node){
   const parent=node.parentElement;
   if(!parent||parent.closest('.gdd-overlay, #gdd-locale, script, style, textarea,[contenteditable]'))return;
   let v=origin.get(node);
   if(!v&&lang==='ja')return;
   if(!v||node.nodeValue!==v.display){v={value:node.nodeValue,display:node.nodeValue};origin.set(node,v)}
   const plate=parent.classList.contains('unit-nameplate')&&lang!=='ja'&&short[v.value]?.[lang==='en'?0:1];
   const next=plate||translate(v.value);
   if(node.nodeValue!==next){v.display=next;node.nodeValue=next}
  }
  function setAttributes(el){
   if(el.closest('.gdd-overlay, #gdd-locale, script, style,[contenteditable]'))return;
   let states=attributes.get(el);
   if(!states&&lang==='ja')return;
   if(!states){states={};attributes.set(el,states)}
   for(const attr of translatedAttributes){
    if(!el.hasAttribute(attr)){delete states[attr];continue}
    let v=states[attr],val=el.getAttribute(attr);
    if(!v||v.display!==val)v=states[attr]={value:val,display:val};
    const next=translate(v.value);
    if(val!==next){v.display=next;el.setAttribute(attr,next)}
   }
  }
  function walk(node) {
   if(node.nodeType===3){setText(node);return}
   if(node.nodeType!==1||node.matches('#gdd-locale,script,style,textarea,[contenteditable]'))return;
   setAttributes(node);
   for(const c of node.childNodes)walk(c);
  }
  function refresh(){document.documentElement.lang=lang;walk(document.head);walk(document.body)}
  const obs=new MutationObserver(list=>{
   for(const m of list){
    if(m.type==='attributes'){setAttributes(m.target);continue}
    if(m.type==='characterData'){setText(m.target);continue}
    for(const node of m.addedNodes)walk(node);
   }
  });
  refresh();obs.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:translatedAttributes});
  select.addEventListener('change',()=>{
   lang=normalize(select.value)||'ja';
   try{localStorage.setItem(key,lang)}catch{}
   try{const u=new URL(location.href);u.searchParams.delete('lang');history.replaceState(history.state,'',u.href)}catch{}
   refresh();
  });
  if(typeof window.confirm==='function'){const native=window.confirm.bind(window);window.confirm=msg=>native(translate(msg))}
})();
