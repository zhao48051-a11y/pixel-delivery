'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

// 各模块共享地图、订单和调度对象；按依赖顺序静态合并，微信运行时不读源码、不动态执行脚本。
const names = ['world', 'route', 'ride', 'city', 'night', 'orders', 'errands', 'neighbors',
  'calls', 'shops', 'doors', 'inside', 'play', 'session'];
const code = names.map(name => {
  const source = fs.readFileSync(path.join(root, 'src', name + '.js'), 'utf8');
  return '// src/' + name + '.js\n' + source.trim() + '\n';
});
// 运行环境由小游戏入口传入，游戏业务只操作本地控件树和微信存储。
const output = [
  '// 由 tools/build.cjs 生成，修改 src 后执行 npm run build。',
  "'use strict';",
  'module.exports = function start({document, images, font, wx, gameAudio, makeNight, requestAnimationFrame, cancelAnimationFrame}) {',
  ...code, '};', ''
].join('\n');
fs.writeFileSync(path.join(root, 'game', 'engine.js'), output);
console.log('已合并 %d 个游戏模块。', names.length);
