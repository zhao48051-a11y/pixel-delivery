'use strict';

// 微信只将第一块画布显示到屏幕，地图、角色和室内场景后续使用离屏画布。
const canvas = wx.createCanvas();
const document = require('./widgets')(() => wx.createCanvas());
const makeNight = require('./layout')(document);
const gameAudio = require('./audio')(wx, document);
const intro = require('./ui/intro');
const ride = require('./ui/ride');
const night = require('./ui/night');
const panel = require('./ui/panel');
const inside = require('./ui/inside');
const map = require('./ui/map');
const chrome = require('./ui/chrome');
const start = require('./engine');
const images = {};
let font;
try { font = wx.loadFont('assets/pixel.ttf'); } catch { /* 低版本微信使用系统字体。 */ }
font = font || 'sans-serif';
const ui = require('./paint')(wx, canvas, document, images, font);
const files = 'island traffic room boat sky portrait rider riding office office2 street walk icons logo rivals'.split(' ');

/** 只加载代码包内图片。失败时保留已加载资源，点击重试只补缺失的图片。 */
function load(name) {
  if (images[name]) return;
  return new Promise((resolve, reject) => {
    const image = wx.createImage();
    image.onload = () => { images[name] = image; resolve(); };
    image.onerror = () => reject(new Error('无法读取素材：' + name));
    image.src = 'assets/' + name + '.png';
  });
}

/** 首页与街道共用一个顶栏。弹窗先清除底层触区，避免点按穿透或重复结算。 */
function draw() {
  ui.begin();
  const scene = document.body.dataset.place;
  const render = scene === 'ride' ? ride : scene === 'night' ? night : intro;
  render(ui, ui.$(scene));
  chrome.bar(ui, document);
  const modal = document.querySelector('dialog[open]');
  if (modal) {
    ui.block();
    ui.box(0, 0, ui.W, ui.H, 'rgba(8,12,30,0.68)');
    if (modal.id !== 'sheet') chrome.dialog(ui, modal);
    else if (modal.classList.contains('wide')) map(ui, modal);
    else if (modal.querySelector('.walk-field')) inside(ui, modal);
    else panel(ui, modal);
  }
  chrome.alert(ui, document);
}

/** 数字键盘仅修改表单草稿，点击保存接单规则才写入存档。空值、超范围及非数字保留原值。 */
function bindKeyboard() {
  let editing;
  ui.editNumber = input => {
    editing = input;
    wx.showKeyboard({
      defaultValue: String(input.value), maxLength: 6, multiple: false,
      confirmHold: false, confirmType: 'done', type: 'digit',
      fail() { editing = null; }
    });
  };
  function finish({value}) {
    const input = editing;
    editing = null;
    if (!input || !document.body.contains(input)) return;
    if (/^\d{1,3}(\.\d{1,2})?$/.test(value) && +value <= input.max) input.value = value;
    else wx.showToast?.({title: '请输入 0 到 999 的数字', icon: 'none'});
  }
  wx.onKeyboardConfirm?.(finish);
  wx.onKeyboardComplete?.(finish);
}

/** 用逻辑尺寸计算街景视野，避免设备像素倍率改变玩家能看见的路段。 */
function fit() {
  const city = ui.$('city');
  city.clientWidth = ui.W;
  city.clientHeight = ui.H;
  document.dispatchEvent({type: 'resize'});
}

/** 同一帧先推进业务再绘图。手机进入后台暂停帧调度，恢复时不补算离线里程和订单时间。 */
function run() {
  const queue = new Map();
  let nextId = 0, frame = null;
  function tick() {
    if (document.hidden) return;
    const now = Date.now();
    for (const [id, task] of Array.from(queue)) {
      if (queue.delete(id)) task(now);
    }
    draw();
    frame = requestAnimationFrame(tick);
  }
  fit();
  start({wx, document, makeNight, images, font, gameAudio,
    requestAnimationFrame(task) { queue.set(++nextId, task); return nextId; },
    cancelAnimationFrame(id) { queue.delete(id); }
  });
  bindKeyboard();
  wx.onWindowResize?.(() => { ui.resize(); fit(); });
  wx.onHide(() => {
    document.hidden = true;
    cancelAnimationFrame(frame);
    ui.release();
    document.dispatchEvent({type: 'blur'});
    document.dispatchEvent({type: 'visibilitychange'});
  });
  wx.onShow(() => {
    if (!document.hidden) return;
    document.hidden = false;
    document.dispatchEvent({type: 'visibilitychange'});
    tick();
  });
  tick();
}

/** 启动前展示进度，只有素材齐全后才允许读档、接单。 */
async function boot() {
  ui.begin();
  ui.text('正在赶往像素湾…', ui.W / 2, ui.H / 2, 19, '#ffda56', 'center');
  try {
    await Promise.all(files.map(load));
  } catch (error) {
    ui.begin();
    ui.text(error.message, ui.W / 2, ui.H / 2 - 42, 17, '#fff8df', 'center');
    await new Promise(resolve => ui.button(() => resolve(), '重新加载', 96, ui.H / 2, 198, 48, 'gold'));
    return boot();
  }
  run();
}
wx.setPreferredFramesPerSecond?.(30);
ui.subscribe(gameAudio.unlock);
module.exports = { ui, document, ready: boot() };
