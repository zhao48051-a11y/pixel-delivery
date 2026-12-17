// 由 tools/build.cjs 生成，修改 src 后执行 npm run build。
'use strict';
module.exports = function start({document, images, font, wx, gameAudio, makeNight, requestAnimationFrame, cancelAnimationFrame}) {
// src/world.js
// 像素湾新城：世界像素原点在海图左上。美术脚本和游戏共读同一份坐标，以下对象保留 JSON 格式。
// places 按门店编号列出路面入口；lines 同坐标节点表示连通，width 是道路半宽，alley 是需探索的小巷。
// signals 只标出有红绿灯的交叉口；小巷 name 是发现提示，市场与地道沿用既有路口，旧档位置不变。
const bayRoads = {
  "width":1600, "height":1152,
  "places":[{"x":259,"y":298}, {"x":549,"y":202}, {"x":880,"y":286}, {"x":1270,"y":214}, {"x":224,"y":523}, {"x":548,"y":484}, {"x":1002,"y":526}, {"x":1317,"y":452}, {"x":258,"y":765}, {"x":619,"y":715}, {"x":1060,"y":784}, {"x":1370,"y":697}, {"x":258,"y":994}, {"x":593,"y":925}, {"x":921,"y":1000}, {"x":1285,"y":952}],
  "signals":[{"x":410,"y":484}, {"x":690,"y":484}, {"x":1160,"y":526}, {"x":759,"y":715}, {"x":1195,"y":784}],
  "lines":[
    {"width":23, "alley":false, "points":[{"x":259,"y":298}, {"x":346,"y":298}, {"x":375,"y":287}, {"x":400,"y":259}, {"x":417,"y":226}, {"x":446,"y":202}, {"x":549,"y":202}, {"x":648,"y":202}, {"x":692,"y":214}, {"x":740,"y":258}, {"x":782,"y":286}, {"x":880,"y":286}, {"x":982,"y":286}, {"x":1034,"y":271}, {"x":1124,"y":220}, {"x":1164,"y":214}, {"x":1270,"y":214}, {"x":1386,"y":214}, {"x":1432,"y":226}, {"x":1466,"y":257}, {"x":1480,"y":305}, {"x":1480,"y":385}, {"x":1466,"y":421}, {"x":1434,"y":452}, {"x":1317,"y":452}]},
    {"width":23, "alley":false, "points":[{"x":259,"y":298}, {"x":168,"y":298}, {"x":125,"y":315}, {"x":91,"y":354}, {"x":82,"y":421}, {"x":101,"y":484}, {"x":143,"y":523}, {"x":224,"y":523}, {"x":309,"y":523}, {"x":339,"y":515}, {"x":366,"y":492}, {"x":390,"y":484}, {"x":410,"y":484}, {"x":548,"y":484}, {"x":690,"y":484}, {"x":807,"y":484}, {"x":854,"y":500}, {"x":909,"y":526}, {"x":1002,"y":526}, {"x":1160,"y":526}, {"x":1200,"y":505}, {"x":1221,"y":474}, {"x":1241,"y":452}, {"x":1317,"y":452}]},
    {"width":23, "alley":false, "points":[{"x":258,"y":765}, {"x":360,"y":765}, {"x":410,"y":765}, {"x":452,"y":756}, {"x":489,"y":728}, {"x":520,"y":715}, {"x":619,"y":715}, {"x":759,"y":715}, {"x":827,"y":715}, {"x":889,"y":735}, {"x":934,"y":770}, {"x":963,"y":784}, {"x":1060,"y":784}, {"x":1195,"y":784}, {"x":1232,"y":762}, {"x":1256,"y":718}, {"x":1283,"y":697}, {"x":1370,"y":697}]},
    {"width":23, "alley":false, "points":[{"x":258,"y":994}, {"x":365,"y":994}, {"x":409,"y":975}, {"x":449,"y":940}, {"x":485,"y":925}, {"x":593,"y":925}, {"x":733,"y":925}, {"x":774,"y":939}, {"x":810,"y":987}, {"x":838,"y":1000}, {"x":921,"y":1000}, {"x":1023,"y":1000}, {"x":1071,"y":993}, {"x":1130,"y":963}, {"x":1183,"y":952}, {"x":1285,"y":952}, {"x":1374,"y":952}, {"x":1426,"y":945}, {"x":1482,"y":888}, {"x":1505,"y":842}, {"x":1505,"y":762}, {"x":1481,"y":720}, {"x":1442,"y":697}, {"x":1370,"y":697}]},
    {"width":23, "alley":false, "points":[{"x":101,"y":484}, {"x":105,"y":583}, {"x":121,"y":642}, {"x":121,"y":721}, {"x":146,"y":752}, {"x":178,"y":765}, {"x":258,"y":765}]},
    {"width":23, "alley":false, "points":[{"x":121,"y":721}, {"x":95,"y":803}, {"x":91,"y":884}, {"x":106,"y":935}, {"x":157,"y":981}, {"x":203,"y":994}, {"x":258,"y":994}]},
    {"width":23, "alley":false, "points":[{"x":400,"y":259}, {"x":410,"y":304}, {"x":410,"y":484}, {"x":410,"y":765}]},
    {"width":23, "alley":false, "points":[{"x":740,"y":258}, {"x":710,"y":295}, {"x":690,"y":339}, {"x":690,"y":484}, {"x":690,"y":529}, {"x":744,"y":594}, {"x":759,"y":637}, {"x":759,"y":715}, {"x":759,"y":783}, {"x":733,"y":861}, {"x":733,"y":925}]},
    {"width":23, "alley":false, "points":[{"x":1124,"y":220}, {"x":1093,"y":289}, {"x":1113,"y":342}, {"x":1154,"y":389}, {"x":1160,"y":428}, {"x":1160,"y":526}, {"x":1160,"y":573}, {"x":1195,"y":632}, {"x":1195,"y":784}, {"x":1177,"y":836}, {"x":1130,"y":891}, {"x":1130,"y":963}]},
    {"width":23, "alley":false, "points":[{"x":1480,"y":385}, {"x":1508,"y":495}, {"x":1499,"y":543}, {"x":1480,"y":612}, {"x":1480,"y":659}, {"x":1442,"y":697}]},
    {"width":10, "alley":true, "name":"城中村南巷", "points":[{"x":258,"y":765}, {"x":258,"y":994}]},
    {"width":11, "alley":true, "name":"海上菜市", "points":[{"x":807,"y":484}, {"x":807,"y":587}, {"x":827,"y":625}, {"x":827,"y":715}]},
    {"width":11, "alley":true, "name":"球场地道", "points":[{"x":880,"y":286}, {"x":880,"y":468}, {"x":909,"y":526}]}
  ]
};

// src/route.js
// 像素湾导航：只计算道路和接单建议，不替玩家接单、移动或改动存档。
const routes = (() => {
  'use strict';
  // 共享同坐标路口；斜向或弧形街道按原始折线走，不给仅在画面上交叉的道路额外开口。
  const vertices = new Map();
  const segments = [];
  const epsilon = 1e-8;
  function vertex({ x, y }) {
    const key = x + ',' + y;
    if (!vertices.has(key)) vertices.set(key, { x, y, links: [] });
    return vertices.get(key);
  }

  // 每个线段只建一次。a/b 是与骑行碰撞共用的端点，width 是可骑半宽，alley 标识隐藏小路。
  for (const { points, width, alley, name } of bayRoads.lines) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const dx = b.x - a.x, dy = b.y - a.y;
      const size = Math.hypot(dx, dy);
      if (!size) continue;
      const u = vertex(a), v = vertex(b);
      segments.push({ a, b, dx, dy, width, alley, name, length: size, square: dx*dx + dy*dy });
      u.links.push({ next: v, size, alley });
      v.links.push({ next: u, size, alley });
    }
  }

  // 点位编号沿用订单存档，返回入口坐标副本，避免骑行位置反向改写地图。
  function point(id) {
    const { x, y } = bayRoads.places[id];
    return { x, y };
  }

  // 点 p 在线段 s 上的最近投影。t 限在两端之间，d2 为离中线的平方距离，含圆头路口。
  function project(p, s) {
    const t = Math.max(0, Math.min(1, ((p.x - s.a.x)*s.dx + (p.y - s.a.y)*s.dy) / s.square));
    const x = s.a.x + t*s.dx, y = s.a.y + t*s.dy;
    return { x, y, t, d2: (p.x-x)**2 + (p.y-y)**2 };
  }

  // 返回骑手实际进入的小路名。普通道路返回空串，碰撞边界与导航使用同一个半宽。
  function alleyName(pos) {
    return segments.find(s => s.alley && project(pos,s).d2 <= s.width*s.width+epsilon)?.name || '';
  }

  // 老存档可能位于新版街区内部。迁移时吸附到最近中线；传 false 可避开尚未发现的巷子。
  function nearest(p, shortcut = true) {
    let best;
    for (const s of segments) {
      if (s.alley && !shortcut) continue;
      const foot = project(p, s);
      if (!best || foot.d2 < best.d2) best = foot;
    }
    return { x: best.x, y: best.y };
  }

  // 计算折线的像素总长，空路线和停在原地均记为零。
  function length(points) {
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += Math.hypot(points[i].x - points[i-1].x, points[i].y - points[i-1].y);
    }
    return total;
  }

  // 导航算法故障时退回基础路线；已亲自骑过的小巷仍可走，试算不会解锁地图。
  const smart = run => !!run.skills?.includes(1) && run.devBug !== 1;
  const canShortcut = run => !!run.shortcut || smart(run);

  // 与骑行判定一致：仅圆内的路程按 42% 车速通过，折算为常速下多花的路程。
  // 取直线穿圆弦长与实际线段的交集，处理从围挡里起步、终点在围挡内等情况。
  function delay(a, b, site, clearance = 12) {
    if (!site) return 0;
    const dx = b.x-a.x, dy = b.y-a.y, size = Math.hypot(dx,dy);
    if (!size) return 0;
    const x = site.x-a.x, y = site.y-a.y;
    const half = clearance**2 - ((x*dy-y*dx)/size)**2;
    if (half <= 0) return 0;
    const mid = (x*dx+y*dy)/size, radius = Math.sqrt(half);
    return Math.max(0, Math.min(size,mid+radius)-Math.max(0,mid-radius)) * (1/.42-1);
  }

  // 黄线和耗电仍用实际长度；仅比较用时和估算截止时间时加回施工减速。
  function travel(points, site) {
    let cost = length(points);
    if (site) {
      for (let i=1; i<points.length; i++) cost += delay(points[i-1],points[i],site);
    }
    return cost;
  }

  // 静态路网以终点为根反向求最短路，两套路表分别对应发现小路前后。
  // 骑行时只更新接入点，路口之间的代价和下一跳可复用，不必逐帧重新搜索。
  const normal = new Map(), unlocked = new Map();
  // 施工权重只用于智能导航。只缓存最近一处施工的路表，换位置时失效。
  const working = new Map();
  let lastSite;
  function directions(target, shortcut, site) {
    if (site && (site.x !== lastSite?.x || site.y !== lastSite?.y)) {
      working.clear();
      lastSite = { x:site.x, y:site.y };
    }
    const cache = site ? working : shortcut ? unlocked : normal;
    if (cache.has(target)) return cache.get(target);
    const routesTo = new Map([[target, { cost: 0, next: null }]]);
    const pending = new Set([target]);
    while (pending.size) {
      let current;
      for (const p of pending) if (!current || routesTo.get(p).cost < routesTo.get(current).cost) current = p;
      pending.delete(current);
      for (const { next, size, alley } of current.links) {
        if (alley && !shortcut) continue;
        const cost = routesTo.get(current).cost + size + delay(current,next,site);
        if (cost >= (routesTo.get(next)?.cost ?? Infinity)) continue;
        routesTo.set(next, { cost, next: current });
        pending.add(next);
      }
    }
    cache.set(target, routesTo);
    return routesTo;
  }

  // 从覆盖当前位置的全部线段接入。路口允许转弯；同一条线段上的两点还可以直接相连。
  function access(p, shortcut, site) {
    const entries = new Map(), exits = new Map();
    for (const s of segments) {
      if (s.alley && !shortcut) continue;
      const foot = project(p, s);
      if (foot.d2 > s.width*s.width + epsilon) continue;
      const offset = Math.sqrt(foot.d2) + delay(p,foot,site);
      entries.set(s, { foot, offset });
      for (const end of [s.a, s.b]) {
        const node = vertex(end);
        const cost = offset + s.length * (end === s.a ? foot.t : 1 - foot.t) + delay(foot,end,site);
        if (cost < (exits.get(node)?.cost ?? Infinity)) exits.set(node, { foot, cost });
      }
    }
    return { entries, exits };
  }

  // 去除重合点和同向直线上的中间点，保留斜线拐角，不让自动驾驶跨过弯道。
  function simplify(points) {
    const result = [];
    for (const { x, y } of points) {
      const a = result[result.length-2], b = result[result.length-1];
      if (b && Math.hypot(x-b.x, y-b.y) < epsilon) continue;
      if (a && Math.abs((b.x-a.x)*(y-b.y) - (b.y-a.y)*(x-b.x)) < epsilon &&
          (b.x-a.x)*(x-b.x) + (b.y-a.y)*(y-b.y) >= 0) result.pop();
      result.push({ x, y });
    }
    return result;
  }

  // 从 a 到 b 选择总长度最短的可通行折线，包含两端；起终点离开路网或不连通时返回 []。
  function path(a, b, shortcut = false) {
    return search(a,b,shortcut,null);
  }

  // 比较直达、接入路口和完整路段时都计入同一施工点，避免把脚下的半段路算成畅通。
  function search(a, b, shortcut, site) {
    const from = access(a, shortcut, site), to = access(b, shortcut, site);
    if (!from.entries.size || !to.entries.size) return [];
    if (a.x === b.x && a.y === b.y) return [{ x: a.x, y: a.y }];
    let best = Infinity, points = [];
    // 同段不需绕到端点再折返。即使在弯路的两段相交处，也会比较其他接入方法。
    for (const [s, start] of from.entries) {
      const end = to.entries.get(s);
      if (!end) continue;
      const cost = start.offset + end.offset + s.length * Math.abs(start.foot.t - end.foot.t)
        + delay(start.foot,end.foot,site);
      if (cost < best) {
        best = cost;
        points = [a, start.foot, end.foot, b];
      }
    }
    // 跨段依次比较接入、路口间通行和离开中线的总路程。
    for (const [target, end] of to.exits) {
      if (end.cost >= best) continue;
      const table = directions(target, shortcut, site);
      for (const [source, start] of from.exits) {
        const cost = start.cost + (table.get(source)?.cost ?? Infinity) + end.cost;
        if (cost >= best) continue;
        best = cost;
        points = [a, start.foot];
        for (let p = source; p; p = table.get(p).next) points.push(p);
        points.push(end.foot, b);
      }
    }
    return simplify(points);
  }

  // 从受阻路段往前或往后找到距围挡 36 像素的接线点。起终点更近时直接用原位置，
  // 避免骑手已经快到围挡，导航却先让他倒车去找入口。
  function anchor(points, index, step, site) {
    let p = points[index];
    while (Math.hypot(p.x-site.x,p.y-site.y) < 36) {
      if (!points[index+step]) return { index, p };
      index += step;
      p = points[index];
    }
    const q = points[index-step], dx = p.x-q.x, dy = p.y-q.y;
    const size = Math.hypot(dx,dy), x = site.x-q.x, y = site.y-q.y;
    const t = ((dx*x+dy*y)/size + Math.sqrt(36**2-((x*dy-y*dx)/size)**2))/size;
    return { index, p:{ x:q.x+t*dx, y:q.y+t*dy } };
  }

  // 只在围挡附近的普通道路上试绕。道路是带圆头的直条，两端落在同一条路内就能直达；
  // 弯道分成两半核对，不能证实全程在路上的方案直接舍弃。
  function bypass(points, first, last, site) {
    const roads = segments.filter(s => !s.alley && project(site,s).d2 <= (36+s.width)**2);
    const inside = (a,b) => roads.some(s =>
      project(a,s).d2 <= s.width**2 && project(b,s).d2 <= s.width**2);
    function clear(a,b) {
      const mid = { x:(a.x+b.x)/2, y:(a.y+b.y)/2 };
      return inside(a,mid) && inside(mid,b);
    }
    const before = anchor(points,first-1,-1,site), after = anchor(points,last,1,site);
    const a = before.p, b = after.p;
    // 已经骑到围挡侧方时，可直接接回前方路线，不用掉头补走之前的拐点。
    const join = middle => simplify([...points.slice(0,before.index+1),a,...middle,b,...points.slice(after.index)]);
    if (!delay(a,b,site,15) && clear(a,b)) return join([]);
    let best = Infinity, via;
    // 固定候选点不会随车头方向旋转。预留 3 像素转弯误差，与辅助驾驶到点判定一致。
    for (let i=0; i<16; i++) {
      const angle = i*Math.PI/8;
      const p = { x:site.x+19*Math.cos(angle), y:site.y+19*Math.sin(angle) };
      // 转向点必须在前进方向上，不能为了绕行先后退再折返。
      if ((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y) < 0 ||
          (b.x-p.x)*(b.x-a.x)+(b.y-p.y)*(b.y-a.y) < 0) continue;
      const size = length([a,p,b]);
      if (size >= best || delay(a,p,site,15) || delay(p,b,site,15)) continue;
      if (!clear(a,p) || !clear(p,b)) continue;
      best = size;
      via = p;
    }
    return via ? join([via]) : null;
  }

  // 基础导航走已知道路；智能导航可预判近道，并在实际路线遇到有效施工时比较通行用时。
  // 宽路先试局部绕行，窄路再查包含减速代价的路表，没更快的走法就保持原路。
  function navigate(run, from, to) {
    const points = path(from,to,canShortcut(run));
    const site = run.roadworks;
    if (!smart(run) || !(site?.until > run.minute)) return points;
    let first = 0, last = 0;
    for (let i=1; i<points.length; i++) {
      if (!delay(points[i-1],points[i],site)) continue;
      if (!first) first = i;
      last = i;
    }
    if (!first) return points;
    const other = bypass(points,first,last,site) || search(from,to,true,site);
    return travel(other,site) + epsilon < travel(points,site) ? other : points;
  }

  // 估算一次出车的取送顺序：保留已接单，不中途补单，优先收入，再比较总路程。
  // 返回新增订单编号 ids、整趟收入 fee 和途经点 stops；空池或没有准时方案时返回 null。
  function plan(run) {
    const booked = run.orders.length;
    const capacity = run.skills.includes(2) ? 3 : 2;
    const speed = run.bike ? 16 : run.gear.includes(0) ? 32 : 24;
    const jobs = run.orders.concat(run.offers);
    const deadlines = jobs.map((o, i) => i < booked ? o.due : run.minute + o.limit);
    const pending = 0, picked = 1, delivered = 2;
    const stage = jobs.map((o, i) => i < booked && o.picked ? picked : pending);
    const stops = [];
    let best = null, bestDistance = Infinity;

    // 同一趟内重复经过的路段只求一次最短路。-1 表示出发时骑手的实时位置。
    const distances = new Map();
    function distance(from, to, minute) {
      // 每段按出发时的施工状态估算，后续送单若已放行，不沿用上一段的减速。
      const site = run.roadworks?.until > minute ? run.roadworks : null;
      const key = from + ':' + to + ':' + !!site;
      if (!distances.has(key)) {
        const line = navigate({...run,minute},from === -1 ? run : point(from),point(to));
        distances.set(key, line.length ? travel(line,site) : Infinity);
      }
      return distances.get(key);
    }

    // count 是本趟已选单数（含送完的），done 是送达数；只有所有已选单送完时才可提交候选。
    function visit(place, minute, count, done, fee, travelled) {
      if (count && count === done && (!best || fee > best.fee || (fee === best.fee && travelled < bestDistance))) {
        const ids = run.offers.filter((_, i) => stage[booked+i] === delivered).map(o => o.id);
        best = { ids, fee, stops: stops.slice() };
        bestDistance = travelled;
      }
      for (const [i, order] of jobs.entries()) {
        const pick = stage[i] === pending;
        const add = i >= booked && pick;
        if (stage[i] === delivered || (add && count >= capacity)) continue;
        const next = pick ? order.from : order.to;
        const pixels = distance(place, next, minute);
        // 备餐和骑行并行：已接单优先采用商家真实出餐时刻，新报价及旧档按当前剩余等待估算。
        // 送达时才计入爬楼，取餐不再把路上已过的时间重复计算。恰好到期仍算准时。
        const atDoor = minute + pixels / speed;
        const arrival = pick ? Math.max(atDoor, order.readyAt ?? run.minute + (order.wait ?? 0))
          : atDoor + (order.stairs ?? 0);
        if (arrival > deadlines[i] + 1e-8) continue;
        stage[i]++;
        stops.push({ id: order.id, place: next, pick });
        visit(next, arrival, count + Number(add), done + Number(!pick),
          fee + (pick ? 0 : order.fee), travelled + pixels);
        // 撤销本次试算，仅在本地枚举其他顺序，不修改原订单。
        stops.pop();
        stage[i]--;
      }
    }
    visit(-1, run.minute, booked, 0, 0, 0);
    return best;
  }

  return { point, path, smart, canShortcut, navigate, length, plan, nearest, project, segments, alleyName };
})();

