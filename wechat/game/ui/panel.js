'use strict';

// 日间弹窗沿用街景和菜单的配色；橙色留给急单、低电及提前退单等提醒。
const ink = '#10182f', navy = '#243252', line = '#526892', inset = '#172340';
const paper = '#fff8df', fog = '#bbd6f2', gold = '#ffdc59', mint = '#92f6c3', warn = '#ffb684';
const has = (node, name) => node.classList.contains(name);

/** 用触屏动作解释原游戏里的键盘教学，其余剧情、金额和任务条件照原文展示。 */
function mobileText(value) {
  if (value.startsWith('按 E 进店')) return '进店后点取餐架上的餐号。出门按住「前往」导航，或手动加速，转弯时点「漂移」。';
  if (value.startsWith('试跑不写存档')) return '试跑不写存档。点左上角返回正式游戏。';
  if (value.startsWith('先接一单拉面')) return '先接一单拉面。沿黄线骑，或按住「前往」自动跟线。到店点目标卡进店，来电时点选回复。';
  if (value.startsWith('摇杆 / WASD')) return '拖动摇杆骑行，按住「前往」跟线。手动加速过弯时点「漂移」。点目标卡互动，打开地图选目的地。';
  if (value.startsWith('11:00～14:00 按 R')) return '11:00～14:00 点急单抢单，准时连击每单多赚 ¥1～5。来电时直接点选回复。';
  if (value.startsWith('等红灯时看倒计时')) return '绿灯亮时点「起步」短暂提速，按住「前往」时也能用。';
  return value.replace('点柜子或按 C 换满', '点柜子换满');
}

/** 横排页签、订单操作或委托选项。是否可点及对应的游戏动作仍由原按钮决定。 */
function choices(ui, row, x, y, w) {
  const buttons = row.children.filter(b => !b.hidden);
  const width = (w + 6) / buttons.length - 6;
  buttons.forEach((b, i) => {
    ui.button(b, b.textContent, x + i * (width + 6), y, width, 46,
      has(b, 'sunny') ? 'gold' : 'normal', buttons.length > 2 ? 15 : 16);
  });
}

/** 晨报用原版天际线，以太阳和大桥为中心裁切横幅，保留骑手原图比例。 */
function morning({ctx, images, box, img}, x, y, w) {
  box(x, y, w, 108, inset, ink);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 2, w - 4, 104);
  ctx.clip();
  img(images.sky, x, y - 39, w, Math.round(w * 320 / 560));
  img(images.rider, x + 20, y + 34, 78, 69);
  ctx.restore();
}

/** 晨报与背包共用房租进度。已交租时原账单不带进度条，直接显示结清说明。 */
function rent({box, text}, bill, x, y, w, h) {
  box(x, y, w, h, inset, ink);
  let cursor = y + 18;
  for (const row of bill.children) {
    if (has(row, 'rent-track')) {
      // 宽度来自当日可用现金占房租的百分比，不能将预付房租重复计入。
      const rate = Math.min(100, Math.max(0, parseFloat(row.firstChild.style.width))) / 100;
      box(x + 12, cursor - 5, w - 24, 10, '#40547b');
      if (rate) box(x + 12, cursor - 5, Math.round((w - 24) * rate), 10, mint);
    } else if (row === bill.firstChild) {
      text(row.ownText, x + 12, cursor, 15, warn, 'left', w - 134);
      text(row.firstChild.textContent, x + w - 12, cursor, 17, gold, 'right', 105);
    } else {
      const hint = row.tagName === 'SMALL';
      text(row.textContent, x + 12, cursor, hint ? 14 : 16, hint ? fog : paper, 'left', w - 24);
    }
    cursor += 23;
  }
}

/** 背包属性按两列排列，将标签和值分开，余额增长时只缩放数值。 */
function readings({box, text}, node, x, y, w) {
  const width = (w - 6) / 2;
  node.children.forEach((item, i) => {
    const left = x + i % 2 * (width + 6), top = y + Math.floor(i / 2) * 39;
    box(left, top, width, 35, inset);
    text(item.ownText, left + 10, top + 18, 15, fog);
    text(item.firstChild.textContent, left + width - 10, top + 18, 17, gold, 'right', width - 60);
  });
}

