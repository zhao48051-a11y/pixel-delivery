'use strict';

// 选中的线路用金黄，未追踪的订单用珊瑚红；绿色闪电和叹号分别指向换电柜和街坊。
const ink = '#111831', panel = '#202d50', edge = '#506796', paper = '#fff3d2';
const mint = '#87efd1', gold = '#ffda62';
const has = (node, name) => node.classList.contains(name);

/** 街区列表只切换预览。店门和柜子分别传原选项值，按下前往时才真正写入导航。 */
function picker(ui, list, x, w) {
  const items = list.children.slice(1), rows = Math.ceil(items.length / 2);
  const height = Math.min(ui.bottom - ui.top - 10, 65 + rows * 49);
  const top = Math.round((ui.top + ui.bottom - height) / 2);
  ui.box(x - 10, top, w + 20, height, panel, ink, 3);
  ui.box(x - 7, top + 3, w + 14, 2, edge);
  ui.text('选择街区', x, top + 29, 20, gold);
  function choose(option) {
    list.value = String(option.value);
    list.onchange();
    list.expanded = false;
  }
  ui.button(() => choose(list.firstChild), '取消选点', x + w - 179, top + 10, 86, 38, 'quiet', 15);
  ui.button(() => { list.expanded = false; }, '返回地图', x + w - 87, top + 10, 87, 38, 'normal', 15);

  // 目的地包括已解锁的门牌信息；短屏可滑动到列表末尾的换电柜。
  ui.scroll(list, x, top + 55, w, height - 65, (sx, sy, sw) => {
    const width = (sw - 9) / 2;
    items.forEach((option, i) => {
      const style = String(list.value) === String(option.value) ? 'gold' :
        String(option.value).startsWith('charge:') ? 'mint' : 'normal';
      ui.button(() => choose(option), option.textContent, sx + i % 2 * (width + 6),
        sy + Math.floor(i / 2) * 49, width, 43, style, 15);
    });
    return rows * 49;
  });
}

/** 原骑手精灵含当前车辆和朝向。靠近北岸时反转指针，尖端始终落在实际停车位置。 */
function rider(ui, node, cx, cy) {
  const north = has(node, 'north'), dy = north ? 1 : -1;
  const y = cy + dy * 21;
  ui.box(cx - 15, y - 15, 30, 30, ink, paper);
  ui.box(cx - 11, y - 11, 22, 22, mint);
  ui.img(node.firstChild.canvas, cx - 11, y - 11, 22, 22);
  for (let i = 0; i < 4; i++) ui.box(cx - 2 * i - 2, cy + dy * 2 * i - 1, 4 * i + 4, 2, ink);
}

/** 保留原地图画布的道路和导航线；店名、换电及委托的触控范围按同一比例换算。 */
function district(ui, area, x, y, w, h) {
  const map = area.querySelector('.map');
  const px = node => x + Math.round(parseFloat(node.style.left) * w / 100);
  const py = node => y + Math.round(parseFloat(node.style.top) * h / 100);
  ui.box(x - 3, y - 3, w + 6, h + 6, ink);
  ui.img(map.canvas, x, y, w, h);
  ui.hit(map, x, y, w, h, 'click', map.getAttribute('aria-label'));

  // 所有建筑都可点。手机屏上只给选中地点和订单落文字，其他屋顶保留原像素图。
  for (const name of area.querySelectorAll('.district-name')) {
    const cx = px(name), cy = py(name) + 5;
    const selected = name.getAttribute('aria-pressed') === 'true';
    if ((selected || has(name, 'delivery')) && !has(name, 'at-rider')) {
      const width = name.textContent.length * 13 + 8;
      ui.box(cx - width / 2, cy - 10, width, 20, selected ? gold : '#a33241', ink);
      ui.text(name.textContent, cx, cy, 13, selected ? ink : paper, 'center', width - 4);
    }
    ui.hit(name, cx - 30, cy - 24, 60, 44, 'click', name.textContent);
  }

  const player = area.querySelector('.map-rider');
  rider(ui, player, px(player), py(player));

  // 闪电移到屋顶右上角，不压在店名正中。用像素块画图标，不依赖手机是否支持闪电字体。
  const plugs = area.querySelectorAll('.map-plug');
  for (const plug of plugs) {
    const cx = px(plug) + 12, cy = Math.max(y + 11, py(plug) - 9);
    ui.box(cx - 10, cy - 11, 20, 22, ink, mint);
    for (let i = 0; i < 8; i++) {
      const dx = i < 4 ? 0 : 3;
      ui.box(cx + dx - i, cy - 8 + i * 2, i === 3 || i === 4 ? 9 : 5, 2, mint);
    }
    ui.hit(plug, cx - 15, cy - 15, 30, 30, 'click', plug.getAttribute('aria-label'));
  }
  const quest = area.querySelector('.quest-pin');
  if (quest) {
    // 同一家店还有换电柜时，委托移到左侧屋角，两个入口都能独立点选。
    const occupied = plugs.some(plug => Math.abs(px(plug) + 12 - px(quest)) < 30 && Math.abs(py(plug) - py(quest)) < 24);
    const cx = px(quest) - (occupied ? 42 : 0), cy = Math.max(y + 11, py(quest) - 9);
    ui.box(cx - 10, cy - 11, 20, 22, mint, ink);
    ui.text('!', cx, cy, 18, ink, 'center');
    ui.hit(quest, cx - 15, cy - 15, 30, 30, 'click', quest.getAttribute('aria-label'));
  }
}

