"""序章街景：主角从像素科技的玻璃门走到海湾车行，抱箱动作另存为透明三帧图。"""
from io import BytesIO
from pathlib import Path
from random import Random

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

import draw_rider

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets'
INK, SHADOW, COLD = '#141931', '#22213f', '#414670'
GLOW, LEMON, ORANGE = '#fff6ae', '#ffd269', '#ff8d4b'
PINK, WINE = '#de776d', '#70364d'
rng = Random(297)
# 从标题插画截取同一个海湾的街道视角，远处的桥、落日和高楼与开始页相接。
scene = Image.open(OUT / 'sky.png').convert('RGB').crop((80, 57, 560, 327))
draw = ImageDraw.Draw(scene)
box, line, poly, oval = draw.rectangle, draw.line, draw.polygon, draw.ellipse


def sign_font():
    """保留原有十二像素中文方块字，避免操作系统替换字形。"""
    font = TTFont(ROOT.parent / 'pixel-build/src/art/fusion-pixel.woff2')
    stream = BytesIO()
    font.flavor = None
    font.save(stream)
    stream.seek(0)
    return ImageFont.truetype(stream, 12)


def lettering(text, x, y, color, shadow):
    """从每个字的左上角排版，放大两倍并向下投一层暗边。"""
    font = sign_font()
    for index, char in enumerate(text):
        mask = Image.new('L', (16, 16))
        ImageDraw.Draw(mask).text((2, 1), char, font=font, fill=255)
        mask = mask.crop(mask.getbbox())
        mask = mask.resize((mask.width * 2, mask.height * 2), Image.Resampling.NEAREST)
        u, v = x + index * 26 + (24-mask.width)//2, y + (24-mask.height)//2
        region = (u, v, u + mask.width, v + mask.height)
        scene.paste(shadow, (u, v+2, u+mask.width, v+mask.height+2), mask)
        scene.paste(color, region, mask)


def street():
    """路砖的透视缝、向街心拖长的金色倒影和近景的排水盖。"""
    box((0, 183, 479, 225), '#685576')
    box((0, 185, 479, 216), '#967385')
    # 路口和车行的两片阳光。
    poly([(174, 182), (320, 182), (375, 216), (126, 216)], '#ea9579')
    poly([(198, 182), (278, 182), (303, 216), (170, 216)], '#ffbb76')
    poly([(325, 183), (450, 183), (479, 216), (352, 216)], '#db815f')
    for n in range(-7, 8):
        x = 241 + n * 36
        line((x, 184, x+n*7, 216), '#945e70')
    for y in (185, 194, 206, 217):
        line((0, y, 479, y), '#735270')
        line((0, y+1, 479, y+1), '#b88c93')
        line((126, y+1, 347, y+1), '#ffd380')
    for _ in range(110):
        x, y = rng.randint(0, 479), rng.randint(185, 216)
        line((x, y, x+rng.randint(1, 9), y), rng.choice(
            ['#ffc97b', '#de895e', '#ffec98'] if 168 < x < 311 else ['#ad7982', '#6d536a']))
    # 路沿石以下保留低对比度，方便叠加操作提示。
    for x in range(-20, 480, 47):
        box((x, 219, x+44, 223), '#67536c')
        line((x, 219, x+44, 219), '#a47c83')
    box((0, 225, 479, 269), '#302c4b')
    box((0, 225, 479, 228), INK)
    for _ in range(130):
        x, y = rng.randint(0, 479), rng.randint(230, 269)
        line((x, y, x+rng.randint(2, 24), y), rng.choice(['#242540', '#403755', '#473750']))
    for x in (50, 403):
        poly([(x, 227), (x+34, 227), (x+32, 233), (x-6, 233)], INK)
        for v in range(x+2, x+34, 4):
            line((v, 228, v-3, 232), COLD)
    for x in range(-35, 480, 141):
        poly([(x, 249), (x+74, 249), (x+72, 253), (x-5, 253)], '#927482')
        line((x, 249, x+74, 249), '#c99383')


def planter(x, y, w):
    """街角方形花盆和重叠的观叶植物，靠光处衬一层金边。"""
    oval((x-6, y-3, x+w+3, y+2), '#47364e')
    for _ in range(24):
        u, v = x+rng.randint(1, w-1), y-rng.randint(12, 25)
        a = u+rng.randint(-9, 9)
        poly([(u, y-7), (a-3, v+4), (a, v), (a+3, v+5)], rng.choice(
            ['#1e3445', '#2b4948', '#36665a', '#478062']))
        line((a, v, a+2, v+4), '#b59857')
    poly([(x, y-11), (x+w, y-11), (x+w-2, y), (x+2, y)], '#80435a', INK)
    box((x, y-11, x+w, y-9), '#f28c55')
    line((x+2, y-8, x+3, y-1), PINK)


