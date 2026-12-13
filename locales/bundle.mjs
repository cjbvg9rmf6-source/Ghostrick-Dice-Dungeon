import {readFileSync,writeFileSync} from 'node:fs';
const f='dist/index.html';
let html=readFileSync(f,'utf8');
const marker='<!-- GDD localization bundle: generated from locales/ -->';
html=html.replace(new RegExp(marker+'[\\s\\S]*?<!-- GDD localization end -->'),'');
const pairs=Object.fromEntries(readFileSync('locales/gdd-pairs.txt','utf8').trim().split('\n').filter(line=>line.trim()).map(line=>{const a=line.split('|');if(a.length!==3)throw Error(line);return [a[0],[a[1],a[2]]]}));
const official=JSON.parse(readFileSync('locales/konami-names.json','utf8'));
for(const [name,[en,cn]] of Object.entries(official)){const short=name.replace(/^ゴーストリック[・の]/,'');if(pairs[short])pairs[short]=[en,cn]}
const runtime=readFileSync('locales/gdd-runtime.js','utf8').replace('__GDD_PAIRS__',()=>JSON.stringify(pairs));
const style='<style>html[lang="en"] .dice-dialog .die.selected::after{content:"Selected"}html[lang="zh-CN"] .dice-dialog .die.selected::after{content:"已选"}#gdd-locale{display:flex;justify-content:flex-end;width:min(760px,calc(100% - 18px));margin:0 auto 8px}#gdd-locale select{max-width:100%;border:1px solid #716592;border-radius:8px;background:#211830;color:#fff0ce;padding:6px 10px;min-height:34px;font-size:.9rem}html[lang="en"] .unit-nameplate{line-height:1.05}html[lang="en"] .board-head .status{font-size:clamp(9px,1.7vw,13px)}@media(max-height:580px){#gdd-locale{margin-bottom:3px}}</style>';
if(!html.includes('</body>'))throw Error('missing body');
html=html.replace('</body>',()=>marker+style+'<script>'+runtime+'</script><!-- GDD localization end --></body>');
writeFileSync(f,html);
