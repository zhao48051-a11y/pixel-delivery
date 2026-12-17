// 标题画面的原创八小节循环和菜单提示音；只在玩家首次操作后创建音频环境。
const gameAudio = (() => {
  // 每格为一个八分音符，数字是 MIDI 音高，0 留白。旋律与走动的低音分轨。
  const melody = [
    [71, 0, 74, 76, 0, 74, 71, 0],
    [69, 0, 66, 0, 0, 69, 71, 74],
    [76, 0, 79, 0, 78, 76, 74, 0],
    [71, 0, 0, 69, 71, 0, 0, 0],
    [72, 0, 76, 79, 0, 76, 74, 72],
    [69, 0, 0, 66, 0, 69, 72, 74],
    [71, 0, 69, 0, 67, 0, 0, 0],
    [0, 0, 62, 0, 64, 0, 66, 69]
  ];
  // 每小节一对低音，分别落在第一、第三拍。
  const bass = [[43, 50], [42, 45], [40, 47], [38, 47],
                [36, 43], [38, 45], [43, 50], [38, 45]];
  const cues = new Map([
    ['move', [76]], ['start', [67, 71, 74, 79]],
    ['ping', [86, 91]], ['back', [72, 67]], ['confirm', [74, 79]]
  ]);
  let rush = false; // 默认普通配乐，白天进出午高峰时切换节奏。
  let music = false, fx = false;
  let ctx, band, effects; // 配乐与音效使用独立音量开关，默认都静音。
  let timer = null, cursor = 0, next = 0;

  // 合成一个短音。起落音量都做渐变，防止生硬开关波形产生爆音。
  function note(output, pitch, time, length, wave, volume) {
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);
    oscillator.connect(envelope).connect(output);
    oscillator.start(time);
    oscillator.stop(time + length);
  }

  // 用音频时钟提前安排下一格。切回页面或主线程卡顿后跳过空档，避免密集补奏。
  function schedule() {
    // 一格八分音符。保留当前旋律进度，下一格自然提速或恢复，不重复启动定时器。
    const step = 30 / (rush ? 140 : 104);
    next = Math.max(next, ctx.currentTime);
    while (next < ctx.currentTime + 0.16) {
      const bar = Math.floor(cursor / 8);
      const beat = cursor % 8;
      const pitch = melody[bar][beat];
      if (pitch) note(band, pitch, next, step * 1.5, 'square', 0.035);
      if (beat % 4 === 0) note(band, bass[bar][beat / 4], next, step * 3, 'triangle', 0.12);
      // 午高峰加一条短促的反拍，和手机来电的高音区分开。
      if (rush && beat % 2) note(band, bass[bar][beat >> 2] + 12, next, step * .42, 'triangle', 0.052);
      next += step;
      cursor = (cursor + 1) % (melody.length * 8);
    }
  }

  // 隐藏页面时停掉定时器并静音，避免回到页面后听到上一次点击的尾音。
  function sync() {
    if (!ctx) return;
    const visible = !document.hidden;
    band.gain.setTargetAtTime(visible && music ? 1 : 0, ctx.currentTime, 0.01);
    effects.gain.setTargetAtTime(visible && fx ? 1 : 0, ctx.currentTime, 0.01);
    if (visible && music && timer === null) {
      schedule();
      timer = setInterval(schedule, 90);
    } else if ((!visible || !music) && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  // 玩家操作时调用；浏览器没有音频支持或拒绝播放时，游戏仍可静音运行。
  function unlock() {
    if (document.hidden || (!music && !fx)) return;
    if (!ctx) {
      try {
        ctx = new AudioContext();
        band = ctx.createGain();
        effects = ctx.createGain();
        band.connect(ctx.destination);
        effects.connect(ctx.destination);
        sync();
      } catch {
        ctx = null;
        return;
      }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  // 只记录两个开关并同步现有音量，读档时不会擅自发声。
  function configure(enableMusic, enableFx) {
    music = enableMusic;
    fx = enableFx;
    sync();
  }

  // 按名称播放菜单或剧情提示；跳过未解锁、后台、禁用及未知音效。
  function play(name) {
    const cue = cues.get(name);
    if (!fx || !ctx || document.hidden || !cue) return;
    const time = ctx.currentTime;
    cue.forEach((pitch, i) => note(effects, pitch, time + i * 0.08, 0.18, 'square', 0.055));
  }

  // 只更新下一格的节奏；未授权播放、切后台或关闭音乐时不会因为进入高峰而发声。
  function peak(on) {
    rush = !!on;
  }

  document.addEventListener('visibilitychange', sync);
  return { configure, unlock, play, peak };
})();
