'use strict';

/** 启动时创建全局控件和日间场景；返回每次回家时重建房间控件的函数。 */
module.exports = function setup(document) {
  const body = document.body;
  body.dataset.place = 'title';

  /** 编号供业务脚本查找，文案只作为文字；静态插图由绘图层直接读取。 */
  function add(parent, tag, id = '', text = '') {
    const node = document.createElement(tag);
    node.id = id;
    node.textContent = text;
    parent.append(node);
    return node;
  }

  /** 分组沿用原场景的类名，夜间业务按组查找日期、钱包、物件和操作列表。 */
  function group(parent, name) {
    const node = add(parent, 'div');
    node.className = name;
    return node;
  }

  // 所有场景共用顶栏。小游戏始终占满屏幕，保留全屏控件供原脚本初始化。
  const nav = add(body, 'header');
  add(nav, 'a', 'bay', 'PixelWan');
  add(nav, 'button', 'home', '返回标题').hidden = true;
  add(nav, 'button', 'sound', '静音');
  add(nav, 'button', 'pause', '暂停动画');
  add(nav, 'button', 'options', '游戏设置');
  add(nav, 'button', 'full', '全屏').hidden = true;

  // 初始只展示标题。是否开放重开、是否将“开始游戏”改为“继续游戏”由存档决定。
  const stage = add(body, 'main', 'stage');
  const menu = group(add(stage, 'section', 'title'), 'menu');
  add(add(menu, 'button', 'play'), 'span', '', '开始游戏');
  add(menu, 'button', 'new', '重新开始').hidden = true;
  add(menu, 'button', 'how', '游戏介绍');
  for (const id of ['desk', 'notice', 'street', 'ride', 'night']) add(stage, 'div', id).hidden = true;

  // 工位消息和租车按钮等待剧情推进；现金、欠款与租金由原结算逻辑填写。
  const message = add(document.getElementById('desk'), 'div', 'message');
  message.hidden = true;
  add(message, 'button', 'meet', '去会议室');
  const notice = document.getElementById('notice');
  add(notice, 'dd', 'startingCash');
  add(notice, 'dd', 'housingDue');
  add(notice, 'p', 'rentLine');
  add(notice, 'button', 'finish', '收好通知，离开公司');
  const street = document.getElementById('street');
  add(street, 'p', 'quip', '「代码交接了，房租可没人接。」');
  add(street, 'button', 'rent').hidden = true;
  add(street, 'button', 'skipWalk', '走到车行　›');

  // 骑行的行动牌和午高峰提示各有两行；刷新倒计时不能替换正在按住的按钮。
  const ride = document.getElementById('ride');
  add(ride, 'canvas', 'city');
  add(ride, 'button', 'meters');
  const mission = add(ride, 'div', 'mission');
  const action = add(mission, 'button', 'nextAction');
  const warnings = add(mission, 'div', 'warnings');
  add(warnings, 'button', 'urgent').hidden = true;
  add(warnings, 'button', 'powerAlert').hidden = true;
  add(warnings, 'span', 'sway', '奶茶晃动').hidden = true;
  const rush = add(ride, 'button', 'rush');
  rush.hidden = true;
  for (const card of [action, rush]) {
    add(card, 'strong');
    add(card, 'small');
  }
  add(ride, 'div', 'tracking');
  add(ride, 'button', 'errand').hidden = true;
  add(ride, 'div', 'compass').hidden = true;
  add(ride, 'div', 'roadNote');
  add(ride, 'button', 'launch').hidden = true;

  // 摇杆内芯跟随触点移动；换电入口由骑行逻辑根据电量和位置开关。
  add(add(ride, 'div', 'stick'), 'i');
  const drive = add(ride, 'div', 'drive');
  add(drive, 'button', 'drift', '漂移');
  add(drive, 'button', 'charge', '找换电').hidden = true;
  add(drive, 'button', 'sprint', '加速');
  add(drive, 'button', 'guide', '按住前往');
  add(drive, 'button', 'act', '交互');
  const dock = add(ride, 'div', 'dock');
  add(dock, 'button', 'phone', '接单');
  add(dock, 'button', 'atlas', '地图');
  add(dock, 'button', 'neighbor', '街坊');
  add(dock, 'button', 'profile', '背包');
  add(dock, 'button', 'endDay', '收工');

  // 日间共用一个弹窗。成就和存档提示独立显示，静态弹窗各自提供关闭入口。
  add(body, 'dialog', 'sheet');
  add(body, 'div', 'award').hidden = true;
  const settings = add(body, 'dialog', 'settings');
  add(settings, 'h2', 'settings-title', '游戏设置');
  for (const [key, label] of [['music', '背景音乐'], ['fx', '游戏音效'], ['motion', '场景动画']]) {
    const control = add(settings, 'button', '', label);
    control.dataset.setting = key;
    add(control, 'span');
  }
  add(settings, 'p', '', '进度和设置只保存在当前设备。');
  add(settings, 'button', '', '完成').dataset.close = '';
  const intro = add(body, 'dialog', 'intro');
  add(intro, 'h2', 'intro-title', '游戏介绍');
  add(intro, 'p', '', '写了八年代码，一条 HR 消息，让你成了像素湾的外卖骑手。');
  add(intro, 'p', '', '离交租还剩 7 天。白天沿黄线骑车送餐，晚上写智能导航找近道。你能靠这门老手艺撑过第一个月吗？');
  add(intro, 'p', '', '拖动摇杆骑行，按住「前往」跟线，到店点目标卡取餐。按住加速，转弯时点漂移。');
  add(intro, 'button', 'tryRush', '试跑午高峰 · 不写存档');
  add(intro, 'button', '', '返回标题').dataset.close = '';
  const restart = add(body, 'dialog', 'restart');
  add(restart, 'h2', 'restart-title', '重新开始？');
  add(restart, 'p', '', '从工位重新开始会替换当前进度。游戏设置会保留。');
  add(restart, 'button', '', '保留进度').dataset.close = '';
  add(restart, 'button', 'replace', '确认重开');
  add(body, 'div', 'warning').hidden = true;

  /** 每次回家先断开旧按钮，避免旧的购买、支付或跨日操作再次生效。 */
  return function makeNight(root) {
    root.replaceChildren();
    // 月末结局会同步隐藏互动提示，触屏版文案直接由绘图层提供。
    group(root, 'n-keys');
    const grid = group(root, 'n-grid');
    const home = group(grid, 'n-home');
    const ticker = group(home, 'n-ticker');
    add(ticker, 'span');
    add(ticker, 'time');

    // 房间图层沿用素材的原始尺寸，互动热点按百分比叠加。
    const scene = group(home, 'n-scene');
    const canvas = add(scene, 'canvas');
    canvas.width = 320;
    canvas.height = 180;
    group(scene, 'n-places');
    const wallet = group(home, 'n-wallet');
    add(wallet, 'b');
    add(wallet, 'span');
    group(home, 'n-vitals');

    // 房间首页、各物件详情和月末结局共用右侧操作区。
    const pane = group(grid, 'n-pane');
    const heading = group(pane, 'n-heading');
    add(heading, 'button', '', '‹ 返回').setAttribute('aria-label', '返回出租屋');
    add(heading, 'h2');
    add(heading, 'small').hidden = true;
    group(pane, 'n-info');
    group(pane, 'n-list');
    group(pane, 'n-foot');
  };
};