def corporate():
    """写字楼用冷色玻璃和金属框，门内留出一条暗走廊，强调从室内走出来的方向。"""
    box((0, 0, 163, 187), INK)
    # 上层玻璃幕墙以日落色阶反射西侧天空。
    for y, bottom, tone in [(0, 16, '#3c486b'), (17, 38, '#545483'), (39, 55, '#966389'), (56, 71, '#c17b86')]:
        box((0, y, 160, bottom), tone)
        line((0, bottom, 160, bottom), '#8a718a')
    for x in range(0, 160, 12):
        top = rng.randint(42, 65)
        box((x, top, x+10, 70), '#514769')
        line((x, top, x+10, top), '#d48872')
        for v in range(top+3, 69, 5):
            box((x+2, v, x+5, v+1), '#9f6382')
    for x in (-24, 4, 62, 88):
        poly([(x, 67), (x+11, 67), (x+64, 0), (x+54, 0)], '#926f97')
        line((x+16, 67, x+69, 0), '#bd869b')
    for y in (7, 49):
        box((0, y, 160, y+12), '#2d3050')
        box((0, y, 160, y+4), '#161d36')
        line((0, y+5, 160, y+5), '#605985')
        for x in (7, 67, 128):
            box((x, y+8, x+23, y+9), '#f8a673')
    for x in (6, 43, 80, 117, 153):
        box((x, 0, x+6, 71), '#20243f')
        line((x+6, 0, x+6, 70), '#827599')
    # 悬挑檐与标识，字面加淡蓝白高光。
    box((0, 66, 171, 109), INK)
    box((0, 67, 170, 68), '#a790a8')
    box((0, 70, 169, 99), '#232e4c')
    box((0, 100, 169, 103), '#667291')
    line((0, 104, 170, 104), '#b7acb6')
    line((169, 67, 169, 104), '#f9a764', 2)
    for x in [18, 75, 132]:
        box((x, 106, x+15, 107), GLOW)
    # 标志由三块折叠方形构成。
    for x, y, tone in [(15, 80, '#559fce'), (24, 86, '#62ceed'), (24, 75, '#ffcb7a')]:
        box((x, y, x+8, y+8), tone)
        line((x, y, x+8, y), '#c0f2ed')
    lettering('像素科技', 45, 72, '#ddf8fc', '#384874')
    # 左侧通高玻璃与前台，门中间是后退的透视灯带。
    box((0, 110, 157, 181), '#273550')
    box((0, 112, 157, 123), '#465879')
    box((0, 163, 157, 181), '#535c83')
    for x in (6, 30, 139):
        box((x, 129, x+13, 159), '#3c5375')
        line((x+2, 131, x+2, 159), '#6680a1')
        box((x+2, 135, x+8, 136), '#ffa561')
    box((0, 154, 46, 171), '#384266')
    box((0, 154, 46, 156), '#a08ba1')
    for x in (1, 29, 116):
        poly([(x, 169), (x+6, 169), (x+33, 111), (x+28, 111)], '#6d7091')
    box((58, 110, 138, 182), INK)
    poly([(62, 111), (135, 111), (115, 139), (82, 139)], '#3c425d')
    for x, y in [(75, 114), (81, 122), (87, 128), (91, 133)]:
        box((x, y, 198-x, y+1), '#ffa36e')
        line((x+2, y, 196-x, y), GLOW)
    poly([(64, 179), (80, 161), (117, 161), (134, 179)], '#605c75')
    for x in (22, 48, 61, 76, 121, 136, 155):
        box((x, 110, x+3, 181), '#141d35')
        line((x+3, 111, x+3, 181), '#8d88a2')
    for x in (65, 125):
        box((x, 112, x+10, 178), '#334369')
        box((x, 139, x+10, 141), '#f6b878')
        line((x+4, 144, x+4, 151), '#c4b4b5')
    # 门前两级台阶与读卡器。
    for x,y in [(44,181),(39,185)]:
        box((x, y, 199-x, y+4), '#413d60')
        box((x, y, 199-x, y+1), '#8b8299')
        line((x+3, y, 197-x, y), '#c49891')
    box((142, 136, 151, 154), INK)
    box((144, 138, 149, 142), '#70c4cf')
    box((146, 150, 148, 150), '#8df38f')
    box((161, 0, 163, 181), '#df7a67')
    line((163, 0, 163, 181), LEMON)
    planter(7, 188, 25)
    planter(152, 191, 24)