/** 地图与街区选择页共用同一个下拉节点，离开地图即销毁临时展开状态。 */
module.exports = function draw(ui, root) {
  const x = 17, w = ui.W - 2 * x;
  const list = root.querySelector('.place-picker');
  if (list.expanded) return picker(ui, list, x, w);
  const side = root.querySelector('.map-side'), go = side.querySelector('.sunny');
  const desc = side.querySelector('.map-desc'), saving = desc.querySelector('.route-saving');
  const extras = side.querySelector('.map-links').children;
  const links = extras.filter(button => !button.hidden);

  // 切回订单目的地时会隐藏“返回订单”，预留行高确保反复点选时地图位置不变。
  const rest = 55 + 42 + 46 + 51 * Math.ceil(extras.length / 2) + 13;
  const mapH = Math.min(Math.round(w * 0.72), ui.bottom - ui.top - rest - 8);
  const mapW = Math.min(w, Math.round(mapH / 0.72));
  const height = mapH + rest, top = Math.round((ui.top + ui.bottom - height) / 2);
  ui.box(x - 10, top, w + 20, height, panel, ink, 3);
  ui.box(x - 7, top + 3, w + 14, 2, edge);
  ui.text(root.querySelector('h2').textContent, x, top + 27, 19, gold);
  ui.text(root.querySelector('.map-here').textContent, x + w - 100, top + 27, 14, mint, 'right', w - 206);
  const back = side.querySelector('.map-return');
  ui.button(back, back.textContent, x + w - 90, top + 8, 90, 39, 'quiet', 15);
  district(ui, root.querySelector('.district'), Math.round((ui.W - mapW) / 2), top + 55, mapW, mapH);

  // 智能导航只在确实缩短距离时才有额外说明；到达和满电状态沿用原按钮禁用规则。
  const y = top + 55 + mapH;
  if (saving) {
    ui.text(desc.ownText, x, y + 22, 15, gold, 'left', w * 0.57);
    ui.text(saving.textContent, x + w, y + 22, 15, mint, 'right', w * 0.41);
  } else ui.text(desc.textContent, ui.W / 2, y + 22, 16, gold, 'center', w);
  const selected = list.children.find(o => String(o.value) === String(list.value));
  const label = selected && String(list.value) ? selected.textContent.split(' · ')[0] : '选择街区';
  const width = (w - 6) / 2;
  ui.button(() => { list.expanded = true; }, label + ' ▾', x, y + 42, width, 46, 'normal', 16);
  ui.button(go, go.textContent, x + width + 6, y + 42, width, 46, 'gold', 16);
  links.forEach((button, i) => {
    const style = has(button, 'power-link') || has(button, 'quest-link') ? 'mint' : 'normal';
    const full = i === links.length - 1 && i % 2 === 0;
    ui.button(button, button.textContent, x + i % 2 * (width + 6), y + 95 + Math.floor(i / 2) * 51,
      full ? w : width, 44, style, 15);
  });
};
