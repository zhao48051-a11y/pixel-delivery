"""按页面文案裁出字形，保留上游署名与许可，并给子集单独命名。"""
from pathlib import Path
from fontTools import subset

base = Path(__file__).resolve().parents[1]
source = base.parent / 'pixel-build'
# 包括弹窗、地图、夜间界面和脚本动态生成的文案。
text = (base / 'index.html').read_text(encoding='utf-8')
text += ''.join(path.read_text(encoding='utf-8') for path in [*base.glob('*.js'), *base.glob('*.css')])
options = subset.Options()
options.flavor = 'woff2'
options.name_IDs = ['*']
font = subset.load_font(str(source / 'src/art/fusion-pixel.woff2'), options)
selection = subset.Subsetter(options=options)
selection.populate(text=text)
selection.subset(font)
for entry in font['name'].names:
    if entry.nameID in (1, 3, 4, 6, 16):
        entry.string = 'PixelWanDelivery'.encode(entry.getEncoding())
subset.save_font(font, str(base / 'fonts/delivery.woff2'), options)
notice = (source / 'public/fonts/SOURCE.txt').read_text(encoding='utf-8')
(base / 'fonts/SOURCE.txt').write_text(notice.replace('原始 WOFF2 文件未修改，仅重命名', '裁剪为本游戏用字的子集 PixelWanDelivery'), encoding='utf-8')
