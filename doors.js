// 下车后最后一百米。只走路、问路和找人；真正的改址、取消、剧情和收钱仍由街上的订单处理。
const doors = (() => {
  'use strict';
  const ink='#202641',navy='#394765',paper='#fff7de',gold='#ffcf56',teal='#238b85',red='#c44745';
  const xs=[56,160,264]; // 三扇门中心线，留足触屏点击空间。

  // 按订单当前送达点创建场景。state 只记本次登楼的进度，改址后由步行引擎分配新的一份。
  function scene(api) {
    const {r,o,state:s,player,rect:b,text,person}=api;
    const id=o.to, name=dispatch.title(id);
    const cached=r.skills.includes(3) && r.doors.includes(id);
    const sample=o.id%3; // 号码、衣服颜色从订单号确定，退出再进仍是同一位顾客。
    // 互动坐标取骑手站位；门窗从墙顶算起，人物只覆盖自己所在的一小块。
    const spot=(x,y,label,act,lit=false)=>({x,y,label,act,lit,top:y>120?y-36:10,radius:33});
    const action=(label,act)=>({label,act});

    // 换楼层或开门时玩家从下一段路底部继续，禁止旧的自动寻路穿过关卡。
    function enter(stage) {
      s.stage=stage;
      api.move(160,151);
      api.play('confirm');
      api.save();
      api.refresh();
    }
    // 走错门只损失游戏时间，仍可原地修正；未完成的订单绝不交给结算。
    function wrong(message) {
      api.advance(1);
      api.play('back');
      api.say(message+' · 耽误 1 分钟');
    }
    // 室内已经实际走过，去掉原来一键送达的模拟进楼耗时。快速按钮则沿用旧规则。
    function deliver() {
      o.stairs=0;
      api.finish();
    }
    // 缓存过的正确点位高亮，首次登门仍能从备注或 NPC 对话判断去处。
    function pick(i,label,answer,miss,y=96) {
      return spot(xs[i],y,label,i===answer?deliver:()=>wrong(miss),cached && i===answer);
    }

    // 同一套像素砖、蓝玻璃和阴影贯穿楼道、院墙与办公室，便于玩家看清脚下可走范围。
    function floor(c,tile='#dcd8c7',joint='#bbb9b5') {
      b(c,0,59,320,121,joint);
      for(let y=60;y<180;y+=12) for(let x=y%24?0:-12;x<320;x+=24){
        b(c,x,y,23,11,tile);
        b(c,x,y,22,1,'#ffffff49');
        if((x+y)%5===0)b(c,x+4,y+6,3,1,joint);
      }
      b(c,0,59,320,6,'#2b34502b');
    }
    function windowPane(c,x,y,w=29,h=23) {
      b(c,x-1,y-1,w+2,h+3,ink); b(c,x,y,w,h,'#47779d');
      b(c,x+1,y+2,w-2,Math.floor(h*.55),'#7ec6da');
      for(let k=0;k<6;k++) b(c,x+4+k*2,y+13-k*2,4,2,'#bfeff0');
      b(c,x+Math.floor(w/2),y,2,h,navy); b(c,x,y+h,w,2,paper);
    }
    // 花盆是可穿过的边缘装饰，不会卡住从按钮或触屏自动走来的小人。
    function planter(c,x,y) {
      b(c,x-12,y,24,3,'#2125404a');
      b(c,x-11,y-9,22,10,ink);b(c,x-10,y-8,20,7,'#b05a3c');
      b(c,x-11,y-8,21,2,'#f1a758');
      for(let i=-1;i<=1;i++) {
        const u=x+i*7-4,v=y-15+Math.abs(i)*3;
        b(c,u-1,v,10,5,ink);b(c,u,v-2,8,6,'#226b59');
        b(c,u,v-2,6,4,'#6fc453');b(c,u+1,v-4,3,3,i?gold:'#ff7782');
      }
    }
    // 三扇门既能表现远处楼栋，也可切为近景住户防盗门，室外才有玻璃窗和防雨沿。
    function row(c,wall,trim,inside=false) {
      b(c,0,0,320,60,wall);
      floor(c);
      for(const x of xs) {
        b(c,x-52,0,3,59,'#23294744');b(c,x-49,0,1,59,'#ffffff66');
        if(!inside) {
          for(const dx of [-45,20]) windowPane(c,x+dx,22,23,20);
        } else {
          b(c,x+23,26,7,11,navy);b(c,x+25,28,3,3,gold);
          b(c,x-41,33,13,12,ink);b(c,x-40,34,11,10,red);b(c,x-39,36,9,2,paper);
        }
        b(c,x-17,10,34,51,ink);b(c,x-15,12,30,47,trim);
        b(c,x-13,14,26,43,'#ffffff25');b(c,x-12,15,24,20,inside?'#462e4750':navy);
        if(!inside) { b(c,x-10,17,20,16,'#5aa5c2');b(c,x-1,15,2,40,ink); }
        b(c,x+8,38,4,2,gold);b(c,x-20,61,40,3,navy);
        b(c,x-9,69,18,7,trim);b(c,x-7,70,14,1,'#ffdf98');
      }
      b(c,0,0,320,6,navy);b(c,0,1,320,2,trim);
      for(const x of [16,108,212,304])planter(c,x,80);
    }

    // 背景天际线、草坪和白色围栏。校门、野餐地、门岗按各自位置再叠加标志物。
    function yard(c) {
      b(c,0,0,320,58,'#72cdf0'); b(c,12,12,51,6,paper);b(c,26,8,19,4,paper);
      b(c,240,8,41,5,paper); b(c,257,5,16,3,paper);
      for(let x=0;x<320;x+=19) {
        const y=10+(x*3)%21;
        b(c,x,y,18,38,'#64a5c7');
        for(let u=2;u<15;u+=5) b(c,x+u,y+4,3,6,'#97e1e0');
        b(c,x-3,35-y%6,21,15,'#4baf67');
      }
      b(c,0,44,320,32,'#358353');
      for(let x=0;x<320;x+=8) b(c,x,41,3,18,paper);
      b(c,0,44,320,3,'#d6edf2'); b(c,0,56,320,2,paper);
      floor(c,'#e0d4bc','#bdb5a7');
    }

    // 狗头朝追逐方向翻转，腿交替腾空，停下时也会摇尾巴。
    function puppy(c,d,t) {
      c.save();
      c.translate(Math.round(d.x),Math.round(d.y));
      c.scale(d.right?1:-1,1);
      const paw=d.active && Math.sin(t*20)>0 ? 2 : 0;
      b(c,-13,0,26,3,'#35364a4a');
      b(c,-11,-5,4,5,ink);b(c,4,-5,4,5,ink);
      b(c,-7,-5,3,5-paw,ink);b(c,1,-5,3,3+paw,ink);
      b(c,-13,-12,22,10,ink);b(c,-12,-11,20,7,'#e98737');
      b(c,-12,-7,18,3,'#ffedb3');b(c,2,-12,3,9,red);
      b(c,-16,-12,5,5,ink);b(c,-17,-15+Math.round(Math.sin(t*9)),4,6,'#e98737');
      b(c,2,-18,12,12,ink);b(c,12,-13,5,6,ink);b(c,4,-17,9,10,'#ffb855');
      b(c,2,-20,5,7,ink);b(c,10,-15,2,3,ink);b(c,11,-11,5,3,paper);
      b(c,15,-13,3,3,ink);b(c,12,-8,2,3,'#f65a60');
      if(d.active) {b(c,7,-33,3,7,red);b(c,7,-24,3,3,red);}
      c.restore();
    }

    // 南门是小狗的领地。踏进或主动调查都会触发实追，跑出院门即脱身；追上只罚一次。
    function gate() {
      const d={x:287,y:103,right:false,active:false,bark:1.1};
      function chase() {
        if(d.active || s.dogGone) return;
        d.active=true;
        // 追逐时才突出逃生方向，点北门或按 E 仍需骑手实际跑到门口。
        scene.primary=scene.spots[0];
        scene.urgent=true;
        scene.hint='小狗追来了！点左边北门或按 E 跑开。';
        api.play('ping');api.say('汪！快往左边北门跑！');
      }
      const scene={
        title:'老小区 · 从哪儿进？',hint:'「3 栋 502，走北门！南门那条狗追外卖员。」',
        spots:[{...spot(56,99,'北门',()=>enter('blocks'),cached),prompt:'跑向北门'},spot(264,99,'南门',()=>{
          if(s.dogGone) api.say('门上了锁。北门在左边！'); else chase();
        })],
        update(dt) {
          if(s.dogGone)return;
          if(Math.hypot(player.x-264,player.y-99)<24) chase();
          if(!d.active)return;
          // 先叫一声再追，给触屏玩家时间去点北门。
          if(d.bark>0){d.bark-=dt;return;}
          const dx=player.x-d.x,dy=player.y-d.y,dist=Math.hypot(dx,dy);
          if(dist<13) {
            s.dogGone=true;
            scene.urgent=false;
            scene.hint='狗被拉住了。走北门，找 3 栋 502。';
            api.move(132,145);wrong('「旺财！松开他的裤脚！」快走北门');
            api.save();
          } else {
            const step=Math.min(1,dt*64/dist);
            d.x+=dx*step;d.y+=dy*step;d.right=dx>0;
          }
        },
        draw(c,t) {
          yard(c);
          for(const x of [56,264]) {
            b(c,x-33,19,66,46,ink);b(c,x-30,21,60,42,'#b86045');b(c,x-23,29,46,34,ink);
            b(c,x-21,31,42,31,x===56?'#427862':navy);
            for(let k=-35;k<36;k+=6)b(c,x+k,13,5,9,red);
            b(c,x-38,21,77,3,ink); b(c,x-37,19,74,2,'#f98043');
            if(x===264) for(let k=-19;k<21;k+=6)b(c,x+k,30,2,32,'#b5bfca');
          }
          windowPane(c,120,17,80,30);
          b(c,119,42,82,18,'#894e48');text(c,'幸福里',160,51,paper);
          for(const x of [16,100,220,304])planter(c,x,82);
          if(!s.dogGone) puppy(c,d,t);
        }
      };
      return scene;
    }

    // 楼栋和住户分别核对，门牌错误时不会误交餐或重新收取爬楼耗时。
    function flats(luxury) {
      const atDoor=s.stage==='hall', number=luxury?101:502;
      const labels=atDoor?(luxury?['102','103','101']:['501','502','503']):
        (luxury?['6 栋','5 栋','7 栋']:['1 栋','2 栋','3 栋']);
      const goal=atDoor?String(number):(luxury?'6 栋':'3 栋');
      return {
        title:name+' · '+(atDoor?(luxury?'一楼':'五楼'):'找楼栋'),
        hint:atDoor?'「到了！敲一下 '+number+' 的门，别按隔壁的。」':
          (luxury?'「北门直走，6 栋 101。」':'「3 栋 502，电梯坏了，只能走楼梯。」'),
        spots:labels.map((label,i)=>spot(xs[i],100,label,()=>{
          if(label!==goal)return wrong(atDoor?'大爷：「我牙不好，没点这份。」':'这栋不对，再看看门口的楼号');
          if(atDoor)return deliver();
          enter(luxury?'hall':'stairs');
        },cached && label===goal)),
        draw(c) { row(c,luxury?'#f4d89f':'#d2a285',luxury?teal:'#974749',atDoor); }
      };
    }

    // 每段楼梯代表一层，上完最后一级才扣体力；途中离开不重复扣费。
    function stairs() {
      let elapsed=0;
      function top() {
        api.advance(cached?1:2);
        r.energy=Math.max(0,r.energy-1);
        o.stairs=0;
        enter('hall');
        api.say('一口气爬上五楼，体力 −1。找 502！');
      }
      // 点击和自动到顶共用结算，提前跳过动画也只结算一次。
      const end={...spot(272,86,'5 楼',top,true),instant:true,prompt:'跳过动画'};
      return {
        title:'3 栋 · 爬楼梯',hint:'上楼后找 502，点「5 楼」或按 E 跳过动画。',
        spots:[end],primary:end,
        update(dt) {
          elapsed+=dt;
          if(elapsed>=1.7)return top();
          const i=Math.floor(elapsed*10);
          api.move(48+i*14,153-4*i-(i%2));
        },
        draw(c) {
          b(c,0,0,320,180,'#efc591');b(c,0,81,320,99,teal);
          for(let x=16;x<320;x+=72)windowPane(c,x,9,44,30);
          for(let i=0;i<=16;i++) {
            const x=40+i*14,y=154-4*i;
            b(c,x,y,14,180-y,navy);b(c,x,y,14,5,'#b3abb0');b(c,x,y,14,2,paper);
            b(c,x,y-45,14,4,'#9c433e');
            if(i%4===0){
              b(c,x,y-42,3,42,ink);
              b(c,x-6,y-66,26,16,navy);text(c,(1+i/4)+'F',x+7,y-58,gold);
            }
          }
          b(c,278,89,42,91,navy);b(c,278,89,42,2,paper);
        }
      };
    }

    // 云顶豪庭：第一次要向门岗报出本单尾号。熟人直接进院，陌生人可看登记牌再作答。
    function security() {
      const codes=['037','105','279'];
      const checked=s.stage==='register';
      function register(i) {
        if(i!==sample)return wrong('保安：「请核对骑手单号。」');
        neighbors.greet(r,'guard');
        enter('blocks');api.say('登记成功 · 找 6 栋 101');
      }
      return {
        title:'云顶豪庭 · '+(checked?'登记':'北门'),select:checked?'选尾号':null,
        hint:checked?'「尾号 '+codes[sample]+'，在登记机上选这个号码。」':'「门禁要登记，先点保安亭，再去 6 栋 101。」',
        spots:[spot(82,99,'保安亭',()=>checked?api.say('在下方选本单尾号。'):enter('register'),!checked),
          spot(231,96,'门禁',()=>api.say('红灯亮着，先去左边保安亭登记。'))],
        actions:checked?codes.map((code,i)=>action('尾号 '+code,()=>register(i))):[],
        draw(c) {
          yard(c);
          b(c,31,7,102,63,ink);b(c,33,9,98,59,'#d1bf88');windowPane(c,39,15,85,35);
          b(c,25,4,114,7,navy);b(c,26,4,112,2,gold);
          person(c,82,51,'#2e68ac');b(c,73,26,18,4,navy);b(c,80,27,5,2,gold);
          b(c,39,48,85,4,ink); b(c,102,37,14,11,navy);b(c,104,39,10,7,'#6be5cd');
          b(c,169,29,17,43,ink);b(c,171,31,13,39,gold);
          b(c,174,34,7,6,red);b(c,182,47,104,9,ink);b(c,183,48,102,7,paper);
          for(let x=184;x<281;x+=16)b(c,x,48,8,7,red);
          planter(c,16,88);planter(c,302,88);
        }
      };
    }

    // 写字楼的两部电梯分别停靠 A 座和 B 座；叫梯后请玩家自己挑楼层，目的楼层由收货地址决定。
    function lift(former) {
      const unit=former?'A 座':'B 座',target=former?8:12;
      const riding=s.stage==='lift',waiting=s.stage==='waiting';
      let wait=0;
      const floors=[8,10,12];
      function call(correct) {
        if(!correct)return wrong('电梯不通，去 '+unit+' 那部');
        if(riding)return api.say('电梯到了，点下方 '+target+' 楼按钮。');
        if(!waiting)enter('waiting');
      }
      return {
        title:name+' · '+(riding?'选楼层':waiting?'等电梯':'电梯厅'),
        hint:(riding?'点下方楼层按钮':waiting?'电梯正在下行，请稍等':'点对应电梯叫梯')+' · '+unit+' '+target+' 楼'+(former?'，给研发组送下午茶。':'，送到前台。'),
        update(dt) {
          // 到梯后才显示选层按钮，等候期间重复按同一部电梯不会重新排队。
          if(!waiting)return;
          wait+=dt;
          if(wait>=.95){
            // 已实等到电梯，之后即使改用快速送达也不再收整段等梯时间。
            o.stairs=0;
            api.advance(1);enter('lift');api.play('ping');
          }
        },
        spots:[spot(83,97,'A 座',()=>call(former),cached && former),
          spot(237,97,'B 座',()=>call(!former),cached && !former)],
        select:riding?'选楼层':null,
        actions:riding?floors.map(n=>action(n+' 楼',()=>{
          if(n!==target)return wrong('这层是财务室，回电梯再选一次');
          enter('office');
        })):[],
        draw(c,t) {
          b(c,0,0,320,60,'#758ba9');floor(c,'#cadde5','#9eb4c3');
          for(let x=0;x<320;x+=26)b(c,x,0,1,59,navy);
          for(const x of [83,237]) {
            const open=riding && (x===83)===former;
            b(c,x-34,10,68,52,ink); b(c,x-32,12,64,48,'#bdcddb');
            b(c,x-29,13,58,46,open?navy:'#8195ad');
            if(open) {
              b(c,x-26,14,52,35,'#f2d593');b(c,x-26,35,52,3,'#a16e4b');
              b(c,x-21,15,42,3,paper);
            } else {
              b(c,x-1,14,2,46,ink);b(c,x-24,14,4,45,'#adbdc9');
            }
            const display=waiting && (x===83)===former?'↓ '+Math.max(1,6-Math.floor(wait*6)):'↑ '+(2+Math.floor(t)%7);
            b(c,x-18,0,36,14,ink);text(c,open?'1F':display,x,7,open?'#70ff99':gold);
            b(c,x+37,30,7,14,ink);b(c,x+39,32,3,4,gold);b(c,x+39,38,3,4,red);
          }
          planter(c,160,69);
        }
      };
    }

    // 前公司保留原工位彩蛋；走到接收人身边才触发已有前同事、老板或修电脑事件。
    function office(former) {
      const labels=former?['老工位','研发组','会议室']:['会议室','茶水间','前台'];
      return {
        title:name+(former?' · 8 楼':' · 12 楼'),
        hint:former?'「把奶茶送到研发组。左边是你从前的工位。」':'「放在最右边的前台。顺便问个网络问题……」',
        spots:labels.map((label,i)=>former && !i ?
          spot(xs[i],108,label,()=>api.say('屏保还写着你的座右铭：「本地跑着没问题。」')):
          pick(i,label,former?1:2,'门上写着「正在开会，禁止投喂」',108)),
        draw(c,t) {
          b(c,0,0,320,60,'#456688');floor(c,'#a7c1ca','#87a5b8');
          for(let x=6;x<320;x+=52)windowPane(c,x,5,46,33);
          for(const x of xs) {
            const y=53;
            if(!former || x!==56)person(c,x+18,y+8,x===160?'#788ded':teal);
            b(c,x-38,y+4,76,17,ink);b(c,x-37,y+9,74,10,'#ab5e47');b(c,x-37,y+5,74,6,'#f0b568');
            b(c,x-23,y-13,25,17,ink);b(c,x-13,y+4,4,3,ink);
            for(let i=0;i<4;i++)b(c,x-20,y-10+i*3,5+(x+i)%9,1,i%2?gold:'#5bddda');
            if(Math.sin(t*5)>0)b(c,x-14,y-1,2,1,paper);
            b(c,x+28,y,7,6,paper);b(c,x+29,y,5,1,'#6e483e');
          }
          planter(c,109,83);planter(c,211,83);
        }
      };
    }

    // 城中村的门牌会随订单变化，第一次要找街坊确认，之后能按地址缓存直接走。
    function alley() {
      const names=['桂花巷','石桥巷','海风巷'];
      const known=cached || s.asked;
      return {
        title:'城中村 · 巷口',
        hint:known?'阿婆：「去'+names[sample]+'，门口晒着蓝衬衫的那家。」':'「门牌模糊了。点左下角阿婆，问问收件人住哪条巷。」',
        spots:[...names.map((label,i)=>spot(xs[i],86,label,()=>{
          if(!known)return api.say('同名的有三户！先问左下角阿婆。');
          if(i!==sample)return wrong('走进别人家厨房了，快退出来');
          deliver();
        },known && i===sample)),spot(49,157,'问阿婆',()=>{
          s.asked=true;api.refresh();api.say('阿婆指着'+names[sample]+'：「就这儿！」');
        },!known)],
        draw(c) {
          row(c,'#c6aaa0','#88533c');
          for(let i=0;i<3;i++) {
            const x=xs[i];
            b(c,x-48,13,96,1,ink);
            for(const u of [-38,-22,12]) {
              const color=known && i===sample && u===12?'#2897ff':u<0?paper:'#f4877c';
              b(c,x+u,14,13,5,color); b(c,x+u+3,17,7,9,color);
            }
          }
          person(c,49,158,red,'#dee6da');
          b(c,7,143,30,15,'#8b573f');b(c,6,141,32,4,gold);
          for(let x=9;x<36;x+=6)b(c,x,137,5,5,teal);
        }
      };
    }

    // 住院部前有一队横穿走廊的路人。看准空隙再走，碰上时只礼让一次，不会反复罚时。
    function hospital() {
      const crowd=[0,1,2,3].map(i=>({x:45+i*90,y:118+i%2*8}));
      return {
        title:'海湾医院 · 院内导诊',
        hint:'「送到住院部，走廊里有人经过，等个空当再走。」',
        spots:['急诊','门诊','住院部'].map((label,i)=>pick(i,label,2,'护士：「住院部在右边。」',88)),
        update(dt) {
          for(const p of crowd) {
            p.x=(p.x+16+dt*48)%360-16;
            if(!s.yielded && Math.hypot(player.x-p.x,player.y-p.y)<13) {
              s.yielded=true;api.advance(1);api.say('侧身让路 · 耽误 1 分钟');
            }
          }
        },
        draw(c) {
          row(c,'#e9efdf',teal);
          b(c,141,1,38,21,paper);b(c,157,3,6,17,red);b(c,152,8,16,6,red);
          b(c,0,110,320,3,teal);b(c,0,135,320,3,teal);
          crowd.forEach((p,i)=>person(c,p.x,p.y,i%2?paper:'#6c9ec2'));
        }
      };
    }

    // 学校靠帽子和接头人认领，公园靠太阳伞，改址至烧烤摊则靠桌号核对。
    function rendezvous() {
      const school=id===2, barbecue=id===13;
      const colors=['#f95b4d','#259dff','#59c748'];
      const labels=school?['红帽子','蓝帽子','绿帽子']:barbecue?['1 号桌','2 号桌','3 号桌']:['红伞','蓝伞','绿伞'];
      const hint=school?'「校门口，戴'+labels[sample]+'的同学来拿炸鸡。」':
        barbecue?'「改到'+labels[sample]+'，就靠着夜市那排灯笼。」':'「草坪野餐，我在'+labels[sample]+'下面等你。」';
      return {
        title:name+' · 找收餐人',hint,
        // 标签抬高，让帽子颜色本身也能作为识别线索。
        spots:labels.map((label,i)=>({...pick(i,label,sample,'「不是我的，看看旁边那位？」',110),labelY:65,top:school||barbecue?76:20})),
        draw(c,t) {
          yard(c);
          if(school) {
            b(c,57,2,206,29,ink);b(c,59,4,202,25,'#b45f46');
            for(const x of [73,113,180,220])windowPane(c,x,7,27,16);
            b(c,146,1,28,28,ink);b(c,148,3,24,24,paper);
            b(c,159,6,2,10,ink);b(c,159,14,7,2,ink);
            b(c,91,32,138,20,ink);b(c,93,34,134,16,red);text(c,'像 素 小 学',160,42,paper);
          } else if(barbecue) {
            b(c,0,0,320,58,'#283857');b(c,0,15,320,2,ink);
            for(let x=15;x<320;x+=29) {
              const y=18+Math.round(Math.sin(x+t*3)*2);
              b(c,x-8,y,16,20,red);b(c,x-5,y-2,10,24,'#ff8b3a');b(c,x-2,y+23,4,6,gold);
            }
          } else {
            b(c,0,59,320,72,'#87c55c');
            for(let x=0;x<320;x+=13)b(c,x,63+x%50,4,2,'#548e43');
          }
          xs.forEach((x,i)=>{
            const color=colors[i];
            if(!school && !barbecue) {
              b(c,x+11,32,4,78,navy);
              for(let k=0;k<5;k++) {
                b(c,x-10-k*5,20+k*5,42+k*10,6,color);
                b(c,x+3-k,20+k*5,12+k*2,6,paper);
              }
              b(c,x-28,99,60,15,paper);b(c,x-27,100,58,13,color);
            }
            person(c,x,106,school?navy:color);
            if(school) {
              b(c,x-8,81,16,6,color);b(c,x-10,86,19,2,ink);
              b(c,x-8,94,16,2,paper);b(c,x-1,93,3,5,red);
            } else if(barbecue) {
              b(c,x-25,97,50,11,'#914c36');b(c,x-26,96,52,4,'#efae59');
              for(let k=0;k<3;k++)b(c,x+10+k*4,90,2,8,gold);
            }
          });
        }
      };
    }

    // 订单可能被电话或剧情临时改址，按当前目的地分派；没有专属内景的地点也能正常交付。
    if(id===4)return !s.stage?gate():s.stage==='stairs'?stairs():flats(false);
    if(id===11) {
      const pass=r.friends?.guard>=2;
      if(!pass && (!s.stage || s.stage==='register'))return security();
      const next=flats(true);
      if(pass && !s.stage)next.hint='保安：「认识你，直接进！」去 6 栋 101。';
      return next;
    }
    if(id===7 || id===14)return s.stage==='office'?office(id===7):lift(id===7);
    if(id===12)return alley();
    if(id===3)return hospital();
    if([2,13,15].includes(id))return rendezvous();
    return {
      title:name+' · 门口交接',hint:'「中间那扇门，直接交给穿绿色衣服的人。」',
      spots:[{...spot(160,102,'收餐人',deliver,true),labelY:56}],
      draw(c){row(c,'#e3c2a3',navy,true);person(c,160,97,teal);}
    };
  }
  return {scene};
})();
