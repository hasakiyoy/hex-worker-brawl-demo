// Integer weights within the cost/rarity bucket chosen by the game.
const BASE = 12;
export const FOCUS = {
  power: { zh:'单攻和群攻', en:'Single & area attacks', test:c=>c.cat==='ATK'||c.cat==='AOE' },
  fire:  { zh:'过牌', en:'Draw', test:c=>!!(c.draw||c.upDraw) },
  team:  { zh:'护盾', en:'Shield', test:c=>!!(c.shield||c.upShield) },
  clock: { zh:'控制', en:'Control', test:c=>c.cat==='CTRL' }
};
// Includes healing from an upgrade or random choice, as in the codex.
export function isHeal(c) {
  return !!(c.heal||c.upHeal||c.groupHeal||c.upGroupHeal||c.options?.includes('squad')||c.chaos||c.upChaos);
}
export function weight(c,style) {
  if (isHeal(c)) return style==='team'||style==='clock' ? 3 : 4;
  return FOCUS[style]?.test(c) ? 18 : BASE;
}
export function preview(style,cards) {
  const focus = FOCUS[style];
  if (!focus) return null;
  const bucket = cards.filter(c=>!c.rarity && c.cost<=5);
  function share(key) {
    let all=0, hits=0;
    for (const c of bucket) {
      const w = weight(c,key);
      all+=w;
      if (!isHeal(c) && focus.test(c)) hits+=w;
    }
    return 100*hits/all;
  }
  const from = share('free'), to = share(style);
  const sample = bucket.find(c=>!isHeal(c)&&focus.test(c));
  return { from, to, points:to-from, boost:Math.round(100*(weight(sample,style)/BASE-1)) };
}

// Only remember cards already supplied, never a future draw order.
// The state is local to a player and serializable with the rest of a match.
export function supply(player,deck,limit,random=Math.random) {
  if (!deck || player.hand.length>=limit) return;
  const cards = deck.cards.filter(c=>c.shift===player.shift);
  if (!cards.length) return;
  const seen = player.focusSeen ??= [];
  let options = cards.filter(c=>!seen.includes(c.id));
  if (!options.length) {
    const last = seen.at(-1);
    seen.length=0;
    options = cards.length>1 ? cards.filter(c=>c.id!==last) : cards;
  }
  const card = options[Math.floor(random()*options.length)];
  seen.push(card.id);
  return card;
}

export function deal(player, deck, draw, add, limit, random=Math.random) {
  const size = player.boss ? 8 : 4;
  const opener = supply(player,deck,limit,random);
  if (opener) add(player,opener);
  while (player.hand.length < size) {
    const cheap = player.hand.length===size-1 && !player.hand.some(c=>c.cost<=1);
    const card = draw(player,player.hand.map(c=>c.id),cheap);
    // A depleted pool must never spin forever during setup.
    if (!card || player.hand.some(c=>c.id===card.id)) break;
    const before = player.hand.length;
    add(player,card);
    if (player.hand.length===before) break;
  }
  // Randomize the exclusive slot and the low-cost fallback slot as well.
  for (let i=player.hand.length-1; i>0; --i) {
    const j = Math.floor(random()*(i+1));
    [player.hand[i],player.hand[j]]=[player.hand[j],player.hand[i]];
  }
}
