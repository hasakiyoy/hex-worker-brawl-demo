// View-only controls. Keep the engine’s seat selection, visibility and actions.
import { glossary } from './office-help.js?v=table1';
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
export function installTable({ role, enemy, translate }) {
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
  $('effects').after(pool);
  function fitReports() {
    if (!arena.hasAttribute('data-phone') || arena.classList.contains('hidden')) return;
    const space = $('moSpace').getBoundingClientRect();
    arena.style.setProperty('--report-right', Math.max(8, innerWidth - space.right + 8) + 'px');
    arena.style.setProperty('--report-width', Math.max(0, space.width - 16) + 'px');
    arena.style.setProperty(
      '--report-height',
      Math.max(0, space.bottom - 22 - $('openOffice').getBoundingClientRect().top) + 'px',
    );
  }
  for (const pane of [panel, log])
    pane.addEventListener('beforetoggle', (e) => {
      if (e.newState === 'open') {
        close();
        fitReports();
      }
    });
  new ResizeObserver(fitReports).observe($('moSpace'));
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
  arena.querySelector('.tools').append(strips[0]);
  $('moTurn').append(strips[1]);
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
      const b = el('button', 'hudEffect', item.icon + ' ' + item.count);
      b.setAttribute('aria-label', item.label);
      b.dataset.effect = item.key;
      b.onclick = () => open(null, true, item);
      row.append(b);
    }
  }
  function decorate(root, g, me, turn) {
    close();
    game = g;
    self = me;
    const phone = root.id === 'moFloor';
    mobile = phone;
    effectPanel(strips[+phone], me);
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
    log.hidePopover();
    panel.hidePopover();
  }).observe(arena, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('language-updated', () => {
    close();
    if (self) effectPanel(strips[+mobile], self);
  });
  return {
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
