'use strict';

// 街景继续使用原游戏的颜色约定：黄色是当前目标，绿色表示已经到站，红色留给紧急情况。
const ink = '#111831', navy = '#1b2949', rim = '#526f9d', cream = '#fff6da';
const fog = '#c2ddfa', mint = '#88f6cb', gold = '#ffdb55', coral = '#ff9d81';
const has = (node, name) => node.classList.contains(name);

// 手机、折页地图、街坊、背包和屋顶的像素轮廓。每一行占 9 格，用位图降低绘制开销。
const icons = {
  phone:    [124, 130, 186, 130, 186, 130, 254, 238, 124],
  atlas:    [66, 231, 313, 297, 297, 297, 313, 462, 132],
  neighbor: [56, 124, 254, 130, 170, 68, 56, 198, 387],
  profile:  [56, 40, 254, 387, 511, 387, 443, 387, 254],
  endDay:   [16, 56, 124, 254, 511, 198, 214, 214, 214]
};

/** 只转换街道上的操作说明，保留游戏原来的地名、订单、金额和剩余时间。 */
function touchLabel(value) {
  return value.replace('点这里或按 P 接单', '轻点这里接单')
    .replace('点这里或按 E ', '轻点这里 · ').replace('前往 / F', '前往')
    .replace('按住 F', '长按「前往」').replace('按 E 或点', '点')
    .replace('请按 E 进店', '请点取餐进店').replace('按 C 或点', '点')
    .replace('或按 C ', '').replace('按 C ', '点').replace(/ C$/, '')
    .replace('点我或按空格起步！', '点我起步！').replace('绿灯时按空格', '绿灯时点我')
    .replace(/^R 抢 /, '抢 ');
}

/** 读取原街道逻辑写到节点上的动态样式；未设置时进度和转角从零开始。 */
function amount(node, key) {
  return parseFloat(node.style.getPropertyValue(key)) || 0;
}

/** 状态栏整条可点进背包。电量低于安全余量时按游戏的告警标记变色，自行车不画电池。 */
function meters(ui, y) {
  const { $, W, box, text, hit } = ui;
  const node = $('meters'), [day, time, weather, cash, power] = node.textContent.split('　');
  const low = has(node, 'low'), empty = has(node, 'empty');
  box(8, y, W - 16, 36, navy, ink);
  box(10, y + 2, W - 20, 2, rim);
  box(14, y + 7, 66, 22, '#304775');
  text(day, 47, y + 18, 14, cream, 'center', 60);
  text(time, 116, y + 18, 18, gold, 'center', 60);
  text(weather, 171, y + 18, 15, fog, 'center', 42);
  box(199, y + 9, 2, 18, rim);
  text(cash, 242, y + 18, 17, gold, 'center', 73);
  const color = low ? coral : mint;
  if (power === '自行车') {
    text(power, W - 54, y + 18, 15, mint, 'center');
  } else {
    // 推车时仍显示空电池和原因；其它时候将百分数同步映射成电池内的色条。
    const percent = power.replace('电量 ', '');
    const x = W - 102;
    box(x, y + 12, 24, 13, ink, color);
    box(x + 24, y + 16, 3, 5, color);
    if (!empty) box(x + 4, y + 16, Math.ceil(parseFloat(percent) * .16), 5, color);
    text(percent, W - 44, y + 18, 15, color, 'center', 57);
  }
  hit(node, 8, y, W - 16, 36, 'click', '骑手状态');
}

/** 行动牌兼顾按住跟线与到站点击。右侧的街坊委托独立受理，不改变平台订单的焦点。 */
function mission(ui, y, height) {
  const { $, W, box, text, hit, button } = ui;
  const goal = $('nextAction'), errand = $('errand');
  const arrived = has(goal, 'arrived'), color = arrived ? mint : gold;
  const width = errand.hidden ? 222 : 207, x = errand.hidden ? (W - width) / 2 : 8;
  box(x, y + 3, width, height, 'rgba(17,24,49,.4)');
  box(x, y, width, height, color, ink, 3);
  box(x + 3, y + 3, width - 6, 3, arrived ? '#d6ffed' : '#fff4ac');
  box(x + 3, y + height - 7, width - 6, 4, arrived ? '#35ab94' : '#e68f27');
  // 目标变化时只读两行最新文案。按住途中目标松手后由原事件判断是否需要执行点击。
  const title = goal.firstChild.textContent, hint = touchLabel(goal.lastChild.textContent);
  text(title, x + width / 2, y + height / 2 - 10, 17, ink, 'center', width - 16);
  text(hint, x + width / 2, y + height / 2 + 9, 14, '#243451', 'center', width - 16);
  hit(goal, x, y, width, height, 'holdClick', title);
  if (!errand.hidden) {
    button(errand, errand.textContent, x + width + 5, y, W - width - 21, height,
      has(errand, 'ready') ? 'mint' : 'normal', 16);
  }
}

