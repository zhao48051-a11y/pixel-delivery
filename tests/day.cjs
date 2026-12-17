// 日间规则回归：在隔离环境加载游戏原脚本，不修改浏览器存档，也不替玩家解锁成就。
// 项目根目录运行 node tests/day.cjs。只在全部断言通过时更新同目录的结果文本。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const context = vm.createContext({});
for (const file of ['world.js','route.js','city.js','ride.js','night.js','orders.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context,{filename:file});
}
const {routes,bayCity,riding,dispatch:d} = vm.runInContext('({routes,bayCity,riding,dispatch})',context);
// 通过随机数边界覆盖两侧分支，不直接篡改派单后的概率结果。
let draw = 0;
context.draw = () => draw;
vm.runInContext('Math.random = draw',context);
// 版本号与本轮订单及旧档兼容性检查保持一致。
const report = ['像素湾 · 外卖篇 v0.10.2 日间回归 / ' + process.version + ' / node tests/day.cjs',
  '范围：真实脚本的规则层，控制随机值、时间和技能等初始条件。未模拟 UI 点击、视频或浏览器持久化。'];
const check = s => report.push('通过 · ' + s);
const copy = value => JSON.parse(JSON.stringify(value));

// 首日车行东边红灯：离线一像素时按住 F，刚到线就松开，不应要求再骑一步才提示。
{
  const rider=Object.assign(d.create(),{x:735,y:715,minute:420});
  riding.reset();
  const arrival=riding.step(rider,{x:1,y:0,assisted:true},.1);
  assert.equal(arrival.greenAt,432);
  assert.equal(rider.x,736);
  assert.equal(arrival.distance,1);
  assert(rider.battery<100);
  const battery=rider.battery;
  const waiting=riding.step(rider,{x:0,y:0},.1);
  assert.equal(waiting.distance,0);
  assert.equal(rider.battery,battery);
  check('跟线到达红灯停车线当步就提示起步，松开后原地等待不耗电');
}

// 默认骑到门口，toCabinet 为真时单独骑到实体柜前。每步 0.05 游戏分钟，红灯和避让照常耗时。
function ride(run,site,boost=false,toCabinet=false) {
  const goal=toCabinet ? d.cabinet(site) : routes.point(site);
  const way = routes.navigate(run,run,goal);
  assert(way.length);
  let steps=0, spills=0, stopped=false;
  for (const p of way.slice(1)) {
    riding.reset();
    while (Math.hypot(run.x-p.x,run.y-p.y)>2) {
      assert(++steps<6000,'未到达：'+d.title(site)+'，停在 '+run.x+','+run.y);
      const dx=p.x-run.x,dy=p.y-run.y,length=Math.hypot(dx,dy);
      // 普通路程按 F 辅助的限速骑行，冲刺用手动方向键，避免把擦身加速算进普通路程。
      const delta = riding.step(run,{x:dx/length,y:dy/length,boost,assisted:!boost},.05);
      d.advance(run,.05,delta.distance);
      if (delta.spill) spills++;
      if (delta.blocked==='红灯等一等') stopped=true;
    }
  }
  assert(toCabinet ? d.nearCabinet(run,site) : d.nearby(run,site));
  assert(d.valid(run));
  return {steps,spills,stopped};
}

// 可复现的订单池；指定菜品，仍由正式派单计算价格、截止时间、特殊事件。
function book(run,kind) {
  const o = d.issue(run,kind);
  run.offers=[o];
  assert(d.accept(run,o.id));
  return o;
}

// 正常从门店取走，检查等待只计一次。
function pick(run,o) {
  ride(run,o.from);
  const start = run.minute;
  assert(d.pickup(run,o));
  assert(!d.pickup(run,o));
  assert.equal(run.minute,start+o.wait);
}

// 只核对经营现金与应付额，不把房租预付款当作跑单收入，也不把押金算作现有现金。
const capital=128, rent=18, wallet=capital-rent;
const fresh=d.create();
assert.equal(fresh.housing,600);
assert.equal(fresh.housing+2200,2800);
assert.equal(fresh.cash,wallet);
assert.equal(fresh.earned,0);
assert.equal(fresh.today,0);
assert.equal(d.vehicleCost(fresh),rent);
assert.deepEqual(copy(fresh.lease),{day:1,fee:rent});
assert(d.valid(fresh));
// 当天切车、重读租约、第二天自动续租都只能收取一次当天费用。
fresh.bike=true;
assert(d.hire(fresh));
assert(!fresh.bike);
assert.equal(fresh.cash,wallet);
fresh.day++;
d.morning(fresh);
assert.equal(fresh.cash,wallet-rent);
assert.deepEqual(copy(fresh.lease),{day:2,fee:rent});
const reread=copy(fresh);
reread.bike=true;
assert(d.hire(reread));
assert.equal(reread.cash,wallet-rent);
assert(d.valid(reread));
check('租车：¥128 首日租 ¥18 余 ¥110；同日切车、读档不重扣；次日自动续租后余 ¥92。首期房租已预付 ¥2,200，待付 ¥600');

// 余额不足与自愿骑自行车是两条免费路径；刚好够钱可以当天补租。
for (const [cash,byBike] of [[17,false],[18,true]]) {
  const r=d.create();
  Object.assign(r,{day:2,cash,bike:byBike});
  d.morning(r);
  assert.equal(r.cash,cash);
  assert.equal(d.vehicleCost(r),0);
  assert(r.bike && d.valid(r));
  if (!byBike) {
    assert.equal(d.hire(r),false);
    assert.equal(r.cash,17);
    assert(r.bike);
    // 送一单后挣够租车费，不能因为当天自动续租失败而被锁定。
    const o=book(r,0);
    pick(r,o);
    ride(r,o.to);
    assert(d.deliver(r,o).income>0);
  }
  const before=r.cash;
  assert(d.hire(r));
  assert(!r.bike);
  assert.equal(r.cash,before-rent);
  assert.equal(r.lease.day,r.day);
  assert(d.valid(r));
}
check('租车边界：余额 ¥17 自动改骑自行车，跑单后可补租；主动骑自行车不扣款，刚好 ¥18 可租至余额为零');

// 沿同一无拐弯路段取实际行驶距离，避免冲刺速度和车流差异被错误换算为电池损耗。
function costPerPixel(boost) {
  const r=d.create();
  assert.equal(riding.range(r),3200);
  riding.reset();
  let pixels=0;
  for (let i=0;i<30;i++) {
    const movement=riding.step(r,{x:1,y:0,boost},.05);
    d.advance(r,.05,movement.distance);
    pixels+=movement.distance;
  }
  assert(pixels>0);
  assert(Math.abs((100-r.battery)*32-(3200-riding.range(r)))<1e-6);
  return (3200-riding.range(r))/pixels;
}
const regular=costPerPixel(false),sprint=costPerPixel(true);
assert(Math.abs(regular-1)<1e-6);
assert(Math.abs(sprint/regular-1.35)<1e-6);
check('续航：满电常速 3,200 道路像素；按实际位移折算，冲刺每像素耗电比常速高 35%');

// 从车行出发，比较同一段路手动过弯、F 辅助限速、临时施工擦身和正面驶入的实际位移。
function maneuver(kind) {
  const r=d.create();
  const corner=kind==='漂移' || kind==='辅助';
  if (kind==='绕行' || kind==='碰撞') {
    r.roadworks={x:r.x+3,y:r.y+(kind==='绕行'?14:0),until:r.minute+1};
  }
  riding.reset();
  const steps=[];
  for (let i=0;i<5;i++) {
    // 前两步直行，第三步同时拐弯和按空格。辅助模式即使按着冲刺也只能保持常速。
    const input={x:1,y:corner && i>=2 ? 1:0,boost:corner,assisted:kind==='辅助',drift:corner && i===2};
    const step=riding.step(r,input,.05);
    d.advance(r,.05,step.distance);
    steps.push(step);
  }
  return steps;
}
const drift=maneuver('漂移'),assist=maneuver('辅助'),bypass=maneuver('绕行'),blocked=maneuver('碰撞');
assert.match(drift[2].toast,/漂移/);
assert(drift[3].distance>drift[0].distance);
assert(drift[0].distance>assist[0].distance);
assert(assist.every(step=>!step.toast && Math.abs(step.distance-assist[0].distance)<1e-8));
assert.match(bypass[2].toast,/躲避/);
assert(bypass[3].distance>bypass[0].distance);
assert.match(blocked[0].blocked,/施工/);
assert(blocked[0].distance>0 && blocked[0].distance<bypass[0].distance);
check('车行实骑：手动高速过弯与擦身施工区可短时提速；F 辅助不能冲刺或漂移；正面驶入施工区减速但可通过');

// 控制开局只余 1% 电。先在换电站外耗尽，再实际推至站点，不能原地无限续航。
const flat=d.create();
flat.battery=1;
assert.equal(riding.range(flat),32);
assert(!d.swap(flat));
assert.equal(flat.minute,420);
assert.equal(flat.battery,1);
ride(flat,8);
assert.equal(flat.battery,0);
assert.equal(riding.range(flat),0);
// 西岸主站正门保留换电；普通门店没有机器时、坐标无效时，不能误判为可换电。
assert.equal(d.stationAt(flat),8);
assert(!d.nearCabinet(flat,8));
assert(d.swap(flat));
assert.equal(d.cabinet(5),null);
assert(!d.nearCabinet(routes.point(5),5));
for (const pos of [null,{}, {x:NaN,y:784},{x:1122,y:Infinity}]) {
  assert.equal(d.stationAt(pos),null);
  assert(!d.nearCabinet(pos,10));
}
for (const site of [8,1,6,10]) {
  // 路线先经过商家正门。此处即使电量不足也不能换，原有取餐坐标必须保持不变。
  if (site!==8) {
    ride(flat,site);
    assert.equal(d.stationAt(flat),null);
    const before=flat.minute;
    assert(!d.swap(flat));
    assert.equal(flat.minute,before);
  }
  // 以门店坐标独立核对右侧机器的操作边界，按道路骑到机器前才能换电。
  const door=routes.point(site);
  assert.equal(d.stationAt({x:door.x+62+30,y:door.y}),site);
  assert.equal(d.stationAt({x:door.x+62+31,y:door.y}),null);
  ride(flat,site,false,true);
  assert(Math.hypot(flat.x-(door.x+62),flat.y-door.y)<=2);
  assert(!d.nearby(flat,site));
  assert.equal(d.stationAt(flat),site);
  const start=flat.minute, remaining=flat.battery;
  assert(remaining<100);
  flat.bike=true;
  assert(!d.swap(flat));
  assert.equal(flat.battery,remaining);
  assert.equal(flat.minute,start);
  flat.bike=false;
  assert(d.swap(flat));
  assert.equal(flat.battery,100);
  assert.equal(riding.range(flat),3200);
  assert(!d.swap(flat));
  assert.equal(flat.minute,start+3);
}
check('MAP-05 没电可推到西岸站正门；四处柜前骑行换电均 +3 分钟补满。商家门口、柜外、自行车和满电时拒绝且不耗时');

// 逐一验证示例单的报价和到达门槛；基础场景直接计算配送费，不掺入顾客小费。
for (const [kind,meters,fee,cost] of [[0,800,5,5],[1,1200,7,0],[2,2000,12,0],[3,1000,9,6],[4,500,18,4]]) {
  draw=.001;
  const r=d.create(),o=book(r,kind);
  const start=r.cash;
  assert.equal(o.meters,meters);
  assert.equal(o.fee,fee);
  // 炸鸡出餐最少要 12 分钟，接单后即开始制作，路上已花的时间不应再扣。
  if (kind===2) assert(o.wait>=12 && o.readyAt===r.minute+o.wait);
  assert(!d.pickup(r,o));
  assert(!d.deliver(r,o));
  pick(r,o);
  assert(!d.deliver(r,o));
  ride(r,o.to);
  const at = r.minute;
  assert(d.arrive(r,o));
  const paid = d.deliver(r,o,1);
  assert.equal(paid.income,fee);
  assert(r.minute<=o.due);
  assert(paid.badges.includes('降本增效'));
  assert.equal(r.minute,at+cost);
  assert(!d.deliver(r,o,1));
  assert.equal(r.cash,start+fee);
  assert.equal(r.rating,4.9);
  assert.equal(r.jobs,1);
  if (kind===0) assert.equal(o.wait,0);
  if (kind===2) assert.equal(o.wait,0);
  if (kind===3) assert.match(paid.story.join(' '),/步行/);
  if (kind===4) assert.equal(o.event,'colleague');
  check('ORD-0'+(kind+5)+' '+d.dish(o)+' '+o.meters+'m / ¥'+paid.income+' / 等餐 '+o.wait+' 分 / 到楼后 '+cost+' 分 / 全程 '+(r.minute-420).toFixed(1)+' 分（限 '+o.limit+' 分）/ 再点结算无入账');
}

// 高压开局：第 3 天从出租屋出发，雨天普通车，不加速，商店取最长等待值；只核对单独配送。
for (const kind of [0,1,2,3,4]) {
  draw=.99999;
  const r=d.create();
  r.day=3;
  d.morning(r);
  assert(r.rain);
  const o=book(r,kind);
  pick(r,o);
  ride(r,o.to);
  const payment=d.deliver(r,o,1);
  const left=o.due-r.minute;
  assert(left>=0,d.dish(o)+' 雨天直接配送仍超时 '+(-left).toFixed(1)+' 分');
  assert.equal(payment.income,o.fee);
  check('雨天直送 '+d.dish(o)+' / 等餐 '+o.wait+' 分 / 余 '+left.toFixed(1)+' 分');
}
draw=.001;

// 同店拼单时逆序取餐、分站送达；另一趟往返两端口绕路，两单同时迟到。
function pair(detour) {
  const r=d.create();
  ride(r,6);
  const milk=book(r,1),tea=book(r,4);
  pick(r,tea);
  pick(r,milk);
  if (detour) {
    ride(r,12);
    ride(r,2);
    ride(r,0);
  }
  for (const o of [tea,milk]) {
    ride(r,o.to);
    assert(d.deliver(r,o));
  }
  assert.equal(r.orders.length,0);
  return r.today;
}
const fast=pair(false),slow=pair(true);
assert.equal(fast,25);
assert.equal(slow,12);
check('ORD-02～04 同店逆序拼单 ¥'+fast+'，绕路迟到 ¥'+slow+'；按实际路程、信号灯和耗时结算');

// 比较忙闲时段的可用报价和交通。这里只验证供单与交通规则，不代替商铺画面核对。
const rush=d.create();
assert(rush.offers.some(o=>o.kind===5));
d.advance(rush,240);
assert(rush.offers.every(o=>o.kind!==5));
assert.equal(rush.offers.length,3);
// 同批只有一个加价急单。分两份快照，核对刚好到期时的未接与已接分支。
assert.equal(rush.offers.filter(o=>o.rush).length,1);
const urgent=rush.offers.find(o=>o.rush);
assert.equal(urgent.fee,d.menu[urgent.kind][4]+3);
assert.equal(urgent.expires,692);
const missed=copy(rush),won=copy(rush);
d.advance(missed,32);
assert(!d.accept(missed,urgent.id));
assert(d.accept(won,urgent.id));
d.advance(won,32);
assert.equal(won.orders[0].id,urgent.id);
assert(won.orders[0].due>won.minute);
assert(d.valid(won));
d.advance(rush,12);
assert.equal(rush.offers.length,4);
const cars=t=>bayCity.traffic(t).actors.filter(a=>a.row===2 || a.row===3).length;
assert(cars(1100)>cars(720));
assert.notEqual(bayCity.traffic(720).greenX,bayCity.traffic(732).greenX);
d.advance(rush,468);
assert(rush.offers.some(o=>o.from===13));
assert(!d.accept(rush,rush.offers[0].id+1000));
const newKinds=new Set();
for (const n of [.05,.9]) {
  draw=n;
  const r=d.create();
  d.advance(r,240);
  newKinds.add(r.offers.map(o=>o.kind).join(','));
}
assert.equal(newKinds.size,2);
check('ORD-01 / TIME-01～04 晨有早餐、午高峰 4 单、19:00 有烧烤单，随机池可变；车辆 '+cars(720)+'→'+cars(1100)+'，12 分钟切灯');
check('午高峰急单加价 ¥3，报价到期不能再抢，已接订单保留正常配送时限');

// 按进楼后的交付时间计算连击：10:59、11:00、13:59、14:00 四个边界，超时首免仍断连。
for (const [end,streak,bonus,late] of [[659,0,0],[660,1,2],[839,5,5],[840,2,0],[750,4,0,true]]) {
  const r=d.create();
  r.streak=streak;
  d.advance(r,end-90-r.minute);
  const o=book(r,0);
  pick(r,o);
  ride(r,o.to);
  assert(r.minute<=end-o.stairs);
  d.advance(r,end-o.stairs-r.minute);
  // 模拟楼下还剩四分钟、实际爬楼五分钟的订单。保护免扣钱，不免掉连击中断。
  if (late) {r.skills=[0,5];o.due=end-1;}
  else assert(end<=o.due);
  const cash=r.cash;
  assert.equal(d.deliver(r,o).income,5+bonus);
  assert.equal(r.minute,end);
  assert.equal(r.streak,late?0:streak+1);
  assert.equal(r.protected,!!late);
  assert(!d.deliver(r,o));
  assert.equal(r.rushPay,bonus);
  assert.equal(r.cash,cash+5+bonus);
  assert.equal(r.today,5+bonus);
  assert.equal(r.earned,5+bonus);
  assert.equal(r.jobs,1);
  r.day++;
  d.morning(r);
  assert.equal(r.streak,0);
  assert.equal(r.rushPay,0);
}
check('午高峰按爬楼后时间结算：10:59 无奖、11:00 两连 +¥2、13:59 六连封顶 +¥5、14:00 无奖；只发一次，超时免罚仍断连，次日清零');

// 到店再同时接两单：第一杯按完整备餐时长等，第二杯同步完成，不会再付一遍等待成本。
for (const [n,wait] of [[0,2],[.99999,20]]) {
  draw=n;
  const r=d.create();
  ride(r,6);
  const milk=book(r,1),tea=book(r,4);
  const before=tea.due-r.minute;
  assert(d.pickup(r,milk));
  assert.equal(milk.wait,wait);
  assert(Math.abs((tea.due-r.minute)-(before-wait))<1e-8);
  const now=r.minute;
  assert(d.pickup(r,tea));
  assert.equal(tea.wait,0);
  assert.equal(r.minute,now);
}
check('EVT-05 到店接单：出餐两端为 2、20 分钟，另一单同步倒计时和出餐，同批不再重复等待');

// 模拟 v0.4 未取餐存档：初次加载起算一次，间隔 7.25 分后重新读取应只补余下的 13 分钟。
const legacy=d.create();
ride(legacy,6);
const pending=book(legacy,1);
assert.equal(pending.wait,20);
delete pending.readyAt;
delete legacy.streak;
delete legacy.rushPay;
d.migrate(legacy);
assert(d.valid(legacy));
assert.equal(legacy.streak,0);
assert.equal(legacy.rushPay,0);
d.advance(legacy,7.25);
const continuing=copy(legacy);
d.migrate(continuing);
const startWait=continuing.minute;
assert(d.pickup(continuing,continuing.orders[0]));
assert.equal(continuing.minute,startWait+13);
assert(!d.pickup(continuing,continuing.orders[0]));
assert.equal(continuing.minute,startWait+13);
check('v0.4 等餐中读档：原 20 分钟经过 7.25 分后重读只补 13 分，重复取餐不耗时');

// 前公司事件：同事三种回答，老板、无事件与同事分支互斥。WiFi 用随机阈值两侧验证重启结果。
function dialogue(kind,roll,choice) {
  draw=roll;
  const r=d.create(),o=book(r,kind);
  pick(r,o);
  ride(r,o.to);
  const t=r.minute, mood=r.mood;
  const scene=d.arrive(r,o);
  const result=d.deliver(r,o,choice);
  return {event:scene.event,delta:r.mood-mood,elapsed:r.minute-t,...result};
}
for (const choice of [0,1,2]) {
  const result=dialogue(4,.2,choice);
  assert.equal(result.event,'colleague');
  assert.equal(result.delta,choice===2?10:0);
}
assert.equal(dialogue(4,.9,1).event,'');
assert(dialogue(4,.7,1).badges.includes('此处不留爷'));
const help=dialogue(7,.3,0),leave=dialogue(7,.3,1);
assert.equal(help.income-leave.income,20);
assert.equal(help.elapsed-leave.elapsed,10);
assert.equal(leave.income,10);
assert(help.badges.includes('全栈工程师'));
assert(dialogue(7,.49999,2).badges.includes('全栈工程师'));
assert(!dialogue(7,.5,2).badges.includes('全栈工程师'));
check('ORD-09 / EVT-01～04 同事 A/B/C 精神变化 0/0/+10；另见前老板或无人。WiFi 帮修 +10 分钟 +¥20，离开正常，重启 0.49999 成功、0.5 失败');

// 入口缓存省时在两次真实交付间比较；首单超时保护按天而不是按页面加载重置。
const guard=d.create();
guard.skills=[0,2,3,5];
assert.equal(d.capacity(guard),3);
assert.equal(d.capacity(d.create()),2);
function lateNoodles(r) {
  const o=book(r,0);
  pick(r,o);
  ride(r,o.to);
  assert(r.minute<=o.due,'预设的超时保护用例还未等待就已超时');
  d.advance(r,o.due+1-r.minute);
  const before=r.minute;
  const result=d.deliver(r,o);
  return {cost:r.minute-before,...result};
}
const first=lateNoodles(guard);
assert.equal(first.cost,5);
assert.equal(first.income,5);
assert(guard.protected);
const second=lateNoodles(guard);
assert.equal(second.cost,3);
assert.equal(second.income,2);
guard.day++;
d.morning(guard);
assert(!guard.protected);
const third=lateNoodles(guard);
assert.equal(third.income,5);
assert(!third.badges.includes('降本增效'));
check('DEV-04/05/07 并单上限 2→3、相同小区爬楼 5→3 分钟；超时首免 ¥5、再送 ¥2，翌日重置回 ¥5；第 2 天首单无降本增效');

// 比较可行解和不可行解：先确认 4 单里挑最赚钱的两份，随后在高价单已超时的条件下不可再推荐它。
draw=0;
const ai=d.create();
ai.skills=[0,6];
ai.offers=[0,1,4,7].map(kind=>d.issue(ai,kind));
const initial=JSON.stringify(ai);
const plan=routes.plan(ai);
assert.equal(plan.fee,28);
assert.equal(JSON.stringify(ai),initial);
assert(plan.ids.includes(ai.offers[2].id) && plan.ids.includes(ai.offers[3].id));
for (const id of plan.ids) assert(d.accept(ai,id));
assert(!d.accept(ai,ai.offers[0].id));
for (const stop of plan.stops) {
  const o=ai.orders.find(item=>item.id===stop.id);
  assert.equal(d.place(o),stop.place);
  if (stop.pick) pick(ai,o);
  else {
    ride(ai,stop.place);
    assert(d.deliver(ai,o,1));
  }
}
assert.equal(ai.today,28);
const tooLate=d.create(),active=book(tooLate,4);
d.advance(tooLate,active.limit+1);
assert.equal(routes.plan(tooLate),null);
check('DEV-08 在 ¥5、7、18、10 中选 ¥18+10，推荐不代接，实际走完整条路线入账 ¥28；已接必迟到时无准时方案');

// 手动穿巷前后的图最短路与真实到站对照，不能只看地图有图标。
const lane=d.create();
ride(lane,8);
const a=routes.point(8),b=routes.point(12);
const standard=routes.length(routes.path(a,b,false));
assert.equal(Math.round(standard),546);
riding.reset();
for (let i=0;i<200 && !d.nearby(lane,12);i++) {
  const move=riding.step(lane,{x:0,y:1},.05);
  d.advance(lane,.05,move.distance);
}
assert(lane.shortcut && d.nearby(lane,12));
const shortcut=routes.length(routes.path(a,b,lane.shortcut));
assert.equal(shortcut,229);
assert(lane.battery<100 && lane.energy<100 && lane.hunger<100);
check('MAP-05/06 / DEV-03 换电站向南按实际车速穿巷至城中村，记录耗电与体力消耗，路径 '+standard.toFixed(1)+'→'+shortcut+' 像素');

// 奶茶未取时不显示晃动；取餐冲刺会累积，急刹比匀速更危险，停稳能回落。存档恢复后仍然有效。
const cup=d.create(),drink=book(cup,1);
assert.equal(riding.balance(cup),null);
pick(cup,drink);
assert.equal(riding.balance(cup),0);
riding.reset();
for (let i=0;i<12;i++) {
  const step=riding.step(cup,{x:1,y:0,boost:true},.05);
  d.advance(cup,.05,step.distance);
}
const speeding=riding.balance(cup);
assert(speeding>0 && speeding<70);
riding.step(cup,{x:0,y:0},.05);
const braking=riding.balance(cup);
assert(braking>speeding);
const stable=copy(cup);
assert(d.valid(stable));
assert.equal(riding.balance(stable),braking);
for (let i=0;i<20;i++) riding.step(stable,{x:0,y:0},.05);
assert(riding.balance(stable)<braking);

// 同一杯满格只触发一次，恒温箱免赔；晴雨天用相同商品对照。
for (const insulated of [false,true]) {
  const r=d.create();
  if (insulated) r.gear.push(1);
  const o=book(r,1);
  assert.equal(ride(r,o.from,true).spills,0);
  assert(d.pickup(r,o));
  assert.equal(ride(r,o.to,true).spills,1);
  assert(o.spilled && riding.balance(r)===null);
  assert.equal(d.deliver(r,o).income,insulated?7:4);
}
function glide(rain,gear) {
  const r=d.create();
  r.rain=rain;
  r.gear=gear;
  riding.reset();
  riding.step(r,{x:1,y:0},.2);
  return {roll:riding.step(r,{x:0,y:0},.1).distance,fee:d.issue(r,1).fee};
}
const sunny=glide(false,[]),wet=glide(true,[]);
assert.equal(sunny.roll,0);
assert(wet.roll>0 && wet.fee-sunny.fee===2);
assert.equal(glide(true,[3]).roll,0);
check('MAP-04/08 / ORD-06 雨天有滑行、套装防滑，加价 ¥2；奶茶冲刺、急刹增加晃动，读档保留，停车回落；满格只洒一次，¥7 洒后 ¥4，恒温箱免损');

// 顾客改址和取消都必须到现场，未到达时不能硬触发。
const alter=d.create(),changing=book(alter,9);
pick(alter,changing);
for (let change=1;change<=3;change++) {
  assert.equal(d.arrive(alter,changing),null);
  ride(alter,changing.to);
  assert.equal(d.arrive(alter,changing).changed,change);
  assert.equal(d.deliver(alter,changing),null);
}
ride(alter,changing.to);
assert(d.deliver(alter,changing));
const cancel=book(alter,8);
pick(alter,cancel);
assert(!d.arrive(alter,cancel));
ride(alter,cancel.to);
assert(d.arrive(alter,cancel).cancel);
assert.equal(alter.jobs,1);
check('ACH-02/04 条件：三次改址逐站触发，最终送达后才结算；另一单抵达后取消不增加送达数');

// 团队按完整出勤小时发钱，非整点不发，跨日只清今日统计。
const team=d.create();
team.team=5;
d.advance(team,59.9);
assert.equal(team.jobs,0);
d.advance(team,.1);
assert.equal(team.jobs,5);
d.advance(team,8*60);
assert.equal(team.jobs,45);
assert.equal(team.streak,0);
assert.equal(team.rushPay,0);
team.day++;
d.morning(team);
assert.equal(team.jobs,45);
assert.equal(team.today,0);
assert.equal(team.cash,wallet+45-rent);
check('团队：5 人出勤 9 小时累计 45 单，次日余额扣续租后 ¥137，累计单数保留、今日统计清零；不替代整月单王验收');

// 从配送中存档恢复到达门口，结算后再恢复；额外校验关键字段损坏时不能误认成合法记录。
const saved=d.create(),noodles=book(saved,0);
pick(saved,noodles);
riding.reset();
for(let i=0;i<45;i++) {
  const delta=riding.step(saved,{x:-1,y:0},.05);
  d.advance(saved,.05,delta.distance);
}
const restored=copy(saved);
assert(d.valid(restored));
assert.equal(restored.orders[0].due-restored.minute,noodles.due-saved.minute);
assert.equal(restored.x,saved.x);
assert.equal(restored.battery,saved.battery);
assert.equal(restored.cash,saved.cash);
ride(restored,noodles.to);
assert.equal(d.deliver(restored,restored.orders[0]).income,5);
const paid=copy(restored);
assert(d.valid(paid));
assert(!d.deliver(paid,noodles));
assert.equal(paid.cash,wallet+5);
const corrupt = [{day:31},{team:6},{level:0},{x:120,y:120},{cash:-1},{orders:[noodles,noodles]},
  {focus:9999},{orders:[{...noodles,due:0}]},{orders:[{...noodles,changes:4}]},{offers:[noodles]},
  {housing:599},{lease:null},{lease:{day:1,fee:17}},{lease:{day:2,fee:18}},
  {level:14},{skills:[12]},{streak:-1},{rushPay:1.5},{orders:[{...noodles,sway:101}]},
  {orders:[{...noodles,readyAt:-1}]},{orders:[{...noodles,rush:1}]}];
// 完整学会新增的四项技术后仍能继续游戏，未知技能和越界等级必须拒绝。
assert(d.valid({...saved,skills:Array.from({length:12},(_,id)=>id),level:13}));
for (const bad of corrupt) assert(!d.valid({...saved,...bad}));
check('SAVE-02/04 数据层：配送途中序列化/恢复，位置、电量、剩余时限与余额匹配，跨恢复只发钱一次；拒绝 '+corrupt.length+' 种非法字段');

// v0.3 城市未变，旧版已读存款不能打折；兼容当日免车租，不能免掉下一天。
const previous=copy(saved);
delete previous.housing;
delete previous.lease;
previous.cash=3286;
d.migrate(previous);
assert(d.valid(previous));
assert.equal(d.vehicleCost(previous),0);
assert.equal(previous.cash,3286);
assert.equal(previous.housing,2800);
assert.equal(previous.lease.day,previous.day);
assert.equal(previous.lease.fee,0);
assert(previous.orders[0].picked);
assert(d.hire(previous));
assert.equal(previous.cash,3286);
previous.day++;
d.morning(previous);
assert.equal(previous.cash,3286-rent);
assert.equal(previous.housing,2800);
// 已交过本期房租的旧档仍然保留 rentDay，不得重置成再次应付。
const settled=copy(saved);
delete settled.housing;
delete settled.lease;
Object.assign(settled,{rentDay:38,day:8});
d.migrate(settled);
assert(d.valid(settled));
assert.equal(settled.housing,2800);
assert.equal(settled.rentDay,38);
assert.equal(settled.cash,saved.cash);
check('经济迁移：v0.3 旧档保留现金、¥2,800 原房租、已交标记与已取订单，当天免车租，次日正常扣 ¥18');

// 从旧版地图三种位置带着订单迁移，检查保留已取餐状态且第二次读档不会再次挪车。
for (const [x,y] of [[360,352],[480,418],[120,621]]) {
  const old=copy(saved);
  delete old.world;
  delete old.housing;delete old.lease;
  Object.assign(old,{x,y,shortcut:x===120});
  old.evening={codeDay:0,hireDay:0,practiceDay:0,study:0,final:''};
  d.migrate(old);
  assert(d.valid(old) && old.orders[0].picked);
  assert.equal(old.cash,saved.cash);
  assert.equal(old.housing,2800);
  assert.equal(old.lease.fee,0);
  if (x===360) assert(d.nearby(old,5));
  const once=copy(old);
  d.migrate(old);
  // 新补入的 lease 来自隔离脚本作用域；按存档实际 JSON 内容比较，排除原型差异。
  assert.deepEqual(copy(old),once);
  ride(old,noodles.to);
}
check('SAVE-05 旧店门、送餐途中、隐藏巷内的旧坐标均可迁移并接着送餐；二次读档位置稳定');

// 从 v0.9 配送途中升级：移除旧标记，不追回奖励、不重复发钱，也不改变取送状态和时限。
const legacy09=copy(saved);
Object.assign(legacy09,{cash:wallet+3,today:3,earned:3,energy:88});
const expected=copy(legacy09);
legacy09.stamps=3;
legacy09.orders[0].trail={stage:1,points:[{x:410,y:484}]};
d.migrate(legacy09);
assert(d.valid(legacy09));
assert.deepEqual(copy(legacy09),expected);
d.migrate(legacy09);
assert.deepEqual(copy(legacy09),expected);
ride(legacy09,legacy09.orders[0].to);
assert.equal(d.deliver(legacy09,legacy09.orders[0]).income,5);
assert.equal(legacy09.cash,wallet+3+5);
assert.equal(legacy09.jobs,1);
check('SAVE-05 v0.9 配送中读档保留已入账的现金、收入和体力，重复读取不变；续送后只结算原单 ¥5');

const result=report.join('\n')+'\n';
fs.writeFileSync(path.join(__dirname,'day-result.txt'),result);
process.stdout.write(result);
