'use strict';

// 夜间共用的面板、文字和状态色；薄荷绿指引下一步，金色用于确认和奖励。
const ink = '#111831', panel = '#202d50', edge = '#506796', paper = '#fff3d2';
const muted = '#c0cee9', mint = '#87efd1', gold = '#ffd269', coral = '#ff997b';
const has = (node, name) => node.classList.contains(name);
const pressed = node => node.getAttribute('aria-pressed') === 'true';

// 原页面用内嵌矢量图标，小游戏改用十格像素画。前六张与主菜单同序，最后一张是房间的小锅。
const colors = { a: '#8ec5df', b: ink, c: mint, d: gold, e: paper, f: '#f58060', g: '#a95652' };
const icons = [
  ['..........','.aaaaaaaa.','.abbbbbba.','.abcbbbba.','.abbcbbba.','.abcbccba.','.abbbbbba.','.aaaaaaaa.','..........','aaaaaaaaaa'],
  ['...gggg...','...g..g...','.dddddddd.','.eeeeeeee.','.dddddddd.','.gggeeggg.','.dddeeddd.','.dddddddd.','.dddddddd.','.gggggggg.'],
  ['....ff....','...ffff...','..ffggff..','.ffggggff.','ffggggggff','.gggggggg.','.geebbeeg.','.geebbeeg.','.gggbbggg.','.gggbbggg.'],
  ['....dd....','.ccccccc..','.ceeeeccc.','.ccccccc..','....dd....','..fffffff.','.fffeeeef.','..fffffff.','....dd....','..dddddd..'],
  ['..........','..eeeeee..','dddddddddd','d.deddgd.d','d.deddgd.d','.dddddddd.','...dddd...','....dd....','....dd....','..dddddd..'],
  ['......ff..','.eee.gefe.','geeeegefeg','geggegeefg','geeeegeeeg','geggegeeeg','geeeegeeeg','geeeegeeeg','ggggeegggg','....gg....'],
  ['...e..e...','..e..e....','..e..e....','.bbbbbbbb.','.eeeeeeee.','bbfddfffbb','bbfdffffbb','.bffffffb.','..bggggb..','...bbbb...']
];

/** 在指定中心逐行绘制像素图，空白格保留底图，避免使用额外图片资源。 */
function icon(ui, index, cx, cy, size) {
  const x = Math.round(cx - size * 5), y = Math.round(cy - size * 5);
  icons[index].forEach((line, row) => {
    for (let i = 0; i < line.length; i++) {
      if (colors[line[i]]) ui.box(x + i * size, y + row * size, size, size, colors[line[i]]);
    }
  });
}

/** 显示原游戏已叠好家具的房间。按物件百分比定位气泡，点击区域向下覆盖物件本身。 */
function room(ui, root, x, y, w, h) {
  const scene = root.querySelector('.n-scene');
  ui.box(x - 2, y - 2, w + 4, h + 5, ink);
  ui.img(scene.querySelector('canvas').canvas, x, y, w, h);
  icon(ui, 6, x + w * 0.88, y + h * 0.81, w >= 300 ? 3 : 2);

  // 已完成、建议、当前和故障互相区分；结局时原逻辑会清空所有热点。
  for (const node of scene.querySelectorAll('button')) {
    const cx = x + Math.round(w * parseFloat(node.style.left) / 100);
    const ty = y + Math.round(h * parseFloat(node.style.top) / 100);
    const done = has(node, 'n-done'), alarm = has(node, 'n-alarm');
    const fill = alarm ? '#813d4b' : pressed(node) ? gold : has(node, 'n-next') ? mint : done ? panel : paper;
    const width = alarm ? 62 : w < 300 ? 42 : 50;
    const left = cx - width / 2;
    ui.box(left, ty, width, 25, fill, alarm ? gold : done ? '#509c9c' : ink);
    ui.text(node.textContent, cx, ty + 12, 14, alarm ? paper : done && !pressed(node) ? mint : ink, 'center', width - 6);
    ui.box(cx - 5, ty + 25, 10, 3, done ? mint : fill);
    ui.box(cx - 2, ty + 28, 4, 3, done ? mint : fill);
    const target = Math.max(width, Math.round(w * 0.18));
    ui.hit(node, cx - target / 2, ty, target, Math.round(h * 0.34), 'click', node.getAttribute('aria-label'));
  }
}

