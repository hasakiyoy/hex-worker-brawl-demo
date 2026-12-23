// Presentation only. Use the same target IDs and pre-talent deltas as the battle log.
const label = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
const byId = id => document.getElementById(id);

export function startSweep(players) {
  const covered = new Map();
  const before = players.map(p => ({hp:p.hp, blocked:p.absorbed || 0, debt:p.debt || 0}));
  return {
    covered,
    results: seats => seats.map(i => {
      const p = players[i], prev = before[i];
      return {id:p.id, delta:{
        hp:p.hp-prev.hp, absorbed:(p.absorbed || 0)-prev.blocked,
        debt:(p.debt || 0)-prev.debt, covered:covered.get(p.id) || 0
      }};
    })
  };
}

function outcomes(game) {
  const {lastCard:card, fx, players} = game;
  if (!card?.isAoe || !fx?.to?.length) return [];
  let impacts = fx.areaImpacts;
  if (!fx.sweep) {
    const play = game.reports?.findLast(r => r.event?.type === 'card.play')?.event;
    if (!play || play.cardId !== card.id || play.star !== card.star ||
        play.actor?.id !== players[fx.from]?.id || !['aoe','both'].includes(play.scope) ||
        play.targets?.length !== fx.to.length ||
        !fx.to.every(i => play.targets.some(t => t.id === players[i]?.id))) return [];
    impacts = play.impacts;
  }
  if (!Array.isArray(impacts)) return [];
  const source = players[fx.from];
  return fx.to.flatMap(i => {
    const p = players[i];
    if (!p || p === source || (source.team && source.team === p.team)) return [];
    const d = impacts.find(item => item.id === p.id)?.delta || {};
    const loss = d.hp < 0, block = d.absorbed > 0, delay = d.debt > 0;
    const parts = [];
    if (loss) parts.push(label('心态','HP')+' −'+Math.abs(d.hp));
    if (block) parts.push(label('盾挡','Block')+' '+d.absorbed);
    if (delay) parts.push(label('延后','Delay')+' '+d.debt);
    if (d.covered > 0) parts.push(label('队友挡','Cover')+' '+d.covered);
    const primary = parts.length;
    if (d.poisonStacks > 0) parts.push(label('加班','OT')+' +'+d.poisonStacks);
    if (d.nextManaLoss > 0) parts.push(label('锁费','Lock')+' '+d.nextManaLoss);
    if (d.quiet < 0) parts.push(label('免打扰','DND'));
    if (!parts.length) parts.push(label('未扣心态','No HP loss'));
    return [{i, name:p.name, primary, loss, block, delay, covered:d.covered>0, ot:d.poisonStacks>0,
      full:block && !loss && !delay && !d.covered, parts,
      tone:loss?'loss':delay?'delay':block||d.covered?'guard':'status'}];
  });
}

export function summary(game, detail, escape) {
  const rows = outcomes(game);
  if (!rows.length) return '';
  const count = key => rows.filter(r => r[key]).length;
  const hit = rows.length, hp = count('loss'), blocked = count('block');
  const chunks = [label('命中 '+hit+' 人',hit+' hit')];
  if (hp) chunks.push(label(hp+' 人扣心态',hp+' lost HP'));
  if (blocked) chunks.push(blocked === count('full')
    ? label(blocked+' 人护盾全挡',blocked+' fully blocked')
    : label(blocked+' 人护盾抵挡',blocked+' blocked'));
  if (count('delay')) chunks.push(label(count('delay')+' 人延后',count('delay')+' delayed'));
  if (count('covered')) chunks.push(label(count('covered')+' 人被顶班',count('covered')+' covered'));
  if (!hp && chunks.length === 1) chunks.push(count('ot')
    ? label(count('ot')+' 人加班',count('ot')+' overtime') : label('无人扣心态','No HP loss'));
  const compact = v => label(v.replaceAll(' ',''), v);
  const head = '<div class="areaSummary" translate="no" role="status">'+chunks.map(v=>'<b>'+escape(compact(v))+'</b>').join('')+'</div>';
  if (!detail) return head;
  return head+'<div class="areaList" translate="no">'+rows.map(r =>
    '<div><b>'+escape(r.name)+'</b><strong>'+escape(r.parts.join(' · '))+'</strong></div>').join('')+'</div>';
}

