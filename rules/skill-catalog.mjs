// GDD new roster rules. Die IDs are stable across saves, rewards and online rooms.
// Passive and defeat-triggered skills intentionally do not expose an action button.
const crest={move:'移動',attack:'攻撃',def:'防御',magic:'魔法',trap:'罠'};
const active=(name,type,cost,op,desc)=>({name,type,cost,op,desc,trigger:'action'});
const passive=(name,op,desc)=>({name,op,desc,trigger:'passive'});
const entries={
 36:['magic',active('幻惑の灯火','magic',1,'surcharge','次の相手ターン、選んだ敵1体の移動・効果の必要クレスト＋1')],
 37:['trap',active('闇からの奇襲','trap',1,'ambush','敵が隣接し、敵の移動クレストが1以上なら、敵の移動−2・自分の移動＋1')],
 38:['def',active('雪の城壁','def',1,'frost','自身の防御力＋10（2ターン）')],
 39:['magic',active('鏡界の通路','magic',1,'mirror','味方がマリーのマスを飛び越えて移動できる')],
 40:['def',{...active('氷の呪縛','magic',2,'freeze','自身が倒された時、倒した敵を退場まで移動・効果使用不可にする'),trigger:'defeat'}],
 41:['magic',active('呪縛の魔法陣','magic',2,'root','選んだ敵1体は2ターン移動不可')],
 42:['attack',active('黒猫の爪','attack',1,'claw','自身の攻撃力＋5（永続）'),1],
 43:['trap',active('人形の操糸','trap',1,'thread','隣接する敵の攻撃力−5、自身の防御力＋5（永続）')],
 44:['magic',active('狐火の幻惑','magic',1,'copy','召喚済みの自分または敵のスキルを今のターン得る。発動コストは通常どおり')],
 45:['trap',active('仲間を呼ぶ','trap',2,'horde','次のターンまで、自身以外の味方は移動クレスト1個で2マス移動できる')],
 46:['def',passive('歓迎の踊り','dance','縦横に数えて2マス以内にいる他のモンスター1体につき、自分の攻撃力＋10。敵・味方ともに数える')],
 47:['attack',active('喰鬼の一撃','attack',3,'ghoul','味方1体の攻撃力＋（場の味方数×5）（永続）')],
 48:['attack',active('うっかり力持ち','attack',1,'area','自身を角に含む2×2マスを選び、自身以外のモンスターに10ダメージ')],
 49:['attack',passive('吸血再生','leechHalf','自身が相手に与えたダメージの半分だけHP回復'),3],
 50:['magic',active('魅惑の奸計','magic',1,'chosenItem','上下左右の空いている通路マスに選んだアイテムを配置。前に置いたスキルのアイテムが残っている間は再設置不可')],
 51:['magic',active('死神の鎌','magic',1,'sickle','選んだ種類の相手クレストを−2')],
 52:['attack',active('震月の咆哮','attack',1,'roar','罠クレストを任意の数消費し、周囲9×9マス以内の敵に消費数×2ダメージ')],
 53:['def',active('雪原の漢道','def',2,'yeti','選んだ味方1体の被ダメージを、次のターンまで30軽減'),2],
 54:['move',active('突撃','move',1,'rush','選んだ1方向に最大3マス直進。曲がる・駒を飛び越すことはできない')],
 55:['magic',active('夢魔の誘惑','magic',3,'damage20','隣接するモンスター1体に20ダメージ')],
 57:['magic',active('妖精の悪戯','magic',1,'fairy','自身か隣接する味方1体のHPを10回復、または隣接する敵1体に10ダメージ')],
 58:['def',active('死者の行進','def',1,'gain','自分の移動クレスト＋2')],
 59:['trap',active('誘惑の歌声','trap',2,'double','次のターン、相手の全クレスト消費が2倍'),4],
 60:['def',active(null,'def',2,'silence','次のターン、相手は効果を発動できない')],
 61:['magic',active('鬼火の花火','magic',1,'damage5','隣接する敵1体に5ダメージ')],
 62:['move',active('超突撃','move',2,'charge','向きに関係なく、選んだ進行方向（上下左右）へ最大5マス直進。敵モンスターに当たって止まると20ダメージ')],
 63:['magic',active('夢魔の蠱惑','magic',3,'damageArmy','隣接するモンスター1体に味方の数×20ダメージ（最大50）')],
 64:['magic',active('九尾の幻惑','magic',2,'copyFree','召喚済みのスキルを今のターン得る。通常の発動コスト不要。消費数に比例する分は消費する')],
 65:['attack',passive('吸血蘇生','leechFull','自身が相手に与えたダメージと同じ分だけHP回復')],
 66:['magic',passive('十の同盟','tenNamesWin','自分の場に名前の異なるモンスターが10体以上揃った時、勝利する（この駄天使も1体として数える）'),4],
 67:['def',{...active(null,'def',2,'silence','次のターン、相手は効果を発動できない'),ongoing:{op:'regen',n:10,desc:'毎ターンHPを10回復'}}]
};
export const skillCatalog=Object.freeze(Object.fromEntries(Object.entries(entries).map(([id,[summon,skill,lv]])=>[id,Object.freeze({summon,...(lv?{lv}:{}),skill:Object.freeze(skill)})])));
export const displaySkillName=k=>k.name??'効果発動不可';
export const summonText=type=>'召喚時：'+crest[type]+'クレスト +1';
export function applyCatalog(roster){
 return roster.map(d=>{const entry=skillCatalog[d.id];return !entry||!['rare','black'].includes(d.kind)?d:{...d,ability:entry.summon,effect:summonText(entry.summon),lv:entry.lv??d.lv};});
}
