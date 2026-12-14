const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const base=script.slice(script.indexOf('// GDD dice copy IDs begin'),script.indexOf('const presets='));
const pool=script.slice(script.indexOf('const rareItemWeights='),script.indexOf('const itemVisible='));
const c=vm.createContext({assert});
vm.runInContext(base+pool+`
const known=[[26,'パワーアップ','power'],[27,'キュアボックス','heal20'],[28,'タイムマシーン','time'],[29,'地雷','mine'],[30,'イベントクレスト','event'],[31,'スキルクレスト','skill'],[33,'蘇生の秘宝','revive'],[34,'大災害','disaster'],[35,'ワープホール','warp'],[69,'ダブルアップ','doubleUp']];
assert.deepEqual(JSON.stringify(activeRoster.filter(d=>d.kind==='item').map(d=>[d.id,d.name,d.ability])),JSON.stringify(known));
assert.equal(roster[32].kind,'retired');assert(!isActiveDie(32));
assert.deepEqual(JSON.stringify([...new Set(Array.from({length:1000},(_,i)=>rollRareItem(()=>(i+.5)/1000)))].sort((a,b)=>a-b)),JSON.stringify(known.map(x=>x[0])));
assert.equal(diceFaces(69).length,6);
assert.equal(diceFaces(69).filter(f=>f==='summon').length,3);
assert.equal(roster[69].id,69);assert.equal(roster[69].kind,'item');
`,c);
console.log('10 registered items, preserved numeric slots, retired Gravity, all weighted drops and Double Up die faces passed.');
