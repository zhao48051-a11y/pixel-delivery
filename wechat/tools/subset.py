"""从原作者的开源字库裁出小游戏用字，保留许可并重命名为本游戏子集。"""
from pathlib import Path
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.ttLib import newTable
import sys

base = Path(__file__).resolve().parents[1]
# 仅在扩展字库时需要上游字体；常规构建直接使用随包发布的子集。
options = subset.Options()
options.name_IDs = ['*']
font = subset.load_font(sys.argv[1], options)
selection = subset.Subsetter(options=options)
selection.populate(text=''.join(p.read_text(encoding='utf-8') for p in (base/'game').rglob('*.js')))
selection.subset(font)
for entry in font['name'].names:
    if entry.nameID in (1, 3, 4, 6, 16):
        entry.string = 'PixelWanDelivery'.encode(entry.getEncoding())

# 微信 Android 和 iOS 使用同一份 TrueType 文件，像素轮廓按原始尺寸保留。
glyphs = font.getGlyphSet()
glyf = newTable('glyf')
glyf.glyphs = {}
glyf.setGlyphOrder(font.getGlyphOrder())
for name in font.getGlyphOrder():
    pen = TTGlyphPen(None)
    glyphs[name].draw(Cu2QuPen(pen, 0.5, reverse_direction=True))
    glyf[name] = pen.glyph()
del font['CFF ']
font['glyf'] = glyf
font['loca'] = newTable('loca')
font.sfntVersion = '\000\001\000\000'
font.flavor = None
font.recalcBBoxes = True
font['post'].formatType = 3.0
maxp = font['maxp']
maxp.tableVersion = 0x00010000
maxp.maxZones = 1
for key in ('TwilightPoints', 'Storage', 'FunctionDefs', 'InstructionDefs', 'StackElements', 'SizeOfInstructions'):
    setattr(maxp, 'max'+key, 0)
font.save(base/'game/assets/pixel.ttf')
