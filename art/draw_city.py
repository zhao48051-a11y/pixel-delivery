"""像素湾黄昏，按 560×320 的原始像素绘制城市、云、海、跨海大桥与近景栈道。"""
from pathlib import Path
from math import sin,cos,pi,exp
from random import Random
from PIL import Image,ImageDraw,ImageColor,ImageFilter
import numpy as np
out=Path(__file__).resolve().parents[1]/'assets'
W,H=560,320
sunx,suny=333,128
rng=Random(20261217)
r,choice=rng.randint,rng.choice
def rgb(c):
    """色板中的六位色号转 RGB。"""
    return np.array(ImageColor.getrgb('#'+c))
def mix(a,b,f):
    """对光线进行阶梯过渡，保留像素边缘。"""
    return tuple(np.rint(rgb(a)*(1-f)+rgb(b)*f).astype(int))

# 橙红的地平线往上过渡到蓝色天顶，日光只略微照亮周围云层。
knots=[(0,'385292'),(25,'6375b4'),(64,'c08ab3'),(91,'f69b94'),(130,'ffbe70'),(157,'ffe599'),(186,'fcb771')]
pixels=np.zeros((H,W,3),dtype='uint8')
for y in range(187):
    a,b=next((a,b) for a,b in zip(knots,knots[1:]) if a[0]<=y<=b[0])
    band=y//2*2
    c=np.array(mix(a[1],b[1],(band-a[0])/(b[0]-a[0])))
    glow=np.exp(-(((np.arange(W)-sunx)/113)**2+((y-suny)/68)**2))
    pixels[y]=np.minimum(255,c+np.round(glow[:,None]*13)/13*[24,38,0])
pic=Image.fromarray(pixels)
d=ImageDraw.Draw(pic)
def box(x,y,w,h,c):
    """矩形以宽高落像素，避免不同建筑的边缘互相多盖一列。"""
    if w>0 and h>0:d.rectangle((x,y,x+w-1,y+h-1),'#'+c)
def ink(pts,c,w=1):
    d.line(pts,'#'+c,width=w)
def orb(x,y,rad,col):
    d.ellipse((x-rad,y-rad,x+rad,y+rad),'#'+col)

