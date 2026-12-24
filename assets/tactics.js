// Shared by the host's resolver, the local preview and the two hand controls.
const en = () => document.documentElement.lang === 'en';
export const words = {
  留痕:'Paper Guard', 留痕拦下偷牌:'Paper Guard blocked theft',
  留痕拦下强制弃牌:'Paper Guard blocked forced discard', 加急:'Rush',
  '无盾 · 不锁费':'No Shield · No lock', '免打扰拦截':'Quiet blocks lock',
  '总监免疫锁费':'Boss ignores lock', '锁费已满':'Lock capped'
};
const descriptions = {
  hr_talk:['Hit 4. If shielded before the hit, lock 1 Caffeine next turn.',
           'Hit 7. Lock 2 Caffeine next turn.'],
  friday_req:['Hit 6. Add 4 Stress due at the end of their next turn.',
              'Hit 10. Add 6 Stress due at the end of their next turn.'],
  iron_pot:['+11 Shield. Paper Guard blocks one theft or forced discard until your turn.',
            '+17 Shield. Draw 1. Paper Guard blocks one theft or forced discard until your turn.'],
  brainstorm:['Draw 2. Optionally spend 2 gold for +1 Caffeine.',
              'Draw 3 and gain 1 Caffeine. Pay 2 gold for 1 more if desired.']
};
export const english = (id,up) => descriptions[id]?.[up?1:0];

export function lock(card,target) {
  if (card.id==='hr_talk' && card.star!==2 && !target?.shield) return 0;
  return (card.star===2 && card.upManaLock) || card.manaLock || 0;
}
export function lockHint(card,target) {
  if (card.id!=='hr_talk' || !target) return '';
  const amount = lock(card,target);
  if (!amount) return '无盾 · 不锁费';
  if (target.boss) return '总监免疫锁费';
  if (target.quiet) return '免打扰拦截';
  const extra = Math.min(amount,2-(target.nextManaLoss||0));
  return extra>0 ? '锁费 +'+extra : '锁费已满';
}

export function addStress(card,target) {
  if (card.id!=='friday_req' || !target || target.hp<=0) return '';
  const amount = card.star===2 ? 6 : 4;
  target.debt = (target.debt||0)+amount;
  return '，延后压力 +'+amount;
}
export function warning(player) {
  const due = Math.min(player?.due||0,player?.debt||0);
  if (!due) return '';
  const loss = Math.max(0,due-player.shield);
  return en() ? 'End turn: '+due+' Stress · −'+loss+' Sanity'
              : '交接时结算 '+due+' 压力 · 心态 −'+loss;
}

// A failed attempt (e.g. empty target hand) must not spend the guard.
export function block(player) {
  if (!player.paperTrail || !player.hand.length) return false;
  player.paperTrail = 0;
  return true;
}

const price = 2;
export const validRush = (rush,card,player) => rush===false ||
  (rush===true && card.id==='brainstorm' && player.gold>=price);
export function payRush(player) { player.gold -= price; }
export function choose(card,player,show,submit) {
  const up = card.star===2;
  const tr = (cn,eng) => en()?eng:cn;
  show(tr('头脑风暴 · 是否加急？','Brainstorm · Rush?'),
    tr((up?'抽 3 张，返 1 咖啡因':'抽 2 张')+'。现有 '+player.gold+' 金币，取消不扣费。',
       (up?'Draw 3 and gain 1 Caffeine':'Draw 2')+'. You have '+player.gold+' gold. Cancel for free.'),
    [
      {label:tr('正常出牌 · 不花金币','Play normally · No gold'),go:()=>submit(false)},
      {label:tr('加急 · 花 '+price+' 金币，多返 1 咖啡因','Rush · Spend '+price+' gold for 1 extra Caffeine'),
       disabled:!validRush(true,card,player),go:()=>submit(true)}
    ]);
}