/** 展示日期、夜间状态和房租提醒。详情页把六项状态排到房间右边，腾出列表与小游戏空间。 */
function status(ui, root, x, y, w, full) {
  const ticker = root.querySelector('.n-ticker'), wallet = root.querySelector('.n-wallet');
  ui.text(ticker.firstChild.textContent, x, y + 13, 17, paper, 'left', w - 110);
  ui.text(ticker.lastChild.textContent, x + w, y + 13, 16, gold, 'right', 106);
  y += 30;

  // 短屏首页先扣除日期、钱包与状态、标题与建议、三行菜单和睡觉键，再等比缩小房间。
  const roomSpace = ui.bottom - ui.top - 30 - 77 - 84 - 144 - 60;
  const roomW = full ? Math.min(w, Math.max(256, Math.floor(roomSpace * 16 / 9))) : w - 110;
  const roomH = Math.round(roomW * 9 / 16);
  room(ui, root, full ? Math.round((ui.W - roomW) / 2) : x, y, roomW, roomH);
  const sx = full ? x : x + roomW + 7, sy = full ? y + roomH + 33 : y;
  const sw = full ? w : w - roomW - 7, sh = full ? 44 : roomH;
  const columns = full ? 6 : 2, cw = sw / columns, ch = full ? sh : sh / 3;
  ui.box(sx, sy, sw, sh, panel);
  root.querySelector('.n-vitals').children.forEach((node, i) => {
    const cx = sx + (i % columns + 0.5) * cw, cy = sy + (Math.floor(i / columns) + 0.5) * ch;
    const value = node.lastChild.textContent;
    const low = value.endsWith('%') && parseInt(value, 10) <= 20;
    if (i % columns) ui.box(cx - cw / 2, cy - 13, 1, 26, edge);
    ui.text(node.ownText, cx, cy - 9, 12, muted, 'center', cw - 4);
    ui.text(value, cx, cy + 9, 15, low ? coral : paper, 'center', cw - 4);
  });
  y += roomH;
  const rent = wallet.lastChild.textContent;
  ui.text(wallet.firstChild.textContent, x, y + 18, 16, gold, 'left', w * 0.45);
  ui.text(rent, x + w, y + 18, 14, /今晚|待补/.test(rent) ? coral : paper, 'right', w * 0.54);
  return full ? sy + sh : y + 34;
}

/** 按原页面决定是否显示返回键和账单。建议只跳转到详情，确认消费仍由原按钮处理。 */
function heading(ui, root, x, y, w, main) {
  const group = root.querySelector('.n-heading');
  const back = group.querySelector('button'), title = group.querySelector('h2').textContent;
  if (main) {
    ui.text(title, x, y + 17, 18, gold);
    ui.text(group.querySelector('small').textContent, x + w, y + 17, 14, paper, 'right', w - 78);
    y += 34;
  } else {
    // 技能详情、面试等分支的返回目标不同，直接绑定原按钮保留相应层级。
    if (!back.hidden) ui.button(back, back.textContent, x, y, 74, 42, 'quiet', 15);
    ui.text(title, ui.W / 2, y + 20, 20, gold, 'center', w - 156);
    y += 47;
  }
  const info = root.querySelector('.n-info'), guide = info.querySelector('button');
  if (guide) {
    ui.button(guide, '建议  ·  ' + guide.textContent + '  ›', x, y, w, 44, 'mint', 16);
    return y + 50;
  }
  // 普通说明、成功反馈和错误提示使用不同底色；长消息按实际行数为列表让位。
  const warn = has(info, 'n-alert'), ok = has(info, 'n-flash');
  const lines = ui.wrap(info.textContent, w - 24, 15), h = 14 + 20 * lines.length;
  ui.box(x, y, w, h, warn ? '#713847' : ok ? '#15494e' : ink);
  ui.box(x, y, 4, h, warn ? coral : ok ? mint : gold);
  lines.forEach((line, i) => ui.text(line, x + 13, y + 17 + i * 20, 15, ok ? mint : paper, 'left', w - 23));
  return y + h + 7;
}

