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
