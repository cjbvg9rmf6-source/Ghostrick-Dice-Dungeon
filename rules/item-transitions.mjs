// Prototype for the server boundary. Never pass its internal state into a room response.
// Call landed only after the server has accepted and applied a legal movement.
const Width=13, Count=247, Masters=[6,240], Retired=32;
const ids=new Set([26,27,28,29,30,31,33,34,35,69]);
const choices={30:['move','trap'],31:['magic','attack']};
const validSide=s=>s===0||s===1;
const cell=n=>Number.isInteger(n)&&n>=0&&n<Count;
const xy=n=>[n%Width,Math.floor(n/Width)];
const taxi=(a,b)=>{const [x,y]=xy(a),[p,q]=xy(b);return Math.abs(x-p)+Math.abs(y-q)};
const neighbors=n=>[n-1,n+1,n-Width,n+Width].filter(i=>cell(i)&&taxi(n,i)===1);
const free=(state,n)=>cell(n)&&state.board[n]>=0&&!Masters.includes(n)&&!state.units.some(u=>u.pos===n);
export function putItem(state,n,id,side,skillOwner=null){
 if(!free(state,n)||!ids.has(id)||!validSide(side)||state.items[n]!=null)return false;
 if(skillOwner!==null&&!state.units.some(u=>u.uid===skillOwner&&u.p===side))return false;
 state.items[n]={id,side,revealed:false,skillOwner};return true;
}
export function projectItems(state,authenticatedSide=null){
 // No skill owner, item type, color, weight, or private choice on a covered response.
 return {
  items:state.items.map(item=>{
   if(!item||!ids.has(item.id))return null;
   return item.revealed||(validSide(authenticatedSide)&&item.side===authenticatedSide)
    ?{id:item.id, revealed:!!item.revealed}
    :{covered:true};
  }),
  itemEvent:state.itemEvent?structuredClone(state.itemEvent):null,
  itemChoice:state.itemChoice&&validSide(authenticatedSide)&&state.itemChoice.side===authenticatedSide
    ?{options:[...choices[state.itemChoice.id]]}:null
 };
}
export function clearOldGravity(state){
 let count=0;
 for(let i=0;i<Count;i++)if(state.items[i]===Retired||state.items[i]?.id===Retired){
  state.items[i]=null;if(state.skillItemOwners)state.skillItemOwners[i]=null;count++;
 }
 return count;
}
export function grantCrest(state,side,key,amount){
 const p=state.players[side];
 const boost=state.turn===side&&p.doubleItemRounds?.includes(state.round);
 const n=amount*(boost?2:1);p.crest[key]=(p.crest[key]??0)+n;return n;
}
function notice(state,id,u,status,detail={}){
 state.itemEvent={id, side:u.p, uid:u.uid,status,serial:state.itemSerial=(state.itemSerial??0)+1,...detail};
 return state.itemEvent;
}
const clear=(s,i)=>{s.items[i]=null;if(s.skillItemOwners)s.skillItemOwners[i]=null};
export function resolveItemChoice(state,side,key){
 const p=state.itemChoice;
 if(!p||p.side!==side||state.turn!==side||state.winner!=null||p.round!==state.round||!choices[p.id].includes(key))return false;
 const amount=grantCrest(state,side,key,3);
 state.itemChoice=null;
 return notice(state,p.id,{p:side,uid:p.uid},'picked',{crest:key,amount});
}
export function landed(state,{uid,from},getRoster){
 if(state.itemChoice||state.winner!=null)return false;
 const u=state.units.find(x=>x.uid===uid&&x.p===state.turn);
 if(!u)return false;
 const n=u.pos,item=state.items[n],id=item?.id;
 if(!ids.has(id))return false;
 item.revealed=true;
 if(id===35){
  const dest=state.items.flatMap((v,i)=>v?.id===35&&i!==n&&free(state,i)?[i]:[])
   .sort((a,b)=>taxi(a,Masters[u.p])-taxi(b,Masters[u.p])||a-b)[0];
  if(dest===undefined)return notice(state,id,u,'no-destination');
  u.pos=dest;state.items[dest].revealed=true;
  return notice(state,id,u,'warped',{from:n,to:dest});
 }
 if(id===33){
  const dead=state.grave.filter(x=>x.p===u.p).at(-1);
  const pos=neighbors(n).find(i=>free(state,i)&&state.items[i]==null);
  const d=dead&&getRoster?.(dead.id);
  if(!dead||!d||pos===undefined)return notice(state,id,u,'no-revival');
  state.grave=state.grave.filter(x=>x.uid!==dead.uid);state.units.push({...d,...dead,pos,max:d.hp,facing:u.p===0?'back':'front'});
  clear(state,n);return notice(state,id,u,'revived',{target:dead.uid,to:pos});
 }
 clear(state,n);
 if(choices[id]){
  state.itemChoice={id,uid,side:u.p,round:state.round};
  return notice(state,id,u,'choosing');
 }
 if(id===26){u.atk+=20;return notice(state,id,u,'power',{amount:20})}
 if(id===27){const old=u.hp;u.hp=state.skillRules===undefined||[81,83,85,87,88,91,93,95].includes(state.skillRules)?u.hp+20:Math.min(u.max,u.hp+20);return notice(state,id,u,'healed',{amount:u.hp-old})}
 if(id===28){if(from!==n&&free(state,from)){u.pos=from;return notice(state,id,u,'rewound',{from:n,to:from})}return notice(state,id,u,'no-return')}
 const damage=v=>{v.hp-=20;if(v.hp<=0){state.grave.push({p:v.p,id:v.id,uid:v.uid});state.units=state.units.filter(x=>x.uid!==v.uid)}};
 if(id===29){damage(u);return notice(state,id,u,'damage',{amount:20})}
 if(id===34){
  const [x,y]=xy(n),affected=state.units.filter(v=>{const [a,b]=xy(v.pos);return Math.abs(a-x)<=4&&Math.abs(b-y)<=4});
  affected.forEach(damage);return notice(state,id,u,'area',{amount:20,affected:affected.map(v=>v.uid)});
 }
 if(id===69){const p=state.players[u.p];p.doubleItemRounds=[...new Set([...(p.doubleItemRounds??[]).filter(r=>r>=state.round),state.round+1])];return notice(state,id,u,'scheduled',{round:state.round+1})}
 return false;
}
