"""出租屋六层像素画：基础夜景、软装、木桌、电竞椅、显示器、橘猫。"""
from pathlib import Path
from random import Random
from math import hypot, sin, pi

from PIL import Image, ImageDraw, ImageColor

# 每张图都是同一个取景框，上方是海湾夜色，下方是玩家每天收工后的小家。
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'room.png'
W, H = 320, 180
layers = [Image.new('RGBA', (W, H)) for _ in range(6)]
base = layers[0]
rng = Random(1207)
ink, indigo = '#15152f', '#252342'
gold, lemon, paper = '#ffb858', '#ffe68c', '#fff3c9'
blue, moon = '#81b6ef', '#d7f7ff'


def blend(a, b, ratio):
    """在暖光、月色之间逐级过渡，保留像素画的色带。"""
    k = round(max(0, min(1, ratio)) * 30) / 30
    return tuple(round(x + (y-x)*k) for x, y in zip(a, b))


def wall():
    """给墙面和木地板铺底，桌灯偏暖，窗户偏冷。"""
    dark, cold, warm = map(ImageColor.getrgb, ['#373153', '#7a7dbe', '#e98059'])
    for y in range(128):
        for x in range(W):
            shade = blend(dark, cold, 1 - hypot((x-73)/143, (y-84)/110))
            light = max(0, 1 - hypot((x-251)/105, (y-87)/90))
            if y > 69 and abs(x-251) < (y-66)*.68 + 9:
                light += .21
            base.putpixel((x, y), blend(shade, warm, light**1.45))
    p = ImageDraw.Draw(base)
    p.rectangle((0, 0, W, 5), indigo)
    p.line((0, 6, W, 6), '#796384')
    # 两面踢脚线和有透视的老木板。
    p.rectangle((0, 121, W, 128), '#38263f')
    p.line((0, 122, W, 122), '#a65c58')
    p.line((0, 127, W, 127), ink)
    p.rectangle((0, 128, W, H), '#5b3958')
    boards = [128, 133, 139, 147, 157, 170, 181]
    for y, edge in zip(boards, boards[1:]):
        p.line((0, y, W, y), '#35223d')
        p.line((0, y+1, W, y+1), '#965263')
        for x in range(rng.randint(-85, 0), W+10, 80):
            delta = int((x-160)*(edge-y)/145)
            p.line((x, y, x+delta, edge), '#332541')
            for _ in range(12):
                u = x+rng.randint(2, 60)
                v = rng.randint(y+2, edge-1)
                p.line((u, v, u+rng.randint(2, 15), v),
                       rng.choice(['#704259', '#44304d', '#995267']))
    # 月光透过窗格打到地面，晚归时屋内只有台灯亮着。
    glow = Image.new('RGBA', (W, H))
    g = ImageDraw.Draw(glow)
    for x in (8, 52, 96):
        g.polygon([(x, 133), (x+39, 133), (x+90, 180), (x+41, 180)], '#628aff48')
    for r in range(53, 0, -3):
        g.ellipse((248-r*2, 136-r//2, 248+r*2, 136+r//2),
                  (252, 134, 50, 6+int((53-r)*1.45)))
    base.alpha_composite(glow)


def window():
    """窗外是入夜的像素湾：灯塔、通勤大桥、夜班写字楼与海面倒影。"""
    p = ImageDraw.Draw(base)
    box, line, oval = p.rectangle, p.line, p.ellipse
    box((9, 11, 131, 92), '#292539', ink, 2)
    for top, bottom, a, b in [(14, 36, '#1a2968', '#4754ad'),
                              (36, 62, '#4754ad', '#f18799'),
                              (62, 90, '#424588', '#242653')]:
        for y in range(top, bottom):
            line((12, y, 129, y), blend(ImageColor.getrgb(a), ImageColor.getrgb(b),
                                        (y-top)/(bottom-top)))
    for _ in range(60):
        x, y = rng.randrange(13, 128), rng.randrange(16, 46)
        p.point((x, y), rng.choice([moon, '#a5abff', '#798bec']))
    for x, y in [(35, 23), (93, 28), (58, 37)]:
        line((x-1, y, x+1, y), moon)
        line((x, y-1, x, y+1), moon)
    oval((43, 20, 57, 34), '#97aff9')
    oval((44, 21, 56, 33), moon)
    oval((48, 19, 58, 29), '#344699')
    for x, y in [(18, 39), (67, 34), (97, 44), (45, 47), (104, 22)]:
        for j in range(4):
            u = x+rng.randint(-3, 4)
            line((u, y+j, min(129, u+rng.randint(6, 15)), y+j),
                 '#7067be' if j<3 else '#d887aa')
    # 远处城市将天际线打断；高楼有不同颜色的灯光。
    for step in [0, 1]:
        x = 12
        while x < 125:
            w = rng.randint(4, 9)
            top = rng.randint(42, 58) if step == 0 else rng.randint(51, 59)
            if x in range(28, 35) or x in range(94, 99):
                top -= 13
            edge = min(128, x+w)
            col = '#594e92' if not step else '#262655'
            box((x, top, edge, 62), col)
            line((x, top, x, 62), '#7772b4')
            if top < 45:
                line((x+2, top, x+2, top-5), col)
                p.point((x+2, top-6), '#ff7070')
            for u in range(x+2, edge, 3):
                for v in range(top+2, 62, 3):
                    if rng.random() < .62:
                        line((u, v, u+1, v), rng.choice([gold, moon, blue, '#ef8e96']))
            x = edge+1
    for _ in range(195):
        x, y = rng.randrange(14, 128), rng.randrange(63, 88)
        line((x, y, min(x+rng.randrange(1, 6), 128), y),
             rng.choice(['#3a417f', '#6765b7', '#7e7ed1', '#dd8a9e', '#889bff']))
    for x in (44, 89):
        box((x, 52, x+2, 75), '#202344')
        line((x+2, 53, x+2, 68), '#e88c89')
        p.point((x+1, 51), '#ff544f')
        for u in range(-20, 21):
            y = 53 + round(13*(1-(1-abs(u)/21)**2))
            p.point((x+u, y), indigo)
            if u % 5 == 0:
                line((x+u, y, x+u, 68), indigo)
    box((13, 68, 128, 70), ink)
    for x in range(15, 128, 5):
        line((x, 68, x+1, 68), lemon)
    # 窗棂、窗台和两边收束的蓝紫色棉布帘。
    for x in (66, 111):
        box((x, 13, x+3, 90), ink)
        line((x+3, 13, x+3, 90), '#848fc3')
    box((7, 88, 134, 93), '#393657', ink)
    line((7, 88, 134, 88), '#aac9fb')
    for side in (1, -1):
        def pts(points):
            return [(x if side == 1 else 140-x, y) for x, y in points]
        p.polygon(pts([(6, 10), (31, 10), (27, 29), (16, 59), (22, 97),
                       (11, 97), (7, 100), (3, 98)]), '#383f74', ink)
        p.polygon(pts([(17, 11), (26, 11), (16, 53), (11, 61)]), '#6674ac')
        p.polygon(pts([(12, 64), (17, 87), (16, 96), (11, 95)]), '#525989')
        line(pts([(30, 11), (26, 29), (15, 59), (21, 95)]), '#9cbaeb')
        line(pts([(10, 13), (8, 50), (10, 63), (8, 92)]), '#22274d', 2)
        line(pts([(5, 62), (16, 59)]), '#db7958', 3)
        line(pts([(5, 61), (16, 58)]), gold)
    box((2, 8, 137, 10), ink)
    line((4, 8, 134, 8), '#8b82ae')


def pot(p, x, y, size):
    """让小绿植和照进屋的蓝色轮廓光呼应。x、y 是花盆底部中心。"""
    for dx, dy in [(-8, -11), (7, -17), (-4, -20), (4, -10), (0, -25), (10, -13)]:
        tip = (x+round(dx*size), y+round(dy*size))
        p.line((x, y-int(6*size), *tip), '#263857', max(1, round(2*size)))
        p.polygon([tip, (tip[0]+round(size*3), tip[1]+round(size*5)),
                   (x, y-int(size*6)), (tip[0]-round(size*2), tip[1]+round(size*4))],
                  '#268281' if dx > 0 else '#25677d')
        p.line((tip[0], tip[1], x+round(dx*size*.66), tip[1]+round(size*5)), '#8bdaa3')
        p.line((tip[0], tip[1]+round(size*4), x, y-int(size*6)), '#1c485d')
    r = max(3, int(5*size))
    p.polygon([(x-r, y-2*r), (x+r, y-2*r), (x+r-1, y), (x-r+1, y)], '#a1545c', ink)
    p.line((x-r, y-2*r, x+r, y-2*r), '#f19d71', max(1, int(size)))
    p.line((x-r+1, y-2*r+2, x-r+2, y-1), '#d87860', max(1, int(size)))
    if size > 1:
        p.line((x-r+3,y-2*r+3,x+r-3,y-2*r+3), '#804050', 2)
        for u in range(x-r+4, x+r-3, 4):
            p.line((u,y-r-1,u+2,y-r+2), '#ffc379')
            p.line((u+2,y-r+2,u+4,y-r-1), '#ffc379')


def books(p, x, y, count):
    """一排参差不同的参考书，y 为下边缘。"""
    for i in range(count):
        h, w = rng.randint(8, 15), rng.randint(3, 5)
        p.rectangle((x, y-h, x+w, y), ['#756095','#c96754','#4f85a5','#a49195'][i%4], ink)
        p.line((x+1, y-h+3, x+w-1, y-h+3), paper)
        p.point((x+1, y-2), gold)
        x += w


def decor():
    """搁板、备忘贴、时钟、床边收纳与送餐头盔，交代主角的生活。"""
    p = ImageDraw.Draw(base)
    box, line, poly = p.rectangle, p.line, p.polygon
    books(p, 88, 87, 5)
    pot(p, 32, 87, .83)
    pot(p, 300, 144, 1.88)
    # 悬挂的书架和以前写程序的纪念品。
    box((180, 42, 266, 48), '#693c50')
    box((181, 40, 265, 44), '#955061', ink)
    line((182, 41, 264, 41), '#f29a60')
    books(p, 186, 39, 6)
    pot(p, 253, 39, 1)
    box((216, 21, 239, 39), '#8b5453', ink)
    box((218, 23, 237, 37), '#293257')
    line([(224,27),(221,30),(224,33)], '#58e4dc')
    line((229,26,226,34), '#ffc469', 2)
    line([(232,27),(235,30),(232,33)], '#58e4dc')
    for x in (190, 252):
        line((x,45,x,51), '#50314c', 2)
    p.ellipse((284, 16, 308, 40), '#342442', ink)
    p.ellipse((286, 18, 306, 38), '#ecc0a0', '#c27964')
    for x,y in [(296,20),(304,28),(296,36),(288,28)]:
        p.point((x,y), ink)
    line([(292,24),(296,28),(296,21)], ink, 2)
    p.point((296,28), '#c9454a')
    # 软木板上钉着几张旧照片和一张画满路线的街区图。
    box((143, 53, 176, 82), '#55324c')
    box((141, 50, 175, 80), '#a76052', '#2a2446', 2)
    box((144, 53, 172, 77), '#72435a')
    box((146, 55, 161, 68), '#eeb28b')
    line([(147,60),(157,60),(157,68)], '#8d6876', 2)
    line([(152,55),(152,63),(160,63)], '#bb6069', 2)
    for x, y, c in [(162, 66, '#ffd776'), (165, 54, '#9fc3e5'), (148, 69, '#e89789')]:
        box((x,y,x+6,y+6),c)
        line((x+1,y+3,x+4,y+3),'#994d5c')
        p.point((x+3,y),'#e33038')
    # 还没拆完的离职纸箱，头盔放在最上面。
    p.ellipse((117,143,167,150), '#30243e')
    for x,y in [(124,128),(122,109)]:
        box((x,y,x+36,y+19),'#985457',ink)
        box((x+1,y+1,x+26,y+18),'#c77b54')
        line((x+1,y+1,x+35,y+1),'#f1aa68')
        box((x+11,y+1,x+15,y+7),'#ecac72')
        box((x+17,y+10,x+23,y+14),'#f9d3a0')
        line((x+18,y+12,x+21,y+12),'#7f4a50')
    p.ellipse((128,87,152,109), gold, ink, 2)
    box((128,103,152,108),ink)
    poly([(130,100),(134,92),(141,89),(138,93),(136,101)],lemon)
    poly([(146,90),(151,94),(152,100),(149,102)],'#df6041')
    poly([(124,101),(129,98),(141,99),(143,102),(131,103)],'#ffda5b',ink)
    p.ellipse((143,99,148,104),'#5474a2',ink)


def bed():
    """一张窄木床、月光下的格纹毛毯和从床脚垂下的红围巾。"""
    p = ImageDraw.Draw(base)
    box, line, poly = p.rectangle, p.line, p.polygon
    p.ellipse((0, 139, 126, 155), '#29203a')
    box((5, 90, 18, 146), '#5e3b55', ink, 2)
    box((6, 90, 17, 93), '#a67778', ink)
    for x in (13, 108):
        box((x, 133, x+9, 151), '#6f3c4c', ink, 2)
    box((8, 127, 120, 142), '#6d3d56', ink, 2)
    line((10, 134, 118, 134), '#b06562')
    box((12, 111, 118, 132), '#9099c0', ink, 2)
    # 靠墙的浅色枕头，边缘有蓝光。
    p.rounded_rectangle((15, 96, 49, 114), 5, '#8991b9', ink, 2)
    poly([(18,99),(27,98),(40,98),(45,102),(43,107),(21,110)],'#ccd8e3')
    line([(19,99),(26,98),(39,98),(44,100)],moon)
    line([(21,101),(21,104),(27,107)],'#a8b6d5')
    # 被子折叠处保留不规则阶梯，缝边与明暗面并置。
    poly([(27,111),(36,105),(51,104),(61,107),(76,106),(88,109),(114,108),
          (119,113),(117,137),(102,136),(92,141),(72,139),(60,142),(43,137),(29,139)],
         '#365483', ink, 2)
    poly([(29,112),(38,106),(52,106),(64,109),(76,108),(91,111),(112,110),
          (117,113),(115,117),(97,116),(85,118),(68,115),(53,117),(31,115)], '#698dc5')
    line([(30,111),(40,106),(53,106),(60,108)],'#b0d4ef',2)
    for x in (41, 58, 75, 92, 109):
        line([(x+2,110),(x,116),(x+1,132),(x,137)],'#4d70a3',2)
    for y in (120, 129):
        line([(31,y),(50,y+1),(65,y),(80,y+1),(105,y),(116,y+1)],'#527eb1')
    line([(33,136),(44,134),(62,139),(74,136),(93,138),(105,134),(115,135)],'#82b8d8',2)
    poly([(37,107),(33,116),(36,134),(31,137),(28,114)],'#8ca8d6')
    poly([(70,116),(65,135),(72,128)],'#213b6c')
    poly([(97,108),(113,110),(114,124),(111,145),(102,143),(105,126),(104,116),
          (99,132),(92,130),(95,112)], '#b9384c', ink)
    line([(98,109),(106,110),(112,113),(111,125)], '#ff815d', 2)
    line([(94,126),(98,127)], gold, 2)
    line([(103,138),(111,140)], gold, 2)


def lamp(p):
    """工作台右上方一盏可弯折的暖色台灯。"""
    p.ellipse((258,103,279,109),ink)
    p.line([(269,105),(275,84),(256,63)], ink, 4)
    p.line([(269,104),(275,84),(256,63)], '#bc7255')
    for x,y in [(275,84),(256,63)]:
        p.ellipse((x-3,y-3,x+3,y+3), '#96505a', ink)
        p.point((x,y), lemon)
    p.ellipse((245,65,257,73), lemon)
    p.polygon([(239,71),(245,62),(249,59),(256,60),(259,65),(261,71)], '#d14a39', ink)
    p.line([(241,69),(246,62),(252,60)], '#ff9956', 2)
    p.line((240,71,260,71), paper, 2)
    p.line((245,72,256,72), lemon, 2)


def furniture():
    """基础折叠桌与升级后的木桌共享桌面位置，替换时用干净的墙面盖掉原桌腿。"""
    p = ImageDraw.Draw(base)
    p.ellipse((161,139,286,149),'#372340')
    lamp(p)
    # 先画独立桌腿与抽屉，稍后替换，不与显示器层的像素重叠。
    wood = layers[2]
    area = (162, 108, 286, 149)
    wood.paste(base.crop(area), area)
    q = ImageDraw.Draw(wood)
    q.rectangle((166,111,280,145), '#513047', ink, 2)
    q.rectangle((202,114,248,145), '#34253f')
    q.rectangle((198,117,247,145), '#33233a')
    q.line((198,144,247,144), '#b65947', 2)
    for x in (168, 249):
        for y in (116,126,136):
            q.rectangle((x,y,x+29,y+8),'#a85b43',ink)
            q.line((x+1,y+1,x+28,y+1),'#ec9959')
            q.line((x+4,y+6,x+15,y+6),'#884939')
            q.line((x+12,y+3,x+17,y+3),gold,2)
    q.rectangle((163,108,284,115),'#a24936',ink,2)
    q.rectangle((165,108,282,110),'#e88544')
    q.line((165,108,282,108),lemon)
    q.line((166,111,281,111),'#a44e35')
    for x in (167, 188, 261):
        q.line((x,109,x+12,109),'#ffc570')
    for x in (175, 247):
        for a,b in [(x,x+23), (x+23,x)]:
            p.line((a,111,b,144), ink, 5)
            p.line((a,111,b,144), '#727287', 2)
            p.line((b-3,144,b+3,144), ink, 2)
        p.ellipse((x+9,125,x+13,129),'#efa665',ink)
    p.rectangle((164,108,282,113),'#805065',ink,2)
    p.line((166,108,281,108),'#f69d5a')
    p.line((166,109,281,109),'#c76d50')
    # 桌面物件放在显示器两旁，显示器替换后依然可见。
    p.rectangle((170,99,179,107),'#ec8261',ink)
    p.line([(179,100),(182,100),(182,104),(179,104)],ink)
    p.line((171,100,178,100),'#ffe1a8')
    p.line([(174,96),(173,94),(175,92)], '#fdbd89')
    p.ellipse((264,102,271,107),'#7181a5',ink)
    p.line((267,102,267,104),ink)
    # 笔记本和大屏各自占一个图层，升级大屏无需购买实木桌。
    screen = layers[4]
    screen_area = (183, 63, 238, 108)
    screen.paste(base.crop(screen_area), screen_area)
    p.rectangle((193,81,234,105),'#504a62',ink,2)
    p.rectangle((195,83,232,102),'#162c46')
    code(p, 195, 83, 37, 18)
    p.polygon([(193,103),(234,103),(237,107),(190,107)], '#7e829b',ink)
    p.line((197,105,229,105),indigo)
    q = ImageDraw.Draw(screen)
    q.rectangle((211,95,219,104),'#576684',ink)
    q.line((203,103,228,103),ink,2)
    q.rounded_rectangle((184,64,237,99),2,'#353451',ink,2)
    q.rectangle((187,67,234,96),'#112a3f')
    code(q, 187, 67, 47, 28)
    q.line((214,98,217,98),'#70fbd9')
    q.rectangle((190,104,235,107),'#819abb',ink)
    for x in range(191,235,3):
        q.line((x,105,x+1,105),moon if x%2 else '#75fcff')


def code(p, x, y, w, h):
    """用缩进和语法高亮区分旧屏与大屏，避免难以阅读的伪文字。"""
    p.line((x,y,x+w,y),'#446590',2)
    p.line((x+4,y+1,x+4,y+h),'#315269')
    for i in range(3):
        p.point((x+1+i*2,y), [gold,'#fe8178','#6de8c8'][i])
    for j in range(3,h,3):
        u = x+6 + [0,3,6,3,0][(j//3)%5]
        limit = x + rng.randint(w//2+2,w-2)
        while u < limit:
            v = min(limit,u+rng.randint(3,8))
            p.line((u,y+j,v,y+j),rng.choice(['#6fe8ee','#fa9990','#8ec3fa',gold,'#b4e783']))
            u = v+2
    p.line((x+6,y+h,x+8,y+h),moon)


def renovate():
    """升级软装：新地毯、串灯和壁挂空调；避开桌椅和床上的猫。"""
    p = ImageDraw.Draw(layers[1])
    # 编织地毯的边缘与地板近处同一透视。
    for x in range(73, 277, 4):
        p.line((x,171,x-1,174), '#ac635c', 2)
    for n, col in [(0, ink), (1, '#c15150'), (3, '#ffb963'), (4, '#792f54'), (6, '#b8404a')]:
        p.polygon([(87+n,151+n),(259-n,151+n),(278-n,171-n),(70+n,171-n)], col)
    for x in range(101,254,19):
        p.polygon([(x-7,161),(x,157),(x+7,161),(x,165)],'#ffd47b')
        p.polygon([(x-3,161),(x,159),(x+3,161),(x,163)],'#913450')
    p.rounded_rectangle((142,13,178,32),3,'#aaaabd',ink,2)
    p.rectangle((145,15,175,25),'#dcd8d4')
    p.rectangle((145,27,175,30),'#3f4160')
    p.line((146,28,174,28),'#8996b3')
    p.line((169,23,172,23),'#26bd9c')
    p.line([(148,33),(148,36),(146,38)],'#79c6ef')
    p.line([(161,33),(161,36),(159,38)],'#79c6ef')
    for start, end, top, drop in [(6,135,9,7),(179,270,7,9),(270,318,7,5)]:
        for x in range(start,end):
            y = top + round(drop*sin(pi*(x-start)/(end-start)))
            p.point((x,y),ink)
            if (x-start)%12 == 6:
                p.line((x,y,x,y+2),ink)
                p.ellipse((x-3,y,x+3,y+6),'#ffb44754')
                p.ellipse((x-1,y+2,x+1,y+4),lemon)
                p.point((x,y+3),paper)


def chair():
    """电竞椅在桌前，靠背偏右，给显示器和键盘留下空间。"""
    # 椅子统一向右错开，让椅背与后合成的显示器互不遮挡。
    shape = Image.new('RGBA', (W, H))
    p = ImageDraw.Draw(shape)
    p.ellipse((208,151,254,159),'#10112499')
    p.rectangle((229,130,235,151),'#647594',ink)
    for x in (210,225,242,254):
        p.line((232,147,x,153),ink,4)
        p.line((232,147,x,153),'#516181')
        p.ellipse((x-2,152,x+2,156),indigo,ink)
    p.rounded_rectangle((211,125,248,135),4,'#273053',ink,2)
    p.line((214,128,244,128),'#dd4a4f',2)
    p.line([(216,127),(216,119),(214,119),(225,119)],ink,3)
    p.line((213,118,224,118),'#64759b')
    poly = [(235,93),(247,93),(250,101),(254,107),(250,119),
            (250,129),(224,129),(226,115),(224,106),(232,100)]
    p.polygon(poly,'#252b48',ink,2)
    p.line([(235,95),(232,103),(226,107),(229,117),(228,126)],'#e14a48',2)
    p.line([(245,95),(247,103),(251,108),(247,119),(247,127)],'#b53546',2)
    p.line([(234,97),(244,97)],'#667598',2)
    p.line([(232,109),(238,114),(245,109)],'#57689c',2)
    p.rounded_rectangle((230,119,245,126),2,'#495881',ink)
    p.line((233,121,242,121),'#8183ac')
    for x in (234,241):
        p.line((x,103,x+2,103),ink,2)
    layers[3].alpha_composite(shape, (15, 0))


def cat():
    """一只蜷在床边打盹的橘猫，尾巴从被子边上垂下。"""
    p = ImageDraw.Draw(layers[5])
    p.ellipse((49,109,91,116),'#171233a0')
    # 圆背、白肚皮和环纹尾巴。
    p.ellipse((57,93,88,113),'#f09244',ink,2)
    p.ellipse((63,102,83,112),'#ffe39b')
    for x,y in [(70,95),(76,95),(81,97)]:
        p.line([(x,y),(x-2,y+3),(x-1,y+5)],'#b95437',2)
    curve = [(85,105),(87,110),(86,115),(81,120),(75,120),(72,118)]
    p.line(curve,ink,7,joint='curve')
    p.line(curve,'#ef8438',5,joint='curve')
    p.line((85,111,88,112),'#ad4733',2)
    p.line((81,116,84,119),'#ad4733',2)
    p.line((77,120,74,119),'#ffda92',4)
    # 前爪与耳朵保持清楚剪影，闭眼弧线只占四个像素宽。
    p.ellipse((50,109,66,114),'#fff0b0',ink)
    p.ellipse((48,109,56,114),'#ffdd8f',ink)
    p.polygon([(48,100),(48,92),(55,97),(61,97),(68,92),(67,103),
               (68,107),(65,111),(59,113),(51,112),(46,108),(46,103)],'#fdac4d',ink)
    p.polygon([(49,95),(53,98),(49,100)],'#ea7262')
    p.polygon([(63,98),(67,95),(66,100)],'#ea7262')
    p.polygon([(48,107),(52,107),(56,105),(60,107),(65,108),(60,112),(52,111)],'#ffedbb')
    for x in (54,58,62):
        p.line((x,98,x-1,100),'#b65332',2)
    for x in (49,59):
        p.line([(x,104),(x+1,105),(x+3,105),(x+4,104)],ink)
    p.line((55,107,57,107),'#8d3a3e')
    p.point((56,108),ink)


if __name__ == '__main__':
    # 资源按固定顺序生成；上层的透明区域不影响未购买的家具。
    wall()
    window()
    decor()
    bed()
    furniture()
    renovate()
    chair()
    cat()
    sheet = Image.new('RGBA', (W,H*len(layers)))
    for i, frame in enumerate(layers):
        sheet.paste(frame, (0,i*H))
    sheet.save(OUT)