/** 只编辑当前表单。数字键盘和开关均不提交，点击保存时原逻辑才会校验并写入存档。 */
function filters({box, text, hit, editNumber}, form, x, y, w) {
  form.children.forEach((label, i) => {
    const input = label.firstChild, top = y + i * 56;
    box(x, top, w, 50, inset, ink);
    text(label.ownText, x + 14, top + 25, 16, paper);
    if (input.type === 'checkbox') {
      // 整行都可切换；开关位置和颜色一起指示当前值。
      const left = x + w - 68;
      box(left, top + 12, 54, 26, input.checked ? mint : line);
      box(left + (input.checked ? 31 : 3), top + 15, 20, 20, input.checked ? inset : fog);
      hit(() => { input.checked = !input.checked; }, x, top, w, 50, 'click', label.ownText);
    } else {
      box(x + w - 148, top + 7, 86, 36, navy, line);
      text(String(input.value), x + w - 105, top + 25, 17, gold, 'center', 76);
      text('修改', x + w - 14, top + 25, 15, mint, 'right');
      hit(() => editNumber(input), x, top, w, 50, 'click', label.ownText);
    }
  });
}

/** 订单的错餐、代买等提醒有时追加在按钮之后，统一放在操作区上方，避免被忽略。 */
function offer(ui, item, x, y, w, h) {
  const {box, text} = ui, head = item.firstChild;
  const urgent = has(item, 'express');
  box(x, y, w, h, inset, urgent ? warn : line);
  box(x + 2, y + 2, w - 4, 34, urgent ? '#60384a' : '#31466c');
  text(head.ownText, x + 12, y + 19, 18, urgent ? warn : paper, 'left', w - 102);
  text(head.firstChild.textContent, x + w - 12, y + 19, 21, gold, 'right', 72);
  let cursor = y + 51;
  for (const row of item.children) {
    if (row === head || has(row, 'choices')) continue;
    const color = has(row, 'power-warning') ? warn : has(row, 'trip') ? mint : fog;
    text(row.textContent, x + 12, cursor, row.tagName === 'SMALL' ? 14 : 15, color, 'left', w - 24);
    cursor += 22;
  }
  choices(ui, item.querySelector('.choices'), x + 8, y + h - 54, w - 16);
}

/** 按实际熟悉度点亮三颗像素心，避免微信字体缺少心形字符。 */
function hearts({box}, group, x, y) {
  group.children.forEach((heart, i) => {
    const left = x + i * 18, color = has(heart, 'lit') ? '#ff778a' : '#50648c';
    box(left + 2, y, 4, 2, color);
    box(left + 8, y, 4, 2, color);
    box(left, y + 2, 14, 4, color);
    for (let n = 1; n <= 3; n++) box(left + n * 2, y + 4 + n * 2, 14 - n * 4, 2, color);
  });
}

/** 名册和对话共用原游戏绘制的头像。仅名册整行响应点击，去向和能否拜访由原按钮判定。 */
function friend(ui, node, x, y, w) {
  const {box, img, text, hit} = ui, body = node.children[1];
  const roster = has(node, 'friend-row'), name = body.firstChild;
  box(x, y, w, 68, inset, line);
  box(x + 8, y + 8, 52, 52, '#374e79');
  img(node.firstChild.canvas, x + 8, y + 8, 52, 52);
  if (roster) {
    text(name.ownText, x + 70, y + 23, 16, node.disabled ? fog : paper, 'left', 88);
    hearts(ui, name.lastChild, x + 162, y + 17);
    text(body.lastChild.textContent, x + 70, y + 46, 14, fog, 'left', w - 160);
    text(node.lastChild.textContent, x + w - 10, y + 34, 15, node.disabled ? fog : mint, 'right', 76);
    hit(node, x, y, w, 68, 'click', name.ownText);
  } else {
    text(body.ownText || name.textContent, x + 72, y + 23, 16, paper, 'left', w - 84);
    hearts(ui, body.lastChild, x + 72, y + 40);
  }
}