// One short feedback window per play. Redraws or room syncs must not replay it.
let previous, expires = 0, cleanup, hovered, focused;
function mark(root, preview, results, show, phone) {
  const selector = phone ? '[data-desk]' : '[data-seat]';
  const aiming = phone ? 'inScope' : 'aim';
  for (const seat of root.querySelectorAll(selector)) {
    const i = Number(phone ? seat.dataset.desk : seat.dataset.seat);
    if (show && seat.classList.contains(aiming)) {
      seat.dataset.areaAim = '';
      seat.classList.remove(aiming);
    } else if (!show && seat.hasAttribute('data-area-aim')) {
      seat.classList.add(aiming);
      delete seat.dataset.areaAim;
    }
    const row = results.find(r=>r.i===i);
    seat.classList.toggle('areaTarget', !!row || !!preview?.includes(i));
    seat.querySelector('.areaBadge')?.remove();
    if (!row) continue;
    const badge = document.createElement('div');
    badge.className = 'areaBadge '+row.tone;
    badge.translate = false;
    // Status effects stay in the seat status strip and the expanded card.
    const lines = row.primary ? row.parts.slice(0,row.primary) : row.parts;
    for (const text of lines) {
      const part = document.createElement('b');
      part.textContent = phone && lines.length>1
        ? text.replace('心态 ', '心态').replace('盾挡 ', '盾').replace('延后 ', '延').replace('队友挡 ','代挡').replace('Block ', 'B').replace('Delay ', 'D')
        : text;
      badge.append(part);
    }
    seat.append(badge);
  }
}

function paint(game, phone, selection, reset = false) {
  const key = game.game+'/'+(game.fx?.seq ?? 0);
  if (previous !== key) {
    previous = key;
    expires = !reset && game.lastCard?.isAoe ? performance.now()+2600 : 0;
  }
  clearTimeout(cleanup);
  if (!phone) {
    if (!hovered?.node.isConnected) hovered = null;
    if (!focused?.node.isConnected) focused = null;
    selection = hovered || focused;
  }
  const preview = selection?.indices;
  const results = !selection && performance.now()<expires ? outcomes(game) : [];
  const show = !!(preview?.length || results.length);
  const root = byId(phone?'moFloor':'field');
  mark(root, preview, results, show, phone);
  if (!phone) {
    const banner = byId('turnBanner');
    const active = !banner.matches('.enemy,.spec');
    if (show && active) {
      if (!banner.dataset.areaText) banner.dataset.areaText = banner.textContent;
      banner.textContent = preview
        ? label('群攻 · 敌方全体 '+preview.length+' 人','Area · All '+preview.length+' enemies')
        : label('群攻 · 命中 '+results.length+' 人','Area · '+results.length+' hit');
    } else if (banner.dataset.areaText) {
      if (active) banner.textContent = banner.dataset.areaText;
      delete banner.dataset.areaText;
    }
    for (const card of document.querySelectorAll('.opp-seat.targeted,.opp-seat[data-area-focus]')) {
      card.toggleAttribute('data-area-focus',show);
      card.classList.toggle('targeted',!show);
    }
  }
  if (results.length) cleanup = setTimeout(()=>paint(game,phone,null),Math.ceil(expires-performance.now())+5);
}

export function bindCard(node, card, actor, game, enemy) {
  const view = {node, indices:card.isAoe
    ? game.players.flatMap((p,i)=>p.hp>0 && enemy(actor,p)?[i]:[]) : null};
  const refresh = () => { if (node.isConnected) paint(game,false); };
  // A hand redraw can move another card under a stationary pointer.
  // Only an actual move or keyboard focus should supersede the result.
  node.onpointermove = () => {
    if (hovered !== view) { hovered=view; refresh(); }
  };
  node.onpointerleave = () => { hovered=null; refresh(); };
  node.onfocus = () => { focused=view; refresh(); };
  node.onblur = () => { focused=null; refresh(); };
}
export function desktop(game, phone, reset) {
  if (phone) return;
  delete byId('turnBanner').dataset.areaText;
  paint(game,false,null,reset);
}
export function mobile(state) {
  const selected = state.c && {indices:state.plan.allFoes
    ? state.g.players.flatMap((p,i)=>state.marked(p)?[i]:[]) : null};
  const fresh = previous !== state.g.game+'/'+(state.g.fx?.seq ?? 0);
  paint(state.g,true,selected);
  if (fresh && !selected) {
    const floor = byId('moFloor'), summary = floor.querySelector('.areaSummary');
    if (summary && floor.scrollHeight>floor.clientHeight) {
      const a = floor.getBoundingClientRect(), b = summary.getBoundingClientRect();
      if (b.bottom>a.bottom) floor.scrollTop += b.bottom-a.bottom+6;
      if (b.top<a.top) floor.scrollTop -= a.top-b.top+6;
    }
  }
}
