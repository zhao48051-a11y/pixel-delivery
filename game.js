// 标题与序章：不需要登录，只有本游戏的一个本地存档键。
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const key = 'pixelwan:delivery:v1';
  // 试跑从午高峰的拉面店开始，整段体验独立于正式存档。退出时重新读取原有角色。
  const trial = new URLSearchParams(location.search).get('rush')==='1';
  // 延用序章的存档键，旧版 done 表示已经读完离职通知。
  const scene = { desk:'desk', notice:'notice', street:'street', ride:'ride', night:'night' };
  const settings = [...document.querySelectorAll('[data-setting]')];
  const defaults = { music: true, fx: true, motion: true, muted: false };
  let writable = true;
  let messageTimer;
  let walkFrame;
  let showing = 'title';

  // 读写失败时保留本次会话中的进度，绝不把默认值写回旧档。
  function warn(text) {
    writable = false;
    byId('warning').textContent = text;
    byId('warning').hidden = false;
  }

  // 读取前检查版本、场景和设置；不兼容或损坏的记录交给玩家处理。
  function load() {
    const initial = { version: 1, checkpoint: null, options: { ...defaults } };
    if (trial) return initial;
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch {
      warn('浏览器禁用了存储，本次进度仅在此页面有效。');
      return initial;
    }
    if (raw === null) return initial;
    try {
      const saved = JSON.parse(raw);
      if (saved.checkpoint === 'done') saved.checkpoint = scene.street;
      // 迁移只调整旧城市的位置和地图版本，后续整档校验通过前绝不落盘。
      if (saved.version === 1 && [scene.ride,scene.night].includes(saved.checkpoint)) dispatch.migrate(saved.run);
      if (saved.version === 1 && [null, ...Object.values(scene)].includes(saved.checkpoint)
          && (![scene.ride, scene.night].includes(saved.checkpoint) || dispatch.valid(saved.run))
          && Object.keys(defaults).every(name => typeof saved.options?.[name] === 'boolean')) {
        return saved;
      }
    } catch {
      // JSON 损坏和字段不兼容采用相同保护方式。
    }
    warn('存档无法读取，已保留原档。本次进度不会保存。');
    return initial;
  }

  const state = load();
  const prefs = state.options;
  // 通知与车行使用同一份开局账本，调整经济数值后避免界面金额和实际扣款不一致。
  const {cash,daily,rent,prepaid}=dispatch.terms;
  byId('startingCash').textContent='¥'+cash;
  byId('housingDue').textContent='¥'+(rent-prepaid);
  byId('rentLine').textContent='「房租 '+rent+'，已经预付 '+prepaid+'，剩下的靠我了。」';
  byId('rent').textContent='租电动车 · 今天付 ¥'+daily;

  // 单次替换全部记录，写入被拒绝时不先删掉旧的检查点。
  function save() {
    if (!writable || trial) return;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      warn('保存失败，请检查浏览器权限和可用空间。本次进度仅在此页面有效。');
    }
  }

  // 浏览器和触屏设备都用同一套按钮，图标变化时同步读屏文案。
  function label(id, text) {
    byId(id).title = text;
    byId(id).setAttribute('aria-label', text);
  }

  // 静音键临时关闭声音，保留音乐、音效的独立开关。
  function applyOptions() {
    const off = prefs.muted || (!prefs.music && !prefs.fx);
    gameAudio.configure(!off && prefs.music, !off && prefs.fx);
    label('sound', off ? '打开声音' : '静音');
    byId('sound').classList.toggle('muted', off);
    document.body.classList.toggle('still', !prefs.motion);
    label('pause', prefs.motion ? '暂停动画' : '播放动画');
    byId('pause').setAttribute('aria-pressed', String(!prefs.motion));
    for (const control of settings) {
      const enabled = prefs[control.dataset.setting];
      control.setAttribute('aria-checked', String(enabled));
      control.querySelector('span').textContent = enabled ? '开' : '关';
    }
  }

  // 先应用选择再解锁音频，关闭全部声音后也能一次点击恢复。
  function updateOptions() {
    applyOptions();
    gameAudio.unlock();
    gameAudio.play('move');
    save();
  }

  byId('pause').onclick = () => {
    prefs.motion = !prefs.motion;
    updateOptions();
  };
  byId('sound').onclick = () => {
    if (!prefs.music && !prefs.fx) {
      prefs.music = prefs.fx = true;
      prefs.muted = false;
    } else {
      prefs.muted = !prefs.muted;
    }
    updateOptions();
  };
  for (const control of settings) {
    control.onclick = () => {
      const name = control.dataset.setting;
      prefs[name] = !prefs[name];
      if (name !== 'motion' && prefs[name]) prefs.muted = false;
      updateOptions();
    };
  }

  // 成就按名称去重，和触发它的订单或技能一起写入。
  let awardTimer;
  function achieve(name) {
    if (state.run.achievements.includes(name)) return;
    state.run.achievements.push(name);
    byId('award').textContent = '成就解锁 · ' + name;
    byId('award').hidden = false;
    clearTimeout(awardTimer);
    awardTimer = setTimeout(() => byId('award').hidden = true, 3600);
    gameAudio.play('start');
    save();
  }

  // 白天、夜间共用这一份存档。跨天先重建今日订单和位置，再落盘。
  const api = {
    save, achieve, play: gameAudio.play,
    title: () => show('title'),
    night: () => show(scene.night),
    nextDay() {
      dispatch.morning(state.run);
      show(scene.ride);
    }
  };

  // 仅在有检查点时显示继续和重开。
  function menu() {
    const active = !!state.checkpoint;
    byId('play').querySelector('span').textContent = active ? '继续游戏' : '开始游戏';
    byId('new').hidden = !active;
  }

  // 工位先播放敲键动画，消息只弹一次；已离开工位时绝不抢回焦点。
  function receive() {
    if (showing !== scene.desk || !byId('message').hidden) return;
    byId('message').hidden = false;
    gameAudio.play('ping');
    if (!document.querySelector('dialog[open]')) byId('meet').focus({preventScroll:true});
  }

  // 抱箱走到门口后停下。只在玩家主动租车时建档，刷新不二次扣款。
  function walk() {
    const street = byId('street');
    const start = performance.now();
    const skip = byId('skipWalk');
    let skipped = false;
    skip.hidden = false;
    byId('rent').hidden = true;
    byId('quip').textContent = '「代码交接了，房租可没人接。」';
    skip.onclick = () => { skipped = true; };
    function step(now) {
      const instant = skipped || !prefs.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
      const t = instant ? 1 : Math.min(1, Math.max(0, (now - start - 360)/3700));
      street.style.setProperty('--walk', t);
      const pace = t > 0 && t < 1 ? [0,1,0,2][Math.floor(t*28)%4] : 0;
      street.style.setProperty('--foot', pace*50+'%');
      if (t < 1) walkFrame = requestAnimationFrame(step);
      else {
        skip.hidden = true;
        byId('quip').textContent = '车行老板：「一天 '+daily+' 块，每早续租，换电免费。」';
        byId('rent').hidden = false;
        byId('rent').focus({preventScroll:true});
      }
    }
    step(start);
  }

  // 切场景时清理上一步的延时、运动和输入，并在离开城市前保存最新位置。
  function show(next) {
    clearTimeout(messageTimer);
    cancelAnimationFrame(walkFrame);
    if (showing === scene.ride) courier.stop();
    if (next==='title' && trial) {
      location.replace(location.pathname);
      return;
    }
    if (next === 'title' && [scene.ride, scene.night].includes(showing)) save();
    showing = next;
    const home = next === 'title';
    document.body.dataset.place = next;
    for (const id of ['title', ...Object.values(scene)]) byId(id).hidden = id !== next;
    byId('bay').hidden = !home;
    byId('home').hidden = home;
    if (home) {
      menu();
      byId('play').focus({preventScroll:true});
      return;
    }
    if (state.checkpoint !== next) {
      state.checkpoint = next;
      save();
    }
    if (next === scene.desk) {
      byId('message').hidden = true;
      messageTimer = setTimeout(receive, prefs.motion ? 1250 : 100);
    } else if (next === scene.street) {
      walk();
    } else if (next === scene.ride) {
      courier.open(state.run, api);
    } else if (next === scene.night) {
      nightGame.open(state.run, api);
    } else {
      byId('finish').focus({preventScroll:true});
    }
  }

  document.addEventListener('click', () => gameAudio.unlock(), true);
  byId('play').onclick = () => {
    gameAudio.play('start');
    show(state.checkpoint || scene.desk);
  };
  byId('desk').onclick = receive;
  byId('meet').onclick = () => {
    gameAudio.play('confirm');
    show(scene.notice);
  };
  byId('home').onclick = () => {
    gameAudio.play('back');
    show('title');
  };
  byId('finish').onclick = () => {
    gameAudio.play('back');
    show(scene.street);
  };
  byId('rent').onclick = () => {
    if (showing !== scene.street || byId('rent').hidden) return;
    state.run = dispatch.create();
    gameAudio.play('start');
    show(scene.ride);
  };

  // 重开必须再次确认，点取消或按 Esc 由原生对话框关闭，不触碰存档。
  for (const [button, panel] of [['options','settings'], ['how','intro'], ['new','restart']]) {
    byId(button).onclick = () => {
      gameAudio.play('move');
      // 原生弹窗沿用浏览器的首个焦点，重开时始终默认保留进度。
      byId(panel).showModal();
      menuKeys.prepare(byId(panel));
    };
    byId(panel).querySelector('[data-close]').onclick = () => {
      gameAudio.play('back');
      byId(panel).close();
    };
  }
  byId('replace').onclick = () => {
    byId('restart').close();
    delete state.run;
    gameAudio.play('start');
    show(scene.desk);
  };

  // 部分手机和内嵌浏览器不提供全屏能力，隐藏不可用的按键。
  byId('full').hidden = !document.fullscreenEnabled;
  byId('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      byId('full').hidden = true;
    }
  };
  document.addEventListener('fullscreenchange', () => label('full', document.fullscreenElement ? '退出全屏' : '全屏'));

  // 标题页沿用方向键，也支持和弹窗一致的 WASD；回车、空格仍由原生按钮确认。
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
    const code = event.key;
    if (code === 'Escape' && showing !== 'title') {
      byId('home').click();
    } else if (showing === 'title' && (['ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(code) || /^[wasd]$/i.test(code))) {
      event.preventDefault();
      const items = [...document.querySelectorAll('.menu button:not([hidden])')];
      const current = items.indexOf(document.activeElement);
      const step = ['ArrowDown','ArrowRight'].includes(code) || /^[sd]$/i.test(code) ? 1 : -1;
      items[current === -1 ? 0 : (current + step + items.length) % items.length].focus();
      gameAudio.unlock();
      gameAudio.play('move');
    } else if ([scene.ride, scene.night].includes(showing)) {
      return;
    } else if (code === 'Enter' || code === ' ') {
      if (event.repeat) {
        event.preventDefault();
      } else if (!document.activeElement.matches('a,button')) {
        event.preventDefault();
        if (showing === 'title') byId('play').click();
        else if (showing === scene.notice) byId('finish').click();
        else if (showing === scene.street) byId(byId('rent').hidden ? 'skipWalk' : 'rent').click();
        else if (byId('message').hidden) receive();
        else byId('meet').click();
      }
    }
  });

  applyOptions();
  menu();
  byId('tryRush').onclick=()=>location.assign('?rush=1');
  if (trial) {
    // 使用正常派单和接单规则，只预置地点、时段与几个已开发的辅助程序。
    const run=state.run=dispatch.create();
    Object.assign(run,routes.point(5),{trial:true,skills:[0,1,8,9,10],level:6});
    dispatch.advance(run,240);
    const order=dispatch.issue(run,0);
    run.offers.unshift(order);
    dispatch.accept(run,order.id);
    label('home','退出试跑，返回正式游戏');
    show(scene.ride);
  }
})();
