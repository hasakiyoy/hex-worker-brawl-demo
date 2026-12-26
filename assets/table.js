// View-only controls. Keep the engine’s seat selection, visibility and actions.
import { glossary } from './office-help.js?v=corners1';
const $ = (id) => document.getElementById(id);
const en = () => document.documentElement.lang === 'en';
const text = (a, b) => (en() ? b : a);
const el = (tag, cls, value) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (value != null) node.textContent = value;
  return node;
};
const effects = [
  ['poisonStacks', '加班', '☾'],
  ['nextManaLoss', '蓝屏', '❄'],
  ['debt', '压力', '!'],
  ['todo', '待办', '☷'],
  ['cover', '顶班', '♜'],
  ['paperTrail', '留痕', '✎'],
  ['quiet', '免打扰', '◒'],
  ['defer', '压力', '↷'],
  ['trapDmg', '反击陷阱', '↩'],
];
function active(p) {
  return effects
    .filter(([key]) => p[key])
    .map(([key, term, icon]) => {
      const row = glossary.find(([zh]) => zh === term);
      const title = key === 'defer' ? text('可延后', 'Defer') : row[en() ? 1 : 0];
      const count = typeof p[key] === 'number' ? p[key] : '';
      return { key, icon, count, label: title + ' ' + count, description: row[en() ? 4 : 3] };
    });
}
// Keep native touch scrolling. Extra space between pages keeps whole badges
// together and leaves room for the sticky arrows only where they are needed.
function installStrip(bar) {
  let page = 0,
    pages = [],
    session,
    drag;
  const back = el('button', 'effectArrow back', '‹');
  const next = el('button', 'effectArrow next', '›');
  bar.prepend(back);
  bar.append(next);
  for (const arrow of [back, next]) {
    arrow.type = 'button';
    arrow.translate = false;
    arrow.setAttribute('aria-controls', bar.id);
    arrow.onclick = (e) => {
      e.stopPropagation();
      move(arrow === back ? -1 : 1);
    };
  }
  function indicate() {
    back.disabled = page === 0;
    next.disabled = page >= pages.length - 1;
  }
  function move(delta) {
    page = Math.max(0, Math.min(pages.length - 1, page + delta));
    bar.scrollLeft = page * bar.clientWidth;
    indicate();
  }
  function layout(game = session) {
    const width = bar.clientWidth;
    if (!width) return;
    const gap = parseFloat(getComputedStyle(bar).columnGap);
    const edge = back.offsetWidth + gap;
    const badges = [...bar.querySelectorAll('.hudEffect,#moMode,.aug-badge,#moPerks > span')].filter(
      (node) => node.offsetWidth,
    );
    badges.forEach((node, index) => node.classList.toggle('firstBadge', !index));
    const items = badges.map((node) => ({
      node,
      key: node.dataset.effect || node.id || 'perk-' + node.textContent,
      width: node.getBoundingClientRect().width,
    }));
    const anchor = game === session && page > 0 && pages[page]?.[0];
    const atEnd = anchor && page === pages.length - 1;
    session = game;
    pages = [[]];
    let remaining = items.reduce((sum, item) => sum + gap + item.width, -gap);
    let x = 0;
    for (const { node, key, width: size } of items) {
      // The last page needs no forward arrow. Do not reserve its space.
      const limit = x + remaining <= width ? width : width - edge;
      // Keep the talent and augments together if they fit on the next page.
      const newGroup =
        node.matches('#moPerks > :first-child,.myTalent') &&
        x + remaining > width &&
        remaining + edge <= width;
      const wrap = x > 0 && (x + size > limit || newGroup);
      node.style.marginLeft = wrap ? width - x + edge + 'px' : '';
      node.style.marginRight = '';
      if (wrap) {
        pages.push([]);
        x = edge;
      }
      node.classList.toggle('pageStart', wrap);
      pages.at(-1).push(key);
      x += size + gap;
      remaining -= size + gap;
    }
    if (pages.length > 1) badges.at(-1).style.marginRight = Math.max(0, width - x + gap) + 'px';
    bar.classList.toggle('paged', pages.length > 1);
    const found = anchor ? pages.findIndex((keys) => keys.includes(anchor)) : 0;
    if (atEnd) page = pages.length - 1;
    else if (found >= 0) page = found;
    if (!drag?.active) move(0);
  }
  bar.addEventListener(
    'scroll',
    () => {
      if (!drag && bar.clientWidth) {
        page = Math.round(bar.scrollLeft / bar.clientWidth);
        indicate();
      }
    },
    { passive: true },
  );
  // A short click still opens a status. Only capture the mouse after it moves.
  bar.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button || pages.length < 2) return;
    drag = { id: e.pointerId, x: e.clientX, left: bar.scrollLeft };
  });
  bar.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id || !(e.buttons & 1)) return;
    const dx = drag.x - e.clientX;
    if (!drag.active) {
      if (Math.abs(dx) < 5) return;
      drag.active = true;
      bar.setPointerCapture(e.pointerId);
      bar.classList.add('dragging');
    }
    bar.scrollLeft = drag.left + dx;
  });
  function finish(e) {
    if (e.pointerId !== drag?.id) return;
    const { active, x } = drag;
    drag = null;
    if (!active) return;
    bar.classList.remove('dragging');
    const dx = x - e.clientX;
    move(e.type === 'pointerup' && Math.abs(dx) > 12 ? Math.sign(dx) : 0);
  }
  // Release outside the strip must also end a pending drag.
  window.addEventListener('pointerup', finish, true);
  window.addEventListener('pointercancel', finish, true);
  bar.addEventListener('lostpointercapture', finish);
  let lastWheel = -Infinity;
  bar.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || pages.length < 2) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta || (delta < 0 ? back : next).disabled) return;
      e.preventDefault();
      if (e.timeStamp - lastWheel > 150) move(Math.sign(delta));
      lastWheel = e.timeStamp;
    },
    { passive: false },
  );
  const sizing = new ResizeObserver(() => layout());
  sizing.observe(bar);
  for (const group of bar.querySelectorAll('.hudEffects,#moPerks,#meAugmentsStrip'))
    sizing.observe(group);
  function labels() {
    back.setAttribute('aria-label', text('上一组状态', 'Previous effects'));
    next.setAttribute('aria-label', text('下一组状态', 'Next effects'));
  }
  labels();
  document.addEventListener('language-updated', labels);
  return layout;
}

