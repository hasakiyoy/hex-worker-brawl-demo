import { changes, preview } from "./draw-rules.js?v=trade1";
const byId = id => document.getElementById(id);
const en = () => document.documentElement.lang === 'en';
const tr = (zh, english) => en() ? english : zh;
const node = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  if (tag === 'button') el.type = 'button';
  return el;
};
const choiceHandlers = new WeakMap();
const styles = {
  power: ['输出流','Offense','单攻群攻','Attack',
    '先打任意低费牌，再用机械键盘狂暴输出，基础伤害从 2 变成 6。没有键盘时，先用群攻击穿薄盾，再用单攻收掉残血目标。',
    'Play any cheap card before Mechanical Keyboard to hit for 6 instead of 2. Without it, soften Shields with area damage, then focus a low target.'],
  fire: ['救火流','Firefighting','抽牌攒待办','Draw',
    '接下急单 → 拆分需求 → 集中救火。攒到 3 件待办再清空，普通版基础 2 点加 6 点，合计 8 点伤害。可分回合攒。',
    'Rush Order → Break It Down → Fire Drill. Save 3 tasks across turns, then spend them for 2 + 6 base damage.'],
  team: ['协作流','Teamwork','叠护盾','Shield',
    '我来顶班 → 同回合共享进度，多抽 1 张。再看自己的盾，至少 3 点时打双人复核，全队额外加盾。单人顶班改为多拿 2 点盾。',
    'Cover a Shift → Share Progress on the same turn to draw one more. At 3+ Shield, follow with Peer Review for team Shield. Solo cover grants 2 extra Shield.'],
  clock: ['准点下班流','On Time','控制减压','Control',
    '准点下班 → 免打扰还在时打明早再办，可延后最多 5 点普通伤害。受击后等到下回合，再用消化压力清掉 3 点。',
    'Clock Out → while Quiet is active, play Tomorrow to delay up to 5 damage. After a hit, clear 3 Stress next turn.'],
  free: ['自由抽牌','Free Draw','灵活搭配','Flexible',
    '优先打出带抽牌效果的低费牌。缺防御时用降噪耳机，需要压低对手心态时用工作群@所有人，再根据补到的牌决定下一手。',
    'Draw behind a Shield with Headphones. Follow with @Everyone for a hit and another draw, then adapt to your hand.']
};
function weightLabel(key) {
  const label=node('div','wbWeights');
  label.translate=false;
  const modifiers=changes(key);
  if(!modifiers.length){
    label.append(node('span','',tr('自由抽牌 · 各类权重不变','Free Draw · No weight changes')));
    return label;
  }
  label.append(node('span','',tr('抽取权重','Draw weights')));
  for(const mod of modifiers){
    const up=mod.percent>0;
    label.append(node('b',up?'wbUp':'wbDown',tr(mod.zh,mod.en)+' '+(up?'+':'−')+Math.abs(mod.percent)+'%'));
  }
  return label;
}
function deckInfo(key, sets, pool, translate, locked = false) {
  const s = styles[key], deck = sets[key];
  const details = node('details', 'wbDeck');
  details.translate = false;
  details.style.setProperty('--tone', deck?.tone || '#d7c6ff');
  const summary = node('summary');
  summary.append(node('span','',tr(s[0],s[1]) + ' · ' + tr('抽牌与连招','Draws & combos')),
    node('b','wbFold',tr('展开','Show')));
  details.ontoggle = () => {
    summary.lastChild.textContent = details.open ? tr('收起','Hide') : tr('展开','Show');
    if (locked && details.open && details.isConnected)
      details.scrollIntoView({block:'start',behavior:'instant'});
  };
  const body = node('section','wbDeckBody');
  if (locked) body.append(node('p','',tr('本局已发牌。想换倾向，可在下次开局前回大厅调整。','Hand dealt. Change your style in the lobby before the next match.')));
  const focus = deck?.cards.filter(c=>c.shift===key) || [];
  const examples = {power:['office_0','combo_jab','office_10','office_1'],free:['earphones','at_all','office_1'],fire:['at_all'],team:['earphones'],clock:['mute_mic']};
  const cards = [...focus,...examples[key].map(id=>pool.find(c=>c.id===id))];
  const stats = preview(key,pool);
  if (stats.length) {
    if (locked) body.append(weightLabel(key));
    const odds = node('div','wbOdds');
    odds.append(node('span','',tr('抽中概率','Draw odds')),node('span','',tr('自由抽牌','Free Draw')),node('span','',tr(s[0],s[1])));
    for(const {zh,en,from,to} of stats) {
      odds.append(node('span','',tr(zh,en)),node('span','',from.toFixed(1)+'%'),
        node('b',to>from?'wbUp':'wbDown',(to>from?'↑ ':'↓ ')+to.toFixed(1)+'%'));
    }
    body.append(odds,node('p','',tr(
      '以 0～5 费非稀有常规牌为例。权重相对自由抽牌调整，实际概率随可抽牌池变化。多效果牌可计入多行，含升星效果。',
      'Example for non-rare cards costing 0–5. Weights compare with Free Draw. Odds depend on the available pool. Cards can count in multiple rows, including upgrades.')));
    body.append(node('p','',tr(
      '治疗牌按图鉴分类，基础权重为普通牌的 1/3，只看治疗调整。其余牌若同时命中加成和削弱，只算削弱。',
      'Healing cards in the Codex start at one-third weight and only use the healing modifier. For other mixed cards, a penalty overrides a bonus.')));
  } else {
    body.append(node('p','',tr('各类牌沿用基础权重。治疗牌按图鉴分类，权重为普通牌的 1/3。','Base weights apply. Healing cards in the Codex have one-third the weight of a regular card.')));
  }
  body.append(
    node('strong','',tr('随机起手 · 普通角色 4 张，总监 8 张','Random hand · 4 cards, 8 for Boss')),
    node('p','',tr('起手不重名，至少 1 张为 0～1 费。常规起手、摸牌、洗牌和弃补都按倾向抽取。倾向不改变卡牌数值。','No duplicate openers. At least one costs 0–1. Regular openers, draws, shuffles and swaps use these weights. Damage stays the same.')));
  if (focus.length) body.append(node('p','',tr(
    '起手含 1 张随机专属牌。偶数轮用 1 张随机专属牌替代本轮首抽。三种专属牌发齐前不重复，手牌满时跳过，留到下个偶数轮。',
    'One random exclusive in the opening hand. On even rounds an exclusive replaces the first draw. No repeats until all three have appeared. A full hand skips the draw without advancing the cycle.')));
  else body.append(node('p','',tr('全部从常规牌池抽取，没有专属补给。','All draws use the regular pool. No exclusive supply.')));
  body.append(node('strong','',tr('代表卡牌 · 非固定起手','Examples · not guaranteed')));
  for (const c of cards) {
    const row = node('article','wbExample');
    row.append(node('i','',String(c.cost)),node('strong','',(c.shift?tr('专属 · ','Exclusive · '):'')+(en()?translate(c.name):c.name)),
      node('span','wbRule',en()?translate(c.desc):c.desc));
    body.append(row);
  }
  body.append(node('p','wbCombo',tr(s[4],s[5])));
  body.append(node('p','wbRule',tr('非 BOSS 对局第 3 轮起，回合摸牌时有至少 18 点护盾、2 点咖啡因、手牌未满且本次不是专属补给，才可能抽到「反甲·原件退回」。全场只判定一次。','From round 3 outside Boss mode, a turn draw with 18+ Shield, 2+ Caffeine, space in hand and no exclusive supply can roll Return to Sender. One roll per match.')));
  details.append(summary,body);
  return details;
}
export function renderChoices(box, key, select, sets, pool, translate) {
  choiceHandlers.set(box,select);
  const open = box.querySelector('details')?.open;
  const title = node('div','pickTitle',tr('牌组倾向','Deck style'));
  title.translate = false;
  title.append(node('small','',tr('同档抽牌权重','Weights within a tier')));
  const options = node('div','dayOptions');
  options.translate = false;
  for (const [k,s] of Object.entries(styles)) {
    const b = node('button');
    b.dataset.shift = k;
    b.setAttribute('aria-pressed',String(k === key));
    b.style.setProperty('--tone',sets[k]?.tone ?? '#d7c6ff');
    b.append(node('small','',tr(s[2],s[3])),node('span','',sets[k]?.icon ?? '🎲'),tr(s[0],s[1]));
    options.append(b);
  }
  const info = deckInfo(key,sets,pool,translate);
  info.open = !!open;
  box.replaceChildren(title, options, weightLabel(key), info);
  box.onclick = ev => {
    const choice = ev.target.closest('[data-shift]');
    if (!choice) return;
    select(choice.dataset.shift);
    if (!ev.detail) box.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  };
}