/** 一排最多三个平台订单和一个自选路标。并单时点任意一格切换，追踪中以金色边线标识。 */
function orders(ui, y, height) {
  const { $, W, box, text, hit } = ui;
  const rows = $('tracking').children;
  if (!rows.length) return y;
  const width = Math.floor((W - 16 - 4 * (rows.length - 1)) / rows.length);
  rows.forEach((row, index) => {
    const x = 8 + index * (width + 4), selected = has(row, 'tracked');
    const [name, timer] = row.firstChild.textContent.split('　');
    const detail = row.lastChild.textContent;
    box(x, y, width, height, navy, selected ? gold : ink);
    const color = selected ? gold : cream;
    if (rows.length === 1) {
      // 单笔配送并列显示目标和时钟，减少对街道的遮挡。
      text(name, x + 10, y + height / 2, 15, color, 'left', 105);
      text(detail, x + width / 2 + 15, y + height / 2, 14, fog, 'center', 156);
      if (timer) text(timer, x + width - 10, y + height / 2, 16, color, 'right', 72);
    } else {
      // 四格时优先给每个菜名和计时留一行；所选目标的地址同时由上方行动牌显示。
      const narrow = width < 142 && timer;
      text(narrow ? name : row.firstChild.textContent, x + width / 2, y + height / 2 - 8, 14, color, 'center', width - 10);
      text(narrow ? timer : detail, x + width / 2, y + height / 2 + 8, 13, fog, 'center', width - 10);
    }
    hit(row, x, y, width, height, 'click', name);
  });
  return y + height + 4;
}

/** 即使正在通话也允许切换急单和找换电柜。晃动条只作提醒，不能触发换单。 */
function warnings(ui, y, height) {
  const { $, W, button, box, text } = ui;
  const alarm = $('urgent'), power = $('powerAlert'), sway = $('sway');
  if (alarm.hidden && power.hidden && sway.hidden) return y;
  let x = 8;
  if (!alarm.hidden) {
    const width = power.hidden || sway.hidden ? 178 : 151;
    button(alarm, alarm.textContent, x, y, width, height, 'danger', 14);
    x += width + 4;
  }
  if (!power.hidden) {
    button(power, touchLabel(power.textContent), x, y, 99, height, 'danger', 14);
    x += 103;
  }
  if (!sway.hidden) {
    const width = Math.min(W - 8 - x, 130), danger = has(sway, 'danger');
    box(x, y, width, height, danger ? '#9c263d' : navy, ink);
    text(danger ? '松开加速' : '奶茶', x + 8, y + height / 2, 14, cream, 'left', 56);
    const left = x + (danger ? 69 : 42), length = x + width - left - 8;
    box(left, y + height / 2 - 5, length, 10, ink);
    box(left, y + height / 2 - 5, Math.round(length * amount(sway, '--fill') / 100), 10, gold);
  }
  return y + height + 4;
}

/** 来电用原角色头像、原按钮和剩余秒数；屏蔽电话卡空白处的点击，避免误选后面的商店。 */
function phoneCall(ui, call, y) {
  const { W, box, text, img, button, hit } = ui;
  const [head, actions, bar] = call.children, [face, label, clock] = head.children;
  const color = has(call, 'urgent') ? coral : mint;
  box(8, y, W - 16, 101, navy, ink, 3);
  box(16, y + 8, 36, 36, rim);
  img(face.canvas, 18, y + 10, 32, 32);
  text(label.firstChild.textContent, 60, y + 17, 15, color, 'left', W - 138);
  text(clock.textContent, W - 18, y + 17, 15, color, 'right', 52);
  text(label.lastChild.textContent, 60, y + 36, 15, cream, 'left', W - 76);
  hit(call, 8, y, W - 16, 101, 'click', '配送来电');
  const width = Math.floor((W - 40) / 3);
  actions.children.forEach((action, i) => {
    // 原版数字键帽是独立子节点；仅保留可点的回复，余额不足时按钮沿用禁用状态。
    const reply = action.ownText;
    button(action, reply, 16 + i * (width + 4), y + 51, width, 41, i ? 'normal' : 'gold', 15);
  });
  const fraction = parseFloat(bar.style.transform.slice(7));
  box(11, y + 94, Math.round((W - 22) * fraction), 4, color);
}