// src/ride.js
// 骑行物理只改动本次出车的实时数据，是否触发成就、存档和提示由主场景决定。
const riding = (() => {
  'use strict';
  // 红灯停在主路边缘，骑手仍可转入横向车道；通行边界与导航共用同一套地图。
  const lane = Math.max(...bayRoads.lines.map(line => line.width));
  const pixelsPerPercent = 3200 / 100; // 普通骑行满电 3200 道路像素，即 6.4 公里。
  const boostCost = 1.35; // 同样的路程，冲刺比常速多耗 35% 的电。
  let vx = 0, vy = 0; // 上帧车速（像素 / 游戏分钟），用于雨天惯性、转弯和急刹。
  let trailing = null; // 在同一条街上刚刚追近的电动车；没有追车时为空。
  // 手动骑行专用的短时状态，单位为游戏分钟。过弯和按键可先后到达，停车则取消加速。
  let driftKey=0, corner=0, dash=0, lastHit=null, approach=null;
  const hazards=['井盖','积水','施工'];
  const stretches=routes.segments.filter(s=>!s.alley && s.length>=100);
  let roadDay=0, obstacles=[];

  // 开始、暂停、读档及沿导航转入下一段时，清除惯性和上段的超车记录。
  function reset() {
    vx = vy = 0;
    trailing = null;
    driftKey=corner=dash=0;
    lastHit=approach=null;
  }

  // 当前电池按常速还能走的道路像素。保留小数供导航比较，骑自行车时也能查看电动车余量。
  function range(run) {
    return run.battery * pixelsPerPercent / (run.ecoTune===true ? .9 : 1);
  }

  // 同一天重新读档保持相同路况。只在较长的大路中段放障碍，错开入口、交通灯和近道；
  // 每处只占部分路宽，骑手可从两侧绕过，沿中线的辅助骑行减速也能通过。
  function updateRoad(run) {
    if (roadDay===run.day) return;
    roadDay=run.day;
    obstacles=[];
    stretches.forEach((s,i)=>{
      if ((i+roadDay)%2) return;
      const kind=hazards[(i+roadDay)%3];
      const offset=(i%4<2?1:-1)*(4+roadDay%5)/s.length;
      obstacles.push({
        x:Math.round(s.a.x+s.dx/2-s.dy*offset),
        y:Math.round(s.a.y+s.dy/2+s.dx*offset),kind,radius:kind==='井盖'?8:11
      });
    });
  }

  // 施工来电的路障临时追加，不与每日障碍共用过期时间；同一次碰撞只提示一次。
  function hitTest(run,x,y) {
    const site=run.roadworks;
    if (site?.until>run.minute && (x-site.x)**2+(y-site.y)**2<144) return site;
    return obstacles.find(p=>(x-p.x)**2+(y-p.y)**2<p.radius*p.radius);
  }

  // 车头实际跨越目标的横截面且没有撞上，才算擦身。盯住同一障碍停车不会反复奖励。
  function nearMiss(run,actors,dx,dy,distance) {
    const tx=dx/distance, ty=dy/distance;
    function past(p,radius) {
      const x=p.x-run.x, y=p.y-run.y;
      const front=x*tx+y*ty;
      if (front<=0 || front>distance) return false;
      const gap=Math.abs(x*ty-y*tx)-radius;
      return gap>=1 && gap<=8;
    }
    if (obstacles.some(p=>past(p,p.radius))) return true;
    if (run.roadworks?.until>run.minute && past(run.roadworks,12)) return true;
    // 车辆垂直交会时按车长，平行时按车宽计算。礼让行人不计入奖励。
    return actors.some(p=>(p.row===2 || p.row===3) &&
      past(p,12*Math.abs(p.tx*tx+p.ty*ty)+25*Math.abs(p.tx*ty-p.ty*tx)));
  }

  // 冲刺时保留短暂的入弯方向，摇杆分多帧划弧和键盘一次转向都能漂移。
  // 急停或拐弯只记一次冲击，避免雨天惯性或高刷屏把一次操作重复计入。
  function steering(input,dt,manual) {
    if (!manual) {
      driftKey=corner=0;
      approach=null;
      return 0;
    }
    driftKey=input.drift ? 1.6 : Math.max(0,driftKey-dt);
    corner=Math.max(0,corner-dt);
    if (!approach) return 0;
    const strength=Math.hypot(input.x,input.y);
    if (strength<.45) {
      approach=null;
      return 18;
    }
    const cosine=(input.x*approach.x+input.y*approach.y)/strength;
    approach.left-=dt;
    if (cosine<.78 || approach.left<=0) approach=null;
    if (cosine>=.78) return 0;
    if (cosine>-.7) corner=1.6;
    return 21;
  }

  // 每杯独立记录晃动程度，旧订单默认平稳；界面显示最危险的一杯，无完好饮品时隐藏。
  const carrying=o=>o.picked && o.drink && !o.spilled;
  const sway=o=>Number.isFinite(o.sway)?Math.max(0,Math.min(100,o.sway)):0;
  function balance(run) {
    let level=null;
    for (const o of run.orders) if(carrying(o)) level=Math.max(level,sway(o));
    return level===null?null:Math.floor(level);
  }

  // 以真实高速里程和急停、转向产生的冲击累计；放开加速匀速前行或停稳可以回落。
  // 危险时先提示玩家控制车速，满格后该杯只洒一次；金额仍由送达结算。
  function slosh(run,result,dt,fast,shock) {
    for (const o of run.orders) {
      if (!carrying(o)) continue;
      const before=sway(o);
      o.sway=Math.max(0,Math.min(100,before+shock+(fast?result.distance*.38:-dt*6)));
      if (o.sway>=100) result.spill=o.spilled=true;
      else if (before<70 && o.sway>=70) result.toast='杯盖快撑不住了 · 松开加速';
    }
  }

  // 仅限制信号灯前的入场分量。转弯方向仍可通行，已驶入路口的车辆在变灯后也可正常驶出。
  function waitForLight(pos, aim, greenX) {
    const axis = greenX ? 'y' : 'x', cross = greenX ? 'x' : 'y';
    const sign = Math.sign(aim[axis] - pos[axis]);
    if (!sign) return false;
    for (const light of bayRoads.signals) {
      if (Math.abs(pos[cross] - light[cross]) > lane) continue;
      const stop = light[axis] - sign * lane;
      if ((pos[axis] - stop) * sign <= 0 && (aim[axis] - stop) * sign > 0) {
        aim[axis] = stop;
        return true;
      }
    }
    return false;
  }

  // 每段道路由直道和两端半圆组成。只从脚下的路段选落点，保证整步可通行，不跳过窄墙。
  function slide(pos, aim) {
    let best = pos, offset = Infinity;
    for (const segment of routes.segments) {
      const width = segment.width;
      if (routes.project(pos, segment).d2 > width * width + 1e-8) continue;
      const center = routes.project(aim, segment);
      if (center.d2 <= width * width) return aim;
      // 超出路沿时保留沿路方向的分量。拐角常有多个候选路段，选最接近目标的一段。
      const radius = Math.sqrt(center.d2);
      if (radius - width < offset) {
        offset = radius - width;
        const scale = (width - 1e-6) / radius;
        best = { x: center.x + (aim.x - center.x) * scale,
                 y: center.y + (aim.y - center.y) * scale };
      }
    }
    return best;
  }

  // 只在真正离开主路后才算发现巷道，避免经过相交的路口就解锁。
  function inAlley(pos) {
    const contains = s => routes.project(pos, s).d2 <= s.width * s.width;
    return routes.segments.some(s => s.alley && contains(s)) &&
      !routes.segments.some(s => !s.alley && contains(s));
  }

  // 前方车辆和行人占道时减速，不把人车锁死在同一位置。退让或绕开即可恢复。
  function obstacle(actors, run, dx, dy) {
    for (const actor of actors) {
      if (actor.row < 2) continue;
      const x = actor.x - run.x, y = actor.y - run.y;
      if (x * dx + y * dy <= 0) continue;
      if (actor.row >= 4) {
        if (Math.hypot(x - dx, y - dy) < 11) return '礼让行人';
      } else {
        // 将相对位置投影到车辆的前进和侧向轴，弯道、斜路上也按实际车长避让。
        const front = (x - dx) * actor.tx + (y - dy) * actor.ty;
        const side = (y - dy) * actor.tx - (x - dx) * actor.ty;
        if (Math.abs(front) < 25 && Math.abs(side) < 12) {
          return '前方有车，减速';
        }
      }
    }
    return '';
  }

  // 自行车须从后方接近同向电动车，再真正领先一段距离。反向交会、车辆绕回地图起点不算超车。
  function overtook(actors, run) {
    const other = run.bike && run.dir%2===0 && actors.find(a => a.row === 0 && a.dir === run.dir &&
      Math.abs(a.y - run.y) <= 24 && Math.abs(a.x - run.x) < 42);
    if (!other) {
      trailing = null;
      return false;
    }
    const ahead = (other.x - run.x) * (run.dir === 0 ? 1 : -1);
    if (ahead >= 4) trailing = other.id;
    if (ahead > -6 || trailing !== other.id) return false;
    trailing = null;
    return true;
  }

  // x/y 为方向，boost 为冲刺，drift 为单次漂移请求；起步加成 launch 允许辅助骑行使用。
  // dt 按游戏分钟计算，返回本步位移和一次性事件。静止或推车不触发技巧奖励。
  function step(run, input, dt) {
    const result = { distance: 0, blocked: '', toast:'', spill: false, pass: false, found: false };
    // 主循环按小步推进，浮点减法偶尔会留下一点余数，不应把它误当成撞墙而清除惯性。
    if (!(dt > 1e-6)) return result;
    const { actors, greenX, changeAt } = bayCity.traffic(run.minute);
    updateRoad(run);
    const pushing = !run.bike && run.battery <= 0;
    const base = run.bike ? 16 : pushing ? 8 : run.gear.includes(0) ? 32 : 24;
    const tired = run.energy < 10 || run.hunger < 10;
    const flat = run.flatUntil>run.minute;
    const manual = !input.assisted && !pushing && !flat;
    const sprint = manual && input.boost;
    const weather=bayCity.weather?.(run) ?? (run.rain?'雨天':'晴');
    const storm=weather==='暴雨';
    const strength=Math.hypot(input.x,input.y);
    const amount=Math.max(1,strength);
    // 西风向东，顶风骑行才有阻力。临时爆胎可以慢速推往维修点，不能靠加速抵消。
    const wind=weather==='逆风'?1+.23*Math.min(0,input.x/amount):1;
    dash=manual?Math.max(0,dash-dt):0;
    // 起步与漂移只取较强的一项。推车、爆胎时不能发动，仍按实际行驶距离计费。
    const launch=!pushing && !flat ? input.launch || 0 : 0;
    const speed=base*(tired ? .65 : 1)*wind*(flat ? .48 : 1)*(sprint ? 1.45 : 1)*(1+Math.max(dash ? .32 : 0,launch));
    const scale=speed/amount;
    // 手动冲刺过弯时，空格可以略早或略晚；直行、直接掉头或原地按键不算过弯。
    const jolt=steering(input,dt,manual);
    const drifting=corner>0 && driftKey>0 && !dash;
    // 漂移开始的半个游戏分钟保留入弯速度，回正后恢复抓地；普通雨滑可由骑行套装抵消。
    const wet = (storm || weather==='雨天') && !run.gear.includes(3);
    const slideTime = drifting || dash>3.5 ? .15 : wet ? (storm ? .36 : .24) : 0;
    const grip = slideTime ? 1-Math.exp(-dt/slideTime) : 1;
    vx += (input.x * scale - vx) * grip;
    vy += (input.y * scale - vy) * grip;
    if (Math.abs(vx) < 0.05) vx = 0;
    if (Math.abs(vy) < 0.05) vy = 0;
    if (!vx && !vy) {
      // 只有从高速直接停下的第一步算急刹；之后停车可继续稳定饮料。
      slosh(run,result,dt,false,jolt);
      corner=dash=0;
      return result;
    }

    result.blocked = obstacle(actors, run, vx * dt, vy * dt);
    const hit=hitTest(run,run.x+vx*dt,run.y+vy*dt);
    const kind=hit && (hit===run.roadworks?'施工':hit.kind);
    const pace = result.blocked ? .32 : !hit ? 1 : kind==='施工' ? .42 : kind==='积水' ? (storm ? .44 : .62) : .74;
    if (hit && !result.blocked) result.blocked=kind+' · 减速通过';
    const aim = { x: run.x + vx * dt * pace, y: run.y + vy * dt * pace };
    const stopped = waitForLight(run, aim, greenX);
    const { x, y } = slide(run, aim);
    const dx = x - run.x, dy = y - run.y;
    result.distance = Math.hypot(dx, dy);
    // 跟线到停车线的最后一步还有位移。此时松开 F 也应保留读秒，不必再次顶住红灯。
    // 平行经过、推车和爆胎不参与起步；这一小段实际骑行仍要正常扣电。
    if (stopped && !pushing && !flat) result.greenAt=changeAt;
    // 被路沿或停车线挡住时，不累积惯性、不耗电，也不因持续按着加速键洒餐。
    if (result.distance < 1e-5) {
      result.distance = 0;
      result.blocked = stopped ? '红灯等一等' : '前方是路沿';
      vx=vy=dash=corner=0;
      approach=null;
      slosh(run,result,dt,false,0);
      return result;
    }
    // 奖励只给实际移动且未碰撞的手动骑行，优先认定漂移。短时提速不叠加。
    const clear=manual && !dash && !stopped && !result.blocked && result.distance>base*dt*.8;
    if (clear && drifting) {
      driftKey=corner=0;
      dash=4;
      result.toast='漂移过弯！提速 32%';
    } else if (clear && nearMiss(run,actors,dx,dy,result.distance)) {
      dash=3;
      result.toast='极限躲避！提速 32%';
    }
    // 漂移成功能卸掉部分转向冲击。路面障碍只在驶入时颠簸一次，停在上面不会持续洒杯。
    const fast = sprint && result.distance>base*dt*1.05;
    // 记车把而非滑行方向；否则暴雨中同一次转向会在较高帧率下反复触发冲击。
    if (!fast || strength<.45) approach=null;
    else if (!approach) approach={x:input.x/strength,y:input.y/strength,left:1.6};
    const bump = hit && hit!==lastHit;
    if (bump) result.toast=kind+' · 从旁边绕过更快';
    lastHit=hit;
    const shock=(clear && drifting ? Math.min(jolt,5) : jolt)+(bump && sprint?14:0);
    slosh(run,result,dt,fast,shock);
    run.x = x;
    run.y = y;
    run.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
    // 只对实际骑过的距离扣电，停车等灯、推行和自行车不消耗电池。耗尽后下一步改为推行。
    if (!run.bike && !pushing) {
      const cost = result.distance * (sprint ? boostCost : 1) * (run.ecoTune===true ? .9 : 1) / pixelsPerPercent;
      run.battery = Math.max(0, run.battery - cost);
    }
    if (!run.shortcut && inAlley(run)) {
      result.found = run.shortcut = true;
    }
    result.pass = overtook(actors, run);

    return result;
  }

  // 井盖的栅格、积水的反光和围挡的警示纹由整像素色块组成，路面投影中心即判定点。
  function paintHazard(c,x,y,kind,time) {
    const ink='#1d2740', white='#fff5d6';
    function rect(a,b,w,h,color) {
      c.fillStyle=color;
      c.fillRect(x+a,y+b,w,h);
    }
    if (kind==='井盖') {
      rect(-6,-5,13,11,ink);
      rect(-9,-3,19,7,ink);
      rect(-5,-4,11,8,'#a9afc2');
      rect(-8,-2,17,5,'#737a90');
      for(let i=-5;i<=5;i+=3) rect(i,-2,2,5,ink);
      rect(-5,-5,8,1,white);
    } else if(kind==='积水') {
      const glint=Math.floor(time*3)%4;
      rect(-9,-4,19,10,'#2b547d');
      rect(-14,-2,29,6,'#2b547d');
      rect(-8,-3,17,8,'#4ab8eb');
      rect(-13,-1,27,4,'#4ab8eb');
      rect(-10+glint,-1,7,1,white);
      rect(3-glint,2,6,1,'#b3ffff');
      rect(11,-5,3,2,'#59cbff');
      rect(-11,6,3,2,'#59cbff');
    } else {
      rect(-12,3,25,3,'#101c365e');
      for (const dx of [-8,8]) {
        rect(dx-1,-8,3,13,ink);
        rect(dx-4,3,9,2,ink);
        rect(dx-2,-11,5,5,ink);
        rect(dx-1,-10,3,3,Math.floor(time*4)%2?'#fe5a2c':'#ffdc31');
      }
      rect(-12,-7,25,8,ink);
      rect(-11,-6,23,6,'#f65628');
      for(let i=-10;i<=5;i+=8)
        for(let row=0;row<6;row++) rect(i+2-Math.floor(row/2),-6+row,4,1,white);
    }
  }

  // 角色绘制前调用，沿用街道相机变换。施工期满自动撤下，不在玩家头顶画路面物件。
  function drawRoad(c,run,time) {
    updateRoad(run);
    for (const p of obstacles) {
      if (Math.abs(p.x-run.x)>c.canvas.width/2+16 || Math.abs(p.y-run.y)>c.canvas.height/2+16) continue;
      paintHazard(c,p.x,p.y,p.kind,time);
    }
    const site=run.roadworks;
    if(site?.until>run.minute) paintHazard(c,Math.round(site.x),Math.round(site.y),'施工',time);
  }

  // 镜头还原后，在车尾绘制加速尾焰或过水飞溅，避开车头提示。减少动画时 time 为零。
  function draw(c,run,time,launching=false) {
    // 成功起步也显示尾焰，导航经过拐点时惯性重置不会抹掉起步反馈。
    const flame=launching?1:dash;
    if (!(vx||vy) || !(flame||lastHit)) return;
    const speed=Math.hypot(vx,vy);
    const dx=vx/speed, dy=vy/speed;
    const wet=lastHit?.kind==='积水';
    c.save();
    // 以整数像素拼三束细长尾焰，过弯后跟着实际离弯方向旋转。
    if (flame && !lastHit) {
      for (const side of [-8,0,8]) {
        const length=Math.round((side ? 13 : 20)*Math.min(1,flame)) + Math.floor(time*32)%4;
        for (let i=0;i<length;i++) {
          const a=18+i;
          const x=Math.round(c.canvas.width/2-dx*a-dy*side);
          const y=Math.round(c.canvas.height/2-dy*a+dx*side+7);
          c.fillStyle=i<5?'#fffadd':i<12?'#ffcc38':'#ff7733';
          c.fillRect(x,y,i<6?3:2,i<6?3:2);
        }
      }
    }
    for (let i=0;i<7;i++) {
      const step=(Math.floor(time*44)+i*7)%20;
      const side=(i%2?1:-1)*(5+step/3);
      const back=18+step;
      const x=Math.round(c.canvas.width/2-dx*back-dy*side);
      const y=Math.round(c.canvas.height/2-dy*back+dx*side+6);
      c.fillStyle=wet?'#96faff':flame?'#ffbf22':'#eae5d3';
      c.fillRect(x-1,y-1,4,4);
      c.fillStyle='#fffeed';
      c.fillRect(x,y,2,2);
    }
    c.restore();
  }

  // 首两单跑完约剩三成，提前到 35% 提醒，方便接第三单之前顺路换电。
  return { step, reset, range, balance, drawRoad, draw, low:35 };
})();