/** 首页按原控件顺序排成两列三行，最矮也保留可点的高度。 */
function menu(ui, list, x, y, w, h) {
  const cw = (w - 6) / 2, ch = Math.max(44, Math.floor((h - 12) / 3));
  list.children.forEach((node, index) => {
    const left = x + index % 2 * (cw + 6), top = y + Math.floor(index / 2) * (ch + 6);
    const cy = top + ch / 2, suggested = has(node, 'n-recommend');
    ui.box(left, top, cw, ch, suggested ? '#215b65' : '#324972', suggested ? mint : edge);
    ui.box(left + 2, top + ch - 5, cw - 4, 3, suggested ? '#1b4548' : panel);
    icon(ui, index, left + 26, cy - 1, ch >= 53 ? 3 : 2);
    const name = node.firstChild.ownText;
    ui.text(name, left + 50, cy - 10, 16, paper, 'left', cw - 56);
    ui.text(node.lastChild.textContent, left + 50, cy + 9, 14, suggested ? mint : gold, 'left', cw - 56);
    ui.hit(node, left, top, cw, ch, 'click', name);
  });
  return ch * 3 + 12;
}

/** 导航回放中用海浪、路障和中心线区分三种路况，保留原文和里程供玩家判断。 */
function lane(ui, node, x, y) {
  const sea = has(node, 'sea'), closed = has(node, 'closed');
  ui.box(x, y - 8, 120, 16, sea ? '#328abb' : closed ? paper : ink, sea ? '#4bafd5' : closed ? ink : '#87bc7c');
  for (let i = 0; i < 8; i++) {
    const dx = x + 4 + i * 14;
    if (closed) {
      for (let j = 0; j < 3; j++) ui.box(dx + j * 2, y + 2 - j * 4, 7, 4, '#e9763a');
    } else if (sea) {
      ui.box(dx, y - 2, 7, 2, mint);
      ui.box(dx + 7, y, 7, 2, mint);
    } else ui.box(dx, y - 1, 8, 2, gold);
  }
}

/** 统一绘制技能、商店、答题、成就和结局条目。不可操作的条目仍展示进度和拒绝原因。 */
function row(ui, node, x, y, w) {
  const button = node.tagName === 'BUTTON', name = button ? node.firstChild.ownText : node.ownText;
  const badge = node.querySelector('b'), detail = node.querySelector('small');
  const badgeW = badge ? 91 : 0, width = w - badgeW - 24;
  const notes = detail ? ui.wrap(detail.textContent, width, 14) : [];
  const h = Math.max(50, 39 + notes.length * 18), cy = y + h / 2;
  const fault = has(node, 'n-fault'), picked = has(node, 'n-recommend'), got = has(node, 'n-got');
  const bg = fault ? '#783847' : picked ? '#245962' : node.disabled || !button ? panel : '#334b78';
  const accent = fault ? coral : picked || got ? mint : node.disabled || !button ? '#38496e' : edge;
  ui.box(x, y, w, h, bg, accent);
  ui.text(name, x + 12, notes.length ? y + 18 : cy, 16, got ? mint : node.disabled ? muted : paper, 'left', width);
  notes.forEach((line, i) => ui.text(line, x + 12, y + 38 + 18 * i, 14, fault ? paper : muted, 'left', width));
  if (has(node, 'n-lane')) lane(ui, node, x + 110, cy);
  // 价格缺口和版本耗时分两行；选择技能会直接计时，单独突出可开发的按钮。
  if (badge) {
    const lines = badge.textContent.split('\n'), skill = has(node, 'n-skill') && !node.disabled;
    const bx = x + w - 10 - badgeW / 2;
    if (skill) ui.box(bx - 43, cy - 20, 86, 40, gold);
    const color = skill ? ink : got ? mint : node.disabled ? muted : gold;
    lines.forEach((line, i) => ui.text(line, bx, cy + (i - (lines.length - 1) / 2) * 17, 14, color, 'center', badgeW - 3));
  }
  if (button && !node.disabled) ui.hit(node, x, y, w, h, 'click', name);
  return h;
}

