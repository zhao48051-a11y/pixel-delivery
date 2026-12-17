'use strict';

// 顶栏、提示和弹窗沿用海军蓝底色，金色标出主要操作，薄荷绿表示已开启。
const ink = '#111831', paper = '#fff8df', gold = '#ffda56', mint = '#88f6cb', muted = '#c2d3f1';

/** 左侧排列返回、音量和设置，右侧给微信胶囊留空。返回键是否出现由当前场景决定。 */
function bar(ui, document) {
  const { images, ctx, barY, button } = ui;
  let x = 12;
  // 原图标横排，每格 12 像素；声音按原脚本的总静音状态切换，保留音乐和音效各自的开关。
  function tool(node, frame, label) {
    button(node, images.icons ? '' : label, x, barY - 22, 44, 44, 'normal', 15);
    if (images.icons) ctx.drawImage(images.icons, frame * 12, 0, 12, 12, x + 11, barY - 12, 22, 22);
    x += 50;
  }
  const home = document.getElementById('home'), sound = document.getElementById('sound');
  if (!home.hidden) tool(home, 3, '返回');
  const off = sound.classList.contains('muted');
  tool(sound, off ? 5 : 4, off ? '开声' : '静音');
  tool(document.getElementById('options'), 6, '设置');
}

/** 提示不截获触摸。成就的显示时长由游戏计时；存档异常持续显示在顶栏，避开骑行按键。 */
function alert(ui, document) {
  const { W, H, barY, box, text } = ui;
  const award = document.getElementById('award'), warning = document.getElementById('warning');
  if (!award.hidden) {
    const y = Math.round(H * 0.57);
    box(45, y + 4, W - 90, 42, ink);
    box(45, y, W - 90, 42, '#463253', gold, 3);
    text(award.textContent, W / 2, y + 21, 17, '#fff1a0', 'center', W - 110);
  }
  if (!warning.hidden) {
    // 只压缩存档提示的显示文案，不改变读写保护。损坏的旧档不会被本局覆盖。
    const msg = warning.textContent;
    const reason = msg.includes('原档') ? '已保留原档' : msg.includes('空间') ? '保存失败' : '存储不可用';
    box(164, barY - 21, 111, 42, '#842336', ink);
    text(reason, 220, barY - 9, 14, paper, 'center');
    text('本次不保存', 220, barY + 9, 14, '#ffe1ad', 'center');
  }
}

/** 开关状态以游戏脚本写入的 aria-checked 为准；整行都能点击，修改后由原逻辑保存。 */
function settings(ui, root, x, y, w) {
  root.querySelectorAll('[data-setting]').forEach((node, i) => {
    const enabled = node.getAttribute('aria-checked') === 'true', row = y + i * 59;
    ui.button(node, '', x, row, w, 52);
    // 只取按钮自身的名称，避免把子控件的开关状态重复画在左侧。
    ui.text(node.ownText, x + 17, row + 25, 18, paper);
    ui.box(x + w - 84, row + 10, 68, 30, enabled ? mint : '#1b2847', ink);
    ui.box(x + w - (enabled ? 39 : 79), row + 15, 18, 20, enabled ? ink : muted);
    ui.text(enabled ? '开' : '关', x + w - (enabled ? 61 : 40), row + 25, 15, enabled ? ink : muted, 'center');
  });
  ui.text(root.querySelector('p').textContent, ui.W / 2, y + 198, 15, muted, 'center', w);
  ui.button(root.querySelector('[data-close]'), '完成', x, y + 225, w, 50, 'gold', 18);
}

/** 介绍只列触屏上能做的操作。试玩走独立的午高峰入口，不覆盖正式存档。 */
function intro(ui, root, x, y, w) {
  const { box, text, button } = ui;
  text('写了八年代码，一条 HR 消息，', x, y + 10, 17, paper, 'left', w);
  text('让你成了像素湾的外卖骑手。', x, y + 36, 17, paper, 'left', w);
  text('离交租还剩 7 天，你能凑齐房租吗？', x, y + 66, 17, gold, 'left', w);

  // 保留游戏里实际出现的操作名，方便第一次进入街道时找到同名按键。
  const tips = [
    ['接单', '选好订单，按住前往，跟黄线骑行。'],
    ['骑行', '拖摇杆，按住加速，转弯点漂移。'],
    ['送餐', '到店点目标卡取餐，再跟提示送达。'],
    ['收工', '晚上回家写导航，给明天找条近道。']
  ];
  tips.forEach(([title, line], i) => {
    const row = y + 100 + i * 44;
    box(x, row, w, 39, '#172442');
    text(title, x + 10, row + 20, 16, mint);
    text(line, x + 54, row + 20, 15, paper, 'left', w - 63);
  });
  button(ui.$('tryRush'), '试跑午高峰 · 不写存档', x, y + 295, w, 50, 'gold', 18);
  button(root.querySelector('[data-close]'), '返回标题', x, y + 353, w, 48, 'normal', 17);
}

/** 只有确认重开会替换进度，关闭弹窗保留现有存档，两种选择均复用原控件。 */
function restart(ui, root, x, y, w) {
  ui.text('从工位重新开始会替换当前进度。', ui.W / 2, y + 16, 17, paper, 'center', w);
  ui.text('游戏设置会保留。', ui.W / 2, y + 44, 16, muted, 'center');
  ui.button(root.querySelector('[data-close]'), '保留进度', x, y + 80, w, 50, 'gold', 18);
  ui.button(ui.$('replace'), '确认重开', x, y + 139, w, 48, 'danger', 17);
}

// 按正文和操作数量预留面板高度，短屏也无需滚动就能看到关闭按钮。
const panels = { settings: [365, settings], intro: [491, intro], restart: [277, restart] };

/** 主循环已遮罩并清空底层热区；在安全区中间绘制当前弹窗及其专属触点。 */
function dialog(ui, root) {
  const { W, top, bottom, box, text } = ui;
  const [height, content] = panels[root.id];
  const y = Math.round((top + bottom - height) / 2);
  box(17, y + 6, W - 34, height, ink);
  box(17, y, W - 34, height, '#242f51', ink, 4);
  box(21, y + 4, W - 42, height - 8, null, '#65729b', 3);
  text(root.querySelector('h2').textContent, W / 2, y + 35, 23, gold, 'center');
  content(ui, root, 38, y + 66, W - 76);
}

module.exports = { bar, alert, dialog };
