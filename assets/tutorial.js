// Keep the entire rehearsal inside the tutorial. Never create a peer, copy a
// code to the clipboard, or write the player's real lobby or guide state.
function rehearseRoom(dialog, api, t, done) {
  const modes = [t('乱斗','Brawl'),t('我当 BOSS','Play as Boss'),t('组队挑战 AI BOSS','Face AI Boss')];
  const stages = [t('选模式','Mode'),t('建房','Room'),t('邀好友','Invite'),t('选角色','Role'),t('海克斯','Augment')];
  const jobs = ['product','data','qa'].map(id=>api.roles.find(job=>job.id===id));
  const perks = ['vest','stock','reserve','health','fish_master','ppt_storm'].map(id=>api.perks.find(perk=>perk.id===id));
  const styles = [
    [t('救火流','Firefighting'),t('更容易抽到过牌卡，攒待办打爆发。','Draw more cards and save Tasks for a burst.')],
    [t('输出流','Offense'),t('单攻和群攻牌权重提高，伤害数值不变。','Favors attacks without changing their damage.')],
    [t('协作流','Teamwork'),t('更容易抽到护盾牌，适合保护队友。','Favors Shield cards to protect your team.')],
    [t('准点下班流','On Time'),t('更容易抽到控制牌，能延后和清理压力。','Favors control cards. Defer and clear Stress.')],
    [t('自由抽牌','Free Draw'),t('常规牌没有类型加成，也没有专属补给。','No type boost or exclusive supply.')]
  ];
  const seconds = [15,0,30,60,90];
  const timeName = time => time ? time+t(' 秒',' s') : t('不限时','Unlimited');
  let mode=0, limit=60, invited=false, role=0, style=0, step=0;
  const slots=[0,1,2];
  const get = selector=>dialog.querySelector(selector);
  const text = api.localize;
  function button(key,index,label,current) {
    return `<button type="button" data-${key}="${index}" aria-pressed="${index===current}">${label}</button>`;
  }
  function show(next,focus) {
    step=next;
    let content, action;
    if(step===0) {
      content=`<p>${t('在大厅点「好友开黑」→「创建房间」标签，先选一个模式。','In the lobby, choose Friends → Host, then pick a mode.')}</p>
        <div class="roomPair">
          ${button('modepick',0,`<b>${modes[0]}</b><small>${t('各自为战，留到最后','Last worker standing')}</small>`,mode?1:0)}
          ${button('modepick',1,`<b>1v5 BOSS</b><small>${t('一名总监对战五人','One director vs. five')}</small>`,mode?1:0)}
        </div>
        ${mode?`<div class="roomPair">${button('side',1,modes[1],mode)}${button('side',2,modes[2],mode)}</div>`:''}
        <p class="roomNote">${t('这里只演练流程，不会联网建房。学会建房后，接着练习出牌和交接工作。','Practice offline without creating a real room. Next, learn to play cards and hand off.')}</p>`;
      action=t('下一步 · 建房','Room settings →');
    } else if(step===1) {
      content=`<p>${t('建房后模式就锁定了。先选好每次出牌的时间，再点「创建房间」。','The mode locks when you create the room. Set the play timer first.')}</p>
        <div class="roomBrief"><b>${modes[mode]}</b>
          <label>${t('每次出牌限时','Play timer')}
          <select data-time>${seconds.map(n=>`<option value="${n}" ${limit===n?'selected':''}>${timeName(n)}</option>`).join('')}</select></label>
        </div><p class="roomNote">${t('设置限时后，每次出牌成功都会重新计时。超时会自动交接工作。','With a timer, each play restarts the clock. A timeout hands off your turn.')}</p>`;
      action=t('创建房间','Create Room');
    } else if(step===2) {
      content=`<p>${t('房间上线后，点「复制房号」发给好友。好友在「加入 / 观战」输入四位房号，点「参战加入」。','Share your code once the room is online. Friends enter the four digits under Join / Watch and join as players.')}</p>
        <div class="roomBrief"><b>${modes[mode]} · ${timeName(limit)}</b>
          <div class="roomCode"><span>${t('演练房号（不可加入）','Practice code only')}<strong>0628</strong></span>
          <button data-invite ${invited?'disabled':''}>${invited?t('已模拟邀请 ✓','Invited ✓'):t('复制房号（演练）','Practice copying')}</button></div>
          <span role="status">${invited?t('陪练小周已加入练习房。','Your practice partner joined.'):t('你是房主，可以独自开局。','You are the host. You can also start solo.')}</span>
        </div><p class="roomNote">${t('点「开始对局」就会锁定席位，空位补 AI。之后加入的好友只能观战。','Start Match locks the seats and fills vacancies with AI. Late arrivals can only watch.')}</p>`;
      action=t('开始对局','Start Match');
    } else if(step===3) {
      const job=jobs[role];
      content=`<p>${t('每个人都要选自己的角色和牌组倾向。这里用三名角色演练，点头像查看天赋。','Everyone picks a role and a deck style. Try one of these three roles to see their talents.')}</p>
        <div class="roomRoles">${jobs.map((j,i)=>button('jobpick',i,api.portrait({role:j.id})+text(j.name),role)).join('')}</div>
        <p class="roomNote"><b>${text(job.skill)}</b> · ${text(job.desc)}</p>
        <label class="roomStyle">${t('牌组倾向','Deck style')}<select data-style>${styles.map(([name],i)=>`<option value="${i}" ${style===i?'selected':''}>${name}</option>`).join('')}</select></label>
        <p data-style-tip>${styles[style][1]}</p>
        <p class="roomNote">${t('全员确认或 120 秒到时进入开局倒计时。改选后记得再确认。','The countdown starts when everyone confirms or after 120 seconds. Confirm again if you change your pick.')}</p>`;
      action=t('确认选择','Confirm choice');
    } else {
      content=`<p>${t('开局海克斯三选一。每格第一次刷新免费，再刷一次花 1 金币。点「选择此海克斯」锁定，等全员选完就能出牌。','Pick one Augment. Each slot has a free reroll, then one for 1 gold. Lock in your pick and wait for everyone to start playing.')}</p>
        <div class="roomPerks">${slots.map((id,i)=>{
          const perk=perks[id];
          return `<div>${api.gem(perk)}<div><b>${text(perk.name)}</b><p>${text(perk.desc)}</p></div>
            <button data-refresh="${i}" ${id>=3?'disabled':''}>${id>=3?t('已试刷','Rerolled'):t('免费刷新','Free reroll')}</button>
            <button class="go" data-lock="${i}" aria-label="${t('选择此海克斯','Take this perk')} · ${text(perk.name)}">${t('选择此海克斯','Take this perk')}</button></div>`;
        }).join('')}</div>`;
    }
    dialog.innerHTML=`<div class="schoolHead"><div><span>${t('新手教程 · 建房篇','TUTORIAL · HOST')}　0${step+1} / 05</span>
      <h2 id="lessonTitle" tabindex="-1">${t('建房指引','Host guide')} · ${stages[step]}</h2></div>
      <button data-close aria-label="${t('返回大厅','Back to lobby')}">✕</button></div>
      <div class="schoolBody roomLesson">
        <ol class="roomPath">${stages.map((title,i)=>`<li ${step===i?'aria-current="step"':''}>${title}</li>`).join('')}</ol>
        ${content}
      </div>
      <div class="schoolFoot roomNav">
        ${step?'<button data-back>'+t('上一步','Back')+'</button>':''}
        <button data-pass>${t('跳过建房','Skip setup')}</button>
        ${action?'<button class="go" data-advance>'+action+'</button>':''}
      </div>`;
    get('[data-close]').onclick=()=>dialog.close();
    get('[data-pass]').onclick=()=>done('');
    if(step) get('[data-back]').onclick=()=>show(step-1);
    if(action) get('[data-advance]').onclick=()=>show(step+1);
    dialog.querySelectorAll('[data-modepick],[data-side]').forEach(b=>b.onclick=()=>{
      const nextMode=b.dataset.side ? Number(b.dataset.side) : Number(b.dataset.modepick) ? (mode||1) : 0;
      if(mode!==nextMode) invited=false;
      mode=nextMode;
      show(0,b.hasAttribute('data-side')?'[data-side][aria-pressed=true]':'[data-modepick][aria-pressed=true]');
    });
    if(step===1) get('[data-time]').onchange=e=>{limit=Number(e.target.value)};
    if(step===2 && !invited) get('[data-invite]').onclick=()=>{invited=true;show(2,'[data-advance]')};
    if(step===3) {
      get('[data-style]').onchange=e=>{style=Number(e.target.value);get('[data-style-tip]').textContent=styles[style][1]};
      dialog.querySelectorAll('[data-jobpick]').forEach(b=>b.onclick=()=>{
        role=Number(b.dataset.jobpick);show(3,'[data-jobpick][aria-pressed=true]');
      });
    }
    if(step===4) {
      dialog.querySelectorAll('[data-refresh]').forEach((b,i)=>b.onclick=()=>{
        if(slots[i]<3){slots[i]+=3;show(4,'[data-lock="'+i+'"]')}
      });
      dialog.querySelectorAll('[data-lock]').forEach((b,i)=>b.onclick=()=>{
        done([modes[mode],text(jobs[role].name),styles[style][0],text(perks[slots[i]].name)].join(' · '));
      });
    }
    if(dialog.open) get(focus||'#lessonTitle').focus();
  }
  show(0);
}

