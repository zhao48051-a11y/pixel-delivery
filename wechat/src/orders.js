// 城市的一天：派单、接取派送、收入和消耗共用一套游戏时钟，打开面板时暂停。
const dispatch = (() => {
  'use strict';
  // 首周：手里只有现金，已付给房东的部分不能拿去买装备。车租按游戏日收取，和房租分开。
  const terms={cash:128, daily:18, rent:2800, prepaid:2200};
  // 西岸独立站保留正门服务。商家沿用原地图编号，换电点单独设在门右侧的机器前。
  const mainStation=8;
  const stations=[mainStation,1,6,10];
  // 下标与街区图集一致。路线从人行道正下方的入口出发。
  const names = ['出租屋','早餐摊','像素小学','海湾医院','老小区','兰州拉面','海湾奶茶','前公司',
    '换电站','电动车行','炸鸡店','云顶豪庭','城中村','海湾烧烤','智谷大厦','海湾公园'];
  // 配送距离是平台报价里程；实际导航按道路计算，等待和进楼时间计入所有订单。
  const menu = [
    ['兰州拉面',5,4,800,5,'出餐快 · 爬楼'],
    ['珍珠奶茶',6,3,1200,7,'急加速容易洒'],
    ['疯狂星期四',10,2,2000,12,'排队取餐'],
    ['高档小区',5,11,1000,9,'门口停车 · 步行'],
    ['前公司下午茶',6,7,500,18,'可能遇到前同事'],
    ['双蛋煎饼',1,14,1600,11,'早餐单 · 等电梯'],
    ['炭烤肉串',13,12,800,10,'夜宵单 · 热着送'],
    ['牛肉盖饭',5,14,1200,10,'顾客有备注'],
    ['炸鸡套餐',10,15,1100,8,'公园野餐'],
    ['柠檬茶',6,12,1500,10,'注意临时改址'],
    ['孜然烤翅',13,0,1700,13,'深夜加餐'],
    ['加急双人面',5,3,1500,11,'出餐快 · 双人份']
  ];
  const dish = o => menu[o.kind][0];
  const place = o => o.picked ? o.to : o.from;
  const capacity = r => r.skills.includes(2) ? 3 : 2;
  const full = r => r.orders.length >= capacity(r);
  const peak = r => r.minute >= 660 && r.minute < 840;
  const distance = (r, id) => Math.hypot(r.x-routes.point(id).x,r.y-routes.point(id).y);
  const nearby = (r, id) => distance(r,id) <= 38;
  const floorTime = id => ({4:5,7:4,11:6,14:4})[id] || 0;
  // 每个小区的目标楼栋固定。首次配送后只需保存点位编号即可恢复门牌与走法。
  const entrances = {4:'北门 · 3 栋 502',7:'东门 · A 座 8 楼',11:'北门 · 6 栋 101',14:'西门 · B 座 12 楼'};
  const address = (r,id) => r.skills.includes(3) && r.doors.includes(id) ? entrances[id] : null;
  const random = n => Math.floor(Math.random()*n);
  const title = id => names[id];

  // 每张订单只在生成时抽取一次事件，刷新、切换地图和交互不会重抽。
  function issue(r, kind) {
    const [,from,to,meters,price,hint] = menu[kind];
    const roll = Math.random();
    let event = '';
    if (kind === 4) event = roll < .6 ? 'colleague' : roll < .8 ? 'boss' : '';
    if (kind === 7) event = 'wifi';
    if (kind === 8 && roll < .4) event = 'cancel';
    if (kind === 9) event = 'change';
    const wait = kind === 2 ? 12 + random(9) : kind === 0 || kind===11 ? 0 : 2 + random(19);
    // 报价按普通导航预留到店时间，智能导航节省的时间留给玩家，不压缩订单期限。
    const approach = routes.length(routes.path(r,routes.point(from),r.shortcut));
    const limit = [70,95,115,96,80,110,90,100,100,155,115,95][kind]
      + Math.ceil(approach/24) + (r.day===1 && !r.delivered ? 22 : 0);
    // 恶劣天气补贴锁定在报价上，途中放晴不追扣。午高峰的限时单另由抢单台标记。
    const wet=r.rain || r.stormUntil>r.minute;
    return {id:++r.serial,kind,from,to,meters,fee:price + (wet ? 2 : 0),hint,event,wait,limit,
      stairs:floorTime(to),drink:from === 6,picked:false,spilled:false,changes:0,
      due:0,expires:r.minute+90+random(61)};
  }

  // 清晨和深夜都有专属单；午高峰每批更多且间隔缩短。旧报价过期后自动退出。
  function refresh(r, first=false) {
    r.offers = r.offers.filter(o => o.expires > r.minute && !(o.kind===5 && r.minute>=630));
    const hot = peak(r);
    if (!first && r.minute < r.refreshAt && hot === r.hot) return;
    r.hot = hot;
    r.refreshAt = r.minute + (hot ? 12 : 38);
    const cap = (r.gear.includes(2) ? 6 : 4) - (hot ? 0 : 1);
    const pool = [0,1,2,3,4,7,8,9,11];
    const special = r.minute < 630 ? 5 : r.minute >= 1140 ? (random(2) ? 6 : 10) : null;
    if (special !== null) pool.push(special);
    const forced = first ? [0,1,5] : [];
    if (!first && special !== null && !r.offers.some(o => o.from === menu[special][1])) {
      forced.push(special);
      if (r.offers.length >= cap) r.offers.pop();
    }
    const count = first ? 3 : hot ? 3 : 1;
    for (let i=0;i<count && r.offers.length<cap;i++) {
      const choices = pool.filter(kind => !r.offers.some(o => o.kind === kind));
      const kind = forced.shift() ?? choices[random(choices.length)];
      r.offers.push(issue(r,kind));
    }
    // 高峰每次只有一份加价急单。到期只从未接池离开，已经抢到的单按正常时限配送。
    if (hot && !r.offers.some(o=>o.rush) && r.offers.length) {
      const urgent=r.offers[r.offers.length-1];
      urgent.rush=true;
      urgent.fee+=3;
      urgent.expires=Math.min(r.minute+32,840);
    }
  }

  // 租车和当天换回电动车共用入口。lease 记录最近一次租用的游戏日与实扣费用；
  // 同一天已付费就直接换车，余额不足时不扣钱、也不把自行车换走。
  function hire(r) {
    if (r.lease?.day!==r.day) {
      if (r.cash<terms.daily) return false;
      r.cash-=terms.daily;
      r.lease={day:r.day,fee:terms.daily};
    }
    r.bike=false;
    return true;
  }

  // 返回柜子正前方可骑行的停车点，供绘制、导航和交互共用。非换电地点没有柜点。
  function cabinet(id) {
    if (!stations.includes(id)) return null;
    const door=routes.point(id);
    return {x:door.x+62,y:door.y};
  }

  // 骑手距机器前方 30 个道路像素以内可换电。缺少坐标或柜点时一律视为未到达。
  function nearCabinet(pos,id) {
    const point=cabinet(id);
    return !!point && Number.isFinite(pos?.x) && Number.isFinite(pos?.y)
      && Math.hypot(pos.x-point.x,pos.y-point.y)<=30;
  }

  // 返回骑手所在服务点的地图编号。商家门口只负责取餐，独立站的正门和柜前都受理。
  function stationAt(pos) {
    if (!Number.isFinite(pos?.x) || !Number.isFinite(pos?.y)) return null;
    if (nearby(pos,mainStation)) return mainStation;
    return stations.find(id=>nearCabinet(pos,id)) ?? null;
  }

  // 在服务范围内免费换满，原单继续计时三分钟；自行车、满电和远程操作均拒绝且不计时。
  function swap(r) {
    if (r.bike || r.battery>=100 || stationAt(r)===null) return false;
    r.battery=100;
    advance(r,3);
    return true;
  }

  // 当天租费计支出，不冲减配送毛收入，也不再计入次日的账单。
  const vehicleCost = r=>r.lease?.day===r.day ? r.lease.fee : 0;

  // 夜里睡醒后保留生活、技能和熟路，清空当天并单及首单超时保护的用量。
  function morning(r) {
    // 只对继续使用电动车的玩家续租；付不起时改骑免费自行车，留够钱再去车行租。
    if (!r.bike && !hire(r)) r.bike=true;
    Object.assign(r,routes.point(r.day===1 ? 9 : 0),{
      world:3,minute:420,dir:0,rain:r.day%3===0 || (r.day>1 && Math.random()<.18),
      offers:[],orders:[],today:0,delivered:0,teamToday:0,protected:false,
      // streak 仅计本人本日连续准时单；rushPay 是已入账的高峰连击奖金。
      // 仅手动定位时记录到站目的，空串兼容无类型的旧地图标记。
      wake:true,focus:null,pin:null,pinKind:'',refreshAt:420,hot:false,streak:0,rushPay:0,
      stormUntil:0,flatUntil:0,roadworks:null
    });
    refresh(r,true);
  }

  // 仅在玩家点击租车时开档。housing 是本月应结尾款，是否已交仍由 rentDay 判断。
  function create() {
    const run = {day:1,cash:terms.cash,lease:null,housing:terms.rent-terms.prepaid,
      battery:100,hunger:100,energy:100,mood:70,rating:4.8,level:1,
      rentDay:8,skills:[],gear:[],room:[],achievements:[],endings:[],jobs:0,earned:0,team:0,
      serial:0,bike:false,shortcut:false,visits:menu.map(()=>0),doors:[],...nightGame.initial()};
    morning(run);
    return run;
  }

  // v0.2 的城市是 4×4 网格。旧档若停在门口就送回原店，其余位置按所在街区投到新路网。
  // 仅修改还没写回浏览器的副本；旧坐标越界、位于建筑物内或来自未知版本时不尝试修复。
  function migrate(r) {
    if (r && typeof r==='object') {
      // v0.9 旧档只丢弃停用的路线奖励标记，现金、体力和当日收入已经入账，不能再增减。
      delete r.stamps;
      for (const list of [r.orders,r.offers]) {
        if (Array.isArray(list)) for (const order of list) {
          if (order && typeof order==='object') delete order.trail;
        }
      }
      // 更早的旧档没有连击历史，今天从零起步；已接单的备餐时间从读档位置起算一次。
      r.streak??=0;
      r.rushPay??=0;
      if (Array.isArray(r.orders)) for (const o of r.orders) {
        if (o && !o.picked && o.readyAt===undefined) o.readyAt=r.minute+o.wait;
      }
    }
    // 旧档不重算现金和房租，也不追扣已经开始的这一天。次日按所选车型正常续租。
    if (r && r.housing===undefined && r.lease===undefined) {
      r.housing=terms.rent;
      r.lease={day:r.day,fee:0};
    }
    if (!r || r.world !== undefined || !Number.isFinite(r.x) || !Number.isFinite(r.y)) return;
    const {x,y}=r;
    if (x < -23 || x > 983 || y < -23 || y > 727) return;
    const onStreet = Math.abs(x-240*Math.round(x/240))<=23 || Math.abs(y-176*Math.round(y/176))<=23;
    const inAlley = Math.abs(x-120)<=10 && y>=528 && y<=704;
    if (!onStreet && !inAlley) return;
    const spot=names.findIndex((_,i)=>Math.hypot(x-120-240*(i%4),y-176-176*Math.floor(i/4))<=38);
    const pos = spot>=0 ? routes.point(spot) : routes.nearest(
      inAlley && r.shortcut ? {x:258,y:765+(y-528)*229/176} : {x:95+x*1.45,y:60+1.32*y},r.shortcut);
    Object.assign(r,pos,{world:3});
  }

  // 损坏存档只读保护。订单中的所有场景索引、状态与数值均须合法，界面不信任外来文案。
  function valid(r) {
    const int = (v,lo,hi) => Number.isInteger(v) && v>=lo && v<=hi;
    const list = (a,check) => Array.isArray(a) && a.every(check);
    const site = id => int(id,0,15);
    const order = o => o && int(o.id,1,r.serial) && int(o.kind,0,menu.length-1)
      && site(o.from) && site(o.to) && o.from===menu[o.kind][1] && o.to!==o.from && int(o.changes,0,3)
      && ['','colleague','boss','wifi','cancel','change'].includes(o.event)
      && ['picked','spilled','drink'].every(k => typeof o[k]==='boolean')
      && (o.sway===undefined || (Number.isFinite(o.sway) && o.sway>=0 && o.sway<=100))
      && (o.readyAt===undefined || (Number.isFinite(o.readyAt) && o.readyAt>=0))
      && (o.rush===undefined || typeof o.rush==='boolean')
      && ['fee','due','expires','meters','limit','wait','stairs','changes'].every(k => Number.isFinite(o[k]) && o[k]>=0);
    return r && r.world===3 && int(r.dir,0,3) && int(r.day,1,30)
      && [terms.rent,terms.rent-terms.prepaid].includes(r.housing)
      && (r.lease===null || (r.lease && int(r.lease.day,1,r.day) && [0,terms.daily].includes(r.lease.fee)))
      && (r.bike || r.lease?.day===r.day)
      && [8,38].includes(r.rentDay) && int(r.team,0,5) && int(r.level,1,13)
      && int(r.streak,0,Number.MAX_SAFE_INTEGER) && int(r.rushPay,0,Number.MAX_SAFE_INTEGER)
      && ['cash','serial','team','teamToday','jobs','delivered','today','earned','level'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)
      && ['minute','x','y','rating','refreshAt'].every(k=>Number.isFinite(r[k]))
      && r.minute>=420 && r.minute<=1620 && r.rating>=1 && r.rating<=5
      && ['battery','hunger','energy','mood'].every(k=>Number.isFinite(r[k])&&r[k]>=0&&r[k]<=100)
      && ['rain','wake','bike','shortcut','protected','hot'].every(k=>typeof r[k]==='boolean')
      && list(r.skills,i=>int(i,0,11)) && list(r.gear,i=>int(i,0,4)) && list(r.room,i=>int(i,0,4))
      && list(r.visits,n=>Number.isSafeInteger(n)&&n>=0) && r.visits.length===menu.length && list(r.doors,site)
      && list(r.achievements,s=>typeof s==='string') && list(r.endings,s=>typeof s==='string')
      && (r.rule===undefined || (r.rule && Number.isFinite(r.rule.price) && Number.isFinite(r.rule.range) && typeof r.rule.fast==='boolean'))
      && list(r.offers,order) && r.offers.length<=6 && list(r.orders,order) && r.orders.length<=capacity(r)
      && r.offers.every(o=>!o.picked && o.due===0) && r.orders.every(o=>o.due>0)
      && new Set([...r.offers,...r.orders].map(o=>o.id)).size===r.offers.length+r.orders.length
      && (r.pin===null || site(r.pin)) && (r.focus===null || r.orders.some(o=>o.id===r.focus))
      && (typeof neighbors==='undefined' || neighbors.valid(r))
      && routes.path(r,routes.point(0),true).length>0 && nightGame.valid(r);
  }

  // 抢单只移动一次同一编号的报价；选择其他订单只改变目标，不改倒计时。
  function accept(r,id) {
    const offer = r.offers.find(o=>o.id===id);
    if (!offer || full(r) || r.minute>=offer.expires) return false;
    offer.due = r.minute+offer.limit;
    // 厨房与骑手同时开工。先送其他单再回来时，只补还没做完的分钟数。
    offer.readyAt = r.minute+offer.wait;
    r.offers = r.offers.filter(o=>o.id!==id);
    r.orders.push(offer);
    r.focus = id;
    r.pin = null;
    return true;
  }

  function remove(r,o) {
    r.orders = r.orders.filter(item=>item.id!==o.id);
    if (r.focus === o.id) r.focus = r.orders[0]?.id ?? null;
    r.pin = null;
  }

  // 团队按完整出勤小时贡献订单，不模拟点击；本人到店等待期间队友也在工作。
  function credit(r,amount,count) {
    r.cash += amount;
    r.earned += amount;
    r.today += amount;
    r.delivered += count;
    r.jobs += count;
  }

  function advance(r,minutes,travelled=0) {
    const before = Math.floor(r.minute/60);
    r.minute = Math.min(1500,r.minute+minutes);
    r.hunger = Math.max(0,r.hunger-minutes*.095);
    r.energy = Math.max(0,r.energy-travelled/(r.bike ? 115 : 235)-minutes*.018);
    const share = (Math.floor(r.minute/60)-before)*r.team;
    if (share) {
      credit(r,share,share);
      r.teamToday += share;
    }
    refresh(r);
  }

  // 在同一门口多次取餐也只计算一次等待。营业时间限制派单，不会取消已接订单。
  function pickup(r,o) {
    if (!r.orders.includes(o) || o.picked || !nearby(r,o.from)) return false;
    // 取错的餐袋必须先归还，自动配送也不能绕过这一步，0 号架同样有效。
    if (Number.isInteger(o.inside?.state?.wrong)) return false;
    if (Number.isFinite(o.readyAt)) o.wait=Math.max(0,Math.ceil(o.readyAt-r.minute));
    advance(r,o.wait);
    o.picked = true;
    r.focus = o.id;
    r.pin = null;
    return true;
  }

  // 到达后才允许取消或连续改址。下一次须实际到达新地址，不能原地连点。
  function arrive(r,o) {
    if (!r.orders.includes(o) || !o.picked || !nearby(r,o.to)) return null;
    if (o.event==='cancel') {
      remove(r,o);
      return {cancel:true};
    }
    if (o.event==='change' && o.changes<3) {
      o.to = [13,14,15][o.changes++];
      o.stairs = floorTime(o.to);
      r.pin = null;
      r.focus = o.id;
      return {changed:o.changes};
    }
    return {event:o.event};
  }

  // 对话、进楼与入账在同一操作里处理；从进行中删除后，旧按钮无法再次收钱。
  function deliver(r,o,choice=0) {
    if (!r.orders.includes(o) || !o.picked || !nearby(r,o.to) || o.event==='cancel'
        || (o.event==='change' && o.changes<3)) return null;
    const story = [];
    const badges = [];
    const cached = r.skills.includes(3) && r.doors.includes(o.to);
    if (o.stairs) {
      const minutes = cached ? Math.max(0,o.stairs-2) : o.stairs;
      const action = o.to===4 ? '爬楼' : o.to===11 ? '下车步行' : '等电梯';
      advance(r,minutes);
      story.push(entrances[o.to]+' · '+action+' '+minutes+' 分钟'+(cached ? ' · 入口缓存省了 2 分钟' : ''));
    }
    if (!r.doors.includes(o.to)) r.doors.push(o.to);
    let tip = 0;
    if (o.event==='wifi' && choice!==1) {
      const fixed = choice===0 || Math.random()<.5;
      if (choice===0) {
        advance(r,10);
        tip=20;
        story.push('修好 WiFi，用时 10 分钟 · 小费 +¥20');
      } else story.push(fixed ? '重启成功，网通了！' : '重启没用，顾客去找网管了。');
      if (fixed) badges.push('全栈工程师');
    }
    if (o.event==='colleague' && choice===2) {
      r.mood = Math.min(100,r.mood+10);
      story.push('前同事肃然起敬 · 精神 +10');
    }
    const late = r.minute > o.due;
    const shield = late && r.skills.includes(5) && !r.protected;
    if (shield) r.protected = true;
    const penalty = late && !shield ? Math.ceil(o.fee/2) : 0;
    const damage = o.spilled && !r.gear.includes(1) ? 3 : 0;
    // 结算时才认定准时。超时保护只免扣钱，不能延续连击；好友、小费与团队不叠加连击。
    r.streak=late ? 0 : r.streak+1;
    const combo=peak(r) ? Math.min(5,r.streak) : 0;
    r.rushPay+=combo;
    const income = Math.max(0,o.fee-penalty-damage)+tip+combo;
    story.push('配送费 ¥'+o.fee+(late ? shield ? ' · 首次超时免扣' : ' · 超时 −¥'+penalty : ' · 准时'));
    if (combo) story.push('午高峰 · 连续准时 '+r.streak+' 单，奖金 +¥'+combo);
    else if (late) story.push('准时连击中断');
    if (o.spilled) story.push(damage ? '饮料洒出 −¥3' : '恒温箱保护 · 洒餐免损');
    if (o.event==='boss' && !late && !o.spilled) {
      badges.push('此处不留爷');
      story.push('前老板给了五星好评。');
    }
    if (r.day===1 && income>0) badges.push('降本增效');
    r.rating = Math.max(1,Math.min(50,Math.round(10*r.rating)+(late || damage ? -2 : 1))/10);
    r.mood = Math.max(0,r.mood-(late ? 5 : 0));
    r.visits[o.kind]++;
    remove(r,o);
    credit(r,income,1);
    return {income,badges,story};
  }
  return {terms,stations,cabinet,nearCabinet,stationAt,hire,vehicleCost,swap,create,migrate,valid,morning,refresh,issue,advance,accept,pickup,arrive,deliver,address,
    names,title,menu,place,dish,distance,nearby,capacity,full,peak};
})();
