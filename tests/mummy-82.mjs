import assert from 'node:assert/strict';
import {createSkillEngine} from '../rules/skill-engine.mjs';
const W=13,H=19;
const u=(id,uid,p,x,y,hp=70)=>({id,uid,p,pos:y*W+x,hp,max:70,atk:20,def:10});
let n=0;
for(const r of [undefined,70,80,82])for(const side of [0,1])for(const [x,y] of [[0,0],[6,9],[12,18]])for(const [dx,dy] of [[-2,0],[-1,-1],[1,1],[0,2],[1,0],[2,1],[2,2],[0,3]])for(const p of [0,1]){
 if(x+dx<0||x+dx>=W||y+dy<0||y+dy>=H)continue;
 const a=u(46,1,side,x,y),b=u(1,2,p,x+dx,y+dy);
 const s={units:[a,b],players:[{crest:{}},{crest:{}}],skillRules:r,turn:side};
 const e=()=>createSkillEngine({state:s,ply:0});
 const valid=Math.abs(dx)+Math.abs(dy)<=(r===undefined||r===82?2:1);
 assert.equal(e().effectiveAttack(a),20+(valid?10:0));
 b.hp=0;assert.equal(e().effectiveAttack(a),20);b.hp=70;
 a.skillFrozen=true;assert.equal(e().effectiveAttack(a),20);a.skillFrozen=false;
 a.id=44;a.skillCopy={id:46,until:0};assert.equal(e().effectiveAttack(a),20+(valid?10:0));n++;
}
console.log('PASS',n,'boundary scenarios; enemy/ally, frozen, dead, copy and legacy');