export const glossary = [
  ['护盾','Shield',/盾|shield|armor/i,
   '甩锅护盾、甩锅盾和护盾是同一数值。每 1 点抵消 1 点普通伤害，余量保留。穿透和加班绕过护盾。BOSS 战第 9 轮起，每轮全员护盾减半，向下取整。',
   'Blame Shield and Shield share one pool. Each point blocks 1 normal damage and carries over. Pierce and Overtime bypass it. From round 9 in Boss mode, all Shield halves each round, rounded down.'],
  ['加班','Overtime',/加班|overtime/i,
   '最多 5 层。自己回合开始时，按整层数直接扣心态，再减少 1 层，最低为 0。例如 2.3 层扣 2 点，剩 1.3 层。总监狂暴减伤仍生效。',
   'Up to 5 stacks. At turn start, lose Sanity equal to whole stacks, ignoring Shield, then lose 1 stack (minimum 0). 2.3 deals 2 and leaves 1.3. Boss rage reduction applies.'],
  ['待办','Tasks',/待办|tasks?|to-?do|backlog/i,
   '跨回合保留，最多 4 件。集中救火清空全部待办，每件额外造成 2 点伤害。没有待办也能打出基础伤害。',
   'Keep up to 4 between turns. Fire Drill clears all for +2 damage each. Base damage works even with no tasks.'],
  ['顶班','Cover',/顶班|\bcover\b/i,
   '替队友承担下一次普通攻击的部分伤害，先扣自己的盾。普通版最多 3 点，升星后 4 点。自己下回合开始失效。没有存活队友时改为额外获得 2 点盾。',
   'Take up to 3 damage (4 upgraded) from the next normal hit on an ally, using your Shield first. Expires at your next turn. With no living ally, gain 2 extra Shield instead.'],
  ['免打扰','Quiet',/免打扰|do not disturb|quiet|dnd/i,
   '拦下下一次蓝屏后消失。若未触发，自己下回合开始时失效。生效期间打出明早再办，延后上限再加 2。',
   'Blocks the next Blue Screen until your next turn. Tomorrow can defer 2 more damage while Quiet is active.'],
  ['压力','Stress',/压力|延后|stress|defer|delay|pressure/i,
   '改需求会直接追加压力。明早再办可在扣盾前把下次普通伤害的一部分转成压力，机会保留到自己下回合开始。届时已有压力会在交接时先扣盾再扣心态，可用消化压力提前清理。',
   'Friday adds Stress directly. Tomorrow defers part of the next normal hit before Shield. The opportunity expires at your next turn start. Stored Stress is due at that turn’s end. Clear it early or absorb it with Shield.'],
  ['蓝屏','Blue Screen',/蓝屏|锁费|blue screen|mana lock/i,
   '下回合开始时减少可用咖啡因，最多减 2 点，至少保留 1 点。结算后清零。总监免疫蓝屏。',
   'At your next turn start, lose up to 2 Caffeine, leaving at least 1. Clears after use. Bosses are immune.'],
  ['反击陷阱','Counter Trap',/陷阱|trap/i,
   '下次受到对手攻击时反击一次。即使护盾挡住了全部伤害，也会触发。对手可以用盾抵挡反击。',
   'Counter the next enemy hit once, even if fully blocked. The attacker’s Shield can absorb the counter.'],
  ['穿透','Pierce',/穿透|无视护盾|pierc|ignore.*shield/i,
   '直接扣目标心态，绕过顶班、延后和护盾，不消耗目标的盾。','Hit Sanity directly, bypassing Cover, deferral and Shield without consuming Shield.'],
  ['留痕','Paper Guard',/留痕|偷牌|强制弃牌|paper guard|theft|forced discard/i,
   '下次被偷牌或强制弃牌时，保住该次涉及的全部手牌。伤害和其他效果照常结算。最多 1 次，自己下回合开始时失效。',
   'Prevents one theft or forced discard, protecting all cards involved. Other effects still apply. Does not stack. Expires at the start of your turn.']
];
function installTerms() {
  const tips = node('div','wbTip');
  tips.id = 'wbTip';
  tips.translate = false;
  tips.setAttribute('role','tooltip');
  tips.hidden = true;
  const list = node('div','wbGloss');
  list.translate = false;
  byId('statusList').before(list);
  function populate() {
    list.replaceChildren(node('strong','',tr('效果速查','Quick reference')));
    glossary.forEach(([zh,eng],index) => {
      const b = node('button','',tr(zh,eng));
      b.dataset.gloss = index;
      list.append(b);
    });
  }
  populate();
  let anchor;
  function close() {
    if (!anchor) return;
    anchor.removeAttribute('aria-describedby');
    anchor = null;
    tips.hidden = true;
    document.body.classList.remove('wbReading');
  }
  function lookup(target) {
    if (!(target instanceof Element) || document.body.classList.contains('inLesson')) return;
    const el = target.closest('[data-gloss],.wbRule,.wbCombo,.effectTag,.vitals .armor,#moWallet .armor,.seatShield,.buff-badge,.debuff-badge,.moStatus,#statusList .source,#statusList article>div:not(.power,.playerNumbers,.playerSummary),#statusList .playerNumbers span:nth-child(2),.hex-desc,#jobDesc');
    if (!el) return;
    const text = el.matches('.armor,.seatShield') ? '护盾' : el.textContent.split('←')[0];
    const found = el.hasAttribute('data-gloss') ? [glossary[el.dataset.gloss]] :
      glossary.filter(row=>row[2].test(text)).sort((a,b)=>text.search(a[2])-text.search(b[2]));
    if (found.length) return {el, found};
  }
  function show({el,found}) {
    close();
    anchor = el;
    const parent = el.closest('dialog[open],#statusDialog:popover-open') || document.body;
    if (tips.parentNode !== parent) parent.append(tips);
    tips.replaceChildren();
    for (const [zh,eng,,a,b] of found) tips.append(node('strong','',tr(zh,eng)),node('p','',tr(a,b)));
    tips.hidden = false;
    el.setAttribute('aria-describedby',tips.id);
    document.body.classList.add('wbReading');
    const r = el.getBoundingClientRect(), w=tips.offsetWidth, h=tips.offsetHeight;
    tips.style.left = Math.max(10,Math.min(innerWidth-w-10,r.left+(r.width-w)/2))+'px';
    tips.style.top = Math.max(10,Math.min(innerHeight-h-10,r.top>h+20?r.top-h-9:r.bottom+9))+'px';
  }
  document.addEventListener('pointerdown',e=>{
    if (anchor && !anchor.contains(e.target)) close();
  },true);
  document.addEventListener('pointerover', e => {
    if(e.pointerType !== 'mouse') return;
    const info = lookup(e.target);
    if(info && info.el !== anchor) show(info);
  });
  document.addEventListener('pointerout', e => {
    if(e.pointerType==='mouse' && anchor?.contains(e.target) && !anchor.contains(e.relatedTarget)) close();
  });
  document.addEventListener('focusin',e=>{
    if (e.target.matches('[data-gloss]:focus-visible')) show(lookup(e.target));
  });
  document.addEventListener('focusout',e=>{if(e.target===anchor)close()});
  document.addEventListener('click',e=>{
    const info=lookup(e.target);
    // A hand card or a player's desk must always keep its original action.
    if (!info || info.el.closest('.moDesk,.pawn,#handRow,#specHandRow,.playedCard,[data-seat]')) {
      close(); return;
    }
    if (anchor===info.el && e.pointerType==='touch') close();
    else show(info);
  },true);
  document.addEventListener('keydown',e=>{
    if (anchor && e.key==='Escape') {e.preventDefault(); e.stopPropagation(); close();}
  },true);
  window.addEventListener('scroll',close,true);
  window.addEventListener('resize',close);
  document.addEventListener('close',close,true);
  byId('statusDialog').addEventListener('beforetoggle',close);
  document.addEventListener('language-updated',()=>{close(); populate()});
  const hiddenCheck = new MutationObserver(()=>{
    if (anchor && (!anchor.isConnected || anchor.closest('.hidden,[hidden],details:not([open])'))) close();
  });
  for (const id of ['hexModal','codexModal','arenaView','selectionView','lobbyView','statusList']) {
    hiddenCheck.observe(byId(id),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
    byId(id).addEventListener('toggle',close,true);
  }
  for (const id of ['arenaView','hexModal','codexModal','lobbyView']) {
    new MutationObserver(()=>{if(anchor?.closest('.hidden'))close()})
      .observe(byId(id),{attributes:true,attributeFilter:['class']});
  }
}
export function installHelp({sets,pool,translate,state}) {
  const solo = byId('soloBrief');
  const refreshSolo = () => {
    const view = byId('selectionView');
    if (view.hidden || !view.classList.contains('solo')) return;
    const old = solo.querySelector('details');
    const key = state().shift;
    const stamp = key + '/' + en();
    if (old?.dataset.styleKey === stamp) return;
    const deck = deckInfo(key,sets,pool,translate,true);
    deck.dataset.styleKey = stamp;
    deck.open = !!old?.open;
    if(old) old.replaceWith(deck); else solo.append(deck);
  };
  new MutationObserver(refreshSolo).observe(byId('selectionView'),{attributes:true,attributeFilter:['hidden','class']});
  function localize() {
    const box = byId('shiftBox');
    const select = choiceHandlers.get(box);
    if (!box.hidden && select) renderChoices(box,state().shift,select,sets,pool,translate);
    refreshSolo();
  }
  localize();
  document.addEventListener('language-updated',localize);
  installTerms();
}
