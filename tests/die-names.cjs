const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2],'utf8');const nodes={};
const ctx=vm.createContext({document:{getElementById:id=>nodes[id]??={classList:{toggle(){}},checked:true}},assert,console,setTimeout:()=>1,clearTimeout(){},confirm:()=>true});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
vm.runInContext(`
reset(); renderDeck(); renderCollection();render();
const id=0,d=roster[id],prefix=d.symbol+' · '+d.name;
for(const view of ['deckGrid','collectionGrid','selectedDice','pool','diceSlots']){
 assert.ok($(view).innerHTML.includes(d.name),view+' missing name');
 assert.ok(!$(view).innerHTML.includes(prefix),view+' leaked prefix');
 assert.ok($(view).innerHTML.includes('face-strip'),view+' missing crests');
}
assert.ok(slotHTML([id,37,62]).includes(roster[62].name));
assert.ok(!$('selectedDice').innerHTML.includes('>'+d.symbol+'</strong>'));
assert.ok(!$('pool').innerHTML.includes('>'+d.symbol+'</strong>'));
S.phase='over';rewardGranted=id;rewardEligible=true;rewardPackState='seen';
renderReward();assert.ok($('rewardPanel').innerHTML.includes(d.name));assert.ok(!$('rewardPanel').innerHTML.includes(prefix));
assert.ok($('rewardPanel').innerHTML.includes('face-strip'));
`,ctx);
console.log('PASS: deck, collection, pool, selected dice, swap and reward show names without glyph prefixes; crest strips retained.');
