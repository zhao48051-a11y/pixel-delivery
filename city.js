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
    path[0].nx = path[0].ny = path.at(-1).nx = path.at(-1).ny = 0;
    const garage = path.some(p => p.x===places[9].x && p.y===places[9].y);
    return { path, length, stops, arms, width:line.width, garage };
  }

  const lanes = lines.filter(line => !line.alley).map(makeLane);
  const arms = lanes.flatMap(lane => lane.arms);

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
        const leg = schedules[i].find(e => e.end >= now) || schedules[i].at(-1);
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
    const boat = document.querySelector('#bay img');
    if (!boat?.naturalWidth) return;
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
    if (i<=0) return i===0?pts[0].x:pts.at(-1).x;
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
    c.font='12px Delivery, sans-serif';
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
    c.font='12px Delivery, sans-serif';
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

  // 对手与午高峰骑手换成不同颜色的头盔和餐箱。四个朝向一次性着色，避免逐人逐帧滤镜。
  let rivals;
  function rivalBikes(sprites) {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 144;
    const c = canvas.getContext('2d');
    c.filter = 'hue-rotate(-50deg)';
    c.drawImage(sprites,0,0,192,48,0,0,192,48);
    c.filter = 'hue-rotate(88deg)';
    c.drawImage(sprites,0,0,192,48,0,48,192,48);
    c.filter = 'hue-rotate(175deg)';
    c.drawImage(sprites,0,0,192,48,0,96,192,48);
    return canvas;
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
      rivals ||= rivalBikes(sprites);
      const jacket=actor.id==='red'?0:actor.id==='green'?48:96;
      c.drawImage(rivals,dir*48,jacket,48,48,x-24,y-24,48,48);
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
    c.font = '12px Delivery, sans-serif';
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
    const island = document.getElementById('island');
    const sprites = document.getElementById('traffic');
    if (!island?.naturalWidth || !sprites?.naturalWidth) return;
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