/** 导航箭头的位置和转角由地图按真实路段算出。旋转只对箭头生效，不影响触控坐标。 */
function compass(ui) {
  const { $, ctx, W, H } = ui, arrow = $('compass');
  if (arrow.hidden) return;
  ctx.save();
  ctx.translate(Math.round(W * parseFloat(arrow.style.left) / 100), Math.round(H * parseFloat(arrow.style.top) / 100));
  ctx.rotate(amount(arrow, '--turn'));
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-12, -12);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.restore();
}

/** 底栏五个入口按原顺序绘制，街坊靠近时变绿，接单数直接读取派单台的即时数量。 */
function dock(ui, y) {
  const { $, W, box, text, hit } = ui;
  const width = Math.floor((W - 32) / 5);
  Object.keys(icons).forEach((id, index) => {
    const node = $(id), x = 8 + (width + 4) * index, cx = x + Math.floor(width / 2);
    const ready = has(node, 'ready'), primary = id === 'phone';
    box(x, y, width, 54, primary ? gold : ready ? mint : navy, ink);
    box(x + 2, y + 2, width - 4, 3, primary || ready ? cream : rim);
    box(x + 2, y + 48, width - 4, 4, primary ? '#dc852a' : ready ? '#39ac9b' : '#14213f');
    const color = primary || ready ? ink : fog;
    icons[id].forEach((bits, row) => {
      for (let col = 0; col < 9; col++) {
        if (bits & (256 >> col)) box(cx - 9 + col * 2, y + 9 + row * 2, 2, 2, color);
      }
    });
    text(node.textContent, cx, y + 38, 15, ready || primary ? ink : cream, 'center', width - 6);
    hit(node, x, y, width, 54, 'click', node.textContent);
  });
}

