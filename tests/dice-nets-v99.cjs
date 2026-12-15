const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict');
const els={};
const document={getElementById(id){return els[id]??={attributes:{},setAttribute(k,v){this.attributes[k]=v},classList:{toggle(){}}}}};
const c=vm.createContext({document,console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,a});
const s=fs.readFileSync('dist/index.html','utf8');
vm.runInContext(s.match(/<script>([\s\S]*?)<\/script>/)[1],c);
vm.runInContext(`
a.equal(shapeChoices.length,11);
for(const side of [0,1]){
 reset();
 for(const id of shapeChoices)for(const flip of [false,true]){
   const s=flip?mirrorShape(id):id;
   a.equal(shapeChoiceId(s),id);a.equal(mirrorShape(mirrorShape(s)),s);
   const v=candidates(side).find(v=>v.s===s);
   a.ok(v,'no initial placement: '+[side,id,flip]);a.ok(valid(v.c,side));
 }
}
reset();matchRules={doubleDice:false,tripleCrest:false};
const random=Math.random;Math.random=()=>0;doRoll();Math.random=random;
a.equal(S.phase,'summon');
a.equal(($('shapes').innerHTML.match(/class="shape-choice/g)||[]).length,11);
for(const id of shapeChoices){
 chooseShape(id);a.equal(shapeNumber(S.shape),shapeChoices.indexOf(id)+1);
 $('rotate').onclick();a.equal(S.rotation,1);
 S.tapAnchor=S.anchor;
 $('mirrorShape').onclick();
 a.equal(S.tapAnchor,null);a.equal(S.rotation,1);a.equal(S.shape,mirrorShape(id));a.equal($('mirrorShape').attributes['aria-pressed'],'true');
 a.deepEqual(Array.from(shapes[S.shape],p=>p.join(',')),Array.from(shapes[id],([x,y])=>[-x,y].join(',')));
 $('mirrorShape').onclick();a.equal(S.shape,id);a.equal($('mirrorShape').attributes['aria-pressed'],'false');
}
`,c);
console.log('PASS: 11 separate menu choices, 44 initial placements, mirror state, rotation and tap-reset');
