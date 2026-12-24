// The lobby and the actual draw use the same ordered rules. Weights are
// relative to Free Draw within a cost/rarity bucket, not percentage points.
const BASE = 12, HEAL = 4;
// Includes healing from an upgrade or random choice, as in the codex.
export function isHeal(c) {
  return !!(c.heal||c.upHeal||c.groupHeal||c.upGroupHeal||c.options?.includes('squad')||c.chaos||c.upChaos);
}
const types = {
  attack: {zh:'单攻与群攻', en:'Attacks', test:c=>c.cat==='ATK'||c.cat==='AOE'},
  single: {zh:'单攻', en:'Single-target', test:c=>c.cat==='ATK'},
  area: {zh:'群攻', en:'Area attacks', test:c=>c.cat==='AOE'},
  draw: {zh:'抽牌', en:'Draw', test:c=>!!(c.draw||c.upDraw)},
  shield: {zh:'护盾', en:'Shield', test:c=>!!(c.shield||c.upShield)},
  control: {zh:'控制', en:'Control', test:c=>c.cat==='CTRL'},
  heal: {zh:'治疗', en:'Healing', test:isHeal}
};
function style(up, ...down) {
  return {...types[up], up, down, bonus:50, penalty:25};
}
export const FOCUS = {
  power: style('attack','shield','heal'),
  fire: style('draw','control'),
  team: style('shield','single','heal'),
  clock: style('control','area','heal')
};
export function weight(card,key) {
  const rule = FOCUS[key];
  const heal = isHeal(card);
  const base = heal ? HEAL : BASE;
  if (!rule) return base;
  // Healing always uses its own base. For mixed cards apply one penalty
  // before considering any bonus, never two adjustments on the same card.
  if (heal ? rule.down.includes('heal') : rule.down.some(id=>id!=='heal' && types[id].test(card)))
    return base * (100-rule.penalty)/100;
  return !heal && rule.test(card) ? base * (100+rule.bonus)/100 : base;
}
export function changes(key) {
  const rule = FOCUS[key];
  return rule ? [rule.up,...rule.down].map(id=>({
    ...types[id], id, percent:id===rule.up ? rule.bonus : -rule.penalty
  })) : [];
}

export function preview(key,cards) {
  const bucket = cards.filter(c=>!c.rarity && c.cost<=5);
  // A mixed card appears in each relevant probability, but is drawn only once.
  function share(test,style) {
    let total=0,hits=0;
    for (const card of bucket) {
      const w = weight(card,style);
      total+=w;
      if (test(card)) hits+=w;
    }
    return total ? 100*hits/total : 0;
  }
  return changes(key).map(change=>({
    ...change, from:share(change.test,'free'), to:share(change.test,key)
  }));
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
