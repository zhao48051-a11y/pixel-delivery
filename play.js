// 第一章的白天。场景切换由 game.js 控制，这里只保留输入、动画和临时导航，不另建存档。
const courier = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const city = $('city'), ctx = city.getContext('2d'), sheet = $('sheet');
  const {title,dish,place,distance,nearby,menu,terms,stations} = dispatch;
  const held = new Set();
  const pad = n => String(Math.floor(n)).padStart(2,'0');
  const clock = t => pad(t/60%24)+':'+pad(t%60);
  const left = o => {
    const t = Math.ceil((o.due-r.minute)*60);
    return t<0 ? '已超时' : pad(t/60)+':'+pad(t%60);
  };
  const metres = m => m>=1000 ? +(m/1000).toFixed(2)+' km' : Math.round(m)+' m';
  const focused = () => r.orders.find(o=>o.id===r.focus);
  // 代买与补餐跟着订单走。临时去找人、换电或切单后，仍能恢复这一单的下一站。
  const nextStop = o => o.sideTrip?.spot ?? place(o);
  const target = () => r.pin ?? (focused() ? nextStop(focused()) : null);
  // 同一个门牌有店门和机器两个停车点。只有明确选了换电才改走柜前，订单始终走店门。
  const toCabinet = id => id!==null && r.pin===id && r.pinKind==='charge' && stations.includes(id);
  const stopPoint = (id,charge=toCabinet(id)) => charge?dispatch.cabinet(id):routes.point(id);
  const reached = (id,charge=toCabinet(id)) => charge?dispatch.nearCabinet(r,id):nearby(r,id);
  const cabinetName = id => id===8?'换电站':title(id)+'换电柜';
  const nearest = () => dispatch.names.findIndex((_,i)=>nearby(r,i));
  const tripName = o => o.sideTrip.spot===o.from?'补餐':'取纸巾';
  const stopName = o => (o.sideTrip?tripName(o):o.picked?'送达':'取餐')+' · '+title(nextStop(o));
  const has = skill => r.skills.includes(skill) && r.devBug!==skill;
  // 每次出车共享一套弹窗与保存入口。临时手势、提示去重与导航缓存不写进玩家档案。
  let ui,drift=false,previousGoal='',lastRush=0,alarmFor=0;
  let r,api,frame,last,tick,saveAt,paintAt,driving,auto,journey,sticks,heldGuide,heldBoost;
  let tipUntil=0,active=false;
  // 单个路口的反应窗口与提速都只在本次骑行有效，不写存档。时钟每秒走 4 游戏分钟。
  let lightStart=null,launchUntil=0,launchBoost=0;
  const pointing = () => heldGuide || held.has('f') || auto;
  const sprinting = () => heldBoost || held.has('shift');
  const paused = () => !active || document.hidden || !!document.querySelector('dialog[open]');

  // 用原生按钮拼装接单、地点及对话，所有外来文案只写入文本节点。
  function add(tag,parent,text,cls='') {
    const el = document.createElement(tag);
    el.className=cls;
    el.textContent=text;
    parent.append(el);
    return el;
  }
  function button(parent,text,fn,cls='') {
    const el=add('button',parent,text,cls);
    el.disabled=!fn;
    el.onclick=fn;
    return el;
  }
  function panel(name,closable=true) {
    release();
    sheet.classList.remove('wide');
    sheet.replaceChildren();
    sheet.oncancel = closable ? null : e=>e.preventDefault();
    const top = add('div',sheet,'','sheet-head');
    add('h2',top,name).id='sheetTitle';
    if (closable) button(top,'×',close,'dismiss').setAttribute('aria-label','关闭');
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop=0;
    // 同一弹窗会被接单、街坊、委托等反复重画，等本次按钮建好再选择。
    menuKeys.prepare(sheet);
    api.play('move');
  }
  function close() {
    if (sheet.open) sheet.close();
    last=performance.now();
    if (active) {
      // 改址、取餐和切单后立即刷新动作，避免短时间沿用上一站的「送达」。
      hud();
      city.focus({preventScroll:true});
    }
  }
  // 短消息不覆盖目标或低电警告。弹窗打开时冻结可读时间，长文案留足阅读时间。
  function note(text,ms=3000) {
    const el=$('roadNote');
    el.textContent=text;
    el.classList.toggle('warning',/洒|爆胎|耗尽|快撑|超时|失败|不足/.test(text));
    tipUntil=performance.now()+Math.max(ms,Math.min(6000,text.length*160));
  }
  const message = text => add('p',sheet,text);
  const option = (text,fn) => button(sheet,text,fn,'choice');
  const main = (text,fn) => button(sheet,text,fn,'choice sunny');
  function commit() {
    api.save();
    paintAt=0;
  }

  // 早晨账单：可用现金与房租尾款比较；今天的车租已在出车时扣除，预算只预留接下来的租金。
  function rentSlip() {
    const bill=add('section',sheet,'','rent-slip');
    const cost=dispatch.vehicleCost(r);
    const reason=r.bike ? (r.cash<terms.daily?'租金不足 · 免费自行车':'自行车 · 免车租') :
      cost ? (r.day===1?'首次租车':'今日续租')+' −¥'+cost : '今天已免租';
    const line=add('div',bill,reason);
    add('strong',line,'余额 ¥'+r.cash);
    if (r.rentDay>30) {
      add('small',bill,'本月房租已付');
      return;
    }
    const gap=Math.max(0,r.housing-r.cash);
    const days=Math.max(1,r.rentDay-r.day);
    const goal=Math.ceil((gap+(r.bike?0:terms.daily*(days-1)))/days);
    const due=r.day>=r.rentDay?'房租待补交':days===1?'今晚交租':'第 '+(r.rentDay-1)+' 晚交租';
    const track=add('div',bill,'','rent-track');
    add('i',track,'').style.width=Math.min(100,r.cash/r.housing*100)+'%';
    add('div',bill,due+' ¥'+r.housing+' · '+(gap?'还差 ¥'+gap:'已经攒够'));
    if (gap) add('small',bill,days===1?'今天还要赚 ¥'+gap:
      (r.bike?'继续骑自行车':'算上后续车租')+'，每天还要赚约 ¥'+goal);
  }

  // 早晨主动出发。第一天在车行接受教学，次日从出租屋醒来。
  function wake() {
    // 试跑直接给一张真实订单，允许体验新玩法而不碰主线进度。
    if (r.trial && r.day===1) {
      panel('午高峰试跑',false);
      add('div',sheet,'','morning-art');
      message('拉面店就在面前，先取餐，再送到老小区 3 栋 502。北门好走，南门有狗！');
      message('按 E 进店，点取餐架上的餐号。出门按住 F 导航，或手动加速转弯按空格漂移。');
      message('试跑不写存档。按 Esc 或左上角返回正式游戏。');
      main('下车进店 · 取拉面',()=>{r.wake=false;close();interact();});
      option('先看看街道',()=>{r.wake=false;close();});
      return;
    }
    panel('失业第 '+r.day+' 天',false);
    const icon = add('div',sheet,'','morning-art');
    icon.setAttribute('aria-hidden','true');
    message(r.day===1 ? '「以前抢着修 Bug，今天抢着送面。」' :
      (r.rain ? '窗外下雨了，今天每单多赚 2 元。' : '天亮了。今天先去哪个街区？'));
    rentSlip();
    if (r.day===1) message('先接一单拉面。沿黄线骑，或按住 F 自动跟线。到店按 E 进店，按 M 看全程。顾客来电时按 1～3 回复。');
    if (r.devBug!=null) message('昨天的程序有 Bug！今晚回家点「修 Bug」排查。');
    if (r.bike) message('自行车不收租。攒够 ¥'+terms.daily+' 就能去车行换电动车。');
    if (r.evening.lunch?.day===r.day) message('昨晚的'+r.evening.lunch.name+'装进背包了，饿了记得吃。');
    const leave = phone => { r.wake=false; commit(); close(); if (phone) orders(); };
    main('打开手机抢单',()=>leave(true));
    option('先去街上逛逛',()=>leave(false));
  }

  // 正在送的单可以任意切换。接下新单后只追踪该单，其余单的倒计时照常走。
  // 空类型表示没有专门的到站动作。旧档只有地点时，仍按普通地图标记处理。
  function clearPin() {
    r.pin=null;r.pinKind='';journey=null;
  }
  function choose(o) {
    clearPin();
    r.focus=o.id;
    release();
    commit();
    close();
    note(o.sideTrip?stopName(o)+' · 到店自动取件':nearby(r,place(o))?'就在门口！按 E 或点上方目标':'沿黄线去'+title(place(o))+' · 按住 F 跟线');
  }
  // 地点可能同时有订单、街坊和换电柜。保留特定操作，只合并普通地图上重复的订单路标。
  function pin(id,kind='map') {
    clearPin();
    if(kind!=='map' || !focused() || nextStop(focused())!==id) {
      r.pin=id;r.pinKind=kind;
    }
    release();
    commit();
    close();
    note(toCabinet(id)?'在柜前点绿色机器或按 C 换电':'目的地 · '+title(id));
  }
  function recommendation(o) {
    return r.rule && o.fee>r.rule.price && o.meters<r.rule.range*1000 && (!r.rule.fast || o.wait===0);
  }

  // 按实际骑行距离找最近的柜子，跨海直线看起来近的站可能需要绕桥。
  function stationRoutes(start) {
    const here=dispatch.stationAt(start);
    return stations.map(id=>({
      id, length:here===id?0:routes.length(routes.navigate(r,start,dispatch.cabinet(id)))
    })).sort((a,b)=>a.length-b.length);
  }

  // 只估算当前一单的路线。先算取、送两段，再看送达后能否骑到最近的柜子。
  function powerHint(o) {
    const to=routes.point(o.to);
    // 答应代买或补餐时也预留到取件点的电量，避免面板低估剩余里程。
    const via=o.sideTrip?.spot ?? (o.picked?null:o.from);
    const trip=via===null?routes.length(road(o.to,false)):
      routes.length(road(via,false))+routes.length(routes.navigate(r,routes.point(via),to));
    const rest=riding.range(r)-trip;
    if (rest<0) return '电量不足 · 途中需换电';
    if (rest<stationRoutes(to)[0].length) return '送完不够到换电柜 · 建议先换电';
    return '';
  }

  // 到柜后才更换。清掉本站的临时路标，继续追踪原订单，其他目的地保持原样。
  function swapHere() {
    const site=dispatch.stationAt(r);
    if (site===null || r.bike) return charging();
    if (!dispatch.swap(r)) return note('电池已经充满');
    if (r.pin===site && (!r.pinKind || ['charge','map'].includes(r.pinKind))) clearPin();
    release();commit();close();api.play('confirm');
    note('换电完成 · 电量 100% · 耗时 3 分钟');
  }

  // C、地图和背包共用换电面板。低电时优先提供可骑到的站，没电仍能推车到站。
  function charging() {
    if (r.bike) return note('自行车不用换电');
    panel('附近换电柜');
    const range=riding.range(r);
    message('电量 '+Math.ceil(r.battery)+'% · '+(range?'常速还能骑 '+metres(range*2):'已没电，可以推车前往'));
    message('停在绿色闪电柜前，点柜子或按 C 换满。免费，耗时 3 分钟。');
    for (const [i,station] of stationRoutes(r).entries()) {
      const {id,length}=station;
      if (!length) {
        main(cabinetName(id)+(r.battery>=100?' · 已满电':' · 立即换电'),r.battery>=100?null:swapHere);
      } else {
        const leg=length>range?' · 需推行':'';
        (i?option:main)(cabinetName(id)+' · '+metres(length*2)+leg,()=>pin(id,'charge'));
      }
    }
    option('返回街道',close);
  }

  function offersRow(o,booked) {
    const item = add('article',sheet,'','offer');
    const tag = !booked && recommendation(o) ? '推荐 · ' : '';
    if (o.rush) item.classList.add('express');
    const head = add('div',item,(o.rush?'急单 · ':tag)+dish(o));
    add('b',head,'¥'+o.fee);
    add('div',item,title(o.from)+' → '+title(o.to),'trip');
    add('small',item,metres(o.meters)+' · '+ (booked ? left(o) : o.limit+' 分钟')+' · '+menu[o.kind][5]);
    // 预测展示实际备餐进度；报价未接时按现在下单计算，不直接提前开始做餐。
    if (has(9) && !o.picked) {
      const at=o.readyAt??r.minute+o.wait;
      add('div',item,at<=r.minute?'出餐预测 · 现在就能取':'出餐预测 · '+clock(at)+' 做好','trip');
    }
    if (o.rush && !booked) add('div',item,'含加价 ¥3 · '+clock(o.expires)+' 前抢单','power-warning');
    if (!r.bike) {
      const warning=powerHint(o);
      if (warning) add('div',item,warning,'power-warning');
    }
    const address = dispatch.address(r,o.to);
    if (address) add('div',item,'缓存入口：'+address+' · 省 2 分钟','trip');
    const bar=add('div',item,'','choices');
    if (booked) {
      // 错袋编号从零开始。错袋未还或还有额外取件时，不能让脚本跳过处理。
      const wrong=Number.isInteger(o.inside?.state?.wrong);
      if (wrong) add('div',item,'先回店归还错餐','power-warning');
      if (o.sideTrip) add('div',item,stopName(o)+' · 到店自动取件 +¥'+o.sideTrip.bonus,'power-warning');
      button(bar,'定位',()=>choose(o));
      if (!wrong && !o.sideTrip && has(7) && r.visits[o.kind]>=2) button(bar,'自动送',()=>{choose(o);auto=true;});
      button(bar,o.sideTrip?'去'+tripName(o):wrong?'归还错餐':o.picked?'去送达':'去取餐',()=>choose(o),'sunny');
    } else {
      button(bar,'放弃',()=>{
        r.offers = r.offers.filter(x=>x.id!==o.id);
        commit();
        orders();
      });
      button(bar,dispatch.full(r)?'已满':'接单',dispatch.full(r) ? null : ()=>{
        if (dispatch.accept(r,o.id)) choose(o);
      },'sunny');
    }
  }
  // 三页共用入口；按解锁状态生成可循环的页签，切换本身不接单、不保存规则。
  function phoneTabs(current) {
    const tabs=add('div',sheet,'','choices phone-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','接单页签');
    function tab(id,text,open) {
      const active=id===current;
      const item=button(tabs,text,()=>{if(!active) open();},active?'sunny':'');
      item.dataset.menuTab=id;
      item.setAttribute('aria-pressed',String(active));
    }
    tab('new','新订单 '+r.offers.length,()=>orders());
    tab('booked','配送中 '+r.orders.length+'/'+dispatch.capacity(r),()=>orders(true));
    if (has(0)) tab('system','我的系统',system);
  }
  function orders(booked=false) {
    panel('骑手接单台');
    phoneTabs(booked?'booked':'new');
    // 按当前时段可派餐品的来源数量排序；夜宵的额外订单来自海湾烧烤。
    if (has(4)) {
      const sources=menu.filter((_,kind)=>![5,6,10].includes(kind)).map(item=>item[1]);
      const volume=id=>sources.filter(n=>n===id).length;
      const hot=[...new Set(sources)].sort((a,b)=>volume(b)-volume(a)).map(title);
      message(r.minute<840 ? (r.minute<660?'预测：11:00 午高峰':'午高峰进行中')+' · '+hot.join('、') :
        r.minute<1140?'预测：19:00 夜宵 · 海湾烧烤':'收摊前 · 烧烤店还有夜宵单');
    }
    if (dispatch.peak(r)) message('午高峰至 14:00 · 连续准时 '+r.streak+' 单，下一单准时送达奖励 ¥'+Math.min(r.streak+1,5));
    if ((r.rain || r.stormUntil>r.minute) && !booked) message('雨天新单补贴 ¥2 · 已计入标价');
    if (!r.bike && r.battery<=riding.low) {
      option('电量 '+Math.ceil(r.battery)+'% · 查看换电柜',charging).classList.add('power-warning');
    }
    const list = booked ? r.orders : r.offers;
    if (!list.length) message(booked?'还没有接单。':'附近暂时没有新单，骑一会儿再来。');
    for (const o of list) offersRow(o,booked);
    if (booked && list.length) message('选择任意一单切换目的地。停留在此页时暂停计时。');
    // 满单或空列表时不要把回车落在「放弃」上。
    const back=option('返回街道',close);
    (sheet.querySelector('.offer .sunny:enabled') || back).dataset.menuStart='';
  }

  // 推荐永远不自动接单；玩家可改金额、距离和出餐三个条件。
  function system() {
    panel('我的送餐系统');
    phoneTabs('system');
    message('Hello World!  今日 '+r.delivered+' 单 · 收入 ¥'+r.today);
    if (has(6)) {
      const plan = routes.plan(r);
      if (plan) {
        message('调度建议 · 预计 ¥'+plan.fee+'（含已接，不计交通）');
        const all = [...r.orders,...r.offers];
        message(plan.stops.map(s=>(s.pick?'取':'送')+dish(all.find(o=>o.id===s.id))).join(' → '));
        for (const o of r.offers.filter(o=>plan.ids.includes(o.id))) offersRow(o,false);
      } else message('当前没有预计能准时完成的组合。');
    }
    if (has(7)) message('同一路线送完两次后，可在「配送中」运行自动配送。');
    const rule = r.rule || {price:8,range:2,fast:true};
    const set = add('div',sheet,'','filters');
    function field(text,value) {
      const input = add('input',add('label',set,text),'');
      input.type='number';input.min=0;input.max=999;input.step='any';input.value=value;
      return input;
    }
    const price=field('金额 > 元',rule.price);
    // 规则页从金额开始，数字键可直接编辑；仅点保存时写入存档。
    price.dataset.menuStart='';
    const range=field('距离 < 公里',rule.range);
    const fast=add('input',add('label',set,'只看出餐快'),'');
    fast.type='checkbox'; fast.checked=rule.fast;
    main('保存接单推荐规则',()=>{
      if (![price,range].every(i=>{i.required=true;return i.reportValidity();})) return;
      r.rule = {price:+price.value,range:+range.value,fast:fast.checked};
      commit();
      orders();
    });
    option('返回接单台',()=>orders());
  }

  // M 打开的海图直接缩放街景底图。图标和触控区域均按世界坐标定位，切换屏幕方向无需重算。
  function atlas(selected=target()) {
    panel('像素湾地图');
    sheet.classList.add('wide');
    const {width,height,places}=bayRoads;
    const here=places.reduce((a,_,i)=>distance(r,i)<distance(r,a)?i:a,0);
    const info=add('small',sheet.firstChild,'我在'+title(here)+(nearby(r,here)?'':'附近'),'map-here');
    sheet.firstChild.querySelector('.dismiss').before(info);
    const layout=add('div',sheet,'','chart');
    const district=add('div',layout,'','district');
    const map=add('canvas',district,'','map');
    map.width=width;map.height=height;
    map.setAttribute('aria-label','全岛道路缩略图，当前在'+title(here)+'附近');
    const g=map.getContext('2d');
    const job=errands.current(r);
    const work=focused();
    const workSpot=work ? nextStop(work) : null;
    function position(el,p){
      el.style.left=(100*p.x/width)+'%';
      el.style.top=(100*p.y/height)+'%';
    }

    // 各门店仍可通过键盘或触摸选择；店名压在招牌下，避免用一排方块遮住真实路网。
    const names=places.map((p,i)=>{
      const b=button(district,'',()=>select(i),'district-name');
      b.setAttribute('aria-label',title(i));
      add('span',b,title(i));
      b.classList.toggle('at-rider',Math.hypot(p.x-r.x,p.y-r.y)<80);
      position(b,{x:p.x,y:p.y-91});
      return b;
    });
    // 闪电和店名可以分别点选，避免想换电时又选中取餐入口。地图上的路标指向柜前路面。
    if (!r.bike) for(const id of stations) {
      const p=dispatch.cabinet(id);
      const plug=button(district,'',()=>select(id,true),'map-plug');
      // 追踪换电时从目标柜子开始，而非旁边的取餐门牌。
      if (id===selected && toCabinet(id)) plug.dataset.menuStart='';
      plug.setAttribute('aria-label','定位'+cabinetName(id));
      position(plug,{x:p.x,y:p.y-125});
    }
    // 屋顶以外的门口和路面菱标也能点中，特别是触屏上容易按到招牌下方。
    map.onclick=e=>{
      const rect=map.getBoundingClientRect();
      const x=(e.clientX-rect.left)*width/rect.width, y=(e.clientY-rect.top)*height/rect.height;
      const i=places.findIndex(p=>Math.abs(p.x-x)<96 && y>=p.y-151 && y<=p.y+32);
      if (i>=0) select(i);
    };
    if (job) {
      const p=places[job.spot];
      const badge=button(district,'!',openErrand,'quest-pin');
      badge.setAttribute('aria-label','街坊委托 · '+job.heading);
      // 两枚图钉挤在同一家店时，委托放到远离骑手的屋角，保留独立触控面。
      const sign=p.x>=r.x?1:-1;
      if (nearby(r,job.spot)) badge.style.setProperty('--nudge',sign*14+'px');
      position(badge,{x:p.x+sign*95,y:p.y-120});
    }
    // 弹针底端是骑手中心。朝向和车辆直接取当前精灵，不随底图缩小成一个难辨的色点。
    const player=add('div',district,'','map-rider');
    player.classList.toggle('north',r.y<290);
    position(player,r);
    player.setAttribute('role','img');
    player.setAttribute('aria-label','我的位置');
    const bike=add('canvas',player,'');
    bike.width=bike.height=48;
    bike.getContext('2d').drawImage($('traffic'),r.dir*48,r.bike?48:0,48,48,0,0,48,48);

    const side=add('div',layout,'','map-side');
    const preview=add('canvas',side,'','map-detail');
    preview.width=230;preview.height=138;
    const desc=add('div',side,'','map-desc');
    const list=add('select',side,'','place-picker');
    list.setAttribute('aria-label','选择街区');
    add('option',list,'点地图选目的地').value='';
    for (const [id,name] of dispatch.names.entries()) {
      const address=dispatch.address(r,id);
      add('option',list,name+(address?' · '+address:'')).value=id;
    }
    // 下拉菜单也可独立选择柜子。门牌编号仍是旧值，柜子选项只在地图内附加类型。
    if(!r.bike) for(const id of stations) add('option',list,id===8?'换电站 · 柜前':cabinetName(id)).value='charge:'+id;
    list.onchange=()=>{
      const value=list.value;
      if(value.startsWith('charge:')) select(+value.slice(7),true);
      else select(value===''?null:+value);
    };
    let mapCharge=false;
    const go=button(side,'前往',()=>{
      if(mapCharge) return visitCabinet(selected);
      // 切回同址店门时取消换电意图，找人或委托则保持原目标。
      pin(selected,selected===r.pin && !toCabinet(selected) && r.pinKind || 'map');
    },'choice sunny');
    const extras=add('div',side,'','map-links');
    const backToOrder=work && button(extras,stopName(work),()=>choose(work),'choice work-link');
    if (job) button(extras,'街坊 · '+title(job.spot),openErrand,'choice quest-link');
    if (!r.bike) button(extras,'附近换电柜',charging,'choice power-link');
    if (r.pin!==null) button(extras,'清除地图标记',()=>{clearPin();commit();close();},'choice');
    button(side,'返回街道',close,'choice map-return');

    // 预览与街道用同一条黄线，切换目的地不会改动当前订单或解锁小巷。
    function select(id,charge=false) {
      selected=id;mapCharge=charge;
      list.value=charge?'charge:'+id:id??'';
      const p=places[id??here];
      const detail=preview.getContext('2d');
      detail.drawImage($('island'),p.x-115,p.y-157,230,138,0,0,230,138);
      const action=charge?cabinetName(id):id===workSpot && work?(work.sideTrip?tripName(work):work.picked?'送达':'取餐'):title(id);
      const arrived=id!==null && reached(id,charge);
      desc.textContent=id===null?'点店名或闪电选目的地':action+' · '+metersTo(id,charge);
      if (backToOrder) backToOrder.hidden=id===workSpot && !charge;
      go.textContent=id===null?'前往':arrived?(charge?(r.battery>=100?'已满电':'立即换电'):'已到达'):'前往'+(charge?cabinetName(id):title(id));
      go.disabled=id===null || (arrived && (!charge || r.battery>=100));
      g.drawImage($('island'),0,0);
      bayCity.mapAlleys(g,r);
      if (id!==null && !arrived) {
        const line=road(id,charge);
        bayCity.guideLine(g,line,0,2.5);
        // 与不使用近道的大路比较，显示真实节省距离。技能故障不影响基础指引。
        if (routes.smart(r)) {
          const saved=Math.round(2*(routes.length(routes.path(r,stopPoint(id,charge),false))-routes.length(line)));
          desc.textContent='智能导航 · '+metres(routes.length(line)*2);
          if (saved>0) add('span',desc,'比大路省 '+metres(saved),'route-saving');
        } else if (r.devBug===1) desc.textContent='基础导航 · '+metersTo(id,charge)+'（智能导航待修）';
      }
      names.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(i===id));
        b.classList.toggle('delivery',i===workSpot);
      });
      // 入口菱标与建筑名牌分开，骑手已经站在该点时不再叠第二个图标。
      for (const [site,color,isCabinet] of [[workSpot,'#ff8263',false],[id,'#ffda41',charge]]) {
        if (site===null || reached(site,isCabinet)) continue;
        const {x,y}=stopPoint(site,isCabinet);
        g.save();g.translate(x,y);g.rotate(Math.PI/4);
        g.fillStyle='#141b39';g.fillRect(-16,-16,32,32);
        g.fillStyle=color;g.fillRect(-11,-11,22,22);
        g.restore();
      }
    }
    select(selected,toCabinet(selected));
    // 由键盘选定店名或柜子后，再按一次回车才出发；触屏仍可在图上连续预览。
    district.addEventListener('click',event=>{
      if (event.detail===0 && event.target.closest('.district-name,.map-plug') && !go.disabled) {
        go.focus({preventScroll:true});
        go.scrollIntoView({block:'nearest'});
      }
    });
    // 没指定换电目标时，从当前目的地或骑手附近开始选点。
    if (!mapCharge) names[selected??here].dataset.menuStart='';
  }

  function profile() {
    panel('骑手背包');
    rentSlip();
    message('今天送了 '+r.delivered+' 单 · 入账 ¥'+r.today+' · 本月 '+r.jobs+' 单');
    const stats=add('div',sheet,'','readings');
    for (const [name,value] of [['余额','¥'+r.cash],['电量',Math.ceil(r.battery)+'%'],
      ['饱腹',Math.round(r.hunger)],['体力',Math.round(r.energy)],['精神',Math.round(r.mood)],
      ['评分',r.rating.toFixed(1)],['编程','Lv.'+r.level],['交租',r.rentDay>30?'已交':Math.max(0,r.rentDay-r.day)+' 天']]){
      const el=add('div',stats,name);
      add('b',el,value);
    }
    if (r.team) message('队员 '+r.team+' 人 · 今天已帮跑 '+r.teamToday+' 单，每单分成 1 元。');
    message(['二手电动车','普通外卖箱','老旧手机','普通雨衣','老旧笔记本'].map((v,i)=>
      i===0 && r.bike ? '自行车' : r.gear.includes(i)?['极速电动车','恒温外卖箱','高性能手机','专业骑行套装','高性能工作站'][i]:v).join(' · '));
    message('摇杆 / WASD 骑行。没目标按 F 选地点，有目标按住 F 跟黄线，自动送时按 F 接管。手动 Shift 加速，过弯按空格漂移。E 互动，P 接单，M 地图，N 街坊，J 委托，C 换电，B 背包，H 收工。');
    message('11:00～14:00 按 R 抢急单，准时连击每单多赚 ¥1～5。来电按 1～3 回复，或按 Tab 后用 WASD 选、回车回复。');
    if (neighbors.status(r)) message(neighbors.status(r));
    message('等红灯时看倒计时，变绿后按空格或点「起步」短暂提速。按住 F 也能玩，错过不扣分。');
    if (r.achievements.length) message('已解锁：'+r.achievements.join('、'));
    // 次日才能吃昨晚煮的面。消耗饭盒和恢复属性在同一次保存完成，刷新不会再领。
    const lunch=r.evening.lunch;
    if (lunch?.day===r.day) main('吃自制便当 · '+lunch.name,()=>{
      if (r.evening.lunch!==lunch) return;
      for (const key of ['hunger','energy','mood']) r[key]=Math.min(100,r[key]+lunch[key]);
      r.evening.lunch=null;
      api.play('confirm');commit();close();note('吃完了'+lunch.name+'，又有劲跑单了！');
    });
    option('吃份便当 · ¥8',r.cash>=8 ? ()=>{
      r.cash-=8;r.hunger=Math.min(100,r.hunger+55);r.energy=Math.min(100,r.energy+30);
      commit();close();note('饱腹 +55 · 体力 +30');
    }:null);
    // 背包首选查看路线，防止打开时不小心买掉便当。
    if (!r.bike) option('找换电柜 · 续航 '+metres(riding.range(r)*2),charging).dataset.menuStart='';
    const shop=option('去车行 · '+(r.bike?'租电动车':'换免费自行车'),()=>pin(9));
    if (r.bike) shop.dataset.menuStart='';
  }

  // 点击交互时只处理指定的一单。门口有其他单时，可从追踪栏重新选择。
  function settle(o,choice) {
    const result=dispatch.deliver(r,o,choice);
    if (!result) return;
    // 交单当刻判断站长挑战，避免关掉结算页后时钟先走一步，把压线成功算成失败。
    const challenge=neighbors.tick(r,ui);
    for (const badge of result.badges) api.achieve(badge);
    commit();
    panel('送达 · +¥'+result.income);
    message(dish(o)+' → '+title(o.to));
    for (const line of result.story) message(line);
    if (challenge) message(challenge);
    message('余额 ¥'+r.cash+'　今天送了 '+r.delivered+' 单');
    if (result.badges.length) message('成就 · '+result.badges.join('、'));
    api.play('confirm');
    main(r.orders.length?'继续配送':'再接一单',r.orders.length?close:()=>orders());
    option('返回街道',close);
  }

  function drop(o) {
    const result=dispatch.arrive(r,o);
    if (!result) return;
    if (result.cancel) {
      api.achieve('需求变更');
      commit();panel('订单已取消');message('刚到公园，顾客取消了订单。白跑一趟。');
    } else if (result.changed) {
      if (result.changed===3) api.achieve('熟悉的需求');
      commit();panel('顾客修改了地址');message('「又得改一下，麻烦送去'+title(o.to)+'。」');
      message('这是这单第 '+result.changed+' 次改址，原计时继续。');
    } else if (result.event==='colleague') {
      panel('前同事');message('「哥，你怎么干这个了？」');
      ['体验一下生活。','自由职业，弹性工作。','我现在负责分布式物流末端交付。'].forEach((s,i)=>option(s,()=>settle(o,i)));
      return;
    } else if (result.event==='wifi') {
      panel('顾客备注');message('「麻烦帮我看看电脑为什么连不上 WiFi。」');
      ['帮忙解决 · 花 10 分钟','直接离开','让他重启试试'].forEach((s,i)=>option(s,()=>settle(o,i)));
      return;
    } else {
      settle(o,0);
      return;
    }
    main('继续',close);
  }

  // 同一门口优先执行玩家点名的任务。键盘、目标卡和右下角按钮共用这个判断。
  function atStop(spot,station) {
    // 柜子在店门右侧，骑手能换电时可能已经离开了店门范围。
    const canSwap=!r.bike && station!==null;
    if (canSwap && (spot<0 || toCabinet(station))) return {prompt:'换电'};
    if (spot<0) return {prompt:'交互'};
    if (r.pin===spot) {
      if (r.pinKind==='friend') return {prompt:'对话'};
      if (r.pinKind==='errand') return {prompt:'委托'};
      // 跟线经过本店入口时不要误开接单面板，也不要提前换电。
      if (toCabinet(spot) && !r.bike) return {prompt:'找柜'};
    }
    if (r.pin===null || r.pin===spot) {
      const order=r.orders.find(x=>place(x)===spot && x===focused()) || r.orders.find(x=>place(x)===spot);
      if (order) return {prompt:order.picked?'送达':'取餐',order};
    }
    return {prompt:canSwap?'换电':({0:'回家',9:'车行'})[spot] || '接单'};
  }

  // 无论按 N、点击角色还是按 E，打开已到达的街坊后都恢复订单导航。
  function talk(key) {
    if(r.pin!==null && r.pinKind==='friend' && nearby(r,r.pin)) {clearPin();commit();}
    neighbors.open(r,ui,key);
  }
  function interact() {
    const spot=nearest();
    const {prompt,order:o}=atStop(spot,dispatch.stationAt(r));
    if (prompt==='换电') return swapHere();
    if (prompt==='找柜') return note('沿黄线往右，停在绿色闪电柜前');
    if(spot<0) {note('骑到门前的黄色路标再交互');return;}
    if (prompt==='对话') return talk();
    if (prompt==='委托') return openErrand();
    if (o) {
      // 已到达才允许处理取消和改址；确定最终地址后再进楼，避免跑错楼层。
      if (o.picked && (o.event==='cancel' || (o.event==='change' && o.changes<3))) return drop(o);
      inside.open(r,o,ui,()=>{
        if (o.picked) return drop(o);
        if (!dispatch.pickup(r,o)) return;
        commit();api.play('confirm');
        note('已取'+dish(o)+(o.wait?' · 等餐 '+o.wait+' 分钟':'')+' → '+title(o.to));
        hud();
      });
      return;
    }
    if (spot===0) return finishDay();
    if (spot===9) {
      const paid=r.lease?.day===r.day;
      panel('电动车行');
      message('电动车每天 ¥'+terms.daily+'，早上自动续租。自行车免费，骑起来更费体力。');
      if (paid) message('今天的车租已结清，换车不退租，当天换回不再收钱。');
      const label=paid?'换回电动车':'租电动车 · ¥'+terms.daily;
      main(r.bike?label:'换一辆自行车',r.bike && !paid && r.cash<terms.daily ? null : ()=>{
        if (r.bike) {
          if (!dispatch.hire(r)) return;
        } else r.bike=true;
        clearPin();commit();close();
        note(r.bike?'改骑自行车 · 明天不续租':(paid?'今天不重复扣租':'车租 −¥'+terms.daily)+' · 余额 ¥'+r.cash);
      });
      option('查看订单',()=>orders());
      return;
    }
    orders();
  }

  // 可主动收工；凌晨一点强制结班。关掉确认面板不会提前清除手中的单。
  function finishDay() {
    const forced = r.minute>=1500;
    panel(forced?'凌晨一点 · 平台收摊':'今天收工？',!forced);
    message('失业第 '+r.day+' 天 · 送了 '+r.delivered+' 单 · 收入 ¥'+r.today);
    if(r.rushPay) message('其中午高峰连击奖励 ¥'+r.rushPay);
    const cost=dispatch.vehicleCost(r);
    message('车租 ¥'+cost+' · 扣租后 '+(r.today<cost?'−':'')+'¥'+Math.abs(r.today-cost)+' · 余额 ¥'+r.cash);
    if (r.rentDay<=30 && r.cash<r.housing) message('房租还差 ¥'+(r.housing-r.cash)+'。');
    if(r.orders.length) message('还有 '+r.orders.length+' 单没送完。现在收工将退单，评分每单扣 0.2。');
    main('回出租屋',()=>{
      r.rating=Math.max(1,Math.round(r.rating*10-r.orders.length*2)/10);
      r.orders=[];r.offers=[];r.focus=null;clearPin();
      close();api.night();
    });
    // 主动收工仍有在途订单时，默认保住订单，必须主动选中才退单。
    if(!forced) {
      const keep=option('继续跑单',close);
      if(r.orders.length) keep.dataset.menuStart='';
    }
  }

  // 距离按同一张路网换算；未取餐时显示到店的距离，不把两个地点的直线相加。
  function road(id,charge=toCabinet(id)) {
    return routes.navigate(r,r,stopPoint(id,charge));
  }
  function metersTo(id,charge=toCabinet(id)) {
    return reached(id,charge) ? '已到达' : metres(Math.ceil(routes.length(road(id,charge))*2));
  }
  // 街坊与订单按键分开；在同一站既能交付委托，也能给平台取餐。
  function openErrand() {
    // 已到委托点才清标记；途中点开查看任务时保留目的地。
    if (r.pin!==null && r.pinKind==='errand' && nearby(r,r.pin)) {clearPin();commit();}
    errands.open(r,{panel,message,option,main,close,commit,pin,note,play:api.play});
  }
  // 委托只在对应门口高亮，按 J 也可以打开。
  function sideJobs() {
    const task=errands.current(r), btn=$('errand');
    btn.hidden=!task;
    if (task) {
      const arrived=nearby(r,task.spot);
      btn.classList.toggle('ready',arrived);
      btn.textContent=arrived?(task.carrying?'交给街坊':'街坊委托'):'街坊·'+title(task.spot);
    }
  }
  // 常驻行动牌总是指向实际操作：没有任务时接单，在途时可按住导航，到了才开启取送。
  function mission(selected,station,prompt,warn) {
    const card=$('nextAction'), goal=focused(), arrived=selected!==null && reached(selected);
    const action=r.pin!==null?pinAction():goal?.sideTrip?tripName(goal):goal?.picked?'送到':'取餐';
    // 柜前的操作行已说明换电，标题只显示店名，避免手机上“柜”字单独换行。
    const name=r.pin!==null && r.pinKind==='friend'?neighbors.nameAt(r.pin):title(selected);
    const titleText=selected===null?'打开手机，选一单':arrived?'已到 · '+name:action+' · '+name;
    const hint=selected===null?'点这里或按 P 接单':arrived?'点这里或按 E '+prompt:
      '按住前往 / F · '+metersTo(selected);
    const code=selected+':'+arrived+':'+action;
    if(code!==previousGoal){
      if(arrived && !r.wake) api.play('confirm');
      previousGoal=code;
      card.classList.toggle('arrived',arrived);
      card.firstChild.textContent=titleText;
      $('act').classList.toggle('ready',arrived);
    }
    card.lastChild.textContent=hint;
    // 并单时只预警最紧急的一单；点击可立即切回该单，不打断其他订单的计时。
    const urgent=$('urgent'), power=$('powerAlert');
    const soonest=r.orders.reduce((a,b)=>!a || b.due<a.due?b:a,null);
    urgent.hidden=!soonest || soonest.due-r.minute>20;
    if(!urgent.hidden) {
      urgent.textContent='! '+dish(soonest)+' '+left(soonest);
      urgent.onclick=()=>choose(soonest);
      if (alarmFor!==soonest.id) {alarmFor=soonest.id;api.play('back');}
    }
    power.hidden=!warn;
    if(warn) power.textContent=(r.battery>0?'低电':'没电')+' · '+(station!==null?'换电':'找柜')+' C';
    const sway=$('sway'), level=riding.balance(r);
    sway.hidden=level===null;
    if (!sway.hidden) {
      sway.firstChild.nodeValue=level>=70?'松开加速':'奶茶';
      sway.style.setProperty('--fill',Math.round(level)+'%');
      sway.classList.toggle('danger',level>=70);
    }
    const nearbyName=neighbors.near(r);
    $('neighbor').classList.toggle('ready',!!nearbyName);
    $('neighbor').textContent=nearbyName?'对话':'街坊';
    $('neighbor').title=nearbyName?'与'+nearbyName+'交谈 · N':'街坊名册 · N';
  }

  // 午高峰报价直接显示在街上。高峰结束、满单或当前急单已被抢走时仍显示连击进度。
  function rushHud() {
    const banner=$('rush'), hot=dispatch.peak(r);
    if(hot===banner.hidden) {banner.hidden=!hot;gameAudio.peak(hot);}
    if(!hot) return;
    const o=r.offers.find(item=>item.rush);
    const canGrab=o && !dispatch.full(r);
    banner.classList.toggle('grab',!!canGrab);
    banner.firstChild.textContent='午高峰 ×'+r.streak+' · 下一单 +¥'+Math.min(5,r.streak+1);
    banner.lastChild.textContent=canGrab?'R 抢 '+dish(o)+' ¥'+o.fee+' · '+Math.ceil((o.expires-r.minute)/4)+'秒':'14:00 前准时送达';
    if(canGrab && lastRush!==o.id){lastRush=o.id;api.play('ping');}
  }
  // 不替玩家抢单，报价过期或满单只显示接单台，避免把下一份新订单误接下来。
  function grab() {
    if(!dispatch.peak(r)) return;
    if(lastRush && !dispatch.full(r) && dispatch.accept(r,lastRush)) {
      choose(focused());api.play('confirm');
    } else orders(dispatch.full(r));
  }
  // 路标和行动牌用同一组短动词，小屏也能辨认到站要做什么。
  function pinAction() {
    return ({friend:'找人',charge:'换电',race:'冲线',errand:'委托'})[r.pinKind] || '前往';
  }
  function hud() {
    sideJobs();
    const selected=target(), here=nearest(), panel=$('tracking');
    const power=r.bike?'自行车':r.battery>0?'电量 '+Math.ceil(r.battery)+'%':'没电推行';
    const heading=(r.trial?'试跑':'第 '+r.day+' 天')+'　'+clock(r.minute)+'　'+bayCity.weather(r)+'　¥'+r.cash+'　'+power;
    if($('meters').textContent!==heading) $('meters').textContent=heading;
    $('phone').textContent='接单 '+r.offers.length;
    const rows = r.orders.map(o=>({
      id:o.id,text:dish(o)+'　'+left(o),destination:stopName(o)+(o.sideTrip?' +¥'+o.sideTrip.bonus:' · ¥'+o.fee),
      selected:r.pin===null && r.focus===o.id,act:()=>choose(o)
    }));
    if(r.pin!==null) rows.unshift({id:'pin',text:pinAction()+' · '+title(r.pin),destination:metersTo(r.pin),selected:true,act:atlas});
    // 倒计时只替换文字，保持鼠标按下或触摸中的按钮不失去目标。
    if (panel.dataset.rows!==rows.map(o=>o.id).join(',')) {
      panel.replaceChildren();
      panel.dataset.rows=rows.map(o=>o.id).join(',');
      for (const row of rows) {
        const b=button(panel,'',()=>row.act());
        add('span',b,'');add('small',b,'');
      }
    }
    rows.forEach((row,i)=>{
      const b=panel.children[i];
      b.classList.toggle('tracked',!!row.selected);
      b.firstChild.textContent=row.text;
      b.lastChild.textContent=row.destination;
    });
    const station=dispatch.stationAt(r);
    const {prompt}=atStop(here,station);
    // 刚换完还停在柜前时标明已满，避免玩家重复点换电。
    const full=prompt==='换电' && r.battery>=100;
    $('act').textContent=full?'已满电':prompt;
    $('act').disabled=full || (here<0 && prompt!=='换电');
    // 远离站点时至少留出 180 道路像素的余量。订单与换电同站时提供独立按键，不替玩家决定先做哪件。
    const atCabinet=station!==null;
    const warn=!r.bike && (r.battery<=riding.low || riding.range(r)<=stationRoutes(r)[0].length+180);
    mission(selected,station,prompt,warn);
    rushHud();
    $('meters').classList.toggle('low',warn);
    $('meters').classList.toggle('empty',!r.bike && r.battery<=0);
    const charge=$('charge');
    charge.hidden=r.bike || r.battery>=100 || prompt==='换电' || (!warn && !atCabinet);
    charge.classList.toggle('ready',atCabinet);
    charge.textContent=atCabinet?'换电':'找换电柜';
    $('guide').textContent=auto?'停止脚本':selected===null?'选目的地':reached(selected)?'已到达':'按住前往';
    $('guide').classList.toggle('moving',!!pointing());
    $('sprint').classList.toggle('moving',!!sprinting());
  }

  // 沿黄线找第一次离开画面中央的交点。箭头顺着该段道路，不会越过河岸直指终点。
  function routeArrow(path) {
    const compass=$('compass');
    const w=city.width*.27,h=city.height*.21;
    for (let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y;
      if (Math.abs(b.x-r.x)<=w && Math.abs(b.y-r.y)<=h) continue;
      const tx=dx?(r.x+Math.sign(dx)*w-a.x)/dx:Infinity;
      const ty=dy?(r.y+Math.sign(dy)*h-a.y)/dy:Infinity;
      const t=Math.min(tx,ty);
      compass.hidden=false;
      compass.style.setProperty('--turn',Math.atan2(dy,dx)+'rad');
      compass.style.left=50+100*(a.x+dx*t-r.x)/city.width+'%';
      compass.style.top=50+100*(a.y+dy*t-r.y)/city.height+'%';
      return;
    }
    compass.hidden=true;
  }

  // 拦停后才读秒。提前转向或走开就取消；绿灯后即使不按键也照常通行。
  function showStart() {
    const btn=$('launch'),driftButton=$('drift');
    if (lightStart) {
      const {x,y,greenAt}=lightStart;
      if (r.minute-greenAt>=3.4 || (r.minute<greenAt && Math.hypot(r.x-x,r.y-y)>8)
          || (!r.bike && r.battery<=0) || r.flatUntil>r.minute) lightStart=null;
    }
    if (!lightStart) {
      if (!btn.hidden) {
        btn.hidden=true;driftButton.textContent='漂移';
        driftButton.classList.remove('go');
      }
      return;
    }
    const left=lightStart.greenAt-r.minute,go=left<=0;
    const early=!go && lightStart.earlyUntil>r.minute;
    const label=go?'起步！':early?'抢早了':'等绿灯';
    // 只在变色时响一次。早按可在变绿后重新按，不清空方向键或辅助导航。
    if (go && !lightStart.chimed) {lightStart.chimed=true;api.play('ping');}
    btn.hidden=false;
    const text=go?'点我或按空格起步！':(early?'早了，等绿灯':'绿灯时按空格')+' · '+Math.ceil(left/4)+' 秒';
    if (btn.textContent!==text) {
      btn.textContent=text;
      btn.classList.toggle('go',go);
      driftButton.textContent=label;
      driftButton.classList.toggle('go',go);
    }
    // 灯条先蓄满，绿灯后逐渐缩短，对应可操作的剩余时间。
    const progress=go?1+left/3.4:1-left/12;
    btn.style.setProperty('--charge',Math.round(100*progress)+'%');
  }

  // 绿灯后 0.85 秒内按一次，前 0.35 秒给完美起步；加速持续 1.5 秒，不替玩家选方向。
  function launch() {
    if (paused() || !lightStart) return;
    const elapsed=r.minute-lightStart.greenAt;
    if (elapsed<0) {lightStart.earlyUntil=r.minute+1.6;showStart();return;}
    if (elapsed>=3.4) return;
    launchBoost=elapsed<1.4 ? .5 : .3;
    launchUntil=r.minute+6;
    lightStart=null;showStart();
    api.play('confirm');
    note(launchBoost===.5?'完美起步！提速 50%':'起步成功！提速 30%',1400);
  }

  // 引导只在按住时生效；学会自动化且跑熟两次的路线才允许自动取送。
  function steer(dt) {
    const dest=target();
    let x=sticks.x + Number(held.has('d')||held.has('arrowright'))-Number(held.has('a')||held.has('arrowleft'));
    let y=sticks.y + Number(held.has('s')||held.has('arrowdown'))-Number(held.has('w')||held.has('arrowup'));
    const assisted=!(x||y) && dest!==null && pointing();
    if (x||y) {
      auto=false;journey=null;
    } else if (dest!==null && pointing()) {
      const end=stopPoint(dest);
      if (Math.hypot(r.x-end.x,r.y-end.y)<10) {
        riding.reset();
        journey=null;
        driving=false;
        dispatch.advance(r,dt);
        if (auto) {
          const o=focused();
          if (o && !o.picked) {
            // 未归还错袋等情况必须下车处理，停止脚本避免每帧重复尝试。
            if (!dispatch.pickup(r,o)) {auto=false;note('请按 E 进店处理取餐');return;}
            commit();note('脚本取餐 · '+dish(o)+' · 等了 '+o.wait+' 分钟');
          } else if(o) {
            auto=false;drop(o);
          }
        }
        return;
      }
      if (!journey) journey=road(dest).slice(1);
      while(journey.length && Math.hypot(journey[0].x-r.x,journey[0].y-r.y)<3) {
        journey.shift();riding.reset();
      }
      if (journey.length) {
        const p=journey[0],dx=p.x-r.x,dy=p.y-r.y;
        // 沿线段本身前进。斜跨桥和弯道也与导航线重合，不能交替走横竖两轴。
        const size=Math.hypot(dx,dy);
        x=dx/size;y=dy/size;
      } else journey=null;
    } else journey=null;
    const lastPower=r.battery;
    const result=riding.step(r,{x,y,boost:sprinting(),assisted,drift,launch:r.minute<launchUntil?launchBoost:0},dt);
    // 重复顶着同一条停车线不会重开窗口，仍然按路口真实相位计时。
    if (result.greenAt && result.greenAt!==lightStart?.greenAt) {
      lightStart={greenAt:result.greenAt,x:r.x,y:r.y};
      launchUntil=0;
    }
    drift=false;
    dispatch.advance(r,dt,result.distance);
    // 到达终点立即判定，不能等下一次仪表盘刷新才计时；施工结束后重新规划。
    if (r.bayRace && !r.bayRace.done) neighbors.tick(r,ui);
    if (r.roadworks && r.roadworks.until<=r.minute) {r.roadworks=null;journey=null;}
    driving=!!result.distance;
    if(result.found){commit();note('近道已解锁 · '+routes.alleyName(r));}
    if(result.toast) {note(result.toast);if(result.toast.includes('提速'))api.play('confirm');}
    if(result.pass) api.achieve('遥遥领先');
    if (lastPower>riding.low && r.battery<=riding.low) {
      api.play('ping');note('还剩 '+riding.low+'% 电 · 按 C 或点「找换电柜」',3100);
    }
    if (lastPower>0 && r.battery===0) {
      api.play('back');note('电量耗尽，正在推车 · 按 C 找换电柜');
    }
    if(result.spill){api.achieve('线上事故');commit();note('奶茶洒了！下次慢点骑。');}
    if(performance.now()>tipUntil) {
      const reason=result.blocked || neighbors.status(r) || (r.hunger<10 || r.energy<10 ? '有些累了，打开背包吃便当' : '');
      if ($('roadNote').textContent!==reason) {
        $('roadNote').textContent=reason;
        $('roadNote').classList.remove('warning');
      }
    }
  }

  // 使用较小的逻辑画布保留像素比例，手机横竖屏切换后即时重算。
  function resize() {
    if(!active) return;
    const scale=Math.max(1.4,Math.min(city.clientHeight/310,city.clientWidth/360,2.6));
    city.width=Math.round(city.clientWidth/scale);
    city.height=Math.round(city.clientHeight/scale);
  }
  function render() {
    const dest=target();
    const motion=!document.body.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 手动骑行随位置纠偏；按住前往时直接画当前剩余的路段，保证折角处的车和线一致。
    const path=dest===null?[]:journey?[r,...journey]:road(dest);
    const order=focused();
    const label=r.pin!==null?pinAction():order?.sideTrip?tripName(order):order?.picked?'送达':'取餐';
    bayCity.draw(ctx,r,{target:dest,charge:toCabinet(dest),label,time:tick,motion,
      moving:driving,shortcut:routes.canShortcut(r),path});
    routeArrow(path);
    showStart();
    riding.draw(ctx,r,motion?tick:0,r.minute<launchUntil);
    neighbors.draw(ctx,r,motion?tick:0);
  }
  function update(now) {
    if (!active) return;
    frame=requestAnimationFrame(update);
    if (paused()) {
      if(tipUntil>last) tipUntil+=now-last;
      last=now;return;
    }
    // 每秒四分钟；短步推进避免越过停车线。切到后台时不补算离线时间。
    let dt = Math.max(0,Math.min(.12,(now-last)/1000));
    tick+=dt;last=now;
    for (let left=dt*4;left>0 && !sheet.open;left-=.1) steer(Math.min(.1,left));
    // 事件只在街道推进，交易弹窗、步行场景和切后台都不会耗掉回话时间。
    if (sheet.open) return;
    calls.tick();
    if (r.minute>=1500 && !sheet.open) finishDay();
    if (now>=saveAt) {api.save();saveAt=now+2000;}
    if (now>=paintAt) {neighbors.tick(r,ui);hud();paintAt=now+120;}
    render();
  }

  // 手动关闭、丢失指针或后台切换时释放所有输入，避免返回后自己往前骑。
  function release() {
    // 离开骑行界面清除本次路口与加速状态，避免带到下次出车。
    lightStart=null;launchUntil=0;showStart();
    held.clear();sticks={x:0,y:0};drift=driving=heldBoost=heldGuide=auto=false;journey=null;
    $('stick').firstChild.style.transform='';
    riding.reset();
  }
  function open(run,controller) {
    r=run;api=controller;active=true;
    ui={panel,close,add,button,message,option,main,note,commit,sheet,play:api.play,pin,choose,orders,hud,
      isAuto:()=>auto,resetRoute:()=>{journey=null;auto=false;}};
    calls.open(r,ui);
    previousGoal='';lastRush=alarmFor=0;
    city.tabIndex=0;
    release();resize();
    last=performance.now();tick=saveAt=paintAt=tipUntil=0;
    $('tracking').dataset.rows='';$('roadNote').textContent='';
    hud();render();
    if(r.wake) wake();
    else city.focus({preventScroll:true});
    frame=requestAnimationFrame(update);
  }
  function stop() {
    active=false;cancelAnimationFrame(frame);release();close();calls.stop();
    gameAudio.peak(false);$('rush').hidden=true;
  }

  // 键盘与触控走同一份交互逻辑。弹窗内的选择由 menuKeys 处理。
  $('phone').onclick=()=>orders();
  $('profile').onclick=$('meters').onclick=profile;
  $('act').onclick=interact;
  $('atlas').onclick=()=>atlas();
  // 到柜时可一键换电，不在服务范围则展示按路程排序的导航选项。
  function chargeAction() {
    if (!r.bike && dispatch.stationAt(r)!==null) swapHere();
    else charging();
  }
  // 点击远处的柜子只会带路，到了同一台机器前才实际换电。
  function visitCabinet(id) {
    if(r.bike) return note('自行车不用换电');
    if(dispatch.nearCabinet(r,id)) return swapHere();
    pin(id,'charge');
  }
  $('charge').onclick=chargeAction;
  $('powerAlert').onclick=chargeAction;
  $('neighbor').onclick=()=>talk();
  $('rush').onclick=grab;
  // 按下漂移只登记一次，手机可同时拖摇杆按加速。未进入高速时给出触发条件。
  function tryDrift() {
    if(lightStart) return launch();
    if (!sprinting() && !driving) return note('手动加速骑行，转弯时点漂移');
    if (pointing()) return note('松开前往，手动加速转弯再漂移');
    drift=true;
  }
  $('drift').onpointerdown=e=>{if(!paused()){e.preventDefault();tryDrift();}};
  $('drift').onclick=e=>{if(e.detail===0)tryDrift();};
  // 触屏按下即判断时机，不用等到抬手；键盘激活保留原生按钮语义。
  $('launch').onpointerdown=e=>{e.preventDefault();launch();};
  $('launch').onclick=e=>{if(e.detail===0)launch();};
  // 点击目标牌进入下一步。按住途中目标与「前往」共享触控逻辑，松手不自动进店。
  $('nextAction').onclick=e=>{
    if (e.currentTarget.dataset.navigation==='yes' && e.detail!==0) return;
    if (target()===null) orders();
    else if (reached(target())) interact();
    else atlas();
  };
  $('errand').onclick=openErrand;
  $('endDay').onclick=()=>finishDay();
  // 打开设置或主动选来电时也松开油门，避免关窗后继续沿上一个方向骑行。
  $('options').addEventListener('click',()=>{if(active)release();});
  $('ride').addEventListener('focusin',event=>{
    if(active && event.target.closest('#rideCall'))release();
  });
  // 键盘 F 和屏幕导航键共用入口。停止脚本或打开地图后，本次按下不再驱动车辆。
  function startGuide() {
    if (auto) {
      release();hud();note('已停止自动送 · 按住 F 继续跟线');
      return false;
    }
    if (target()===null) {atlas();return false;}
    return true;
  }
  document.addEventListener('keydown',e=>{
    if(!active || e.altKey || e.ctrlKey || e.metaKey) return;
    const key=e.key.toLowerCase();
    // 海图打开时游戏暂停，但 M 仍可收起当前地图；其他弹窗不能被快捷键带走。
    if (key==='m' && sheet.open && sheet.classList.contains('wide') && !e.repeat) {
      e.preventDefault();close();return;
    }
    if(paused()) return;
    if(key==='f') {
      // 首次按下才进入导航。按住不放产生的重复事件不能重开地图或让刚停下的车自行起步。
      e.preventDefault();
      if(!e.repeat && startGuide()) held.add(key);
    } else if(['a','s','d','w','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(key)){
      // 在菜单按住方向键再关窗，必须松开重按才重新起步。
      e.preventDefault();if(!e.repeat)held.add(key);
    } else if (!e.repeat) {
      if(calls.key(key)) {e.preventDefault();return;}
      if(key==='r') grab();
      if(key==='n') talk();
      // 跟线停在门口时，空格不能触发到站操作；按钮获得焦点时保留原生键盘激活。
      if(key===' ' && (lightStart || !e.target.closest('button'))) {e.preventDefault();tryDrift();return;}
      if(key==='e') {e.preventDefault();interact();}
      if(key==='j') openErrand();
      if(key==='c') chargeAction();
      if(key==='p') orders();
      if(key==='m') atlas();
      if(key==='b') profile();
      // 收工沿用按钮的确认弹窗，误按 H 不会直接退单。
      if(key==='h') finishDay();
    }
  });
  document.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
  for(const id of ['guide','sprint','stick','nextAction']){
    const el=$(id);
    function steerStick(e) {
      if(!el.hasPointerCapture(e.pointerId) || id!=='stick') return;
      const box=el.getBoundingClientRect(),size=box.width*.35;
      const x=(e.clientX-box.left-box.width/2)/size, y=(e.clientY-box.top-box.height/2)/size;
      const scale=Math.max(1,Math.hypot(x,y));
      sticks={x:x/scale,y:y/scale};
      el.firstChild.style.transform='translate('+sticks.x*size+'px,'+sticks.y*size+'px)';
    }
    el.onpointerdown=e=>{
      if(paused()) return;
      if(id==='nextAction'){
        const moving=target()!==null && !reached(target());
        el.dataset.navigation=moving?'yes':'no';
        if(!moving)return;
      }
      e.preventDefault();
      if(id==='guide' && !startGuide())return;
      el.setPointerCapture(e.pointerId);
      if(id==='guide' || id==='nextAction') heldGuide=true;
      if(id==='sprint') heldBoost=true;
      steerStick(e);
    };
    el.onpointermove=steerStick;
    el.onlostpointercapture=()=>{
      if(id==='guide' || id==='nextAction') heldGuide=false;
      if(id==='sprint') heldBoost=false;
      if(id==='stick'){sticks={x:0,y:0};el.firstChild.style.transform='';}
    };
  }
  // 只接受起点与终点同在街景内的轻触。长按前往后，即使按钮文字变短，
  // 松手生成的合成 click 也不能穿透控件，改掉玩家正在送的那一单。
  let tap;
  city.onpointerdown=e=>{tap={id:e.pointerId,x:e.clientX,y:e.clientY};};
  city.onpointercancel=()=>{tap=null;};
  city.onpointerup=e=>{
    const start=tap;
    tap=null;
    if(paused() || start?.id!==e.pointerId || Math.hypot(start.x-e.clientX,start.y-e.clientY)>10) return;
    const box=city.getBoundingClientRect();
    const x=(e.clientX-box.left)*city.width/box.width-Math.round(city.width/2-r.x);
    const y=(e.clientY-box.top)*city.height/box.height-Math.round(city.height/2-r.y);
    // 机器画在店铺的点击区域内，先命中绿色柜体。远处只导航，实际到柜才能扣时换电。
    const cabinet=bayCity.pickCabinet(x,y);
    if(cabinet!==null) return visitCabinet(cabinet);
    const npc=neighbors.pick(r,x,y);
    if(npc){talk(npc);return;}
    const i=dispatch.names.findIndex((_,i)=>{
      const p=routes.point(i);
      return Math.abs(p.x-x)<90 && y>=p.y-144 && y<=p.y+12;
    });
    if(i<0)return;
    if(nearby(r,i)) interact();
    else pin(i);
  };
  window.addEventListener('resize',()=>{if(active){resize();render();}});
  window.addEventListener('blur',()=>{if(active)release();});
  document.addEventListener('visibilitychange',()=>{
    if(active && document.hidden){release();api.save();}
  });
  window.addEventListener('pagehide',()=>{if(active)api.save();});
  return {open,stop};
})();
