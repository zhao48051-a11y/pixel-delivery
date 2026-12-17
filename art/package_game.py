"""生成双击即玩的离线单文件。写入画面、字体和授权，所有资源均来自本项目。"""
from base64 import b64encode
from html import escape
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]


def read(path):
    """读取页面、样式、脚本和字体署名。"""
    return (root / path).read_text(encoding='utf-8')


def embed(match):
    """只处理本项目的图片和字体路径，保留已有的内联图标。"""
    path = root / match.group(0)
    mime = 'font/woff2' if path.suffix == '.woff2' else 'image/png'
    return 'data:' + mime + ';base64,' + b64encode(path.read_bytes()).decode('ascii')


# 本地预览不依赖网站的模块加载器，按顺序在页面末尾运行声音和游戏脚本。
page = read('index.html')
page = re.sub(r'  <script>.*?</script>', '', page, flags=re.S)
# 严格沿用页面依赖顺序，以免独立文件漏掉新加入的玩法脚本。
entries = re.findall(r'<script defer src="([^"]+)"></script>', page)
page = re.sub(r'  <script defer .*?</script>', '', page)
page = re.sub(r'  <meta property="og:image".*?>', '', page)
page = re.sub(r'<link rel="stylesheet" href="(.*?)">', lambda m: '<style>\n' + read(m[1]) + '\n</style>', page)
page = re.sub(r'(?:assets|fonts)/[\w.-]+\.(?:png|woff2)', embed, page)
scripts = ''.join('<script>\n' + read(name) + '\n</script>\n' for name in entries)
credits = '\n'.join(read('fonts/' + name) for name in ('SOURCE.txt', 'LICENSE-OFL.txt', 'UPSTREAM-LICENSES.txt'))
page = page.replace('</body>', '<template id="font-licenses">' + escape(credits) + '</template>\n' + scripts + '</body>')
(root / '程序员再就业指南-外卖篇.html').write_text(page, encoding='utf-8')
