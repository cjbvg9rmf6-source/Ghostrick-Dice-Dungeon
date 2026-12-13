import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {skillCatalog,applyCatalog,displaySkillName} from '../rules/skill-catalog.mjs';
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const baseline=vm.runInNewContext(script.slice(script.indexOf('const roster='),script.indexOf('const presets='))+';roster');
const next=applyCatalog(baseline);
assert.equal(Object.keys(skillCatalog).length,31);
for(const d of next){
 if(d.kind==='black'||d.kind==='rare'){
  const {skill}=skillCatalog[d.id];assert.ok(d.ability&&d.effect.includes(' +1'));
  assert.ok(displaySkillName(skill));
  if(skill.trigger!=='passive')assert.ok(skill.type&&Number.isInteger(skill.cost)&&skill.cost>0);
  for(const k of ['id','hp','atk','def','name','baseId'])assert.equal(d[k],baseline[d.id][k]);
 }else assert.deepEqual(d,baseline[d.id]);
}
assert.deepEqual([1,2,3,4].map(l=>next.filter(d=>d.kind==='black'&&d.lv===l).length),[8,7,7,3]);
assert.deepEqual([1,2,3,4].map(l=>next.filter(d=>d.kind==='rare'&&d.lv===l).length),[1,2,1,2]);
assert.equal(skillCatalog[54].skill.type,'move');assert.equal(skillCatalog[54].skill.cost,1);
assert.equal(skillCatalog[63].summon,'magic');
assert.equal(skillCatalog[40].skill.trigger,'defeat');
assert.equal(skillCatalog[67].skill.ongoing.n,10);
assert.equal(skillCatalog[59].skill.type,'trap');
assert.equal(next[62].ability,'move');
console.log('PASS all 31 black/rare profiles, 5 level changes, stable stats and IDs, confirmed skill triggers/costs');