def bank(x,y,w,h,near=False):
    """先刻出云朵的簇状轮廓，再逐层覆盖暖光、反光面及蓝灰色背光面。"""
    lumps=[(x+r(-w,w),y-r(0,h//3),r(h//5,h//2)) for _ in range(16)]
    lumps.extend([(x,y-h//2,h//2),(x-h//2,y-h//3,h//3)])
    shades=['ffdb95','f49b8b','bc7298','80568a','675489','645689'] if near else ['ffec9d','ffd982','ffb377','f89580','ec8b88','cc7894']
    for level,paint in enumerate(shades):
        for xx,yy,radius in lumps:
            cy=yy+(0,1,3,6,9,13)[level]*h//30
            cx=xx+(1 if x>sunx else -1)*round(level*radius*.18)
            if cy-radius>y:continue
            for row in range(cy-radius,min(y,cy+radius)+1):
                width=int((radius*radius-(row-cy)**2)**.5)
                box(cx-width,row,2*width+1,1,paint)
    for k in range(w//2):
        xx=x+r(-w,w)
        box(xx,y-r(-3,h//4),r(3,w//2+2),choice([1,1,2]),choice(shades[1:]))
    for k in range(w//5):
        xx=x+r(-w,w)
        box(xx,y+r(2,9),r(3,18),1,choice(shades[1:4]))
# 两侧的大朵积云留出标题及日轮所在的天窗。
for args in [(19,132,76,52),(146,121,29,22),(226,112,35,20),(492,125,107,62),(433,107,33,35),
             (558,71,61,65,True),(451,42,41,18,True),(482,19,31,19,True),(55,49,80,42,True),
             (3,81,36,29,True),(222,42,39,13,True)]:
    bank(*args)
for j in range(43):
    x=r(0,540);y=r(24,116)
    if abs(x-sunx)<44:continue
    box(x,y,r(3,25),1,choice(['fda891','ef9b9e','ffcb96','ffd88b']))
# 太阳边缘的暖光透过横向薄云。
for radius,c in [(34,'ffca61'),(31,'ffdc72'),(29,'fff6aa'),(28,'fffbc8')]:
    orb(sunx,suny,radius,c)
for k in range(3):
    line=134+k*6
    box(290,line,68+k*7,1+k,'ffda85')
    box(337,line+4,35,1,'ffcf79')
for x,y,w in [(204,81,44),(270,124,44),(345,114,54),(245,136,48),(371,72,33),(282,72,16)]:
    box(x,y,w,1,'ffd892')
    box(x+3,y-1,w//2,1,'ffe19b')
    box(x+8,y+2,w,1,'ffae81')
# 绵延的远山与密集的沿岸城市形成纵深。
for i,col in enumerate(['d88b94','bd7489','8a6285']):
    walk=0
    for x in range(W):
        walk=max(-5,min(5,walk+r(-1,1)))
        amp=min(1,abs(x-sunx)/120)
        top=167+i*6-int(amp*(12+10*sin(x/41+i*5)+6*sin(x/11)+4*cos(x/7)))+walk
        box(x,top,1,188-top,col)
def tower(x,bottom,w,h,layer):
    """写字楼分三层，窗玻璃反射夕阳，楼顶穿插天线、蓄水箱与广告牌。"""
    y=bottom-h
    face,edge,glass,shade,lit,top=[
        ('bf7383','ee9583','d3898c','aa637e','ffc682','faac89'),
        ('825782','d27b82','9b688b','754d76','ffa86e','e88b78'),
        ('44436c','925570','62537c','35345a','ffae60','dc7371'),
        ('24294b','503957','384167','1d2342','ffbb63','bb6362')
    ][layer]
    box(x,y,w,h,face)
    side=max(2,w//4)
    left=x<sunx
    box(x+w-side if left else x,y,side,h,edge)
    box(x,y,w,1,top)
    if r(0,3):
        box(x+1,y-2,w//2,2,face)
        box(x+1,y-2,w//2,1,top)
    if r(1,5)==3:
        poleheight=r(4,16)
        box(x+w//2,y-poleheight,1,poleheight,shade)
        box(x+w//2,y-poleheight,1,1,'ff6251')
    a,b=(x+1,x+w-side-1) if left else (x+side+1,x+w-1)
    step=choice([3,4,5])
    for yy in range(y+3,bottom,step):
        if step==4:box(a,yy,b-a,2,shade)
        for xx in range(a,b,3):
            if r(0,5)>0:
                box(xx,yy,2,step-2,choice([lit,glass,glass,shade,top,glass]))
        box(x+w-side if left else x+1,yy,side-1,1,choice([lit,edge,face]))
for start,end in [(0,286),(361,560)]:
    x=start
    while x<end:
        w=r(4,11)
        height=r(8,21)+int(abs(x-sunx)/16)
        tower(x,186,w,height,0)
        x+=w+r(0,3)
for start,end in [(0,255),(392,560)]:
    x=start
    while x<end:
        w=r(8,19)
        tower(x,189,w,r(15,37)+int(abs(x-sunx)/11),1)
        x+=w+r(0,8)
# 标志性的双塔、外墙的落日反光。
for x,w,h in [(18,29,88),(43,13,58),(88,18,77),(114,12,41),(182,14,50),(202,20,58),(217,13,42),
              (381,12,55),(410,22,72),(430,17,67),(462,18,90),(480,18,113),(504,25,73),(534,20,93)]:
    tower(x,191,w,h,2)
box(485,70,6,8,'534364')
box(487,51,1,20,'383653')
box(487,50,1,1,'ff875d')
for x in [481,484,490]:
    box(x,80,1,85,'d67266')
for x,y,w in [(464,109,13),(412,136,17),(91,122,10)]:
    box(x,y,w,3,'f8b766')
# 海面在日轮下形成金色倒影。亮点随波逐渐拉长。
for y in range(186,320):
    d.line((0,y,W-1,y),mix('c57282','303968',min(1,(y-186)/60)))
    for j in range(20):
        x=r(0,W)
        box(x,y,r(1,16),1,choice(['8a5272','d88079','754575','ff9f76','a65c78']))
    if y<252:
        for j in range(10):
            x=round(rng.gauss(sunx,21+(y-190)*.22))
            box(x,y,r(1,14),1,choice(['ffed89','ff9875','ffcd77','ffac68']))
# 沿水面悬索桥和通勤列车。
for x in [224,278,390,447]:
    box(x-2,179,5,22,'5c4267')
    box(x-2,199,9,3,'65426a')
    box(x,180,1,21,'fc9570')
for x in [278,390]:
    for u in [x-3,x+3]:
        box(u,143,3,37,'855267')
        box(u,142,3,2,'e17b67')
        box(u,145,1,34,'f39c71')
    box(x-2,149,7,2,'76476a')
    box(x-2,158,7,2,'76476a')
for x in range(212,450):
    t=abs(x-334)
    y=round(173-29*(t/56)**2) if t<56 else round(176-32*((116-t)/60)**2)
    box(x,y,1,1,'7b4561')
    if x%6==0:box(x,y,1,179-y,'985076')
box(212,178,240,1,'fa986b')
box(212,179,240,3,'6c4064')
box(212,181,240,1,'423754')
for x in range(216,448,11):
    box(x,175,1,3,'65485e')
    box(x,175,2,1,'ffcf76')
for x in [12,62,159,225,256,388,415,491,522]:
    tower(x,219,choice([13,19,23,28]),r(18,38),2)
# 高架两侧向画内延伸的楼体，保留夕阳正中的空隙。
for x,w,h in [(-17,44,129),(23,20,74),(41,19,49),(510,26,78),(526,38,121)]:
    tower(x,233,w,h,3)
# 杆线和街角路灯，电线下垂，左侧加强场景边框。
for x,top in [(16,63),(542,30)]:
    for offset in [4,19]:
        box(x-13,top+offset,29,3,'1b203d')
        for dx in [-11,-5,8,12]:box(x+dx,top+offset-3,2,3,'29233c')
    box(x,top,5,234-top,'20203c')
    box(x,top,1,234-top,'69405b')
    box(x-3,top+32,10,16,'242743')
    box(x-4,top+32,12,2,'3d4366')
    box(x-2,top+50,10,2,'16203a')
for off in [0,4,16]:
    for x in range(561):
        y=int(68+off+17*sin(pi*(x-16)/526)-.062*(x-16))
        if x<45 or x>440:
            delta=(x-16) if x<45 else (542-x)
            y=round(67+off-delta*1.17 - .008*delta**2) if x<45 else round(36+off-.0007*delta**2-.45*delta)
            box(x,y,1,2,'24213f')
# 欄杆后远树由蓝紫背光和赭色叶缘叠成，断开中央倒影。
for x in list(range(0,147,3))+list(range(477,560,3)):
    y=195+int(14*sin(x*.077))+r(-6,5)
    orb(x,y,r(4,14),'503555')
    orb(x,y+6,13,'2b2b4d')
    for _ in range(12):
        box(x+r(-6,6),y+r(-9,5),r(1,4),1,choice(['a65152','624463','ba5b4b','82465a']))
# 路面上保留车轮下的高光，近景用破损隔离线和阴影。
for y in range(235,320):
    d.line((0,y,559,y),mix('484367','141b38',min(1,(y-235)/63)))
for j in range(450):
    x,y=r(0,559),r(240,319)
    box(x,y,r(1,15),1,choice(['#35304e'.strip('#'),'232447','373555','494266']))
for x in range(-14,560,101):
    box(x,286,65,3,'92778b')
    box(x+3,286,57,1,'e29278')
    for j in range(6):box(x+r(0,58),r(286,288),r(1,6),1,'313453')
for y,c in [(211,'fba660'),(212,'43364f'),(213,'211e39'),(214,'20243c'),(223,'2e274a'),(224,'181e3f')]:
    box(0,y,W,1,c)
for x in range(-5,560,12):
    box(x,215,2,17,'1f223d')
    box(x+2,215,1,17,'774258')
    if (x+5)%60==0:
        box(x-1,209,6,25,'242541')
        box(x-1,209,6,1,'ffaa62')
        box(x+1,211,2,2,'ec9567')
box(0,232,560,2,'e78666')
box(0,234,560,8,'313050')
box(0,240,560,2,'191f40')
for x in range(0,560,29):
    box(x,234,1,7,'1c2240')
    box(x+1,235,1,6,'705072')
# 前景草丛只占角落，留出操作提示所在的路面。
for i in range(460):
    x=choice([r(0,96),r(479,560)])
    y=min(319,258+int(min(x,W-x)*.77)+r(-14,18))
    ink([(x,y+30),(x,y),(x+r(-7,7),y-5)],choice(['16213a','20213f','232749','303551']),2)
    if i%6==0:box(x,y,3,1,choice(['ed7640','eca35c','905475']))
pic.save(out/'sky.png')
