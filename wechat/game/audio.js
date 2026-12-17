'use strict';

/** 通过微信本地播放器提供配乐和提示音。读档只记录开关，首次触摸后才能发声。 */
module.exports = function createAudio(wx, document) {
  const cues = new Set(['move', 'start', 'ping', 'back', 'confirm']);
  const effects = new Map(); // 每种提示音最多占一个播放器，连点时从头播放。
  let unlocked = false, music = false, fx = false;
  let bpm = 104; // 普通配乐 104 拍，午高峰 140 拍。
  let band = null; // 当前配乐播放器；切换版本时释放旧播放器。
  let currentBpm = 104, playing = false;

  /** 加载包内资源，只有配乐循环；恢复离线合成前的音量。 */
  function open(file, loop, start = 0) {
    const sound = wx.createInnerAudioContext();
    sound.loop = loop;
    sound.volume = .25;
    sound.startTime = start;
    sound.src = 'assets/audio/' + file;
    return sound;
  }

  /** 仅在关闭音效或切后台时停止提示音，回到前台不补播。 */
  function stopEffects() {
    for (const sound of effects.values()) {
      try { sound.stop(); } catch { /* 单个播放器失效时，继续停止其他声音。 */ }
    }
  }

  /** 同步前后台和配乐开关。配乐暂停后沿用原来的进度。 */
  function sync() {
    if (!unlocked) return;
    try {
      if (document.hidden || !music) {
        if (playing) band.pause();
        playing = false;
        return;
      }
      if (playing && currentBpm === bpm) return;
      if (!band || currentBpm !== bpm) {
        // 两版配乐都含 64 个八分音符，按拍数换算时间，提速或恢复时接着同一乐句。
        const beats = band ? ((band.currentTime || 0) * currentBpm / 60) % 32 : 0;
        if (band) {
          band.destroy();
          band = null;
        }
        playing = false;
        band = open(bpm === 140 ? 'rush.mp3' : 'normal.mp3', true, beats * 60 / bpm);
        currentBpm = bpm;
        // 加载失败后允许下一次触摸重试，旧播放器的异步报错不能影响新配乐。
        const active = band;
        band.onError?.(() => { if (active === band) playing = false; });
      }
      band.play();
      playing = true;
    } catch {
      // 基础库不支持音频或系统拒绝播放时，游戏继续运行。
      playing = false;
    }
  }

  /** 使用读档或设置面板传入的独立开关，两个都关闭代表静音。 */
  function configure(enableMusic, enableFx) {
    if (fx && !enableFx) stopEffects();
    music = enableMusic;
    fx = enableFx;
    sync();
  }

  /** 仅由前台触摸操作调用；重复触摸不会重新开始当前乐曲。 */
  function unlock() {
    if (document.hidden || typeof wx.createInnerAudioContext !== 'function') return;
    unlocked = true;
    sync();
  }

  /** 按名称播放菜单或订单提示；跳过未知声音、未解锁、后台及禁用状态。 */
  function play(name) {
    if (!unlocked || document.hidden || !fx || !cues.has(name)) return;
    try {
      let sound = effects.get(name);
      if (sound) sound.stop();
      else {
        sound = open(name + '.wav', false);
        effects.set(name, sound);
      }
      sound.play();
    } catch { /* 个别提示音播放失败不影响接单或存档。 */ }
  }

  /** 进入午高峰时切到加速版，离开后恢复普通版；静音或后台时仅记下目标节奏。 */
  function peak(on) {
    bpm = on ? 140 : 104;
    sync();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopEffects();
    sync();
  });
  return { configure, unlock, play, peak };
};
