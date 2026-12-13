const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('dist/index.html','utf8');
const src=html.slice(html.indexOf('const gddRollSoundSource='),html.indexOf('function cancelRoll(){'));
const data=/base64,([^']+)'/.exec(src)[1];
assert.deepEqual(Buffer.from(data,'base64'),fs.readFileSync('assets/audio/dice-roll-tstudio.mp3'));
const played=[],paused=[];
class Audio{constructor(url){this.src=url;} addEventListener(){} play(){played.push(this.playbackRate);return Promise.resolve()} pause(){paused.push(this.playbackRate)}}
const c=vm.createContext({Audio,document:{hidden:false},onlineSession:false,matchSpeed:1});
vm.runInContext(src+"playGddRollSound();matchSpeed=2;playGddRollSound();matchSpeed=4;playGddRollSound();onlineSession=true;playGddRollSound();stopGddRollSound();document.hidden=true;playGddRollSound();",c);
assert.deepEqual(played,[1,2,4,1]);assert.deepEqual(paused,[1,2,4,1]);
const action=html.slice(html.indexOf('function animateRoll('),html.indexOf('function doRoll('));
assert.equal(action.match(/playGddRollSound\(\);/g).length,1);assert.ok(action.indexOf('if(rollBusy)return')<action.indexOf('playGddRollSound();'));
assert.ok(html.includes('function cancelRoll(){stopGddRollSound();'));
assert.ok(!html.includes('gddCueSources')&&!html.includes('observeGddDestruction'));
console.log('Only the verified dice sound is bundled; cue starts once, respects speed, and resets cleanly.');
