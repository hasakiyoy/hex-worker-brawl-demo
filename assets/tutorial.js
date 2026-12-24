import { driver } from './driver-1.14.0/driver.js';

const query = selector => document.querySelector(selector);
let running = false;

// Examples for controls which only exist after a real room has started.
function hostSteps(api, t) {
  const portrait = role => api.portrait({role});
  const role = api.roles.find(job => job.id === 'product');
  const perks = ['vest','stock','reserve'].map(id=>api.perks.find(perk=>perk.id===id));
  const visible = (...selectors) => selectors.map(query).find(el=>el?.getClientRects().length);
  return [
    {
      element: () => visible('#modes','.tabs [data-mode="host"]'),
      title:t('先选对战模式','Choose a mode'),
      body:t('点「好友开黑」，在「创建房间」下选模式。乱斗各自为战，留到最后就赢。','Open Play with Friends and select Host. In a free-for-all, the last player standing wins.'),
      tip:t('1v5 BOSS 战中，你可以当总监，也可以组队挑战 AI 总监。击败对方阵营就赢。','In 1v5 Boss, play as the director or fight the AI director as a team. Defeat the other side to win.')
    },
    {
      element: () => visible(innerHeight<540?'#btnCreateRoom':'#panelHost','.tabs [data-mode="host"]'),
      title:t('设好限时，创建房间','Set the timer and host'),
      body:t('先选每次出牌的限时，再点「创建房间」。建好后模式锁定，想换模式要先退房。','Choose a play timer before creating the room. To change modes later, leave the room first.'),
      tip:t('每成功出一张牌，计时重新开始。超时会自动交接工作。','Each successful play resets the clock. A timeout passes your turn.')
    },
    {
      element: () => visible('#btnCopyRoom','.tabs [data-mode="join"]'),
      title:t('把房号发给好友','Invite friends'),
      body:t('房间上线后点「复制房号」。好友在「加入 / 观战」输入四位房号，点「参战加入」。','Use Copy code once the room is online. Friends enter the four digits under Join / Watch and select Join.'),
      tip:t('房主点「开始对局」后，空位由 AI 补齐，晚来的好友只能观战。一个人也能开。','Start game fills empty seats with AI, even if you’re alone. Late arrivals can only watch.')
    },
    {
      element: () => visible('#shiftBox .dayOptions','#shiftBox'),
      title:t('选角后，确认开局','Pick a role and confirm'),
      sample:`<div class="tourRole">${portrait(role.id)}<span><b>${api.localize(role.name)}</b>${api.localize(role.skill)} · ${t('救火流','Firefighting')}</span></div>`,
      body:t('角色决定天赋，牌组倾向影响抽牌。选好后点「确认选择」，改选后要再确认。','Your role grants a talent. Your deck style changes draw odds. Select Confirm pick again if you change your choice.'),
      tip:t('全员确认或 120 秒到时自动开局。没选角色会随机分配。','Play starts when all confirm or after 120 seconds. Unpicked roles are assigned at random.')
    },
    {
      title:t('开局海克斯，三选一','Choose one Augment'),
      sample:`<div class="tourPerks">${perks.map(p=>`<span>${api.gem(p)}${api.localize(p.name)}</span>`).join('')}</div>`,
      body:t('每格首次刷新免费，再刷一次花 1 金币。点「选择此海克斯」锁定强化。','Each slot has a free reroll. A second costs 1 gold. Select Take this perk to lock it in.'),
      tip:t('等大家选完就能出牌。接下来用固定手牌练一手救火流。','Once everyone picks, you can play. Next, try a Firefighting combo with a practice hand.')
    }
  ];
}

