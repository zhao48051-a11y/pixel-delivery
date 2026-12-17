"""像素湾街道角色图集。各角色按右、下、左、上排列，坐标为各自 48 像素格内的原生像素。"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

# 服装和亮部沿用标题页骑手的配色；所有角色共用深蓝色轮廓。
ink, dark, gray, steel = "#141c37", "#243050", "#454e70", "#7689a7"
silver, frost, white = "#a3bacb", "#dbedf2", "#fffbd9"
rust, orange, gold, yellow, bright = "#ab4733", "#eb7323", "#ffb11e", "#ffda34", "#ffed6c"
red, cherry, coral = "#ec3e28", "#a71f37", "#ff7757"
skin, cheek, blush = "#ffc685", "#e68158", "#ab4a42"
navy, denim, seam = "#1e3153", "#334e78", "#6383ad"

SIZE = 48
sheet = Image.new("RGBA", (SIZE * 4, SIZE * 6))


def blank():
    """切换到一格新的透明画布，不把车辆投影烘焙进角色本体。"""
    global tile, draw
    tile = Image.new("RGBA", (SIZE, SIZE))
    draw = ImageDraw.Draw(tile)


def box(color, x, y, u, v, r=0):
    """填充矩形；圆角半径按像素给出，默认直角。"""
    draw.rounded_rectangle((x, y, u, v), radius=r, fill=color)


def poly(color, *points):
    """连接顶点，在像素边界内填色。"""
    draw.polygon(points, fill=color)


def line(color, *points, w=1):
    """按原生步长画折线，表现布料、灯带与车架。"""
    draw.line(points, fill=color, width=w)


def disc(color, x, y, r):
    """画实心圆，用于轮胎、轮毂和头盔的铆钉。"""
    draw.ellipse((x-r, y-r, x+r, y+r), fill=color)


def cargo(x, y):
    """绘制带程序符号的保温箱。左上角定位，箱体宽 14、高 13。"""
    box(ink, x, y, x+13, y+12, 2)
    box(rust, x+1, y+2, x+12, y+11)
    box(gold, x+1, y+1, x+11, y+10)
    box(yellow, x+1, y+3, x+11, y+9)
    line(white, (x+2, y+1), (x+10, y+1))
    line(ink, (x+1, y+3), (x+12, y+3))
    line(ink, (x+4, y+5), (x+2, y+7), (x+4, y+9))
    line(ink, (x+7, y+5), (x+5, y+9))
    line(ink, (x+9, y+5), (x+11, y+7), (x+9, y+9))
    line(orange, (x+2, y+10), (x+11, y+10))
    line(coral, (x+12, y+5), (x+12, y+8))


def wheel(x, bicycle):
    """轮胎下缘统一在第 42 行。单车露出辐条，电动车使用封闭的轮毂。"""
    if bicycle:
        draw.ellipse((x-7, 28, x+7, 42), outline=ink, width=2)
        draw.ellipse((x-6, 29, x+6, 41), outline=gray)
        for u, v in [(0, 5), (5, 0), (4, 4), (-4, 4)]:
            line(silver, (x-u, 35-v), (x+u, 35+v))
        disc(ink, x, 35, 2)
    else:
        disc(ink, x, 36, 6)
        disc(dark, x, 36, 5)
        disc(steel, x, 36, 4)
        disc(ink, x, 36, 3)
        disc(gray, x, 36, 2)
        disc(frost, x, 36, 1)
        line(white, (x-3, 34), (x-2, 33), (x, 32))


def side_bike(bicycle):
    """向左的两轮车：单车用三角车架，踏板车有挡泥板和大灯。"""
    wheel(11, bicycle)
    wheel(36, bicycle)
    if bicycle:
        # 前叉和车架三角，中轴上的曲柄与鞋底相接。
        for pts in [[(11, 35), (16, 24), (14, 21), (10, 21)],
                    [(15, 27), (24, 36), (36, 35), (28, 26), (15, 27)],
                    [(24, 36), (29, 25)]]:
            line(ink, *pts, w=3)
            line(gold, *pts)
        line(ink, (29, 26), (36, 24), (36, 27), (40, 27))
        disc(ink, 24, 36, 3)
        disc(steel, 24, 36, 2)
        line(ink, (24, 36), (21, 40), (17, 40), w=2)
        box(ink, 25, 23, 31, 25, 1)
        box(ink, 9, 20, 14, 22, 1)
        return
    # 先画底盘、后挡泥板和后座，再画前部大灯。
    poly(ink, (10, 24), (17, 24), (20, 32), (23, 32), (28, 25),
         (39, 25), (43, 29), (42, 34), (35, 34), (31, 38), (17, 38))
    poly(rust, (12, 26), (16, 25), (19, 34), (25, 34),
         (29, 27), (39, 27), (42, 30), (41, 33), (32, 33), (30, 37), (18, 37))
    poly(gold, (28, 28), (39, 27), (41, 31), (33, 32), (28, 36), (19, 36))
    poly(yellow, (30, 28), (39, 28), (40, 30), (33, 30), (27, 34))
    line(white, (29, 28), (38, 28))
    line(red, (41, 30), (41, 32))
    box(ink, 25, 24, 42, 27, 1)
    line(gray, (29, 25), (41, 25))
    line(ink, (28, 35), (35, 36), w=3)
    line(steel, (29, 35), (35, 36))
    poly(ink, (4, 33), (5, 30), (9, 28), (15, 28), (18, 32), (13, 31), (9, 31))
    line(yellow, (5, 32), (9, 29), (14, 29), (16, 30))
    line(white, (8, 30), (12, 29))
    line(gold, (12, 24), (15, 28), (18, 35), w=2)
    line(ink, (12, 18), (15, 23), (11, 23), w=2)
    box(ink, 8, 16, 13, 19, 1)
    line(steel, (9, 17), (11, 17))
    box(ink, 5, 20, 16, 26, 2)
    box(gold, 7, 21, 14, 25, 1)
    box(orange, 10, 24, 14, 25)
    disc(ink, 7, 23, 3)
    disc(white, 7, 23, 2)
    line(yellow, (11, 21), (14, 21))

def side_rider(bicycle):
    """同一名骑手换乘两种车：脚尖分别落在踏板和脚蹬，头盔和箱体保持可辨识。"""
    side_bike(bicycle)
    cargo(30, 13)
    # 车座上方的裤腿和红色帆布鞋。
    sole = 40 if bicycle else 36
    poly(ink, (22, 23), (31, 23), (29, 28), (24, 31),
         (23, sole-2), (19, sole-2), (17, 28))
    poly(denim, (23, 24), (29, 24), (28, 27), (22, 30),
         (22, sole-3), (20, sole-3), (18, 28))
    line(seam, (19, 29), (19, 27), (25, 25))
    line(dark, (23, 28), (21, 29), (22, sole-3))
    poly(ink, (16, sole), (17, sole-2), (20, sole-4), (23, sole-4),
         (24, sole), (23, sole+1), (16, sole+1))
    line(white, (17, sole), (23, sole))
    line(red, (18, sole-1), (21, sole-3), (22, sole-2), (22, sole-1))
    # 外套衣肘压住车把，脖子后是风中展开的红领巾。
    poly(ink, (20, 14), (26, 14), (30, 21), (31, 26), (21, 26), (18, 21))
    poly(orange, (21, 16), (25, 15), (29, 20), (29, 24), (22, 25))
    line(yellow, (27, 20), (28, 23), (26, 23))
    poly(ink, (16, 21), (20, 21), (23, 17), (27, 20), (23, 24), (15, 24))
    poly(yellow, (17, 22), (21, 22), (23, 18), (25, 20), (22, 23), (17, 23))
    line(orange, (22, 23), (24, 21))
    box(ink, 13, 21, 17, 24, 1)
    line(gray, (14, 22), (16, 22))
    poly(ink, (18, 14), (27, 13), (34, 8), (37, 8), (40, 9), (44, 9),
         (43, 11), (42, 12), (34, 11), (25, 18), (20, 17))
    line(cherry, (19, 15), (24, 17), (34, 10), (41, 11), w=2)
    line(red, (20, 15), (24, 16), (34, 9), (42, 10))
    line(coral, (31, 11), (34, 9), (37, 9))
    # 镜框下留两行脸颊和下巴，避免侧面看成只剩一顶帽子。
    box(ink, 14, 9, 24, 15, 2)
    line(red, (20, 16), (24, 16))
    box(skin, 15, 10, 21, 14, 1)
    box(ink, 14, 9, 21, 12)
    box(white, 15, 10, 19, 11)
    box(ink, 17, 10, 17, 11)
    line(cheek, (18, 14), (20, 14))
    line(white, (15, 13), (17, 13))
    box(cheek, 22, 11, 23, 13)
    line(denim, (25, 13), (26, 12))
    # 护目帽檐朝前，双条纹从头顶斜向脑后。
    poly(ink, (11, 10), (16, 6), (19, 4), (25, 4), (29, 7),
         (30, 11), (27, 14), (24, 14), (23, 10))
    poly(gold, (13, 9), (19, 5), (25, 5), (28, 7), (29, 11),
         (27, 13), (25, 13), (23, 9))
    poly(yellow, (16, 8), (20, 5), (23, 5), (27, 8), (27, 10), (23, 9))
    line(white, (16, 8), (19, 6), (22, 6))
    line(rust, (24, 5), (27, 7), (29, 10))
    line(ink, (23, 5), (26, 8), (27, 11))
    line(white, (12, 9), (19, 9))
    disc(ink, 25, 11, 1)
    box(steel, 25, 11, 25, 11)


def upright_rider(bicycle, away):
    """沿道路纵向行驶。朝上展示箱体和尾灯，朝下展示眼镜、手套与车灯。"""
    # 轮胎和踏脚位置区分自行车与踏板车。
    half = 1 if bicycle else 3
    box(ink, 24-half, 31, 24+half, 43, half)
    line(gray, (24-half+1, 36), (24-half+1, 41))
    if not bicycle:
        box(dark, 18, 27, 30, 35, 2)
        box(orange, 19, 27, 29, 33, 2)
    for sign in (-1, 1):
        x = 24+sign*7
        foot = 37 if bicycle and sign == 1 else 32
        box(ink, x-2, 22, x+2, foot, 1)
        box(denim, x-1, 23, x+1, foot-2)
        line(seam, (x-1, 24), (x-1, 27))
        box(ink, x-3, foot-2, x+2, foot+1, 1)
        box(red, x-2, foot-1, x+1, foot)
        line(white, (x-2, foot), (x+1, foot))
        if bicycle:
            line(ink, (x, foot+1), (24, 31), w=2)
    # 肩膀和黄色袖子向外张开，远看也能识别方向。
    box(ink, 16, 13, 32, 26, 3)
    box(orange, 17, 14, 31, 25, 3)
    for sign in (-1, 1):
        x = 24+sign*9
        y = 17 if away else 23
        line(ink, (24+sign*5, 17), (x, 20), (x, y), w=6)
        line(yellow, (24+sign*5, 17), (x, 20), (x, y), w=3)
        box(ink, x-2, y-1, x+2, y+2, 1)
        line(gray, (x-1, y), (x+1, y))
        if not bicycle:
            line(ink, (x, y), (x+sign*3, y-5))
            box(ink, x+sign*3-2, y-6, x+sign*3+2, y-3, 1)
            line(steel, (x+sign*3-1, y-5), (x+sign*3+1, y-5))
    poly(ink, (18, 14), (30, 14), (36, 19), (32, 19), (29, 17), (22, 19), (18, 17))
    line(cherry, (19, 16), (24, 18), (29, 16), (34, 18), w=2)
    line(red, (19, 15), (24, 17), (29, 15), (34, 17))
    if away:
        # 后视头盔下缘露出深色短发。反光条与尾灯始终分开。
        box(ink, 17, 9, 31, 16, 4)
        box(ink, 15, 4, 33, 15, 5)
        box(gold, 16, 5, 32, 14, 4)
        box(yellow, 16, 5, 31, 12, 4)
        line(white, (18, 8), (20, 6), (22, 6))
        box(ink, 24, 5, 25, 14)
        line(rust, (23, 6), (23, 13))
        line(ink, (18, 12), (21, 12))
        line(ink, (28, 12), (30, 12))
        cargo(17, 18)
        box(ink, 18, 31, 30, 36, 1)
        box(red, 20, 32, 28, 33)
        line(coral, (20, 32), (25, 32))
        line(silver, (22, 35), (26, 35))
    else:
        # 正面先画脸和眼镜，再盖住帽檐与车把。
        box(ink, 16, 6, 32, 17, 4)
        box(skin, 18, 10, 30, 16, 3)
        line(cheek, (23, 15), (25, 15))
        box(ink, 16, 10, 32, 13)
        for x in [18, 25]:
            box(white, x, 11, x+5, 12)
            line(ink, (x+3, 11), (x+3, 12))
        box(ink, 15, 4, 33, 10, 4)
        box(gold, 16, 5, 32, 9, 3)
        box(yellow, 17, 5, 30, 8, 3)
        line(white, (18, 8), (20, 6), (22, 6))
        line(ink, (25, 5), (26, 8))
        box(ink, 15, 9, 33, 10)
        line(bright, (17, 9), (31, 9))
        line(ink, (15, 24), (33, 24), w=3)
        line(steel, (17, 23), (31, 23))
        if bicycle:
            box(ink, 22, 24, 26, 34, 1)
            line(gold, (24, 24), (24, 33))
            box(white, 23, 26, 25, 27)
        else:
            box(ink, 18, 22, 30, 35, 3)
            box(gold, 19, 23, 29, 34, 2)
            box(yellow, 19, 23, 28, 32, 2)
            box(ink, 20, 23, 28, 28, 2)
            box(white, 21, 24, 27, 27, 1)
            line(orange, (22, 30), (26, 30))
            box(ink, 20, 32, 28, 37, 2)
            box(gold, 21, 33, 27, 36, 2)
            line(white, (22, 33), (25, 33))

def car_colors(taxi):
    """出租车使用白车身配湖蓝色带，普通轿车使用珊瑚红渐层。"""
    if taxi:
        return "#eff8eb", "#b9d3db", "#278ec8", "#31598e", "#ffffff"
    return "#ff765c", "#f44843", "#cc2939", "#912040", "#ffca87"


def side_car(taxi):
    """侧向车流：车头朝左，车身上方露出挡风玻璃与车顶，外侧露出车轮。"""
    paint, body, trim, low, glint = car_colors(taxi)
    # 整体轮廓和轮眉。由车顶面积和前窗高光传达俯视角。
    box(ink, 4, 16, 43, 34, 4)
    poly(ink, (11, 17), (16, 12), (34, 12), (41, 17))
    box(low, 5, 17, 42, 33, 3)
    box(trim, 5, 17, 42, 30, 3)
    box(body, 5, 17, 42, 27, 3)
    box(paint, 5, 17, 42, 24, 3)
    poly(paint, (11, 18), (17, 13), (34, 13), (41, 18))
    line(glint, (6, 21), (7, 18), (12, 18))
    line(glint, (16, 15), (18, 13), (33, 13))
    # 车窗以中柱区分前后排。青蓝色斜线表现天空的反光。
    poly(ink, (10, 24), (16, 15), (36, 15), (40, 24), (39, 26), (11, 26))
    poly("#295078", (12, 23), (17, 16), (21, 16), (18, 23))
    poly("#6094ac", (12, 23), (17, 16), (18, 16), (14, 23))
    line("#9be6ed", (15, 20), (18, 16))
    poly("#427193", (34, 16), (35, 16), (39, 24), (36, 23))
    poly(paint, (16, 22), (20, 14), (33, 14), (36, 22))
    line(glint, (18, 21), (21, 15), (32, 15))
    line(body, (17, 22), (35, 22))
    poly("#5888a2", (13, 25), (18, 23), (25, 23), (25, 25))
    poly("#447699", (27, 23), (34, 23), (37, 25), (27, 25))
    line("#85bac5", (19, 23), (17, 25))
    line("#85bac5", (30, 23), (28, 25))
    line(low, (25, 27), (25, 32))
    line(glint, (22, 27), (24, 27))
    line(glint, (31, 27), (33, 27))
    box(ink, 10, 25, 14, 27, 1)
    line(paint, (11, 26), (13, 26))
    # 白头灯和红尾灯不随车漆变化，方便小屏辨别朝向。
    box(ink, 4, 24, 7, 28, 1)
    box(white, 5, 24, 6, 27)
    box(ink, 41, 24, 43, 29, 1)
    line(red, (42, 25), (42, 28))
    line(steel, (5, 31), (8, 31))
    line(ink, (19, 32), (29, 32))
    for x in (13, 35):
        disc(ink, x, 32, 4)
        disc(dark, x, 32, 3)
        disc(silver, x, 32, 2)
        disc(gray, x, 32, 1)
        line(white, (x-2, 32), (x, 30))
    if taxi:
        # 车顶灯和棋盘色带使出租车在夜间也容易认出。
        box(ink, 22, 15, 31, 20, 1)
        box(yellow, 23, 16, 30, 18)
        for x in (24, 26, 28):
            box(rust, x, 17, x, 18)
        for x in range(18, 31, 4):
            box(white, x, 28, x+1, 28)
            box(white, x+2, 29, x+3, 29)


def upright_car(taxi, away):
    """纵向车流。上行车身整体翻转后重新画车牌与车灯，车顶灯保持朝上。"""
    paint, body, trim, low, glint = car_colors(taxi)
    for x in (12, 32):
        box(ink, x, 9, x+3, 16, 1)
        box(ink, x, 32, x+3, 38, 1)
    box(ink, 13, 4, 34, 43, 5)
    box(low, 14, 5, 33, 42, 4)
    box(trim, 14, 5, 33, 40, 4)
    box(body, 15, 5, 32, 39, 4)
    box(paint, 16, 5, 31, 38, 3)
    # 玻璃和车顶错位留出较长的前挡风玻璃。
    box(ink, 15, 9, 32, 33, 3)
    box("#26456b", 16, 10, 31, 13, 2)
    line("#5c9bb6", (18, 10), (21, 10), (19, 12))
    for x in [16,31]:
        line("#67a0b4", (x, 15), (x, 19))
        line("#457294", (x, 21), (x, 26))
    poly("#315575", (16, 31), (18, 25), (29, 25), (31, 31))
    poly("#518aac", (17, 31), (19, 26), (27, 26), (23, 31))
    line("#96d6df", (19, 31), (23, 26), w=2)
    line("#b7edf0", (24, 31), (28, 26))
    box(body, 17, 13, 30, 25, 1)
    box(paint, 18, 13, 29, 24, 1)
    line(glint, (18, 23), (18, 14), (27, 14))
    line(glint, (17, 34), (28, 34))
    line(ink, (21, 39), (26, 39), w=2)
    for x in (10, 33):
        box(ink, x, 25, x+4, 28, 1)
        line(body, (x+1, 26), (x+3, 26))
    # 同一车身变换行车方向，轮廓之外保持透明。
    if away:
        tile.paste(ImageOps.flip(tile))
    top, rear = (8, 39) if away else (37, 6)
    for x in (16,28):
        box(ink, x-1, top-1, x+3, top+2, 1)
        box(white, x, top, x+2, top+1)
        box(cherry, x-1, rear-1, x+3, rear+2, 1)
        box(red, x, rear, x+2, rear+1)
        line(coral, (x, rear), (x+2, rear))
    box(frost, 21, rear, 26, rear+1)
    if taxi:
        y = 25 if away else 17
        box(ink, 19, y, 28, y+5, 1)
        box(yellow, 20, y+1, 27, y+3)
        for x in (21, 23, 25):
            line(rust, (x, y+2), (x, y+3))


def walker(side, away, girl):
    """街角路人：青绿外套的短发青年，或扎发、背小包的粉衣女孩。"""
    hair, lit = ("#622e45", "#aa5149") if girl else ("#26273f", "#465172")
    coat, shadow = ("#fc8c92", "#c04764") if girl else ("#55d4b4", "#267e8a")
    # 一只脚比另一只前伸一格，侧向时膝盖错开，避免两条腿重叠。
    box(ink, 20, 27, 23, 35, 1)
    box(ink, 25, 27, 28, 34, 1)
    for x, y in [(21, 34), (26, 33)]:
        box(skin if girl else denim, x, 29, x+1, y-2)
        box(ink, x-2 if side else x-1, y-1, x+2, y+1, 1)
        box(frost, x-1, y, x+1, y)
    box(ink, 19, 20, 29, 30, 2)
    box(shadow, 20, 21, 28, 28, 1)
    box(coat, 21, 21, 27, 27, 1)
    if girl:
        poly(ink, (21, 26), (26, 26), (29, 31), (18, 31))
        poly("#875590", (21, 27), (26, 27), (27, 30), (20, 30))
    if away:
        box(ink, 21, 22, 27, 28, 1)
        box(gold if girl else denim, 22, 23, 26, 27)
        line(white, (23, 24), (25, 24))
    elif side:
        box(ink, 26, 22, 30, 28, 1)
        box(gold if girl else denim, 27, 23, 29, 27)
        line(white, (27, 24), (28, 24))
        line(shadow, (24, 23), (22, 27), w=2)
        box(ink, 20, 26, 23, 29, 1)
        box(skin, 21, 27, 22, 28)
    else:
        line(white, (22, 22), (24, 24), (26, 22))
        for x in (18, 28):
            box(ink, x, 23, x+2, 29, 1)
            line(shadow, (x+1, 23), (x+1, 26))
            line(skin, (x+1, 27), (x+1, 28))
    # 发髻与碎刘海，正背面用脸部与发尾区分。
    if girl:
        disc(ink, 28, 14, 3)
        disc(hair, 28, 14, 2)
        line(yellow, (27, 13), (28, 13))
    box(ink, 18, 12, 29, 22, 4)
    box(hair, 19, 13, 28, 20, 3)
    line(lit, (20, 16), (22, 14), (26, 14))
    if away:
        line(lit, (21, 19), (24, 20), (26, 19))
    else:
        x = 19 if side else 20
        box(skin, x, 17, x+7, 21, 2)
        line(ink, (x+1, 18), (x+1, 19))
        if not side:
            line(ink, (x+6, 18), (x+6, 19))
        line(cheek, (x+3, 20), (x+4, 20))
        line(hair, (x+1, 16), (x+4, 18), (x+5, 16))
        if side:
            line(hair, (26, 16), (26, 19), w=2)
            box(cheek, 26, 19, 27, 20)


def build():
    """按游戏约定拼图。水平翻转侧面时，单独重绘箱体，避免代码符号被镜像。"""
    for row in range(6):
        for col in range(4):
            blank()
            side, away = col in (0, 2), col == 3
            if row < 2:
                if side:
                    side_rider(row == 1)
                else:
                    upright_rider(row == 1, away)
            elif row < 4:
                if side:
                    side_car(row == 3)
                else:
                    upright_car(row == 3, away)
            else:
                walker(side, away, row == 5)
            if col == 0:
                tile.paste(ImageOps.mirror(tile))
                if row < 2:
                    cargo(4, 13)
            sheet.paste(tile, (col*SIZE, row*SIZE))
    sheet.save(Path(__file__).resolve().parents[1] / "assets" / "traffic.png")


if __name__ == "__main__":
    build()