def rental():
    """车行用暖黄色灯箱、条纹雨棚与修车工具呼应标题页的电动车。"""
    # 天台空调、护栏和街角墙体。
    box((332, 0, 479, 185), '#4c3655')
    for x in range(343, 480, 37):
        box((x, 0, x+30, 45), '#2e294d')
        for v in (8, 31):
            box((x+2, v, x+27, v+12), '#43375f')
            box((x+2, v, x+14, v+11), '#db7868')
            box((x+2, v+1, x+14, v+4), '#ffc470')
            box((x+1, v+11, x+28, v+13), '#272441')
            line((x+3, v+8, x+28, v+8), '#7e5372')
    line((332, 0, 332, 49), LEMON, 2)
    box((315, 52, 479, 185), INK)
    for x in (326, 374, 422):
        box((x, 34, x+45, 52), '#2b2642')
        box((x+1, 35, x+43, 50), '#79617a')
        box((x+3, 36, x+40, 50), '#aa7883')
        for i in range(5):
            line((x+21, 39+i*2, x+39, 39+i*2), '#704860')
        oval((x+5, 36, x+18, 49), '#623d5a', INK)
        oval((x+9, 40, x+14, 45), '#cf8d79')
        line((x+1, 35, x+43, 35), '#ffbf7e')
    box((311, 51, 479, 54), '#48283f')
    box((310, 51, 479, 51), '#ffcb8c')
    # 整条黄色灯箱，左侧是闪电图案。
    box((310, 54, 479, 93), INK)
    box((312, 56, 479, 91), '#ce5036')
    box((314, 57, 479, 87), '#ffb632')
    box((315, 58, 479, 84), '#ffcf46')
    box((315, 58, 479, 60), '#ffe984')
    oval((321, 60, 347, 85), '#ec5231', '#fff99c')
    poly([(336, 62), (326, 75), (333, 75), (331, 84), (342, 70), (336, 70)], GLOW)
    lettering('电动车行', 357, 60, '#382443', '#ff9830')
    # 店内过道、暖灯、工具架和悬挂的头盔。
    box((319, 95, 479, 183), '#88394a')
    box((324, 104, 476, 180), '#f18540')
    box((324, 110, 476, 117), '#ffe48c')
    box((334, 113, 379, 182), WINE)
    box((337, 116, 376, 179), '#b95844')
    box((340, 118, 373, 176), '#f5954a')
    for yy in (120, 132, 144, 156):
        box((342, yy, 372, yy+9), '#b85644')
        box((344, yy+8, 372, yy+9), '#834153')
        for x in (347, 359):
            oval((x, yy+1, x+8, yy+7), rng.choice([LEMON, ORANGE, '#635373', '#fae59e']))
            box((x+5, yy+5, x+8, yy+7), '#9b4746')
    for x in (325, 379, 470):
        box((x, 105, x+5, 183), WINE)
        box((x+1, 106, x+2, 180), '#ffb456')
    box((388, 122, 466, 175), '#c9583f', WINE)
    for y in range(125, 159, 5):
        for x in range(391, 464, 5):
            draw.point((x,y), WINE)
    for x in (397, 421, 445):
        oval((x-8, 127, x+8, 143), '#45324d', INK, 2)
        oval((x-4, 131, x+4, 139), '#c75842')
        line((x+11, 126, x+11, 139), '#744153', 2)
        box((x+9, 128, x+14, 129), '#532d42')
    for x in (350, 407, 449):
        line((x, 104, x, 115), INK)
        poly([(x, 110), (x+8, 116), (x-8, 116)], WINE)
        box((x-7, 117, x+7, 118), LEMON)
        box((x-5, 118, x+5, 119), GLOW)
    # 雨棚向左展开，交替深红和橙白两色。
    for n in range(11):
        x = 313 + n*16
        poly([(x, 91), (x+16, 91), (x+13, 103), (x-3, 103)],
             '#ff7840' if n%2 == 0 else '#ffe090')
        box((x-3, 104, x+12, 109), '#c43733' if n%2 == 0 else '#efaa61')
        line((x-3, 110, x+12, 110), WINE)
        line((x-3, 103, x+12, 103), '#ffef9a')
    box((316, 180, 479, 184), '#633250')
    box((316, 180, 479, 181), '#ffe07e')
    poly([(336,182), (376,182), (385,187), (332,187)], '#ffba69')
    box((339, 183, 376, 186), '#c4553e')
    # 招租灯牌，沿街一侧有常亮导向箭头。
    box((309, 78, 313, 80), INK)
    box((289, 74, 310, 123), INK)
    box((291, 76, 308, 121), '#d64238')
    line((291, 76, 307, 76), LEMON)
    for y, text in [(78, '租'), (93, '车')]:
        draw.text((294, y), text, fill=GLOW, font=sign_font())
    poly([(293,113),(300,113),(300,109),(306,115),(300,120),(300,116),(293,116)], GLOW)
    # 同一辆黄色电动车，暂时没有骑手，保持外卖箱中的代码符号。
    draw_rider.chassis()
    vehicle = draw_rider.canvas.resize((88, 78), Image.Resampling.NEAREST)
    oval((376, 189, 470, 198), '#67374c')
    scene.paste(vehicle, (375, 118), vehicle)
    for x in (328, 475):
        box((x-2, 174, x+2, 190), INK)
        box((x-1, 174, x+1, 181), '#ff9c39')
        box((x-1, 176, x+1, 178), GLOW)


