'use strict';

// 与封面像素画相同的墨线、纸色与高光。所有坐标均为小游戏的逻辑像素。
const ink = '#15162e', paper = '#fff8da', gold = '#ffd550';

/** 按当前帧绘制骑手和车灯。车轮落点由菜单上沿决定，短屏也要露出完整轮胎。 */
function rider(ui, floor, width, time) {
  const { W, box, ctx, images } = ui;
  const h = Math.round(width * 155 / 176);
  const x = Math.round(W * 0.515 - width / 2), y = floor - h;

  // 两侧比中间窄一格的车影，保持原图的阶梯边缘。
  box(x + width * 0.1, floor - 9, width * 0.78, 12, '#16152e');
  box(x - 8, floor - 5, width + 12, 5, '#16152e');
  if (images.riding) {
    const frame = Math.floor(time / 340) % 2;
    ctx.drawImage(images.riding, frame * 176, 0, 176, 155, x, y, width, h);
  } else {
    ui.img(images.rider, x, y, width, h);
  }

  // 原图前灯中心在 (16,80)。灯光只改变透明度，不带动车身移动。
  const cx = x + width * 16 / 176, cy = y + h * 80 / 155;
  const r = Math.round(width * 0.085);
  if (ctx.createRadialGradient) {
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, '#fffdeb');
    glow.addColorStop(0.3, 'rgba(255,218,97,.7)');
    glow.addColorStop(1, 'rgba(255,171,52,0)');
    ctx.save();
    ctx.globalAlpha = 0.72 + 0.28 * Math.cos(time * Math.PI / 2000);
    ctx.fillStyle = glow;
    ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    ctx.restore();
  }
}

/** 首页大按键沿用原图的切角、亮边和像素图标，触摸区域覆盖整块按键。 */
function menuKey(ui, id, x, y, w, h, size) {
  const { box, text } = ui;
  const node = ui.$(id);
  const label = id === 'play' ? node.textContent.trim() : id === 'new' ? '重新开始' : '游戏介绍';
  const primary = id === 'play', face = primary ? gold : '#303b61', color = primary ? ink : paper;

  // 三层矩形组成切角边框和下沉的暗边。
  box(x + 6, y, w - 12, h, ink);
  box(x + 3, y + 3, w - 6, h - 6, ink);
  box(x, y + 6, w, h - 12, ink);
  box(x + 8, y + 3, w - 16, h - 6, primary ? '#e7831d' : '#1c2242');
  box(x + 8, y + 3, w - 16, 3, primary ? '#fff6a0' : '#647095');
  box(x + 6, y + 6, w - 12, h - 14, face);
  box(x + 3, y + 8, w - 6, h - 18, face);

  // 图标和四字菜单整体居中，避免系统字体缺失特殊符号。
  const cx = Math.round(x + w / 2), cy = Math.round(y + h / 2 - 2);
  const left = cx - Math.round(size * 2.7);
  if (primary) {
    for (let i = 0; i < 5; i++) box(left + i * 3, cy - 10 + i * 2, 3, 20 - i * 4, color);
  } else if (id === 'how') {
    box(left, cy - 8, 20, 15, face, color, 2);
    box(left + 9, cy - 7, 2, 16, color);
  } else {
    box(left + 2, cy - 7, 15, 15, face, color, 3);
    box(left, cy - 3, 7, 7, face);
    box(left - 1, cy - 9, 3, 8, color);
    box(left - 1, cy - 4, 8, 3, color);
  }
  text(label, cx + 15, cy + 2, size, primary ? '#ffea93' : ink, 'center', w - 42);
  text(label, cx + 15, cy, size, color, 'center', w - 42);
  ui.hit(node, x, y, w, h, 'click', label);
}

/** 绘制海湾封面。按安全区预留首尾空间；存档存在时第二排同时提供重开和介绍。 */
function title(ui, time) {
  const { W, H, top, bottom, images, img, box, text } = ui;
  const active = !ui.$('new').hidden;
  const playH = Math.max(50, Math.round(H * 0.079)), subH = Math.max(46, Math.round(H * 0.071));
  const menuY = Math.round(Math.min(H * 0.75, bottom - playH - subH - 44));
  const floor = menuY - 13;

  // 背景按高度等比放大，将原画的太阳固定在左侧，避免被头盔挡住。
  const scale = H / 420;
  img(images.portrait, Math.round(W * 0.27 - 333 * scale), 0, Math.round(560 * scale), H);
  const markW = Math.round(Math.min(W * 0.83, H * 0.44)), markH = Math.round(markW * 300 / 675);
  const markX = Math.round((W - markW) / 2), markY = Math.round(Math.max(top + 4, H * 0.108));
  img(images.logo, markX, markY, markW, markH);
  const lineY = markY + markH + 10;
  box(markX + 3, lineY, markW - 6, 26, '#382d47');
  box(markX, lineY + 4, markW, 18, '#382d47');
  text('昨天被公司优化，今天开始优化送餐路线。', W / 2, lineY + 13, 15, paper, 'center', markW - 16);
  rider(ui, floor, Math.round(Math.min(W * 0.73, H * 0.37, (floor - lineY - 34) * 176 / 155)), time);

  // 读游戏逻辑已更新的按钮文案，点继续时由原存档决定返回哪个场景。
  const w = Math.round(W * (active ? 0.87 : 0.69)), x = Math.round((W - w) / 2);
  const size = Math.round(Math.min(24, H * 0.029)), subY = menuY + playH + 7;
  menuKey(ui, 'play', x, menuY, w, playH, size);
  const subW = active ? Math.floor((w - 8) / 2) : w;
  if (active) menuKey(ui, 'new', x, subY, subW, subH, 18);
  menuKey(ui, 'how', x + w - subW, subY, subW, subH, active ? 18 : size);
  text('代码跑起来了  ·  v0.11', W / 2, bottom - 15, 16, paper, 'center');
}