// src/city.js
// 像素湾骑行地图：入口、交通、导航共用 world.js 的道路与海岛坐标，单位为原生像素。
const bayCity = (() => {
  'use strict';
  const { width:W, height:H, places, lines, signals:crossings } = bayRoads;
  const ink = '#1b2745', white = '#fffae4', gold = '#ffce39';
  const wrap = (v, period) => ((v % period) + period) % period;
  const horizontalGreen = minute => Math.floor(minute / 12) % 2 === 0;
  // 每个灯相持续 12 游戏分钟。路面和起步卡按同一时刻换灯，用真实秒给玩家读秒。
  const changeAt = minute => (Math.floor(minute/12)+1)*12;
  const lunch = minute => minute >= 660 && minute < 840;

  // 临时暴雨优先；其余阵雨、海风按当天时刻确定，刷新页面不会变天。西风从左往右吹。
  function weather(run) {
    const t = run.minute;
    if (run.stormUntil > t) return '暴雨';
    if (run.rain) return (t >= 510 && t < 552) || (t >= 985 && t < 1050) ? '暴雨' : '雨天';
    if ((run.day%2 === 0 && t >= 540 && t < 620) || (t >= 900 && t < 995)) return '逆风';
    return '晴';
  }

  // 给道路的每个拐点记下起点以来的里程和两条相邻路段共同的侧向偏移。
  // 这样车辆沿弯道行驶时会平缓转弯，不会在换路段的一帧突然跳到另一个车道。
  function makeLane(line) {
    let length = 0;
    const path = line.points.map((p,i) => {
      const q = line.points[i+1] || p;
      const size = Math.hypot(q.x-p.x,q.y-p.y);
      const node = { x:p.x, y:p.y, s:length, tx:(q.x-p.x)/(size||1), ty:(q.y-p.y)/(size||1) };
      length += size;
      return node;
    });
    const stops = [];
    const arms = [];
    for (let i = 1; i < path.length-1; i++) {
      const a = path[i-1], b = path[i];
      const divisor = Math.max(1,1+a.tx*b.tx+a.ty*b.ty);
      b.nx = -(a.ty+b.ty)/divisor;
      b.ny = (a.tx+b.tx)/divisor;
      if (!crossings.some(p => p.x === b.x && p.y === b.y)) continue;
      stops.push({ s:b.s, horizontal:Math.abs(a.tx) > Math.abs(a.ty) });
      // 从中心沿两个来车方向量出人行横道、信号灯与停止线。
      arms.push({ x:b.x, y:b.y, dx:-a.tx, dy:-a.ty }, { x:b.x, y:b.y, dx:b.tx, dy:b.ty });
    }
    // 道路两端折返时在端点合流，避免掉头时横跳两个车道。
    path[0].nx = path[0].ny = path[path.length-1].nx = path[path.length-1].ny = 0;
    const garage = path.some(p => p.x===places[9].x && p.y===places[9].y);
    return { path, length, stops, arms, width:line.width, garage };
  }

  const lanes = lines.filter(line => !line.alley).map(makeLane);
  const arms = [].concat(...lanes.map(lane => lane.arms));

  // 路程插值返回同一份渲染/碰撞坐标。dir 是精灵方向（右、下、左、上），tx、ty 是斜路上的单位切向。
  function locate(lane, distance, sign, row) {
    const { path } = lane;
    let i = 1;
    while (i < path.length-1 && path[i].s < distance) i++;
    const a = path[i-1], b = path[i];
    const t = (distance-a.s)/(b.s-a.s);
    const offset = sign * (row >= 4 ? lane.width + 3 : lane.width - 10);
    const x = a.x+(b.x-a.x)*t + (a.nx+(b.nx-a.nx)*t)*offset;
    const y = a.y+(b.y-a.y)*t + (a.ny+(b.ny-a.ny)*t)*offset;
    const tx = sign*a.tx, ty = sign*a.ty;
    const dir = Math.abs(tx) >= Math.abs(ty) ? (tx>0?0:2) : (ty>0?1:3);
    return { x, y, tx, ty, dir, row };
  }

  // 在开局前算好每条路上的行车时刻。红灯时车头在斑马线外等待，绿灯才能再次出发。
  // 同一路的后车用 24 分钟的整数倍错峰，因此等灯、读档或暂停后仍能还原车流。
  function timetable(lane) {
    const events = [];
    let clock = 0;
    let pos = 0;
    const reverse = lane.stops.slice().reverse();
    function drive(to, sign) {
      const start = clock;
      clock += Math.abs(to-pos)/14;
      events.push({ start, end:clock, from:pos, to, sign });
      pos = to;
    }
    // 一天最晚运行到 1500 分钟，额外保留一轮往返与错峰所需的时间。
    while (clock < 1500 + lane.length/7 + 24*(lane.stops.length+2)) {
      for (const sign of [1,-1]) {
        for (const stop of sign>0 ? lane.stops : reverse) {
          drive(stop.s - sign*61,sign);
          if (horizontalGreen(clock) !== stop.horizontal) clock += 12 - clock%12;
        }
        drive(sign>0 ? lane.length : 0,sign);
      }
    }
    return events;
  }
  const schedules = lanes.map(timetable);

  // 两名对手在车行、拉面店所在的东西向直路上匀速骑行。取道路端点，不固定城市尺寸。
  function straight(place) {
    const lane = lanes.find(l => l.path.some(p => p.x===place.x && p.y===place.y));
    const xs = lane.path.filter(p => p.y === place.y).map(p => p.x);
    return { x:Math.min(...xs), width:Math.max(...xs)-Math.min(...xs), y:place.y };
  }
  const east = straight(places[9]), west = straight(places[5]);

  // 上班族走人行道，学生从校门成群穿过车道。碰撞沿用普通行人，避免纯装饰人群穿过骑手。
  function commuters(actors, minute) {
    const school = places[2];
    if ((minute>=450 && minute<510) || (minute>=940 && minute<1030)) {
      for (let i=0; i<7; i++) {
        const phase = wrap(minute*2.7+i*14,112);
        const towards = phase<56;
        actors.push({x:school.x+(i%2?1:-1)*(31+6*i),y:school.y+28-Math.abs(56-phase),
          row:4+i%2,dir:towards?1:3,tx:0,ty:towards?1:-1});
      }
    }
    if ((minute>=465 && minute<570) || (minute>=1020 && minute<1140)) {
      for (const site of [7,14,3]) {
        const p=places[site];
        for (let j=0;j<6;j++) {
          const phase=wrap(minute*3.3+j*51+site*7,328);
          const right=phase<164;
          actors.push({x:p.x+82-Math.abs(164-phase),y:p.y-28+4*(j%2),
            row:4+j%2,dir:right?0:2,tx:right?1:-1,ty:0});
        }
      }
    }
  }

  // 由当前游戏分钟生成车流、步道行人和过街行人。傍晚每条道路额外增加一批车辆。
  function traffic(minute) {
    const actors = [];
    const rush = minute >= 1020 && minute < 1200;
    const greenX = horizontalGreen(minute);
    lanes.forEach((lane,i) => {
      const count = Math.ceil(lane.length/800);
      const interval = Math.max(1,Math.round((lane.length/7+lane.stops.length*8)/(48*count)));
      // 车行街上的车流错开一轮信号，给第一天刚租车上路的玩家留出空间。
      const clock = minute + (lane.garage ? 24 : 0);
      for (let j=0; j<count*2; j++) {
        // 午高峰把晚高峰的第二批车道时隙让给外卖骑手，沿用红绿灯时刻，保持运动连贯。
        const courier = lunch(minute) && j%2;
        if (!rush && !courier && j%2) continue;
        const now = clock + 24*(j*interval + i%2);
        const leg = schedules[i].find(e => e.end >= now) || schedules[i][schedules[i].length-1];
        const distance = leg.from + (leg.to-leg.from)*Math.min(1,Math.max(0,(now-leg.start)/(leg.end-leg.start)));
        const actor=locate(lane,distance,leg.sign,courier ? 0 : 2+(i+j+Math.floor(j/2))%2);
        if (courier) actor.id='lunch-'+i+'-'+j;
        actors.push(actor);
      }
      for (let n=0; n<count; n++) {
        const s = wrap((clock+71*i)*2.8 + n*lane.length*2/count,2*lane.length);
        actors.push(locate(lane,Math.min(s,2*lane.length-s),s<lane.length?1:-1,4+(i+n)%2));
      }
    });
    crossings.forEach((point,i) => {
      const phase = wrap(minute*2.2+i*13,104);
      actors.push({ x:point.x-40, y:point.y + Math.abs(52-phase)-26,
        dir:phase<52?3:1, row:4+i%2, tx:0, ty:phase<52?-1:1 });
    });
    commuters(actors,minute);
    actors.push({ id:'red', x:east.x+wrap((minute-420)*12+145,east.width), y:east.y+4, dir:0, tx:1, ty:0, row:0 });
    actors.push({ id:'green', x:west.x+west.width-wrap((minute-420)*12+90,west.width), y:west.y-4, dir:2, tx:-1, ty:0, row:0 });
    return { actors, greenX,changeAt:changeAt(minute) };
  }

  // 只在整像素处填色，路沿线和运动物件不会随相机平移变模糊。
  function box(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }

  // 岸外水纹和帆船以世界坐标平铺，所以停车或转向时都不会跟着玩家跑。
  function sea(c, left, top, right, bottom, time) {
    box(c,left,top,right-left,bottom-top,'#36acda');
    for (let y = Math.floor(top/14)*14; y < bottom+20; y+=14) {
      const wave = Math.sin(time + y) * 4;
      for (let x = Math.floor(left/62)*62-62; x < right; x+=62) {
        if (x >= 4 && y >= 0 && x < W-100 && y < H-10) continue;
        const band = wrap(Math.floor(x*1.3) + y*11,53);
        const start = x + band + wave;
        box(c,start,y,11+band%23,2,'#48b8e1');
        box(c,start+11,y+2,9+band%12,2,'#58c1e5');
        if (band % 3) {
          box(c,start+27,y+7,4+band%8,1,'#a7e4e4');
          box(c,start+32,y+8,8,1,'#80dfe1');
        }
      }
    }
    const boat = images.boat;
    if (!boat?.width) return;
    for (const y of [-133,H+124]) {
      const dx = wrap(time * 7 + y * 3,271);
      for (let x = Math.floor(left/271)*271-271; x < right; x+=271) {
        c.drawImage(boat,x+Math.round(dx),y+Math.round(1.6*Math.sin(time+x)),36,34);
      }
    }
    // 两侧海面也能看见远处的帆船。
    for (const x of [-173,W+146]) {
      if (x < left-52 || x > right+72) continue;
      for (let y = -25; y < H+50; y+=216) {
        const bob = Math.round(2*Math.sin(time+y));
        c.drawImage(boat,x,y+bob,36,34);
      }
    }
  }

  // 群岛的内湾和外海：鸟群沿水面盘旋，倒影随翅膀一同移动。
  function gulls(c, time) {
    for (const [x,y] of [[114,76],[490,277],[810,563],[624,1040],[837,804],[707,80],[1525,1062]]) {
      const drift = Math.sin(time*.39+y)*21;
      for (let j=0; j<3; j++) {
        const u = x + drift + (j-1)*13;
        const v = y + Math.sin(time+x+j)*2 + (j%2)*7;
        const flap = Math.round(Math.cos(time*4 + j));
        box(c,u-2,v+6,7,1,'#23669d7d');
        box(c,u,v,3,1,white);
        box(c,u-3,v-1+flap,3,1,white);
        box(c,u+3,v-1+flap,3,1,white);
        box(c,u-1,v+1,4,1,'#315784');
      }
    }
  }

  // 客流高峰时外卖车靠街沿停，不占可骑行的主路；店门和右边的换电柜保持畅通。
  function parked(c,minute) {
    const busy=lunch(minute) || (minute>=1050 && minute<1170);
    const open=busy ? [5,6,10] : minute<555 ? [1] : minute>=1170 ? [13] : [];
    for (const site of open) {
      for (const [i,paint] of [gold,'#3fe6cc','#ff655a'].entries()) {
        const x=places[site].x-74+i*26, y=places[site].y-31;
        box(c,x-1,y+3,26,3,'#1b274556');
        for (const dx of [2,17]) {
          box(c,x+dx,y-2,6,7,ink);
          box(c,x+dx+1,y-3,4,9,ink);
          box(c,x+dx+2,y,2,3,'#8bb1c5');
        }
        box(c,x+2,y-6,13,5,ink);
        box(c,x+4,y-5,9,3,paint);
        box(c,x+14,y-2,4,3,ink);
        box(c,x+17,y-11,3,11,ink);
        box(c,x+15,y-12,6,2,ink);
        box(c,x+19,y-7,4,3,white);
        box(c,x,y-14,10,10,ink);
        box(c,x+1,y-13,8,7,paint);
        box(c,x+1,y-11,8,1,ink);
        box(c,x+2,y-12,4,1,white);
      }
    }
  }

  // 地道和菜市直接沿 world.js 折线装饰；骑手、导航与海图看到的是同一个入口。
  const market=lines.find(line=>line.name==='海上菜市');
  const tunnel=lines.find(line=>line.name==='球场地道');
  // 新小路从北往南排列。按纵坐标找中线，在斜坡处也让灯带与可骑区域重合。
  function laneX(line,y) {
    const pts=line.points;
    const i=pts.findIndex(q=>q.y>=y);
    if (i<=0) return i===0?pts[0].x:pts[pts.length-1].x;
    const a=pts[i-1],b=pts[i];
    return Math.round(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y));
  }

  // 菜市的摊位架在浮桥两边，帆布棚、蔬果和鱼篓均为像素画。
  function stall(c,x,y,i) {
    const color=['#df4a37','#29968c','#ea9131','#4074ce'][i];
    box(c,x-17,y-22,34,33,ink);
    box(c,x-16,y-19,32,26,'#7e4932');
    box(c,x-15,y-17,30,13,'#342638');
    box(c,x-15,y-4,30,12,'#e39c50');
    box(c,x-18,y-18,36,5,ink);
    for(let j=0;j<7;j++) {
      box(c,x-14+j*4,y-21,4,7,j%2?white:color);
      box(c,x-16+j*5,y-17,4,5,j%2?'#ffedb6':color);
    }
    for(let j=0;j<3;j++) {
      const u=x-14+j*10;
      box(c,u,y-5,9,11,'#98552b');
      box(c,u+1,y-4,7,8,ink);
      const produce=['#78d665','#ff7542','#ffd34b','#74d6ff'][(j+i)%4];
      for(const offset of [0,4]) {
        box(c,u+1+offset,y-3,3,6,produce);
        box(c,u+1+offset,y-5,2,2,'#18a752');
        box(c,u+1+offset,y-1,1,2,white);
      }
    }
    box(c,x-15,y+5,30,1,'#ffcf7b');
    box(c,x-16,y+9,32,2,'#693934');
  }

  // 木板沿河道弯曲；斜段留足半宽，手动走近时能看见整条通道。
  function pier(c) {
    for(let y=508;y<692;y+=4) {
      const x=laneX(market,y);
      box(c,x-16,y,32,4,'#673e3b');
      box(c,x-12,y,24,4,y%8?'#d39650':'#c38447');
      box(c,x-12,y,24,1,'#ffda87');
      for(const dx of [-15,13]) {
        box(c,x+dx,y,2,4,'#f2af63');
        if(y%24===4) {
          box(c,x+dx-2,y-6,6,9,ink);
          box(c,x+dx-1,y-5,4,3,white);
        }
      }
    }
    [552,586,632,669].forEach((y,i)=>stall(c,laneX(market,y)+(i%2?-32:32),y,i));
  }

  // 入口只画下坡台阶，进入后再揭开地面，避免平时覆盖球场与店面。
  function underpass(c,inside) {
    for(let y=310;y<=502;y+=3) {
      const x=laneX(tunnel,y);
      if (!inside && y>331 && y<481) {
        if(y%12===1) box(c,x-1,y,3,5,'#b4fcffe0');
        continue;
      }
      box(c,x-17,y,34,3,ink);
      box(c,x-11,y,22,3,'#3c4e76');
      if(y<332||y>480) box(c,x-11,y,22,1,'#97bede');
      else if (y%12===1) box(c,x-1,y,2,6,'#a2cee6');
      for(const dx of [-15,12]) {
        box(c,x+dx,y,3,3,'#6477a0');
        if(y%24===1) {
          box(c,x+dx-2,y-2,7,7,'#126f9a');
          box(c,x+dx-1,y-1,5,4,'#99fdff');
          box(c,x+dx,y,3,2,white);
        }
      }
    }
  }

  // 小路导视牌在世界中固定，发现后改为明亮色；海图也给出线条，以免把地道误看成草坪。
  function alleySigns(c,known) {
    c.save();
    c.font='12px '+font;
    c.textAlign='center';
    c.textBaseline='middle';
    for (const [x,y,label] of [[848,318,'地道'],[933,496,'地道'],[773,533,'菜市'],[861,687,'菜市']]) {
      box(c,x-2,y+6,4,8,ink);
      box(c,x-16,y-9,32,18,ink);
      box(c,x-14,y-7,28,14,known?gold:'#a3efff');
      c.fillStyle=ink;
      c.fillText(label,x,y);
    }
    c.restore();
  }

  // M 键海图在底图与订单路线之间画近道，白色虚线代表仍需手动探索的路。
  function mapAlleys(c,run) {
    c.save();
    c.lineJoin='round';
    for(const line of lines) {
      if(!line.alley) continue;
      c.beginPath();
      for(const p of line.points) c.lineTo(p.x,p.y);
      c.setLineDash([]);
      c.lineWidth=18;
      c.strokeStyle='#172746cc';
      c.stroke();
      c.lineWidth=8;
      c.strokeStyle=routes.canShortcut(run)?'#75ffc6':white;
      if(!routes.canShortcut(run)) c.setLineDash([9,10]);
      c.stroke();
    }
    c.restore();
  }

  // 早餐摊打烊后收起柜台；夜幕降临时点亮灯笼、烤炉和办公楼的窗户。
  function shops(c, minute, time, dark) {
    const early = minute >= 420 && minute < 630;
    const supper = minute >= 1140;
    const breakfast = places[1], grill = places[13];
    if (!early) {
      box(c,breakfast.x-37,breakfast.y-90,74,22,ink);
      for (let y = -89; y < -68; y += 3) box(c,breakfast.x-36,breakfast.y+y,72,2,'#626c84');
    }
    if (dark) {
      for (const i of [7,14]) {
        const x = places[i].x-88, y = places[i].y-144;
        for (const wing of [34,109]) {
          for (let floor = 0; floor < 4; floor++) {
            for (let pane = 0; pane < 4; pane++) {
              if ((floor+pane+i+wing)%3 !== 1) continue;
              box(c,x+wing+pane*9,y+32+floor*12,6,5,'#ffd17a');
            }
          }
        }
        // 凌晨仍坐在蓝色屏幕前敲键盘的程序员。
        if (minute >= 1440) {
          box(c,x+34,y+66,15,9,'#7de3fa');
          box(c,x+36,y+68,4,4,ink);
          box(c,x+35,y+72,6,3,ink);
          box(c,x+42,y+72+Math.round(Math.sin(time*5)),3,2,ink);
          box(c,x+45,y+69,3,5,ink);
          box(c,x+44,y+69,1,4,white);
        }
      }
    }
    if (supper) {
      c.save();
      c.translate(grill.x,grill.y);
      for (let x = -54; x <= 54; x += 12) {
        box(c,x-3,-94,7,5,'#ff7c25');
        box(c,x-2,-93,5,4,'#ffe575');
        box(c,x-1,-93,2,4,white);
      }
      for (let x = -50; x <= -24; x += 4) {
        const h = 2+Math.round(1.5+Math.sin(x+time*8));
        box(c,x,-67-h,3,h,'#ff9f29');
        box(c,x+1,-68-h,1,h,'#ffef8d');
      }
      c.restore();
    }
    if (early || supper) {
      const stand = early ? breakfast : grill;
      const y = stand.y - (early ? 76 : 73);
      for (let i = 0; i < 7; i++) {
        const t = wrap(time*11 + i*7, 14);
        box(c, stand.x-49+i*4+Math.sin(time+i)*2, y-t, 3, 2, '#fffbe0b0');
      }
    }
  }

  // 柜子立在车位正上方的人行道，柜顶距可骑行路面 68 个世界像素。
  const cabinetHeight = 68;

  // 按街景世界坐标点选实体柜，返回站点编号；柜身四周给手指留 8 像素，点店门返回 null。
  function pickCabinet(x,y) {
    for (const id of dispatch.stations) {
      const spot=dispatch.cabinet(id);
      const top=spot.y-cabinetHeight;
      if (Math.abs(x-spot.x)<=18 && y>=top-8 && y<=top+37) return id;
    }
    return null;
  }

  // 绘制位置和换电判定共用车位。只有选定的柜子额外描边，普通取送不点亮目标色。
  function cabinets(c, run, time, dark, selected) {
    const low = !run.bike && run.battery <= riding.low;
    for (const id of dispatch.stations) {
      const spot = dispatch.cabinet(id);
      const x = spot.x, y = spot.y-cabinetHeight;
      box(c,x-10,y+27,24,4,'#18253670');
      if (dark || low) box(c,x-13,y-3,26,31,'#47ff9d42');
      if (low || id===selected) {
        // 导航目标和路面停车框同时由黄转绿，其他柜子仅在低电时显示薄荷色亮边。
        const pad = Math.round(3 + Math.sin(time*4));
        const color=id===selected && !dispatch.nearCabinet(run,id) ? gold : '#78ffba';
        box(c,x-10-pad,y-pad,20+2*pad,29+2*pad,color);
      }
      // 深色外框、翠绿背光及逐级收尖的金色闪电。
      box(c,x-10,y,20,29,ink);
      box(c,x-8,y+2,16,16,'#37f397');
      box(c,x-7,y+4,14,13,'#087356');
      box(c,x-1,y+5,5,2,gold);
      box(c,x-2,y+7,4,2,gold);
      box(c,x-4,y+9,8,2,'#fff690');
      box(c,x,y+11,3,2,gold);
      box(c,x-1,y+13,2,2,gold);
      box(c,x-2,y+15,2,1,gold);
      // 两格电池仓各有独立的可用指示灯。
      for (const dx of [-8,1]) {
        box(c,x+dx,y+19,7,8,'#81abbb');
        box(c,x+dx+1,y+20,5,6,'#274760');
        box(c,x+dx+2,y+21,3,2,'#67ff9f');
      }
    }
  }

  // 橙色朝霞、日落和深夜按时间过渡，雨天再降低一点环境亮度。
  function daylight(c, minute, rain, left, top, w, h) {
    const evening = Math.max(0,Math.min(1,(minute-1050)/150));
    const warm = Math.max(0, 1-(minute-420)/100, 1-Math.abs(minute-1090)/90);
    if (warm) box(c,left,top,w,h,'rgba(255,146,61,' + warm*.12 + ')');
    if (evening) box(c,left,top,w,h,'rgba(11,18,68,' + evening*.53 + ')');
    if (rain) box(c,left,top,w,h,'rgba(29,50,88,.24)');
    return evening > .55;
  }

  // 预测按车种、体力和逆风估算抵达停止线的时间；遇到人车减速时，下帧按当前位置重新计算。
  function forecast(run,remaining,horizontal) {
    const pushing=!run.bike && run.battery<=0;
    const base=run.bike?16:pushing?8:run.gear.includes(0)?32:24;
    const wind=weather(run)==='逆风' && run.dir===2 ? .77 : 1;
    const speed=base*wind*(run.energy<10||run.hunger<10 ? .65 : 1)*(run.flatUntil>run.minute ? .48 : 1);
    const arrival=run.minute+remaining/speed;
    if (horizontalGreen(arrival)===horizontal) return '匀速可过';
    if (!pushing && horizontalGreen(run.minute+remaining/(speed*1.45))===horizontal) return '加速可过';
    return '预计等 '+Math.ceil((changeAt(arrival)-arrival)/4)+' 秒';
  }

  // 信号相位与碰撞、交通共用游戏分钟。所有灯附倒计时；预测只在有技能且面向来车侧时出现。
  function signals(c, run, greenX, left, top, right, bottom) {
    c.save();
    c.font='12px '+font;
    c.textAlign='center';
    c.textBaseline='middle';
    const countdown=String(Math.ceil((changeAt(run.minute)-run.minute)/4));
    for (const {x,y,dx,dy} of arms) {
      if (x<left-52 || x>right+52 || y<top-52 || y>bottom+52) continue;
      const horizontal = Math.abs(dx)>Math.abs(dy);
      const go = horizontal === greenX;
      const sx = x + dx*30 + dy*29, sy = y + dy*30 - dx*29;
      box(c,sx-1,sy-3,3,7,ink);
      box(c,sx-4,sy-11,9,11,ink);
      box(c,sx-2,sy-10,5,4,go ? '#6b4254' : '#ff4347');
      box(c,sx-2,sy-5,5,4,go ? '#26f294' : '#185461');
      box(c,sx-1,sy+(go ? -5 : -10),2,2,white);
      // 红灯必显倒计时。绿灯只在最后一秒提示，给转弯处和停靠骑手留出画面。
      if (!go || changeAt(run.minute)-run.minute<=4) {
        const digitX=Math.round(sx+Math.sign(sx-x)*12),digitY=Math.round(sy-5);
        box(c,digitX-7,digitY-7,15,14,ink);
        c.fillStyle=go?'#71ffad':'#ff967b';
        c.fillText(countdown,digitX,digitY);
      }
      c.save();
      c.translate(x,y);
      c.rotate(Math.atan2(dy,dx));
      box(c,48,-19,2,17,go ? '#84efbe' : '#ff8175');
      c.restore();

      // 保持视线中央空白，不在已经驶过或平行的路口提示。
      if (!run.skills.includes(10)) continue;
      const ahead=(horizontal?x-run.x:y-run.y)*(run.dir<2?1:-1);
      if (horizontal!==(run.dir%2===0) || (horizontal?dx:dy)*(run.dir<2?1:-1)>=0 ||
          Math.abs(horizontal?run.y-y:run.x-x)>26 || ahead<23 || ahead>165) continue;
      const hint=forecast(run,ahead-23,horizontal);
      const w=Math.ceil(c.measureText(hint).width/2)+4;
      const ax=Math.round(Math.min(right-w,Math.max(left+w,sx+dy*30)));
      const ay=Math.round(sy-dx*29-5);
      box(c,ax-w,ay-8,w*2,17,ink);
      c.fillStyle=gold;
      c.fillText(hint,ax,ay);
    }
    c.restore();
  }

  // 街道和缩略图共用同一条路线。深色描边让黄线在斑马线、灯光和夜景中都很醒目。
  // scale 仅放大地图笔触，不改变世界坐标；箭头按累计路程排布，穿过折角时跟随道路转向。
  function guideLine(c,path,time=0,scale=1) {
    if (path.length<2) return;
    c.save();
    c.lineJoin='round';c.lineCap='round';
    c.beginPath();
    for(const p of path)c.lineTo(Math.round(p.x),Math.round(p.y));
    c.lineWidth=11*scale;c.strokeStyle='#252033';c.stroke();
    c.lineWidth=8*scale;c.strokeStyle='#f69a1d';c.stroke();
    c.lineWidth=6*scale;c.strokeStyle='#ffeb39';c.stroke();
    // 停住时箭头向前流动，关闭动画时静态保留。海图缩小后仍能分辨行进方向。
    c.lineJoin='miter';c.lineCap='butt';c.lineWidth=2.6*scale;
    c.strokeStyle='#42250e';c.beginPath();
    let next=(24+time*13%30)*scale;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y;
      const length=Math.hypot(dx,dy);
      if (!length) continue;
      const x=dx/length, y=dy/length;
      for(;next<length;next+=30*scale){
        const cx=a.x+next*x,cy=a.y+next*y,w=3.2*scale;
        c.moveTo(cx-w*(x*.65-y),cy-w*(y*.65+x));
        c.lineTo(cx+w*x*.42,cy+w*y*.42);
        c.lineTo(cx-w*(x*.65+y),cy-w*(y*.65-x));
      }
      next-=length;
    }
    c.stroke();c.restore();
  }

  // 已能通行的近道用浅色虚线标识，当前目标始终覆盖一条连续的金色导航带。
  function route(c, view) {
    if (view.shortcut) {
      c.save();
      c.beginPath();
      for (const line of lines) {
        if (!line.alley) continue;
        c.moveTo(line.points[0].x,line.points[0].y);
        for (const p of line.points) c.lineTo(p.x,p.y);
      }
      c.lineWidth = 3;
      c.strokeStyle = '#fff5b1';
      c.setLineDash([4,11]);
      c.stroke();
      c.restore();
    }
    guideLine(c,view.path||[],view.motion?view.time:0);
  }

  // 精灵中心就是碰撞中心。角色脚底投影和轻微路面颠簸不改变实际位置。
  function sprite(c, sprites, actor, player, dark, bounce) {
    const x = Math.round(actor.x), y = Math.round(actor.y);
    const {row,dir} = actor;
    // 斜路只旋转汽车；行人和骑手保持直立，避免身体随着道路一同歪斜。
    const angled = (row === 2 || row === 3) && actor.tx && actor.ty;
    if (angled) {
      c.save();
      c.translate(x,y);
      c.rotate(Math.atan2(actor.ty,actor.tx) - dir*Math.PI/2);
      c.translate(-x,-y);
    }
    const wide = dir % 2 === 0;
    const radius = row >= 4 ? 5 : wide ? 17 : 10;
    const dy = row >= 4 ? 10 : row < 2 ? 16 : wide ? 10 : 16;
    box(c,x-radius,y+dy-2,radius*2,4,'#14193366');
    if (player) {
      box(c,x-10,y+18,21,2,'#ffbf27');
      box(c,x-6,y+20,13,1,white);
    }
    if (actor.id) {
      // 微信不支持所有画布滤镜，直接使用着色好的三套骑手图集。
      const jacket=actor.id==='red'?0:actor.id==='green'?48:96;
      c.drawImage(images.rivals,dir*48,jacket,48,48,x-24,y-24,48,48);
    } else {
      c.drawImage(sprites,dir*48,row*48,48,48,x-24,y-24-bounce,48,48);
    }
    if (dark && row < 4) {
      const a = x + [20,0,-20,0][dir], b = y + [0,20,0,-20][dir];
      box(c,a-4,b-4,8,8,'#ffef9950');
      box(c,a-1,b-1,3,3,white);
    }
    if (angled) c.restore();
  }

  // 暴雨有更密的斜雨线和溅起的水花。关闭动画后保持静止，避免闪烁。
  function drizzle(c, width, height, time, storm) {
    const count = Math.ceil(width*height/(storm?900:2050));
    for (let i=1; i<=count; i++) {
      const x = wrap(i*171.1 - time*(storm?125:40),width);
      const y = wrap(i*69.7 + time*(storm?285:185),height);
      box(c,x,y,1,3,'#cfecffa8');
      box(c,x-1,y+3,1,3,'#cfecff7a');
      if (!storm) continue;
      box(c,x-2,y+6,1,3,'#cfecff63');
      if (i%6===0) {
        const px=wrap(101*i,width),py=wrap(77*i,height);
        const radius=1+Math.floor(wrap(time*12+i,5));
        box(c,px-radius,py,radius*2,1,'#a4dcff91');
        box(c,px+radius,py-1,1,1,white);
        box(c,px-radius-1,py-1,1,1,white);
      }
    }
  }

  // 西风扬起叶子和水平风线，直观看出顺逆方向。
  function gusts(c,width,height,time) {
    const count=Math.ceil(width*height/7300);
    for(let i=0;i<count;i++) {
      const x=wrap(i*239+time*(90+i%4*48),width);
      const y=wrap(i*79+7*Math.sin(time*5+i),height);
      box(c,x,y,18+i%5*3,1,'#ffffff85');
      box(c,x-4,y+2,12,1,'#ffffff5e');
      if(i%2===0) {
        box(c,x+26,y,6,3,ink);
        box(c,x+27,y-1,5,3,i%4?gold:'#b7ed68');
        box(c,x+31,y-2,2,1,white);
      }
    }
  }

  // 先画车位再画车辆；车位随当前任务对准店门或换电柜，能实际操作时才变绿。
  function landing(c, target, arrived, time) {
    const {x,y}=target;
    const color=arrived?'#64ffc4':gold;
    const span=arrived?31:33+Math.round(3*Math.sin(time*5));
    box(c,x-span,y-16,2*span,32,arrived?'#42ffbf3b':'#ffcf392b');
    for(const side of [-1,1]) {
      for(const edge of [-1,1]) {
        const u=x+side*span,v=y+edge*16;
        const dx=u-(side>0?12:1),dy=v-(edge>0?8:1);
        box(c,dx-1,v-2,16,5,ink);
        box(c,u-2,dy-1,5,12,ink);
        box(c,dx,v-1,14,3,color);
        box(c,u-1,dy,3,10,color);
        box(c,u-1,v-1,3,3,white);
      }
    }
  }

  // 名牌同时给出动作与地点，靠近时主动抬高避让骑手；停在范围内用绿色可操作标记。
  function destination(c, target, label, time, rider, arrived, charge) {
    const {x,y} = target;
    const pulse=Math.round(Math.sin(time*4)*3);
    const color=arrived?'#64ffc4':gold;
    c.font = '12px '+font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const size = Math.max(18,Math.ceil(c.measureText(label).width/2)+5);
    // 换电时顶部任务牌已有店名，柜顶只画短箭头，避免重复名牌挤进低电警告或盖住机器。
    const base=y-(charge ? cabinetHeight+17 : 39);
    // 从北往南驶近时还要避开骑手头盔。
    const avoid=Math.abs(rider.x-x)<size+25 && Math.abs(rider.y-y)<91;
    const b=Math.round(avoid ? Math.min(base,rider.y-40) : base)+pulse;
    if (!charge) {
      box(c,x-size-2,b-21,size*2+4,21,ink);
      box(c,x-size,b-19,size*2,17,color);
      box(c,x-size,b-19,size*2,2,white);
      c.fillStyle = ink;
      c.fillText(label,x,b-10);
    }
    for (let i=0; i<6; i++) {
      box(c,x-7+i,b+i*2-2,15-2*i,3,ink);
      if (i<5) box(c,x-5+i,b+i*2-3,11-2*i,2,color);
    }
  }

  // 海岛底图和精灵加载后，以骑手为中心绘制可见区域，摄像机坐标与地图点选保持一致。
  function draw(c, run, view) {
    const island = images.island;
    const sprites = images.traffic;
    if (!island?.width || !sprites?.width) return;
    const { width, height } = c.canvas;
    const left = -Math.round(width/2-run.x), top = -Math.round(height/2-run.y);
    const right = left + width, bottom = top + height;
    const time = view.motion ? view.time : 0;
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(-left,-top);
    if (left < 0 || top < 0 || right > W || bottom > H) {
      sea(c,left,top,right,bottom,time);
    }
    c.drawImage(island,0,0);
    const sky=weather(run);
    const storm=sky==='暴雨', wet=storm || sky==='雨天';
    if (!wet && run.minute<1110) gulls(c,time);
    // 只绘制相机内的近道。骑入地下后压暗地表，灯带在暗处指明两端出口。
    const inTunnel=run.y>309 && run.y<503 && routes.alleyName(run)===tunnel.name;
    if (right>751 && left<883 && bottom>508 && top<692) pier(c);
    const dark = daylight(c,run.minute,wet,left,top,width,height);
    if(storm) box(c,left,top,width,height,'#19265a46');
    shops(c,run.minute,time,dark);
    parked(c,run.minute);
    cabinets(c,run,time,dark,view.charge ? view.target : null);
    if(inTunnel) box(c,left,top,width,height,'#09162cbc');
    if (right>859 && left<931 && bottom>310 && top<505) underpass(c,inTunnel);
    if (right>750 && left<960 && bottom>300 && top<705) alleySigns(c,view.shortcut);
    const { actors,greenX } = traffic(run.minute);
    signals(c,run,greenX,left,top,right,bottom);
    route(c,view);
    // 障碍物铺在脚下，经过时不会挡住玩家和行人。
    riding.drawRoad?.(c,run,time);
    // 同一编号有店门和柜前两个目的地。取送走店门判定，专程换电才跟随机器。
    const target = view.charge ? dispatch.cabinet(view.target) : places[view.target];
    const arrived = target && (view.charge ? dispatch.nearCabinet(run,view.target) : dispatch.nearby(run,view.target));
    if (target) landing(c,target,arrived,time);
    for (const actor of actors) {
      if (actor.x<left-26 || actor.x>right+26 || actor.y<top-26 || actor.y>bottom+26) continue;
      sprite(c,sprites,actor,false,dark||storm,actor.row>=4 ? Math.floor(time*5)%2 : 0);
    }
    sprite(c,sprites,{ x:run.x, y:run.y, dir:run.dir, row:run.bike?1:0 },
      true,dark||storm||inTunnel,view.moving ? Math.floor(time*8)%2 : 0);
    // 路上有其他骑手，金色三角只跟随玩家。即将抵达时让位给目的地名牌。
    const near = target && Math.abs(target.x-run.x) < 86 && Math.abs(target.y-run.y) < 91;
    if (!near) {
      const y = run.y - 32 + Math.round(Math.sin(time*5));
      for (let i=0; i<7; i++) box(c,run.x-6+i,y+i,13-i*2,3,ink);
      for (let i=0; i<5; i++) box(c,run.x-4+i,y+i+1,9-i*2,1,i ? gold : white);
    }
    if (target) {
      const site=dispatch.title(view.target);
      const label=view.label && view.label!==site ? view.label+' · '+site : site;
      destination(c,target,label,time,run,arrived,view.charge);
    }
    c.restore();
    if (!inTunnel && (wet || sky==='逆风')) {
      c.save();
      if(wet) drizzle(c,width,height,time,storm);
      else gusts(c,width,height,time);
      c.restore();
    }
  }
  return { draw, traffic, weather, mapAlleys, guideLine, pickCabinet };
})();

