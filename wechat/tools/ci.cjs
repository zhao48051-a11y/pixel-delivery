'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ci = require('miniprogram-ci');
const config = require('../project.config.json');
const version = require('../package.json').version;
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'release');
const mode = process.argv[2];

/** 单独准备纯小游戏包。只允许资源、代码和许可，拒绝链接及意外放入的开发文件。 */
function stage(dir) {
  const source = path.join(root, 'game');
  for (const file of fs.readdirSync(source, {recursive:true, withFileTypes:true})) {
    if (file.isDirectory()) continue;
    if (!file.isFile() || !/\.(js|json|png|ttf|txt|wav|mp3)$/.test(file.name)) throw Error('游戏目录包含未授权的文件类型');
    const src = path.join(file.parentPath, file.name);
    const dest = path.join(dir, path.relative(source, src));
    if (/\.(js|json|txt)$/.test(src) && /BEGIN [A-Z ]*PRIVATE KEY|appsecret|\b[a-f0-9]{32}\b/i.test(fs.readFileSync(src, 'utf8'))) {
      throw Error('游戏目录包含疑似凭据，已停止打包');
    }
    fs.mkdirSync(path.dirname(dest), {recursive:true});
    fs.copyFileSync(src, dest);
  }
  fs.writeFileSync(path.join(dir, 'project.config.json'), JSON.stringify({...config, miniprogramRoot:'./'}));
}

/** 使用微信代码上传密钥直接签名，预览返回二维码，上传只生成开发版本。 */
async function submit() {
  if (!['preview','upload'].includes(mode)) throw Error('请指定 preview 或 upload');
  const key = path.join(os.homedir(), 'Downloads', 'private.' + config.appid + '.key');
  if (!fs.existsSync(key)) throw Error('下载目录缺少该游戏的代码上传密钥');
  fs.mkdirSync(out, {recursive:true});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-delivery-wx-'));
  try {
    stage(dir);
    const project = new ci.Project({appid:config.appid, type:'miniGame', projectPath:dir, privateKeyPath:key});
    const options = {
      project, version, robot:1, threads:2, setting:{useProjectConfig:true},
      desc:'代码跑起来了：竖屏骑行、接单取送、夜间升级和本机存档',
      onProgressUpdate() {}
    };
    const result = mode === 'preview'
      ? await ci.preview({...options, qrcodeFormat:'image', qrcodeOutputDest:path.join(out,'preview.jpg')})
      : await ci.upload(options);
    console.log('微信%s成功，版本 %s，包大小（字节）：%s', mode === 'upload' ? '上传开发版' : '预览',
      version, (result?.subPackageInfo || []).map(item => item.size).join(', ') || '未返回');
  } finally {
    // 微信编译器可能切换工作目录；Windows 不能直接删除正在使用的目录。
    process.chdir(root);
    if (path.dirname(dir) === path.resolve(os.tmpdir()) && path.basename(dir).startsWith('pixel-delivery-wx-')) {
      try { fs.rmSync(dir, {recursive:true, force:true, maxRetries:3}); }
      catch { console.warn('临时包仍被占用，稍后清理：' + dir); }
    }
  }
}

submit().then(() => process.exit(0), error => {
  // 诊断仅输出错误原因，不把请求参数、密钥或完整原始响应打入日志。
  const message = String(error.message || error).replace(/https?:\/\/\S+|-----BEGIN[\s\S]*|[A-Za-z0-9+_=/\-]{28,}/g, '…');
  console.error('微信 CI 失败：', error.code || '', message.slice(0, 620));
  process.exit(1);
});
