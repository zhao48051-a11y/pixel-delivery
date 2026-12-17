"""把原创标题分成奶白、金黄、番茄红三层，按整像素绘制轮廓和投影。"""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
font = TTFont(ROOT.parent / 'pixel-build/src/art/fusion-pixel.woff2')
stream = BytesIO()
font.flavor = None
font.save(stream)
stream.seek(0)
face = ImageFont.truetype(stream, 12)
navy = '#191936'
logo = Image.new('RGBA', (350, 185))


def letters(text, scale, spacing):
    """原字面按固定字距放大，去掉排版基线留白，返回透明蒙版。"""
    mask = Image.new('L', (len(text) * spacing, 17 * scale))
    for j, char in enumerate(text):
        single = Image.new('L', (20, 18))
        ImageDraw.Draw(single).text((2, 1), char, font=face, fill=255)
        single = single.crop(single.getbbox())
        single = single.resize((single.width * scale, single.height * scale), Image.Resampling.NEAREST)
        mask.paste(single, (j * spacing + (spacing - single.width)//2, (13 * scale - single.height)//2))
    return mask.crop(mask.getbbox())


def headline(text, x, y, scale, gap, colors):
    """整行先加蓝黑厚边，再叠亮色字面；字腔保留深色以便小屏阅读。"""
    mask = Image.new('L', logo.size)
    row = letters(text, scale, gap)
    mask.paste(row, (x, y))
    thick = mask.filter(ImageFilter.MaxFilter(11))
    for off, ink in [(9, navy), (6, '#483454'), (4, '#483454'), (1, navy), (0, navy)]:
        logo.paste(ink, (0, off, logo.width, logo.height + off), thick)
    logo.paste(colors[3], (0, 3, logo.width, logo.height + 3), mask)
    fill = Image.new('RGBA', logo.size, colors[0])
    pen = ImageDraw.Draw(fill)
    for level, ink in [(0.14, colors[1]), (0.62, colors[2])]:
        pen.rectangle((0, y + int(row.height * level), logo.width, logo.height), ink)
    logo.paste(fill, (0, 0), mask)


def tag():
    """外卖篇使用斜着贴上的配送标签，右侧用三笔速度线收尾。"""
    patch = Image.new('RGBA', (143, 60))
    p = ImageDraw.Draw(patch)
    for dx, dy, ink in [(0, 6, navy), (0, 0, navy), (4, 4, '#9e3240'), (4, 2, '#ff6b4a'), (4, 5, '#f04837')]:
        p.rectangle((dx, dy, 121-dx, 49-(4 if dx else 0)+dy//3), ink)
    for i, w in enumerate([18, 11, 6]):
        p.rectangle((117, 12+i*10, 121+w, 17+i*10), navy)
        p.rectangle((117, 12+i*10, 119+w, 14+i*10), '#ffa044')
    mask = letters('外卖篇', 3, 37)
    patch.paste('#a92a3c', (8, 10, mask.width+8, mask.height+10), mask)
    patch.paste('#fffadf', (8, 8, mask.width+8, mask.height+8), mask)
    # 旋转前先加密网格，避免斜着的横笔在大屏上出现缺口。
    patch = patch.resize((286, 120), Image.Resampling.NEAREST)
    logo.alpha_composite(patch.rotate(6, expand=True, resample=Image.Resampling.NEAREST), (402, 32))


headline('程序员', 14, 8, 5, 65, ['#ffffff', '#fff8df', '#ffe3b2', '#d27343'])
headline('再就业指南', 10, 84, 5, 66, ['#fff8b2', '#ffde53', '#ffb127', '#db5429'])
logo = logo.resize((700, 370), Image.Resampling.NEAREST)
tag()
logo.crop(logo.getbbox()).save(ROOT / 'assets/logo.png')