export function installTable({ role, enemy, translate, portrait, teamName }) {
  const arena = $('arenaView'),
    log = $('roundLog'),
    list = $('battleLog');
  const perks = document.querySelector('.perks');
  const panel = el('aside', 'perkPanel');
  panel.id = 'perkPanel';
  panel.popover = 'auto';
  panel.append(perks);
  arena.append(panel);
  const pool = el('button', 'btn btn-ghost', '海克斯池');
  pool.id = 'openPerks';
  pool.dataset.en = 'Augments';
  pool.popoverTargetElement = panel;
  $('pace').after(pool);
  // Anchor to the playable area. Both drawer triggers stay reachable above it.
  const players = $('statusDialog'),
    field = $('field'),
    phoneSpace = $('moSpace');
  const sides = [players, log];
  // A vote needs its own row even when the clock and team scores are visible.
  arena.querySelector('.board').append(arena.querySelector('.tools .votePanel'));
  const mode = $('moMode');
  $('phoneSelf').prepend(mode);
  const ribbon = el('div', 'deskRibbon');
  const banner = $('turnBanner');
  banner.before(ribbon);
  const center = el('div', 'turnCenter');
  center.append(banner, $('selfHandArea').querySelector('.playTimer'));
  ribbon.append($('effects'), center, $('openReports'));
  function fitReports() {
    if (arena.classList.contains('hidden')) return;
    const phone = arena.hasAttribute('data-phone');
    const rect = (phone ? phoneSpace : field).getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    for (const pane of [players, log, panel]) {
      const left = pane === players;
      const side = left ? 'left' : 'right';
      pane.style[side] = Math.max(0, (left ? rect.left : innerWidth - rect.right) + 3) + 'px';
      pane.style.top = rect.top + 3 + 'px';
      pane.style.maxHeight = Math.max(0, rect.height - 6) + 'px';
      pane.style.width = Math.min(rect.width - 6, left ? 380 : 410) + 'px';
    }
  }
  for (const pane of [panel, ...sides]) {
    pane.addEventListener('beforetoggle', (e) => {
      const show = e.newState === 'open';
      for (const trigger of arena.querySelectorAll('.sideTab[popovertarget="' + pane.id + '"]'))
        trigger.setAttribute('aria-expanded', String(show));
      if (show) {
        close();
        $('moMenu').hidden = true;
        fitReports();
      }
    });
  }
  const bounds = new ResizeObserver(fitReports);
  for (const area of [field, phoneSpace]) bounds.observe(area);
  window.addEventListener('resize', fitReports);
  for (const trigger of arena.querySelectorAll('.sideTab'))
    trigger.setAttribute('aria-expanded', 'false');
  function hideDrawers() {
    for (const pane of [...sides, panel]) if (pane.matches(':popover-open')) pane.hidePopover();
  }
  const local = (s) => (en() ? translate(s) : s);
  function playerRow(row, p, session, job, title) {
    const item = el('div', 'playerSummary');
    item.translate = false;
    const face = el('span', 'playerIcon');
    face.innerHTML = portrait(p);
    const id = el('div', 'playerIdentity');
    const moving = session.players[session.activeIdx] === p && !session.winnerId;
    row.classList.toggle('isActing', moving);
    row.classList.toggle('isOut', p.hp <= 0);
    const name = el('strong', '', p.name);
    const jobLine = [p.team ? local(teamName(p.team)) : '', local(job.name), title && local(title)]
      .filter(Boolean)
      .join(' · ');
    id.append(name, el('small', '', jobLine));
    item.append(face, id);
    if (moving || p.hp <= 0 || p === self || p.auto)
      item.append(
        el(
          'b',
          'playerMark',
          p.hp <= 0
            ? text('已淘汰', 'Out')
            : moving
              ? text('行动中', 'Acting')
              : p === self
                ? text('我', 'You')
                : text('托管中', 'Auto'),
        ),
      );
    const numbers = el('div', 'playerNumbers');
    numbers.translate = false;
    numbers.append(
      el('span', '', text('心态 ', 'HP ') + p.hp + '/' + p.maxHp),
      el('span', '', text('护盾 ', 'Shield ') + (p.shield || 0)),
      el('span', '', text('咖啡因 ', 'Caffeine ') + p.mana + '/' + p.maxMana),
      el('span', '', text('手牌 ', 'Cards ') + (p.handCount ?? p.hand?.length ?? 0)),
    );
    row.prepend(item, numbers);
  }
  panel.addEventListener('beforetoggle', (e) => (perks.open = e.newState === 'open'));
  perks.addEventListener('toggle', () => {
    if (!perks.open) panel.hidePopover();
  });
  log.addEventListener('toggle', (e) => {
    if (e.newState === 'open') list.scrollTop = list.scrollHeight;
  });
  $('openHistory').onclick = () => {
    log.hidePopover();
    $('records').click();
  };
  const strips = ['deskEffects', 'phoneEffects'].map((id) => {
    const row = el('div', 'hudEffects');
    row.id = id;
    row.translate = false;
    return row;
  });
  $('deskSelf').prepend(strips[0]);
  $('phoneSelf').prepend(strips[1]);
  const arrange = [$('deskSelf'), $('phoneSelf')].map(installStrip);
  for (const option of $('moPace').options) option.textContent = option.value + '×';

  let game,
    self,
    mobile,
    timer,
    latest,
    pinned = false;
  const card = el('aside', 'publicInfo');
  card.translate = false;
  card.hidden = true;
  card.id = 'publicInfo';
  card.addEventListener('click', (e) => e.stopPropagation());
  card.setAttribute('aria-live', 'polite');
  function close() {
    clearTimeout(timer);
    pinned = false;
    card.hidden = true;
  }
  const lesson = () => game?.training || document.body.classList.contains('inLesson');
  const desk = '.pawn[data-seat],.moDesk[data-desk]';
  const index = (seat) => Number(seat.dataset.seat ?? seat.dataset.desk);
  function open(seat, pin, effect) {
    close();
    if (lesson() || arena.classList.contains('giving') || (mobile && $('moFloor').matches('.picking')))
      return;
    const p = seat ? game?.players[index(seat)] : self;
    if (!p) return;
    pinned = pin;
    const dismiss = el('button', 'hudClose', '×');
    dismiss.setAttribute('aria-label', text('关闭', 'Close'));
    dismiss.onclick = close;
    const title = el(
      'strong',
      '',
      effect ? effect.icon + ' ' + effect.label : (p.boss ? '♛ ' : '') + p.name,
    );
    card.replaceChildren(dismiss, title);
    if (effect) card.append(el('p', '', effect.description));
    else {
      const job = role(p);
      const loc = (s) => (en() ? translate(s) : s);
      const stats = [
        text('心态 ', 'HP ') + p.hp + '/' + p.maxHp,
        text('护盾 ', 'Shield ') + (p.shield || 0),
        text('咖啡因 ', 'Caffeine ') + p.mana + '/' + p.maxMana,
        text('手牌 ', 'Cards ') + (p.handCount ?? p.hand?.length ?? 0),
      ];
      card.append(el('div', 'publicVitals', stats.join('  ·  ')));
      const tags = active(p).map((a) => a.icon + ' ' + a.label);
      if (p.rage) tags.unshift(text('狂暴', 'Rage'));
      if (tags.length) card.append(el('p', 'publicTags', tags.join('　')));
      card.append(el('p', '', loc(job.name) + ' · ' + loc(job.skill) + '　' + loc(job.desc)));
      for (const aug of p.augments || [])
        card.append(el('p', '', '◆ ' + loc(aug.name) + '　' + loc(aug.desc)));
      if (pin && !mobile && self && enemy(self, p) && p.hp > 0) {
        const target = el('button', 'lockDesk', text('锁定此目标', 'Target this player'));
        target.onclick = () => {
          close();
          seat.click();
        };
        card.append(target);
      }
    }
    card.toggleAttribute('data-pinned', pin);
    card.classList.remove('belowSeat');
    const phone = arena.hasAttribute('data-phone');
    (phone ? $('moSpace') : arena.querySelector('.tableau')).prepend(card);
    card.hidden = false;
    if (!phone) {
      const field = $('field').getBoundingClientRect();
      const ref = seat?.getBoundingClientRect();
      card.style.left =
        (ref && ref.x + ref.width / 2 < field.x + field.width / 2
          ? field.width - card.offsetWidth - 10
          : 10) + 'px';
    } else {
      card.style.left = '';
      const rect = $('moSpace').getBoundingClientRect();
      card.classList.toggle(
        'belowSeat',
        !!seat && seat.getBoundingClientRect().top < rect.top + rect.height / 2,
      );
    }
  }
  function effectPanel(row, p) {
    row.replaceChildren();
    if (!p || lesson()) return;
    const all = active(p);
    if (p.rage)
      all.push({
        key: 'rage',
        icon: '🔥',
        label: text('狂暴', 'Rage'),
        count: '',
        description: text(
          '造成的伤害增加 30%，受到的伤害减少 20%。',
          'Deal 30% more damage and take 20% less.',
        ),
      });
    for (const item of all) {
      const b = el('button', 'hudEffect');
      const count = String(item.count);
      b.append(
        el('span', 'effectIcon', item.icon),
        el('span', 'effectName', item.label.slice(0, item.label.length - count.length).trim()),
      );
      if (count) b.append(el('strong', '', count));
      b.title = item.label;
      b.setAttribute('aria-label', item.label);
      b.dataset.effect = item.key;
      b.onclick = () => open(null, true, item);
      row.append(b);
    }
  }
  function decorate(root, g, me, turn) {
    close();
    if (game?.game !== g.game || mobile !== (root.id === 'moFloor') || g.winnerId) hideDrawers();
    game = g;
    self = me;
    const phone = root.id === 'moFloor';
    mobile = phone;
    arena.toggleAttribute('data-watching', !me);
    if (phone) mode.hidden = !!me && !me.auto;
    if (!phone) {
      $('deskSelf').hidden = !me;
      arena.querySelector('.vitals').hidden = !me;
    }
    effectPanel(strips[+phone], me);
    arrange[+phone](g.game);
    if (phone && root.matches('.picking'))
      strips[1].querySelectorAll('button').forEach((b) => (b.disabled = true));
    root.classList.remove('pointing');
    if (lesson()) return;
    for (const seat of root.querySelectorAll(desk)) {
      const p = g.players[index(seat)];
      if (phone) {
        const note = seat.querySelector('.moStatus');
        if (note) {
          const tags = active(p);
          const icon = el(
            'small',
            'compactTags',
            (p.rage ? '🔥 ' : '') +
              tags
                .slice(0, 2)
                .map((a) => a.icon + a.count)
                .join(' ') +
              (tags.length > 2 ? '+' : ''),
          );
          icon.setAttribute('aria-label', note.textContent);
          seat.append(icon);
        }
        // Unavailable targets can still be inspected outside the selection step.
        if (seat.disabled && !root.classList.contains('picking')) {
          seat.disabled = false;
          seat.classList.add('inspectOnly');
        }
      } else {
        seat.removeAttribute('data-tip');
        seat.querySelector('.publicFlags')?.remove();
        seat.classList.toggle('eligible', !!(turn && p.hp > 0 && enemy(me, p)));
        const tags = active(p);
        if (tags.length) {
          const flag = el(
            'em',
            'publicFlags',
            tags
              .slice(0, 2)
              .map((a) => a.icon + a.count)
              .join(' ') + (tags.length > 2 ? ' +' : ''),
          );
          flag.setAttribute('aria-label', tags.map((a) => a.label).join('、'));
          seat.append(flag);
        }
      }
    }
    if (phone && !root.classList.contains('picking')) {
      const result = root.querySelector('.playedCard');
      if (result && root.scrollHeight > root.clientHeight) {
        const f = root.getBoundingClientRect(),
          r = result.getBoundingClientRect();
        if (r.bottom > f.bottom) root.scrollTop += r.bottom - f.bottom + 3;
        else if (r.top < f.top) root.scrollTop -= f.top - r.top + 3;
      }
    }
  }
  arena.addEventListener('pointerover', (e) => {
    const seat = e.target.closest(desk);
    if (!seat || mobile || pinned || e.pointerType !== 'mouse' || seat.contains(e.relatedTarget)) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (seat.isConnected) open(seat, false);
    }, 220);
  });
  arena.addEventListener('pointerout', (e) => {
    const seat = e.target.closest(desk);
    if (seat && !pinned && !seat.contains(e.relatedTarget)) close();
  });
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!card.contains(e.target)) close();
    },
    true,
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  window.addEventListener('resize', close);
  arena.addEventListener(
    'click',
    (e) => {
      if (card.contains(e.target)) return;
      const seat = e.target.closest(desk);
      if (!seat || lesson() || arena.classList.contains('giving')) return;
      // Never intercept a legal target, a tutorial action or a synthetic seat click.
      if (
        mobile &&
        (seat.matches('.legal,.marked:not(.inspectOnly)') || $('moFloor').matches('.picking'))
      )
        return;
      if (
        seat.matches('.inspectOnly') ||
        e.target.closest('.moAvatar,.pawn > i,.publicFlags') ||
        (!mobile && self && !enemy(self, game.players[index(seat)]))
      ) {
        e.stopPropagation();
        open(seat, true);
      }
    },
    true,
  );
  new MutationObserver(() => {
    if (!arena.classList.contains('hidden')) return;
    latest = game = self = null;
    close();
    hideDrawers();
  }).observe(arena, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('language-updated', () => {
    close();
    if (self) {
      effectPanel(strips[+mobile], self);
      arrange[+mobile]();
    }
  });
  return {
    playerRow,
    desktop(g, me, turn) {
      latest = [g, me, turn];
      if (!arena.hasAttribute('data-phone')) this.restore();
    },
    restore() {
      if (latest) decorate($('field'), ...latest);
    },
    mobile(s) {
      decorate($('moFloor'), s.g, s.watching ? null : s.me, s.turn);
    },
    hint(node, plan) {
      if (!plan.hit || plan.allFoes) return;
      const mark = (on) => {
        if (node.isConnected) $('field').classList.toggle('pointing', on);
      };
      for (const type of ['pointerenter', 'focus']) node.addEventListener(type, () => mark(true));
      for (const type of ['pointerleave', 'blur']) node.addEventListener(type, () => mark(false));
    },
  };
}
