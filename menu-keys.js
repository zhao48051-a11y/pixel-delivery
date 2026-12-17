// 菜单只负责移动焦点。所有确认仍走原按钮的点击逻辑，不绕过费用和任务条件。
window.menuKeys = (() => {
  'use strict';
  const visible = el => !el.disabled && el.getClientRects().length && getComputedStyle(el).visibility==='visible';
  const controls = root => [...root.querySelectorAll('button,input,select')].filter(visible);
  // 同一台设备可能同时有触屏和键盘，按本次打开方式决定是否自动滚动。
  let keyboard=false;
  document.addEventListener('pointerdown',()=>{keyboard=false;},true);

  // 室内和夜晚自带场景说明，普通弹窗仅在有多个页签时提示 Q/E。
  function hint(root) {
    if (root.id==='night' || root.querySelector('.walk-field,.menu-hint')) return;
    const line=document.createElement('div');
    line.className='menu-hint';
    line.innerHTML='<kbd>WASD</kbd> 选择 <kbd>Enter</kbd> 确认';
    if (root.querySelector('[data-menu-tab]')) line.innerHTML+='<kbd>Q / E</kbd> 切页';
    (root.querySelector('.sheet-head') || root).append(line);
  }

  // 只滚到刚好露出按键的位置；手机点开长面板时保持从顶部阅读。
  function focus(item,scroll=true) {
    if (!item) return;
    item.focus({preventScroll:true});
    if (scroll) item.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }

  // 业务层先开窗再填充，微任务中只处理仍可见的新内容。优先恢复小游戏选中的格子。
  function prepare(root,preferred) {
    queueMicrotask(()=>{
      if (!root.getClientRects().length) return;
      hint(root);
      const items=controls(root);
      const active=document.activeElement;
      if (!items.includes(preferred) && items.includes(active) && !active.matches('.dismiss')) return;
      const target=items.includes(preferred) ? preferred :
        items.find(b=>b.hasAttribute('data-menu-start')) || items.find(b=>!b.matches('.dismiss')) || items[0];
      // 点按进入规则页时不自动弹出软键盘；键盘打开长页则把选项滚到可见位置。
      if (!keyboard && target?.matches('input[type=number]')) return;
      focus(target,keyboard);
    });
  }

  // 按实际排版分行，窄屏换行后仍能上下对齐。地图、房间的浮动标牌按画面顺序独立排在操作区前。
  function rowsOf(items) {
    const rows=[];
    for (const item of items) {
      const box=item.getBoundingClientRect();
      const group=item.closest('.district,.walk-tags,.n-places,.n-list');
      const x=box.left+box.width/2, y=box.top+box.height/2;
      let row=rows.find(r=>r.group===group && Math.abs(r.y-y)<Math.min(22,box.height/2));
      if (!row) {
        row={group,y,cells:[]};
        // 场景中的绝对定位标牌不一定按从上到下的顺序生成。
        const next=group ? rows.findIndex(r=>r.group===group && r.y>y) : -1;
        rows.splice(next<0 ? rows.length : next,0,row);
      }
      row.cells.push({item,x});
    }
    for (const row of rows) row.cells.sort((a,b)=>a.x-b.x);
    return rows;
  }

  // 左右在同一行切换，上下找最近的一列；单列或单排也能用任一组键循环。
  function move(items,key) {
    const rows=rowsOf(items);
    const active=document.activeElement;
    const index=rows.findIndex(r=>r.cells.some(c=>c.item===active));
    if (index<0) return focus(items.find(b=>b.hasAttribute('data-menu-start')) || items[0]);
    const step=key==='w' || key==='a' ? -1 : 1;
    const cells=rows[index].cells;
    const col=cells.findIndex(c=>c.item===active);
    if (rows.length===1 || (cells.length>1 && (key==='a' || key==='d'))) {
      return focus(cells[(col+step+cells.length)%cells.length].item);
    }
    const next=rows[(index+step+rows.length)%rows.length].cells;
    const distance=cell=>Math.abs(cell.x-cells[col].x);
    // 从整行宽的按钮回到双列订单时，两边等距优先选接单，避免落到放弃。
    focus(next.reduce((a,b)=>{
      const delta=distance(b)-distance(a);
      return delta<0 || (Math.abs(delta)<1 && b.item.matches('.sunny')) ? b : a;
    }).item);
  }

  // 捕获阶段先处理当前弹窗。来电不抢骑行键，主动用 Tab 选中来电后才接管方向。
  document.addEventListener('keydown',e=>{
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.target.isContentEditable) return;
    keyboard=true;
    const key=e.key.toLowerCase();
    if (!['w','a','s','d','q','e','enter',' ','tab','escape'].includes(key)) return;
    const dialog=document.querySelector('dialog[open]');
    const call=document.querySelector('#rideCall:not([hidden])');
    if (!dialog && call && key==='tab' && !e.shiftKey && !call.contains(e.target) &&
        (e.target.closest('#ride') || e.target===document.body)) {
      e.preventDefault();
      return focus(controls(call)[0]);
    }
    if (key==='escape') {
      // 仅退出正在选择的来电，不取消来电，也不把这次 Esc 传给标题导航。
      if (!dialog && call?.contains(e.target)) {
        e.preventDefault();e.stopImmediatePropagation();
        document.getElementById('city').focus({preventScroll:true});
      }
      return;
    }
    const root=dialog || document.querySelector('#night:not([hidden])') || e.target.closest('#rideCall');
    if (!root || key==='tab' || e.target.matches('textarea,input:not([type=number],[type=checkbox])')) return;
    // 回车和空格保留原生按钮行为，按住不放时不能穿透到重绘后的下一个操作。
    if (key==='enter' || key===' ') {
      if (e.repeat) {e.preventDefault();e.stopImmediatePropagation();}
      // 浏览器原生复选框只认空格；补上与菜单提示一致的回车确认。
      else if (key==='enter' && e.target.matches('input[type=checkbox]')) {
        e.preventDefault();e.target.click();
      }
      return;
    }
    const items=controls(root);
    if (key==='q' || key==='e') {
      const tabs=items.filter(b=>b.hasAttribute('data-menu-tab'));
      if (tabs.length<2) return; // 无页签时，保留室内快捷取送和互动。
      e.preventDefault();e.stopImmediatePropagation();
      if (e.repeat) return;
      const current=tabs.findIndex(b=>b.getAttribute('aria-pressed')==='true');
      const index=key==='e' ? current+1 : current<0 ? tabs.length-1 : current-1;
      tabs[(index+tabs.length)%tabs.length].click();
      return;
    }
    e.preventDefault();e.stopImmediatePropagation();
    // 关闭按钮可用 Esc 或 Tab 触达，不混入上下循环的业务选项。
    move(items.filter(b=>!b.matches('.dismiss')),key);
  },true);
  return {prepare};
})();