// src/night.js
// 第一章的夜晚：所有状态和日间共用同一份存档；切换面板、查看图鉴不消耗游戏时间。
const nightGame = (() => {
  'use strict';

  // 物品与技能的数组下标也是白天使用的编号。新增项目只追加，避免已有存档错位。
  const tools = [
    ['Hello World', '解锁「我的系统」，接单前可看出餐时间'],
    ['智能导航', '自动走未探索的近道，施工时择快绕行'],
    ['多线程处理', '同时接单上限从 2 单提升到 3 单'],
    ['Redis 缓存', '记住送过的小区入口和楼栋'],
    ['大数据分析', '提前看见订单高峰的热门街区'],
    ['异常处理', '每天首次超时免扣配送费'],
    ['AI 智能调度', '推荐更赚钱的订单组合'],
    ['自动化脚本', '同一路线送完两次，就能点「自动送」'],
    ['OCR 识别', '取餐架上自动标出自己的餐号'],
    ['出餐预测', '接单前看准确出餐时间，少在店里干等'],
    ['红灯预测', '靠近路口时提示最佳通行时机'],
    ['AI 自动回复', '托管简单消息，重要的决定还是你来做']
  ];
  // 技能按使用顺序推荐；编号沿用旧档。抢先版故障只停用智能选路或自动答复，基础黄线始终可用。
  const skillOrder = [0,1,8,10,11,2,3,9,4,5,6,7];
  const previewTools = [1, 11];
  // 导航回归测试：每条路依次为米数、路况；有桥可通行，无桥的水面和施工路段禁止通行。
  const routeCases = [
    [[260,'大桥'],[120,'海面'],[350,'沿岸']],
    [[200,'施工'],[240,'隧道'],[320,'大桥']],
    [[190,'海面'],[220,'施工'],[280,'小巷']]
  ];
  // 回复回放仅使用虚构的本地测试单，不会更改正在配送的订单。
  const replyCases = [
    ['顾客：麻烦到门口放下，不要敲门。', ['好的，放门口后发消息','我会一直按门铃','帮您换成大杯'], 0],
    ['商家：后厨忙，再等十分钟。', ['已送达，请查收','请帮我催一下，谢谢','收到，现在就关机'], 1],
    ['顾客：地址填错，改到隔壁岛吧。', ['直接确认送达','自动答应所有要求','先请骑手确认改址'], 2]
  ];
  const gear = [
    ['极速电动车', '升级租用车型，提速三分之一，仍按天付租', 128],
    ['恒温外卖箱', '换下普通外卖箱，打翻奶茶免扣钱', 40],
    ['高性能手机', '换掉老旧手机，订单池从 4 单增至 6 单', 80],
    ['专业骑行套装', '换掉普通雨衣，下雨骑车不打滑', 36],
    ['高性能开发工作站', '替换老旧笔记本，开发少用 30 分钟', 160]
  ];
  const furniture = [
    ['翻新出租屋', '添置软装，醒来时精神多恢复 10 点', 95],
    ['电脑桌', '终于坐得直了，开发少用 10 分钟', 35],
    ['电竞椅', '护住老腰，睡醒多恢复 10 点体力', 65],
    ['显示器', '告别小屏，开发少用 15 分钟', 78],
    ['领养橘猫', '备齐猫粮和猫砂，每晚精神多恢复 15 点', 30]
  ];
  const medals = [
    ['降本增效', '失业第一天就赚到钱'],
    ['熟悉的需求', '同一位顾客连续三次改址'],
    ['线上事故', '第一次打翻奶茶'],
    ['需求变更', '送到门口时顾客取消订单'],
    ['全栈工程师', '既能送外卖，又能修电脑'],
    ['遥遥领先', '骑自行车超过电动车'],
    ['此处不留爷', '给前老板送餐，获得五星好评'],
    ['我又开始加班了', '凌晨三点还在写配送系统']
  ];
  // 结局可在本月内解锁多张，月底亲自选一张作为去向。只有主动回老家会提前结束。
  const routes = [
    ['单王', '一个月送完一千单。像素湾的大街小巷，已经变成了你的肌肉记忆。'],
    ['重返大厂', '面试官问这段空窗期做了什么。你打开地图，给他讲了讲真实世界的路径规划。'],
    ['创业成功', '第一位用户是隔壁站的骑手。他说你写的系统，比平台的顺手。'],
    ['骑手站长', '你把大家拉进工作群。第一条群公告：下雨天，慢一点。'],
    ['人生重启', '曾经每天来取餐的那条街，多了一家挂着你名字的小店。'],
    ['梦回工位', '平台收到了你的复现步骤，连夜发来入职邀请。明天开始，你负责修这个 BUG。'],
    ['回家躺平', '你把头盔装进纸箱，买了张回家的车票。这次，先好好睡一觉。']
  ];
  // 刷题和面试都要求答题，做错后允许重试，答过的练习不会在同一夜重复计数。
  const questions = [
    ['两个顾客都催单，如何按接单顺序处理？', ['栈，后进先出', '队列，先进先出'], 1],
    ['同一条订单通知来了两次，如何防止发两份钱？', ['按订单号只结算一次', '把付款按钮藏起来'], 0],
    ['道路长短不一，怎么找总路程最短的路线？', ['只选路口最少的', '按路段长度计算最短路径'], 1],
    ['骑手送完了餐，网络突然断开，怎样避免漏单？', ['写入本地待办，联网后按单号重试', '清空本地记录，等顾客再下一单'], 0]
  ];
  const cutoff = 27 * 60;
  const money = n => '¥' + n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  const pad = n => String(n).padStart(2, '0');

  // 电脑、餐箱、出租屋、路牌、奖杯和结局手册，用 16 格原创像素图标区分入口。
  const stamps = [
    '<path fill="#87bdd6" d="M1 2h14v10H1zM0 13h16v2H0z"/><path fill="#15273f" d="M2 3h12v8H2z"/><path fill="#84f3d1" d="M4 5h2v1h1v2H6v1H4V8h1V6H4zM8 8h4v1H8z"/>',
    '<path fill="#cca071" d="M5 1h6v3H9V3H7v1H5z"/><path fill="#ffbd45" d="M1 4h14v11H1z"/><path fill="#fff2ae" d="M1 4h14v2H1z"/><path fill="#ab482b" d="M1 8h14v1H1zM2 13h12v2H2z"/><path fill="#fffddd" d="M6 7h4v4H6z"/>',
    '<path fill="#efafa0" d="M2 7h12v8H2z"/><path fill="#fe775e" d="M7 1h2v1h1v1h1v1h1v1h1v1h1v1h2v2h-3V8h-2V7h-1V6H9V5H7v1H6v1H5v1H3v1H0V7h2V6h1V5h1V4h1V3h1V2h1z"/><path fill="#644465" d="M7 10h3v5H7z"/><path fill="#fff5a4" d="M3 10h2v2H3zm8 0h2v2h-2z"/>',
    '<path fill="#ffd999" d="M7 1h2v14H7zM5 14h6v1H5z"/><path fill="#69ddd1" d="M2 2h11v1h1v1h1v1h-1v1h-1v1H2z"/><path fill="#f38284" d="M14 8H3v1H2v1H1v1h1v1h1v1h11z"/><path fill="#fff9ca" d="M4 4h6v1H4zm2 6h6v1H6z"/>',
    '<path fill="#ffc749" d="M3 2h10v6h-1v1h-2v1H9v3H7v-3H6V9H4V8H3zM0 3h3v1H1v2h2v2H1V7H0zm13 0h3v4h-1v1h-2V6h2V4h-2zM4 13h8v2H4z"/><path fill="#ffffae" d="M3 2h10v1H3zm2 2h2v3H5z"/><path fill="#ed8138" d="M10 4h2v4h-2zm-4 5h4v1H6zm-2 5h8v1H4z"/>',
    '<path fill="#da8485" d="M0 3h16v11H0zM6 14h4v1H6z"/><path fill="#fff0bd" d="M1 2h6v1h2V2h6v10H9v1H7v-1H1z"/><path fill="#c68872" d="M7 3h2v10H7zM2 5h4v1H2zm0 3h4v1H2z"/><path fill="#f86f57" d="M10 2h3v7h-1V8h-1v1h-1z"/>'
  ];

  // 每晚选两份配菜。鸡蛋和牛肉更补体力，蔬菜更便宜，番茄更提神。
  const toppings = [
    {name:'番茄', cost:1, hunger:12, energy:2, mood:14},
    {name:'鸡蛋', cost:2, hunger:16, energy:15, mood:2},
    {name:'青菜', cost:0, hunger:12, energy:6, mood:5},
    {name:'牛肉', cost:4, hunger:25, energy:22, mood:0}
  ];
  const flames = [1, 2, 4];
  const heat = pot => pot.turns.reduce((n, value) => n + value, 0);
  // 每份菜单都要能靠三次加热精准命中，青菜牛肉面需要连续三次大火。
  const goal = pair => pair[0] === 2 ? 12 : 4 + pair[0] * 2 + pair[1];

  // 没有掌握火候也能带走一份便当，只是少一些加成。名字与效果由食材和火候共同决定。
  function meal(pot) {
    const [a, b] = pot.pair.map(i => toppings[i]);
    const grade = Math.min(2, Math.abs(heat(pot) - goal(pot.pair)));
    const bonus = [12, 5, 0][grade];
    return {
      day:pot.day+1, name:a.name+b.name+'面',
      hunger:20+a.hunger+b.hunger+bonus, energy:a.energy+b.energy+bonus, mood:a.mood+b.mood+bonus
    };
  }

  // 小锅和成品共用 144×84 像素画布。只在火候或界面变化时重绘，不额外运行计时器。
  function noodleArt(parent, pot) {
    const cooked = pot.turns.length === 3;
    const power = heat(pot);
    const delta = power - goal(pot.pair);
    const pan = document.createElement('section');
    pan.className = 'n-art';
    const canvas = document.createElement('canvas');
    canvas.width = 144;
    canvas.height = 84;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label', (cooked ? '刚出锅的' : '锅中正在煮的') + meal(pot).name);
    pan.append(canvas);
    parent.append(pan);
    const ctx = canvas.getContext('2d');
    const ink = '#10152d', cream = '#fff1bc';
    const box = (x,y,w,h,color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,w,h);
    };
    // 沿整数网格逐行扫椭圆，让陶碗和汤面放大后保留清楚的阶梯边缘。
    function oval(cx,cy,rx,ry,color) {
      for (let y=-ry;y<=ry;y++) {
        const half = Math.round(rx*Math.sqrt(1-(y/(ry+.3))**2));
        box(cx-half,cy+y,2*half+1,1,color);
      }
    }
    function line(x,y,toX,toY,color,width=1) {
      const n = Math.max(Math.abs(toX-x),Math.abs(toY-y),1);
      for (let i=0;i<=n;i++) {
        box(x+Math.round((toX-x)*i/n),y+Math.round((toY-y)*i/n),width,width,color);
      }
    }
    oval(72,75,48,5,'#141831');
    if (cooked) {
      // 青花瓷碗的底足、背光、釉面和腰线，筷子从右上方插入面汤。
      oval(72,71,20,5,ink);
      oval(72,70,17,4,'#8eb5d0');
      for (let y=0;y<=35;y++) {
        const w = 44 - Math.round(27*(y/35)**2);
        box(72-w,36+y,w*2+1,1,ink);
        if (y > 33) continue;
        const stripe = y === 17 || (y >= 20 && y <= 22);
        box(74-w,36+y,w*2-3,1,stripe ? '#314f96' : '#7299c1');
        box(77-w,36+y,w*2-14,1,stripe ? '#4478b4' : '#b8ddee');
        box(82-w,36+y,w*2-25,1,stripe ? '#5798cd' : '#fff3cf');
      }
      for (const x of [54,63,72,81,90]) {
        oval(x,62,2,2,'#4485ac');
        box(x,61,1,2,cream);
      }
      for (const x of [117,128]) {
        line(x,2,x-34,35,ink,4);
        line(x+1,3,x-33,35,'#e67a4f',2);
        line(x+1,3,x-31,34,'#ffce83');
        line(x-3,6,x-6,9,'#af393e',2);
      }
    } else {
      // 炉盘和明火随总火力变化，贴近目标时火焰更旺，超过目标转为赤红色。
      oval(72,72,37,6,ink);
      oval(72,70,34,5,'#455681');
      box(45,72,54,2,'#6f83a8');
      const flame = delta > 0 ? '#f74738' : power ? '#ff892e' : '#4489ed';
      for (let x=42;x<=102;x+=6) {
        const h = 4 + Math.min(power,7) + x%5;
        for (let j=0;j<h;j++) {
          const half = Math.round(3*(1-j/h));
          box(x-half,70-j,2*half+1,1,flame);
          if (j < h/2) box(x-1,70-j,3,1,power ? '#ffec68' : '#76eaf2');
        }
      }
      for (let y=0;y<30;y++) {
        const w = 41 - Math.round(9*(y/29)**5);
        box(72-w,36+y,w*2+1,1,ink);
        if (y >= 28) continue;
        box(74-w,36+y,w*2-3,1,'#9c3c43');
        box(76-w,36+y,w*2-12,1,'#e85b40');
        box(79-w,36+y,w*2-23,1,'#ff8149');
      }
      box(45,48,4,11,'#ffb964');
      box(51,52,2,5,'#ffc173');
      for (const x of [14,102]) {
        box(x,40,29,10,ink);
        box(x+2,40,25,7,'#37446c');
        box(x+4,40,20,2,'#7187a5');
        box(x===14 ? 35 : 104,42,5,5,'#ffbb63');
      }
    }
    // 每根面条都用一圈暗金色汤汁托住。只有过火时汤色才变深。
    oval(72,35,45,15,ink);
    oval(72,35,43,13,cooked ? '#b3d9ea' : '#8192ab');
    oval(72,34,43,12,'#fff0be');
    oval(72,34,40,11,'#824033');
    oval(72,35,39,10,delta>0 ? '#ab4931' : '#eb7b32');
    for (let y=28;y<=42;y+=3) {
      const span = y === 28 || y === 40 ? 25 : 32;
      for (let x=72-span;x<=72+span;x++) {
        const wave = Math.round(Math.sin((x+y*3)*.43));
        box(x,y+wave,1,2,'#ffcf61');
        box(x,y+wave,1,1,'#fff3a0');
      }
    }

    // 每份配菜各占半边。番茄籽、溏心蛋黄、菜叶和牛肉纹理用对应的食材编号切换。
    pot.pair.forEach((id,i) => {
      const x=i ? 89 : 55, y=i ? 32 : 31;
      if (id === 0) {
        for (const offset of [-5,5]) {
          const cx=x+offset, cy=y+offset;
          oval(cx,cy,10,6,'#aa3238');
          oval(cx,cy-1,9,5,'#ff5441');
          oval(cx,cy-1,6,3,'#d53632');
          box(cx-5,cy-2,2,2,'#ffca55');
          box(cx,cy,2,2,'#ffca55');
          box(cx+3,cy-3,2,2,'#ffca55');
          box(cx-5,cy-5,7,1,'#ffad72');
        }
      } else if (id === 1) {
        oval(x,y,14,9,'#db8f51');
        oval(x,y-2,14,9,'#ffffd9');
        oval(x+1,y-1,8,6,'#ff8619');
        oval(x,y-2,7,5,'#ffbf1e');
        box(x-4,y-5,5,2,cream);
      } else if (id === 2) {
        for (const dx of [-8,0,8]) {
          oval(x+dx,y-4,6,6,'#22785e');
          oval(x+dx-1,y-6,5,4,'#76bd43');
          line(x+dx,y-5,x,y+6,'#b6eb63',2);
          line(x+dx,y-2,x,y+7,cream);
        }
      } else {
        for (let j=0;j<3;j++) {
          const bx=x-9+j*4, by=y-10+j*6;
          line(bx,by,bx+13,by-2,'#803036',7);
          line(bx,by,bx+14,by-2,'#ce6851',5);
          line(bx,by+2,bx+12,by,'#ffb47b',2);
          box(bx+7,by,1,3,'#f8dd9a');
        }
      }
    });
    for (const [x,y] of [[47,39],[63,35],[70,27],[71,40],[78,37],[93,40],[103,34]]) {
      box(x,y,3,2,'#368654');
      box(x,y,2,1,'#a6ed65');
    }

    // 添火后冒泡、升起蒸汽。完美出锅时碗边闪光，欠火和过火只保留蒸汽。
    if (!cooked) {
      for (let i=0;i<power;i++) {
        const x=35+i*17%71, y=24-i*7%13;
        oval(x,y,2,2,'#f98c52');
        box(x-1,y-1,2,1,cream);
      }
    } else if (delta === 0) {
      for (const [x,y] of [[17,28],[31,14],[119,56],[127,44]]) {
        box(x-4,y,9,1,'#ffbd4f');
        box(x,y-5,1,11,'#ffe676');
        box(x-1,y-1,3,3,cream);
      }
    }
    for (let i=0;i<(cooked ? 3 : 1+Math.min(power,3));i++) {
      for (let j=0;j<12;j++) {
        const x=70+[0,-14,15,25][i]+Math.round(2*Math.sin(j*.6));
        box(x,17-j-i%2*4,2,1,delta>0 ? '#ac8493' : j>6 ? '#8c93b5' : '#d4d5df');
      }
    }
  }

  // 维修委托按天轮换。路径只定义一组可行解，最终是否成功由真实连通关系决定。
  const repairs = [
    ['奶茶店的小票机', [0,1,4,7,8,5,2]],
    ['小区的门禁', [6,3,0,1,4,5,8]],
    ['早餐摊的叫号铃', [3,4,1,2,5,8]],
    ['猫咖的饮水机', [6,7,4,3,0,1,2]]
  ];

  // 位值 1、2、4、8 依次表示朝上、右、下、左的接头，顺时针旋转一次相当于左移一位。
  function circuit(day, angles) {
    const [name, path] = repairs[(day-1) % repairs.length];
    const start = path[0], end = path[path.length-1];
    const direction = delta => ({'-3':1, '1':2, '3':4, '-1':8})[delta];
    const links = [3,10,5,9,6,12,10,3,9];
    path.forEach((cell, i) => {
      const from = cell === start ? 8 : direction(path[i-1] - cell);
      const to = cell === end ? 2 : direction(path[i+1] - cell);
      links[cell] = from | to;
    });
    angles.forEach((turns, i) => {
      links[i] = ((links[i] << turns) | (links[i] >> (4-turns))) & 15;
    });

    // 每块只有两个接头，沿电源一格格向前走，断路、绕回或越界时停止。
    const lit = new Set();
    let cell = start, entry = 8, done = false;
    while ((links[cell] & entry) && !lit.has(cell)) {
      lit.add(cell);
      const out = links[cell] ^ entry;
      if (cell === end && out === 2) {
        done = true;
        break;
      }
      if ((cell%3 === 0 && out === 8) || (cell%3 === 2 && out === 2)) break;
      cell += {1:-3, 2:1, 4:3, 8:-1}[out];
      entry = {1:4, 2:8, 4:1, 8:2}[out];
    }
    return {name, start, end, lit, done, links};
  }

  // 旧档没有这些字段。只接受本月合法的材料、火力、接头及一次性选择，次日便当也要能追溯到这锅面。
  function activitiesValid(e, day) {
    const dated = item => item && Number.isInteger(item.day) && item.day >= 1 && item.day <= day;
    const pot = e.pot;
    if (pot != null && !(dated(pot) && Array.isArray(pot.pair) && pot.pair.length === 2
        && pot.pair.every(i => Number.isInteger(i) && !!toppings[i]) && pot.pair[0] < pot.pair[1]
        && Array.isArray(pot.turns) && pot.turns.length <= 3 && pot.turns.every(v => flames.includes(v)))) return false;
    if (e.lunch != null && (!pot || pot.turns.length !== 3 ||
        !Object.entries(meal(pot)).every(([key,value]) => e.lunch[key] === value))) return false;
    if (e.wires != null && !(dated(e.wires) && Array.isArray(e.wires.angles) && e.wires.angles.length === 9
        && e.wires.angles.every(n => Number.isInteger(n) && n >= 0 && n <= 3))) return false;
    return [e.window, e.cat].every(v => v == null || (dated(v) && [0,1,2].includes(v.choice)));
  }

  // 新档的夜间进度。日期为 0 表示从未操作，final 为空表示本章还在进行。
  // devBug 为空表示无故障，否则指向出错技能。fixStage 记录已经通过的回归用例数。
  function initial() {
    return { devBug:null, evening: { codeDay: 0, hireDay: 0, practiceDay: 0, study: 0, final: '', fixStage:0,
      pot:null, lunch:null, wires:null, window:null, cat:null } };
  }

  // 开启前检查额外字段；无效日期、越界练习数和不存在的结局均按坏档处理。
  function valid(run) {
    const e = run?.evening;
    // 老存档没有故障字段。新档的待修编号必须已开发，修复成功后不再保留进度。
    if (run?.devBug != null && (!previewTools.includes(run.devBug) || !run.skills.includes(run.devBug))) return false;
    if (e?.fixStage != null && ![0,1,2].includes(e.fixStage)) return false;
    if (e?.fixStage && run.devBug == null) return false;
    return !!e && activitiesValid(e, run.day) && ['codeDay','hireDay','practiceDay'].every(k =>
      Number.isInteger(e[k]) && e[k] >= 0 && e[k] <= run.day)
      && Number.isInteger(e.study) && e.study >= 0 && e.study <= 3
      && (e.final === '' || (e.final === '月报' && run.day === 30)
          || (routes.some(([name]) => name === e.final) && run.endings.includes(e.final)));
  }

  // 以基础出租屋为底，按固定顺序叠加玩家已购买的透明帧，购买的先后顺序不改变遮挡关系。
  function paintRoom(canvas, owned) {
    const image = images.room;
    const ctx = canvas.getContext('2d');
    function draw() {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, 0, 0, 320, 180, 0, 0, 320, 180);
      furniture.forEach((_, i) => {
        if (owned.includes(i)) ctx.drawImage(image, 0, (i+1)*180, 320, 180, 0, 0, 320, 180);
      });
    }
    draw();
  }

  // 进入夜间或恢复夜间存档。run 由主游戏持有，api 负责保存、跨日、解锁成就和回标题。
  function open(run, api) {
    const root = document.getElementById('night');
    // 旧档仍付原月租，新档只收尚未预付的尾款。交租、开店和回家条件使用同一笔应付额。
    const rent=run.housing;
    const e = run.evening;
    const tonight = item => item?.day === run.day;
    // 选菜阶段只暂存选择；付费开火之后厨房和电路均随每一步保存。
    let selected = [];
    const hasRoom = id => run.room.includes(id);
    const learned = id => run.skills.includes(id);
    const unlocked = id => run.endings.includes(routes[id][0]);
    const canRetire = () => run.cash < 60 || (run.day >= run.rentDay-1 && run.cash < rent);
    const shopPrice = 1000;

    // 早收工先吃饭到晚上八点；实际已过午夜则保留日间时间。当天次数用日期判定，读档不能重置。
    run.minute = Math.min(cutoff, Math.max(1200, Math.floor(run.minute)));
    // 每晚重建房间，避免旧按钮重复响应。
    makeNight(root);
    const part = selector => root.querySelector(selector);
    const list = part('.n-list');
    const foot = part('.n-foot');
    const back = part('.n-heading button');
    const info = part('.n-info');
    const canvas = part('canvas');
    paintRoom(canvas, run.room);
    let page;
    // 首页是固定六宫格。首次选中电脑，返回时回到刚才打开的入口。
    let homeIndex = 0;

    // 数值和文案一律用 textContent，避免本地存档中的字符串被当作页面标记。
    function label(parent, tag, text) {
      const child = document.createElement(tag);
      child.textContent = text;
      parent.append(child);
      return child;
    }

    // 面板共用同一种操作行。没有回调表示条件未满足，仍显示原因。
    function action(name, detail, badge, fn, primary = false) {
      const button = label(primary ? foot : list, 'button', '');
      if (primary) button.className = 'key gold';
      const text = label(button, 'span', name);
      if (detail) label(text, 'small', detail);
      if (badge) label(button, 'b', badge);
      button.disabled = !fn;
      button.onclick = () => {
        if (button.disabled || !button.isConnected || root.hidden) return;
        api.play('move');
        fn();
      };
      return button;
    }

    // 夜间每次打开面板都刷新左侧数据；到期前明确提示房租，避免误花掉租金。
    function status() {
      const place = page === home && run.catFollowed === run.day ? '小橘跟你回家了！' : '出租屋';
      part('.n-ticker span').textContent = '第 ' + pad(run.day) + ' 天 · ' + place;
      part('time').textContent = (run.minute >= 1440 ? '凌晨 ' : '') +
        pad(Math.floor(run.minute/60)%24) + ':' + pad(run.minute%60);
      part('.n-wallet b').textContent = '余额 ' + money(run.cash);
      const days = run.rentDay - run.day-1;
      part('.n-wallet span').textContent = run.rentDay > 30 ? '本月房租已付' :
        (days > 0 ? days + ' 晚后交租 ' : days===0 ? '今晚交租 ' : '待补房租 ') + money(rent);
      const stats = part('.n-vitals');
      stats.replaceChildren();
      for (const [name, value] of [['电量',run.battery],['饱腹',run.hunger],['体力',run.energy],
        ['精神',run.mood],['评分',run.rating.toFixed(1)],['编程','Lv.' + run.level]]) {
        const group = label(stats, 'span', name);
        label(group, 'b', typeof value === 'number' ? Math.round(value) + '%' : value);
      }
    }

    // 切换栏目时回到开头，同页购物则保留浏览位置。反馈会留到下次操作，失败与成功分色。
    function show(next, message = '', warning = false) {
      const scroll = page === next ? list.scrollTop : 0;
      // 配菜、添火和接线每一步都要重建按钮，先记住对应格子的位置。
      const index = [...list.querySelectorAll('button')].indexOf(document.activeElement);
      if (page === home && index >= 0) homeIndex = index;
      const keepCell = page === next && (next === kitchen || next === repair);
      page = next;
      status();
      list.replaceChildren();
      foot.replaceChildren();
      back.hidden = page === home || page === finale;
      back.onclick = () => show(home);
      back.setAttribute('aria-label', '返回出租屋');
      part('.n-heading small').hidden = page !== home;
      root.classList.toggle('n-main', page === home);
      root.classList.toggle('n-game', page === kitchen || page === repair || page === debug);
      const [title, hint, suggested] = page();
      hotspots(suggested);
      part('.n-heading h2').textContent = title;
      info.className = 'n-info' + (message ? warning ? ' n-alert' : ' n-flash' : '');
      info.textContent = message || hint;
      // 首页快捷提示与房间内的同名物件联动。只打开详情，不代替玩家花钱、耗时或跨日。
      if (suggested) {
        info.replaceChildren();
        const guide = label(info, 'button', hint);
        guide.onclick = () => {
          api.play('move');
          show(suggested);
        };
      }
      list.scrollTop = scroll;
      // 仅在玩家确认时提交操作。购买后、交租或结束本月前先落在返回，防止误按。
      // 禁用项仍占原来的格子；不能先过滤再索引，否则重绘时会跳到旁边。
      const cell = keepCell && list.querySelectorAll('button')[index];
      const first = page === home ? list.children[homeIndex] : list.querySelector('button:enabled');
      const safe = page === landlord || page === retire || page === outcomes && run.day === 30 ||
        message && (page === equipment || page === decorate);
      let target = cell && !cell.disabled ? cell : first || back;
      if (safe) target = back;
      if (page === finale) target = foot.firstElementChild;
      target?.focus();
    }

    // 将可达的路线加入本月图鉴，尚未到月底时不强制中断跑单。
    function unlock(id) {
      if (!unlocked(id)) run.endings.push(routes[id][0]);
    }

    // 重要操作直接保存，睡觉跨日的整份存档则交给主游戏统一提交。
    function commit(message, next = page, warning = false) {
      api.save();
      api.play(warning ? 'back' : 'confirm');
      show(next, message, warning);
    }

    // 热点覆盖文字下方对应的物品，允许直接点击画面；结局已定则禁用所有房间操作。
    function hotspots(suggested) {
      const layer = part('.n-places');
      layer.replaceChildren();
      part('.n-keys').hidden = !!e.final;
      if (e.final) return;
      function spot(text, name, x, y, next, complete = false) {
        const btn = label(layer, 'button', '');
        // Q/E 仅切换房间物件的详情；付款、添火、睡觉等操作都在右侧单独确认。
        btn.dataset.menuTab = '';
        btn.setAttribute('aria-label', name);
        btn.style.left = x + '%';
        btn.style.top = y + '%';
        btn.classList.toggle('n-done', complete);
        btn.classList.toggle('n-next', next === suggested);
        btn.setAttribute('aria-pressed', String(page === next));
        label(btn, 'span', text);
        btn.onclick = () => {
          api.play('move');
          show(page === next ? home : next);
        };
      }
      spot('看海', '窗边看海', 17, 6, coast, tonight(e.window));
      spot('维修', '接维修委托', 47, 8, repair, tonight(e.wires) && circuit(run.day,e.wires.angles).done);
      if (run.devBug != null) {
        spot('修 Bug', '书桌修 Bug', 68, 29, debug);
        layer.lastChild.classList.add('n-alarm');
      }
      else spot('编程', '书桌编程', 68, 29, code, e.codeDay === run.day);
      spot('煮面', '灶台煮面', 88, 54, kitchen, tonight(e.pot) && e.pot.turns.length === 3);
      spot('休息', '床边查看明早状态', 10, 56, bed);
      if (hasRoom(4)) spot('撸猫', '摸摸橘猫', 29, 43, pet, tonight(e.cat));
      // 炉灶在桌子右下方；腾出的空地刚好放下单人电煮锅。
      layer.insertAdjacentHTML('beforeend',
        '<svg class="n-pot" aria-hidden="true" viewBox="0 0 24 17" shape-rendering="crispEdges">' +
        '<path fill="#121836" d="M3 5h18v2h3v3h-3v3h-2v3H5v-3H3v-3H0V7h3z"/>' +
        '<path fill="#ee7350" d="M4 7h16v5h-2v2H6v-2H4z"/><path fill="#ffbd71" d="M5 7h3v5H5z"/>' +
        '<path fill="#e1dbb9" d="M4 5h16v2H4z"/><path fill="#37263e" d="M6 5h12v1H6zM10 14h4v1h-4z"/>' +
        '<path fill="#ffd29b" d="M8 3h1V1h1v2H9v1H8zM14 3h1V0h1v3h-1v1h-1z"/></svg>');
    }

    // 配菜先预览，再确认扣钱；开火后不能换菜或重复购买。离开时尚未打包的面，回厨房接着煮。
    function kitchen() {
      if (tonight(e.pot)) {
        const pot = e.pot;
        noodleArt(list, pot);
        if (pot.turns.length === 3) {
          const box = meal(pot);
          const grade = Math.min(2, Math.abs(heat(pot) - goal(pot.pair)));
          label(list, 'p', box.name + ' · ' + ['火候正好！','味道不错',heat(pot) > goal(pot.pair) ? '面有点糊了' : '面有点硬'][grade]);
          label(list, 'div', '饱腹 +' + box.hunger + '　体力 +' + box.energy + '　精神 +' + box.mood);
          return ['出锅啦', run.day === 30 ? '最后一晚，好好吃顿饭。' : '已经装进饭盒，明天在背包里吃。'];
        }
        const target = goal(pot.pair);
        const n = heat(pot);
        const meter = label(list, 'section', '');
        meter.className = 'n-heat';
        label(meter, 'strong', '当前 ' + n + '  /  目标 ' + target);
        const track = label(meter, 'span', '');
        for (let i=1;i<=12;i++) {
          const block = label(track, 'i', '');
          if (i <= n) block.className = 'n-filled';
          if (i === target) block.classList.add('n-ideal');
        }
        const controls = label(list, 'section', '');
        controls.className = 'n-flames';
        flames.forEach((power, i) => {
          const btn = label(controls, 'button', ['小火','中火','大火'][i] + ' +' + power);
          btn.onclick = () => {
            // 快速连点时忽略上一轮已经离开面板的按钮，防止重复计算最后一次火力。
            if (!btn.isConnected || root.hidden || pot.turns.length >= 3) return;
            pot.turns.push(power);
            if (pot.turns.length === 3) {
              // 月末没有次日可配送，便当直接作为当晚的夜宵。
              const box = meal(pot);
              if (run.day < 30) e.lunch = box;
              else {
                run.hunger = Math.min(100, run.hunger+box.hunger);
                run.energy = Math.min(100, run.energy+box.energy);
                run.mood = Math.min(100, run.mood+box.mood);
              }
            }
            commit('');
          };
        });
        return ['调火候', '还剩 ' + (3-pot.turns.length) + ' 次添火，让火力总和接近金色格。'];
      }

      const two = selected.length === 2;
      const price = selected.reduce((sum,i) => sum + toppings[i].cost, 0);
      const choices = label(list, 'section', '');
      choices.className = 'n-food';
      toppings.forEach((ingredient, i) => {
        const picked = selected.includes(i);
        const button = label(choices, 'button', ingredient.name + ' · ' + money(ingredient.cost));
        button.setAttribute('aria-pressed', String(picked));
        label(button, 'small', ['精神 +14','体力 +15','饱腹 +12','体力 +22'][i]);
        button.onclick = () => {
          if (picked) selected = selected.filter(n => n !== i);
          else selected = [...selected.slice(-1), i];
          api.play('move');
          show(kitchen);
        };
      });
      const time = run.minute + 20 <= cutoff;
      const text = !time ? '太晚了，先休息' : !two ? '选两种配菜' :
        run.cash < price ? '余额不足' : '开火 · ' + money(price) + ' / 20 分钟';
      action(text, '', '', time && two && run.cash >= price ? () => {
        run.cash -= price;
        run.minute += 20;
        e.lunch = null;
        e.pot = { day:run.day, pair:selected.sort((a,b) => a-b), turns:[] };
        commit('');
      } : null, true);
      return ['小锅煮面', run.day === 30 ? '搭配两种食材，今晚吃顿好的。' : '选两种食材做明天的便当，每晚一份。'];
    }

    // 维修板显示一盏电源和一盏目标灯。转动任意接头后重新通电，自断路变成通路那一刻结账。
    function repair() {
      const started = tonight(e.wires);
      const angles = started ? e.wires.angles : Array.from({length:9}, (_,i) => (i*3 + run.day*2 + 1)%4);
      const board = circuit(run.day, angles);
      const minutes = started ? 1 : 20;
      const canTurn = !board.done && run.minute + minutes <= cutoff;
      const grid = label(list, 'section', '');
      grid.className = 'n-wires';
      grid.style.setProperty('--inlet', Math.floor(board.start/3));
      grid.style.setProperty('--outlet', Math.floor(board.end/3));
      grid.classList.toggle('n-live', board.done);
      board.links.forEach((mask, i) => {
        const button = label(grid, 'button', '');
        button.disabled = !canTurn;
        button.classList.toggle('n-on', board.lit.has(i));
        const channels = ['上','右','下','左'].filter((_, j) => mask & (1<<j));
        button.setAttribute('aria-label', '旋转接头 ' + (i+1) + '，' + channels.join('接'));
        for (let j=0;j<4;j++) {
          if (mask & (1<<j)) label(button, 'i', '').style.transform = 'rotate(' + j*90 + 'deg)';
        }
        button.onclick = () => {
          if (!button.isConnected || root.hidden || board.done) return;
          const coins = 18;
          run.minute += minutes;
          angles[i] = (angles[i]+1)%4;
          e.wires = {day:run.day, angles};
          if (circuit(run.day, angles).done) {
            run.cash += coins;
            run.earned += coins;
            run.today += coins;
            commit('修好了！委托费 ' + money(coins) + ' 已到账。');
          } else {
            api.play('move');
            api.save();
            show(repair);
          }
        };
      });
      return [board.name, board.done ? '今夜已结清 ¥18，明晚再来。' :
        !canTurn ? '来不及维修了，明晚再试。' : started ? '点接头旋转，让电通到灯。每次 1 分钟。' :
        '旋转接头，让电通到灯。首步 20 分钟，修好赚 ¥18。'];
    }

    // 选一处远景停留。同一天重看仍是上次的故事，不能重复恢复精神。
    function coast() {
      const scenes = [
        ['跨海大桥', '最后一班渡轮亮了灯。有人下班，有人刚刚出发。'],
        ['写字楼', '旧工位那扇窗还亮着。你把工作群的消息提醒关了。'],
        ['夜市', '烧烤摊老板正在练习翻串。隔着两条街都能听见笑声。']
      ];
      if (tonight(e.window)) {
        const [name, story] = scenes[e.window.choice];
        label(list, 'p', story);
        return [name, '吹了会儿海风，精神 +8。'];
      }
      const available = run.minute + 10 <= cutoff;
      scenes.forEach(([name], choice) => action(name, '', '眺望', available ? () => {
        e.window = {day:run.day, choice};
        run.minute += 10;
        run.mood = Math.min(100,run.mood+8);
        commit('');
      } : null));
      return ['窗边看海', available ? '今晚想看看哪儿？花 10 分钟，精神 +8。' : '夜深了，明晚再看。'];
    }

    // 橘猫每天想玩的方式不同，读对肢体语言能恢复更多精神。
    function pet() {
      const wish = (run.day-1)%3;
      const available = run.minute + 10 <= cutoff;
      if (tonight(e.cat)) {
        const right = e.cat.choice === wish;
        label(list, 'p', right ? '呼噜噜……小橘把脑袋贴在你手心，睡着了。' : '小橘打了个哈欠，蹭了蹭你就走了。');
        return ['橘猫的晚安', right ? '猜中了，精神 +15。' : '陪了它一会儿，精神 +5。'];
      }
      ['挠下巴','扔毛线球','梳梳毛'].forEach((name, choice) => {
        action(name, '', '试试', available ? () => {
          e.cat = {day:run.day, choice};
          run.minute += 10;
          run.mood = Math.min(100,run.mood+(choice === wish ? 15 : 5));
          commit('');
        } : null);
      });
      return ['陪小橘玩', available ? ['小橘朝你抬起了下巴。','小橘正盯着毛线篮。','它把小梳子推了过来。'][wish] +
        ' 陪它 10 分钟？' : '小橘已经睡着了。'];
    }

    // 床边先给出明天的状态预览，真正睡觉仍走统一的交租与月末选择。
    function bed() {
      const tomorrow = rest();
      if (run.day < 30) {
        label(list, 'div', '体力 ' + tomorrow.energy + '%　精神 ' + Math.round(tomorrow.mood) + '%');
        label(list, 'div', e.lunch?.day === run.day+1 ? '便当：' + e.lunch.name : '还没准备明天的便当。');
        // 先结房租，余额不足时次日直接改骑免费车，不会产生负债。
        const balance=run.cash-(run.day+1>=run.rentDay && run.cash>=rent ? rent : 0);
        label(list,'div',run.bike || balance<dispatch.terms.daily ? '明早骑免费自行车。' :
          '明早续租电动车 −'+money(dispatch.terms.daily));
      }
      action(run.day === 30 ? '翻开月报' : '准备关灯', '', '', closeDay, true);
      return ['床边', run.day === 30 ? '今天是最后一晚。' : '现在休息，明早 7 点起床。'];
    }

    function closeDay() {
      // 开火时已付过食材钱。临睡前把未完成的这锅面带回面板，不会重新扣费。
      if (tonight(e.pot) && e.pot.turns.length < 3) {
        show(kitchen, '锅还开着！再添 ' + (3-e.pot.turns.length) + ' 次火就能出锅。', true);
      } else if (run.day === 30) show(outcomes);
      else if (run.day + 1 >= run.rentDay) show(landlord);
      else sleep();
    }

    // 首页只给一条能马上执行的建议。已经付钱的锅先收尾，修复可跨夜，不与开发共用次数。
    function suggestion() {
      if (tonight(e.pot) && e.pot.turns.length < 3) return ['煮面 · 锅还开着，继续添火', kitchen];
      if (run.devBug != null && run.minute + 5 <= cutoff) return ['修 Bug · 恢复' + tools[run.devBug][0], debug];
      if (run.day === 30) return ['结局 · 选定本月去向', outcomes];
      if (run.devBug == null && skillOrder.some(canDevelop)) {
        return [learned(0) ? '编程 · 选一项新技能' : '编程 · 解锁出餐预测', code];
      }
      if (run.catFollowed === run.day && hasRoom(4) && !tonight(e.cat) && run.minute + 10 <= cutoff) {
        return ['撸猫 · 陪小橘玩，恢复精神', pet];
      }
      if (!tonight(e.pot) && run.minute + 20 <= cutoff && run.cash >= 1) return ['煮面 · 准备明天的便当', kitchen];
      return ['休息 · 查看明早状态', bed];
    }

    function home() {
      const [tip, next] = suggestion();
      const computer = action('打开电脑', '', run.devBug != null ? '待修 Bug' : 'Lv.' + run.level, () => show(code));
      if (next === code || next === debug) computer.classList.add('n-recommend');
      action('装备铺', '', run.gear.length + '/5', () => show(equipment));
      action('布置小屋', '', run.room.length + '/5', () => show(decorate));
      action('再就业计划', '', '刷题 ' + e.study + '/3', () => show(career));
      action('成就', '', run.achievements.length + '/8', () => show(awards));
      action('结局', '', run.endings.length + '/7', () => show(outcomes));
      // 图标仅使用上面的静态路径，玩家存档内容不参与标记拼接。
      [...list.children].forEach((button, i) => {
        button.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">' + stamps[i] + '</svg>');
      });
      const due = run.day + 1 >= run.rentDay;
      const sleepText = run.day === 30 ? '选择本月结局' : due ? '处理房租，准备睡觉' : '睡觉，迎接第 ' + (run.day+1) + ' 天';
      action(sleepText, '', '', closeDay, true);
      // 账单单独放在标题旁，不挤占下一步操作的位置。
      part('.n-heading small').textContent = run.delivered + ' 单 · 入账 ' + money(run.today) + ' · 车租 ' + money(dispatch.vehicleCost(run));
      return ['收工啦', tip, next];
    }

    // 设备减免稳定版开发工时，抢先版少跑半小时测试，最短仍要 5 分钟。
    const codeCost = () => 90 - (run.gear.includes(4) ? 30 : 0) - (hasRoom(1) ? 10 : 0) - (hasRoom(3) ? 15 : 0);
    const rushCost = () => Math.max(5,codeCost()-30);
    const canPreview = id => previewTools.includes(id) && run.devBug == null;
    // 推荐和技能页共用准入条件，避免只剩抢先版时误导玩家能直接发布稳定版。
    const canDevelop = id => !learned(id) && (id === 0 || learned(0)) && e.codeDay !== run.day
      && run.minute + (canPreview(id) ? rushCost() : codeCost()) <= cutoff;

    // 一晚只能发布一个版本；未修故障时仍可稳定开发其他技能，但不能覆盖原故障。
    function release(id, rush = false) {
      const cost = rush ? rushCost() : codeCost();
      if (!canDevelop(id) || run.minute + cost > cutoff || (rush && !canPreview(id))) return;
      e.codeDay = run.day;
      run.skills.push(id);
      run.level++;
      run.minute += cost;
      // 初学者第一晚就能解决等餐问题。旧档可单独补装，不会重复获得同一技能。
      if (id === 0 && !learned(9)) run.skills.push(9);
      const name = tools[id][0];
      if (rush && Math.random() < .5) {
        run.devBug = id;
        e.fixStage = 0;
      }
      if (run.minute === cutoff) api.achieve('我又开始加班了');
      // 发布后回到顶部，直接展示收益或故障处理入口，避免玩家再去列表底部找已上线技能。
      const failed = run.devBug === id;
      const message = failed ? name + (run.minute + 5 <= cutoff ? ' 出 Bug 了！点「修 Bug」回放 3 单。' : ' 出 Bug 了！时间不足，明晚再修。') :
        name + ' 上线 · Lv.' + run.level + '！' + tools[id][1] + '。';
      commit(message, code, failed);
      list.scrollTop = 0;
    }

    // 导航或回复可选稳定版与抢先版。先明示可能影响的功能，玩家可以无损退回。
    function build(id) {
      const stable = run.minute + codeCost() <= cutoff;
      action('测试后上线', stable ? '稳妥发布，不会出 Bug' : '剩余时间不足，明晚再测', codeCost() + ' 分钟', stable ? () => release(id) : null);
      action('跳过测试，抢先上线', id === 1 ? '50% 会停用智能选路，基础黄线仍可用' : '50% 会退回手动回复', rushCost() + ' 分钟', () => release(id,true));
      back.onclick = () => show(code);
      back.setAttribute('aria-label', '返回技能列表');
      return [tools[id][0], tools[id][1] + '。出错后可回电脑修复。'];
    }

    // 逐单复现问题：选择最短可行路线或合适回复。每次回放消耗 5 分钟，答错可重试。
    // 测试只改夜间进度，不增减正式订单。读档后继续当前一关，第三关通过才恢复技能。
    function debug() {
      if (run.devBug == null) return code();
      const id = run.devBug, stage = e.fixStage || 0;
      const ready = run.minute + 5 <= cutoff;
      const road = id === 1;
      const lanes = routeCases[stage];
      const [prompt, replies, answer] = replyCases[stage];
      const safe = name => name !== '海面' && name !== '施工';
      const best = Math.min(...lanes.filter(([,name]) => safe(name)).map(([meters]) => meters));
      const heading = label(list,'div',road ? '避开海面和施工，选最短的通路。' : prompt);
      heading.className = 'n-log';
      // 当前用例不随存档刷新改变；三盏灯分别表示已通过、正在调试和待测。
      const lamps = label(heading,'span','');
      for (let n=0; n<3; n++) label(lamps,'i','').className = n<stage ? 'pass' : n===stage ? 'active' : '';
      const test = (ok,reason) => {
        if (run.devBug !== id || !ready) return;
        run.minute += 5;
        if (run.minute === cutoff) api.achieve('我又开始加班了');
        if (!ok) {
          api.save();
          api.play('back');
          show(debug, run.minute + 5 > cutoff ? '时间不足，进度已保留，明晚继续。' : '未通过 · ' + reason + '再试需 5 分钟。', true);
          return;
        }
        if (stage === 2) {
          run.devBug = null;
          e.fixStage = 0;
          commit(road ? '智能导航已修好！近道和施工绕行已恢复。' : '自动回复已修好，改址仍会先问你。', code);
        } else {
          e.fixStage = stage + 1;
          // 下一题直接接上，保留本次通过数和下一次耗时；剩余不足五分钟时只显示留档提示。
          commit(run.minute + 5 <= cutoff ? '通过 ' + e.fixStage + '/3 · 再回放一单，需 5 分钟。' : '');
        }
      };
      if (road) {
        lanes.forEach(([meters, name], i) => {
          const reason = name === '海面' ? '骑手不会游泳，得走陆路。' :
            name === '施工' ? '围挡还在，再找条路。' : '还有一条能走的近道，再找找。';
          const row = action('ABC'[i]+' · '+name,'',meters+' m', ready ? () => test(safe(name) && meters===best, reason) : null);
          row.classList.add('n-lane',name==='海面' ? 'sea' : name==='施工' ? 'closed' : 'road');
          const strip = document.createElement('i');
          row.insertBefore(strip,row.lastChild);
        });
      } else {
        replies.forEach((reply,i) => action(reply,'','回复',ready ? () => test(i===answer,'文不对题，再读一遍对方的消息。') : null));
      }
      back.onclick = () => show(code);
      back.setAttribute('aria-label', '返回技能列表');
      return ['修 Bug · '+(stage+1)+'/3', ready ? tools[id][0]+' · 每次 5 分钟，通过 3 单恢复。' : '时间不足，进度已保留，明晚继续。'];
    }

    // 电脑优先显示待修故障与尚未上线的技能，已装项目下移，避免手机上始终只能看到旧技能。
    function code() {
      const cost = codeCost();
      const canCode = skillOrder.some(canDevelop);
      if (run.devBug != null) {
        const reason = run.devBug === 1 ? '智能选路暂停，基础黄线仍可用' : '自动回复暂停，需手动回复';
        action('修 Bug · '+tools[run.devBug][0], reason, (e.fixStage || 0)+'/3', () => show(debug)).className='n-fault';
      }
      // 可开发项排在前面。每一行都说明点按结果和耗时，时间不够时区分名额用完与尚未入门。
      const rank = id => learned(id) ? 2 : canDevelop(id) ? 0 : 1;
      [...skillOrder].sort((a,b)=>rank(a)-rank(b)).forEach(id => {
        const [name,desc] = tools[id];
        const preview = canPreview(id);
        const enabled = canDevelop(id);
        let badge;
        if (learned(id)) badge = run.devBug === id ? '待修复' : '已上线';
        else if (id !== 0 && !learned(0)) badge = '先开发\nHello World';
        else if (e.codeDay === run.day) badge = '今晚已发布';
        else if (!enabled) badge = '时间不足';
        else badge = preview ? '选版本\n' + rushCost() + ' 分起' : '开发\n' + cost + ' 分钟';
        const row = action(name, desc, badge, enabled ? () => preview ? show(()=>build(id)) : release(id) : null);
        row.classList.add('n-skill');
        if (enabled && id === 0) row.classList.add('n-recommend');
      });
      if (learned(0) && run.minute < cutoff && run.devBug == null) {
        // 自愿加班会直接用完本晚时间，预告明早体力并弱化按钮，避免误当作开发的必经步骤。
        const overtime = action('加班到凌晨 3 点 · 明早体力 ' + rest(cutoff).energy + '%', '', '', () => {
          run.minute = cutoff;
          e.codeDay = run.day;
          api.achieve('我又开始加班了');
          commit('天快亮了，最后一个测试终于绿了。');
        }, true);
        overtime.classList.remove('gold');
        overtime.classList.add('n-overtime');
      }
      const hint = run.minute === cutoff ? '凌晨三点了，返回出租屋休息吧。' :
        run.devBug != null ? (run.minute + 5 <= cutoff ? '点「修 Bug」测试 3 单，每次 5 分钟。' : '时间不足，明晚继续修 Bug。') :
        skillOrder.every(learned) ? '技能已全部上线。' :
        e.codeDay === run.day ? '今晚已发布，明晚再开发。' :
        !canCode ? '时间不足，明晚再开发。' :
        !learned(0) ? '先点 Hello World 解锁其他技能，每晚可开发一项。' :
        '每晚限一项，熬夜会减少明早体力。';
      return ['打开电脑', hint];
    }

    // 余额不足和已购买的项目不可点击。订单到账、购买装备均使用同一份可用余额。
    function shop(products, owned, title) {
      products.forEach(([name, desc, price], id) => {
        const bought = owned.includes(id);
        // 余额不足时同时展示标价和缺口，购买前就能判断还需要赚多少钱。
        const badge = bought ? '已拥有' : money(price) + (run.cash < price ? '\n还差 ' + money(price-run.cash) : '');
        action(name, desc, badge, bought || run.cash < price ? null : () => {
          run.cash -= price;
          owned.push(id);
          if (owned === run.room) paintRoom(canvas, run.room);
          commit(name + ' 已到家，支出 ' + money(price) + '。');
        });
      });
      return [title, run.rentDay <= 30 ? '记得留出 ' + money(rent) + ' 交房租。' : '房租付过了，挑点喜欢的。'];
    }

    function equipment() {
      return shop(gear, run.gear, '装备铺');
    }

    function decorate() {
      return shop(furniture, run.room, '布置小屋');
    }

    // 主动投资、刷题、招聘或复核账单才推进相应故事，单纯满足资金门槛不直接解锁。
    function career() {
      const studied = e.study === 3;
      const available = run.minute + 30 <= cutoff && (studied || e.practiceDay !== run.day);
      action(studied ? '参加面试' : '刷一道题', '每次 30 分钟，练完三题可面试',
        unlocked(1) ? '已通过' : !available ? run.minute + 30 > cutoff ? '时间不足' : '今晚已练' : studied ? '开始' : e.study + '/3',
        !unlocked(1) && available ? () => show(quiz) : null);
      const launch = learned(1) && learned(2) && learned(6);
      action('发布自己的调度平台', '需智能导航、多线程处理、AI 智能调度',
        unlocked(2) ? '已发布' : launch ? '上线' : '待开发',
        !unlocked(2) && launch ? () => {
          unlock(2);
          commit('首家合作店已接入。解锁结局「创业成功」。');
        } : null);
      const hire = run.team < 5 && run.cash >= 40 && e.hireDay !== run.day;
      action('招募骑手 · ' + run.team + '/5', '每晚可招一人，每人每小时送一单，分你 1 元',
        run.team === 5 ? '满员' : e.hireDay === run.day ? '今晚已招' : hire ? '¥40' : '还差 ' + money(40-run.cash), hire ? () => {
          run.cash -= 40;
          run.team++;
          e.hireDay = run.day;
          if (run.team >= 3) unlock(3);
          commit(run.team === 3 ? '三人成队！解锁结局「骑手站长」。' : '新伙伴入队，明早一起跑单。');
        } : null);
      const enough = run.cash >= shopPrice + (run.rentDay <= 30 ? rent : 0);
      action('在像素湾开店', '开店需 ' + money(shopPrice) + '，先留足本月房租',
        unlocked(4) ? '已开业' : enough ? '签约' : '攒钱中', !unlocked(4) && enough ? () => {
          run.cash -= shopPrice;
          unlock(4);
          commit('拿到了新店的钥匙。解锁结局「人生重启」。');
        } : null);
      action('核对平台账单', '至少送过一单。平台似乎重复记了账…',
        unlocked(5) ? '已获邀' : run.jobs ? '核对' : '先送一单', !unlocked(5) && run.jobs > 0 ? () => show(audit) : null);
      if (canRetire()) action('考虑回老家', '余额告急，提前结束本月', '›', () => show(retire));
      return ['再就业计划', '本月已送 ' + run.jobs + ' 单。下一站由你选。'];
    }

    // 题目按完成顺序推进。错误答案也消耗半小时，但可在时间用完之前重新作答。
    function quiz() {
      const [question, choices, answer] = questions[e.study];
      choices.forEach((choice, index) => action(choice, '', '', () => {
        run.minute += 30;
        if (index !== answer) {
          commit('没答对，花了 30 分钟。想想再来。', career, true);
        } else if (e.study === 3) {
          unlock(1);
          commit('面试通过！收到了大厂录用通知。', career);
        } else {
          e.study++;
          e.practiceDay = run.day;
          commit('答对了！练习进度 ' + e.study + '/3。', career);
        }
      }));
      back.onclick = () => show(career);
      back.setAttribute('aria-label', '返回再就业计划');
      return [e.study === 3 ? '大厂面试' : '晚间刷题', question];
    }

    // 平台的排错样例与真实存档账本分开，发现重复回调不生成额外收入。
    function audit() {
      const sample = ['单号 207 · 配送费', '单号 208 · 配送费', '单号 207 · 配送费'];
      sample.forEach((entry, i) => {
        action(entry, '第 ' + (i+1) + ' 笔入账', '标记', () => {
          if (i !== 2) {
            info.className = 'n-info n-alert';
            info.textContent = '这笔是首次入账，找出后出现的重复记录。';
            return;
          }
          unlock(5);
          commit('平台确认重复回调，邀请你入职修复。', career);
        });
      });
      back.onclick = () => show(career);
      back.setAttribute('aria-label', '返回再就业计划');
      return ['排查 BUG', '平台测试账单里，哪一笔是重复入账？'];
    }

    function awards() {
      medals.forEach(([name, hint]) => {
        const got = run.achievements.includes(name);
        const item = label(list, 'div', name);
        if (got) item.className = 'n-got';
        label(item, 'small', (got ? '已解锁 · ' : '待达成 · ') + hint);
      });
      return ['成就手册', '已解锁 ' + run.achievements.length + ' / 8'];
    }

    // 结局页面显示每条路径的实际进度。月末可在已解锁的路线间选择，不按隐藏顺序强选。
    function outcomes() {
      const steps = [
        '送单进度 ' + run.jobs + ' / 1,000',
        '练习 ' + e.study + '/3，完成后通过面试',
        '开发并发布自己的配送调度平台',
        '招募骑手 ' + run.team + '/3',
        '留出房租，另攒够 ' + money(shopPrice) + ' 开店',
        '找出平台账单里的 BUG，收到邀请',
        '余额不足时主动选择回老家'
      ];
      routes.forEach(([name, text], id) => {
        if (unlocked(id)) {
          action(name, text, run.day === 30 ? '选择' : '已达成',
            run.day === 30 ? () => finish(name) : null).classList.add('n-got');
        } else if (id === 6) {
          action(name, steps[id], canRetire() ? '选择' : '未达成', canRetire() ? () => show(retire) : null);
        } else {
          action(name, steps[id], id === 0 ? '' : '去规划', id === 0 ? null : () => show(career));
        }
      });
      if (run.day === 30 && !run.endings.length) {
        action('结束本月，查看月报', '', '', () => finish('月报'), true);
      }
      return ['七种结局', run.day === 30 ? '最后一晚，选定去向后本月结束。' : '已达成 ' + run.endings.length + '/7，第 30 晚选定去向。'];
    }

    // 第七晚首次收取房租尾款；不足可保留欠款继续跑单，后续每晚优先提醒补交。
    function landlord() {
      if (run.cash >= rent) {
        action('交租 ' + money(rent) + ' 并睡觉', '', '', () => {
          run.cash -= rent;
          run.rentDay = 38;
          sleep();
        }, true);
      } else {
        action('再跑一天', '保留欠款，明晚再结', '›', sleep);
        action('回老家', '提前结束本月', '›', () => show(retire));
      }
      return ['房东来消息了', run.cash >= rent ? '房东：今天交房租，付完就安心睡吧。' :
        '房租还差 ' + money(rent - run.cash) + '。房东答应再宽限一天。'];
    }

    function retire() {
      action('收拾行李，回老家', '', '', () => {
        unlock(6);
        finish(routes[6][0]);
      }, true);
      return ['回家躺平？', '坐上回家的车就会结束这个月。'];
    }

    // 过了午夜会损失睡眠，调试到三点影响最大；屋内升级与猫提供恢复加成。
    function rest(at = run.minute) {
      const lost = at === cutoff ? 40 : at > 1440 ? 25 : e.codeDay === run.day ? 12 : 0;
      return {
        energy:Math.min(100, 100 - lost + (hasRoom(2) ? 10 : 0)),
        mood:Math.min(100, run.mood + 15 + (hasRoom(0) ? 10 : 0) + (hasRoom(4) ? 15 : 0))
      };
    }

    function sleep() {
      if (run.day >= 30) return;
      Object.assign(run,rest());
      if (e.lunch?.day !== run.day+1) e.lunch = null;
      run.battery = 100;
      run.hunger = 100;
      run.day++;
      api.nextDay();
    }

    // 本月结算只写一次。重开页面时直接展示原有月报，不能重复扣租、招募或进入第 31 天。
    function finish(name) {
      e.final = name;
      commit('', finale);
    }

    function finale() {
      const ending = routes.find(([name]) => name === e.final);
      label(list, 'p', ending ? ending[1] : '在像素湾跑完了第一个月。下一次，想试试哪条路？');
      label(list, 'div', '完成 ' + run.jobs + ' 单 · 总入账 ' + money(run.earned));
      label(list, 'div', '成就 ' + run.achievements.length + '/8 · 结局 ' + run.endings.length + '/7');
      action('返回标题', '', '', api.title, true);
      return [e.final, '第 ' + run.day + ' 天 · 外卖篇完结'];
    }

    if (!e.final && run.jobs >= 1000) unlock(0);
    api.save();
    show(e.final ? finale : home);
  }

  return { open, initial, valid };
})();