// Demo uses the regular arena for this drill. Only the deal and the teacher's
// instructions are scripted. Mana, damage and turn changes come from the game.
export function openOfficeTutorial(api) {
  const {cards, art, fire, start, leave, launch, phone, selection} = api;
  const en = document.documentElement.lang === 'en';
  const t = (zh, english) => en ? english : zh;
  const query = selector => document.querySelector(selector);
  const card = id => cards.find(c => c.id === id);
  const rush = card('day_in'), finish = card('day_fire');
  const intro = document.createElement('dialog');
  intro.id = 'shiftSchool';
  intro.setAttribute('translate', 'no');
  intro.setAttribute('aria-labelledby', 'lessonTitle');
  const header = (step, title) => `<div class="schoolHead"><div><span>${t('新手教程 · 实战篇','TUTORIAL · PLAY')}　0${step} / 03</span><h2 id="lessonTitle">${title}</h2></div><button data-close aria-label="${t('返回大厅','Back to lobby')}">✕</button></div>`;
  const example = (c, img, name, effect) => `<article><div class="lessonArt">${img}<b>${c.cost}</b></div><h3>${name}</h3><p>${effect}</p></article>`;
  document.body.append(intro);
  intro.onclose = () => intro.remove();
  const setup = () => rehearseRoom(intro,api,t,rules);
  setup();
  intro.showModal();

  function rules(summary) {
    intro.innerHTML = header(1, t('玩法说明','How to play')) + `
      <div class="schoolBody">
        ${summary ? '<div class="schoolResult"><b>✓ '+t('建房演练完成','Room practice complete')+'</b><p data-summary></p><p>'+t('接下来用固定手牌练习救火流，演练选择不会带入教学局。','The drill uses fixed cards. Your setup choices stay in the rehearsal.')+'</p></div>' : ''}
        <button data-setup>${t('重练建房指引','Practice hosting again')}</button>
        <p>${t('乱斗中，留到最后就赢。BOSS 战中，一名总监对抗五名挑战者，击败对方阵营就赢。','In Brawl, be the last one standing. In Boss, one director faces five challengers. Defeat the other side to win.')}</p>
        <dl>
          <div><dt>${t('心态','Sanity')}</dt><dd>${t('降到 0 就出局。','At zero you’re out.')}</dd></div>
          <div><dt>${t('护盾','Shield')}</dt><dd>${t('先挡攻击，剩下的扣心态。','Blocks hits before you lose Sanity.')}</dd></div>
          <div><dt>${t('咖啡因','Caffeine')}</dt><dd>${t('出牌消耗的点数。牌面左上角是费用，0 费牌不消耗咖啡因。','Pay the cost at the top left of each card. A zero-cost card is free.')}</dd></div>
        </dl>
        <h3>${t('练一手救火流','Practice the Firefighter combo')}</h3>
        <div class="lessonCombo">
          ${example(rush, art(rush), t(rush.name,'Rush Order'),t('获得 1 点护盾，攒 2 件待办。','Gain 1 Shield and 2 Tasks.'))}
          <i>→</i>
          ${example(finish, '<img src="'+fire+'" alt="">', t(finish.name,'Fire Drill'),t('消耗全部待办。基础攻击 2 点，每件待办再加 2 点。','Spend all Tasks. Attack for 2 plus 2 per Task.'))}
        </div>
        <p>${t('打完牌，点「交接工作」结束回合。教学局不限时，可以慢慢试。','Tap Hand Off to end your turn. Take your time in practice.')}</p>
      </div>
      <div class="schoolFoot"><button data-skip>${t('直接打 AI','Skip to AI')}</button><button data-start class="go">${t('进入教学局 →','Start practice →')}</button></div>`;
    if(summary) intro.querySelector('[data-summary]').textContent=summary;
    intro.querySelector('[data-setup]').onclick=setup;
    intro.querySelector('#lessonTitle').tabIndex=-1;
    intro.querySelector('#lessonTitle').focus();
    intro.querySelector('[data-close]').onclick = () => intro.close();
    intro.querySelector('[data-start]').onclick = () => {intro.close(); practice()};
    intro.querySelector('[data-skip]').onclick = () => {intro.close(); challenge()};
  }

  function challenge(summary) {
    const dialog = document.createElement('dialog');
    dialog.id = 'shiftSchool';
    dialog.setAttribute('translate','no');
    dialog.setAttribute('aria-labelledby','lessonTitle');
    dialog.innerHTML = header(3,t('挑战 AI','Challenge AI')) + `
      <div class="schoolBody">
        ${summary ? '<div class="schoolResult"><b>✓ '+t('交接成功','Handoff complete')+'</b><p>'+summary+'</p></div>' : ''}
        <h3>${t('选一个模式开打','Pick a mode')}</h3>
        <p>${t('先选角色，再从三个海克斯里选一个强化。每次出牌有 60 秒，成功出牌会重新计时。超时自动交接工作，下一轮仍由你操作。','Pick a role and one of three Augments. Each play resets the 60-second timer. A timeout passes this turn only.')}</p>
        <div class="schoolModes">
          <button data-try="0"><b>${t('自由乱斗','Brawl')}</b><span>${t('各自为战，最后一人获胜','Every worker for themselves')}</span><i>→</i></button>
          <button data-try="6"><b>${api.raid ? t('挑战 AI BOSS','Face AI Boss') : t('我当 BOSS','Play as Boss')}</b><span>${t('总监对抗五名挑战者','One director vs. five challengers')}</span><i>→</i></button>
        </div>
      </div>
      <div class="schoolFoot"><button data-replay>${t('再练一次','Practice again')}</button><button data-home>${t('返回大厅','Lobby')}</button></div>`;
    document.body.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.querySelectorAll('[data-home],[data-close]').forEach(b => b.onclick = () => dialog.close());
    dialog.querySelector('[data-replay]').onclick = () => {dialog.close();practice()};
    dialog.querySelectorAll('[data-try]').forEach(b => b.onclick = () => {dialog.close();launch(Number(b.dataset.try))});
    dialog.showModal();
  }

  function practice() {
    const session = start([rush,finish],card('day_task'));
    const [me,opponent] = session.players;
    const original = {hp:opponent.hp, shield:opponent.shield};
    const ctrl = new AbortController();
    const ui = document.createElement('div');
    ui.id='lessonOverlay';
    ui.setAttribute('translate','no');
    ui.innerHTML=`<div class="lessonRing"></div><aside aria-label="${t('教学局','Practice')}">
      <div class="coachTop"><b>${t('教学局','PRACTICE')}　02 / 03</b><button data-exit>${t('退出教程','Exit')}</button></div>
      <div role="status"><strong></strong><p></p></div>
      <footer><button data-next></button><button data-jump>${t('跳过教学局','Skip practice')}</button></footer></aside>`;
    document.body.append(ui);
    document.body.classList.add('inLesson');
    const ring=ui.firstElementChild, tip=ui.querySelector('aside'), next=ui.querySelector('[data-next]');
    let checkedFree=false, aimed=false, checkedCost=false, active, previous, raf, needsClick=false;
    function stop(go,completed=false) {
      if (ctrl.signal.aborted) return;
      ctrl.abort();
      cancelAnimationFrame(raf);
      ui.remove();
      document.body.classList.remove('inLesson');
      leave();
      if(go) challenge(completed ? t('又轮到你了。新回合已补牌，咖啡因恢复到 '+me.mana+'/'+me.maxMana+'。','After your rival plays, you draw and refill Caffeine. You now have '+me.mana+'/'+me.maxMana+'.') : '');
    }
    ui.querySelector('[data-exit]').onclick=()=>stop(false);
    ui.querySelector('[data-jump]').onclick=()=>stop(true);
    function point(target,heading,message,advance,action=true) {
      if(!target) return;
      active=target;
      needsClick=action && !advance;
      const changed=previous!==heading;
      if(changed){
        previous=heading;
        tip.querySelector('strong').textContent=heading;
        tip.querySelector('p').textContent=message;
        next.hidden=!advance;
        next.textContent=advance ? advance[0] : '';
        next.onclick=advance ? advance[1] : null;
        tip.scrollTop=0;
        target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
        const focus=advance ? next : target;
        if(focus.tabIndex>=0)focus.focus({preventScroll:true});
      }
      const rect=target.getBoundingClientRect();
      const pad=5, margin=9, width=window.innerWidth, height=window.innerHeight;
      const left=Math.max(3,rect.left-pad), right=Math.min(width-3,rect.right+pad);
      const top=Math.max(3,rect.top-pad), bottom=Math.min(height-3,rect.bottom+pad);
      Object.assign(ring.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
      const center=(left+right)/2;
      const w=tip.offsetWidth;
      const above=top-22, below=height-bottom-22;
      const under=above<tip.scrollHeight+8 && below>above;
      const x=Math.max(margin,Math.min(width-w-margin,center-w/2));
      tip.style.maxHeight=Math.max(85,under?below:above)+'px';
      tip.style.left=x+'px';
      tip.style.top=(under ? bottom+12 : Math.max(margin,top-tip.offsetHeight-12))+'px';
      tip.style.setProperty('--marker',Math.min(w-20,Math.max(20,center-x))+'px');
      tip.classList.toggle('below',under);
    }
    // Match the current DOM instead of retaining a stale card node after a render.
    function update(){
      if(ctrl.signal.aborted)return;
      if(!api.current(session)){stop(false);return}
      if(session.roundNum>1){stop(true,true);return}
      const small=phone(), energy=query(small?'#moWallet .energy':'.vitals .energy');
      const enemy=query(small?'#moFloor [data-desk="1"]':'#field [data-seat="1"]');
      const first=query(small?'#moCards [data-hand="0"]':'#handRow .card-item');
      const mana=me.mana+'/'+me.maxMana;
      if(session.activeIdx!==0){
        point(enemy,t('交接成功，轮到陪练','Your rival’s turn'),t('看看对手怎样出牌，下一轮你会补牌。','Watch your rival play. You draw next turn.'),null,false);
      }else if(me.cardsPlayedThisTurn===1 && !checkedFree){
        point(energy,t('咖啡因还剩 '+mana,'Caffeine left: '+mana),t('「接下急单」是 0 费牌，没花咖啡因。你攒了 '+me.todo+' 件待办，还能再出牌。','That card cost 0. You have '+me.todo+' Tasks and can still play.'),[t('继续 →','Next →'),()=>{checkedFree=true;update()}]);
      }else if(me.cardsPlayedThisTurn===2){
        const shield=original.shield-opponent.shield, loss=original.hp-opponent.hp;
        if(!checkedCost)point(energy,t('咖啡因剩余 '+mana,'Caffeine left: '+mana),t('「集中救火」花了 1 点。对手的护盾挡住 '+shield+' 点，实际扣了 '+loss+' 点心态。咖啡因用完了，仍能打 0 费牌。','You spent 1. Shield blocked '+shield+' and Sanity fell by '+loss+'. At zero Caffeine, free cards still work.'),[t('怎么结束回合？','How do I finish?'),()=>{checkedCost=true;update()}]);
        else point(query(small?'#moEnd':'#btnEndTurn'),t('点击「交接工作」','Tap Hand Off'),t('手牌已打完。点高亮按钮结束回合，轮到对手行动。','Your hand is empty. Press the highlighted button to pass your turn.'));
      }else{
        const firstPlay=me.cardsPlayedThisTurn===0;
        const selected=small && selection().c===me.hand[0];
        if(!firstPlay && (small ? selected && selection().need==='foe' : !aimed)){
          point(enemy,t('点对手，锁定目标','Tap your rival'),t('对手有 '+opponent.shield+' 点护盾。攻击先扣护盾，剩下的扣心态。','Their '+opponent.shield+' Shield blocks damage before Sanity drops.'));
        }else if(selected){
          point(query('#moPlay'),t('点「出牌」','Tap Play'),firstPlay?t('确认打出这张 0 费牌。','Play this free card.'):t('花 1 点咖啡因，消耗待办发起攻击。','Spend 1 Caffeine and use your Tasks to attack.'));
        }else if(firstPlay){
          point(first,t('先点「接下急单」','Tap Rush Order'),t('看左上角的 0。打出它不花咖啡因，还能攒 2 件待办。','The 0 at the top left means free. Play it to collect 2 Tasks.'));
        }else{
          point(first,t('点「集中救火」','Tap Fire Drill'),t('这张牌要 1 点咖啡因。用刚攒的 '+me.todo+' 件待办增强攻击。','This costs 1 Caffeine. Spend your '+me.todo+' Tasks to boost the attack.'));
        }
      }
    }
    function refresh(){
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(update);
    }
    function guard(e){
      if(ui.contains(e.target))return;
      if(!e.isTrusted && ((active?.id==="moEnd" && e.target.id==="btnEndTurn") || (active?.matches("[data-seat]") && e.target.matches(".opp-seat")))) return;
      if(!needsClick || !active?.contains(e.target)){
        e.preventDefault();e.stopImmediatePropagation();return;
      }
      if(e.type==='click'){
        if(active.matches('[data-seat],[data-desk]'))aimed=true;
        refresh();
      }
    }
    for(const name of ['pointerdown','click'])document.addEventListener(name,guard,{capture:true,signal:ctrl.signal});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();stop(false);return}
      if(e.key==='Tab'){
        const buttons=[...(needsClick?[active]:[]),...tip.querySelectorAll('button:not([hidden])')].filter(Boolean);
        e.preventDefault();
        buttons[(buttons.indexOf(document.activeElement)+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true});
      }
    },{capture:true,signal:ctrl.signal});
    const observer=new MutationObserver(refresh);
    for(const id of ['handRow','moCards','field','moFloor'])observer.observe(document.getElementById(id),{childList:true});
    ctrl.signal.addEventListener('abort',()=>observer.disconnect());
    window.addEventListener('resize',refresh,{signal:ctrl.signal});
    window.addEventListener('scroll',refresh,{capture:true,signal:ctrl.signal});
    refresh();
  }
}