/** 维修板直接读取九格接头的朝向与亮灯状态，旋转、扣时和结账由原按钮完成。 */
function wires(ui, grid, x, y, w, available) {
  // 每格取偶数宽度，保证上下左右两半电线在格子边界对齐。
  const size = 2 * Math.max(25, Math.floor(Math.min(w - 84, available - 8) / 6));
  const half = size / 2, left = x + (w - 3 * size) / 2;
  const thick = Math.round(size * 0.09);
  grid.children.forEach((node, i) => {
    const tx = left + i % 3 * size, ty = y + Math.floor(i / 3) * size;
    const cx = tx + half, cy = ty + half;
    const color = has(node, 'n-on') ? mint : '#879bbf';
    ui.box(tx, ty, size, size, '#30456a', ink);
    // 原接头的旋转角度以正上方为零，顺时针每九十度切换一个出口。
    for (const arm of node.children) {
      const direction = Number(arm.style.transform.match(/\d+/)[0]) / 90;
      if (direction % 2 === 0) ui.box(cx - thick, direction === 0 ? ty : cy, thick * 2, half, color);
      else ui.box(direction === 1 ? cx : tx, cy - thick, half, thick * 2, color);
    }
    ui.box(cx - thick - 3, cy - thick - 3, thick * 2 + 6, thick * 2 + 6, paper, color, 3);
    if (!node.disabled) ui.hit(node, tx, ty, size, size, 'click', node.getAttribute('aria-label'));
  });
  // 电源和灯的位置随当日委托改变，接通后目标灯变亮。
  const live = has(grid, 'n-live');
  for (const key of ['--inlet', '--outlet']) {
    const input = key === '--inlet', cy = y + half + size * Number(grid.style.getPropertyValue(key));
    const cx = input ? left - 20 : left + size * 3 + 20;
    ui.box(cx - 17, cy - 17, 34, 34, input ? mint : live ? gold : panel, input ? mint : gold);
    ui.text(input ? '电' : '灯', cx, cy, 17, input || live ? ink : gold, 'center');
  }
  return size * 3;
}

/** 配菜用双列多选，选中时同时变色并显示标记，按钮自身负责替换先选的食材。 */
function food(ui, grid, x, y, w, available) {
  const cw = (w - 8) / 2, ch = Math.max(58, Math.min(90, Math.floor((available - 8) / 2)));
  grid.children.forEach((node, i) => {
    const left = x + i % 2 * (cw + 8), top = y + Math.floor(i / 2) * (ch + 8);
    const cx = left + cw / 2, cy = top + ch / 2, on = pressed(node);
    ui.box(left, top, cw, ch, on ? '#235c61' : '#334b78', on ? mint : edge);
    ui.box(left + 9, top + 9, 12, 12, on ? mint : ink, on ? mint : muted);
    ui.text(node.ownText, cx, cy - 10, 17, on ? gold : paper, 'center', cw - 46);
    ui.text(node.firstChild.textContent, cx, cy + 12, 14, on ? paper : muted, 'center');
    ui.hit(node, left, top, cw, ch, 'click', node.ownText);
  });
  return ch * 2 + 8;
}