// src/orders.js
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

// src/errands.js
// 街坊委托和平台订单各算各的：随时能离开解谜页，不占并单名额，不强制切换导航。
const errands = (() => {
  'use strict';
  // 每天两站接力，每四天换一轮。每项依次指定终点、谜题、委托名、物件、交付对白和可选的谜题素材。
  const stories = [
    [
      [5,echo,'叫号器罢工','叫号铃','老板一按铃，整条街都来端面了。'],
      [4,stack,'面条也有栈','三碗面','大爷：「送面还得懂数据结构？」',['牛肉面','拌面','宽面']]
    ],
    [
      [1,change,'给早市破个零','零钱袋','摊主塞给你一张饼：「这是找你的葱。」'],
      [2,pairs,'早餐连连看','早餐盒','小朋友：「叔叔，你的头盔也像个蛋黄！」',['豆浆','饭团','鸡蛋']]
    ],
    [
      [6,stack,'印厂发货了','奶茶贴纸','店员：「贴完这批，今天就不加班了……吧。」',['芋圆','红豆','布丁']],
      [7,echo,'前同事的暗号','茶歇铃','铃一响，前同事集体下线喝奶茶。']
    ],
    [
      [8,pairs,'失散的接头','转接线','师傅：「剩下这根网线，能不能连上隔壁的网？」',['圆口','方口','扁口']],
      [12,change,'小店缺零钱','零钱包','店主：「还是现金好，断网也能结账。」']
    ]
  ];
  const reward = 8; // 单次送到手的现金酬谢，每天最多领两次。
  // step 0/2 在起点，1/3 在途中，4 已领完。旧档或隔天从头开始，同日异常阶段停止发奖。
  function progress(r) {
    const saved = r.errand;
    if (saved?.day !== r.day) return {day:r.day,step:0,moves:[]};
    if (!Number.isInteger(saved.step) || saved.step<0 || saved.step>4) return {step:4};
    return saved;
  }

  // 返回街景与地图共用的当前位置目标；完工返回 null，不从存档读取地点、对白或报酬。
  function current(r) {
    const {step} = progress(r);
    if (step===4) return null;
    const pair = stories[(r.day-1)%stories.length];
    const [to,,heading,brief] = pair[Math.floor(step/2)];
    const from = step>=2 ? pair[0][0] : r.day===1 ? 9 : 0;
    const carrying = step%2===1;
    return {from,to,heading,brief,carrying,spot:carrying ? to : from};
  }

  // 用跑单面板已有的按钮摆成一排。已选的格子不能再次点，手机也能直接翻牌。
  function row(ui,labels,choose,selected=[]) {
    const bar = ui.message('');
    bar.className='choices';
    labels.forEach((label,i)=>{
      const used = selected.includes(i);
      const key = ui.option(label,used ? null : ()=>choose(i));
      key.classList.toggle('sunny',used);
      bar.append(key);
    });
  }

  // 记下铃声后复现。无倒计时，听不到音效也能按文字完成；点错后可以重新看谱。
  function echo({ui,day,moves,save,finish}) {
    const sounds = ['叮','咚','哒'];
    const tune = [0,1,0,2].map(i=>(i+day-1)%3).slice(0,day===1 ? 3 : 4);
    // 录制时遮住乐谱，只显示已输入的正确音符。
    function record(notes) {
      ui.message('按刚才的顺序敲一遍。');
      ui.message(tune.map((_,i)=>sounds[notes[i]] || '＿').join('　')).className='offer';
      row(ui,sounds,i=>{
        if (i!==tune[notes.length]) return save([],'打错拍了，再看一眼乐谱。');
        if (notes.length+1===tune.length) return finish();
        save([...notes,i]);
        ui.play(['ping','back','confirm'][i]);
      });
      ui.option('重新看谱',()=>save([]));
    }
    if (moves.length && moves.length<tune.length && moves.every((m,i)=>m===tune[i])) return record(moves);
    ui.message('这只铃缺个铃声。先记住乐谱，再凭记忆录进去。');
    ui.message(tune.map(i=>sounds[i]).join('　→　')).className='offer';
    ui.main('记住了，开始录音',()=>{ui.panel('录制铃声');record([]);});
  }

  // 后装先取，打乱取件顺序。点错只提示，不清掉已经装好的层。
  function stack({ui,day,items,moves,save,finish}) {
    const order = [[1,0,2],[2,1,0],[0,2,1]][Math.floor(day/2)%3];
    const packed = moves.length<3 && moves.every((m,i)=>m===order[2-i]) ? moves : [];
    ui.message('取出顺序：'+order.map(i=>items[i]).join(' → '));
    ui.message('箱子只能从上面开。先装哪份压在底下？');
    ui.message('箱底 '+[0,1,2].map(i=>items[packed[i]] || '＿').join(' / ')+' 箱口').className='offer';
    row(ui,items,i=>{
      if (i!==order[2-packed.length]) return save(packed,'先装后取，试试倒过来。');
      if (packed.length===2) return finish();
      save([...packed,i]);
    },packed);
  }

  // 每种面额都能重复选，题目保证三张能凑够。凑错可撤回，永远不扣玩家的钱。
  function change({ui,day,moves,save,finish}) {
    const values = [1,2,5];
    const goal = [8,9,12,6][(day/2-1)%4]; // 仅偶数日柜台换零，四种题轮流出现。
    const bills = moves.length<=2 && moves.every(i=>i<3) ? moves : [];
    const sum = bills.reduce((n,i)=>n+values[i],0);
    ui.message('从柜台里正好拿 3 张，一共凑 ¥'+goal+'。面额能重复选。');
    ui.message('已装 '+bills.length+'/3 张　¥'+sum+' / ¥'+goal).className='offer';
    row(ui,values.map(n=>'¥'+n),i=>{
      if (bills.length<2) return save([...bills,i]);
      if (sum+values[i]===goal) return finish();
      save([],'这三张合计 ¥'+(sum+values[i])+'，再凑一遍。');
    });
    if (bills.length) ui.option('拿回上一张',()=>save(bills.slice(0,-1)));
  }

  // 每轮洗牌后按天固定牌面。翻错时两张一起显示，玩家确认后仅盖回这两张。
  function pairs({ui,day,items,moves,save,finish}) {
    const pattern = [[0,1,2,1,0,2],[2,0,2,1,1,0],[1,2,0,2,0,1]][Math.floor(day/2)%3];
    // 只有最后翻开的两张允许不匹配，前面必须都成对，而且同一张牌不能翻两遍。
    const matched = moves.every((m,i)=>i%2===0 || i===moves.length-1 || pattern[m]===pattern[moves[i-1]]);
    const seen = matched && new Set(moves).size===moves.length && moves.length<6 ? moves : [];
    const miss = seen.length>0 && seen.length%2===0 && pattern[seen[seen.length-1]]!==pattern[seen[seen.length-2]];
    ui.message(miss ? '这两个不一样，记好位置再盖回去。' : '翻开两个相同的配成一对，找齐三对就能出发。');
    for (const start of [0,3]) {
      const labels = [0,1,2].map(i=>seen.includes(start+i) ? items[pattern[start+i]] : '? '+(start+i+1));
      row(ui,labels,i=>{
        const index = start+i;
        if (seen.length===5 && pattern[seen[4]]===pattern[index]) return finish();
        save([...seen,index]);
      },miss ? [0,1,2] : seen.map(m=>m-start));
    }
    if (miss) ui.main('盖回这两张',()=>save(seen.slice(0,-2)));
  }

  // 入口由地图或街景主动打开。未到现场只可导航，装好物品后也必须亲自送到终点。
  function open(r,ui,hint='') {
    const task = current(r);
    if (!task) {
      ui.panel('街坊委托');
      ui.message('今天两件事都帮完啦，明天再来！');
      return ui.main('返回街道',ui.close);
    }
    const {from,to,heading,brief,carrying,spot} = task;
    const {day,step,moves} = progress(r);
    const [,puzzle,,,reply,items] = stories[(day-1)%stories.length][Math.floor(step/2)];
    ui.panel(heading+' · '+(step<2 ? 1 : 2)+'/2');
    ui.message(dispatch.title(from)+' → '+dispatch.title(to)+'　酬谢 ¥'+reward);
    if (!dispatch.nearby(r,spot)) {
      ui.message((carrying ? '车上带着' : '过去帮忙准备')+brief+'，收工前送到就行。');
      // 委托与取送可能共用同一门店，导航时需记录本次是去领物件还是交给街坊。
      ui.main('带路去'+dispatch.title(spot),()=>ui.pin(spot,'errand'));
      ui.option('先忙别的',ui.close);
      return;
    }

    // 只存本轮所需的操作序号。检查同日、同阶段、同位置，防止旧按钮跨日或重复结算。
    function write(next,picks=[]) {
      if (r.day!==day || progress(r).step!==step || !dispatch.nearby(r,spot)) return false;
      r.errand={day,step:next,moves:picks};
      // 仅在跨阶段时收起本次委托导航。途中的解谜进度、其它任务和普通地点标记均保留。
      if (next!==step && r.pinKind==='errand' && r.pin===spot) {
        r.pin=null;r.pinKind='';
        ui.resetRoute?.();
      }
      return true;
    }
    if (carrying) {
      ui.main('交给街坊 · '+brief,()=>{
        if (!write(step+1)) return;
        // 和阶段一起入账，委托不算平台订单，不增加本月单量或改变当前订单。
        r.cash+=reward;
        r.today+=reward;
        r.earned+=reward;
        ui.commit();
        ui.panel('街坊酬谢 · +¥'+reward);
        ui.play('confirm');
        ui.message(reply);
        const next=current(r);
        if (next) ui.option('顺便看看 · '+next.heading,()=>open(r,ui));
        else ui.message('今天两件委托都完成了！');
        ui.main('返回街道',ui.close);
      });
      return;
    }
    if (hint) ui.message(hint);
    // 每一步都能刷新续玩；仅当前谜题的操作异常时，重置解谜步骤，不回退已领报酬。
    const safe = Array.isArray(moves) && moves.length<=6 && moves.every(n=>Number.isInteger(n)&&n>=0&&n<6);
    puzzle({ui,day,items,moves:safe ? moves : [],
      save(picks,notice) {
        if (!write(step,picks)) return;
        ui.commit();
        open(r,ui,notice);
      },
      finish() {
        if (!write(step+1)) return;
        ui.commit();
        open(r,ui);
        ui.play('ping');
      }
    });
  }
  return {current,open};
})();

