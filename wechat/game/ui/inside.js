'use strict';

// 门店和住宅沿用同一组提示色：黄牌是线索，薄荷绿是走近，红牌是急需补救的目标。
const ink = '#111831', panel = '#202d50', edge = '#506796', paper = '#fff3d2';
const mint = '#87efd1', gold = '#ffda62', danger = '#9e293a';
const has = (node, name) => node.classList.contains(name);

/** 先绑定完整场景供点地行走，再让标牌优先响应。两层都用同一块画布的缩放比例。 */
function yard(ui, field, x, y, w, h) {
  const canvas = field.querySelector('canvas');
  ui.box(x - 3, y - 3, w + 6, h + 6, ink);
  ui.img(canvas.canvas, x, y, w, h);
  ui.hit(canvas, x, y, w, h, 'click', '点地面行走或点物品互动');

  // 标牌直接使用原场景给出的百分比坐标。扩大手指点击范围，不改变脚底的到达判定。
  for (const tag of field.querySelectorAll('.walk-tag')) {
    const cx = x + Math.round(w * parseFloat(tag.style.left) / 100);
    const cy = y + Math.round(h * parseFloat(tag.style.top) / 100);
    const urgent = has(tag, 'urgent'), near = has(tag, 'near');
    const fill = urgent ? danger : near ? mint : has(tag, 'lit') ? gold : ink;
    const outline = urgent ? gold : fill === ink ? paper : ink;
    const width = Math.max(48, Math.min(72, 14 + tag.textContent.length * 14));
    if (near) ui.box(cx - width / 2 - 2, cy - 15, width + 4, 30, paper);
    ui.box(cx - width / 2, cy - 13, width, 26, fill, outline);
    ui.text(tag.textContent, cx, cy, 15, urgent || fill === ink ? paper : ink, 'center', width - 8);
    ui.box(cx - 5, cy + 13, 10, 3, outline);
    ui.box(cx - 2, cy + 16, 4, 3, outline);
    ui.hit(tag, cx - width / 2 - 3, cy - 20, width + 6, 42, 'click', tag.textContent);
  }
}

/** 根据场景提供的可见操作排版。四项备餐分两行，尾号和楼层三选一时同排展示。 */
function actions(ui, buttons, x, y, w) {
  const columns = buttons.length > 3 ? 2 : buttons.length;
  if (!columns) return;
  const width = (w - 6 * (columns - 1)) / columns;
  buttons.forEach((button, index) => {
    const style = has(button, 'sunny') ? 'gold' : button.getAttribute('aria-keyshortcuts') === 'Escape' ? 'quiet' : 'normal';
    ui.button(button, button.textContent, x + (index % columns) * (width + 6),
      y + Math.floor(index / columns) * 50, width, 44, style, 16);
  });
}

/** 绘制当前取送餐现场。只展示本次允许的按钮，归还错餐、登记和选层由原场景校验。 */
module.exports = function draw(ui, root) {
  const field = root.querySelector('.walk-field'), clock = root.querySelector('.walk-clock');
  const hint = field.querySelector('.walk-hint'), notice = field.querySelector('.walk-notice');
  const options = field.querySelector('.walk-options').children.filter(b => !b.hidden);
  const footer = field.querySelector('.walk-end').children.filter(b => !b.hidden);
  const x = 17, w = ui.W - 2 * x, cx = ui.W / 2;

  // 保留目标和临时反馈各自的位置，避免走动时倒计时、提示换行导致画面跳动。
  const goal = ui.wrap(hint.textContent.replace(/或按 E /g, ''), w - 59, 15);
  const feedback = has(notice, 'feedback');
  const lines = ui.wrap(notice.textContent.replace('按 E 或点黄键', '点黄色按钮'), w - 12, 15);
  const goalH = Math.max(54, 14 + 20 * goal.length);
  const noticeH = Math.max(46, 8 + 19 * lines.length);
  const rows = options.length > 3 ? 2 : options.length ? 1 : 0;
  const rest = 50 + 9 + goalH + noticeH + rows * 50 + 44 + 13;
  const sceneH = Math.min(Math.round(w * 9 / 16), ui.bottom - ui.top - rest - 8);
  const sceneW = Math.min(w, Math.round(sceneH * 16 / 9));
  const height = rest + sceneH, top = Math.round((ui.top + ui.bottom - height) / 2);
  ui.box(x - 10, top, w + 20, height, panel, ink, 3);
  ui.box(x - 7, top + 3, w + 14, 2, edge);
  ui.text(root.querySelector('h2').textContent, x, top + 26, 19, paper, 'left', w - 111);
  const late = has(clock, 'urgent');
  ui.box(x + w - 102, top + 11, 102, 30, late ? danger : ink, late ? gold : edge);
  ui.text(clock.textContent, x + w - 51, top + 26, 15, late ? paper : mint, 'center', 94);
  yard(ui, field, Math.round(cx - sceneW / 2), top + 50, sceneW, sceneH);

  // 临时消息不替代目标，错餐和追逐中的补救动作始终可见。
  let y = top + 50 + sceneH + 9;
  ui.box(x, y, w, goalH, has(hint, 'urgent') ? danger : ink);
  ui.box(x, y, 4, goalH, gold);
  ui.text('目标', x + 11, y + goalH / 2, 15, gold);
  goal.forEach((s, i) => ui.text(s, x + 50, y + goalH / 2 + (i - (goal.length - 1) / 2) * 20, 15, paper, 'left', w - 59));
  y += goalH;
  if (feedback) ui.box(x, y + 3, w, noticeH - 6, gold);
  lines.forEach((s, i) => ui.text(s, cx, y + noticeH / 2 + (i - (lines.length - 1) / 2) * 19, 15,
    feedback ? ink : mint, 'center', w - 12));
  y += noticeH;
  actions(ui, options, x, y, w);
  actions(ui, footer, x, y + rows * 50, w);
};
