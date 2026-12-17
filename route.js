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