// src/neighbors.js
// 街头熟人：门牌号仅用于到店判定和导航，人物站在人行道，不会挡住主路。
// 关系、送礼日期和挑战进度全随主存档保存，角色图像与路线动画不写入存档。
const neighbors = (() => {
  'use strict';
  const folks = {
    mechanic:{site:9,name:'修车老秦',color:'#53d1b3',job:'补胎、调校省电',line:'转把拧到底，先跑光的不是单，是电。'},
    rider:{site:5,name:'骑手阿飞',color:'#f36666',job:'约赛、分享近道',line:'拉面趁热送。要比一段吗？'},
    cat:{site:4,name:'橘子',color:'#ffad46',job:'喂两天就跟你回家',line:'喵。它蹭了蹭你的裤脚，又瞄了一眼外卖箱。'},
    cook:{site:1,name:'早餐梅姨',color:'#f28395',job:'早班留饭',line:'刚出笼，趁热吃。送餐的人也要吃早饭呀。'},
    chief:{site:8,name:'何站长',color:'#ffbf3c',job:'限时挑战、招队友',line:'电池换好了？给你留了个空缺。'},
    guard:{site:11,name:'门卫老邓',color:'#6c9ce9',job:'熟人快速放行',line:'第一次来？骑手要登记。下回我就记得你了。'},
    coder:{site:7,name:'前同事小林',color:'#bc95ed',job:'接个私活',line:'项目没预算招你回来，外包倒是能走报销。'}
  };
  const keys=Object.keys(folks);
  // 取送提示包含动作和地名，向左留出完整名牌宽度；触摸和绘图共享偏移量。
  const side=67;
  const score=(r,key)=>r.friends?.[key]||0;
  const seen=(r,key)=>r.visitsDay?.[key]===r.day;
  const ownJobs=r=>r.delivered-r.teamToday;
  const today=(r,task)=>task?.day===r.day && !task.done;
  const finishedCat=r=>r.room.includes(4);
  const raceDest=r=>[4,6,8][(r.day-1)%3];

  // 旧档无此模块时允许缺省；验收新增日期、进度和好感，防止坏档在对话或结算时崩溃。
  function valid(r) {
    const integer=(v,max)=>Number.isInteger(v) && v>=0 && v<=max;
    const record=(a,limit)=>a===undefined || (a && typeof a==='object' && !Array.isArray(a) &&
      Object.entries(a).every(([key,n])=>keys.includes(key) && integer(n,limit)));
    const task=v=>v && integer(v.day,r.day) && v.day>0 && Number.isFinite(v.until) &&
      v.until>=420 && v.until<=1500 && typeof v.done==='boolean';
    const race=r.bayRace, trial=r.bayTrial;
    return !!(record(r.friends,3) && record(r.visitsDay,r.day) &&
      (r.crewInvite===undefined || typeof r.crewInvite==='boolean') &&
      (r.ecoTune===undefined || typeof r.ecoTune==='boolean') &&
      (r.catFollowed===undefined || integer(r.catFollowed,r.day)) &&
      (race===undefined || (task(race) && Number.isFinite(race.start) && race.start>=420 &&
        race.start<race.until && race.to===raceDest(race))) &&
      (trial===undefined || (task(trial) && integer(trial.from,Number.MAX_SAFE_INTEGER))));
  }

  // 主动拜访每天记一次，室内成功登记或完成比赛可以额外加心，上限三颗。
  function greet(r,key) {
    if (!keys.includes(key)) return;
    r.friends ??= {};
    r.friends[key]=Math.min(3,score(r,key)+1);
  }
  function visit(r,key) {
    if (seen(r,key)) return;
    r.visitsDay ??= {};
    r.visitsDay[key]=r.day;
    greet(r,key);
  }
  // 奖金和私活计入收入，不冒充平台订单，防止触发额外连击或重复完成站长任务。
  function credit(r,value) {
    r.cash+=value;r.earned+=value;r.today+=value;
  }

  // 因为玩家实际停在店门口，人物在画面里向左错开；在店门和人物脚下都可交谈。
  function present(r,key) {
    if (key==='cat') return !finishedCat(r);
    if (key==='rider') return !today(r,r.bayRace);
    return true;
  }
  function here(r,key) {
    const p=routes.point(folks[key].site);
    return present(r,key) && (dispatch.nearby(r,folks[key].site) || Math.hypot(p.x-side-r.x,p.y-30-r.y)<50);
  }
  function near(r) {
    const key=keys.find(k=>here(r,k));
    return key ? folks[key].name : '';
  }
  // 导航牌按门牌号显示要找的角色。此处查名册，不要求玩家已经到店；无对应角色时返回空串。
  function nameAt(site) {
    const key=keys.find(k=>folks[k].site===site);
    return key ? folks[key].name : '';
  }
  // 城市点击传入世界坐标；命中立绘或气泡返回角色编号，其他区域继续处理门店点击。
  function pick(r,x,y) {
    return keys.find(k=>{
      const p=routes.point(folks[k].site);
      return present(r,k) && Math.abs(p.x-side-x)<=22 && y>=p.y-80 && y<=p.y-21;
    }) || '';
  }

  // 场上和名册复用同一张自绘像素像，坐标原点为脚底。帽徽、扳手和围裙区分职业。
  function portrait(c,key,x,y,blink) {
    const ink='#191d39', ivory='#fffae0', skin='#ffca89', shade='#d67454', color=folks[key].color;
    const b=(u,v,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x+u,y+v,w,h);};
    b(-10,-2,20,4,'#17193477');
    if (key==='cat') {
      // 守在楼下的小橘，翘尾巴时露出奶白色尾尖。
      b(4,-8,10,6,ink); b(11,-13,4,9,ink); b(6,-7,8,4,color);b(12,-12,2,7,color);b(12,-12,2,3,ivory);
      b(-7,-11,16,11,ink);b(-6,-10,14,8,color);b(-5,-6,7,5,ivory);
      for(const i of [-9,2]) {b(i,-21,6,8,ink);b(i+1,-19,4,4,'#eb7c65');}
      b(-10,-16,19,10,ink);b(-8,-17,15,10,color);b(-9,-14,17,5,color);
      for(const i of [-6,3]) b(i,blink?-11:-13,2,blink?1:3,ink);
      for(const i of [-4,-1,2]) b(i,-17,1,3,'#c65e34');
      b(-4,-10,7,3,ivory);b(-2,-11,3,2,shade);
      return;
    }
    b(-6,-9,12,9,ink);b(-4,-7,8,4,'#3f5168');b(-1,-6,2,6,ink);b(-7,-2,6,2,ink);b(1,-2,6,2,ink);
    b(-8,-14,16,9,ink);b(-6,-14,12,7,color);b(-5,-13,10,2,ivory);
    for (const i of [-8,5]) b(i,-9,3,3,skin);
    b(-8,-23,16,10,ink); b(-6,-22,12,8,shade); b(-6,-21,12,6,skin);b(-4,-15,8,2,skin);
    b(-9,-21,3,5,ink);b(6,-21,3,5,ink);
    for (const i of [-4,2]) b(i,blink?-18:-20,2,blink?1:3,ink);
    b(-1,-16,3,1,shade);
    if(key==='coder' || key==='cook') {
      // 眼镜同事与包头巾的早餐摊主。
      b(-7,-26,14,4,ink);b(-5,-27,9,3,ink);b(-8,-23,6,3,ink);b(3,-23,4,3,ink);
      if(key==='coder') {
        b(-7,-20,14,1,ink); b(-6,-19,5,3,ink);b(1,-19,5,3,ink);
        b(-5,-19,2,2,'#aff6ff');b(2,-19,2,2,'#aff6ff');b(-1,-11,3,4,ivory);
      } else {
        b(4,-28,6,6,ink); b(-6,-25,13,2,color); b(-4,-11,8,5,ivory); b(-5,-17,2,1,shade);b(3,-17,2,1,shade);
      }
    } else {
      b(-9,-24,18,3,ink);b(-7,-27,14,5,ink);b(-6,-26,12,4,color);
      b(-4,-26,7,1,ivory);b(-8,-23,16,1,color);
      if (key==='rider') {
        b(-6,-20,13,3,ink);b(-5,-20,7,2,'#9ef8ff'); b(-7,-10,14,2,ivory);
      } else if(key==='mechanic') {
        b(-5,-11,10,5,'#3d5673'); b(8,-17,3,11,ink); b(9,-16,2,8,'#b9dbf2');
        b(7,-17,6,5,ink);b(8,-17,4,4,'#d7f7ff');b(9,-17,2,2,ink);
      } else {
        b(-2,-25,4,3,ivory); b(-1,-25,2,2,'#ec9425');b(-1,-12,2,5,ink);
        b(2,-10,2,2,'#ffe65d');b(-6,-15,12,2,ink);
      }
    }
  }
  // 名册头像放在不透明底色上，在窄屏中也保留清晰的身份提示。
  function icon(ui,parent,key) {
    const el=ui.add('canvas',parent,'','friend-face');
    el.width=el.height=34;
    el.setAttribute('aria-hidden','true');
    portrait(el.getContext('2d'),key,17,31,false);
  }

  // 对手沿开赛时的公路前进，不会因玩家切导航或刷新而重置位置。
  let racePath, raceData;
  function rival(c,r,race) {
    if (raceData!==race) {
      raceData=race;
      racePath=routes.path(routes.point(folks.rider.site),routes.point(race.to),false);
    }
    let left=routes.length(racePath)*Math.min(1,(r.minute-race.start)/(race.until-race.start));
    for(let i=1;i<racePath.length;i++) {
      const a=racePath[i-1],b=racePath[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if (left>len) {left-=len;continue;}
      const x=Math.round(a.x+dx*left/len), y=Math.round(a.y+dy*left/len)-13;
      const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?0:2):(dy>0?1:3);
      const img=images.traffic;
      if (img?.width) {
        c.save();
        if (Math.hypot(r.x-x,r.y-y)<31) c.globalAlpha=.5;
        c.filter='hue-rotate(-46deg)';
        c.drawImage(img,48*dir,0,48,48,x-24,y-24,48,48);
        c.restore();
      }
      // 比赛只提供视觉参照，红旗对手不参与碰撞，避免将玩家卡在路口。
      c.fillStyle='#201e3e';c.fillRect(x-1,y-33,2,15);c.fillRect(x,y-33,13,9);
      c.fillStyle='#fc595a';c.fillRect(x+1,y-32,11,7);
      return;
    }
  }
  // 场上人物用小气泡标记。靠近后亮起，不覆盖门店中央的目标箭头。
  function draw(c,r,time) {
    const {width,height}=c.canvas;
    c.save();
    c.imageSmoothingEnabled=false;
    c.translate(Math.round(width/2-r.x),Math.round(height/2-r.y));
    for(const key of keys) {
      const p=routes.point(folks[key].site),x=p.x-side,y=p.y-30;
      if (!present(r,key) || Math.abs(x-r.x)>width/2+18 || Math.abs(y-r.y)>height/2+58) continue;
      portrait(c,key,x,y,time>0 && (time+p.x)%4<.17);
      const bright=here(r,key),top=y-46+Math.round(Math.sin(time*4)*2);
      c.fillStyle='#151e38';c.fillRect(x-11,top,22,14);c.fillRect(x-4,top+14,7,3);
      c.fillStyle=bright?'#93ffd2':'#fff3c3';c.fillRect(x-9,top+2,18,10);c.fillRect(x-2,top+11,4,4);
      c.fillStyle='#29223b';
      if (bright) {
        // 人物可对话时气泡变亮并显示 N，触屏可以直接点同一个气泡。
        c.fillRect(x-4,top+3,2,8);c.fillRect(x+2,top+3,2,8);
        for(let i=0;i<4;i++) c.fillRect(x-2+i,top+4+i,1,2);
      } else for(const d of [-5,0,5]) c.fillRect(x+d-1,top+6,2,2);
    }
    if(today(r,r.bayRace)) rival(c,r,r.bayRace);
    c.restore();
  }

  // 以游戏分钟显示进度。切单不终止比赛，站长只统计玩家接下挑战后亲手送达的单。
  function status(r) {
    const a=r.bayRace,b=r.bayTrial;
    if (today(r,a)) return '追阿飞 · '+dispatch.title(a.to)+' '+Math.max(0,Math.ceil(a.until-r.minute))+'分';
    if (today(r,b)) return '站长 '+Math.max(0,ownJobs(r)-b.from)+'/2 · '+Math.max(0,Math.ceil(b.until-r.minute))+'分';
    return '';
  }
  // 街道轮询和送达结算共用同一次发奖。先封存再支付，返回这次的新结果，无结果返回空串。
  function tick(r,ui) {
    const race=r.bayRace, trial=r.bayTrial;
    const results=[];
    if (today(r,race) && (dispatch.nearby(r,race.to) || r.minute>=race.until)) {
      race.done=true;
      // 冲线和超时都结束比赛导航。若中途已改去别处，即便门牌相同也保留新任务。
      if (r.pinKind==='race' && r.pin===race.to) {
        r.pin=null;r.pinKind='';
        ui.resetRoute?.();
      }
      if (r.minute<=race.until && dispatch.nearby(r,race.to)) {
        credit(r,5);greet(r,'rider');r.shortcut=true;
        results.push('冲线第一！+¥5 · 阿飞已分享近道');
      } else results.push('阿飞先到了，明天再比一场');
    }
    if (today(r,trial) && (ownJobs(r)-trial.from>=2 || r.minute>=trial.until)) {
      trial.done=true;
      if (r.minute<=trial.until && ownJobs(r)-trial.from>=2) {
        credit(r,10);greet(r,'chief');r.crewInvite=true;
        results.push('站长挑战达成！+¥10 · 可找站长招人');
      } else results.push('站长挑战结束 · 明天再来');
    }
    if (!results.length) return '';
    const receipt=results.join(' / ');
    ui.commit();ui.play('confirm');ui.note(receipt,4100);
    return receipt;
  }

  // 关系格用可读数字标注，心形本身不依赖系统表情字体。
  function hearts(r,ui,parent,key) {
    const value=score(r,key);
    const row=ui.add('span',parent,'','friend-hearts');
    row.setAttribute('aria-label','熟悉度 '+value+'/3');
    for(let i=0;i<3;i++) ui.add('i',row,'',i<value?'lit':'');
  }
  // 名册按固定顺序呈现，清楚说明能帮什么忙。远处只能设路标，不可凭空拿奖励。
  function roster(r,ui) {
    ui.panel('街头朋友');
    if (status(r)) {
      ui.add('div',ui.sheet,status(r),'friend-result');
      // 切回原比赛只恢复导航，不重置发车时间。
      if (today(r,r.bayRace)) ui.main('继续比赛',()=>ui.pin(r.bayRace.to,'race'));
    }
    const book=ui.add('div',ui.sheet,'','friend-list');
    for(const key of keys) {
      const f=folks[key], home=key==='cat' && finishedCat(r), racing=key==='rider' && today(r,r.bayRace);
      const row=ui.button(book,'',home || racing ? null : ()=>open(r,ui,key),'friend-row');
      icon(ui,row,key);
      const body=ui.add('span',row,'');
      const line=ui.add('span',body,f.name,'friend-name');
      hearts(r,ui,line,key);
      ui.add('small',body,home?'已领养 · 晚上在家等你':racing?'正在比赛':f.job);
      ui.add('span',row,home?'出租屋':racing?'比赛中':here(r,key)?'对话':dispatch.title(f.site),'friend-spot');
    }
  }

  // 同事的故障每天轮换。答错也能收尾，但只拿到基础辛苦费。
  const tickets=[
    ['收银机每点一次，打印两张票。','只绑定一次按钮','再接一台打印机',0],
    ['早班显示昨天的菜单，刷新后才正常。','重装电脑','清掉昨日菜单缓存',1],
    ['顾客点两下，扣了两次钱。','按单号防止重复扣款','把按钮做小一点',0],
    ['值班表把 10 号排在 2 号前面。','给显示器换根线','按数字排序',1]
  ];
  // 街道按钮默认找附近角色，点头像可指定对象。所有奖励操作都要在原地点击当前弹窗按钮。
  function open(r,ui,key=keys.find(k=>here(r,k))) {
    if (!keys.includes(key) || !present(r,key)) return roster(r,ui);
    const f=folks[key];
    const hereNow=here(r,key);
    ui.panel(f.name);
    const card=ui.add('div',ui.sheet,'','friend-chat');
    icon(ui,card,key);
    const body=ui.add('div',card,'');
    ui.add('div',body,dispatch.title(f.site)+' · '+f.job);
    hearts(r,ui,body,key);
    if (!hereNow) {
      // 与实际导航使用同一条路线；保留朋友标记，送餐和拜访同在一处时也能辨认。
      const distance=routes.length(routes.navigate(r,r,routes.point(f.site)));
      ui.main('带路去'+dispatch.title(f.site)+' · '+Math.ceil(2*distance)+' m',()=>ui.pin(f.site,'friend'));
      ui.option('查看朋友',()=>roster(r,ui));
      return;
    }

    // 确认操作后重画面板，旧按钮退出文档即可失效，防止重复触摸或回车连发。
    const day=r.day;
    function action(label,fn,enabled=true,primary=true) {
      const b=(primary?ui.main:ui.option)(label,enabled ? ()=>{
        if (!b.isConnected || !ui.sheet.open || day!==r.day || !here(r,key)) return;
        fn();
      }:null);
    }
    function reward(text) {
      ui.commit();
      ui.panel(f.name);
      ui.play('confirm');
      const reply=ui.add('div',ui.sheet,'','friend-chat');
      icon(ui,reply,key);
      const line=ui.add('span',reply,finishedCat(r) && key==='cat'?'跟你回家了！':'熟悉度 '+score(r,key)+'/3');
      hearts(r,ui,line,key);
      ui.add('div',ui.sheet,text,'friend-result');
      ui.main('回到街上',ui.close);
      ui.option('查看朋友',()=>roster(r,ui));
    }

    // 用熟悉度替换招呼或价格；收摊后仍能聊天，但不赠送早餐。
    const familiar=score(r,key)>=2;
    const said=seen(r,key);
    switch(key) {
      case 'mechanic': {
        const price=familiar?10:15;
        ui.message(f.line);
        if (r.flatUntil>r.minute) action('补胎 · 免费，3 分钟',()=>{
          dispatch.advance(r,3);r.flatUntil=0;visit(r,key);
          reward('车胎补好了，恢复正常速度。');
        });
        if (!said) action('请教省电窍门',()=>{
          visit(r,key);
          reward('「先看灯再加速。加速同一段路多耗 35% 电，起步别心急。」');
        });
        if (!r.ecoTune) {
          ui.message('两颗心享熟客价 ¥10。调校后每段路省 10% 电，换车也保留。');
          action('调校电控 · ¥'+price+'，5 分钟',()=>{
            r.cash-=price;r.ecoTune=true;visit(r,key);dispatch.advance(r,5);
            reward('调校完成 · 耗电 −10%　余额 ¥'+r.cash);
          },r.cash>=price,false);
        } else ui.message('电控已经调好，日常耗电降低 10%。');
        break;
      }
      case 'rider': {
        ui.message(f.line);
        // 每天不同终点。对手按真实公路里程设限，第一场预留红灯和起步时间。
        const to=raceDest(r);
        const length=routes.length(routes.path(routes.point(f.site),routes.point(to),false));
        const minutes=Math.ceil(length/(r.bike?14:20))+10;
        if (r.bayRace?.day!==day && r.minute+minutes<=1500) {
          ui.message('追红旗到'+dispatch.title(to)+'，先到得 ¥5 和近道情报。按住前往或自己骑，送餐也在计时。');
          action('开赛 · 限时 '+minutes+' 分钟',()=>{
            visit(r,key);
            r.bayRace={day,to,start:r.minute,until:r.minute+minutes,done:false};
            ui.pin(to,'race');ui.note('红旗发车！赶往'+dispatch.title(to),2100);
          });
        } else ui.message('今天不再比了，明天换一条赛道。');
        if (!r.shortcut) action('打听近道',()=>{
          visit(r,key);
          if (score(r,key)>=2) r.shortcut=true;
          reward(r.shortcut?'近道已加入导航，试试换电站直穿城中村。':'「换电站南边有条窄巷，骑进去看看。再来一次我就给你标到导航里。」');
        },!said,false);
        else ui.message('阿飞：换电站往南走，巷子直通城中村。');
        break;
      }
      case 'cat': {
        ui.message(said?'它吃饱了。明天再带点吃的来吧。':score(r,key)?'橘子认出了你，尾巴翘得老高。':f.line);
        if (!said) action('喂小鱼干 · ¥2',()=>{
          r.cash-=2;visit(r,key);r.mood=Math.min(100,r.mood+8);
          if (score(r,key)>=2 && !finishedCat(r)) {
            r.room.push(4);r.catFollowed=day;
            reward('橘子认定你了。晚上回家就能陪它玩。');
          } else reward('精神 +8 · 再来喂一天，橘子就愿意跟你回家。');
        },r.cash>=2);
        break;
      }
      case 'cook': {
        const early=r.minute<630;
        ui.message(!early?'十点半就收摊了，明早早点来！':said?'吃饱才有力气跑单，每天给你留一份。':f.line);
        if (early && !said) action('接过热包子 · 免费',()=>{
          visit(r,key);
          const gain=score(r,key)>=2?45:30;
          r.hunger=Math.min(100,r.hunger+gain);r.energy=Math.min(100,r.energy+15);
          reward((gain>30?'熟客多送一碗豆浆！':'热包子下肚！')+' 饱腹 '+Math.round(r.hunger)+'　体力 '+Math.round(r.energy));
        },r.hunger<100 || r.energy<100);
        break;
      }
      case 'guard':
        ui.message(familiar?'熟面孔了，下次直接过。':said?'帮你留了个印象。再登记一次就算熟人。':f.line);
        if (!said) action('打招呼，报上工号',()=>{
          visit(r,key);
          reward(score(r,key)>=2?'门卫记住了你，进云顶豪庭直接放行。':'再来一天或完成一次门口登记，就能走熟人通道。');
        });
        break;
      case 'coder':
        if (said) ui.message('今天就这一单。哥，明天给你介绍新的私活。');
        else {
          const [problem,a,b,correct]=tickets[(day-1)%tickets.length];
          ui.message(f.line);
          ui.add('div',ui.sheet,problem,'friend-result');
          ui.message('占用 12 分钟。解决问题得 ¥'+(familiar?14:10)+'，解决不了收 ¥3 排查费。');
          [a,b].forEach((title,i)=>action(title,()=>{
            visit(r,key);
            const amount=i===correct?(familiar?14:10):3;
            dispatch.advance(r,12);credit(r,amount);
            reward((i===correct?'修好了！私活到账':'没修好，排查费')+' +¥'+amount+' · 余额 ¥'+r.cash);
          },true,false));
        }
        break;
      case 'chief': {
        ui.message(f.line);
        if (today(r,r.bayTrial)) ui.message('挑战中 · '+status(r));
        else if (r.bayTrial?.day!==day && r.minute+180<=1500) {
          ui.message('三小时内亲自送完两单，奖 ¥10。首次达标还能拿到招募邀请。');
          action('接受站长挑战',()=>{
            visit(r,key);r.bayTrial={day,from:ownJobs(r),until:r.minute+180,done:false};
            ui.commit();ui.close();ui.note('挑战开始 · 180 分钟送完两单',3200);
          });
        } else ui.message('本日挑战结束，明天见。');
        // 与夜间招募共用每日一次和五人上限；三人时同步触发既有职业结局。
        if (r.crewInvite) {
          ui.message('招募邀请：每人每小时帮跑一单，分你 ¥1。已组队 '+r.team+'/5。');
          const hired=r.evening.hireDay===day;
          action(r.team>=5?'已满员':hired?'明天再招人':'邀请骑手入队 · ¥30',()=>{
            r.team++;r.cash-=30;r.evening.hireDay=day;
            if (r.team===3 && !r.endings.includes('骑手站长')) r.endings.push('骑手站长');
            reward('新伙伴加入！'+(r.team===3?'解锁「骑手站长」。':'现有队员 '+r.team+' 人。'));
          },r.cash>=30 && !hired && r.team<5,false);
        }
        break;
      }
    }
    ui.option('查看朋友',()=>roster(r,ui));
  }
  return {draw,pick,near,nameAt,open,greet,status,tick,valid};
})();

