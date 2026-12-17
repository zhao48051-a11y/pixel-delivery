// 真机预览前的冒烟环境：在临时 Chrome 档案里运行小游戏原包，存档只在本次启动内保留。
'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
// 使用项目锁定的测试依赖，换电脑后无需定位全局 npm 缓存。
const { chromium } = require('playwright');

// 此函数直接嵌入本地预览页，使用 Chrome 原生 Canvas、图片及动画帧。
function startGame() {
  const listeners = new Map();
  const wx = window.wx = {
    // 测试可主动触发 Hide、Show、KeyboardInput 等真机事件，参数与微信回调一致。
    emit(name, data = {}) {
      for (const callback of listeners.get(name) || []) callback(data);
    },
    // 只有第一次创建的画布上屏；地图、图标等后续缓存画布不进入页面。
    createCanvas() {
      const canvas = document.createElement('canvas');
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      if (!document.querySelector('canvas')) document.body.appendChild(canvas);
      return canvas;
    },
    createImage: () => new Image(),
    // 模拟顶部状态栏和底部安全区，尺寸均为逻辑像素。
    getWindowInfo() {
      const width = innerWidth, height = innerHeight;
      const top = 20, bottom = height - 16;
      return {
        windowWidth: width, windowHeight: height, screenWidth: width, screenHeight: height,
        pixelRatio: devicePixelRatio, statusBarHeight: top, screenTop: 0,
        safeArea: { left: 0, top, right: width, bottom, width, height: bottom - top }
      };
    },
    getSystemInfoSync: () => ({ ...wx.getWindowInfo(), platform: 'devtools', language: 'zh_CN' }),
    getMenuButtonBoundingClientRect: () => ({
      top: 26, bottom: 58, left: innerWidth - 95, right: innerWidth - 8, width: 87, height: 32
    }),
    // 微信未命中的键返回空字符串；已有值读出时保留对象、数字、布尔等原始类型。
    getStorageSync: key => JSON.parse(localStorage.getItem(key) ?? '""'),
    setStorageSync: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
    removeStorageSync: key => localStorage.removeItem(key),
    clearStorageSync: () => localStorage.clear(),
    // 异步加载字库，失败时让 Canvas 继续用系统字体。未提供音频接口，走小游戏静音分支。
    loadFont(url) {
      const font = new FontFace('LocalGameFont' + document.fonts.size, 'url(' + JSON.stringify(url) + ')');
      document.fonts.add(font);
      font.load().catch(() => document.fonts.delete(font));
      return font.family;
    },
    showKeyboard: (options = {}) => options.success?.({}),
    hideKeyboard: (options = {}) => options.success?.({})
  };
  window.GameGlobal = window;
  // 注册、解绑与小游戏一致，页面尺寸变化时让游戏自己重排画面。
  for (const name of ['TouchStart', 'TouchMove', 'TouchEnd', 'TouchCancel', 'Show', 'Hide',
    'WindowResize', 'KeyboardInput', 'KeyboardConfirm', 'KeyboardComplete', 'KeyboardHeightChange']) {
    const callbacks = new Set();
    listeners.set(name, callbacks);
    wx['on' + name] = callback => callbacks.add(callback);
    wx['off' + name] = callback => callback ? callbacks.delete(callback) : callbacks.clear();
  }
  addEventListener('resize', () => wx.emit('WindowResize', { windowWidth: innerWidth, windowHeight: innerHeight }));
  // 从当前模块的目录解析相对路径，先缓存再执行，保证重复引用共用同一个 exports。
  const modules = new Map();
  function load(name, parent = location.href) {
    const url = new URL(/\.(js|json)$/.test(name) ? name : name + '.js', parent);
    if (url.origin !== location.origin) throw new Error('只能加载包内模块：' + name);
    if (modules.has(url.href)) return modules.get(url.href).exports;
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url.href, false);
    xhr.send();
    if (xhr.status !== 200) throw new Error('小游戏模块加载失败：' + url.pathname);
    const mod = { exports: {} };
    modules.set(url.href, mod);
    if (url.pathname.endsWith('.json')) mod.exports = JSON.parse(xhr.responseText);
    else {
      const run = new Function('require', 'module', 'exports', xhr.responseText + '\n//# sourceURL=' + url.href);
      run(child => load(child, url.href), mod, mod.exports);
    }
    return mod.exports;
  }
  window.mini = load('./game.js');
}

// 只监听本机随机端口；解析真实路径后再校验边界，拒绝指向 game 包外的链接。
async function serve() {
  const root = await fs.realpath(path.join(__dirname, '..', 'game'));
  const mime = { '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.end('<!doctype html><meta charset=utf-8><link rel=icon href="data:,">' +
          '<style>body{margin:0;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style>' +
          '<body><script>(' + startGame.toString() + ')()</script>');
      }
      const file = await fs.realpath(path.resolve(root, '.' + decodeURIComponent(url.pathname)));
      const relative = path.relative(root, file);
      if (relative.startsWith('..') || path.isAbsolute(relative)) return res.writeHead(403).end();
      const data = await fs.readFile(file);
      res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return server;
}

// width、height 是屏幕逻辑像素，pixelRatio 控制物理像素倍率；启动失败时同步回收服务器和浏览器。
module.exports = async function launch({ width = 390, height = 844, pixelRatio = 1 } = {}) {
  const server = await serve();
  let browser;
  async function close() {
    try { await browser?.close(); }
    finally { await new Promise(resolve => server.close(resolve)); }
  }
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: pixelRatio, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack || error.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/');
    if (errors.length) throw new Error(errors.join('\n'));

    // 单指按住或匀速滑动，按逻辑像素传递坐标。抬起后只在 changedTouches 中保留该触点。
    function swipe(x1, y1, x2, y2, ms = 300) {
      return page.evaluate(async ({ x1, y1, x2, y2, ms }) => {
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
        function send(type, x, y) {
          const touch = { identifier: 1, clientX: x, clientY: y, pageX: x, pageY: y };
          wx.emit(type, { touches: type === 'TouchEnd' ? [] : [touch],
            changedTouches: [touch], timeStamp: performance.now() });
        }
        send('TouchStart', x1, y1);
        if (x1 === x2 && y1 === y2) await new Promise(resolve => setTimeout(resolve, ms));
        else {
          const start = performance.now();
          let t;
          do {
            await frame();
            t = ms > 0 ? Math.min(1, (performance.now() - start) / ms) : 1;
            send('TouchMove', x1 + t * (x2 - x1), y1 + t * (y2 - y1));
          } while (t < 1);
        }
        send('TouchEnd', x2, y2);
        await frame();
      }, { x1, y1, x2, y2, ms });
    }
    const tap = (x, y, holdMs = 50) => swipe(x, y, x, y, holdMs);
    return { page, close, errors, tap, swipe };
  } catch (error) {
    await close();
    throw error;
  }
};