/** 摇杆用整块方形接收指针。圆心与真实命中区一致，拖动偏移只读骑行逻辑已限制过的值。 */
function joystick(ui, y) {
  const { $, ctx, box, hit } = ui;
  const stick = $('stick'), cx = 67, cy = y + 54;
  const move = stick.firstChild.style.transform;
  const [dx, dy] = move ? move.slice(10).split(',').map(parseFloat) : [0, 0];
  const kx = cx + Math.round(dx), ky = cy + Math.round(dy);
  // 外圈与十字标尺保持固定，松手后金色手柄随原指针捕获事件复位。
  function disc(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  disc(cx, cy, 54, 'rgba(255,246,218,.74)');
  disc(cx, cy, 52, ink);
  disc(cx, cy, 49, '#34466a');
  box(cx - 43, cy - 5, 86, 10, '#8298b8');
  box(cx - 5, cy - 43, 10, 86, '#8298b8');
  disc(kx, ky, 25, ink);
  disc(kx, ky, 22, '#d77326');
  disc(kx, ky - 3, 19, gold);
  box(kx - 9, ky - 15, 11, 4, cream);
  hit(stick, 13, y, 108, 108, 'hold', '骑行摇杆');
}

/** 漂移与起步在按下瞬间判定，加速和导航则持续到松手；不用点击再次触发同一动作。 */
function holdKey(ui, node, x, y, width, height) {
  const active = has(node, 'moving'), go = has(node, 'go');
  const fill = go ? mint : active ? gold : '#293d62';
  ui.box(x, y, width, height, fill, ink, 3);
  ui.box(x + 3, y + 3, width - 6, 3, go || active ? cream : rim);
  ui.box(x + 3, y + height - 7, width - 6, 4, go ? '#35ab94' : active ? '#e68f27' : navy);
  const label = touchLabel(node.textContent);
  ui.text(label, x + width / 2, y + height / 2, 17, go || active ? ink : cream, 'center', width - 12);
  ui.hit(node, x, y, width, height, 'hold', label);
}

/** 换电只在原规则允许时加入上排，按住前往和到站交互的位置始终固定。 */
function drive(ui, y) {
  const { $, W, button } = ui;
  const charge = $('charge'), act = $('act'), width = W - 146;
  const half = Math.floor((width - 6) / 2), key = charge.hidden ? half : 69;
  holdKey(ui, $('drift'), 138, y, key, 47);
  holdKey(ui, $('sprint'), W - key - 8, y, key, 47);
  if (!charge.hidden) {
    button(charge, charge.textContent, 144 + key, y, width - 2 * key - 12, 47,
      has(charge, 'ready') ? 'mint' : 'normal', 15);
  }
  holdKey(ui, $('guide'), 138, y + 53, half, 55);
  button(act, act.textContent, 144 + half, y + 53, width - half - 6, 55, has(act, 'ready') ? 'mint' : 'gold', 18);
}

/** 午高峰和信号灯允许同时点击。信号灯出现时暂时代替短消息，避免遮住摇杆。 */
function notices(ui, base) {
  const { W, $, box, text, hit, wrap } = ui;
  const rush = $('rush'), launch = $('launch'), note = $('roadNote');
  const y = base - 57;
  if (!rush.hidden) {
    const grab = has(rush, 'grab'), width = 208;
    const title = rush.firstChild.textContent, offer = touchLabel(rush.lastChild.textContent);
    box(8, y, width, 50, grab ? '#ac3238' : '#472d50', ink);
    box(10, y + 2, width - 4, 3, grab ? coral : '#97597a');
    text(title, 112, y + 15, 14, gold, 'center', width - 14);
    text(offer, 112, y + 34, 15, cream, 'center', width - 14);
    hit(rush, 8, y, width, 50, 'click', offer);
  }
  if (!launch.hidden) {
    const width = rush.hidden ? 206 : W - 230, x = rush.hidden ? (W - width) / 2 : 222;
    holdKey(ui, launch, x, y, width, 50);
    // 红灯逐渐蓄满，变绿后缩短；判定起步时机沿用游戏时钟。
    const progress = Math.max(0, Math.min(100, amount(launch, '--charge')));
    box(x + 3, y + 43, Math.round((width - 6) * progress / 100), 4, has(launch, 'go') ? ink : coral);
  } else if (note.textContent) {
    // 短消息不截获触摸，保持地图上的机器和街坊可点。
    const lines = wrap(touchLabel(note.textContent), W - 48, 15);
    const height = lines.length * 19 + 14;
    const top = (rush.hidden ? base : y) - height - 7;
    const warning = has(note, 'warning');
    box(12, top, W - 24, height, warning ? '#962b40' : navy, warning ? coral : gold);
    lines.forEach((line, i) => text(line, W / 2, top + 16 + i * 19, 15, cream, 'center', W - 44));
  }
}

/** 绘制日间城市与骑行操作。地图首先登记全屏触控，后画的控件优先接收各自的触摸。 */
module.exports = function draw(ui, root) {
  const { $, W, H, top, bottom, img, hit } = ui;
  const city = $('city');
  img(city.canvas, 0, 0, W, H);
  hit(city, 0, 0, W, H, 'hold', '街景');
  compass(ui);

  // 短屏来电时压缩上方牌面间距，保留每个订单、警告和委托的入口。
  const call = root.querySelector('#rideCall');
  const live = call && !call.hidden;
  const compact = live && H / 2 - top < 334;
  let y = top + 4;
  meters(ui, y);
  y += 40;
  mission(ui, y, compact ? 48 : 58);
  y += compact ? 52 : 63;
  y = orders(ui, y, compact || $('tracking').children.length === 1 ? 38 : 46);
  y = warnings(ui, y, compact ? 32 : 38);
  if (live) phoneCall(ui, call, y);

  // 驾驶区固定在底部安全线之上，街道短消息、起步与高峰抢单不会改变摇杆原点。
  const base = bottom - 177;
  notices(ui, base);
  joystick(ui, base);
  drive(ui, base);
  dock(ui, bottom - 60);
};