// src/calls.js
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
    last=Date.now();
    updateClock(event);
    card.hidden=false;
    card.parentElement.classList.add('radio-live');
  }

  // 只刷新倒计时，不重建按钮；最后 5 秒变色，避免来电闪烁影响骑行。
  function updateClock(event) {
    const now=Date.now();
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

// src/shops.js
// 取餐场景：叫号、归还错餐与备餐进度随订单保存；快速取餐同样消耗真实的剩余出餐时间。
const shops = (() => {
  'use strict';

  // 取餐架、围裙和招牌共用店铺色。配方中的序号是原料下标，桌上顺序随订单轮换。
  const stores = {
    1:{color:'#ba5532',task:'摊煎饼',items:['面饼','鸡蛋','薄脆'],recipe:[0,1,1,2],snack:'豆浆'},
    5:{color:'#b33738',task:'分装汤面',items:['面条','牛肉','汤包'],recipe:[0,1,2],snack:'小碗面'},
    6:{color:'#437768',task:'封杯',snack:'芋圆'},
    10:{color:'#c13557',task:'装袋',items:['鸡桶','薯条','酱包'],recipe:[0,1,2],snack:'鸡腿'},
    13:{color:'#82416b',task:'烤串',items:['翻面','刷油','撒料'],recipe:[1,0,2],snack:'羊肉串'}
  };
  const ink='#36233a', paper='#fff5cd', amber='#ffbc46', mint='#83ffcd';
  const number = n => String(n%999+1).padStart(3,'0');

  // 厨房只画在柜台后方。店内小物件不占用玩家能走动的地面，点餐袋就能走到架前。
  function kitchen(api,store,c,t) {
    const {rect:b,text,person,o}=api;
    const color=store.color;
    // 条纹雨篷、灯箱和灶台。玻璃窗下的厨师戴着白帽。
    b(c,0,0,320,40,'#532f47');
    b(c,0,10,320,25,'#a75640');
    for(let x=0;x<320;x+=16) {
      const stripe=x%32 ? paper : color;
      b(c,x,0,16,7,stripe);
      b(c,x+1,7,14,3,stripe);
      b(c,x+2,10,12,2,'#663240');
    }
    b(c,11,14,86,21,ink);
    b(c,13,16,82,17,color);
    text(c,dispatch.title(o.from),54,24,paper,12);
    b(c,107,14,89,24,ink);
    b(c,109,16,85,19,'#497190');
    b(c,109,16,85,2,'#79b7c4');
    for(const x of [114,121,128,176,183]) {
      b(c,x,20,3,7,ink);
      b(c,x-1,26,5,5,'#c5f4e3');
    }
    person(c,150,42,color,ink);
    b(c,142,15,16,4,paper);
    b(c,144,12,12,4,'#fffdf3');
    b(c,143,19,14,2,'#e9ceb0');

    // 饮品柜、煎锅和调料架，热气随场景时间缓慢上升。
    b(c,256,12,58,25,ink);
    b(c,258,14,54,19,'#356272');
    for(let i=0;i<5;i++){
      const x=263+i*10;
      b(c,x+1,19,3,5,paper);
      b(c,x,23,6,9,[color,amber,mint][i%3]);
      b(c,x+1,24,2,6,paper);
    }
    if(o.from===6) {
      b(c,209,14,31,24,ink);
      b(c,211,16,27,9,'#99c6ce');
      b(c,213,18,10,4,mint);
      b(c,218,27,10,8,'#eb9d66');
      b(c,216,26,14,2,paper);
    } else {
      b(c,207,27,34,9,'#bcc8cb');
      b(c,204,25,40,3,ink);
      b(c,212,29,4,5,paper);
      for(let i=0;i<3;i++) {
        const n=(Math.floor(t*8)+4*i)%12;
        b(c,215+7*i+(n%4<2?1:0),21-n,2,4,n<8?paper:'#dca487');
      }
    }

    // 给餐袋上方留出一整行号码牌，窄屏下也能看清架位和原料。
    b(c,0,36,320,52,ink);
    b(c,0,38,320,40,'#ffdf9d');
    b(c,0,77,320,3,'#ea9256');
    b(c,0,81,320,5,color);
    b(c,0,88,320,3,'#33234250');
    for(let x=0;x<320;x+=40)b(c,x,82,2,4,ink);
    for(const x of [22,298]) {
      b(c,x-12,117,24,4,'#281e3f40');
      b(c,x-10,111,20,7,'#91444a');
      b(c,x-12,108,24,4,ink);
      b(c,x-11,108,22,2,amber);
      b(c,x-9,100,18,8,'#266458');
      b(c,x-12,97,8,6,'#55ae69');
      b(c,x+3,95,8,10,'#55ae69');
      b(c,x-5,92,8,14,'#8acd5d');
      b(c,x-3,92,3,8,'#b9e474');
    }
    // 隔开候餐区和堂食区，客人随门店换餐。入口留空，避免与可操作的招牌重叠。
    for(const x of [39,281]) {
      person(c,x+(x<160?17:-17),141,x<160?'#539db6':'#de774f',x<160?ink:'#763d46');
      b(c,x-25,154,50,3,'#472d4750');
      for(const dx of [-20,14])b(c,x+dx,146,6,9,ink);
      b(c,x-24,134,48,14,ink);
      b(c,x-22,135,44,10,'#bd6143');
      b(c,x-22,136,44,6,'#e99053');
      b(c,x-17,128,6,10,paper);
      b(c,x-18,128,8,2,store.color);
      b(c,x-14,125,2,3,ink);
      b(c,x+1,133,17,5,paper);
      b(c,x+3,137,13,3,'#b5d6d8');
      b(c,x+4,131,11,3,amber);
      b(c,x+9,130,4,2,'#4a9859');
    }
  }

  // 纸袋有编号贴、折痕和提手。识别技能只标自己的单，拿错时则只标归还架位。
  function bag(api,c,x,color,lit,wrong,waiting) {
    const {rect:b}=api;
    b(c,x-19,67,38,3,'#b36650');
    if(lit)b(c,x-18,53,36,16,wrong?'#ff8363':mint);
    if(wrong) {
      api.text(c,'放回',x,61,ink,10);
      return;
    }
    if(waiting){
      b(c,x-11,62,22,5,'#c07751');
      b(c,x-8,59,16,4,'#e49e62');
      b(c,x-2,56,4,3,ink);
      return;
    }
    b(c,x-5,51,10,6,ink);
    b(c,x-3,53,6,3,'#ffdf9d');
    b(c,x-13,55,26,15,ink);
    b(c,x-11,57,22,11,'#ffd17c');
    b(c,x+6,57,5,11,'#dd8648');
    b(c,x-11,57,22,2,'#fff4bb');
    b(c,x-8,60,11,6,paper);
    b(c,x-6,61,7,2,color);
    b(c,x-6,64,4,1,ink);
  }

  // 备餐盘上绘制各店实际使用的食材，避免把配餐过程做成又一个文字菜单。
  function ingredient(api,c,x,id) {
    const {rect:b,o}=api;
    b(c,x-23,55,46,14,ink);
    b(c,x-21,57,42,10,paper);
    if(o.from===1) {
      for(const d of [-8,0,8]) {
        b(c,x+d-5,58,10,8,id===1?'#fffdf9':'#ef9c44');
        b(c,x+d-3,60,6,id===2?2:4,id===2?'#b45634':amber);
      }
    } else if(o.from===10) {
      b(c,x-12,57,24,10,'#ef4740');
      for(const d of [-8,0,8]) {
        b(c,x+d-2,57,3,10,paper);
        b(c,x+d-3,52+id*3,id===1?3:6,7,id===2?'#752738':amber);
      }
    } else if(o.from===13){
      for(const d of [-12,0,12]){
        b(c,x+d-1,52,2,17,'#885037');
        for(let i=0;i<3;i++)b(c,x+d-4,53+i*4,8,3,['#be6834','#f3b23a','#84342e'][id]);
      }
    } else {
      for(let i=0;i<5;i++){
        b(c,x-16+i*7,58+i%2,5,6,[amber,'#994332','#dd782e'][id]);
        b(c,x-16+i*7,59+i%2,3,2,['#ffeb93','#e4875e','#fff2bd'][id]);
      }
    }
  }

  // 每次刷新根据订单还原取餐架或配餐台。只保存选择与进度，不持久化标签、函数或动画。
  function scene(api) {
    const {r,o,state:s,play,advance,save,refresh,say,finish,leave}=api;
    const store=stores[o.from];
    const correct=(o.id*3+o.from+r.day)%4;
    const tickets=[0,1,2,3].map(i=>number(o.id*7+o.from+(i-correct+4)%4*3));
    const has=id=>r.skills.includes(id) && r.devBug!==id;
    // wrong 是原餐架下标（0～3，0 也有效）；只有放回原位才删除，切单或退出后继续归还。
    const wrong=Number.isInteger(s.wrong) && s.wrong>=0 && s.wrong<4 && s.wrong!==correct;
    const regular=dispatch.menu.reduce((n,row,i)=>n+(row[1]===o.from?r.visits[i]:0),0)>=2;
    // 旧存档没有出餐时刻，从第一次进店开始算。送完同店两单后，老板只提前一次。
    if(!Number.isFinite(o.readyAt)) o.readyAt=r.minute+o.wait;
    if(regular && !s.priority) {
      s.priority=true;
      o.readyAt=Math.max(0,o.readyAt-5);
      save();
    }
    const remaining=()=>Math.max(0,Math.ceil(o.readyAt-r.minute));
    const waiting=remaining()>0;
    const live=()=>r.orders.includes(o) && !o.picked;
    const scene={
      title:dispatch.title(o.from)+' · '+tickets[correct],
      hint:'',actions:[],spots:[],draw,
      quickLabel:waiting?'等好取走':'快速取餐',
      quick:()=>take(true)
    };

    // 状态切换后再播提示，避免刷新把“拿错袋”的提示盖掉。
    function change(note) {
      save();
      refresh();
      if(note)say(note);
    }
    function action(label,act) {
      scene.actions.push({label,act});
    }
    // 快速取餐会补足尚未出餐的时间；错餐一旦拿起就必须先放回原位。
    function take(quick) {
      if(!live())return;
      if(wrong)return say('先把 '+tickets[s.wrong]+' 放回原位。');
      if(remaining() && !quick)return say('老板：还在锅里呢，来帮个忙？');
      if(remaining()) advance(remaining());
      o.readyAt=0;
      o.wait=0;
      finish();
    }
    // 保留一次误取惩罚，直到主动走回原架归还，读档或换单都不会重抽号码。
    function check(i) {
      if(!live())return;
      if(wrong) {
        if(i!==s.wrong)return say('拿反了！放回 '+tickets[s.wrong]+' 号架。');
        delete s.wrong;
        return change('放回去了。找 '+tickets[correct]+' 号！');
      }
      if(i===correct || remaining())return take(false);
      s.wrong=i;
      advance(1);
      play('back');
      change('拿错了！耗时 1 分钟，点原架归还。');
    }
    // 帮忙只结算一次。已出餐也可做一回，老板会给一口试吃。
    function packed() {
      if(!live() || s.packed)return;
      const saved=remaining();
      s.prep=false;
      s.packed=true;
      r.hunger=Math.min(100,r.hunger+5);
      o.readyAt=0;
      o.wait=0;
      play('confirm');
      change((saved?'省了 '+saved+' 分钟 · ':'')+'试吃 +5，取 '+tickets[correct]+' 号！');
    }

    // 封口机按一次，指针对齐绿色热封区才算成功。失败可马上重试，也能随时交给店员。
    let phase=0;
    const cursor=()=>Math.round(160-95*Math.cos(phase*2.4));
    function seal() {
      if(Math.abs(cursor()-160)<=36)return packed();
      play('back');
      say('胶膜没压稳，指针进绿区再按！');
    }
    // 配方进度只认已经正确完成的步数。鸡桶在底，汤面分开，双蛋要打两次。
    function mix(index) {
      if(!live() || s.packed)return;
      if(index!==store.recipe[s.step]) {
        play('back');
        return say('老板：下一步是'+store.items[store.recipe[s.step]]+'。');
      }
      ++s.step;
      if(s.step===store.recipe.length)return packed();
      play('ping');
      change('下一步，点「'+store.items[store.recipe[s.step]]+'」。');
    }

    // 厨房操作既能点图内的原料，也能用按钮直接操作，给小屏保留足够大的触控区。
    function prepare() {
      scene.title=store.task+' · '+tickets[correct];
      if(o.from===6) {
        // 整条色带、标签和 E 都在按下时判定，避免骑手走过去时错过绿区。
        scene.hint='指针进绿区时，点色带或按 E 压膜！';
        scene.primary={x:160,y:93,label:'压膜',labelY:46,lit:true,act:seal,instant:true,prompt:'压膜',radius:102};
        scene.spots=[scene.primary];
        scene.update=dt=>{phase+=dt;};
        action('按下封口机',seal);
      } else {
        if(!Number.isInteger(s.step) || s.step<0 || s.step>=store.recipe.length)s.step=0;
        scene.hint=(s.step+1)+'/'+store.recipe.length+' · '+store.recipe.map((i,k)=>k===s.step?'【'+store.items[i]+'】':store.items[i]).join(' → ');
        for(let k=0;k<3;k++){
          const i=(o.id+k)%3,label=store.items[i],act=()=>mix(i);
          scene.spots.push({x:70+90*k,y:93,label,labelY:45,act});
          action(label,act);
        }
      }
      action('回取餐架',()=>{s.prep=false;change('返回取餐架 · '+tickets[correct]+' 号');});
    }
    // 原地等待、催餐和切另一单各是不同的时间取舍；提前出餐会同步到快速取餐按钮。
    function rack() {
      function setHint(){
        const status=waiting ? (has(9)?'还需 '+remaining()+' 分，帮忙可提前':'帮忙备餐或原地等餐') :
          has(8)?'点 OCR 标记的 '+tickets[correct]+' 号':'点 '+tickets[correct]+' 号取餐'+(s.packed?'':'，可先帮忙');
        scene.hint=wrong?'拿错了，点 '+tickets[s.wrong]+' 号架或按 E 归还':(regular?'熟客优先 · ':'')+status;
      }
      setHint();
      scene.spots=tickets.map((label,i)=>({
        x:55+70*i,y:93,label,labelY:45,act:()=>check(i),
        lit:wrong?i===s.wrong:has(8) && i===correct
      }));
      if(wrong) {
        scene.quick=false;
        scene.urgent=true;
        scene.primary=scene.spots[s.wrong];
        scene.primary.prompt='归还 '+tickets[s.wrong];
        return;
      }
      if(!s.packed)action('帮忙'+store.task,()=>{
        s.prep=true;
        change('帮忙提前出餐，送一份试吃。');
      });
      if(waiting) {
        if(!s.asked)action('催餐',()=>{
          if(s.asked || !live())return;
          s.asked=true;
          o.readyAt=Math.max(0,o.readyAt-4);
          change(remaining()?'商家：「马上好了，再等两分钟。」':'老板：先给你做！做好了。');
        });
        action('原地等餐',()=>{
          if(!live())return;
          advance(remaining());
          change(s.asked?'这句话怎么跟我以前跟产品经理说的一样？':'餐好了，记得看号码！');
        });
        // 有并单时直接切换追踪。离店不重置准备进度；无并单也可以出去接单。
        const other=r.orders.find(item=>item!==o && item.picked) || r.orders.find(item=>item!==o);
        if(other)action('先送另一单',()=>{
          if(!r.orders.includes(other))return;
          r.focus=other.id;
          r.pin=null;
          save();
          leave();
        });
        // 倒计时只改文案，保留键盘焦点。出餐时再更新整排按钮并通知玩家。
        let start=remaining();
        scene.update=()=>{
          const now=remaining();
          if(!now){play('ping');return change('餐好了！取 '+tickets[correct]+' 号。');}
          if(has(9) && now!==start){start=now;setHint();}
        };
      }
      // 同一天只领一顿，避免进出店铺无限补给。预留给“先送另一单”的按钮优先。
      if(regular && r.shopMealDay!==r.day && scene.actions.length<4)action('蹭顿'+store.snack,()=>{
        if(r.shopMealDay===r.day || !live())return;
        r.shopMealDay=r.day;
        r.hunger=Math.min(100,r.hunger+24);
        change('老板：老熟人，送你一份'+store.snack+'！饱腹 +24');
      });
    }

    // 沿用室内引擎的逻辑像素坐标。配餐台和取餐架在同一柜台位置切换。
    function draw(c,t) {
      kitchen(api,store,c,t);
      // 入口的叫号屏常亮，只写当下要做的一步；反馈信息仍由场外提示显示。
      const b=api.rect;
      const prompt=wrong?'请归还 '+tickets[s.wrong]+' 号':s.prep?
        o.from===6?'进绿区就按下':'下一步 · '+store.items[store.recipe[s.step]]:
        waiting?'备餐中 · 可帮忙':'请取 '+tickets[correct]+' 号餐';
      b(c,89,163,142,17,ink);
      b(c,91,165,138,13,wrong?'#a93540':ink);
      for(const x of [93,224])b(c,x,170,3,3,paper);
      api.text(c,prompt,160,171,wrong?paper:'#ffe46c',12);
      c.save();
      c.translate(0,6);
      if(!s.prep) {
        scene.spots.forEach(({x,lit},i)=>bag(api,c,x,store.color,lit,wrong && s.wrong===i,waiting));
      } else if(o.from===6) {
        b(c,58,55,204,15,ink);
        b(c,61,58,198,9,'#da5e54');
        b(c,124,58,73,9,mint);
        b(c,cursor()-3,53,7,19,ink);
        b(c,cursor()-1,54,3,17,paper);
      } else {
        scene.spots.forEach(({x},k)=>ingredient(api,c,x,(o.id+k)%3));
      }
      c.restore();
    }

    if(s.prep && !wrong && !s.packed)prepare();
    else rack();
    return scene;
  }
  return {scene};
})();

// src/doors.js
// 下车后最后一百米。只走路、问路和找人；真正的改址、取消、剧情和收钱仍由街上的订单处理。
const doors = (() => {
  'use strict';
  const ink='#202641',navy='#394765',paper='#fff7de',gold='#ffcf56',teal='#238b85',red='#c44745';
  const xs=[56,160,264]; // 三扇门中心线，留足触屏点击空间。

  // 按订单当前送达点创建场景。state 只记本次登楼的进度，改址后由步行引擎分配新的一份。
  function scene(api) {
    const {r,o,state:s,player,rect:b,text,person}=api;
    const id=o.to, name=dispatch.title(id);
    const cached=r.skills.includes(3) && r.doors.includes(id);
    const sample=o.id%3; // 号码、衣服颜色从订单号确定，退出再进仍是同一位顾客。
    // 互动坐标取骑手站位；门窗从墙顶算起，人物只覆盖自己所在的一小块。
    const spot=(x,y,label,act,lit=false)=>({x,y,label,act,lit,top:y>120?y-36:10,radius:33});
    const action=(label,act)=>({label,act});

    // 换楼层或开门时玩家从下一段路底部继续，禁止旧的自动寻路穿过关卡。
    function enter(stage) {
      s.stage=stage;
      api.move(160,151);
      api.play('confirm');
      api.save();
      api.refresh();
    }
    // 走错门只损失游戏时间，仍可原地修正；未完成的订单绝不交给结算。
    function wrong(message) {
      api.advance(1);
      api.play('back');
      api.say(message+' · 耽误 1 分钟');
    }
    // 室内已经实际走过，去掉原来一键送达的模拟进楼耗时。快速按钮则沿用旧规则。
    function deliver() {
      o.stairs=0;
      api.finish();
    }
    // 缓存过的正确点位高亮，首次登门仍能从备注或 NPC 对话判断去处。
    function pick(i,label,answer,miss,y=96) {
      return spot(xs[i],y,label,i===answer?deliver:()=>wrong(miss),cached && i===answer);
    }

    // 同一套像素砖、蓝玻璃和阴影贯穿楼道、院墙与办公室，便于玩家看清脚下可走范围。
    function floor(c,tile='#dcd8c7',joint='#bbb9b5') {
      b(c,0,59,320,121,joint);
      for(let y=60;y<180;y+=12) for(let x=y%24?0:-12;x<320;x+=24){
        b(c,x,y,23,11,tile);
        b(c,x,y,22,1,'#ffffff49');
        if((x+y)%5===0)b(c,x+4,y+6,3,1,joint);
      }
      b(c,0,59,320,6,'#2b34502b');
    }
    function windowPane(c,x,y,w=29,h=23) {
      b(c,x-1,y-1,w+2,h+3,ink); b(c,x,y,w,h,'#47779d');
      b(c,x+1,y+2,w-2,Math.floor(h*.55),'#7ec6da');
      for(let k=0;k<6;k++) b(c,x+4+k*2,y+13-k*2,4,2,'#bfeff0');
      b(c,x+Math.floor(w/2),y,2,h,navy); b(c,x,y+h,w,2,paper);
    }
    // 花盆是可穿过的边缘装饰，不会卡住从按钮或触屏自动走来的小人。
    function planter(c,x,y) {
      b(c,x-12,y,24,3,'#2125404a');
      b(c,x-11,y-9,22,10,ink);b(c,x-10,y-8,20,7,'#b05a3c');
      b(c,x-11,y-8,21,2,'#f1a758');
      for(let i=-1;i<=1;i++) {
        const u=x+i*7-4,v=y-15+Math.abs(i)*3;
        b(c,u-1,v,10,5,ink);b(c,u,v-2,8,6,'#226b59');
        b(c,u,v-2,6,4,'#6fc453');b(c,u+1,v-4,3,3,i?gold:'#ff7782');
      }
    }
    // 三扇门既能表现远处楼栋，也可切为近景住户防盗门，室外才有玻璃窗和防雨沿。
    function row(c,wall,trim,inside=false) {
      b(c,0,0,320,60,wall);
      floor(c);
      for(const x of xs) {
        b(c,x-52,0,3,59,'#23294744');b(c,x-49,0,1,59,'#ffffff66');
        if(!inside) {
          for(const dx of [-45,20]) windowPane(c,x+dx,22,23,20);
        } else {
          b(c,x+23,26,7,11,navy);b(c,x+25,28,3,3,gold);
          b(c,x-41,33,13,12,ink);b(c,x-40,34,11,10,red);b(c,x-39,36,9,2,paper);
        }
        b(c,x-17,10,34,51,ink);b(c,x-15,12,30,47,trim);
        b(c,x-13,14,26,43,'#ffffff25');b(c,x-12,15,24,20,inside?'#462e4750':navy);
        if(!inside) { b(c,x-10,17,20,16,'#5aa5c2');b(c,x-1,15,2,40,ink); }
        b(c,x+8,38,4,2,gold);b(c,x-20,61,40,3,navy);
        b(c,x-9,69,18,7,trim);b(c,x-7,70,14,1,'#ffdf98');
      }
      b(c,0,0,320,6,navy);b(c,0,1,320,2,trim);
      for(const x of [16,108,212,304])planter(c,x,80);
    }

    // 背景天际线、草坪和白色围栏。校门、野餐地、门岗按各自位置再叠加标志物。
    function yard(c) {
      b(c,0,0,320,58,'#72cdf0'); b(c,12,12,51,6,paper);b(c,26,8,19,4,paper);
      b(c,240,8,41,5,paper); b(c,257,5,16,3,paper);
      for(let x=0;x<320;x+=19) {
        const y=10+(x*3)%21;
        b(c,x,y,18,38,'#64a5c7');
        for(let u=2;u<15;u+=5) b(c,x+u,y+4,3,6,'#97e1e0');
        b(c,x-3,35-y%6,21,15,'#4baf67');
      }
      b(c,0,44,320,32,'#358353');
      for(let x=0;x<320;x+=8) b(c,x,41,3,18,paper);
      b(c,0,44,320,3,'#d6edf2'); b(c,0,56,320,2,paper);
      floor(c,'#e0d4bc','#bdb5a7');
    }

    // 狗头朝追逐方向翻转，腿交替腾空，停下时也会摇尾巴。
    function puppy(c,d,t) {
      c.save();
      c.translate(Math.round(d.x),Math.round(d.y));
      c.scale(d.right?1:-1,1);
      const paw=d.active && Math.sin(t*20)>0 ? 2 : 0;
      b(c,-13,0,26,3,'#35364a4a');
      b(c,-11,-5,4,5,ink);b(c,4,-5,4,5,ink);
      b(c,-7,-5,3,5-paw,ink);b(c,1,-5,3,3+paw,ink);
      b(c,-13,-12,22,10,ink);b(c,-12,-11,20,7,'#e98737');
      b(c,-12,-7,18,3,'#ffedb3');b(c,2,-12,3,9,red);
      b(c,-16,-12,5,5,ink);b(c,-17,-15+Math.round(Math.sin(t*9)),4,6,'#e98737');
      b(c,2,-18,12,12,ink);b(c,12,-13,5,6,ink);b(c,4,-17,9,10,'#ffb855');
      b(c,2,-20,5,7,ink);b(c,10,-15,2,3,ink);b(c,11,-11,5,3,paper);
      b(c,15,-13,3,3,ink);b(c,12,-8,2,3,'#f65a60');
      if(d.active) {b(c,7,-33,3,7,red);b(c,7,-24,3,3,red);}
      c.restore();
    }

    // 南门是小狗的领地。踏进或主动调查都会触发实追，跑出院门即脱身；追上只罚一次。
    function gate() {
      const d={x:287,y:103,right:false,active:false,bark:1.1};
      function chase() {
        if(d.active || s.dogGone) return;
        d.active=true;
        // 追逐时才突出逃生方向，点北门或按 E 仍需骑手实际跑到门口。
        scene.primary=scene.spots[0];
        scene.urgent=true;
        scene.hint='小狗追来了！点左边北门或按 E 跑开。';
        api.play('ping');api.say('汪！快往左边北门跑！');
      }
      const scene={
        title:'老小区 · 从哪儿进？',hint:'「3 栋 502，走北门！南门那条狗追外卖员。」',
        spots:[{...spot(56,99,'北门',()=>enter('blocks'),cached),prompt:'跑向北门'},spot(264,99,'南门',()=>{
          if(s.dogGone) api.say('门上了锁。北门在左边！'); else chase();
        })],
        update(dt) {
          if(s.dogGone)return;
          if(Math.hypot(player.x-264,player.y-99)<24) chase();
          if(!d.active)return;
          // 先叫一声再追，给触屏玩家时间去点北门。
          if(d.bark>0){d.bark-=dt;return;}
          const dx=player.x-d.x,dy=player.y-d.y,dist=Math.hypot(dx,dy);
          if(dist<13) {
            s.dogGone=true;
            scene.urgent=false;
            scene.hint='狗被拉住了。走北门，找 3 栋 502。';
            api.move(132,145);wrong('「旺财！松开他的裤脚！」快走北门');
            api.save();
          } else {
            const step=Math.min(1,dt*64/dist);
            d.x+=dx*step;d.y+=dy*step;d.right=dx>0;
          }
        },
        draw(c,t) {
          yard(c);
          for(const x of [56,264]) {
            b(c,x-33,19,66,46,ink);b(c,x-30,21,60,42,'#b86045');b(c,x-23,29,46,34,ink);
            b(c,x-21,31,42,31,x===56?'#427862':navy);
            for(let k=-35;k<36;k+=6)b(c,x+k,13,5,9,red);
            b(c,x-38,21,77,3,ink); b(c,x-37,19,74,2,'#f98043');
            if(x===264) for(let k=-19;k<21;k+=6)b(c,x+k,30,2,32,'#b5bfca');
          }
          windowPane(c,120,17,80,30);
          b(c,119,42,82,18,'#894e48');text(c,'幸福里',160,51,paper);
          for(const x of [16,100,220,304])planter(c,x,82);
          if(!s.dogGone) puppy(c,d,t);
        }
      };
      return scene;
    }

    // 楼栋和住户分别核对，门牌错误时不会误交餐或重新收取爬楼耗时。
    function flats(luxury) {
      const atDoor=s.stage==='hall', number=luxury?101:502;
      const labels=atDoor?(luxury?['102','103','101']:['501','502','503']):
        (luxury?['6 栋','5 栋','7 栋']:['1 栋','2 栋','3 栋']);
      const goal=atDoor?String(number):(luxury?'6 栋':'3 栋');
      return {
        title:name+' · '+(atDoor?(luxury?'一楼':'五楼'):'找楼栋'),
        hint:atDoor?'「到了！敲一下 '+number+' 的门，别按隔壁的。」':
          (luxury?'「北门直走，6 栋 101。」':'「3 栋 502，电梯坏了，只能走楼梯。」'),
        spots:labels.map((label,i)=>spot(xs[i],100,label,()=>{
          if(label!==goal)return wrong(atDoor?'大爷：「我牙不好，没点这份。」':'这栋不对，再看看门口的楼号');
          if(atDoor)return deliver();
          enter(luxury?'hall':'stairs');
        },cached && label===goal)),
        draw(c) { row(c,luxury?'#f4d89f':'#d2a285',luxury?teal:'#974749',atDoor); }
      };
    }

    // 每段楼梯代表一层，上完最后一级才扣体力；途中离开不重复扣费。
    function stairs() {
      let elapsed=0;
      function top() {
        api.advance(cached?1:2);
        r.energy=Math.max(0,r.energy-1);
        o.stairs=0;
        enter('hall');
        api.say('一口气爬上五楼，体力 −1。找 502！');
      }
      // 点击和自动到顶共用结算，提前跳过动画也只结算一次。
      const end={...spot(272,86,'5 楼',top,true),instant:true,prompt:'跳过动画'};
      return {
        title:'3 栋 · 爬楼梯',hint:'上楼后找 502，点「5 楼」或按 E 跳过动画。',
        spots:[end],primary:end,
        update(dt) {
          elapsed+=dt;
          if(elapsed>=1.7)return top();
          const i=Math.floor(elapsed*10);
          api.move(48+i*14,153-4*i-(i%2));
        },
        draw(c) {
          b(c,0,0,320,180,'#efc591');b(c,0,81,320,99,teal);
          for(let x=16;x<320;x+=72)windowPane(c,x,9,44,30);
          for(let i=0;i<=16;i++) {
            const x=40+i*14,y=154-4*i;
            b(c,x,y,14,180-y,navy);b(c,x,y,14,5,'#b3abb0');b(c,x,y,14,2,paper);
            b(c,x,y-45,14,4,'#9c433e');
            if(i%4===0){
              b(c,x,y-42,3,42,ink);
              b(c,x-6,y-66,26,16,navy);text(c,(1+i/4)+'F',x+7,y-58,gold);
            }
          }
          b(c,278,89,42,91,navy);b(c,278,89,42,2,paper);
        }
      };
    }

    // 云顶豪庭：第一次要向门岗报出本单尾号。熟人直接进院，陌生人可看登记牌再作答。
    function security() {
      const codes=['037','105','279'];
      const checked=s.stage==='register';
      function register(i) {
        if(i!==sample)return wrong('保安：「请核对骑手单号。」');
        neighbors.greet(r,'guard');
        enter('blocks');api.say('登记成功 · 找 6 栋 101');
      }
      return {
        title:'云顶豪庭 · '+(checked?'登记':'北门'),select:checked?'选尾号':null,
        hint:checked?'「尾号 '+codes[sample]+'，在登记机上选这个号码。」':'「门禁要登记，先点保安亭，再去 6 栋 101。」',
        spots:[spot(82,99,'保安亭',()=>checked?api.say('在下方选本单尾号。'):enter('register'),!checked),
          spot(231,96,'门禁',()=>api.say('红灯亮着，先去左边保安亭登记。'))],
        actions:checked?codes.map((code,i)=>action('尾号 '+code,()=>register(i))):[],
        draw(c) {
          yard(c);
          b(c,31,7,102,63,ink);b(c,33,9,98,59,'#d1bf88');windowPane(c,39,15,85,35);
          b(c,25,4,114,7,navy);b(c,26,4,112,2,gold);
          person(c,82,51,'#2e68ac');b(c,73,26,18,4,navy);b(c,80,27,5,2,gold);
          b(c,39,48,85,4,ink); b(c,102,37,14,11,navy);b(c,104,39,10,7,'#6be5cd');
          b(c,169,29,17,43,ink);b(c,171,31,13,39,gold);
          b(c,174,34,7,6,red);b(c,182,47,104,9,ink);b(c,183,48,102,7,paper);
          for(let x=184;x<281;x+=16)b(c,x,48,8,7,red);
          planter(c,16,88);planter(c,302,88);
        }
      };
    }

    // 写字楼的两部电梯分别停靠 A 座和 B 座；叫梯后请玩家自己挑楼层，目的楼层由收货地址决定。
    function lift(former) {
      const unit=former?'A 座':'B 座',target=former?8:12;
      const riding=s.stage==='lift',waiting=s.stage==='waiting';
      let wait=0;
      const floors=[8,10,12];
      function call(correct) {
        if(!correct)return wrong('电梯不通，去 '+unit+' 那部');
        if(riding)return api.say('电梯到了，点下方 '+target+' 楼按钮。');
        if(!waiting)enter('waiting');
      }
      return {
        title:name+' · '+(riding?'选楼层':waiting?'等电梯':'电梯厅'),
        hint:(riding?'点下方楼层按钮':waiting?'电梯正在下行，请稍等':'点对应电梯叫梯')+' · '+unit+' '+target+' 楼'+(former?'，给研发组送下午茶。':'，送到前台。'),
        update(dt) {
          // 到梯后才显示选层按钮，等候期间重复按同一部电梯不会重新排队。
          if(!waiting)return;
          wait+=dt;
          if(wait>=.95){
            // 已实等到电梯，之后即使改用快速送达也不再收整段等梯时间。
            o.stairs=0;
            api.advance(1);enter('lift');api.play('ping');
          }
        },
        spots:[spot(83,97,'A 座',()=>call(former),cached && former),
          spot(237,97,'B 座',()=>call(!former),cached && !former)],
        select:riding?'选楼层':null,
        actions:riding?floors.map(n=>action(n+' 楼',()=>{
          if(n!==target)return wrong('这层是财务室，回电梯再选一次');
          enter('office');
        })):[],
        draw(c,t) {
          b(c,0,0,320,60,'#758ba9');floor(c,'#cadde5','#9eb4c3');
          for(let x=0;x<320;x+=26)b(c,x,0,1,59,navy);
          for(const x of [83,237]) {
            const open=riding && (x===83)===former;
            b(c,x-34,10,68,52,ink); b(c,x-32,12,64,48,'#bdcddb');
            b(c,x-29,13,58,46,open?navy:'#8195ad');
            if(open) {
              b(c,x-26,14,52,35,'#f2d593');b(c,x-26,35,52,3,'#a16e4b');
              b(c,x-21,15,42,3,paper);
            } else {
              b(c,x-1,14,2,46,ink);b(c,x-24,14,4,45,'#adbdc9');
            }
            const display=waiting && (x===83)===former?'↓ '+Math.max(1,6-Math.floor(wait*6)):'↑ '+(2+Math.floor(t)%7);
            b(c,x-18,0,36,14,ink);text(c,open?'1F':display,x,7,open?'#70ff99':gold);
            b(c,x+37,30,7,14,ink);b(c,x+39,32,3,4,gold);b(c,x+39,38,3,4,red);
          }
          planter(c,160,69);
        }
      };
    }

    // 前公司保留原工位彩蛋；走到接收人身边才触发已有前同事、老板或修电脑事件。
    function office(former) {
      const labels=former?['老工位','研发组','会议室']:['会议室','茶水间','前台'];
      return {
        title:name+(former?' · 8 楼':' · 12 楼'),
        hint:former?'「把奶茶送到研发组。左边是你从前的工位。」':'「放在最右边的前台。顺便问个网络问题……」',
        spots:labels.map((label,i)=>former && !i ?
          spot(xs[i],108,label,()=>api.say('屏保还写着你的座右铭：「本地跑着没问题。」')):
          pick(i,label,former?1:2,'门上写着「正在开会，禁止投喂」',108)),
        draw(c,t) {
          b(c,0,0,320,60,'#456688');floor(c,'#a7c1ca','#87a5b8');
          for(let x=6;x<320;x+=52)windowPane(c,x,5,46,33);
          for(const x of xs) {
            const y=53;
            if(!former || x!==56)person(c,x+18,y+8,x===160?'#788ded':teal);
            b(c,x-38,y+4,76,17,ink);b(c,x-37,y+9,74,10,'#ab5e47');b(c,x-37,y+5,74,6,'#f0b568');
            b(c,x-23,y-13,25,17,ink);b(c,x-13,y+4,4,3,ink);
            for(let i=0;i<4;i++)b(c,x-20,y-10+i*3,5+(x+i)%9,1,i%2?gold:'#5bddda');
            if(Math.sin(t*5)>0)b(c,x-14,y-1,2,1,paper);
            b(c,x+28,y,7,6,paper);b(c,x+29,y,5,1,'#6e483e');
          }
          planter(c,109,83);planter(c,211,83);
        }
      };
    }

    // 城中村的门牌会随订单变化，第一次要找街坊确认，之后能按地址缓存直接走。
    function alley() {
      const names=['桂花巷','石桥巷','海风巷'];
      const known=cached || s.asked;
      return {
        title:'城中村 · 巷口',
        hint:known?'阿婆：「去'+names[sample]+'，门口晒着蓝衬衫的那家。」':'「门牌模糊了。点左下角阿婆，问问收件人住哪条巷。」',
        spots:[...names.map((label,i)=>spot(xs[i],86,label,()=>{
          if(!known)return api.say('同名的有三户！先问左下角阿婆。');
          if(i!==sample)return wrong('走进别人家厨房了，快退出来');
          deliver();
        },known && i===sample)),spot(49,157,'问阿婆',()=>{
          s.asked=true;api.refresh();api.say('阿婆指着'+names[sample]+'：「就这儿！」');
        },!known)],
        draw(c) {
          row(c,'#c6aaa0','#88533c');
          for(let i=0;i<3;i++) {
            const x=xs[i];
            b(c,x-48,13,96,1,ink);
            for(const u of [-38,-22,12]) {
              const color=known && i===sample && u===12?'#2897ff':u<0?paper:'#f4877c';
              b(c,x+u,14,13,5,color); b(c,x+u+3,17,7,9,color);
            }
          }
          person(c,49,158,red,'#dee6da');
          b(c,7,143,30,15,'#8b573f');b(c,6,141,32,4,gold);
          for(let x=9;x<36;x+=6)b(c,x,137,5,5,teal);
        }
      };
    }

    // 住院部前有一队横穿走廊的路人。看准空隙再走，碰上时只礼让一次，不会反复罚时。
    function hospital() {
      const crowd=[0,1,2,3].map(i=>({x:45+i*90,y:118+i%2*8}));
      return {
        title:'海湾医院 · 院内导诊',
        hint:'「送到住院部，走廊里有人经过，等个空当再走。」',
        spots:['急诊','门诊','住院部'].map((label,i)=>pick(i,label,2,'护士：「住院部在右边。」',88)),
        update(dt) {
          for(const p of crowd) {
            p.x=(p.x+16+dt*48)%360-16;
            if(!s.yielded && Math.hypot(player.x-p.x,player.y-p.y)<13) {
              s.yielded=true;api.advance(1);api.say('侧身让路 · 耽误 1 分钟');
            }
          }
        },
        draw(c) {
          row(c,'#e9efdf',teal);
          b(c,141,1,38,21,paper);b(c,157,3,6,17,red);b(c,152,8,16,6,red);
          b(c,0,110,320,3,teal);b(c,0,135,320,3,teal);
          crowd.forEach((p,i)=>person(c,p.x,p.y,i%2?paper:'#6c9ec2'));
        }
      };
    }

    // 学校靠帽子和接头人认领，公园靠太阳伞，改址至烧烤摊则靠桌号核对。
    function rendezvous() {
      const school=id===2, barbecue=id===13;
      const colors=['#f95b4d','#259dff','#59c748'];
      const labels=school?['红帽子','蓝帽子','绿帽子']:barbecue?['1 号桌','2 号桌','3 号桌']:['红伞','蓝伞','绿伞'];
      const hint=school?'「校门口，戴'+labels[sample]+'的同学来拿炸鸡。」':
        barbecue?'「改到'+labels[sample]+'，就靠着夜市那排灯笼。」':'「草坪野餐，我在'+labels[sample]+'下面等你。」';
      return {
        title:name+' · 找收餐人',hint,
        // 标签抬高，让帽子颜色本身也能作为识别线索。
        spots:labels.map((label,i)=>({...pick(i,label,sample,'「不是我的，看看旁边那位？」',110),labelY:65,top:school||barbecue?76:20})),
        draw(c,t) {
          yard(c);
          if(school) {
            b(c,57,2,206,29,ink);b(c,59,4,202,25,'#b45f46');
            for(const x of [73,113,180,220])windowPane(c,x,7,27,16);
            b(c,146,1,28,28,ink);b(c,148,3,24,24,paper);
            b(c,159,6,2,10,ink);b(c,159,14,7,2,ink);
            b(c,91,32,138,20,ink);b(c,93,34,134,16,red);text(c,'像 素 小 学',160,42,paper);
          } else if(barbecue) {
            b(c,0,0,320,58,'#283857');b(c,0,15,320,2,ink);
            for(let x=15;x<320;x+=29) {
              const y=18+Math.round(Math.sin(x+t*3)*2);
              b(c,x-8,y,16,20,red);b(c,x-5,y-2,10,24,'#ff8b3a');b(c,x-2,y+23,4,6,gold);
            }
          } else {
            b(c,0,59,320,72,'#87c55c');
            for(let x=0;x<320;x+=13)b(c,x,63+x%50,4,2,'#548e43');
          }
          xs.forEach((x,i)=>{
            const color=colors[i];
            if(!school && !barbecue) {
              b(c,x+11,32,4,78,navy);
              for(let k=0;k<5;k++) {
                b(c,x-10-k*5,20+k*5,42+k*10,6,color);
                b(c,x+3-k,20+k*5,12+k*2,6,paper);
              }
              b(c,x-28,99,60,15,paper);b(c,x-27,100,58,13,color);
            }
            person(c,x,106,school?navy:color);
            if(school) {
              b(c,x-8,81,16,6,color);b(c,x-10,86,19,2,ink);
              b(c,x-8,94,16,2,paper);b(c,x-1,93,3,5,red);
            } else if(barbecue) {
              b(c,x-25,97,50,11,'#914c36');b(c,x-26,96,52,4,'#efae59');
              for(let k=0;k<3;k++)b(c,x+10+k*4,90,2,8,gold);
            }
          });
        }
      };
    }

    // 订单可能被电话或剧情临时改址，按当前目的地分派；没有专属内景的地点也能正常交付。
    if(id===4)return !s.stage?gate():s.stage==='stairs'?stairs():flats(false);
    if(id===11) {
      const pass=r.friends?.guard>=2;
      if(!pass && (!s.stage || s.stage==='register'))return security();
      const next=flats(true);
      if(pass && !s.stage)next.hint='保安：「认识你，直接进！」去 6 栋 101。';
      return next;
    }
    if(id===7 || id===14)return s.stage==='office'?office(id===7):lift(id===7);
    if(id===12)return alley();
    if(id===3)return hospital();
    if([2,13,15].includes(id))return rendezvous();
    return {
      title:name+' · 门口交接',hint:'「中间那扇门，直接交给穿绿色衣服的人。」',
      spots:[{...spot(160,102,'收餐人',deliver,true),labelY:56}],
      draw(c){row(c,'#e3c2a3',navy,true);person(c,160,97,teal);}
    };
  }
  return {scene};
})();

// src/inside.js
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
    c.font=size+'px '+font;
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
    // 退出时取消动画且不再响应旧的室内控件。
    let disposed=false;
    let scene,goal,frame,last=Date.now(),time=0,elapsed=0,until=0,face=0,stride=0;
    const motion=!document.body.classList.contains('still');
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
    const alive=()=>!disposed && sheet.open && sheet.contains(field);

    // 主动结束和系统关闭共用清理分支；撤销键盘监听，防止再次进店或下一张菜单重复结算。
    function dispose() {
      disposed=true;cancelAnimationFrame(frame);keys.clear();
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
      preferred?.focus();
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
    sheet.oncancel=e=>{e.preventDefault();leave();};
    position(player.x,player.y);
    refresh();
    frame=requestAnimationFrame(tick);
  }
  return {open};
})();

