'use strict';

// 同一组像素按键沿用深色墨线；每项依次为底色、上沿高光、下沿阴影和字色。
const ink = '#111831', cream = '#fff8df';
const colors = {
  normal: ['#314570', '#6586b4', '#1c294d', cream],
  gold: ['#ffda56', '#fff4a7', '#e68f27', ink],
  mint: ['#88f6cb', '#d6ffed', '#35ab94', ink],
  danger: ['#a43447', '#ed796a', '#701e39', cream],
  quiet: ['#233151', '#42577e', '#17223e', '#c7def7'],
  disabled: ['#38415a', '#4c5875', '#29324d', '#96a6c3']
};

/** 让各场景共用上屏画布、游戏控件树和已加载的图像；像素字体加载失败时用系统字体。 */
module.exports = function createPaint(wx, canvas, document, images, font) {
  const ctx = canvas.getContext('2d'), W = 390, hits = [];
  const ui = { ctx, W, images, hits, $: id => document.getElementById(id),
    resize, begin, block, box, text, wrap, img, button, hit, scroll, subscribe, release };
  // 每根手指保留按下时的目标；每帧只重建可点区域，不中途打断长按。
  const fingers = new Map();
  let scaleX, scaleY, viewport;

  /** 按微信返回的窗口尺寸设置画布。微信触摸和安全区使用屏幕逻辑像素，不能重复乘设备倍率。 */
  function resize() {
    release();
    block();
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const { windowWidth: width, windowHeight: height } = info;
    const H = ui.H = Math.max(690, Math.min(910, Math.round(height * W / width)));
    scaleX = W / width;
    scaleY = H / height;

    // 顶栏与右侧胶囊并排，左侧按钮顶边需避开刘海；底部操作区避开手势条。
    const menu = wx.getMenuButtonBoundingClientRect?.();
    const safe = info.safeArea, offset = info.screenTop || 0;
    const status = Math.max(safe?.top || 0, info.statusBarHeight || 0) - offset;
    const middle = menu?.top >= 0 ? menu.top + (menu.height || menu.bottom - menu.top || 0) / 2 : 0;
    ui.barY = Math.ceil(Math.max(0, status * scaleY) + 22);
    ui.barY = Math.max(ui.barY, Math.round(middle * scaleY));
    ui.top = ui.barY + 26;
    ui.bottom = Math.min(H - 8, Math.floor(((safe?.bottom || height) - offset) * scaleY));

    // 高分屏保留两倍采样，避免整幅街景在超高倍率手机上占用过多显存。
    const ratio = Math.min(2, info.pixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    if (ctx.setTransform) ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    else ctx.scale(canvas.width / W, canvas.height / H);
    ctx.imageSmoothingEnabled = false;
    ctx.textBaseline = 'middle';
  }

  /** 弹窗覆盖原场景时只清空底层热区，防止新触摸穿透遮罩。 */
  function block() { hits.length = 0; }

  /** 新一帧先重置热区与底色；未铺满的画面使用海军蓝。 */
  function begin() {
    block();
    ctx.clearRect(0, 0, W, ui.H);
    box(0, 0, W, ui.H, '#18213f');
  }

  /** 描边向内绘制，避免相邻的按钮共用边缘；空进度条不画。 */
  function box(x, y, w, h, fill, border = null, thickness = 2) {
    if (w <= 0 || h <= 0) return;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = thickness;
      ctx.strokeRect(x + thickness / 2, y + thickness / 2, w - thickness, h - thickness);
    }
  }

  /** 字号同时用于测量和显示，避免按系统字体算出的行宽与像素字体不符。 */
  function setFont(size) {
    ctx.font = size + 'px ' + (font || 'sans-serif');
  }

  /** y 表示文字中线。限定宽度的单行按钮文案允许横向压缩。 */
  function text(str, x, y, size = 16, color = cream, align = 'left', maxWidth = 0) {
    setFont(size);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    if (maxWidth > 0) ctx.fillText(String(str), x, y, maxWidth);
    else ctx.fillText(String(str), x, y);
  }

  /** 保留显式换行，其余内容按实际字宽拆分，遍历完整字符避免破坏表情。 */
  function wrap(str, width, size = 16) {
    setFont(size);
    const lines = [];
    for (const part of String(str).split(/\r?\n/)) {
      let line = '';
      for (const char of part) {
        if (line && ctx.measureText(line + char).width > width) {
          lines.push(line);
          line = '';
        }
        line += char;
      }
      lines.push(line);
    }
    return lines;
  }

  /** 原始素材与游戏动态绘制的离屏画布使用同一套缩放坐标。 */
  function img(image, x, y, w, h) {
    if (image && w > 0 && h > 0) ctx.drawImage(image, x, y, w, h);
  }

  /** 禁用按钮保留占位和暗色提示，不执行原按钮动作。 */
  function button(node, label, x, y, w, h, style = 'normal', fontSize = 16) {
    const [face, light, shade, color] = colors[node.disabled ? 'disabled' : style];
    box(x, y, w, h, face, ink);
    box(x + 2, y + 2, w - 4, 3, light);
    box(x + 2, y + h - 6, w - 4, 4, shade);
    text(label, x + w / 2, y + h / 2 - 1, fontSize, color, 'center', w - 12);
    hit(node, x, y, w, h, 'click', label);
  }

  /** 保留控件完整的屏幕位置给摇杆、地图计算相对坐标，实际可点区域只取视窗内的部分。 */
  function hit(node, x, y, w, h, mode = 'click', label = '') {
    if (!node || node.hidden) return;
    if (viewport) y -= viewport.offset;
    if (typeof node !== 'function') node.rect = { left: x, top: y, width: w, height: h };
    if (viewport) {
      const right = Math.min(x + w, viewport.x + viewport.w);
      const bottom = Math.min(y + h, viewport.y + viewport.h);
      x = Math.max(x, viewport.x);
      y = Math.max(y, viewport.y);
      w = right - x;
      h = bottom - y;
    }
    // 禁用的按钮也要挡住它下面的街景；允许从按钮上开始滚动列表。
    if (w > 0 && h > 0) hits.push({ node, x, y, w, h, mode, label, viewport });
  }

  /** drawContent 使用未滚动的绝对坐标并返回正文总高；画面和热区同时上移 scrollTop。 */
  function scroll(node, x, y, w, h, drawContent) {
    const offset = Math.max(0, Math.round(node.scrollTop || 0));
    viewport = { node, x, y, w, h, offset };
    // 先登记列表底板，保证在两行间隙滑动也能滚动，不触发底层操作。
    hit(node, x, y + offset, w, h, 'scroll');
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(0, -offset);
    const total = drawContent(x, y, w);
    ctx.restore();

    // 同一弹窗换页或订单数减少时，滚动位置不能超过新页面的末尾。
    const max = viewport.max = Math.max(0, total - h);
    node.scrollTop = Math.min(max, offset);
    viewport = null;
    if (max > 0) {
      const thumb = Math.max(16, Math.round(h * h / total));
      box(x + w + 2, y, 3, h, ink);
      box(x + w + 2, y + Math.round((h - thumb) * node.scrollTop / max), 3, thumb, '#92b7e5');
    }
  }

  /** 后绘制的弹窗按钮、图标优先于地图和列表底板。 */
  function target(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const area = hits[i];
      if (x >= area.x && y >= area.y && x < area.x + area.w && y < area.y + area.h) return area;
    }
  }

  /** 统一让控件和临时回调收到逻辑坐标。点击与代码主动触发的无坐标 click 区分。 */
  function dispatch(finger, type) {
    const { node } = finger.area;
    const event = { type, pointerId: finger.id, pointerType: 'touch', button: 0,
      clientX: finger.x, clientY: finger.y, detail: type === 'click' ? 1 : 0 };
    if (typeof node === 'function') node(event);
    else if (type === 'click') node.click(event);
    else node.dispatchEvent(event);
  }

  /** 按下长按键时立刻捕获该手指，滑出边框后仍能继续摇杆操作和松开油门。 */
  function down(id, x, y) {
    const area = target(x, y);
    if (!area || fingers.has(id)) return;
    const hold = !area.node.disabled && (area.mode === 'hold' || area.mode === 'holdClick');
    // 按下时不可用的按钮只接受滑动，即便抬手前恢复可用也不能代替玩家确认。
    const canClick = !area.node.disabled && (area.mode === 'click' || area.mode === 'holdClick');
    const finger = { id, area, hold, canClick, x, y, startX: x, startY: y, moved: false };
    fingers.set(id, finger);
    if (hold) {
      area.node.setPointerCapture?.(id);
      dispatch(finger, 'pointerdown');
    }
  }

  /** 轻微手抖仍按点击处理；超过阈值后只滚动按下时的列表，不误点接单或消费按钮。 */
  function move(finger, x, y) {
    finger.x = x;
    finger.y = y;
    const distance = finger.startY - y, view = finger.area.viewport;
    if (Math.abs(distance) > 8 || Math.abs(x - finger.startX) > 8) finger.moved = true;
    if (finger.hold) dispatch(finger, 'pointermove');
    else if (view && finger.moved) {
      view.node.scrollTop = Math.max(0, Math.min(view.max, Math.round(view.offset + distance)));
    }
  }

  /** 抬手先释放指针，再按当前画面复核点击目标；中途换页或被弹窗遮住时放弃点击。 */
  function up(finger, cancelled) {
    fingers.delete(finger.id);
    const { node, mode, label } = finger.area;
    if (finger.hold) {
      dispatch(finger, cancelled ? 'pointercancel' : 'pointerup');
      // 真实控件会在 up/cancel 中自动释放捕获；函数目标没有控件树，需补发释放事件。
      if (typeof node === 'function') dispatch(finger, 'lostpointercapture');
    }
    if (cancelled || finger.moved || !finger.canClick || node.disabled || node.hidden) return;
    const current = target(finger.x, finger.y);
    if (!current || current.mode !== mode) return;
    // 地图选项等临时回调会逐帧重建，按同一位置和标签识别；普通按钮只认原控件。
    if (current.node === node || (typeof node === 'function' && typeof current.node === 'function'
      && current.label === label && current.x === finger.area.x && current.y === finger.area.y)) {
      dispatch(finger, 'click');
    }
  }

  /** 切后台、重排或系统中断时统一停止长按，不能将中断当作一次点击。 */
  function release() {
    for (const finger of fingers.values()) up(finger, true);
  }

  /** 首次触摸解锁音频。逐一处理变化的手指，避免第二根手指松开时打断第一根的导航。 */
  function subscribe(unlock) {
    function handle(event, phase) {
      for (const touch of event.changedTouches || event.touches) {
        const id = touch.identifier ?? 0;
        const x = (touch.clientX ?? touch.pageX) * scaleX;
        const y = (touch.clientY ?? touch.pageY) * scaleY;
        const finger = fingers.get(id);
        if (phase === 'start') down(id, x, y);
        else if (finger) {
          if (phase !== 'cancel' && (finger.x !== x || finger.y !== y)) move(finger, x, y);
          if (phase !== 'move') up(finger, phase === 'cancel');
        }
      }
    }
    wx.onTouchStart(event => {
      if (unlock) {
        unlock();
        unlock = null;
      }
      handle(event, 'start');
    });
    wx.onTouchMove(event => handle(event, 'move'));
    wx.onTouchEnd(event => handle(event, 'end'));
    wx.onTouchCancel(event => event.changedTouches?.length ? handle(event, 'cancel') : release());
  }

  resize();
  return ui;
};
