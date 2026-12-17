'use strict';

/** 用小游戏的离屏画布和轻量控件树承载业务脚本；布局、绘制、触摸命中由外层完成。 */
module.exports = function createWidgets(makeCanvas) {
  /** 样式只记录绘制所需的数值，如电量百分比、摇杆偏移和地图坐标。 */
  class Style {
    setProperty(name, value) { this[name] = String(value); }
    getPropertyValue(name) { return this[name] ?? ''; }
  }

  /** 直接替换整组样式与增删单个状态共用同一套类名，避免绘制读到旧标记。 */
  class Classes extends Set {
    contains(name) { return this.has(name); }
    add(...names) { for (const name of names) super.add(name); }
    remove(...names) { for (const name of names) this.delete(name); }
    toggle(name, enable = !this.has(name)) {
      if (enable) this.add(name);
      else this.delete(name);
      return !!enable;
    }
  }

  // 只缓存游戏反复使用的选择规则，不缓存查询结果；切页后必须重新查找当前按钮。
  const selectors = new Map();

  /** 一段选择器匹配同一控件上的标签、编号、类名、属性和可用状态。 */
  function simpleSelector(part) {
    const tests = part.match(/:not\(\[hidden\]\)|\[[^\]]+\]|[.#:]?[\w-]+/g).map(token => {
      if (token === ':enabled') return node => !node.disabled;
      if (token === ':disabled') return node => node.disabled;
      if (token === ':not([hidden])') return node => !node.hidden;
      if (token[0] === '.') return node => node.classList.has(token.slice(1));
      if (token[0] === '#') return node => node.id === token.slice(1);
      if (token[0] === '[') {
        const [name, value] = token.slice(1, -1).split('=');
        if (value == null) return node => node.getAttribute(name) != null;
        const expected = value.replace(/^['"]|['"]$/g, '');
        return node => node.getAttribute(name) === expected;
      }
      const tag = token.toUpperCase();
      return node => node.tagName === tag;
    });
    return tests.length === 1 ? tests[0] : node => tests.every(test => test(node));
  }

  /** 从候选控件向上核对祖先，支持接单页的“.offer .sunny:enabled”和地图的并列选项。 */
  function selector(source) {
    if (!selectors.has(source)) {
      const groups = source.split(',').map(group => {
        const parts = group.trim().split(/\s+/).map(simpleSelector).reverse();
        if (parts.length === 1) return parts[0];
        return node => {
          if (!parts[0](node)) return false;
          for (let i = 1; i < parts.length; i++) {
            do { node = node.parentElement; } while (node && !parts[i](node));
            if (!node) return false;
          }
          return true;
        };
      });
      selectors.set(source, groups.length === 1 ? groups[0] : node => groups.some(test => test(node)));
    }
    return selectors.get(source);
  }

  /** 先查父控件再查子控件；未传结果数组时命中首个即返回，供每帧查编号和弹窗使用。 */
  function find(root, test, all) {
    for (const child of root.children) {
      if (test(child)) {
        if (!all) return child;
        all.push(child);
      }
      const match = find(child, test, all);
      if (match) return match;
    }
    return null;
  }

  // 游戏页签使用 dataset.menuTab，初始按钮也可以通过 data-menu-tab 赋值。
  const dataName = name => name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
  const flags = new Set(['hidden', 'open', 'disabled', 'required', 'checked']);

  /** 一个控件保存业务状态和触摸区域；children 只包含可绘制的子控件，不混入文字。 */
  class Widget {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.id = '';
      this.parentElement = null;
      this.children = [];
      this.classList = new Classes();
      this.style = new Style();
      this.dataset = Object.create(null);
      this.attrs = Object.create(null);
      this.hidden = this.disabled = this.open = this.checked = this.required = false;
      this.value = '';
      this.ownText = '';
      this.scrollTop = 0;
      // 命中区域使用屏幕逻辑坐标，与离屏画布的实际分辨率分开。
      this.rect = { left: 0, top: 0, width: 0, height: 0 };
      if (this.tagName === 'CANVAS') this.canvas = makeCanvas();
    }

    get className() { return [...this.classList].join(' '); }
    set className(value) {
      this.classList.clear();
      this.classList.add(...(String(value).match(/\S+/g) || []));
    }

    /** 数字店铺编号也按字符串保存，便于地图统一识别普通门店与 charge: 开头的换电柜。 */
    get value() { return this._value; }
    set value(value) { this._value = String(value ?? ''); }

    /** 同步属性与业务直接读取的控件字段；无值的布尔属性只要存在就表示开启。 */
    setAttribute(name, value) {
      if (name === 'class') this.className = value;
      else if (name === 'id' || name === 'value' || name === 'type') this[name] = String(value);
      else if (flags.has(name)) this[name] = true;
      else if (name.startsWith('data-')) this.dataset[dataName(name)] = String(value);
      else this.attrs[name] = String(value);
    }

    /** 缺少属性返回 null，空字符串仍代表存在，例如标题菜单的 data-close。 */
    getAttribute(name) {
      if (name === 'class') return this.className || null;
      if (name === 'id' || name === 'type') return this[name] || null;
      if (name === 'value') return this.value;
      if (flags.has(name)) return this[name] ? '' : null;
      if (name.startsWith('data-')) return this.dataset[dataName(name)] ?? null;
      return this.attrs[name] ?? null;
    }

    /** 接单推荐只允许保存非空且在范围内的金额、距离；允许小数。 */
    reportValidity() {
      if (!this.value.trim()) return !this.required;
      const n = Number(this.value);
      return this.type !== 'number' || (Number.isFinite(n)
        && (this.min == null || n >= this.min) && (this.max == null || n <= this.max));
    }

    get firstChild() { return this.children[0] || null; }
    get firstElementChild() { return this.firstChild; }
    get lastChild() { return this.children[this.children.length - 1] || null; }
    get isConnected() { return document.body.contains(this); }

    /** 保留来电按钮“序号 + 文案”和夜间操作“文案 + 说明”两种排版顺序。 */
    get textContent() {
      if (!this.children.length) return this.ownText;
      const labels = this.children.map(child => child.textContent).join('');
      return this.textAfter ? labels + this.ownText : this.ownText + labels;
    }
    set textContent(value) {
      if (this.children.length) this.replaceChildren();
      this.ownText = String(value ?? '');
      this.textAfter = false;
    }

    /** 只移动已有控件，不复制事件与业务闭包；附加的纯文字计入本级文案。 */
    append(...items) {
      for (const item of items) {
        if (item instanceof Widget) this.insertBefore(item, null);
        else {
          this.textAfter = this.children.length > 0;
          this.ownText += String(item);
        }
      }
    }

    /** 地图位置提示和夜间车道插图需要插在现有控件之前。 */
    insertBefore(child, next) {
      if (child === next) return child;
      const old = child.parentElement;
      if (old) old.children.splice(old.children.indexOf(child), 1);
      child.parentElement = this;
      if (next) this.children.splice(this.children.indexOf(next), 0, child);
      else this.children.push(child);
      return child;
    }
    before(child) { this.parentElement?.insertBefore(child, this); }

    /** 整页重绘时断开旧子树；旧按钮即使仍被触摸回调引用，也不能再触发业务操作。 */
    replaceChildren(...items) {
      if (this !== document.activeElement && this.contains(document.activeElement)) document.activeElement = document.body;
      for (const child of this.children) child.parentElement = null;
      this.children.length = 0;
      this.ownText = '';
      this.textAfter = false;
      this.append(...items);
    }

    /** 仅略过原版装饰性 SVG；绘图层使用小游戏素材。 */
    insertAdjacentHTML() {}

    /** 控件是否在当前子树，包含自己；弹窗切换后业务会据此停止原场景。 */
    contains(node) {
      for (; node; node = node.parentElement) if (node === this) return true;
      return false;
    }
    matches(source) { return selector(source)(this); }
    closest(source) {
      const test = selector(source);
      for (let node = this; node; node = node.parentElement) if (test(node)) return node;
      return null;
    }
    querySelector(source) { return find(this, selector(source)); }
    querySelectorAll(source) {
      const matches = [];
      find(this, selector(source), matches);
      return matches;
    }

    /** 画布缓冲区尺寸由原绘图代码控制，触摸和布局读取绘图层写入的 rect。 */
    get width() { return this.canvas.width; }
    set width(value) { this.canvas.width = value; }
    get height() { return this.canvas.height; }
    set height(value) { this.canvas.height = value; }
    getContext(type) { return this.canvas.getContext(type); }
    get clientWidth() { return this.rect.width; }
    set clientWidth(value) { this.rect.width = value; }
    get clientHeight() { return this.rect.height; }
    set clientHeight(value) { this.rect.height = value; }
    getBoundingClientRect() { return this.rect; }

    /** 弹窗开启期间街道时钟暂停；切换焦点时通知来电卡释放油门。 */
    showModal() { this.open = true; }
    close() { this.open = false; }
    focus() {
      if (!this.isConnected || this.disabled || document.activeElement === this) return;
      document.activeElement = this;
      this.dispatchEvent({ type: 'focusin' });
    }
    // 触屏界面由绘图层负责滚动，不执行键盘选中后的自动定位。
    scrollIntoView() {}

    /** 进店期间短暂监听按键；离店时同一 signal 取消整组监听，避免重复处理。 */
    addEventListener(type, fn, options = {}) {
      const { once, signal } = options;
      if (!fn || signal?.aborted) return;
      const capture = options === true || !!options.capture;
      this.listeners ??= [];
      // 部分小游戏环境只暴露 aborted 标志；下次进店前回收这些旧监听和场景引用。
      if (signal && !signal.addEventListener) this.listeners = this.listeners.filter(item => !item.signal?.aborted);
      this.listeners.push({ type, fn, capture, once, signal });
      signal?.addEventListener?.('abort', () => this.removeEventListener(type, fn, capture), { once: true });
    }
    removeEventListener(type, fn, options = {}) {
      const capture = options === true || !!options.capture;
      this.listeners = this.listeners?.filter(item => item.type !== type || item.fn !== fn || item.capture !== capture);
    }

    /** 依次执行当前阶段的监听；旧场景已取消的回调不会收到下一次触摸。 */
    notify(event, capture) {
      event.currentTarget = this;
      if (!capture) this['on' + event.type]?.(event);
      if (!this.listeners) return;
      for (const item of this.listeners) {
        if (item.type !== event.type || item.capture !== capture || item.signal?.aborted) continue;
        if (item.once) this.removeEventListener(item.type, item.fn, capture);
        item.fn.call(this, event);
      }
    }

    /** 先沿父级捕获再从目标冒泡。固定本次路径，切换弹窗时不会点透新页面。 */
    dispatchEvent(event) {
      const { type, pointerId } = event;
      if (type === 'lostpointercapture') this.pointers?.delete(pointerId);
      event.target ??= this;
      event.preventDefault ??= () => { event.defaultPrevented = true; };
      event.stopPropagation ??= () => { event.cancelBubble = true; };
      const path = [];
      for (let node = this; node; node = node.parentElement) path.push(node);
      for (let i = path.length - 1; i >= 0 && !event.cancelBubble; i--) path[i].notify(event, true);
      for (const node of path) {
        if (event.cancelBubble) break;
        node.notify(event, false);
        if (event.bubbles === false) break;
      }
      if (type === 'pointerup' || type === 'pointercancel') this.releasePointerCapture(pointerId);
      return !event.defaultPrevented;
    }

    /** 触摸点击携带逻辑坐标；无坐标的主动点击沿用键盘语义，便于共用原操作入口。 */
    click(event = {}) {
      if (this.disabled || !this.isConnected) return;
      const detail = event.clientX == null ? 0 : 1;
      // 手指选中来电回复时先触发 focusin，让骑手松开导航，再处理回答。
      if (detail && this.tagName === 'BUTTON') this.focus();
      this.dispatchEvent({ detail, ...event, type: 'click' });
    }

    /** 分开记录每根手指；离开按钮后抬手或系统中断，也必须让摇杆回中并松开油门。 */
    setPointerCapture(id) {
      this.pointers ??= new Set();
      this.pointers.add(id);
    }
    hasPointerCapture(id) { return !!this.pointers?.has(id); }
    releasePointerCapture(id) {
      if (this.hasPointerCapture(id)) this.dispatchEvent({ type: 'lostpointercapture', pointerId: id });
    }
  }

  // body 是可绘制的根；document 只负责统一查找、监听全局事件并记录当前焦点。
  const document = new Widget('#document');
  document.createElement = tag => new Widget(tag);
  document.body = new Widget('body');
  document.append(document.body);
  document.activeElement = document.body;
  document.getElementById = id => find(document, node => node.id === id);
  return document;
};