/** 十二格火候条以金框标目标，填色显示已投入火力，二者重合才整格变金。 */
function meter(ui, node, x, y, w) {
  ui.text(node.firstChild.textContent, x + w / 2, y + 10, 16, gold, 'center');
  const cells = node.lastChild.children, width = (w + 3) / cells.length;
  cells.forEach((cell, i) => {
    const ideal = has(cell, 'n-ideal'), filled = has(cell, 'n-filled');
    const fill = filled ? ideal ? gold : mint : ideal ? '#745643' : '#3a5078';
    ui.box(x + i * width, y + 25, width - 3, 20, fill, ideal ? gold : null, 3);
  });
  return 49;
}

/** 故事、调试题干和完结文案按行显示；调试灯与原用例同步，避免重新推算关卡。 */
function paragraph(ui, node, x, y, w) {
  const log = has(node, 'n-log'), width = w - (log ? 88 : 24);
  const lines = ui.wrap(node.ownText, width, 16), h = lines.length * 23 + 24;
  ui.box(x, y, w, h, ink);
  lines.forEach((line, i) => ui.text(line, x + 12, y + 23 + i * 23, 16, log ? mint : paper, 'left', width));
  if (log) {
    node.lastChild.children.forEach((lamp, i) => {
      const color = has(lamp, 'pass') ? mint : has(lamp, 'active') ? gold : edge;
      ui.box(x + w - 64 + 18 * i, y + h / 2 - 6, 12, 12, color);
    });
  }
  return h;
}

/** 按原控件类型绘制列表中的一段内容，返回实际占用高度供滚动容器计算范围。 */
function entry(ui, node, x, y, w, available) {
  if (has(node, 'n-wires')) return wires(ui, node, x, y, w, available);
  if (has(node, 'n-food')) return food(ui, node, x, y, w, available);
  if (has(node, 'n-art')) {
    // 小锅和成品由原脚本逐像素绘制，预留火候条与三档按钮，避免短屏要先滚动才能添火。
    const height = Math.min(168, Math.max(74, available - 122)), width = Math.round(height * 144 / 84);
    ui.img(node.firstChild.canvas, Math.round(x + (w - width) / 2), y, width, height);
    return height;
  }
  if (has(node, 'n-heat')) return meter(ui, node, x, y, w);
  if (has(node, 'n-flames')) {
    const width = (w - 12) / 3;
    node.children.forEach((key, i) => ui.button(key, key.textContent, x + i * (width + 6), y, width, 48, 'normal', 16));
    return 48;
  }
  if (node.tagName === 'P' || has(node, 'n-log')) return paragraph(ui, node, x, y, w);
  return row(ui, node, x, y, w);
}

/** 绘制夜间页面。只读控件树并转发触控，所有存档、跨日与结局判定沿用原游戏逻辑。 */
module.exports = function drawNight(ui, root) {
  const x = 12, w = ui.W - x * 2, main = has(root, 'n-main');
  const list = root.querySelector('.n-list'), foot = root.querySelector('.n-foot').firstChild;
  const final = !main && root.querySelector('.n-heading').querySelector('button').hidden;
  ui.box(0, ui.top, ui.W, ui.bottom - ui.top, '#18213f');
  // 首页和结局以房间为主图，其他页面压缩房间但仍可直接点物件切换。
  const headerY = status(ui, root, x, ui.top, w, main || final);
  const y = heading(ui, root, x, headerY, w, main);
  const height = ui.bottom - y - (foot ? 60 : 6);
  ui.scroll(list, x, y, w, height, (left, start, width) => {
    if (main) return menu(ui, list, left, start, width, height);
    let used = 0;
    for (const node of list.children) {
      if (used) used += 7;
      used += entry(ui, node, left, start + used, width, height);
    }
    return used;
  });
  // 睡觉、交租和月末操作始终固定在安全区上方；加班会耗完余下时间，保持低强调样式。
  if (foot) {
    const overtime = has(foot, 'n-overtime');
    ui.button(foot, foot.textContent, x, ui.bottom - 52, w, 48, overtime ? 'quiet' : 'gold', overtime ? 15 : 17);
  }
};
