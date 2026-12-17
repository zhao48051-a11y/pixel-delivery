// 骑手手机：来电在街景里走游戏时钟，不打开弹窗。事件只在首次响铃时决定，存档不会重抽或重复拿钱。
const calls = (() => {
  'use strict';
  const {place,title,nearby}=dispatch;
  const duration=18; // 只计算玩家看得到消息的真实秒数，进店、切后台或读菜单时不倒扣。
  const cycle=['bug','buy','works','address','storm','relay','flat','missing','lost'];
  // 交给 AI 的都是不花钱、不改目的地的回复。每项数值为从零开始的选项下标。
  const replies={buy:1,works:0,storm:1,missing:1,lost:0};
  let r,ui,radio,card,clock,bar,seconds,last;

  // 按实际道路算绕行量，优先选顺路商家和邻近的新地址，不能送回原店或原楼。
  function distance(a,b) {
    return routes.length(routes.navigate(r,a,routes.point(b)));
  }
  function nearest(ids,o) {
    const candidates=ids.filter(id=>id!==o.to && id!==o.from);
    const cost=id=>distance(r,id)+distance(routes.point(id),o.to);
    return candidates.sort((a,b)=>cost(a)-cost(b))[0];
  }

  // 施工警示牌落在真实路线上的前方路段。骑手可以手动从旁边绕过，也可接受减速。
  function roadworks(o) {
    const path=routes.navigate(r,r,routes.point(place(o)));
    let left=Math.min(260,routes.length(path)*.7);
    for(let i=1;i<path.length;i++){
      const a=path[i-1], b=path[i], len=Math.hypot(b.x-a.x,b.y-a.y);
      if(len>0 && left<=len) {
        const t=left/len;
        return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,until:r.minute+52};
      }
      left-=len;
    }
    return null;
  }

  // 先发出路况，再等玩家决定如何处理。转单没有空位时改派商家求助，和旧剧情相斥的改址不叠加。
  function ring(o) {
    let kind=cycle[radio.count%cycle.length];
    if(kind==='relay' && dispatch.full(r)) kind='missing';
    if(kind==='address' && o.event && o.event!=='change') kind='buy';
    if(['buy','address','missing','lost'].includes(kind) && !o.picked) return;
    if(kind==='missing' && nearby(r,o.from)) return;
    if(kind==='lost' && dispatch.distance(r,o.to)>350) return;
    const event={id:o.id,kind,seconds:duration};
    if(kind==='buy') event.spot=nearest([1,5,6,10,13],o);
    if(kind==='address') {
      // 留在原地址是默认回复。即使玩家先到达，旧版“到门口再改三次”也不能抢先触发。
      o.event='';
      event.spot=nearest([2,3,4,11,12,14,15],o);
    }
    // 围挡出现时让按住 F 的骑手也重新选路，避免地图与车走两条路。
    if(kind==='works') {
      r.roadworks=roadworks(o);
      ui.resetRoute();
    }
    if(kind==='flat') r.flatUntil=r.minute+78;
    if(kind==='storm') r.stormUntil=r.minute+70;
    if(kind==='relay') {
      // 只预告另一位骑手的单，真正同意之后才创建订单和截止时间。
      const kinds=[0,1,2,3,11].filter(k=>!r.orders.some(other=>other.kind===k));
      event.kindId=kinds.sort((a,b)=>distance(r,dispatch.menu[a][1])-distance(r,dispatch.menu[b][1]))[0];
    }
    radio.active=event;
    radio.count++;
    radio.next=r.minute+100;
    o.called=true;
    if(r.skills.includes(11) && r.devBug!==11 && kind in replies) {
      answer(replies[kind],true);
      return;
    }
    show(event);
    ui.play('ping');
    ui.commit();
  }

  // 顺路请求只改变导航，不覆盖配送地址；玩家切单、忽略绕行也不影响原单交付。
  function detour(o,spot,bonus) {
    const extra=distance(r,spot)+distance(routes.point(spot),o.to)-distance(r,o.to);
    o.sideTrip={spot,bonus,minutes:Math.max(2,Math.ceil(extra/20))};
    r.focus=o.id;
    // 额外取件是订单自己的下一站，不占用地图标记，切回本单也能继续带路。
    r.pin=null;r.pinKind='';
    ui.resetRoute();
    return '先去'+title(spot)+' · 到店自动取件';
  }

  // 到站先销掉标记，再把奖励计入这笔配送费。离开并再次经过不重复加钱或延时。
  function collect(o) {
    const trip=o.sideTrip;
    if(!trip || !nearby(r,trip.spot)) return;
    delete o.sideTrip;
    o.fee+=trip.bonus;
    o.due+=trip.minutes;
    // 路过其他订单的取件点也能完成，但不抢走当前任务的导航。
    if(r.focus===o.id && r.pin===null) ui.resetRoute();
    ui.note((trip.spot===o.from?'补餐已取':'纸巾已取')+' · 本单加 ¥'+trip.bonus,4500);
    ui.play('confirm');
    ui.commit();
  }

  // 接受、协商或拒绝。修改时间统一走派单时钟，同车的其他订单也会受影响。
  function apply(o,event,n) {
    const {kind,spot}=event;
    const advance=minutes=>dispatch.advance(r,minutes);
    switch(kind) {
      case 'bug':
        if(n===0) {
          advance(6);
          r.cash+=8; r.today+=8; r.earned+=8;
          return '回滚成功 · 用时 6 分钟，到账 ¥8';
        }
        if(n===1) {
          r.mood=Math.min(100,r.mood+6);
          return '「时薪六百。」对方挂断 · 精神 +6';
        }
        return '「离职交接单，您签过字了。」';
      case 'buy':
        if(n===0) return detour(o,spot,6);
        if(n===1) {o.due+=3;return '顾客改叫跑腿 · 本单延时 3 分钟';}
        return '继续按原单配送';
      case 'works':
        if(n===0) {o.due+=6;return '平台已报备 · 本单延时 6 分钟';}
        if(n===1) {advance(4);r.roadworks=null;ui.resetRoute();return '等了 4 分钟，施工队放行';}
        return '注意前方围挡，从旁边绕过';
      case 'address': {
        // 协商成功后本次回复替代原来的多次改址剧情，导航与楼层按新地址更新。
        if(n===2) return '已确认原地址 · '+title(o.to);
        const delta=distance(r,spot)-distance(r,o.to);
        o.to=spot;
        o.changes=Math.min(3,o.changes+1);
        o.stairs=({4:5,11:6,14:4})[spot]||0;
        o.due+=Math.max(0,Math.ceil(delta/20))+(n===1?12:0);
        if(n===0) o.fee+=5;
        r.focus=o.id;
        r.pin=null;r.pinKind='';
        ui.resetRoute();
        return '改送'+title(spot)+(n===0?' · 加价 ¥5':' · 额外延时 12 分钟');
      }
      case 'storm':
        if(n===0) {o.fee+=3;return '雨天补贴 · 本单加 ¥3';}
        if(n===1) {o.due+=15;return '平台已批准 · 本单延时 15 分钟';}
        return '慢点骑，注意积水';
      case 'relay': {
        if(n===2) return '骑手：「没事，祝你一路绿灯！」';
        if(dispatch.full(r)) return '外卖箱满了，已谢绝转单';
        const extra=dispatch.issue(r,event.kindId);
        extra.fee+=n===0?4:1;
        if(n===1) extra.limit+=25;
        r.offers.push(extra);
        dispatch.accept(r,extra.id);
        // 先继续手中这一单，新单可随时从追踪栏切换。
        r.focus=o.id;
        ui.resetRoute();
        return '转单成功 · '+dispatch.dish(extra)+' ¥'+extra.fee;
      }
      case 'flat':
        // 在通话期间，玩家也可能已经找街坊中的修车师傅免费补过胎了。
        if(!(r.flatUntil>r.minute)) return '轮胎已经恢复正常了';
        if(n===0) {advance(6);r.flatUntil=0;return '自己补胎 · 花了 6 分钟';}
        if(n===1 && r.cash>=3) {r.cash-=3;r.flatUntil=0;return '快修师傅到场 · 已付 ¥3';}
        return '胎压偏低，先慢行一段路';
      case 'missing':
        if(n===0) return detour(o,o.from,5);
        if(n===1) {o.due+=4;return '商家另派人补送 · 本单延时 4 分钟';}
        return '商家已联系顾客退款';
      case 'lost':
        if(n===0) {o.due+=5;return '已上传通话记录 · 本单延时 5 分钟';}
        if(n===1) {advance(3);o.fee+=2;return '终于接通了 · 等待 3 分钟，小费 ¥2';}
        return '顾客收到留言，会在门口等你';
    }
  }

  // 只处理仍在配送中的同一通消息；关闭后删除活跃记录，双击和旧按钮都不能再次结算。
  function answer(n,ai=false) {
    const event=radio?.active;
    if(!event) return;
    const o=r.orders.find(order=>order.id===event.id);
    radio.active=null;
    hide();
    if(o || event.kind==='bug') {
      const result=apply(o,event,n);
      ui.note((ai?'AI 已回复 · ':'')+result,4500);
      ui.play('confirm');
    }
    ui.commit();
  }

  // 来电头像按角色画帽子、工装或眼镜，保持和城市贴图同样的整数像素边缘。
  function portrait(canvas,kind) {
    canvas.width=canvas.height=16;
    const c=canvas.getContext('2d');
    const ink='#1e1b37',cream='#ffce94';
    const color=({bug:'#68c5ef',relay:'#ffba27',works:'#ff9e3d',storm:'#58ddc4',flat:'#ff925c',missing:'#fff3d2'})[kind]||'#f18792';
    function rect(x,y,w,h,fill=ink){c.fillStyle=fill;c.fillRect(x,y,w,h);}
    rect(0,0,16,16,kind==='bug'?'#d5bdff':'#abdefd');
    rect(3,14,10,2);rect(5,13,6,3);rect(4,15,8,1,color);
    rect(3,3,10,8);rect(4,2,8,11);rect(6,1,4,13);
    rect(5,6,6,6,cream);rect(6,12,4,1,cream);rect(4,8,8,3,cream);
    rect(5,6,6,1,'#e6986f');rect(6,8,1,2);rect(9,8,1,2);rect(7,11,2,1,'#ad4e55');
    if(kind==='bug') {
      rect(4,7,8,1);rect(4,8,1,2);rect(11,8,1,2);
      rect(5,9,2,1);rect(9,9,2,1);rect(5,8,1,1,'#fff');rect(10,8,1,1,'#fff');
      rect(6,2,4,1,'#524668');rect(4,3,4,1,'#524668');
    } else {
      rect(4,4,8,1,color);rect(5,3,6,1,color);rect(3,5,11,1,color);
      rect(5,4,2,1,'#fffee3');rect(4,10,2,1,'#ee8e7c');rect(10,10,2,1,'#ee8e7c');
    }
  }

  // 标题、具体请求与三个选项放在同一张卡里；不自动夺取键盘或触屏焦点。
  function show(event) {
    const {kind,spot,kindId}=event;
    const texts={
      bug:['前老板','线上崩了！能帮忙回滚吗？','6分赚¥8','报高价','已离职'],
      buy:['顾客','路过'+title(spot)+'，能捎包纸吗？','捎带+¥6','叫跑腿','谢绝'],
      works:['路况台','前方施工！注意围挡。','报备+6分','等4分','绕行'],
      address:['顾客','定位错了，改送'+title(spot)+'？','加价¥5','平台改址','原地址'],
      storm:['站长','暴雨来了，选补贴还是延时？','补贴¥3','延15分','照常跑'],
      relay:['骑手小刘','帮忙转送一份'+(dispatch.menu[kindId]?.[0]||'餐')+'？','接单+¥4','延时接单','不接'],
      flat:['修车师傅','爆胎了！不补胎只能慢行。','自修6分','快修¥3','慢行'],
      missing:['商家','少装一袋，能回来取吗？','返店+¥5','另派人','请退款'],
      lost:['平台','顾客一直没接电话，怎么办？','报备+5分','再拨3分','留言']
    };
    const [sender,message,...choices]=texts[kind];
    const add=(tag,parent,value='')=>{
      const node=document.createElement(tag);
      node.textContent=value;
      parent.append(node);
      return node;
    };
    card.replaceChildren();
    const head=add('header',card);
    portrait(add('canvas',head),kind);
    const label=add('div',head);
    add('b',label,sender+(r.devBug===11 && kind in replies?' · AI 故障，今晚修':' · 来电'));
    add('div',label,message);
    clock=add('span',head);
    // 到秒更新只供视觉参考，读屏时不要让倒计时反复打断选项。
    clock.setAttribute('aria-live','off');
    const actions=add('div',card);
    actions.className='radio-actions';
    choices.forEach((label,i)=>{
      const btn=add('button',actions);
      add('i',btn,i+1);
      btn.append(label);
      btn.disabled=kind==='flat' && i===1 && r.cash<3;
      btn.onclick=()=>{if(radio?.active===event) answer(i);};
    });
    bar=add('div',card);
    bar.className='radio-bar';
    seconds=0;
    last=performance.now();
    updateClock(event);
    card.hidden=false;
    card.parentElement.classList.add('radio-live');
  }

  // 只刷新倒计时，不重建按钮；最后 5 秒变色，避免来电闪烁影响骑行。
  function updateClock(event) {
    const now=performance.now();
    event.seconds-=Math.min(.15,(now-last)/1000);
    last=now;
    if(seconds===Math.ceil(event.seconds)) return;
    seconds=Math.ceil(event.seconds);
    clock.textContent=seconds+'秒';
    bar.style.transform='scaleX('+seconds/duration+')';
    card.classList.toggle('urgent',seconds<=5);
  }

  function hide() {
    if(!card) return;
    // 选回复时若倒计时结束，也把键盘交回街道，下一次来电仍可按 Tab 进入。
    if(card.contains(document.activeElement)) document.getElementById('city').focus({preventScroll:true});
    card.hidden=true;
    card.replaceChildren();
    card.parentElement.classList.remove('radio-live');
  }

  // 读档时只恢复当前游戏日的有效来电。旧版没有 radio，首次骑行自动初始化。
  function open(run,controls) {
    r=run;ui=controls;
    if(!card){
      card=document.createElement('aside');
      card.id='rideCall';
      card.setAttribute('aria-label','配送来电');
      card.setAttribute('aria-live','polite');
      document.getElementById('ride').append(card);
    }
    hide();
    // 异常附加请求不能破坏主订单。只接纳本版本可生成的门店、整数补贴和绕行时间。
    for(const o of r.orders) {
      const trip=o.sideTrip;
      if(trip && (!Number.isInteger(trip.spot) || !dispatch.names[trip.spot] || ![5,6].includes(trip.bonus)
        || !Number.isInteger(trip.minutes) || trip.minutes<2 || trip.minutes>360)) delete o.sideTrip;
    }
    // 旧档曾把额外取件点保存为地图标记。只合并当前单的同址旧标记。
    if(!r.pinKind && r.pin!==null && r.orders.find(o=>o.id===r.focus)?.sideTrip?.spot===r.pin) r.pin=null;
    const count=Number.isSafeInteger(r.radio?.count) && r.radio.count>0?r.radio.count:0;
    if(r.radio?.day!==r.day || !Number.isFinite(r.radio.next)) {
      r.radio={day:r.day,count,next:r.minute+4,active:null};
    }
    radio=r.radio;
    radio.count=count;
    const call=radio.active;
    if(!call) return;
    // 位置、菜单和计时必须有效，否则放弃这条消息，保留原订单。
    const order=r.orders.find(o=>o.id===call.id);
    const validSpot=Number.isInteger(call.spot) && dispatch.names[call.spot] && order?.from!==call.spot && order?.to!==call.spot;
    if(!cycle.includes(call.kind) || !(call.seconds>0 && call.seconds<=duration)
      || (['address','buy'].includes(call.kind) && !validSpot)
      || (call.kind==='relay' && (!Number.isInteger(call.kindId) || !dispatch.menu[call.kindId]))
      || (call.kind!=='bug' && !order)) radio.active=null;
    else show(call);
  }

  // 由街景循环每帧调用。有来电照常骑行，未接不扣费或强制接单，收工时彻底移走按钮。
  function tick() {
    if(!radio) return;
    for(const o of r.orders) if(o.sideTrip) collect(o);
    const event=radio.active;
    if(event) {
      updateClock(event);
      if(event.seconds<=0 || (event.kind==='flat' && !(r.flatUntil>r.minute))
        || (event.kind!=='bug' && !r.orders.some(o=>o.id===event.id))) {
        radio.active=null;
        hide();
        ui.commit();
      }
      return;
    }
    if(r.wake || r.minute<radio.next || r.pin!==null || ui.isAuto?.()) return;
    const o=r.orders.find(item=>item.id===r.focus);
    if(o && !o.called && !nearby(r,place(o))) ring(o);
  }

  // 键盘与点按共用同一结算口，不吞掉无消息时的数字键。
  function key(value) {
    if(!radio?.active || !['1','2','3'].includes(value)) return false;
    if(value==='2' && radio.active.kind==='flat' && r.cash<3) ui.note('余额不够，请自己补胎或慢行',4500);
    else answer(Number(value)-1);
    return true;
  }
  function stop() {
    hide();
    r=ui=radio=null;
  }
  return {open,tick,key,stop};
})();