// src/play.js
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
    api.play('move');
  }
  function close() {
    if (sheet.open) sheet.close();
    last=Date.now();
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
    tipUntil=Date.now()+Math.max(ms,Math.min(6000,text.length*160));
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
    bike.getContext('2d').drawImage(images.traffic,r.dir*48,r.bike?48:0,48,48,0,0,48,48);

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
      detail.drawImage(images.island,p.x-115,p.y-157,230,138,0,0,230,138);
      const action=charge?cabinetName(id):id===workSpot && work?(work.sideTrip?tripName(work):work.picked?'送达':'取餐'):title(id);
      const arrived=id!==null && reached(id,charge);
      desc.textContent=id===null?'点店名或闪电选目的地':action+' · '+metersTo(id,charge);
      if (backToOrder) backToOrder.hidden=id===workSpot && !charge;
      go.textContent=id===null?'前往':arrived?(charge?(r.battery>=100?'已满电':'立即换电'):'已到达'):'前往'+(charge?cabinetName(id):title(id));
      go.disabled=id===null || (arrived && (!charge || r.battery>=100));
      g.drawImage(images.island,0,0);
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
      sway.ownText=level>=70?'松开加速':'奶茶';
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
    if(Date.now()>tipUntil) {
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
    const motion=!document.body.classList.contains('still');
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
    last=Date.now();tick=saveAt=paintAt=tipUntil=0;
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

  // 触控事件直接绑定到业务控件，热区由当前画面生成。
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
  // 开始长按导航。停止脚本或打开地图后，本次按下不再驱动车辆。
  function startGuide() {
    if (auto) {
      release();hud();note('已停止自动送 · 按住前往继续跟线');
      return false;
    }
    if (target()===null) {atlas();return false;}
    return true;
  }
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
  document.addEventListener('resize',()=>{if(active){resize();render();}});
  document.addEventListener('blur',()=>{if(active)release();});
  document.addEventListener('visibilitychange',()=>{
    if(active && document.hidden){release();api.save();}
  });
  document.addEventListener('pagehide',()=>{if(active)api.save();});
  return {open,stop};
})();

// src/session.js
// 标题与序章：不需要登录，只有本游戏的一个本地存档键。
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const key = 'pixelwan:delivery:v1';
  // 试跑从午高峰的拉面店开始，整段体验独立于正式存档。退出时重新读取原有角色。
  let trial = false;
  let regular;
  // 延用序章的存档键，旧版 done 表示已经读完离职通知。
  const scene = { desk:'desk', notice:'notice', street:'street', ride:'ride', night:'night' };
  const settings = [...document.querySelectorAll('[data-setting]')];
  const defaults = { music: true, fx: true, motion: true, muted: false };
  let writable = true;
  let messageTimer;
  let walkFrame;
  let showing = 'title';

  // 读写失败时保留本次会话中的进度，绝不把默认值写回旧档。
  function warn(text) {
    writable = false;
    byId('warning').textContent = text;
    byId('warning').hidden = false;
  }

  // 读取前检查版本、场景和设置；不兼容或损坏的记录交给玩家处理。
  function load() {
    const initial = { version: 1, checkpoint: null, options: { ...defaults } };
    let raw;
    try {
      raw = wx.getStorageSync(key) || null;
    } catch {
      warn('无法读取本机存档，本次进度仅本次有效。');
      return initial;
    }
    if (raw === null) return initial;
    try {
      const saved = JSON.parse(raw);
      if (saved.checkpoint === 'done') saved.checkpoint = scene.street;
      // 迁移只调整旧城市的位置和地图版本，后续整档校验通过前绝不落盘。
      if (saved.version === 1 && [scene.ride,scene.night].includes(saved.checkpoint)) dispatch.migrate(saved.run);
      if (saved.version === 1 && [null, ...Object.values(scene)].includes(saved.checkpoint)
          && (![scene.ride, scene.night].includes(saved.checkpoint) || dispatch.valid(saved.run))
          && Object.keys(defaults).every(name => typeof saved.options?.[name] === 'boolean')) {
        return saved;
      }
    } catch {
      // JSON 损坏和字段不兼容采用相同保护方式。
    }
    warn('存档无法读取，已保留原档。本次进度不会保存。');
    return initial;
  }

  let state = load();
  let prefs = state.options;
  // 通知与车行使用同一份开局账本，调整经济数值后避免界面金额和实际扣款不一致。
  const {cash,daily,rent,prepaid}=dispatch.terms;
  byId('startingCash').textContent='¥'+cash;
  byId('housingDue').textContent='¥'+(rent-prepaid);
  byId('rentLine').textContent='「房租 '+rent+'，已经预付 '+prepaid+'，剩下的靠我了。」';
  byId('rent').textContent='租电动车 · 今天付 ¥'+daily;

  // 单次替换全部记录，写入被拒绝时不先删掉旧的检查点。
  function save() {
    if (!writable || trial) return;
    try {
      wx.setStorageSync(key, JSON.stringify(state));
    } catch {
      warn('保存失败，请检查设备可用空间。本次进度仅本次有效。');
    }
  }

  // 图标变化时同步读屏文案。
  function label(id, text) {
    byId(id).title = text;
    byId(id).setAttribute('aria-label', text);
  }

  // 静音键临时关闭声音，保留音乐、音效的独立开关。
  function applyOptions() {
    const off = prefs.muted || (!prefs.music && !prefs.fx);
    gameAudio.configure(!off && prefs.music, !off && prefs.fx);
    label('sound', off ? '打开声音' : '静音');
    byId('sound').classList.toggle('muted', off);
    document.body.classList.toggle('still', !prefs.motion);
    label('pause', prefs.motion ? '暂停动画' : '播放动画');
    byId('pause').setAttribute('aria-pressed', String(!prefs.motion));
    for (const control of settings) {
      const enabled = prefs[control.dataset.setting];
      control.setAttribute('aria-checked', String(enabled));
      control.querySelector('span').textContent = enabled ? '开' : '关';
    }
  }

  // 先应用选择再解锁音频，关闭全部声音后也能一次点击恢复。
  function updateOptions() {
    applyOptions();
    gameAudio.unlock();
    gameAudio.play('move');
    save();
  }

  byId('pause').onclick = () => {
    prefs.motion = !prefs.motion;
    updateOptions();
  };
  byId('sound').onclick = () => {
    if (!prefs.music && !prefs.fx) {
      prefs.music = prefs.fx = true;
      prefs.muted = false;
    } else {
      prefs.muted = !prefs.muted;
    }
    updateOptions();
  };
  for (const control of settings) {
    control.onclick = () => {
      const name = control.dataset.setting;
      prefs[name] = !prefs[name];
      if (name !== 'motion' && prefs[name]) prefs.muted = false;
      updateOptions();
    };
  }

  // 成就按名称去重，和触发它的订单或技能一起写入。
  let awardTimer;
  function achieve(name) {
    if (state.run.achievements.includes(name)) return;
    state.run.achievements.push(name);
    byId('award').textContent = '成就解锁 · ' + name;
    byId('award').hidden = false;
    clearTimeout(awardTimer);
    awardTimer = setTimeout(() => byId('award').hidden = true, 3600);
    gameAudio.play('start');
    save();
  }

  // 白天、夜间共用这一份存档。跨天先重建今日订单和位置，再落盘。
  const api = {
    save, achieve, play: gameAudio.play,
    title: () => show('title'),
    night: () => show(scene.night),
    nextDay() {
      dispatch.morning(state.run);
      show(scene.ride);
    }
  };

  // 仅在有检查点时显示继续和重开。
  function menu() {
    const active = !!state.checkpoint;
    byId('play').querySelector('span').textContent = active ? '继续游戏' : '开始游戏';
    byId('new').hidden = !active;
  }

  // 工位先播放敲键动画，消息只弹一次；已离开工位时绝不抢回焦点。
  function receive() {
    if (showing !== scene.desk || !byId('message').hidden) return;
    byId('message').hidden = false;
    gameAudio.play('ping');
    if (!document.querySelector('dialog[open]')) byId('meet').focus({preventScroll:true});
  }

  // 抱箱走到门口后停下。只在玩家主动租车时建档，刷新不二次扣款。
  function walk() {
    const street = byId('street');
    const start = Date.now();
    const skip = byId('skipWalk');
    let skipped = false;
    skip.hidden = false;
    byId('rent').hidden = true;
    byId('quip').textContent = '「代码交接了，房租可没人接。」';
    skip.onclick = () => { skipped = true; };
    function step(now) {
      const instant = skipped || !prefs.motion;
      const t = instant ? 1 : Math.min(1, Math.max(0, (now - start - 360)/3700));
      street.style.setProperty('--walk', t);
      const pace = t > 0 && t < 1 ? [0,1,0,2][Math.floor(t*28)%4] : 0;
      street.style.setProperty('--foot', pace*50+'%');
      if (t < 1) walkFrame = requestAnimationFrame(step);
      else {
        skip.hidden = true;
        byId('quip').textContent = '车行老板：「一天 '+daily+' 块，每早续租，换电免费。」';
        byId('rent').hidden = false;
        byId('rent').focus({preventScroll:true});
      }
    }
    step(start);
  }

  // 切场景时清理上一步的延时、运动和输入，并在离开城市前保存最新位置。
  function show(next) {
    clearTimeout(messageTimer);
    cancelAnimationFrame(walkFrame);
    if (showing === scene.ride) courier.stop();
    if (next==='title' && trial) {
      // 试跑使用临时人物；还原原先的角色和偏好，绝不把试跑奖励带回正式档。
      trial = false;
      state = regular;
      regular = null;
      prefs = state.options;
      byId('award').hidden = true;
      label('home','返回标题');
      applyOptions();
    } else if (next === 'title' && [scene.ride, scene.night].includes(showing)) {
      // 只有正式游戏离开时才保存，空档试跑结束后也不创建本地记录。
      save();
    }
    showing = next;
    const home = next === 'title';
    document.body.dataset.place = next;
    for (const id of ['title', ...Object.values(scene)]) byId(id).hidden = id !== next;
    byId('bay').hidden = !home;
    byId('home').hidden = home;
    if (home) {
      menu();
      byId('play').focus({preventScroll:true});
      return;
    }
    if (state.checkpoint !== next) {
      state.checkpoint = next;
      save();
    }
    if (next === scene.desk) {
      byId('message').hidden = true;
      messageTimer = setTimeout(receive, prefs.motion ? 1250 : 100);
    } else if (next === scene.street) {
      walk();
    } else if (next === scene.ride) {
      courier.open(state.run, api);
    } else if (next === scene.night) {
      nightGame.open(state.run, api);
    } else {
      byId('finish').focus({preventScroll:true});
    }
  }

  byId('play').onclick = () => {
    gameAudio.play('start');
    show(state.checkpoint || scene.desk);
  };
  byId('desk').onclick = receive;
  byId('meet').onclick = () => {
    gameAudio.play('confirm');
    show(scene.notice);
  };
  byId('home').onclick = () => {
    gameAudio.play('back');
    show('title');
  };
  byId('finish').onclick = () => {
    gameAudio.play('back');
    show(scene.street);
  };
  byId('rent').onclick = () => {
    if (showing !== scene.street || byId('rent').hidden) return;
    state.run = dispatch.create();
    gameAudio.play('start');
    show(scene.ride);
  };

  // 重开必须再次确认，点取消关闭对话框，不触碰存档。
  for (const [button, panel] of [['options','settings'], ['how','intro'], ['new','restart']]) {
    byId(button).onclick = () => {
      gameAudio.play('move');
      // 重开必须主动选择清除，关闭时保留进度。
      byId(panel).showModal();
    };
    byId(panel).querySelector('[data-close]').onclick = () => {
      gameAudio.play('back');
      byId(panel).close();
    };
  }
  byId('replace').onclick = () => {
    byId('restart').close();
    delete state.run;
    gameAudio.play('start');
    show(scene.desk);
  };

  applyOptions();
  menu();
  byId('tryRush').onclick=()=>{
    byId('intro').close();
    trial = true;
    regular = state;
    state = {version:1,checkpoint:null,options:{...prefs}};
    prefs = state.options;
    // 使用正常派单和接单规则，只预置地点、时段与几个已开发的辅助程序。
    const run=state.run=dispatch.create();
    Object.assign(run,routes.point(5),{trial:true,skills:[0,1,8,9,10],level:6});
    dispatch.advance(run,240);
    const order=dispatch.issue(run,0);
    run.offers.unshift(order);
    dispatch.accept(run,order.id);
    label('home','退出试跑，返回正式游戏');
    show(scene.ride);
  };
})();

};
