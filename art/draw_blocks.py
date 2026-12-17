"""像素湾俯视街区。每格 176×112，门口在下边正中；路面、行人与骑手由游戏另外绘制。"""
from io import BytesIO
from pathlib import Path
from random import Random

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
W, H = 176, 112
atlas = Image.new('RGBA', (4 * W, 4 * H))
# 招牌使用与标题相同的 12 像素字形，直接使用原始字体，不依赖正文子集。
font = TTFont(ROOT.parent / 'pixel-build/src/art/fusion-pixel.woff2')
stream = BytesIO()
font.flavor = None
font.save(stream)
stream.seek(0)
face = ImageFont.truetype(stream, 12)
# 共用深蓝线稿和米白高光，避免不同街区拼接后光源不一致。
ink, navy, white, cream, gold = '#262746', '#384365', '#fffdf3', '#fff0bc', '#ffcb54'
red, ruby, wood, plank = '#f45043', '#a22c43', '#764157', '#cc7949'
jade, sea, sky = '#208270', '#27b5a4', '#6ed2ef'
rng = Random(0)


def rect(x, y, w, h, color, edge=None):
    """矩形以真实宽高计，方便排齐重复的钢框和砖块。"""
    d.rectangle((x, y, x+w-1, y+h-1), color, edge)


def dot(x, y, r, color, edge=None):
    """实心圆可选描边，用在树叶、灯泡、徽标上。"""
    d.ellipse((x-r, y-r, x+r, y+r), color, edge)


