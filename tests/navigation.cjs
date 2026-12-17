// 根目录运行 node tests/navigation.cjs。加载正式脚本，在隔离的游戏中验证路线，不读写玩家存档。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const context = vm.createContext({});
for (const file of ['world.js','route.js','city.js','ride.js','night.js','orders.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context,{filename:file});
}
const {routes,bayRoads,riding,dispatch} = vm.runInContext('({routes,bayRoads,riding,dispatch})',context);
const basic = {minute:420,skills:[],shortcut:false};
const smart = {...basic,skills:[1]};
const broken = {...smart,devBug:1};
const explored = {...basic,shortcut:true};
const {point,navigate,length} = routes;

// 每段每隔至多两像素核对一次道路边界；共用路段只检查一次，普通导航不把巷道算作合法路面。
const checked = new Set();
function checkRoad(line,allowAlley) {
  for (let i=1;i<line.length;i++) {
    const a=line[i-1], b=line[i], dx=b.x-a.x, dy=b.y-a.y;
    const key=[allowAlley,a.x,a.y,b.x,b.y].join(':');
    if (checked.has(key)) continue;
    const count=Math.ceil(Math.hypot(dx,dy)/2);
    assert(count>0,'出现原地踏步的路段：'+key);
    for (let j=0;j<=count;j++) {
      const p={x:a.x+dx*j/count,y:a.y+dy*j/count};
      assert(routes.segments.some(s=>(allowAlley || !s.alley) &&
        routes.project(p,s).d2<=s.width**2+1e-8),'路线离开路面：'+key);
    }
    checked.add(key);
  }
}

// 遍历所有有向站点对，基础导航从第一天就有完整路线；故障只停用增强功能，不丢已发现的近道。
let pairs=0, shortened=0;
for (const i of bayRoads.places.keys()) for (const j of bayRoads.places.keys()) {
  if (i===j) continue;
  const a=point(i), b=point(j);
  const normal=navigate(basic,a,b), fast=navigate(smart,a,b);
  for (const line of [normal,fast]) {
    assert.deepEqual(line[0],a);
    assert.deepEqual(line.at(-1),b);
  }
  checkRoad(normal,false);
  checkRoad(fast,true);
  assert.deepEqual(navigate(broken,a,b),normal);
  assert.deepEqual(navigate(explored,a,b),fast);
  assert(length(fast)<=length(normal)+1e-8,'开启智能导航后无施工路程变长：'+i+'→'+j);
  if (length(fast)<length(normal)-1e-8) shortened++;
  pairs++;
}
assert.equal(pairs,240);
assert(shortened>0);
assert(!smart.shortcut,'查看路线不应提前解锁探索记录');
assert(routes.smart(smart) && !routes.smart(broken) && !routes.smart({}));
assert(routes.canShortcut({...broken,shortcut:true}) && !routes.canShortcut(broken));

// 换电站到城中村限时十分钟，只有穿巷才能准时。巷道半宽不足 12，施工时应计算减速。
const alley={x:258,y:880,until:472};
const order={...smart,...point(8),gear:[],offers:[],orders:[{id:1,picked:true,to:12,due:430,fee:10}]};
assert.equal(Math.round(length(navigate(basic,point(8),point(12)))),546);
assert.equal(length(navigate(smart,point(8),point(12))),229);
assert.equal(routes.plan(order)?.fee,10);
assert.equal(routes.plan({...order,skills:[]}),null);
assert.equal(routes.plan({...order,devBug:1}),null);
assert.equal(routes.plan({...order,roadworks:alley}),null);

// 按游戏按住前往的方式逐段骑行，保留红灯、交通和每日障碍，记录真实车身离施工中心的最小距离。
function ride(from,to,roadworks) {
  const run=Object.assign(dispatch.create(),smart,point(from),{roadworks});
  const line=navigate(run,run,point(to));
  checkRoad(line,true);
  let gap=Infinity, steps=0;
  for (const p of line.slice(1)) {
    riding.reset();
    while (Math.hypot(run.x-p.x,run.y-p.y)>=3) {
      assert(++steps<2000,'辅助骑行未到达：'+from+'→'+to);
      const dx=p.x-run.x, dy=p.y-run.y, size=Math.hypot(dx,dy);
      const result=riding.step(run,{x:dx/size,y:dy/size,assisted:true},.05);
      dispatch.advance(run,.05,result.distance);
      gap=Math.min(gap,Math.hypot(run.x-roadworks.x,run.y-roadworks.y));
    }
  }
  assert(dispatch.nearby(run,to) && run.minute<roadworks.until);
  return {gap,run};
}

// 拉面店至奶茶店的施工点在主路中线。基础导航保持原路，智能导航往返均能绕过，过期后恢复。
const site={x:620,y:484,until:472};
const active={...smart,roadworks:site};
const direct=navigate(smart,point(5),point(6));
assert.deepEqual(navigate({...basic,roadworks:site},point(5),point(6)),direct);
assert.deepEqual(navigate({...broken,roadworks:site},point(5),point(6)),direct);
assert.deepEqual(navigate({...active,minute:site.until},point(5),point(6)),direct);
assert.deepEqual(navigate(active,{x:640,y:484},point(6)),navigate(smart,{x:640,y:484},point(6)));
assert(ride(5,6,site).gap>=12 && ride(6,5,site).gap>=12,'辅助骑行撞上了可绕过的施工围挡');
// 在两端各留有 36 像素转向距离的普通路段放置围挡，逐段验证斜路也能避开，且没有掉头。
const wide=routes.segments.filter(s=>!s.alley && s.length>=72);
for (const s of wide) {
  const roadworks={x:(s.a.x+s.b.x)/2,y:(s.a.y+s.b.y)/2,until:472};
  const line=navigate({...smart,roadworks},s.a,s.b);
  checkRoad(line,false);
  assert(line.length>=3);
  for (let i=1;i<line.length;i++) {
    const a=line[i-1], b=line[i], dx=b.x-a.x, dy=b.y-a.y;
    assert(dx*s.dx+dy*s.dy>0,'主路避障时不应掉头');
    assert(routes.project(roadworks,{a,dx,dy,square:dx**2+dy**2}).d2>=12**2,'斜路撞到施工围挡');
  }
}
const narrow=ride(8,12,alley);
assert(narrow.gap<12 && narrow.run.shortcut,'窄巷应减速穿过，实际骑入后再解锁近道');
assert(narrow.run.minute>order.orders[0].due,'施工后实际骑行应超出十分钟预算');
console.log('通过：'+pairs+' 对站点，智能导航缩短 '+shortened+' 条路线；技能故障、限时推荐、'+wide.length+' 段主路施工绕行和窄巷通行。');
