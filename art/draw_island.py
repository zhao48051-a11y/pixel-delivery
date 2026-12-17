"""绘制像素湾骑行地图。道路半宽、斜桥中心线、灯控路口和建筑门点直接读取游戏数据。"""
from pathlib import Path
import json
from math import cos, sin, hypot, pi
from random import Random
from collections import Counter

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# 沿用街区的树木与长椅笔法，不重复生成店面。
import draw_blocks as b


ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / 'world.js').read_text(encoding='utf-8')
city = json.JSONDecoder().raw_decode(source.split('const bayRoads =', 1)[1].strip())[0]
W, H = city['width'], city['height']
size = W, H
shape = H, W
rng = Random(213)
random = np.random.default_rng(33)
b.rng.seed(885)
r = rng.randint
pick = rng.choice
blue = '#36acda'
navy, ink, cream, jade = b.navy, b.ink, b.cream, b.jade
rect, dot = b.rect, b.dot
px = np.zeros((H,W,3), dtype=np.uint8)
yy, xx = np.indices(shape, dtype=np.int32)


def xy(p):
    """把路网对象转成同一张画布上的像素点。"""
    return p['x'], p['y']


def paint(where, color):
    """用指定的像素色覆盖地形掩模。"""
    px[where] = bytes_to_rgb(color)


def bytes_to_rgb(color):
    """将色板中的十六进制 RGB 还原为三通道整数。"""
    return tuple(bytes.fromhex(color[1:]))