def sign(text, y, color, letters=white, x=88):
    """招牌按字数居中，字面前后各保留一个铆钉。"""
    w = 12*len(text)+10
    start = x-w//2
    rect(start, y+2, w, 17, ink)
    rect(start-1, y, w, 17, color, ink)
    rect(start+1, y+1, w-4, 1, cream)
    for col in (start+1, start+w-4):
        rect(col, y+8, 1, 2, gold if letters == white else navy)
    for i, c in enumerate(text):
        a, b, u, v = d.textbbox((0, 0), c, font=face)
        d.text((start+4+12*i+(12-u-a)//2, y+(18-v-b)//2), c, font=face, fill=letters)


def walk():
    """先铺路缘石及人行道，在出入口留浅色防滑道。"""
    rect(0, 0, W, H, '#61718a')
    rect(0, 0, W-1, H-2, '#959aaf')
    rect(0, 0, W-2, H-3, '#f2eadc')
    rect(2, 2, W-6, H-7, '#cfcbd0')
    for v in range(2, 107, 8):
        for u in range(-4 if v % 16 == 2 else 2, 174, 12):
            rect(max(u, 2), v, min(u+11, 171)-max(u, 2), 7, rng.choice(['#e9e1d8','#eae4df','#e2dddd']))
    for x in range(6, 176, 13):
        rect(x, 0, 1, 2, '#9c9daf')
        rect(x, 107, 1, 4, '#9996a9')
    for y in range(7, 107, 13):
        rect(0, y, 2, 1, '#9c9daf')
        rect(171, y, 3, 1, '#9996a9')
    # 海湾统一铺浅赭色入口引导砖，街角设置排水箅。
    for x in range(5, 167, 5):
        for y in (101, 103):
            rect(x, y, 4, 1, '#d7a774')
    for x in (24, 144):
        rect(x, 105, 10, 4, '#71768c', '#575774')
        for i in range(x+1, x+10, 2):
            rect(i, 106, 1, 2, '#c0c3ca')
    for v in range(85, 110, 5):
        rect(75, v, 26, 4, '#f6ecda' if v < 105 else cream)
    for x in (74, 101):
        rect(x, 88, 1, 21, '#bd9a85')


def lawn(x, y, w, h):
    """草地色块中掺少量草尖和野花。"""
    rect(x+1, y+2, w, h, '#8ca19b')
    rect(x, y, w, h, '#91d566', '#428667')
    for _ in range(w*h//34):
        u, v = rng.randint(x+1, x+w-4), rng.randint(y+1, y+h-3)
        rect(u, v, 2, 1, rng.choice(['#bce575', '#5cb86a', '#74c769']))
        if rng.randrange(8) == 0:
            rect(u+1, v-1, 2, 2, rng.choice([cream, '#ff836e', '#f5ef7f']))


def tree(x, y, size=10, pink=False):
    """从根部向上绘制枝干和分簇的叶冠，深色投影在右下。"""
    r = size
    d.ellipse((x-r+3, y-3, x+r+5, y+2), '#829497')
    rect(x-2, y-r, 5, r+1, wood, ink)
    rect(x-1, y-r, 1, r, '#f5a357')
    c = ['#613654','#c75379','#ef7c8b','#ffb7ab','#ffe2bf'] if pink else ['#21475a','#1f826b','#40b46b','#83d95c','#c5ed77']
    y -= r+2
    dot(x, y, r, c[0])
    dot(x, y-1, r-1, c[1])
    for i, j in [(0,2),(-4,-1),(4,-2),(1,-5)]:
        a, b = x+i*r//10, y+j*r//10
        dot(a, b, r//2+1, c[1])
        dot(a-1, b-1, r//2, c[2])
        dot(a-2, b-2, r//3, c[3])
        for _ in range(4):
            rect(a+rng.randint(-4, 1), b+rng.randint(-4, -1), 2, 1, rng.choice(c[2:]))


def bed(x, y, w=24):
    """石砌花池配杂色小花；坐标为花池的左上角。"""
    rect(x+1, y+2, w, 8, '#aca2a3')
    rect(x, y, w, 8, '#b5725f', wood)
    rect(x+1, y+4, w-2, 1, '#ffce89')
    for a in range(x+3, x+w-2, 4):
        dot(a, y, 3, jade)
        dot(a-1, y-2, 2, '#6bbe51')
        rect(a-1, y-3, 2, 2, rng.choice([white, gold, '#ff7290']))


def bench(x, y):
    """带铸铁脚的木长椅。"""
    rect(x+1, y+5, 24, 6, '#928396')
    for i in (3, 19):
        rect(x+i, y, 2, 11, ink)
    for b in (0, 3, 6):
        rect(x, y+b, 24, 3, wood)
        rect(x+1, y+b, 22, 2, '#df8b54')
        rect(x+1, y+b, 22, 1, '#ffcd83')


def lamp(x, y):
    """黑铁街灯和暖色灯罩。"""
    rect(x-3, y-2, 7, 4, navy, ink)
    rect(x-1, y-19, 3, 18, navy, ink)
    rect(x, y-17, 1, 12, '#7fa2b1')
    rect(x-3, y-23, 7, 7, gold, ink)
    rect(x-2, y-22, 4, 4, cream)
    rect(x-4, y-24, 9, 2, navy)
    rect(x-2, y-25, 5, 1, ink)


def outskirts():
    """街区外围的草地与行道树，让不同建筑都接回同一种城市路面。"""
    lawn(10, 8, 154, 82)
    for x in (19, 156):
        tree(x, 32, 10)
        tree(x, 61, 9)


def building(x, y, w, height, color, shade):
    """正面向南的楼体及背光侧墙，并把阴影投到广场。"""
    rect(x+4, y+5, w+1, height-1, '#8887a0')
    rect(x, y, w, height, color, ink)
    rect(x+1, y+1, 2, height-3, cream)
    rect(x+w-8, y+1, 7, height-2, shade)
    rect(x+w-9, y+1, 1, height-2, ink)
    rect(x+1, y+height-4, w-2, 3, shade)


def glass(x, y, w, h, color='#4a95b8', bright=sky):
    """落地玻璃、暗部窗框和斜切反光。"""
    rect(x, y, w, h, color, ink)
    rect(x+1, y+1, w-2, 2, navy)
    rect(x+1, y+h-3, w-2, 2, '#386486')
    for i in range(min(h-5, w-4)):
        rect(x+w-4-i, y+3+i, 2, 1, bright)
    for i in range(x+7, x+w-2, 9):
        rect(i, y+1, 1, h-2, ink)
        rect(i+1, y+1, 1, h-2, '#a2deeb')
    rect(x+1, y+h, w-2, 1, '#fff7ca')


def door(y=64, light=False):
    """所有主入口对齐同一条南北中心线，保留三层台阶。"""
    rect(74, y-2, 28, 88-y, ink)
    for x in (76, 89):
        glass(x, y, 11, 84-y, '#e39758' if light else '#365579', cream if light else '#65bfc7')
    for x in (84, 90):
        rect(x, y+(84-y)//2, 1, 4, gold)
    for i in range(3):
        rect(74-i, 85+2*i, 28+2*i, 2, '#918198')
        rect(74-i, 85+2*i, 28+2*i, 1, '#fff2cc')


def roof(x, y, w, h, base, light, shade):
    """斜瓦屋顶：上窄下宽的屋面、排瓦和出檐。"""
    d.polygon([(x+9,y),(x+w-10,y),(x+w,y+h),(x,y+h)],base,ink)
    for v in range(y+2,y+h-1,4):
        n = (y+h-v)*9//h+1
        rect(x+n, v, w-2*n, 1, shade)
        for u in range(x+n+1, x+w-n-3, 6):
            rect(u, v+1, 3, 1, light)
            rect(u+3, v+1, 1, 3, shade)
    rect(x+7, y-1, w-14, 3, light, ink)
    rect(x-1, y+h-1, w+3, 4, shade, ink)
    rect(x, y+h, w+1, 1, light)


def vent(x, y):
    """平屋顶上的小空调箱。"""
    rect(x+2, y+3, 14, 10, '#535670')
    rect(x, y, 14, 10, '#bcc5c9', navy)
    rect(x+1, y+1, 12, 2, white)
    for i in range(3):
        rect(x+2, y+4+2*i, 6, 1, navy)
    dot(x+10, y+6, 2, '#6e8195')


def awning(x, y, w, main, trim=cream):
    """条纹帆布篷的正面檐口比上表面偏暗。"""
    rect(x-1, y-1, w+2, 10, ink)
    for i, xx in enumerate(range(x, x+w, 6)):
        color = main if i%2 == 0 else trim
        rect(xx, y, 6, 7, color)
        rect(xx+1, y+7, 4, 2, color)
        rect(xx, y+4, 6, 1, wood)
        rect(xx, y, 6, 1, white)


def lantern(x, y):
    """细绳串起的红纸灯笼。"""
    rect(x, y-6, 1, 15, ink)
    rect(x-2, y-5, 5, 11, wood)
    d.ellipse((x-4, y-4, x+4, y+4), red, ruby)
    rect(x-2, y-3, 2, 6, '#ff9c47')
    rect(x-2, y-2, 1, 3, cream)
    rect(x, y+6, 1, 2, gold)


def board(x, y):
    """可移动小黑板，用彩色短横表现菜单。"""
    rect(x+2, y+5, 12, 13, '#807487')
    rect(x, y, 12, 17, '#b5633d', wood)
    rect(x+1, y+2, 10, 12, '#26525c')
    for i, col in enumerate([cream, white, '#ffc86e', white]):
        rect(x+2, y+3+3*i, (6, 8, 5, 7)[i], 1, col)


def laundry(x, y):
    """晾衣绳和被风吹起的衣物。"""
    rect(x, y-1, 31, 1, ink)
    for i, c in enumerate([cream, red, sky, white]):
        u = x+2+7*i
        rect(u, y, 5, 7, c)
        rect(u-1, y+1, 7, 2, c)
        rect(u+1, y-1, 1, 2, '#d29d64')
        rect(u, y+6, 5, 1, navy)


def apartment(old=False):
    """蓝瓦出租屋和旧砖房分别采用晒台、爬藤和管线区分。"""
    outskirts()
    shade = '#ab7064' if old else '#b4999c'
    tile = ('#c75b42','#ffab5c','#933857') if old else ('#3978a7','#70c7d1','#2e4779')
    wall = '#e9ad75' if old else '#ffdf94'
    building(31, 21, 114, 65, wall, shade)
    if old:
        for _ in range(95):
            rect(rng.randint(33,130),rng.randint(31,81),rng.randint(2,6),1,'#d5946b')
        for x in (34, 130):
            rect(x, 25, 3, 59, '#8e706b', wood)
            for v in (37, 55, 74):
                rect(x-1,v,5,2,'#b9aaa0')
    for v in (32, 51, 70):
        for u in (41, 108):
            glass(u, v, 21, 11)
            rect(u-2, v+10, 25, 4, shade, wood)
            rect(u-1, v+10, 23, 1, cream)
            for x in range(u, u+21, 5):
                rect(x,v+7,1,4,navy)
            rect(u, v+7, 21, 1, navy)
            if old and (v+u)%2 == 0:
                for _ in range(8):
                    dot(u+rng.randrange(20),v+rng.randint(8,14),2,rng.choice([jade,'#5fad64']))
    roof(26, 10, 122, 18, *tile)
    rect(66,25,43,61,'#bb8067' if old else '#eee5d0',wood)
    glass(76,30,24,11)
    door(61, not old)
    sign('老小区' if old else '出租屋', 42, wood if old else '#305484')
    laundry(35 if not old else 102, 52 if not old else 34)
    vent(42 if old else 110,11)
    for x in (18, 155):
        tree(x,88,11, not old and x==18)
    bed(37,87)
    if old:
        bench(114,87)
    else:
        rect(118, 79, 2, 15, ink)
        rect(113, 75, 11, 10, red, ink)
        rect(115, 78, 7, 1, ink)
        rect(117, 81, 3, 2, cream)
        bed(125,86,15)


def breakfast():
    """早餐车面朝晨市，背后是小花园和悬挂的灯串。"""
    outskirts()
    lawn(42, 8, 91, 27)
    for u in (50,74,100,124):
        tree(u, 27, 9, u==100)
    rect(36,33,104,55,'#d9b990')
    for x in (27,148):
        bench(x-11,65)
        tree(x,48,13)
        tree(x-5,91,9)
    for x in (33,141):
        rect(x, 26, 2, 32, wood)
    d.line([(33,25),(50,26),(69,28),(103,28),(142,25)],ink)
    for x in range(35,143,9):
        dot(x,29 if 48<x<127 else 27,2,gold if x%2 else red)
    rect(45,41,89,48,'#946a68')
    rect(43,39,89,44,wood,ink)
    rect(49,43,78,33,'#d67953',ink)
    for x in (53,89):
        rect(x,54,35,14,'#ffbb64',wood)
        for i in range(6):
            rect(x+3+5*i,56,3,8,cream)
    awning(46,42,84,'#f2663f')
    sign('早餐摊', 28, '#a13237', cream)
    for x in (60,78):
        for v in (68,72,76):
            rect(x-7,v,15,4,'#e29852',wood)
            rect(x-6,v+1,12,1,cream)
        for i in range(3):
            dot(x-4+4*i,67-(i%2),2,white)
        d.line([(x-1,62),(x-2,60),(x,57),(x,55)],white)
    for x in (98,107,116):
        rect(x,66,7,12,'#ece8d3',navy)
        rect(x+1,67,5,2,white)
    rect(39,77,97,6,plank,wood)
    rect(39,77,97,2,cream)
    rect(43,83,89,3,wood)
    for x in (45,130):
        lantern(x,59)
    board(44,76)
    bed(118,86,17)


def public_site(hospital=False):
    """教学楼中央悬挂大钟；医院用白色十字塔和连续蓝玻璃。"""
    outskirts()
    wall, shade = ('#ecf2e7','#77a4c3') if hospital else ('#da7653','#944357')
    building(21,22,134,63,wall,shade)
    for y in (28,46,64):
        for x in (26,109):
            glass(x,y,36,12)
        rect(23,y+12,124,3,cream,wood if not hospital else navy)
    if hospital:
        rect(20,14,136,10,'#bfd6d5',navy)
        rect(20,22,136,4,'#237288',ink)
        for x in (34,117,132):
            vent(x,10)
    else:
        roof(17,10,142,16,'#37638a','#67b4bc','#223e66')
    building(64,13,48,73,white if hospital else '#ffdd9c',shade)
    if hospital:
        rect(63,10,50,6,'#298eaa',ink)
        rect(74,18,28,22,'#c2e9e7',shade)
        rect(84,19,8,19,red)
        rect(78,25,20,7,red)
        for x in (68,101):
            rect(x,19,5,64,'#7cd9e6',navy)
    else:
        d.polygon([(60,23),(88,4),(116,23)],'#264a77',ink)
        d.polygon([(66,22),(88,8),(110,22)],'#ffdda0')
        dot(88,27,12,wood,ink)
        dot(88,27,10,cream,navy)
        for x,y in [(80,27),(96,27),(88,19),(88,35)]:
            rect(x,y,2,2,ink)
        d.line([(88,21),(88,27),(93,30)],ink,2)
    door()
    sign('海湾医院' if hospital else '像素小学',42,'#22608c' if hospital else '#8d3845')
    for x in (17,158):
        tree(x,83,11,not hospital)
    for x in (35,114):
        bed(x,85,28)
    if not hospital:
        rect(34,15,2,49,navy)
        d.polygon([(35,15),(49,16),(46,20),(49,24),(35,24)],red,ruby)
        for x in (67,103):
            rect(x,76,7,19,'#ae6759',wood)
            rect(x-1,75,9,4,cream,wood)


def office(tower=False):
    """两家办公楼共用玻璃格坐标，便于午夜只点亮有人加班的窗格。"""
    outskirts()
    dark, frame = ('#504976','#ac97d2') if tower else ('#234965','#77cedb')
    color, edge = ('#7779ba','#b0aadd') if tower else ('#418fb3','#6ad9dd')
    building(25,16,126,69,dark,frame)
    rect(23,10,130,13,'#77829e',navy)
    rect(25,12,126,9,'#536283')
    for x in (32,49,115,132):
        vent(x,10)
    for x in (33,108):
        for v in (29,41,53,65):
            glass(x,v,35,10,color,edge)
        rect(x-5,24,3,59,frame)
        rect(x-5,24,1,59,white)
        rect(x+36,24,2,59,frame)
        rect(x-4,24,40,2,edge)
    building(68,6,40,80,'#41406a' if tower else '#1b3d5c',navy)
    rect(69,7,38,3,frame)
    rect(73,10,30,69,dark,ink)
    if tower:
        for x,h in [(78,10),(85,18),(92,14)]:
            rect(x,34-h,5,h,frame)
            rect(x,34-h,2,h,white)
        for x in (32,143):
            rect(x,3,2,12,navy)
            dot(x+1,4,2,red)
    else:
        for pts in [[(82,18),(76,24),(82,30)],[(94,18),(100,24),(94,30)],[(91,16),(85,32)]]:
            d.line(pts,'#75ffdc',2)
    door(62)
    sign('智谷大厦' if tower else '像素科技',39,'#4b3677' if tower else '#123252')
    for x in (42,132):
        bed(x-15,84,29)
    for x in (18,157):
        tree(x,88,10)
    for x in (67,109):
        lamp(x,93)


def emblem(kind):
    """不同店铺自制大型屋顶招牌，缩小看时也可区分品类。"""
    if kind == '兰州拉面':
        d.line((89,20,104,5),ink,2)
        d.line((91,21,108,7),ink,2)
        d.ellipse((72,11,104,23),gold,ink)
        for x in (79,86,93):
            dot(x,16,3,cream,plank)
        d.polygon([(72,17),(104,17),(101,24),(95,29),(81,29),(75,24)],white,ink)
        rect(75,19,27,2,red)
        for x in (80,87):
            d.line([(x,12),(x-1,10),(x+1,7),(x,4)],white,2)
    elif kind == '海湾奶茶':
        d.line((91,16,97,3),ink,3)
        d.line((91,16,97,3),'#fd7590')
        d.polygon([(76,11),(100,11),(97,30),(79,30)],'#ffb675',ink)
        rect(75,10,26,5,white,ink)
        for x,y in [(83,25),(88,23),(93,26),(95,21),(88,28)]:
            dot(x,y,2,wood)
        rect(80,15,2,7,white)
    elif kind == '炸鸡店':
        d.line((90,20,102,7),ink,6)
        d.line((90,20,102,7),white,4)
        for x,y in [(100,6),(104,9)]:
            dot(x,y,3,white,ink)
        d.ellipse((73,11,97,29),'#e16d28',ink,2)
        d.ellipse((76,13,94,25),'#ffad30')
        for x,y in [(80,18),(84,16),(88,23),(91,18)]:
            dot(x,y,1,cream)
    elif kind == '电动车行':
        dot(88,18,13,navy,ink)
        dot(88,18,9,sky,white)
        for x,y in [(81,14),(94,12),(80,22),(95,23),(88,26),(88,11)]:
            d.line((x,y,88,18),navy,2)
        dot(88,18,3,gold,ink)


def shop(kind):
    """拉面馆、奶茶店、炸鸡店与车行共享店铺结构，屋顶与陈列各有差异。"""
    outskirts()
    tea = kind == '海湾奶茶'
    garage = kind == '电动车行'
    noodle = kind == '兰州拉面'
    main, dark, trim = {
        '兰州拉面': ('#cf3731','#822b39','#ffd48a'),
        '海湾奶茶': ('#57d9af','#146d68','#fff3ce'),
        '炸鸡店': ('#ef4438','#9e2942','#fff0d4'),
        '电动车行': ('#ffb93d','#1d4e70','#4c5d80')
    }[kind]
    building(31,24,114,62,trim,dark)
    if noodle:
        roof(23,11,129,26,'#364768','#6b8895',ink)
    else:
        rect(28,12,120,26,main,ink)
        rect(30,14,116,22,dark)
        rect(32,15,112,19,'#fbda94' if garage else '#ead4c0')
        vent(36,17)
        if tea:
            for x in range(114,142,7):
                dot(x,22,5,jade)
                dot(x-1,20,4,'#8fdc83')
        else:
            rect(110,18,26,12,navy,ink)
            for x in range(112,136,5):
                rect(x,20,3,8,'#628bab')
                rect(x,20,1,8,white)
    for x in (37,105):
        glass(x,53,33,28,'#a96449' if noodle else '#417596')
        rect(x+1,71,31,8,wood if not tea else jade)
        rect(x+1,72,31,2,gold)
        for u in range(x+4, x+30,7):
            if garage:
                dot(u+1,68,4,ink)
                dot(u+1,68,2,sky)
            elif tea:
                rect(u,65,4,6,'#ffb7ab' if u%2 else cream)
                rect(u+2,62,1,4,white)
            else:
                rect(u,68,5,3,cream)
                rect(u+1,66,3,2,gold)
    door(58,not tea)
    rect(27,33,122,16,main,ink)
    if garage:
        for u in range(31,145,6):
            d.line((u,45,u+4,36),navy,2)
    if kind == '炸鸡店':
        for u in range(30,145,10):
            rect(u,35,5,5,white)
            rect(u+5,40,5,5,white)
    awning(28,45,120,main,trim)
    sign(kind,30,dark if tea or garage else ruby,cream)
    emblem(kind)
    if noodle:
        for x in (33,142):
            lantern(x,59)
            lantern(x,73)
    board(49,77)
    for x in (17,157):
        tree(x,86,10,tea)
    if garage:
        for x in (112,124):
            for y in (86,81):
                rect(x,y,13,6,navy,ink)
                rect(x+2,y+1,6,1,'#9fb7bd')
    else:
        bed(109,84)


def station():
    """绿色换电柜和有光伏板的顶棚，远处也能看到闪电标记。"""
    outskirts()
    building(27,26,122,59,'#d4e5dd','#6095a1')
    for x in (32,106):
        for v in (53,66):
            for i in range(4):
                u=x+9*i
                rect(u,v,9,13,navy,ink)
                rect(u+2,v+2,5,8,sea if i%3 else '#5b7991')
                rect(u+2,v+2,5,2,'#b6ff77' if i%3 else gold)
                rect(u+4,v+5,1,3,cream)
    door(58)
    rect(23,13,130,36,sea,ink)
    rect(25,15,126,25,navy)
    for x in range(27,143,12):
        for y in (17,27):
            rect(x,y,11,9,'#4c83b0')
            d.line((x,y+7,x+8,y),'#80cdda',2)
    rect(23,43,130,3,'#bcf56b')
    dot(88,22,15,jade,ink)
    d.polygon([(88,10),(96,10),(89,20),(95,20),(82,33),(86,23),(81,23)],gold)
    sign('换电站',35,'#146550')
    for x in (19,156):
        tree(x,81,10)
    for x in (37,62,112,137):
        rect(x,78,5,13,gold,ink)
        rect(x,83,5,3,ink)


def pool(x,y,w,h):
    """亮蓝水池及沿岸波纹。"""
    rect(x,y,w,h,'#28aed3',navy)
    rect(x+1,y+1,w-2,3,'#3488b9')
    for _ in range(w*h//34):
        rect(rng.randint(x+2,x+w-6),rng.randint(y+4,y+h-2),rng.randint(2,4),1,rng.choice(['#82f1e0',sky,'#3dd4e1']))


def mansion():
    """双塔豪宅小区：金顶、庭院水景和安保大门。"""
    outskirts()
    for x in (25,112):
        building(x,15,40,60,'#f9d6a2','#b68579')
        roof(x-3,9,45,13,'#95525a','#ffb269',wood)
        for y in (26,40,54):
            glass(x+4,y,26,10,'#405179')
            rect(x+3,y+10,30,2,cream)
        pool(x-5,76,50,12)
    building(62,21,52,51,'#efc17e','#b48166')
    roof(58,6,59,20,'#425378','#8da4ac',ink)
    rect(72,43,34,42,'#584157',ink)
    door(54,True)
    for x in (65,103):
        rect(x,39,8,47,cream,wood)
        rect(x+2,41,2,39,white)
        rect(x-2,81,12,5,plank,wood)
    sign('云顶豪庭',30,'#553253',gold)
    for x in (52,123):
        rect(x-5,67,11,13,'#f1e4b5',wood)
        dot(x,65,6,gold,wood)
        dot(x-2,63,2,cream)
    for x in (18,157):
        tree(x,80,10)
    for x in (34,112):
        bed(x,89,29)


def alley():
    """城中村小路从南到北贯穿中心，晾衣杆和楼檐不挡住中央通行区。"""
    for v in range(3,91,5):
        rect(75,v,26,4,'#e8cba5')
        rect(77 if v%2 else 90,v,7,4,'#e2c39c')
    for x in (12,103):
        for i,y in enumerate((10,42)):
            building(x,y+7,59,41,'#ead2b6' if i else '#fbb87b','#aa7773')
            glass(x+5,y+18,18,11)
            glass(x+28,y+18,18,11)
            roof(x-1,y,60,14,*(
                ('#bd503b','#fd8b54','#733747') if (x+i)%2 else ('#5b7f93','#aacaad','#354a62')))
            vent(x+7,y+2)
            if i:
                rect(x+5,y+32,13,16,wood,ink)
                laundry(x+18,y+33)
        tree(x+6,91,9)
    sign('城中村',58,'#753247',cream,136)
    lamp(69,92)
    bed(28,87)
    bed(122,87)


def barbecue():
    """露天烧烤店：夜间由城市渲染器点亮灶火和串灯。"""
    outskirts()
    building(31,28,114,57,'#84424a','#512a44')
    roof(26,14,123,23,'#395479','#629099',ink)
    for x in (35,105):
        glass(x,53,34,28,'#8a4845','#ffb35b')
        rect(x,69,35,12,wood,ink)
        for j in range(6):
            u=x+4+j*5
            d.line((u,77,u+2,67),cream)
            for v in (68,71,74):
                rect(u,v,3,2,gold if j%2 else '#f6823d')
    door(59,True)
    rect(27,41,122,12,'#334162',ink)
    rect(29,43,118,1,plank)
    for x in range(34,148,12):
        lantern(x,52)
    sign('海湾烧烤',27,'#982942',cream)
    for x in (18,157):
        tree(x,82,10)
    board(52,76)
    bench(113,86)


def park():
    """海湾公园内的小桥、锦鲤池与花树。"""
    lawn(10,8,155,82)
    pool(25,22,126,42)
    for x in (34,67,104,139):
        for y in (25,61):
            dot(x,y,4,sea,jade)
            dot(x+4,y,2,'#ff94b5')
    for x,y in ((43,37),(62,49),(110,42),(135,52)):
        d.ellipse((x,y,x+6,y+3),cream)
        rect(x+2,y,3,3,'#fd713e')
        rect(x+7,y-1,2,4,cream)
    for v in range(17,73,5):
        rect(73,v,30,5,'#e19354',wood)
        rect(74,v+1,28,1,'#ffcf76')
    for x in (73,101):
        rect(x,16,3,56,ruby)
        for y in (16,32,48,64):
            rect(x-1,y,5,7,wood,ink)
            rect(x-1,y,5,2,gold)
    for x in (21,48,120,151):
        tree(x,28,11,x in (48,151))
    for x in (22,149):
        tree(x,69,11)
    for x in (33,119):
        bench(x,73)
    for x in (59,115):
        rect(x,66,4,22,plank,wood)
    sign('海湾公园',59,'#18645d',cream)
    bed(28,87)
    bed(121,87)


# 行列顺序是城市地图与图集之间的约定；每格固定随机种子，单独改楼不会改变别处的花木。
blocks = [apartment, breakfast, public_site, lambda: public_site(True),
          lambda: apartment(True), lambda: shop('兰州拉面'), lambda: shop('海湾奶茶'), office,
          station, lambda: shop('电动车行'), lambda: shop('炸鸡店'), mansion,
          alley, barbecue, lambda: office(True), park]
if __name__ == '__main__':
    for index, draw in enumerate(blocks):
        rng.seed(20261217 + index)
        tile = Image.new('RGBA', (W, H))
        d = ImageDraw.Draw(tile)
        walk()
        draw()
        atlas.paste(tile, ((index % 4)*W, (index // 4)*H))
    atlas.save(ROOT / 'assets/blocks.png')
