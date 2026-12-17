// 街头熟人：门牌号仅用于到店判定和导航，人物站在人行道，不会挡住主路。
// 关系、送礼日期和挑战进度全随主存档保存，角色图像与路线动画不写入存档。
const neighbors = (() => {
  'use strict';
  const folks = {
    mechanic:{site:9,name:'修车老秦',color:'#53d1b3',job:'补胎、调校省电',line:'转把拧到底，先跑光的不是单，是电。'},
    rider:{site:5,name:'骑手阿飞',color:'#f36666',job:'约赛、分享近道',line:'拉面趁热送。要比一段吗？'},
    cat:{site:4,name:'橘子',color:'#ffad46',job:'喂两天就跟你回家',line:'喵。它蹭了蹭你的裤脚，又瞄了一眼外卖箱。'},
    cook:{site:1,name:'早餐梅姨',color:'#f28395',job:'早班留饭',line:'刚出笼，趁热吃。送餐的人也要吃早饭呀。'},
    chief:{site:8,name:'何站长',color:'#ffbf3c',job:'限时挑战、招队友',line:'电池换好了？给你留了个空缺。'},
    guard:{site:11,name:'门卫老邓',color:'#6c9ce9',job:'熟人快速放行',line:'第一次来？骑手要登记。下回我就记得你了。'},
    coder:{site:7,name:'前同事小林',color:'#bc95ed',job:'接个私活',line:'项目没预算招你回来，外包倒是能走报销。'}
  };
  const keys=Object.keys(folks);
  // 取送提示包含动作和地名，向左留出完整名牌宽度；触摸和绘图共享偏移量。
  const side=67;
  const score=(r,key)=>r.friends?.[key]||0;
  const seen=(r,key)=>r.visitsDay?.[key]===r.day;
  const ownJobs=r=>r.delivered-r.teamToday;
  const today=(r,task)=>task?.day===r.day && !task.done;
  const finishedCat=r=>r.room.includes(4);
  const raceDest=r=>[4,6,8][(r.day-1)%3];

  // 旧档无此模块时允许缺省；验收新增日期、进度和好感，防止坏档在对话或结算时崩溃。
  function valid(r) {
    const integer=(v,max)=>Number.isInteger(v) && v>=0 && v<=max;
    const record=(a,limit)=>a===undefined || (a && typeof a==='object' && !Array.isArray(a) &&
      Object.entries(a).every(([key,n])=>keys.includes(key) && integer(n,limit)));
    const task=v=>v && integer(v.day,r.day) && v.day>0 && Number.isFinite(v.until) &&
      v.until>=420 && v.until<=1500 && typeof v.done==='boolean';
    const race=r.bayRace, trial=r.bayTrial;
    return !!(record(r.friends,3) && record(r.visitsDay,r.day) &&
      (r.crewInvite===undefined || typeof r.crewInvite==='boolean') &&
      (r.ecoTune===undefined || typeof r.ecoTune==='boolean') &&
      (r.catFollowed===undefined || integer(r.catFollowed,r.day)) &&
      (race===undefined || (task(race) && Number.isFinite(race.start) && race.start>=420 &&
        race.start<race.until && race.to===raceDest(race))) &&
      (trial===undefined || (task(trial) && integer(trial.from,Number.MAX_SAFE_INTEGER))));
  }

  // 主动拜访每天记一次，室内成功登记或完成比赛可以额外加心，上限三颗。
  function greet(r,key) {
    if (!keys.includes(key)) return;
    r.friends ??= {};
    r.friends[key]=Math.min(3,score(r,key)+1);
  }
  function visit(r,key) {
    if (seen(r,key)) return;
    r.visitsDay ??= {};
    r.visitsDay[key]=r.day;
    greet(r,key);
  }
  // 奖金和私活计入收入，不冒充平台订单，防止触发额外连击或重复完成站长任务。
  function credit(r,value) {
    r.cash+=value;r.earned+=value;r.today+=value;
  }

  // 因为玩家实际停在店门口，人物在画面里向左错开；在店门和人物脚下都可交谈。
  function present(r,key) {
    if (key==='cat') return !finishedCat(r);
    if (key==='rider') return !today(r,r.bayRace);
    return true;
  }
  function here(r,key) {
    const p=routes.point(folks[key].site);
    return present(r,key) && (dispatch.nearby(r,folks[key].site) || Math.hypot(p.x-side-r.x,p.y-30-r.y)<50);
  }
  function near(r) {
    const key=keys.find(k=>here(r,k));
    return key ? folks[key].name : '';
  }
  // 导航牌按门牌号显示要找的角色。此处查名册，不要求玩家已经到店；无对应角色时返回空串。
  function nameAt(site) {
    const key=keys.find(k=>folks[k].site===site);
    return key ? folks[key].name : '';
  }
  // 城市点击传入世界坐标；命中立绘或气泡返回角色编号，其他区域继续处理门店点击。
  function pick(r,x,y) {
    return keys.find(k=>{
      const p=routes.point(folks[k].site);
      return present(r,k) && Math.abs(p.x-side-x)<=22 && y>=p.y-80 && y<=p.y-21;
    }) || '';
  }

  // 场上和名册复用同一张自绘像素像，坐标原点为脚底。帽徽、扳手和围裙区分职业。
  function portrait(c,key,x,y,blink) {
    const ink='#191d39', ivory='#fffae0', skin='#ffca89', shade='#d67454', color=folks[key].color;
    const b=(u,v,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x+u,y+v,w,h);};
    b(-10,-2,20,4,'#17193477');
    if (key==='cat') {
      // 守在楼下的小橘，翘尾巴时露出奶白色尾尖。
      b(4,-8,10,6,ink); b(11,-13,4,9,ink); b(6,-7,8,4,color);b(12,-12,2,7,color);b(12,-12,2,3,ivory);
      b(-7,-11,16,11,ink);b(-6,-10,14,8,color);b(-5,-6,7,5,ivory);
      for(const i of [-9,2]) {b(i,-21,6,8,ink);b(i+1,-19,4,4,'#eb7c65');}
      b(-10,-16,19,10,ink);b(-8,-17,15,10,color);b(-9,-14,17,5,color);
      for(const i of [-6,3]) b(i,blink?-11:-13,2,blink?1:3,ink);
      for(const i of [-4,-1,2]) b(i,-17,1,3,'#c65e34');
      b(-4,-10,7,3,ivory);b(-2,-11,3,2,shade);
      return;
    }
    b(-6,-9,12,9,ink);b(-4,-7,8,4,'#3f5168');b(-1,-6,2,6,ink);b(-7,-2,6,2,ink);b(1,-2,6,2,ink);
    b(-8,-14,16,9,ink);b(-6,-14,12,7,color);b(-5,-13,10,2,ivory);
    for (const i of [-8,5]) b(i,-9,3,3,skin);
    b(-8,-23,16,10,ink); b(-6,-22,12,8,shade); b(-6,-21,12,6,skin);b(-4,-15,8,2,skin);
    b(-9,-21,3,5,ink);b(6,-21,3,5,ink);
    for (const i of [-4,2]) b(i,blink?-18:-20,2,blink?1:3,ink);
    b(-1,-16,3,1,shade);
    if(key==='coder' || key==='cook') {
      // 眼镜同事与包头巾的早餐摊主。
      b(-7,-26,14,4,ink);b(-5,-27,9,3,ink);b(-8,-23,6,3,ink);b(3,-23,4,3,ink);
      if(key==='coder') {
        b(-7,-20,14,1,ink); b(-6,-19,5,3,ink);b(1,-19,5,3,ink);
        b(-5,-19,2,2,'#aff6ff');b(2,-19,2,2,'#aff6ff');b(-1,-11,3,4,ivory);
      } else {
        b(4,-28,6,6,ink); b(-6,-25,13,2,color); b(-4,-11,8,5,ivory); b(-5,-17,2,1,shade);b(3,-17,2,1,shade);
      }
    } else {
      b(-9,-24,18,3,ink);b(-7,-27,14,5,ink);b(-6,-26,12,4,color);
      b(-4,-26,7,1,ivory);b(-8,-23,16,1,color);
      if (key==='rider') {
        b(-6,-20,13,3,ink);b(-5,-20,7,2,'#9ef8ff'); b(-7,-10,14,2,ivory);
      } else if(key==='mechanic') {
        b(-5,-11,10,5,'#3d5673'); b(8,-17,3,11,ink); b(9,-16,2,8,'#b9dbf2');
        b(7,-17,6,5,ink);b(8,-17,4,4,'#d7f7ff');b(9,-17,2,2,ink);
      } else {
        b(-2,-25,4,3,ivory); b(-1,-25,2,2,'#ec9425');b(-1,-12,2,5,ink);
        b(2,-10,2,2,'#ffe65d');b(-6,-15,12,2,ink);
      }
    }
  }
  // 名册头像放在不透明底色上，在窄屏中也保留清晰的身份提示。
  function icon(ui,parent,key) {
    const el=ui.add('canvas',parent,'','friend-face');
    el.width=el.height=34;
    el.setAttribute('aria-hidden','true');
    portrait(el.getContext('2d'),key,17,31,false);
  }

  // 对手沿开赛时的公路前进，不会因玩家切导航或刷新而重置位置。
  let racePath, raceData;
  function rival(c,r,race) {
    if (raceData!==race) {
      raceData=race;
      racePath=routes.path(routes.point(folks.rider.site),routes.point(race.to),false);
    }
    let left=routes.length(racePath)*Math.min(1,(r.minute-race.start)/(race.until-race.start));
    for(let i=1;i<racePath.length;i++) {
      const a=racePath[i-1],b=racePath[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if (left>len) {left-=len;continue;}
      const x=Math.round(a.x+dx*left/len), y=Math.round(a.y+dy*left/len)-13;
      const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?0:2):(dy>0?1:3);
      const img=document.getElementById('traffic');
      if (img?.naturalWidth) {
        c.save();
        if (Math.hypot(r.x-x,r.y-y)<31) c.globalAlpha=.5;
        c.filter='hue-rotate(-46deg)';
        c.drawImage(img,48*dir,0,48,48,x-24,y-24,48,48);
        c.restore();
      }
      // 比赛只提供视觉参照，红旗对手不参与碰撞，避免将玩家卡在路口。
      c.fillStyle='#201e3e';c.fillRect(x-1,y-33,2,15);c.fillRect(x,y-33,13,9);
      c.fillStyle='#fc595a';c.fillRect(x+1,y-32,11,7);
      return;
    }
  }
  // 场上人物用小气泡标记。靠近后亮起，不覆盖门店中央的目标箭头。
  function draw(c,r,time) {
    const {width,height}=c.canvas;
    c.save();
    c.imageSmoothingEnabled=false;
    c.translate(Math.round(width/2-r.x),Math.round(height/2-r.y));
    for(const key of keys) {
      const p=routes.point(folks[key].site),x=p.x-side,y=p.y-30;
      if (!present(r,key) || Math.abs(x-r.x)>width/2+18 || Math.abs(y-r.y)>height/2+58) continue;
      portrait(c,key,x,y,time>0 && (time+p.x)%4<.17);
      const bright=here(r,key),top=y-46+Math.round(Math.sin(time*4)*2);
      c.fillStyle='#151e38';c.fillRect(x-11,top,22,14);c.fillRect(x-4,top+14,7,3);
      c.fillStyle=bright?'#93ffd2':'#fff3c3';c.fillRect(x-9,top+2,18,10);c.fillRect(x-2,top+11,4,4);
      c.fillStyle='#29223b';
      if (bright) {
        // 人物可对话时气泡变亮并显示 N，触屏可以直接点同一个气泡。
        c.fillRect(x-4,top+3,2,8);c.fillRect(x+2,top+3,2,8);
        for(let i=0;i<4;i++) c.fillRect(x-2+i,top+4+i,1,2);
      } else for(const d of [-5,0,5]) c.fillRect(x+d-1,top+6,2,2);
    }
    if(today(r,r.bayRace)) rival(c,r,r.bayRace);
    c.restore();
  }

  // 以游戏分钟显示进度。切单不终止比赛，站长只统计玩家接下挑战后亲手送达的单。
  function status(r) {
    const a=r.bayRace,b=r.bayTrial;
    if (today(r,a)) return '追阿飞 · '+dispatch.title(a.to)+' '+Math.max(0,Math.ceil(a.until-r.minute))+'分';
    if (today(r,b)) return '站长 '+Math.max(0,ownJobs(r)-b.from)+'/2 · '+Math.max(0,Math.ceil(b.until-r.minute))+'分';
    return '';
  }
  // 街道轮询和送达结算共用同一次发奖。先封存再支付，返回这次的新结果，无结果返回空串。
  function tick(r,ui) {
    const race=r.bayRace, trial=r.bayTrial;
    const results=[];
    if (today(r,race) && (dispatch.nearby(r,race.to) || r.minute>=race.until)) {
      race.done=true;
      // 冲线和超时都结束比赛导航。若中途已改去别处，即便门牌相同也保留新任务。
      if (r.pinKind==='race' && r.pin===race.to) {
        r.pin=null;r.pinKind='';
        ui.resetRoute?.();
      }
      if (r.minute<=race.until && dispatch.nearby(r,race.to)) {
        credit(r,5);greet(r,'rider');r.shortcut=true;
        results.push('冲线第一！+¥5 · 阿飞已分享近道');
      } else results.push('阿飞先到了，明天再比一场');
    }
    if (today(r,trial) && (ownJobs(r)-trial.from>=2 || r.minute>=trial.until)) {
      trial.done=true;
      if (r.minute<=trial.until && ownJobs(r)-trial.from>=2) {
        credit(r,10);greet(r,'chief');r.crewInvite=true;
        results.push('站长挑战达成！+¥10 · 可找站长招人');
      } else results.push('站长挑战结束 · 明天再来');
    }
    if (!results.length) return '';
    const receipt=results.join(' / ');
    ui.commit();ui.play('confirm');ui.note(receipt,4100);
    return receipt;
  }

  // 关系格用可读数字标注，心形本身不依赖系统表情字体。
  function hearts(r,ui,parent,key) {
    const value=score(r,key);
    const row=ui.add('span',parent,'','friend-hearts');
    row.setAttribute('aria-label','熟悉度 '+value+'/3');
    for(let i=0;i<3;i++) ui.add('i',row,'',i<value?'lit':'');
  }
  // 名册按固定顺序呈现，清楚说明能帮什么忙。远处只能设路标，不可凭空拿奖励。
  function roster(r,ui) {
    ui.panel('街头朋友');
    if (status(r)) {
      ui.add('div',ui.sheet,status(r),'friend-result');
      // 切回原比赛只恢复导航，不重置发车时间。
      if (today(r,r.bayRace)) ui.main('继续比赛',()=>ui.pin(r.bayRace.to,'race'));
    }
    const book=ui.add('div',ui.sheet,'','friend-list');
    for(const key of keys) {
      const f=folks[key], home=key==='cat' && finishedCat(r), racing=key==='rider' && today(r,r.bayRace);
      const row=ui.button(book,'',home || racing ? null : ()=>open(r,ui,key),'friend-row');
      icon(ui,row,key);
      const body=ui.add('span',row,'');
      const line=ui.add('span',body,f.name,'friend-name');
      hearts(r,ui,line,key);
      ui.add('small',body,home?'已领养 · 晚上在家等你':racing?'正在比赛':f.job);
      ui.add('span',row,home?'出租屋':racing?'比赛中':here(r,key)?'对话':dispatch.title(f.site),'friend-spot');
    }
  }

  // 同事的故障每天轮换。答错也能收尾，但只拿到基础辛苦费。
  const tickets=[
    ['收银机每点一次，打印两张票。','只绑定一次按钮','再接一台打印机',0],
    ['早班显示昨天的菜单，刷新后才正常。','重装电脑','清掉昨日菜单缓存',1],
    ['顾客点两下，扣了两次钱。','按单号防止重复扣款','把按钮做小一点',0],
    ['值班表把 10 号排在 2 号前面。','给显示器换根线','按数字排序',1]
  ];
  // 街道按钮默认找附近角色，点头像可指定对象。所有奖励操作都要在原地点击当前弹窗按钮。
  function open(r,ui,key=keys.find(k=>here(r,k))) {
    if (!keys.includes(key) || !present(r,key)) return roster(r,ui);
    const f=folks[key];
    const hereNow=here(r,key);
    ui.panel(f.name);
    const card=ui.add('div',ui.sheet,'','friend-chat');
    icon(ui,card,key);
    const body=ui.add('div',card,'');
    ui.add('div',body,dispatch.title(f.site)+' · '+f.job);
    hearts(r,ui,body,key);
    if (!hereNow) {
      // 与实际导航使用同一条路线；保留朋友标记，送餐和拜访同在一处时也能辨认。
      const distance=routes.length(routes.navigate(r,r,routes.point(f.site)));
      ui.main('带路去'+dispatch.title(f.site)+' · '+Math.ceil(2*distance)+' m',()=>ui.pin(f.site,'friend'));
      ui.option('查看朋友',()=>roster(r,ui));
      return;
    }

    // 确认操作后重画面板，旧按钮退出文档即可失效，防止重复触摸或回车连发。
    const day=r.day;
    function action(label,fn,enabled=true,primary=true) {
      const b=(primary?ui.main:ui.option)(label,enabled ? ()=>{
        if (!b.isConnected || !ui.sheet.open || day!==r.day || !here(r,key)) return;
        fn();
      }:null);
    }
    function reward(text) {
      ui.commit();
      ui.panel(f.name);
      ui.play('confirm');
      const reply=ui.add('div',ui.sheet,'','friend-chat');
      icon(ui,reply,key);
      const line=ui.add('span',reply,finishedCat(r) && key==='cat'?'跟你回家了！':'熟悉度 '+score(r,key)+'/3');
      hearts(r,ui,line,key);
      ui.add('div',ui.sheet,text,'friend-result');
      ui.main('回到街上',ui.close);
      ui.option('查看朋友',()=>roster(r,ui));
    }

    // 用熟悉度替换招呼或价格；收摊后仍能聊天，但不赠送早餐。
    const familiar=score(r,key)>=2;
    const said=seen(r,key);
    switch(key) {
      case 'mechanic': {
        const price=familiar?10:15;
        ui.message(f.line);
        if (r.flatUntil>r.minute) action('补胎 · 免费，3 分钟',()=>{
          dispatch.advance(r,3);r.flatUntil=0;visit(r,key);
          reward('车胎补好了，恢复正常速度。');
        });
        if (!said) action('请教省电窍门',()=>{
          visit(r,key);
          reward('「先看灯再加速。加速同一段路多耗 35% 电，起步别心急。」');
        });
        if (!r.ecoTune) {
          ui.message('两颗心享熟客价 ¥10。调校后每段路省 10% 电，换车也保留。');
          action('调校电控 · ¥'+price+'，5 分钟',()=>{
            r.cash-=price;r.ecoTune=true;visit(r,key);dispatch.advance(r,5);
            reward('调校完成 · 耗电 −10%　余额 ¥'+r.cash);
          },r.cash>=price,false);
        } else ui.message('电控已经调好，日常耗电降低 10%。');
        break;
      }
      case 'rider': {
        ui.message(f.line);
        // 每天不同终点。对手按真实公路里程设限，第一场预留红灯和起步时间。
        const to=raceDest(r);
        const length=routes.length(routes.path(routes.point(f.site),routes.point(to),false));
        const minutes=Math.ceil(length/(r.bike?14:20))+10;
        if (r.bayRace?.day!==day && r.minute+minutes<=1500) {
          ui.message('追红旗到'+dispatch.title(to)+'，先到得 ¥5 和近道情报。按住前往或自己骑，送餐也在计时。');
          action('开赛 · 限时 '+minutes+' 分钟',()=>{
            visit(r,key);
            r.bayRace={day,to,start:r.minute,until:r.minute+minutes,done:false};
            ui.pin(to,'race');ui.note('红旗发车！赶往'+dispatch.title(to),2100);
          });
        } else ui.message('今天不再比了，明天换一条赛道。');
        if (!r.shortcut) action('打听近道',()=>{
          visit(r,key);
          if (score(r,key)>=2) r.shortcut=true;
          reward(r.shortcut?'近道已加入导航，试试换电站直穿城中村。':'「换电站南边有条窄巷，骑进去看看。再来一次我就给你标到导航里。」');
        },!said,false);
        else ui.message('阿飞：换电站往南走，巷子直通城中村。');
        break;
      }
      case 'cat': {
        ui.message(said?'它吃饱了。明天再带点吃的来吧。':score(r,key)?'橘子认出了你，尾巴翘得老高。':f.line);
        if (!said) action('喂小鱼干 · ¥2',()=>{
          r.cash-=2;visit(r,key);r.mood=Math.min(100,r.mood+8);
          if (score(r,key)>=2 && !finishedCat(r)) {
            r.room.push(4);r.catFollowed=day;
            reward('橘子认定你了。晚上回家就能陪它玩。');
          } else reward('精神 +8 · 再来喂一天，橘子就愿意跟你回家。');
        },r.cash>=2);
        break;
      }
      case 'cook': {
        const early=r.minute<630;
        ui.message(!early?'十点半就收摊了，明早早点来！':said?'吃饱才有力气跑单，每天给你留一份。':f.line);
        if (early && !said) action('接过热包子 · 免费',()=>{
          visit(r,key);
          const gain=score(r,key)>=2?45:30;
          r.hunger=Math.min(100,r.hunger+gain);r.energy=Math.min(100,r.energy+15);
          reward((gain>30?'熟客多送一碗豆浆！':'热包子下肚！')+' 饱腹 '+Math.round(r.hunger)+'　体力 '+Math.round(r.energy));
        },r.hunger<100 || r.energy<100);
        break;
      }
      case 'guard':
        ui.message(familiar?'熟面孔了，下次直接过。':said?'帮你留了个印象。再登记一次就算熟人。':f.line);
        if (!said) action('打招呼，报上工号',()=>{
          visit(r,key);
          reward(score(r,key)>=2?'门卫记住了你，进云顶豪庭直接放行。':'再来一天或完成一次门口登记，就能走熟人通道。');
        });
        break;
      case 'coder':
        if (said) ui.message('今天就这一单。哥，明天给你介绍新的私活。');
        else {
          const [problem,a,b,correct]=tickets[(day-1)%tickets.length];
          ui.message(f.line);
          ui.add('div',ui.sheet,problem,'friend-result');
          ui.message('占用 12 分钟。解决问题得 ¥'+(familiar?14:10)+'，解决不了收 ¥3 排查费。');
          [a,b].forEach((title,i)=>action(title,()=>{
            visit(r,key);
            const amount=i===correct?(familiar?14:10):3;
            dispatch.advance(r,12);credit(r,amount);
            reward((i===correct?'修好了！私活到账':'没修好，排查费')+' +¥'+amount+' · 余额 ¥'+r.cash);
          },true,false));
        }
        break;
      case 'chief': {
        ui.message(f.line);
        if (today(r,r.bayTrial)) ui.message('挑战中 · '+status(r));
        else if (r.bayTrial?.day!==day && r.minute+180<=1500) {
          ui.message('三小时内亲自送完两单，奖 ¥10。首次达标还能拿到招募邀请。');
          action('接受站长挑战',()=>{
            visit(r,key);r.bayTrial={day,from:ownJobs(r),until:r.minute+180,done:false};
            ui.commit();ui.close();ui.note('挑战开始 · 180 分钟送完两单',3200);
          });
        } else ui.message('本日挑战结束，明天见。');
        // 与夜间招募共用每日一次和五人上限；三人时同步触发既有职业结局。
        if (r.crewInvite) {
          ui.message('招募邀请：每人每小时帮跑一单，分你 ¥1。已组队 '+r.team+'/5。');
          const hired=r.evening.hireDay===day;
          action(r.team>=5?'已满员':hired?'明天再招人':'邀请骑手入队 · ¥30',()=>{
            r.team++;r.cash-=30;r.evening.hireDay=day;
            if (r.team===3 && !r.endings.includes('骑手站长')) r.endings.push('骑手站长');
            reward('新伙伴加入！'+(r.team===3?'解锁「骑手站长」。':'现有队员 '+r.team+' 人。'));
          },r.cash>=30 && !hired && r.team<5,false);
        }
        break;
      }
    }
    ui.option('查看朋友',()=>roster(r,ui));
  }
  return {draw,pick,near,nameAt,open,greet,status,tick,valid};
})();