def waterfront():
    """街灯、指向车行的路牌和三两海鸟勾出前后纵深。"""
    for y, depth in [(9, 21), (13, 15), (22, 24)]:
        for x in range(155, 335):
            t = (x-155)/180
            v = y + round(depth*(4*t*(1-t)) + 11*t)
            draw.point((x, v), '#46304b')
    for x, y in [(232, 57), (223, 52), (210, 61)]:
        line([(x-3, y-1), (x-1, y-1), (x, y+1), (x+1, y-1), (x+3, y-1)], '#84475d')
    box((186, 88, 189, 185), INK)
    box((187, 90, 187, 184), '#714058')
    line([(188, 98), (188, 85), (194, 80), (213, 80)], INK, 3)
    line([(190, 89), (195, 83), (213, 83)], ORANGE)
    box((200, 79, 219, 84), '#423653', INK)
    box((201, 84, 218, 85), LEMON)
    box((203, 85, 215, 86), GLOW)
    box((184, 169, 191, 185), '#353452', INK)
    box((185, 171, 190, 172), PINK)
    box((180, 111, 195, 129), '#353555', INK)
    box((182, 113, 193, 127), '#e46648')
    poly([(184,119),(188,119),(188,116),(192,120),(188,124),(188,121),(184,121)], GLOW)