def noise(step):
    """低频噪声以分块像素落笔，纹理固定，避免移动地图时地面闪烁。"""
    a = random.normal(0, 1, (H//step, W//step)).astype('f')
    return np.asarray(Image.fromarray(a).resize(size, Image.Resampling.BICUBIC))


# 六座主岛沿不同河口铺开，地形边界与路网分开；跨过水面的路段会自动变为桥。
coasts = [
    # 西北樱丘，东边早餐摊突向外海。
    [(65,185),(114,145),(197,127),(229,75),(286,56),(360,76),(393,60),(463,34),
     (586,21),(647,39),(672,108),(643,142),(676,168),(661,226),(611,261),(543,249),
     (493,268),(448,304),(388,309),(356,335),(294,345),(344,381),(319,440),(334,473),
     (310,545),(255,567),(143,571),(100,548),(68,507),(46,436),(36,357),(76,284)],
    # 中央岛，南岸的车行和食街俯瞰小港。
    [(396,373),(447,331),(539,313),(628,314),(694,350),(748,403),(752,470),(727,531),
     (753,588),(791,639),(801,698),(763,753),(686,747),(693,880),(642,949),(530,966),
     (463,925),(472,836),(509,794),(498,755),(441,737),(385,682),(393,586),(380,528),(391,442)],
    # 山岬与奶茶湾，中间留山坡和瞭望台。
    [(738,161),(800,107),(885,99),(950,72),(1012,97),(1029,165),(1004,222),(1029,291),
     (984,342),(1040,359),(1107,365),(1134,419),(1100,542),(1016,570),(903,563),
     (864,503),(880,444),(824,412),(798,354),(742,323),(736,250)],
    # 东部金融岛，向南延伸金色沙滩。
    [(1095,134),(1156,67),(1284,46),(1376,64),(1396,146),(1445,173),(1492,216),(1524,303),
     (1516,387),(1553,497),(1520,548),(1505,675),(1465,721),(1351,736),(1252,693),
     (1236,590),(1296,520),(1235,514),(1206,539),(1184,508),(1199,424),(1177,336),
     (1193,284),(1112,255),(1104,205)],
    # 南湾，科技塔和公园夹一弯新月沙洲。
    [(935,683),(983,619),(1055,611),(1126,634),(1178,696),(1219,777),(1350,787),
     (1392,831),(1448,906),(1428,977),(1346,1004),(1245,1034),(1159,1012),(1063,1047),
     (975,1047),(897,1080),(789,1059),(790,987),(827,871),(891,836),(907,784)],
    # 西南渔港，旧仓库与航标灯塔。
    [(83,694),(151,614),(211,598),(315,599),(357,646),(346,769),(325,795),
     (371,841),(379,952),(322,1035),(226,1057),(140,1012),(68,991),(36,894),(54,807)],
    # 外海礁屿。
    [(61,75),(97,56),(132,70),(98,113),(65,105)],
    [(1431,63),(1464,29),(1518,47),(1498,115),(1452,109)],
    [(497,1058),(601,1014),(641,1053),(608,1090),(501,1094)],
    [(834,633),(881,595),(901,630),(869,662)],
    [(1099,90),(1071,104),(1060,41),(1103,46)],
    [(412,1081),(446,1069),(470,1117),(415,1119)],
    [(1495,991),(1541,970),(1567,1001),(1558,1060),(1513,1048)]
]


def shore():
    """海岸折线先进行多尺度扰动，再按距离分出珊瑚、水沫、浅滩和草坡。"""
    land = Image.new('L', size)
    pen = ImageDraw.Draw(land)
    for poly in coasts:
        pen.polygon(poly, 255)
    # 保护建筑地基，不允许水纹进入店铺的台阶下方。
    for p in city['places']:
        x,y=xy(p)
        pen.rounded_rectangle((x-100,y-154,x+100,y+14),18,255)
    wave = noise(52)
    ripples = noise(9)
    speckle = noise(3)
    edge = np.asarray(land.filter(ImageFilter.GaussianBlur(17))).astype('f')
    edge += wave*23 + ripples*7 + speckle*3
    # 接近画布边缘时回到与游戏海面相同的颜色。
    margin = np.minimum.reduce((xx, yy, W-xx-1, H-yy-1))
    edge = np.minimum(edge, (margin-10)*10)
    paint(np.ones(shape,bool),blue)
    paint((edge>22) & (margin>15),'#2fbdd7')
    paint((edge>46) & (margin>14),'#4fd5ce')
    paint(edge>77,'#82e5cb')
    paint(edge>95,'#bbf4d5')
    paint(edge>108,'#f8ffe4')
    paint(edge>123,'#d39869')
    paint(edge>132,'#f6c377')
    paint(edge>149,'#ffe399')
    paint(edge>160,'#fff0b1')
    # 金色海滩在东南最宽，北侧主要是岩石台地。
    beach = ((xx>1090) & (yy>540)) | ((xx>719) & (yy>1020)) | ((xx>800)&(xx<966)&(yy<170))
    lawn = edge > (np.where(beach, 232, 182) - 5*wave)
    paint((~beach)&(edge>146),'#37657a')
    paint((~beach)&(edge>150),'#6d8c91')
    paint((~beach)&(edge>165),'#a5b393')
    paint(lawn,'#538c60')
    grass = lawn & np.roll(lawn,-4,axis=0)
    paint(grass,'#83cb72')
    paint(grass & (wave+speckle*.25>.35),'#9eda6b')
    paint(grass & (ripples+speckle>1.05),'#8fd567')
    paint(grass & (ripples+speckle<-1.1),'#71c079')
    return edge, grass, beach


def distances():
    """为每个像素找最近的道路线段及路程，用它画同宽弯道、虚线和连续外沿。"""
    radius = np.full(shape,999,dtype='f')
    travel = np.zeros(shape,dtype='f')
    short = np.zeros(shape,dtype=bool)
    nodes = Counter()
    for path in city['lines']:
        start = 0
        points = list(map(xy,path['points']))
        for (x,y),(u,v) in zip(points,points[1:]):
            if not path['alley']:
                nodes[x,y] += 1
                nodes[u,v] += 1
            box = np.s_[max(0,min(y,v)-80):max(y,v)+81,max(0,min(x,u)-80):max(x,u)+81]
            dx,dy=u-x,v-y
            length=hypot(dx,dy)
            if not length:
                continue
            ax,ay=xx[box]-x,yy[box]-y
            progress=np.clip((ax*dx+ay*dy)/length,0,length)
            dist=np.hypot(ax-dx*progress/length,ay-dy*progress/length)-path['width']
            update=dist<radius[box]
            radius[box][update]=dist[update]
            travel[box][update]=start+progress[update]
            short[box][update]=path['alley']
            start+=length
    for (x,y), count in nodes.items():
        if count>2:
            zone=np.s_[y-41:y+42,x-41:x+42]
            local=(xx[zone]-x)**2+(yy[zone]-y)**2
            travel[zone][local<39**2]=-1
    return radius, travel, short


def roads(edge, radius, position, short):
    """浅色石板路肩过海时改为双层钢梁，巷道则只使用窄砖面。"""
    sea = edge < 112
    bridge = edge < 181
    paint(np.roll((radius<9)&sea,(7,5),(0,1)),'#237a9c')
    paint(radius<10,'#4e6875')
    paint(radius<9,'#9a9aab')
    paint(radius<8,'#f3ecda')
    paint((radius<7)&(position%12<10),'#c4bfbb')
    paint((radius<7)&(radius>5)&(position%12<10),'#ddd8d1')
    paint((radius<10)&bridge,navy)
    paint((radius<8)&bridge,'#edf5d8')
    paint((radius<7)&bridge,'#82c5c9')
    paint((radius<5)&bridge,'#2c6182')
    paint((radius<3)&bridge,'#f8bd63')
    # 海桥护栏立柱与高光用同一条纵向步长，避免斜桥断裂。
    paint((radius<10)&bridge&(position%18<4),ink)
    paint((radius<8)&(radius>4)&bridge&(position%18<3),cream)
    paint(radius<1,navy)
    paint(radius<0,'#5e6a81')
    paint(radius<-1,'#535d76')
    paint((radius<-2)&(radius>-3.4)&~short,'#cad3cc')
    paint((radius<-3.5)&(radius>-4.8)&~short,'#434d66')
    paint((radius<-5)&bridge,'#596884')
    paint((radius<-21.6)&(position%22<12)&(position>=0)&~short,'#ffc560')
    paint((radius<0)&short,'#cbad90')
    paint((radius<0)&short&((yy%6==0)|((xx+(yy//6%2)*7)%14==0)),'#e7d8ae')
    return (radius<11)&bridge


def zebra():
    """只在红绿灯所在交叉口的出入口画斑马线，距离路口中心 35 至 45 像素。"""
    for signal in city['signals']:
        x,y=xy(signal)
        for path in city['lines']:
            pts=list(map(xy,path['points']))
            if (x,y) not in pts:
                continue
            j=pts.index((x,y))
            for i in (j-1,j+1):
                if i<0 or i>=len(pts):
                    continue
                dx,dy=pts[i][0]-x,pts[i][1]-y
                dist=hypot(dx,dy)
                dx,dy=dx/dist,dy/dist
                for a in range(-19,19,5):
                    d.polygon([(round(x+dx*t-dy*s),round(y+dy*t+dx*s)) for t,s in
                               [(35,a),(45,a),(45,a+2),(35,a+2)]],'#e2e7df')


def ground_details(edge, grass, beach, radius, short):
    """放置海波、浪花、草叶和路面磨痕。仅绘制种子固定的小笔触。"""
    for _ in range(32000):
        x,y=r(5,W-12),r(4,H-4)
        if radius[y,x]<-5:
            if not short[y,x]:
                rect(x,y,r(1,4),1,pick(['#606a80','#4e5871']))
        elif radius[y,x]>14:
            if grass[y,x]:
                rect(x,y,r(1,3),1,pick(['#abe06a','#5ba968','#78bd56']))
                if r(0,8)==0:
                    rect(x+1,y-1,1,2,pick([cream,'#ffc679','#dfedf5']))
            elif edge[y,x]<90:
                if r(1,3)==1:
                    rect(x,y,r(3,12),1,pick(['#57cddb','#69dbdb','#209fce']))
                    if r(1,4)==1:
                        rect(x+4,y-1,4,1,'#9ee8dc')
            elif beach[y,x]:
                rect(x,y,2,1,'#eeb773')
            elif edge[y,x]<115:
                rect(x,y,r(2,9),1,'#ecffe8')


def palm(x,y):
    """海岸上向风弯曲的椰树，叶片与树干的受光面朝左。"""
    d.ellipse((x-5,y-3,x+11,y+2),'#bb9c6b')
    for i in range(7):
        u=x-(i*i//6)
        rect(u-3,y-i*3-2,6,4,'#b06a47','#70434a')
        rect(u-2,y-i*3-1,2,2,'#ffe393')
    x-=6
    y-=19
    for k in (0,3,4,2,1,5):
        a=pi*k/3+.25
        for i in range(14):
            u=x+round(cos(a)*i*1.24)
            v=y+round(sin(a)*i - (13-i)*i*.13)
            radius=2 if i<11 else 1
            dot(u,v,radius,'#165f58')
            dot(u,v-1,radius-1,'#54bb58')
            rect(u-1,v-radius,2,1,'#b3df69')
    for dx in (-3,0,3):
        dot(x+dx,y-3+abs(dx)//2,2,'#b5794a',ink)


def parasol(x, y, color):
    """交错扇面阳伞与躺椅。"""
    for a in (x-12,x+5):
        rect(a+2,y+2,8,16,'#cc995d')
        rect(a,y,8,16,cream,navy)
        rect(a+2,y+1,2,14,color)
        rect(a+5,y+1,1,14,color)
        rect(a,y+4,8,1,navy)
    d.ellipse((x-10,y,x+14,y+9),'#bb9b6d')
    rect(x-1,y-6,3,14,navy)
    y-=6
    for n in range(8):
        q=n*pi/4
        d.polygon([(x,y)]+[(x+round(11*cos(a)),y+round(9*sin(a))) for a in (q,q+pi/4)],
                  color if n%2 else '#fff9e6')
        d.line([(x+round(11*cos(a)),y+round(9*sin(a))) for a in (q,q+pi/4)],navy)
    dot(x,y,2,cream,navy)


def lighthouse(x,y):
    """条纹航标塔配石砌基座、瞭望台与玻璃灯室。"""
    d.ellipse((x-17,y-7,x+20,y+5),navy,ink)
    d.ellipse((x-17,y-9,x+17,y+1),'#c7ccd0',ink)
    for k in range(4):
        u=12-k
        v=y-k*10
        fill,side=('#f25f43','#ac3347') if k%2 else ('#fff6dc','#aba6b8')
        rect(x-u,v-11,2*u,11,fill,ink)
        rect(x+u-6,v-10,5,9,side)
        rect(x-u+1,v-10,2,9,cream)
        if k>0:
            rect(x-4,v-7,5,6,sky_blue,ink)
    rect(x-4,y-11,8,10,navy,ink)
    rect(x-14,y-43,29,5,navy,ink)
    rect(x-13,y-42,27,1,cream)
    for u in range(x-13,x+15,4):
        rect(u,y-47,1,5,ink)
    rect(x-13,y-48,27,1,ink)
    rect(x-8,y-57,17,14,'#ffbd55',ink)
    for u in range(x-6,x+8,5):
        rect(u,y-56,3,11,'#fffaba')
    d.polygon([(x-11,y-56),(x,y-67),(x+11,y-56)],b.red,ink)
    rect(x-8,y-56,17,1,ink)
    rect(x-1,y-71,2,6,ink)
    dot(x,y-71,2,b.gold)


def turbine(x,y):
    """白色风轮和高亮风机轴，远眺也能看出位置。"""
    d.polygon([(x-4,y),(x-1,y-43),(x+1,y-43),(x+4,y)],'#cee7db',navy)
    rect(x-2,y-28,2,28,b.white)
    y-=40
    for i in range(3):
        a=i*2*pi/3-.4
        points=[(x+round(t*cos(a)+w*sin(a)),y+round(t*sin(a)-w*cos(a))) for t,w in
                [(1,0),(8,4),(28,1),(28,-1),(3,-1)]]
        d.polygon(points,b.white,'#527a9a')
        d.line((x+23*cos(a),y+23*sin(a),x+27*cos(a),y+27*sin(a)),b.red,2)
    dot(x,y,4,cream,navy)
    dot(x,y,2,b.red)


def pier(x,y,w,h):
    """浸水的木桩、分色木板与系缆柱。"""
    rect(x+4,y+5,w,h,'#286b81')
    rect(x,y,w,h,b.wood,ink)
    for u in range(x+1,x+w-2,5):
        rect(u,y+1,4,h-2,pick(['#d38953','#d99153','#e9a55f']))
        rect(u,y+1,1,h-2,'#ffca78')
    for u in range(x+2,x+w,15):
        for v in (y+1,y+h-2):
            dot(u,v,3,b.wood,ink)
            dot(u,v-2,2,cream,b.wood)


def ship(x,y,accent):
    """小渔船的船舷、驾驶台、救生圈及海面倒影。"""
    for c,dy in [('#207c9d',5),(ink,0)]:
        d.polygon([(x-24,y+dy-8),(x+17,y+dy-8),(x+30,y+dy-2),(x+18,y+dy+8),(x-22,y+dy+8)],c)
    d.polygon([(x-23,y-7),(x+17,y-7),(x+27,y-2),(x+17,y+4),(x-22,y+4)],cream)
    rect(x-20,y+5,38,2,accent)
    rect(x-18,y-10,20,13,b.white,ink)
    rect(x-20,y-13,24,6,accent,ink)
    for u in (x-16,x-10,x-4):
        rect(u,y-6,5,5,sky_blue,navy)
    for u in (x-22,x-9,x+3,x+15):
        dot(u,y+5,2,navy,ink)
    rect(x+6,y-21,1,23,ink)
    rect(x+7,y-20,6,4,accent)
    dot(x+15,y-2,4,b.red,ink)
    dot(x+15,y-2,2,cream)


def crate(x,y,col):
    """货柜码头的波纹钢箱。"""
    rect(x+2,y+3,26,15,navy)
    rect(x,y,26,16,col,ink)
    rect(x+1,y+1,24,2,cream)
    for u in range(x+3,x+24,4):
        rect(u,y+5,1,10,b.wood)
    rect(x+2,y+6,8,4,b.white)


def crane(x,y):
    """港机的桁架、驾驶台和垂入港池的吊钩。"""
    rect(x-11,y-5,24,7,navy,ink)
    rect(x-5,y-47,11,43,b.gold,ink)
    for v in range(y-43,y-5,9):
        d.line([(x-4,v),(x+4,v+4),(x-4,v+8)],b.wood,2)
    d.line([(x-22,y-42),(x,y-59),(x+52,y-42)],ink,2)
    rect(x-23,y-44,78,7,'#ffb23a',ink)
    for u in range(x-20,x+47,7):
        d.line([(u,y-43),(u+3,y-39),(u+6,y-43)],b.wood)
    rect(x-5,y-59,10,16,b.gold,ink)
    rect(x-3,y-57,3,12,cream)
    rect(x-7,y-46,21,16,'#f4a12a',ink)
    rect(x-5,y-44,17,9,'#49829c',ink)
    rect(x+1,y-44,1,9,ink)
    rect(x+49,y-38,1,22,ink)
    rect(x+46,y-19,7,5,b.gold,ink)
    d.line([(x+49,y-15),(x+49,y-11),(x+52,y-11),(x+52,y-14)],ink,2)


def cottages(x,y,color,trim,shade):
    """小型附属楼，屋檐保持与街区建筑相同的斜率。"""
    b.building(x,y+10,54,32,'#ffda98','#be7c6e')
    b.glass(x+6,y+24,13,11)
    b.glass(x+30,y+24,13,11)
    b.roof(x-3,y,59,20,color,trim,shade)
    rect(x+21,y+28,7,14,b.wood,ink)
    rect(x+22,y+29,4,5,cream)
    rect(x+21,y+41,10,2,navy)


def court(x,y):
    """学校旁是跑道和微型足球场。"""
    d.rounded_rectangle((x,y,x+118,y+49),22,'#c36f58',navy)
    for off in (2,5,8):
        d.rounded_rectangle((x+off,y+off,x+118-off,y+49-off),22-off,None,cream)
    rect(x+17,y+10,84,30,'#41b56f',cream)
    for i in range(6):
        rect(x+18+14*i,y+11,7,28,'#67c370')
    rect(x+59,y+10,1,30,cream)
    dot(x+59,y+25,7,None,cream)
    for i in (15,90):
        rect(x+i,y+18,13,16,None,cream)


def grove(space,grass):
    """在保留通行区和建筑间距的前提下，按区域生成适宜的植被。"""
    objects = []
    for _ in range(24000):
        x,y = r(22,W-20),r(40,H-19)
        if not space[y,x] or not grass[y,x]:
            continue
        size=r(7,16)
        left,top=x-size-2,y-2*size-4
        right,bottom=x+size+3,y+5
        if not space[top:bottom,left:right].all():
            continue
        # 樱丘与旧镇以粉色为主，东南的椰树沿着海岸分布。
        if y>540 and x>1140 and size>=12:
            objects.append((y,x,size,'palm'))
        elif x<450 and y<535 and r(0,3)!=0 or x>980 and y<220 and r(0,8)==0:
            objects.append((y,x,size,'pink'))
        else:
            objects.append((y,x,size,'green'))
        space[y-size-5:y+3,x-size+2:x+size-2]=False
    for y,x,size,style in sorted(objects):
        if style == 'palm':
            palm(x,y)
        else:
            b.tree(x,y,size,style=='pink')


sky_blue='#6accdc'


def bridge_detail(a,bp,tint,shine):
    """沿桥外侧画钢索和两根桥塔。立柱沿垂直方向上升，不进入车道。"""
    x,y=a
    u,v=bp
    length=hypot(u-x,v-y)
    dx,dy=(u-x)/length,(v-y)/length

    def post(t,h):
        """按桥面相对距离和高度换算塔柱像素坐标。"""
        return round(x+dx*t),round(y+dy*t-h)

    # 远侧桥梁的钢索下垂，近侧护栏由路网统一绘制，保证骑行视线。
    chain=[]
    for i in range(round(length)+1):
        sag=1-(2*i/length-1)**2
        height=27-22*sag
        chain.append(post(i,height))
        if i%8==0:
            d.line([post(i,height),post(i,0)],tint)
    d.line(chain,navy,3)
    d.line(chain,shine)
    d.line([post(0,0),post(length,0)],navy,3)
    d.line([post(0,1),post(length,1)],shine)
    for t in (0,length):
        a,c=post(t,0)
        rect(a-4,c-31,9,33,tint,ink)
        rect(a-3,c-30,2,30,shine)
        rect(a-1,c-26,3,21,b.ruby)
        for h in (29,18,7):
            rect(a-4,c-h,9,3,tint,ink)
            rect(a-3,c-h+1,7,1,cream)
        rect(a-6,c,13,5,navy,ink)
        rect(a-5,c,11,1,cream)
        dot(a,c-33,2,b.red,ink)
        rect(a-1,c-34,2,1,cream)


def west_rail(x,y,h):
    """竖向跨水道路两侧的短桥塔、锚栓和罗纹护栏。"""
    for n in (-1,1):
        a=x+n*29
        rect(a-2,y,5,h,'#9c4153',ink)
        rect(a-1,y,2,h,'#f8884d')
        for i in range(y,y+h,9):
            rect(a-3,i,7,3,cream,navy)
        for v in (y,y+h):
            rect(a-4,v-9,9,16,'#536581',ink)
            rect(a-3,v-9,2,13,'#b6d1cf')
            rect(a-3,v-9,7,3,cream)
            rect(a-2,v-6,5,4,b.red)
            rect(a-3,v,7,2,b.gold)


def parking():
    """泊在车行的小型厢式车和待租电瓶车；不与道路上的交通精灵重叠。"""
    for x,y,col in [(463,606,b.red),(496,619,cream),(496,632,'#51d4de'),(463,658,cream)]:
        rect(x+1,y+1,18,10,navy,ink)
        rect(x,y,18,9,col,ink)
        rect(x+1,y+1,15,1,b.white)
        rect(x+2,y+2,12,5,navy)
        rect(x+4,y+2,7,5,col)
        rect(x+4,y+2,7,1,b.white)
        rect(x+12,y+2,1,3,sky_blue)
        rect(x+16,y+2,1,2,b.gold)
        rect(x+16,y+6,1,1,b.gold)
    for y in (622,629,636,643):
        rect(463,y+1,15,4,navy)
        rect(463,y,14,3,ink)
        rect(464,y-2,5,5,b.gold,ink)
        rect(469,y-1,5,3,'#304e70')
        rect(474,y-3,1,8,ink)
        rect(474,y-1,3,4,b.gold)
    rect(511,656,2,16,ink)
    rect(506,645,12,14,'#247abd',ink)
    rect(509,648,2,8,b.white)
    rect(510,648,5,2,b.white)
    rect(514,649,1,4,b.white)
    rect(510,652,5,1,b.white)
    # 油漆箭头标明入口，停车位仍是不可骑行的装饰。
    d.line([(483,668),(487,663),(491,668)],cream,2)
    d.line([(487,663),(487,673)],cream,2)


def details():
    """码头外海的白鸥与建筑旁的长椅。"""
    for x,y in [(281,33),(709,108),(49,587),(821,565),(824,840),(1412,118),(639,1048),(1088,1060),(1158,1107)]:
        for dx,dy in [(0,0),(10,4),(16,-3)]:
            u,v=x+dx,y+dy
            d.line([(u-3,v+1),(u,v+3),(u+3,v+1)],'#2b91ab')
            d.line([(u-3,v),(u,v+2),(u+3,v)],b.white)
    b.bed(543,771,30)
    b.bed(620,771,30)
    for x in (464,723):
        b.lamp(x,686)
    # 半露在外海的礁石。
    for x,y in [(65,107),(83,116),(173,55),(476,1096),(529,1101),(1540,94),
                (893,630),(839,645),(842,646),(852,655),(888,610),(614,1013)]:
        d.ellipse((x-7,y-2,x+7,y+3),'#8fead9')
        d.polygon([(x-6,y+1),(x-3,y-4),(x+2,y-4),(x+5,y+1)],navy)
        rect(x-3,y-4,5,2,'#a6b5b0')


def landmarks():
    """各岛的美术地标，和可互动的十六个店铺错开。"""
    # 樱丘：小型山寺、朱色门廊、通往出租屋的石阶。
    for y in range(118,150,4):
        rect(296,y,28,4,'#ac947d',navy)
        rect(297,y,26,2,'#f0dfb5')
    cottages(281,76,'#4b5791','#89c5c7',ink)
    for u in (298,318):
        rect(u,119,4,19,b.red,b.ruby)
        rect(u,134,4,4,navy)
    rect(290,118,40,3,ink)
    rect(292,121,36,2,b.red)
    rect(294,126,32,2,b.ruby)
    b.lantern(293,122)
    b.lantern(325,122)
    for x in (295,341):
        b.tree(x,137,12,True)
    lighthouse(92,90)
    turbine(1480,88)
    turbine(537,1072)
    turbine(595,1060)
    turbine(1083,78)
    # 学校后场与科技园的附属设施。
    court(847,326)
    b.bench(826,334)
    for x in (1204,1274,1344):
        b.building(x,260,64,36,'#7392a6',navy)
        b.glass(x+3,282,51,11)
        rect(x-1,255,66,25,'#b1c9ce',navy)
        rect(x+3,259,58,17,'#74879f',navy)
        b.vent(x+7,261)
        b.vent(x+25,261)
    # 车行西侧是小工棚与充电车位，不绘制可误认作障碍物的在途车辆。
    cottages(459,542,'#478e96','#9de5ba',navy)
    rect(456,598,63,78,'#b4b4af',navy)
    rect(459,601,57,72,'#76879a')
    for y in range(604,675,13):
        rect(460,y,21,1,cream)
        rect(495,y,20,1,cream)
        if y<672:
            rect(461,y+3,2,7,'#fff299')
            rect(512,y+3,2,7,'#fff299')
    for y in range(607,667,13):
        rect(487,y,1,6,b.gold)
    parking()
    b.bed(466,586,36)
    for x in (465,510):
        b.lamp(x,677)
    b.bench(532,539)
    b.bench(578,539)
    b.bed(558,537,18)
    # 渔港吊机、栈桥与货柜。
    pier(327,821,75,22)
    pier(365,862,57,18)
    pier(270,807,72,34)
    for u,v,col in [(275,814,b.red),(307,810,'#538db7'),(281,828,b.gold),(359,822,'#1eb08d')]:
        crate(u,v,col)
    crane(343,848)
    ship(398,895,b.red)
    ship(425,817,'#359b9b')
    lighthouse(155,881)
    pier(657,863,39,14)
    # 东南岸休闲沙滩、观景木台和棕榈。
    for x,y,c in [(881,119,b.red),(934,102,jade),(1192,1005,b.red),(1248,1003,'#308bd6'),
                  (1304,993,b.red),(1262,649,'#ff7e51'),(1533,1005,b.red)]:
        parasol(x,y,c)
    for x,y in [(1222,1016),(1292,1003),(1518,1031),(1548,1022),(1254,624),(973,133)]:
        palm(x,y)
    pier(1359,766,23,47)
    pier(1329,759,83,19)
    for x in (1337,1380):
        b.bench(x,761)
    # 依河道宽度摆放渔艇，窄巷只放小型浮标。
    ship(560,278,'#379899')
    ship(946,591,b.red)
    ship(144,101,'#2785c9')
    ship(670,1019,b.red)
    ship(1185,23,'#379899')
    for x,y in [(352,429),(808,408),(1061,332),(431,869),(1309,755),(1082,1116),(1414,105)]:
        d.ellipse((x-9,y-2,x+9,y+4),'#9ce3df')
        dot(x,y,4,b.red,navy)
        rect(x-4,y-1,9,2,b.white)
        rect(x,y-9,1,7,navy)
        dot(x,y-10,2,b.red)


def blocks(radius,short):
    """按门点粘贴十六处建筑，斜路处裁掉重叠的地基，保留城中村小巷自身的石板路。"""
    tiles=Image.open(ROOT / 'assets/blocks.png')
    for i,p in enumerate(city['places']):
        x,y=xy(p)
        u,v=i%4*176,i//4*112
        zone=np.s_[y-144:y-32,x-88:x+88]
        visible=(radius[zone]>5) | short[zone]
        mask=Image.fromarray(visible.astype('uint8')*255)
        image.paste(tiles.crop((u,v,u+176,v+112)),(x-88,y-144),mask)


if __name__ == '__main__':
    edge, grass, beach=shore()
    radius, position, short=distances()
    bridge=roads(edge,radius,position,short)
    image=Image.fromarray(px)
    d=b.d=ImageDraw.Draw(image)
    ground_details(edge,grass,beach,radius,short)
    # 给车道、招牌和手绘地标预留空间，避免随机树木盖住画面重点。
    space=radius>12
    for p in city['places']:
        x,y=xy(p)
        space[y-145:y-30,x-89:x+89]=False
    for x,y,w,h in [(275,72,71,78),(833,324,133,52),(1198,255,208,45),
                    (455,540,69,138),(531,531,73,17),(263,776,96,71),(131,811,43,70),
                    (1354,755,61,49),(1205,988,133,44)]:
        space[y:y+h,x:x+w]=False
    grove(space,grass)
    landmarks()
    details()
    bridge_detail((816,686),(890,706),'#dd523e','#ffb963')
    bridge_detail((755,452),(827,457),'#ed6144','#ffd071')
    west_rail(410,336,90)
    west_rail(410,541,100)
    west_rail(690,358,66)
    zebra()
    blocks(radius,short)
    image.save(ROOT / 'assets/island.png')