/** 接收日间普通弹窗的原控件树。先测量各块高度，短弹窗居中，长列表只滚动正文。 */
module.exports = function draw(ui, root) {
  const {W, top, bottom, box, text, button, scroll, wrap} = ui;
  const header = root.firstChild, close = header.querySelector('.dismiss');
  const tabs = root.querySelector('.phone-tabs'), width = W - 52;
  const blocks = [];
  let total = 0;
  // 只记录绘制位置，实际绑定热区必须等 scroll 建好裁剪区后再进行。
  function add(h, paint) {
    blocks.push({offset: total, paint});
    total += h + 9;
  }
  for (const node of root.children) {
    if (node.hidden || node === header || node === tabs || has(node, 'menu-hint')) continue;
    const count = node.children.length;
    if (has(node, 'morning-art')) {
      add(108, (x, y) => morning(ui, x, y, width));
    } else if (has(node, 'rent-slip')) {
      const h = 13 + count * 23;
      add(h, (x, y) => rent(ui, node, x, y, width, h));
    } else if (has(node, 'readings')) {
      add(Math.ceil(count / 2) * 39 - 4, (x, y) => readings(ui, node, x, y, width));
    } else if (has(node, 'filters')) {
      add(count * 56 - 6, (x, y) => filters(ui, node, x, y, width));
    } else if (has(node, 'friend-list')) {
      for (const row of node.children) add(68, (x, y) => friend(ui, row, x, y, width));
    } else if (has(node, 'friend-chat')) {
      add(68, (x, y) => friend(ui, node, x, y, width));
    } else if (node.tagName === 'ARTICLE' && has(node, 'offer')) {
      // 订单含一个标题和一组按钮，其他每条路线、时间或补充提醒分别占一行。
      const h = 100 + (count - 2) * 22;
      add(h, (x, y) => offer(ui, node, x, y, width, h));
    } else if (has(node, 'choices')) {
      add(46, (x, y) => choices(ui, node, x, y, width));
    } else if (node.tagName === 'BUTTON') {
      const style = has(node, 'sunny') ? 'gold' : has(node, 'power-warning') ? 'danger' : 'normal';
      add(48, (x, y) => button(node, node.textContent, x, y, width, 48, style, 17));
    } else if (has(node, 'offer')) {
      // 委托乐谱、装箱顺序和找零进度需要保留空位及先后顺序，整行居中展示。
      add(58, (x, y) => {
        box(x, y, width, 58, inset, line);
        text(node.textContent, x + width / 2, y + 29, 19, gold, 'center', width - 22);
      });
    } else {
      // 结算收入、任务反馈和风险提示用颜色区分，长句按屏幕可用宽度换行。
      const value = mobileText(node.textContent);
      const reward = has(node, 'friend-result') || /^(余额|成就|已解锁|街坊酬谢)/.test(value);
      const color = reward ? mint : /退单|房租还差|超时 −|洒出 −/.test(value) ? warn : paper;
      const lines = wrap(value, width - 8, 16);
      add(lines.length * 23 + 2, (x, y) => {
        lines.forEach((line, i) => text(line, x + 4, y + 13 + i * 23, 16, color, 'left', width - 8));
      });
    }
  }

  // 固定页签和标题，晨报与强制收摊不提供关闭入口，必须由玩家选择下一步。
  const headH = tabs ? 120 : 64;
  const height = Math.min(total + headH + 6, bottom - top - 16);
  const y = Math.round((top + bottom - height) / 2);
  box(12, y + 4, W - 24, height, ink);
  box(12, y, W - 24, height, navy, ink, 3);
  box(15, y + 3, W - 30, 3, line);
  box(26, y + 19, 6, 22, gold);
  text(header.firstChild.textContent, 43, y + 30, 21, gold, 'left', W - (close ? 122 : 70));
  if (close) button(close, '×', W - 69, y + 8, 44, 44, 'quiet', 24);
  if (tabs) choices(ui, tabs, 26, y + 61, width);
  box(26, y + headH - 8, width, 2, line);
  scroll(root, 26, y + headH, width, height - headH - 6, (left, start) => {
    for (const block of blocks) block.paint(left, start + block.offset);
    return total;
  });
};
