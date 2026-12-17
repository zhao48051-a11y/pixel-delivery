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
    const image = document.getElementById('roomSrc');
    const ctx = canvas.getContext('2d');
    function draw() {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, 0, 0, 320, 180, 0, 0, 320, 180);
      furniture.forEach((_, i) => {
        if (owned.includes(i)) ctx.drawImage(image, 0, (i+1)*180, 320, 180, 0, 0, 320, 180);
      });
    }
    if (image.naturalWidth) draw();
    else image.addEventListener('load', draw, { once: true });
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
    root.innerHTML = `
      <div class="n-keys">
        <kbd>WASD</kbd>选择<kbd>Q/E</kbd>切换物件<kbd>Enter</kbd>确认
      </div>
      <div class="n-grid">
        <div class="n-home">
          <div class="n-ticker"><span></span><time></time></div>
          <div class="n-scene">
            <canvas width="320" height="180" aria-label="夜色中的出租屋"></canvas>
            <div class="n-places" role="group" aria-label="房间内可互动的物品"></div>
          </div>
          <div class="n-wallet"><b></b><span></span></div>
          <div class="n-vitals"></div>
        </div>
        <div class="n-pane">
          <div class="n-heading"><button aria-label="返回出租屋">‹ 返回</button><h2></h2><small hidden></small></div>
          <div class="n-info" role="status"></div>
          <div class="n-list"></div>
          <div class="n-foot"></div>
        </div>
      </div>`;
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
      window.menuKeys.prepare(root, target);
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