export function openOfficeTutorial(api) {
  if (running) return;
  const en = document.documentElement.lang === 'en';
  const t = (zh, english) => en ? english : zh;
  const {cards, art, fire, start, leave, launch, phone, selection} = api;
  const card = id => cards.find(c => c.id === id);
  const rush = card('day_in'), finish = card('day_fire');
  const pages = hostSteps(api,t);
  const origin = {left:scrollX,top:scrollY,behavior:'instant'};
  const controller = new AbortController();
  let session, observer, raf, target, heading, needsClick, aimed, checkedFree, checkedCost, original;
  const title = (group,text) => `<span class="tourSection">${group}</span>${text}`;
  const action = (key,label) => `<button type="button" data-tour="${key}">${label}</button>`;
  const tour = driver({
    animate:false, overlayColor:'#050820', overlayOpacity:.75, stagePadding:5, stageRadius:12,
    popoverClass:'officeTour', popoverOffset:11, overlayClickBehavior:'none',
    nextBtnText:t('下一步','Next'), prevBtnText:t('上一步','Back'), closeBtnLabel:t('退出教程','Exit tutorial'),
    disableActiveInteraction:true, allowKeyboardControl:false,
    onPopoverRender(dom) {
      dom.wrapper.translate=false;
      dom.description.scrollTop=0;
      dom.wrapper.querySelectorAll('[data-tour]').forEach(b=>{
        b.onclick=()=>actions[b.dataset.tour]();
      });
    },
    onDestroyed(){
      controller.abort();
      clearPractice();
      running=false;
      window.scrollTo(origin);
    }
  });

  const actions = {
    skipHost:()=>tour.moveTo(pages.length),
    review:()=>tour.moveTo(0),
    skipPlay:()=>challenge(false),
    brawl:()=>launchFromTour(0),
    boss:()=>launchFromTour(6)
  };
  function launchFromTour(size){
    tour.destroy();
    launch(size);
  }
  function clearPractice(){
    observer?.disconnect();
    cancelAnimationFrame(raf);
    if (!session) return;
    document.body.classList.remove('inLesson');
    if(api.current(session)) leave();
    session=null;
    target=null;
    heading='';
    needsClick=false;
  }

  function challenge(completed){
    const me=session?.players[0];
    const summary=completed ? t('交接成功！新回合已补牌，咖啡因恢复到 ','Handoff complete! You drew a card. Caffeine is now ')+me.mana+'/'+me.maxMana+t('。','.') : '';
    clearPractice();
    tour.highlight({popover:{
      title:title(t('新手教程 · 自由练习','TUTORIAL · FREE PLAY'),t('挑战 AI','Challenge AI')),
      description:`${summary?`<p class="tourNote">${summary}</p>`:''}
        <p>${t('先选角色，再选海克斯。每次出牌有 60 秒，超时自动交接工作。','Choose a role and an Augment. Each play resets the 60-second timer. A timeout passes your turn.')}</p>
        <div class="tourChoices">${action('brawl',t('自由乱斗','Free-for-all'))}${action('boss',api.raid?t('挑战 AI BOSS','Face AI Boss'):t('我当 BOSS','Play as Boss'))}</div>`,
      showButtons:['next','previous','close'], disableButtons:[],
      prevBtnText:t('再练一次','Practice again'),nextBtnText:t('返回大厅','Lobby'),
      onPrevClick:practice,onNextClick:()=>tour.destroy()
    }});
  }

  function practice(){
    checkedFree=checkedCost=aimed=false;
    session=start([rush,finish],card('day_task'));
    const foe=session.players[1];
    original={hp:foe.hp,shield:foe.shield};
    document.body.classList.add('inLesson');
    observer=new MutationObserver(refresh);
    for(const id of ['handRow','moCards','field','moFloor'])
      observer.observe(document.getElementById(id),{childList:true});
    update();
    refresh();
  }
  // The arena redraws the hand and seats after actions. Re-anchor to the live node.
  function refresh(){
    if(!session)return;
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(update);
  }
  function point(el,text,message,advance,actionable=true){
    if(!el || !el.getClientRects().length)return;
    if(target===el && heading===text)return;
    target=el;
    heading=text;
    needsClick=actionable && !advance;
    const n=session.activeIdx!==0?5:checkedCost?4:session.players[0].cardsPlayedThisTurn===2?3:checkedFree?2:1;
    tour.highlight({
      element:el,disableActiveInteraction:!needsClick,focus:needsClick?'element':'popover',
      popover:{
        popoverClass:'officeTour tourPractice',side:'top',align:'center',
        title:title(t('实战练习','PRACTICE')+'　'+n+' / 5',text),
        description:`<p>${message}</p>${action('skipPlay',t('跳过实战','Skip practice'))}`,
        showButtons:advance?['next','close']:['close'],
        nextBtnText:advance?.[0],onNextClick:advance?.[1]
      }
    });
  }
  function update(){
    if(!session)return;
    if(!api.current(session)){tour.destroy();return}
    if(session.roundNum>1){challenge(true);return}
    const [me,opponent]=session.players;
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
  // Allow only the current action and the game's phone-to-desktop forwarding.
  function guard(event){
    if(event.target.closest?.('.officeTour'))return;
    if(!event.isTrusted && needsClick && ((target?.id==='moEnd' && event.target.id==='btnEndTurn') ||
       (target?.matches('[data-seat]') && event.target.matches('.opp-seat'))))return;
    if(!needsClick || !target?.contains(event.target)){
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if(event.type==='click'){
      if(target.matches('[data-seat],[data-desk]'))aimed=true;
      refresh();
    }
  }
  function keydown(event){
    if(event.key==='Escape'){
      event.preventDefault();
      event.stopImmediatePropagation();
      tour.destroy();
      return;
    }
    const box=query('.officeTour');
    if(!box)return;
    const buttons=[...box.querySelectorAll('button')].filter(b=>!b.disabled && b.getClientRects().length);
    if(event.key==='Tab'){
      if(needsClick && target?.tabIndex>=0)buttons.unshift(target);
      const i=buttons.indexOf(document.activeElement);
      event.preventDefault();
      event.stopImmediatePropagation();
      buttons[(i+(event.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus({preventScroll:true});
    }else if(['ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();
      event.stopImmediatePropagation();
      if(!session && tour.getActiveIndex()!=null){
        const key=event.key==='ArrowRight'?'next':'prev';
        buttons.find(b=>b.classList.contains('driver-popover-'+key+'-btn'))?.click();
      }
    }else if(event.key==='Enter'||event.key===' '){
      if(!box.contains(event.target)&&!(needsClick && target?.contains(event.target))){
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }
  }
  const example=(c,img,name,effect)=>`<div><div class="tourArt">${img}<b>${c.cost}</b></div>
    <strong>${name}</strong><p>${effect}</p></div>`;
  const steps=pages.map((page,index)=>({
    element:page.element,
    // Leave space for Driver above the highlighted row on short screens.
    onHighlightStarted(el){
      if(el && innerHeight<940)el.scrollIntoView({block:'end',behavior:'instant'});
    },
    popover:{
      popoverClass:'officeTour tourSetup',align:'center',side:'top',
      title:title(t('建房指引','HOST GUIDE')+'　'+(index+1)+' / '+pages.length,page.title),
      description:`${page.sample||''}<p>${page.body}</p><p class="tourNote">${page.tip}</p>
        ${index<pages.length-1?action('skipHost',t('跳过建房','Skip setup')):''}`,
      nextBtnText:index===pages.length-1?t('学习出牌','Learn to play'):undefined
    }
  }));
  steps.push({
    popover:{
      title:title(t('新手教程 · 玩法','TUTORIAL · BASICS'),t('出牌和交接工作','Play a card and hand off')),
      description:`<p>${t('心态降到 0 就出局。护盾先抵挡普通伤害，剩余伤害扣心态。','At zero Sanity you’re out. Shield blocks normal damage before you lose Sanity.')}</p>
        <p class="tourNote">${t('左上角的数字是咖啡因费用，0 费牌可以免费打。','The number at the top left is the Caffeine cost. Zero-cost cards are free.')}</p>
        <div class="tourCombo">
        ${example(rush,art(rush),t(rush.name,'Rush Order'),t('加 1 护盾，攒 2 件待办。','Gain 1 Shield and 2 Tasks.'))}
        ${example(finish,'<img src="'+fire+'" alt="">',t(finish.name,'Fire Drill'),t('基础伤害 2，清空待办，每件再加 2。','Deal 2 plus 2 for each Task spent. Spend all Tasks.'))}</div>
        <p>${t('练习不限时。打完牌后，点「交接工作」结束回合。','Practice has no timer. Select Hand Off to end your turn.')}</p>
        ${action('review',t('回看建房','Review setup'))}${action('skipPlay',t('跳过实战','Skip practice'))}`,
      doneBtnText:t('进入教学局','Start practice'),onNextClick:practice
    }
  });
  tour.setSteps(steps);
  running=true;
  const capture={capture:true,signal:controller.signal};
  for(const name of ['pointerdown','click'])document.addEventListener(name,guard,capture);
  window.addEventListener('keydown',keydown,capture);
  window.addEventListener('resize',()=>{
    if(session)return refresh();
    const step=tour.getActiveIndex();
    if(step!=null && step<pages.length)tour.moveTo(step);
  },{signal:controller.signal});
  tour.drive();
}
