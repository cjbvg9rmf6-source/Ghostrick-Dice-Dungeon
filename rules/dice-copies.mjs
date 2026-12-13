// Legacy and face-variant profile IDs stay unchanged. Only equip slots 2..15
// need virtual IDs: they consistently represent one extra copy of that profile.
const copyIdOffset=65536,copyIdStride=16,copySlotLimit=15;
function dieCopyId(profileId,slot){return copyIdOffset+profileId*copyIdStride+slot;}
export function withDieCopies(catalog){
 const memo=new Map();
 return new Proxy(catalog,{get(target,key,receiver){
  if(typeof key!=='string'||!/^[1-9][0-9]*$/.test(key))return Reflect.get(target,key,receiver);
  const id=Number(key);
  if(!Number.isSafeInteger(id)||id<copyIdOffset)return Reflect.get(target,key,receiver);
  const offset=id-copyIdOffset,profile=Math.floor(offset/copyIdStride),slot=offset%copyIdStride;
  if(slot<1||slot>=copySlotLimit)return undefined;
  const die=target[profile];
  if(!die||!['normal','black','rare'].includes(die.kind))return undefined;
  if(!memo.has(id))memo.set(id,Object.freeze({...die,id,baseId:die.baseId??profile,rewardBaseId:die.rewardBaseId??profile,rewardCopyOf:profile,rewardCopySlot:slot}));
  return memo.get(id);
 }});
}
