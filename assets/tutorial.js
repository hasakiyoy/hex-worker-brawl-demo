// A read-only example. Only tutorial navigation is interactive.
function showHostGuide(dialog, api, t, done) {
  const portrait = role => api.portrait({role});
  const role = api.roles.find(job => job.id === 'product');
  const perks = ['vest','stock','reserve'].map(id=>api.perks.find(perk=>perk.id===id));
  const pages = [
    {
      label:t('模式','Mode'), title:t('先选对战模式','Choose a mode'),
      body:t('在大厅点「好友开黑」，切到「创建房间」。第一次玩可以选乱斗，每个人各自为战，留到最后就赢。','Open Play with Friends and select Host. Try a free-for-all first. The last player standing wins.'),
      example:`<div class="hostDuel">${portrait('product')}<b>VS</b>${portrait('qa')}</div>
        <strong>${t('个人乱斗','Free-for-all')}</strong>`,
      tip:t('想一起打老板？选「1v5 BOSS 战」，再选「组队挑战 AI BOSS」。也可以自己当 BOSS。','Want to take on the boss together? Choose 1v5 Boss and team up against the AI, or play as the boss yourself.')
    },
    {
      label:t('建房','Host'), title:t('设好限时，创建房间','Set the timer and host'),
      body:t('先选每次出牌的限时，再点下方「创建房间」。建好后模式会锁定，想换模式要先退出房间。','Set the play timer, then create the room. To switch modes after hosting, leave the room first.'),
      example:`<strong class="hostNumber">60 ${t('秒','s')}</strong><span>${t('每次出牌限时','Time per play')}</span>`,
      tip:t('成功出一张牌，计时就会重新开始。超时会自动交接工作。','Each successful play resets the clock. If time runs out, your turn passes automatically.')
    },
    {
      label:t('邀请','Invite'), title:t('邀请好友，锁定席位','Invite friends and start'),
      body:t('等房间上线，点「复制房号」发给好友。好友在「加入 / 观战」输入四位房号，再点「参战加入」。','When the room is online, use Copy code. Friends enter the four digits under Join / Watch and select Join.'),
      example:`<strong class="hostNumber">0628</strong><span>${t('示例房号 · 无法加入','Example code only')}</span>`,
      tip:t('人齐后，房主点「开始对局」。一个人也能开，空位由 AI 补齐。选角开始后，新来的好友只能观战。','The host selects Start game when ready. You can start alone with AI filling empty seats. Late arrivals can only watch.')
    },
    {
      label:t('选角','Role'), title:t('选角色和牌组，确认开局','Choose your role and confirm'),
      body:t('角色决定天赋，牌组倾向影响抽牌。每个人选好后点「确认选择」。如果改选，记得重新确认。','Your role gives you a talent. Your deck style changes draw odds. Select Confirm pick when ready and confirm again after any changes.'),
      example:`<div class="hostRole">${portrait(role.id)}<div><strong>${api.localize(role.name)}</strong>
        <span>${api.localize(role.skill)} · ${t('救火流','Firefighting')}</span></div></div>`,
      tip:t('全员确认或 120 秒倒计时结束后自动开局。没选角色的玩家会随机获得一个角色。','The game starts when everyone confirms or after 120 seconds. Anyone without a role gets a random one.')
    },
    {
      label:t('海克斯','Perk'), title:t('三选一，准备出牌','Pick one Augment'),
      body:t('开局会出现三个海克斯。每格可以免费刷新一次，再刷一次要花 1 金币。','Choose one of three Augments. Each slot gets one free reroll. A second reroll costs 1 gold.'),
      example:`<div class="hostPerks">${perks.map(p=>`<div>${api.gem(p)}<span>${api.localize(p.name)}</span></div>`).join('')}</div>`,
      tip:t('点「选择此海克斯」锁定强化，等大家选完就能出牌。接下来用固定手牌试试救火流。','Lock in your choice with Take this perk. Play starts once everyone has picked. Next, try a Firefighting combo with a practice hand.')
    }
  ];
  function show(index) {
    const page=pages[index], last=index===pages.length-1;
    dialog.innerHTML=`<div class="schoolHead"><div>
      <span>${t('新手教程 · 建房篇','TUTORIAL · HOST')}　0${index+1} / 05</span>
      <h2 id="lessonTitle" tabindex="-1">${page.title}</h2></div>
      <button data-close aria-label="${t('返回大厅','Back to lobby')}">✕</button></div>
      <div class="schoolBody roomLesson">
        <ol class="roomPath">${pages.map((p,i)=>`<li ${index===i?'aria-current="step"':''}>${p.label}</li>`).join('')}</ol>
        <p>${page.body}</p>
        <div class="hostExample"><small>${t('流程示例','EXAMPLE')}</small>${page.example}</div>
        <p class="roomNote">${page.tip}</p>
      </div>
      <div class="schoolFoot roomNav">
        <button data-back ${index===0?'disabled':''}>${t('上一步','Back')}</button>
        ${last?'':`<button data-pass>${t('跳过建房','Skip setup')}</button>`}
        <button class="go" data-advance>${last?t('学会了，去练出牌','Practice playing'):t('下一步','Next')}</button>
      </div>`;
    const get=selector=>dialog.querySelector(selector);
    get('[data-close]').onclick=()=>dialog.close();
    if(index) get('[data-back]').onclick=()=>show(index-1);
    if(!last) get('[data-pass]').onclick=done;
    get('[data-advance]').onclick=last?done:()=>show(index+1);
    get('#lessonTitle').focus();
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
  const setup = () => showHostGuide(intro,api,t,rules);
  setup();
  intro.showModal();

  function rules() {
    intro.innerHTML = header(1, t('玩法说明','How to play')) + `
      <div class="schoolBody">
        <button data-setup>${t('回看建房指引','Review hosting')}</button>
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
      <div class="schoolFoot"><button data-skip>${t('跳过实战教学','Skip practice')}</button><button data-start class="go">${t('进入教学局 →','Start practice →')}</button></div>`;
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
