// 下车后沿用当前订单和游戏时钟。商家与小区只描述场景，移动、读档和离场共用这一套规则。
const inside = (() => {
  'use strict';
  const ink='#17203b', cream='#fff7da', lemon='#ffdc50';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

  // 像素小图的坐标使用画布原生尺寸，人物一律以鞋底为锚点。
  function rect(c,x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function text(c,label,x,y,color=ink,size=12) {
    c.fillStyle=color;
    c.font=size+'px Delivery, "Microsoft YaHei", sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(label,Math.round(x),Math.round(y));
  }

  // 店内的木饰面、拼砖和入口地垫是默认底图。室外场景可整面覆盖。
  function floor(c) {
    rect(c,0,0,320,60,'#ae6248');
    for(let x=0;x<320;x+=16) {
      rect(c,x,0,14,58,'#cb8155');rect(c,x,0,2,58,'#e19868');
    }
    rect(c,0,51,320,9,'#713e3e');rect(c,0,52,320,2,'#ebac72');
    rect(c,0,60,320,120,'#c6936e');
    for(let y=60;y<180;y+=16) for(let x=0;x<320;x+=32) {
      rect(c,x+1,y+1,31,15,(x/32+(y-60)/16)%2?'#f4d8a4':'#efd09d');
      rect(c,x+1,y+1,31,1,'#ffeabd');
    }
    rect(c,0,60,320,5,'#46233c32');
    rect(c,125,163,70,17,'#603338');rect(c,127,165,66,15,'#c95c42');
    for(let x=129;x<193;x+=4)rect(c,x,167,2,13,'#a4473c');
    rect(c,128,166,64,1,'#ffac63');
  }

  // 店员与骑手共享站姿，步行时左右腿交替迈出。骑手独有黄头盔、眼镜和随身餐袋。
  function person(c,x,y,shirt='#64b6bf',hair='#363052',rider=false,step=0,face=0,bag=false) {
    const skin='#ffd293';
    c.save();c.translate(Math.round(x),Math.round(y));
    if(face<0)c.scale(-1,1);
    const box=(x,y,w,h,color)=>rect(c,x,y,w,h,color);
    box(-8,-2,16,3,'#35274245');
    for(const side of [-1,1]){
      const leg=side*3+side*step, lift=step*side<0?1:0;
      box(leg-2,-7,5,7-lift,ink);box(leg-1,-6,3,3,'#435378');
      box(leg-1,-2-lift,4,1,rider?cream:'#7993b0');
    }
    c.translate(0,step?-1:0);
    box(-6,-13,12,9,ink);box(-5,-12,10,7,shirt);
    box(-1,-12,2,6,ink);box(-5,-7,10,1,cream);
    for(const side of [-1,1]){
      const arm=6*side;
      box(arm-2,-12,4,7,ink);box(arm-1,-11,2,3,shirt);
      box(arm-1,-8,2,2,skin);
    }
    if(bag){
      box(6,-6,6,4,ink);box(4,-5,10,6,ink);box(5,-4,8,4,cream);
      box(7,-3,4,2,'#df5138');box(8,-7,2,1,skin);
    }
    box(-7,-21,14,11,ink);box(-5,-23,10,14,ink);
    box(-6,-19,12,7,skin);box(-4,-12,8,2,'#ec955c');
    box(-6,-21,12,5,hair);box(-5,-22,10,2,hair);
    box(-6,-17,2,4,hair);box(5,-17,1,3,hair);
    if(rider){
      box(-7,-23,14,5,ink);box(-5,-25,10,2,ink);box(-3,-26,6,1,ink);
      box(-6,-22,12,4,'#ee8522');box(-4,-24,8,5,lemon);
      box(-2,-25,4,2,lemon);box(-5,-22,10,3,lemon);
      box(-3,-23,3,1,cream);box(-7,-20,16,3,ink);box(-6,-20,14,2,lemon);
      box(-4,-17,9,4,ink);box(-3,-16,3,2,'#c3ebed');box(2,-16,2,2,'#c3ebed');
    }
    const offset=face?1:0;
    box(-3+offset,-16,1,2,ink);box(2+offset,-16,1,2,ink);
    box(offset,-12,2,1,'#813842');c.restore();
  }

  // 在指定地点打开订单 o，r 为当前骑手存档。退出只保存现场；完成才把订单交回外层结算。
  function open(r,o,ui,done) {
    const {sheet,add,button}=ui;
    const stage=[o.picked,o.to,o.changes].join(':');
    // 取餐、送餐和改址各有独立现场；切到另一单或刷新时仍能从原处接着走。
    if(o.inside?.stage!==stage || !o.inside.state || typeof o.inside.state!=='object') {
      o.inside={stage,x:160,y:151,state:{}};
    }
    const player=o.inside;
    const source=o.picked?doors:shops;
    const keys=new Set();
    const events=new AbortController();
    let scene,goal,frame,last=performance.now(),time=0,elapsed=0,until=0,face=0,stride=0;
    const motion=!document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    ui.panel('',false);
    const head=sheet.querySelector('.sheet-head'),title=head.querySelector('h2');
    const clock=add('span',head,'','walk-clock');
    const field=add('div',sheet,'','walk-field');
    const yard=add('div',field,'','walk-yard');
    const canvas=add('canvas',yard,'');
    canvas.width=320;canvas.height=180;canvas.tabIndex=0;
    canvas.setAttribute('aria-label','步行场景。WASD 选标牌，回车走过去；也可用方向键移动、E 互动。');
    const c=canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
    const tags=add('div',yard,'','walk-tags');
    const side=add('div',field,'','walk-side');
    const hint=add('div',side,'','walk-hint');
    // 目标不被临时反馈顶掉，取错餐、门禁、楼栋变更等消息另用醒目的提示行。
    const notice=add('div',side,'','walk-notice');
    notice.setAttribute('role','status');
    const choices=add('div',side,'','walk-options');
    const footer=add('div',side,'','walk-end');
    const act=button(footer,'互动',interact,'choice sunny');
    const quick=button(footer,'',()=>invoke(scene.quick||quickDrop),'choice');
    const exit=button(footer,'返回街道',leave,'choice');
    // 让步行按钮直接显示快捷键。错餐等场景隐藏快速操作时，键盘也不能跳过。
    act.setAttribute('aria-keyshortcuts','E');
    quick.setAttribute('aria-keyshortcuts','Q');
    exit.setAttribute('aria-keyshortcuts','Escape');
    const help=add('div',side,'','walk-help');
    const context={r,o,state:player.state,player,advance,finish,leave,refresh,say,move,
      save:ui.commit,play:ui.play,rect,text,person};
    const alive=()=>!events.signal.aborted && sheet.open && sheet.contains(field);

    // 主动结束和系统关闭共用清理分支；撤销键盘监听，防止再次进店或下一张菜单重复结算。
    function dispose() {
      events.abort();cancelAnimationFrame(frame);keys.clear();
    }
    function leave() {
      if(!alive()) return;
      dispose();ui.commit();ui.close();
    }
    function finish() {
      if(!alive())return;
      if(!r.orders.includes(o) || stage!==[o.picked,o.to,o.changes].join(':'))return leave();
      dispose();delete o.inside;ui.close();done();
    }
    // 无楼梯的送餐点也需要走到收餐人身边。已上楼或等过电梯的不再计费，未上楼的由街道结算。
    function quickDrop() {
      if(!o.picked)return;
      if(['lift','office'].includes(player.state.stage))o.stairs=0;
      else if(!o.stairs && player.state.stage!=='hall')advance(1);
      finish();
    }
    function advance(minutes) {
      if(!alive() || !(minutes>0) || !Number.isFinite(minutes))return;
      dispatch.advance(r,minutes);ui.commit();
    }
    // 选择与临时提示同步落盘，避免逃出店面再回来重复领奖或重抽门牌。
    function invoke(fn) {
      if(!alive() || !fn)return;
      keys.clear();goal=null;ui.play('move');
      fn();
      if(alive())ui.commit();
    }
    function say(message) {
      notice.textContent=message;until=time+3.5;
      notice.classList.add('feedback');
    }
    // 出餐、备餐和换层会重建控件。同一现场按原分组和名称找回选择，避免删掉一项后选错按钮。
    function refresh() {
      const active=document.activeElement;
      const group=active?.parentElement;
      scene=source.scene(context);
      // 已经换房间时收起上一关的警告；同一取餐架仅刷新倒计时，保留刚收到的反馈。
      const changed=title.textContent!==scene.title;
      if(changed)until=0;
      title.textContent=scene.title;
      tags.replaceChildren();choices.replaceChildren();
      for(const spot of scene.spots){
        const tag=button(tags,spot.label,()=>walkTo(spot),'walk-tag');
        tag.classList.toggle('lit',!!spot.lit);
      }
      for(const [i,action] of (scene.actions||[]).entries()) {
        const option=button(choices,action.label,action.act?()=>invoke(action.act):null,'choice');
        option.setAttribute('aria-keyshortcuts',String(i+1));
      }
      // 门禁和电梯都要玩家自己选择；拿错餐时只保留明确的归还入口。
      help.textContent='WASD 选择 · 回车确认 · '+(scene.select?'数字键直选':'方向键步行');
      act.hidden=!!scene.select;
      quick.hidden=scene.quick===false;
      quick.textContent=scene.quickLabel || (o.picked?'快速送达':'快速取餐');
      // 若走近时出餐了，沿用同一取餐点的新动作；楼层或地址变化后不得触发旧动作。
      if(goal?.act)goal=scene.spots.find(s=>s.label===goal.label);
      // 换场立即更新标签位置、目标和操作，避免新按钮短暂配上上一关的提示。
      draw(false);
      // 门禁和选层先落在第一项，必须按键确认。普通现场默认停在互动键，不自动取餐或交付。
      let preferred=scene.select ? choices.querySelector('button:enabled') : act;
      if(!changed && (group===tags || group===choices)){
        preferred=[...group.children].find(b=>!b.disabled && b.textContent===active.textContent) || preferred;
      } else if(!changed && group===footer && !active.hidden)preferred=active;
      window.menuKeys.prepare(sheet,preferred);
      ui.commit();
    }

    // 脚底坐标是所有场景的统一判定依据。场景传送会打断原方向，不让点选自动穿过门禁。
    function position(x,y) {
      player.x=Number.isFinite(x)?clamp(x,12,308):160;
      player.y=Number.isFinite(y)?clamp(y,82,163):151;
    }
    function move(x,y) {
      goal=null;keys.clear();position(x,y);
    }
    function nearest() {
      let best=null;
      for(const spot of scene.spots) if(!best || range(spot,player)<range(best,player))best=spot;
      return best;
    }
    function walkTo(spot) {
      // 用键盘确认标牌后仍选中它；只有手动步行时才把焦点还给画布。
      keys.clear();
      // 压膜看按下那一刻的指针，跳过楼梯也不应等自动步行结束。
      if(spot.instant || range(spot,player)<=23)invoke(spot.act);
      else goal=spot;
    }
    // 选项需本人确认。明确的补救动作优先于最近点，防止拿错餐、被狗追时反复触发错误。
    function interact() {
      if(scene.select)return choices.firstElementChild.focus();
      if(scene.primary)return walkTo(scene.primary);
      const spot=nearest();
      if(!spot || goal?.act)return;
      if(range(spot,player)<=23)return walkTo(spot);
      const marked=scene.spots.filter(s=>s.lit);
      if(marked.length===1)return walkTo(marked[0]);
      goal={x:spot.x,y:spot.y,label:spot.label};
      keys.clear();canvas.focus({preventScroll:true});
    }
    function walk(dt) {
      // WASD 只切换弹窗选择，方向键才改变人物位置。
      const dx=goal?goal.x-player.x:keys.has('arrowright')-keys.has('arrowleft');
      const dy=goal?goal.y-player.y:keys.has('arrowdown')-keys.has('arrowup');
      const distance=Math.hypot(dx,dy);
      if(goal && distance<=(goal.label?14:1)){
        const fn=goal.act;goal=null;
        if(fn)invoke(fn);
        return false;
      }
      if(!distance)return false;
      const step=goal?Math.min(distance,dt*116):dt*116;
      if(dx)face=Math.sign(dx);
      position(player.x+dx/distance*step,player.y+dy/distance*step);
      stride+=step;
      return true;
    }

    // 地板与场景在下层，按钮以同一组坐标覆盖在上层，支持触摸、读屏及 Tab 聚焦。
    function draw(moving) {
      floor(c);c.save();scene.draw(c,motion?time:0);c.restore();
      const close=nearest();
      const near=close && range(player,close)<=23;
      if(goal){
        for(let i=1;i<8;i++)rect(c,player.x+(goal.x-player.x)*i/8,player.y+(goal.y-player.y)*i/8,2,2,cream);
      }
      const step=motion && moving?[1,0,-1,0][Math.floor(stride/7)%4]:0;
      person(c,player.x,player.y,lemon,'#30233b',true,step,face,o.picked);
      scene.spots.forEach((spot,i)=>{
        const tag=tags.children[i];
        tag.style.left=spot.x/3.2+'%';tag.style.top=(spot.labelY??spot.y-34)/1.8+'%';
        tag.classList.toggle('near',!!(near && close===spot || goal===spot));
        tag.classList.toggle('urgent',!!scene.urgent && scene.primary===spot);
      });
      const label=scene.select || scene.primary?.prompt || (near?close.label:'走近互动');
      if(act.textContent!==label)act.textContent=label;
      if(hint.textContent!==scene.hint)hint.textContent=scene.hint;
      hint.classList.toggle('urgent',!!scene.urgent);
      if(time>=until){
        const next=scene.select?'点下方按钮'+scene.select:goal?.label?'正在走向 '+goal.label:
          scene.primary || near?'按 E 或点黄键 · '+label:'点画面中的标牌即可走近';
        if(notice.textContent!==next)notice.textContent=next;
      }
      notice.classList.toggle('feedback',time<until);
      const left=Math.ceil(o.due-r.minute);
      const remaining=o.due<r.minute?'已超时':'还剩 '+left+' 分';
      if(clock.textContent!==remaining)clock.textContent=remaining;
      clock.classList.toggle('urgent',left<=10);
    }
    // 室内给读提示和找门牌留出时间，每两秒走一个游戏分钟；切到后台时不补算。
    function tick(now) {
      if(!alive()){dispose();return;}
      frame=requestAnimationFrame(tick);
      const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
      if(document.hidden)return;
      time+=dt;elapsed+=dt;
      if(elapsed>=2){elapsed-=2;advance(1);}
      if(r.minute>=1500){leave();return;}
      const moving=walk(dt);
      if(!alive())return;
      scene.update?.(dt);
      if(alive())draw(moving);
    }

    // 点击物体本身、点位名或空地都能移动。物体有纵深，判定包含脚底上方的包裹和门牌。
    canvas.onclick=e=>{
      const box=canvas.getBoundingClientRect();
      const x=(e.clientX-box.left)*320/box.width, y=(e.clientY-box.top)*180/box.height;
      // 门、伞、电梯的上半截和封口机的整条色带也能点，脚下空地仍用于移动。
      const spot=scene.spots.find(s=>Math.abs(s.x-x)<(s.radius??24) && y>=(s.top??s.y-36) && y<=s.y+10);
      if(spot)walkTo(spot);
      else {keys.clear();goal={x:clamp(x,12,308),y:clamp(y,82,163)};}
    };
    const options={signal:events.signal,capture:true};
    document.addEventListener('keydown',e=>{
      if(!alive() || e.defaultPrevented || e.isComposing || e.altKey || e.metaKey || e.ctrlKey)return;
      const key=e.key.toLowerCase();
      if(['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
        // 手动走向别处后按 E 应操作身边的目标，不能点回刚才选中的标牌。
        if(!scene.select && e.target!==canvas)canvas.focus({preventScroll:true});
        goal=null;keys.add(key);
      } else if(/^[1-4]$/.test(key) && choices.children[key-1]){
        // 数字键和点按钮进入同一个校验分支，长按不会重复扣时或重复领奖。
        if(!e.repeat)choices.children[key-1].click();
      } else if(key==='q'){
        if(!e.repeat && !quick.hidden)quick.click();
      } else if(key==='e' || ([' ','enter'].includes(key) && !e.target.closest('button'))){
        // 在画布上也可用回车确认互动，按钮上的回车和空格由浏览器触发一次点击。
        if(!e.repeat){
          if(choices.contains(e.target) || tags.contains(e.target))e.target.click();
          else interact();
        }
      } else return;
      e.preventDefault();e.stopPropagation();
    },options);
    document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),options);
    window.addEventListener('blur',()=>keys.clear(),options);
    window.addEventListener('pagehide',()=>{if(alive())ui.commit();},options);
    // 原生对话框的取消动作在 keydown 结束后才触发，不让同一次 Esc 穿到标题页。
    sheet.oncancel=e=>{e.preventDefault();leave();};
    position(player.x,player.y);
    refresh();
    frame=requestAnimationFrame(tick);
  }
  return {open};
})();