/** 工位先播放敲键动画。消息未到时轻触可提前查看，收到后只保留去会议室的入口。 */
function desk(ui, root, time) {
  const { W, H, top, bottom, images, img, text, box, button, $ } = ui;
  const h = Math.round(Math.min(H * 0.62, bottom - 176)), w = Math.round(h * 480 / 270);
  box(0, 0, W, H, '#17172f');
  img(Math.floor(time / 230) % 2 ? images.office2 : images.office, Math.round((W - w) * 0.23), 0, w, h);
  box(0, h, W, 4, ink);
  if ($('message').hidden) {
    ui.hit(root, 0, top, W, bottom - top, 'click', '查看消息');
    return;
  }

  // 将气泡跨在画面和底色之间，窗口内的人物和显示器始终可见。
  const y = h - 32, x = 24, width = W - 2 * x;
  box(x, y + 5, width, 112, '#0f1128');
  box(x, y, width, 112, '#fff6d7', ink, 4);
  box(x + 4, y + 103, width - 8, 5, '#f3c588');
  box(x + 22, y + 18, 48, 26, '#a52b33');
  text('HR', x + 46, y + 31, 16, '#fff', 'center');
  text('方便来一下会议室吗？', x + 22, y + 72, 22, ink, 'left', width - 44);
  button($('meet'), '去会议室', x, y + 132, width, 56, 'gold', 20);
}

/** 离职通知按原存档规则展示现金、房租与欠款文案，点击离开才进入街景。 */
function notice(ui) {
  const { W, H, top, bottom, text, box, button, $ } = ui;
  const y = Math.round(top + (bottom - top - 466) / 2), x = 34;
  box(0, 0, W, H, '#10142c');
  text('人事部  ·  离职通知', W / 2, y + 10, 17, '#bcc3df', 'center');
  text('已毕业', W / 2, y + 69, 47, '#903834', 'center');
  text('已毕业', W / 2, y + 65, 47, gold, 'center');

  // 两道虚线夹住离职清单；金额由业务脚本计算，界面不重复扣除预付款。
  const rows = [
    ['工作年限', '8 年'], ['手头现金', $('startingCash').textContent],
    ['房租尾款', $('housingDue').textContent], ['距离交租', '7 天'], ['精神状态', '良好（装的）']
  ];
  for (let i = x; i < W - x; i += 12) {
    box(i, y + 115, 8, 2, '#505676');
    box(i, y + 325, 8, 2, '#505676');
  }
  rows.forEach(([label, value], i) => {
    const cy = y + 144 + i * 38;
    text(label, x + 4, cy, 19, paper);
    text(value, W - x - 4, cy, 19, gold, 'right');
  });
  // 房租说明限制在一行内，避免不同字体把末尾标点单独挤到下一行。
  text($('rentLine').textContent, W / 2, y + 367, 16, paper, 'center', W - 38);
  button($('finish'), '收好通知，离开公司', x - 8, y + 410, W - 2 * (x - 8), 56, 'gold', 19);
}

/** 跟随抱纸箱的角色平移。镜头、脚步、跳过和租车状态都读取同一个步行进度。 */
function street(ui, root) {
  const { W, H, top, bottom, ctx, images, img, text, box, button, $ } = ui;
  const t = Number(root.style['--walk'] || 0);
  const frame = parseFloat(root.style['--foot'] || '0%') / 50;
  const scale = Math.min(H * 1.11 / 480, (bottom - top - 140) / 270);
  const w = Math.round(480 * scale), h = Math.round(270 * scale);
  const x = Math.round((W - w) * (0.06 + 0.91 * t)), y = Math.round(Math.max(top, H * 0.43 - h / 2));
  box(0, 0, W, H, '#201b38');
  img(images.street, x, y, w, h);

  // 三帧横排，每帧 68×83；脚底在街道原图第 209 行，走到车行停在电动车左边。
  ctx.drawImage(images.walk, frame * 68, 0, 68, 83,
    x + Math.round((66 + 216 * t) * scale), y + Math.round(126 * scale),
    Math.round(68 * scale), Math.round(83 * scale));
  const actionY = Math.round(y + h + (bottom - y - h) / 2 + 4);
  text($('quip').textContent, W / 2, actionY - 32, 17, paper, 'center', W - 28);
  if ($('rent').hidden) {
    button($('skipWalk'), '走到车行  ›', W / 2 - 88, actionY, 176, 48, 'normal', 17);
  } else {
    button($('rent'), $('rent').textContent, 24, actionY, W - 48, 56, 'gold', 19);
  }
}

/** 仅绘制当前序章场景并登记可用触点；关闭动画后封面与工位保持第一帧。 */
module.exports = function draw(ui, root) {
  const time = ui.$('pause')?.getAttribute('aria-pressed') === 'true' ? 0 : Date.now();
  switch (root.id) {
    case 'title': return title(ui, time);
    case 'desk': return desk(ui, root, time);
    case 'notice': return notice(ui);
    case 'street': return street(ui, root);
  }
};
