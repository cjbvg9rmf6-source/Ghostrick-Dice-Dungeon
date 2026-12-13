import {readFileSync,writeFileSync} from 'node:fs';
const url=path=>new URL('../'+path,import.meta.url);
const file=url('dist/index.html');
const asset=name=>readFileSync(url('assets/models/specter-motion/'+name+'.webp')).toString('base64');
const directions=['front','right','left','back'];
const selector='.directional-art[data-model="1"]';
const variants=(rotated=false)=>directions.map((f,i)=>{
 const landing=rotated?[2,0,3,1][i]:i;
 return `${selector}[data-pose="${f}"],${selector}[data-pose="${f}-attack"]{--specter-x:${landing/3*100}%}`;
}).join('\n');
const portrait=(name,i)=>`${name} ${selector}[data-pose="${directions[i]}"],${name} ${selector}[data-pose="${directions[i]}-attack"]{--specter-x:${i/3*100}%}`;
const css=`/* Specter complete sprites: rest / idle-rise / glide / attack. */
.model-art[data-model="1"]:not(.directional-art){background-image:url(data:image/webp;base64,${asset('front')});background-size:100% 100%;background-position:center}
${selector}{background-image:url(data:image/webp;base64,${asset('atlas')});background-size:400% 400%;background-position:var(--specter-x,0%) 0}
${variants()}
#collectionGrid .collection-portrait ${selector}{background-position:var(--specter-x,0%) 0}
${selector}[data-pose$="-attack"]{background-position-y:100%}
.fx-route~.fx-actor ${selector}{background-position-y:0}
@keyframes specterGentleFloat{0%,100%{translate:0 0}50%{translate:0 -1px}}
@keyframes specterSingleStrike{0%{background-position-y:0}21%{background-position-y:100%}69%,100%{background-position-y:0}}
@keyframes specterDuelNudge{0%,100%{translate:0 0}34%{translate:8% -1px}69%{translate:0 0}}
.fx-duel[data-motion="float"] .fx-duel-attacker .fx-duel-sprite:has(>${selector}){animation:none}
@media(prefers-reduced-motion:no-preference){
.model-unit ${selector}:not([data-pose$="-attack"]),#collectionGrid .collection-portrait ${selector}{animation:specterGentleFloat 1.8s ease-in-out infinite}
.fx-duel[data-motion="float"] .fx-duel-attacker .fx-duel-sprite:has(>${selector}){animation:specterDuelNudge var(--dur,780ms) ease-in-out both}
.fx-duel-sprite ${selector}[data-pose$="-attack"]{animation:specterSingleStrike var(--dur,780ms) steps(1,end) both}
}
@media(max-height:580px) and (orientation:landscape){
${variants(true)}
${['.fx-duel-sprite','.fx-summon-model','#collectionGrid .collection-portrait'].flatMap(name=>directions.map((_,i)=>portrait(name,i))).join('\n')}
}

`;
const html=readFileSync(file,'utf8');
const begin="/* Specter's corrected two-eye expression, aligned to every original sprite. */", next='/* Specter complete sprites: rest / idle-rise / glide / attack. */';
const a=Math.max(html.indexOf(begin),html.indexOf(next)),b=html.indexOf('/* Locked roll selections stay legible',a);
if(a<0||b<=a)throw Error('Unknown Specter style boundaries');
writeFileSync(file,html.slice(0,a)+css+html.slice(b));