def employee(frame):
    """绘制一帧抱纸箱的员工；0 为站立，1、2 为左右脚轮流向前。三帧共用地面线。"""
    sprite = Image.new('RGBA', (68, 83))
    artist = ImageDraw.Draw(sprite)
    shape, path = artist.polygon, artist.line
    artist.ellipse((6, 78, 61, 82), '#24193583')
    # 牛仔裤的两条腿位于卫衣下方，后腿略暗，脚底固定在同一条线上。
    def leg(hip, ankle, front):
        """连接胯、膝和脚踝，红色运动鞋的白鞋底始终落地。"""
        knee = (hip+ankle)//2 + 2
        path([(hip,55),(knee,66),(ankle,76)], INK, 12)
        path([(hip,55),(knee,66),(ankle,76)], '#40547c' if front else '#273353', 8)
        path([(hip+2,60),(knee+2,66),(ankle+3,73)], '#667b9a' if front else COLD, 2)
        shape([(ankle-5,74),(ankle+4,74),(ankle+7,76),(ankle+12,78),
               (ankle+12,81),(ankle-5,81)], INK)
        shape([(ankle-4,75),(ankle+3,75),(ankle+10,78),(ankle-4,78)], '#d74031' if front else '#963442')
        path((ankle-3,79,ankle+10,79), '#fff4d1', 2)
        path((ankle+2,75,ankle+4,77), '#ffd099')
    leg(32, [34, 13, 42][frame], False)
    leg(24, [22, 41, 11][frame], True)
    # 迈步时，纸箱与上身一起轻微起伏。
    body = Image.new('RGBA', (68, 83))
    b = ImageDraw.Draw(body)
    rect, shape, path = b.rectangle, b.polygon, b.line
    skin, half = '#ffba78', '#de765b'
    rect((22, 29, 33, 40), half, INK)
    shape([(14,37),(23,33),(34,36),(42,43),(39,60),(13,60),(12,53)], '#344a74', INK, 2)
    shape([(12,39),(14,35),(20,33),(31,35),(37,40),(29,41),(18,40),(14,44)], '#546d99', INK)
    path([(14,36),(21,34),(30,36),(35,39)], '#ffa266')
    rect((15,56,37,58), '#243150')
    path((16,56,37,56), '#6278a2')
    # 保持工位上的发型、方框眼镜和被夕阳照亮的耳朵。
    shape([(16,12),(38,10),(43,17),(43,25),(46,27),(43,29),(40,34),
           (32,35),(21,29)], skin, INK, 2)
    shape([(20,19),(34,15),(31,26),(37,32),(31,33),(20,27)], half)
    shape([(11,24),(7,19),(11,19),(6,14),(10,15),(6,8),(13,10),
           (12,5),(16,7),(15,3),(23,5),(27,3),(24,0),(31,2),(36,6),
           (42,5),(39,8),(44,8),(42,10),(46,14),(43,14),(45,18),
           (39,15),(38,12),(37,16),(34,14),(32,19),(28,23),(28,28),
           (24,26),(23,31),(19,34),(18,32),(14,34),(14,30),(11,31),
           (11,28),(8,27),(10,26),(8,24)], INK)
    shape([(10,12),(15,14),(14,8),(20,11),(19,6),(24,8),(28,5),
           (32,8),(38,10),(42,14),(36,11),(29,9),(31,12),(22,10),
           (23,14),(20,13),(17,17),(13,16)], '#36314e')
    path([(27,1),(31,3),(35,6),(40,5)], '#c35c4d')
    path([(42,11),(45,14),(43,14),(44,16)], LEMON)
    path([(12,20),(16,23),(16,22),(18,25)], '#433956')
    rect((32, 18, 44, 27), INK)
    rect((34, 20, 42, 25), '#f9bc79')
    rect((34, 20, 42, 21), '#75aabd')
    path((35,22,38,20), GLOW)
    rect((38, 21, 40, 24), INK)
    rect((39, 21, 39, 21), '#f9fffc')
    path((34,16,40,17), '#703347')
    path((26,19,32,21), INK, 2)
    path((26,19,32,20), '#506c8b')
    b.ellipse((20,19,27,27), half, INK)
    path([(22,22),(24,21),(26,23)], skin)
    path((41,30,39,30), '#a44b46')
    path((43,27,44,27), GLOW)
    # 纸箱里只露出文件夹、一只杯子和一盆从工位带走的小仙人掌。
    rect((38,36,63,43), '#9d4f3c', INK)
    rect((39,36,62,37), '#fbbb69')
    shape([(39,39),(37,31),(43,29),(47,39)], '#42638a', INK)
    path((39,32,43,31), '#b3cbd0')
    shape([(43,40),(42,33),(51,31),(53,39)], '#fff1c2', INK)
    path((45,35,49,34), '#c89b76')
    path((45,37,50,36), '#c89b76')
    b.rounded_rectangle((54,26,59,39), 2, '#418a5c', INK)
    path([(55,34),(52,33),(52,30)], INK, 3)
    path([(55,34),(52,33),(52,30)], '#5a9f5b')
    path([(58,33),(61,32),(61,29)], INK, 3)
    path([(58,33),(61,32),(61,29)], '#7db961')
    rect((57,27,57,34), '#a2c566')
    rect((55,25,58,27), '#ff6d4d', '#992e3a')
    rect((53,36,60,39), '#e67539', INK)
    rect((35,39,64,57), INK)
    rect((36,40,63,55), '#d8864d')
    rect((38,41,57,55), '#f9b55d')
    rect((58,40,58,55), '#ac583e')
    rect((45,40,49,54), '#ffdc8a')
    rect((35,39,64,40), '#fbca74')
    path((35,41,63,41), '#a45739')
    rect((51,44,55,47), '#fff1c0')
    path((52,45,54,45), '#a75b41')
    # 左臂从肩部贴身向前，托住纸箱底部，手腕必须从袖口中央伸出。
    shape([(18,40),(24,39),(28,42),(30,51),(40,52),(40,59),(25,59),
           (21,56),(17,47)], '#405981', INK, 2)
    path([(20,42),(24,41),(27,44),(29,52),(37,53)], '#7e9bb6')
    path([(22,52),(26,57),(35,57)], '#243154', 2)
    shape([(37,52),(43,52),(45,50),(48,50),(48,52),(52,52),(52,56),
           (47,58),(38,58)], skin, INK)
    path((42,57,48,57), half)
    path((47,54,51,54), '#e08252')
    rect((35,51,40,59), '#26395e', INK)
    path((37,52,37,58), '#637fa6')
    sprite.alpha_composite(body, (0, 1 if frame == 2 else 0))
    return sprite


if __name__ == '__main__':
    # 天空和海湾之后，依次放入人行道、沿街建筑和街灯。
    street()
    corporate()
    rental()
    waterfront()
    scene.save(OUT / 'street.png')
    strip = Image.new('RGBA', (68*3, 83))
    for frame in range(3):
        strip.alpha_composite(employee(frame), (68*frame, 0))
    strip.save(OUT / 'walk.png')
