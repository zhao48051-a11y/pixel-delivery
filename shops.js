// 取餐场景：叫号、归还错餐与备餐进度随订单保存；快速取餐同样消耗真实的剩余出餐时间。
const shops = (() => {
  'use strict';

  // 取餐架、围裙和招牌共用店铺色。配方中的序号是原料下标，桌上顺序随订单轮换。
  const stores = {
    1:{color:'#ba5532',task:'摊煎饼',items:['面饼','鸡蛋','薄脆'],recipe:[0,1,1,2],snack:'豆浆'},
    5:{color:'#b33738',task:'分装汤面',items:['面条','牛肉','汤包'],recipe:[0,1,2],snack:'小碗面'},
    6:{color:'#437768',task:'封杯',snack:'芋圆'},
    10:{color:'#c13557',task:'装袋',items:['鸡桶','薯条','酱包'],recipe:[0,1,2],snack:'鸡腿'},
    13:{color:'#82416b',task:'烤串',items:['翻面','刷油','撒料'],recipe:[1,0,2],snack:'羊肉串'}
  };
  const ink='#36233a', paper='#fff5cd', amber='#ffbc46', mint='#83ffcd';
  const number = n => String(n%999+1).padStart(3,'0');

  // 厨房只画在柜台后方。店内小物件不占用玩家能走动的地面，点餐袋就能走到架前。
  function kitchen(api,store,c,t) {
    const {rect:b,text,person,o}=api;
    const color=store.color;
    // 条纹雨篷、灯箱和灶台。玻璃窗下的厨师戴着白帽。
    b(c,0,0,320,40,'#532f47');
    b(c,0,10,320,25,'#a75640');
    for(let x=0;x<320;x+=16) {
      const stripe=x%32 ? paper : color;
      b(c,x,0,16,7,stripe);
      b(c,x+1,7,14,3,stripe);
      b(c,x+2,10,12,2,'#663240');
    }
    b(c,11,14,86,21,ink);
    b(c,13,16,82,17,color);
    text(c,dispatch.title(o.from),54,24,paper,12);
    b(c,107,14,89,24,ink);
    b(c,109,16,85,19,'#497190');
    b(c,109,16,85,2,'#79b7c4');
    for(const x of [114,121,128,176,183]) {
      b(c,x,20,3,7,ink);
      b(c,x-1,26,5,5,'#c5f4e3');
    }
    person(c,150,42,color,ink);
    b(c,142,15,16,4,paper);
    b(c,144,12,12,4,'#fffdf3');
    b(c,143,19,14,2,'#e9ceb0');

    // 饮品柜、煎锅和调料架，热气随场景时间缓慢上升。
    b(c,256,12,58,25,ink);
    b(c,258,14,54,19,'#356272');
    for(let i=0;i<5;i++){
      const x=263+i*10;
      b(c,x+1,19,3,5,paper);
      b(c,x,23,6,9,[color,amber,mint][i%3]);
      b(c,x+1,24,2,6,paper);
    }
    if(o.from===6) {
      b(c,209,14,31,24,ink);
      b(c,211,16,27,9,'#99c6ce');
      b(c,213,18,10,4,mint);
      b(c,218,27,10,8,'#eb9d66');
      b(c,216,26,14,2,paper);
    } else {
      b(c,207,27,34,9,'#bcc8cb');
      b(c,204,25,40,3,ink);
      b(c,212,29,4,5,paper);
      for(let i=0;i<3;i++) {
        const n=(Math.floor(t*8)+4*i)%12;
        b(c,215+7*i+(n%4<2?1:0),21-n,2,4,n<8?paper:'#dca487');
      }
    }

    // 给餐袋上方留出一整行号码牌，窄屏下也能看清架位和原料。
    b(c,0,36,320,52,ink);
    b(c,0,38,320,40,'#ffdf9d');
    b(c,0,77,320,3,'#ea9256');
    b(c,0,81,320,5,color);
    b(c,0,88,320,3,'#33234250');
    for(let x=0;x<320;x+=40)b(c,x,82,2,4,ink);
    for(const x of [22,298]) {
      b(c,x-12,117,24,4,'#281e3f40');
      b(c,x-10,111,20,7,'#91444a');
      b(c,x-12,108,24,4,ink);
      b(c,x-11,108,22,2,amber);
      b(c,x-9,100,18,8,'#266458');
      b(c,x-12,97,8,6,'#55ae69');
      b(c,x+3,95,8,10,'#55ae69');
      b(c,x-5,92,8,14,'#8acd5d');
      b(c,x-3,92,3,8,'#b9e474');
    }
    // 隔开候餐区和堂食区，客人随门店换餐。入口留空，避免与可操作的招牌重叠。
    for(const x of [39,281]) {
      person(c,x+(x<160?17:-17),141,x<160?'#539db6':'#de774f',x<160?ink:'#763d46');
      b(c,x-25,154,50,3,'#472d4750');
      for(const dx of [-20,14])b(c,x+dx,146,6,9,ink);
      b(c,x-24,134,48,14,ink);
      b(c,x-22,135,44,10,'#bd6143');
      b(c,x-22,136,44,6,'#e99053');
      b(c,x-17,128,6,10,paper);
      b(c,x-18,128,8,2,store.color);
      b(c,x-14,125,2,3,ink);
      b(c,x+1,133,17,5,paper);
      b(c,x+3,137,13,3,'#b5d6d8');
      b(c,x+4,131,11,3,amber);
      b(c,x+9,130,4,2,'#4a9859');
    }
  }

  // 纸袋有编号贴、折痕和提手。识别技能只标自己的单，拿错时则只标归还架位。
  function bag(api,c,x,color,lit,wrong,waiting) {
    const {rect:b}=api;
    b(c,x-19,67,38,3,'#b36650');
    if(lit)b(c,x-18,53,36,16,wrong?'#ff8363':mint);
    if(wrong) {
      api.text(c,'放回',x,61,ink,10);
      return;
    }
    if(waiting){
      b(c,x-11,62,22,5,'#c07751');
      b(c,x-8,59,16,4,'#e49e62');
      b(c,x-2,56,4,3,ink);
      return;
    }
    b(c,x-5,51,10,6,ink);
    b(c,x-3,53,6,3,'#ffdf9d');
    b(c,x-13,55,26,15,ink);
    b(c,x-11,57,22,11,'#ffd17c');
    b(c,x+6,57,5,11,'#dd8648');
    b(c,x-11,57,22,2,'#fff4bb');
    b(c,x-8,60,11,6,paper);
    b(c,x-6,61,7,2,color);
    b(c,x-6,64,4,1,ink);
  }

  // 备餐盘上绘制各店实际使用的食材，避免把配餐过程做成又一个文字菜单。
  function ingredient(api,c,x,id) {
    const {rect:b,o}=api;
    b(c,x-23,55,46,14,ink);
    b(c,x-21,57,42,10,paper);
    if(o.from===1) {
      for(const d of [-8,0,8]) {
        b(c,x+d-5,58,10,8,id===1?'#fffdf9':'#ef9c44');
        b(c,x+d-3,60,6,id===2?2:4,id===2?'#b45634':amber);
      }
    } else if(o.from===10) {
      b(c,x-12,57,24,10,'#ef4740');
      for(const d of [-8,0,8]) {
        b(c,x+d-2,57,3,10,paper);
        b(c,x+d-3,52+id*3,id===1?3:6,7,id===2?'#752738':amber);
      }
    } else if(o.from===13){
      for(const d of [-12,0,12]){
        b(c,x+d-1,52,2,17,'#885037');
        for(let i=0;i<3;i++)b(c,x+d-4,53+i*4,8,3,['#be6834','#f3b23a','#84342e'][id]);
      }
    } else {
      for(let i=0;i<5;i++){
        b(c,x-16+i*7,58+i%2,5,6,[amber,'#994332','#dd782e'][id]);
        b(c,x-16+i*7,59+i%2,3,2,['#ffeb93','#e4875e','#fff2bd'][id]);
      }
    }
  }

  // 每次刷新根据订单还原取餐架或配餐台。只保存选择与进度，不持久化标签、函数或动画。
  function scene(api) {
    const {r,o,state:s,play,advance,save,refresh,say,finish,leave}=api;
    const store=stores[o.from];
    const correct=(o.id*3+o.from+r.day)%4;
    const tickets=[0,1,2,3].map(i=>number(o.id*7+o.from+(i-correct+4)%4*3));
    const has=id=>r.skills.includes(id) && r.devBug!==id;
    // wrong 是原餐架下标（0～3，0 也有效）；只有放回原位才删除，切单或退出后继续归还。
    const wrong=Number.isInteger(s.wrong) && s.wrong>=0 && s.wrong<4 && s.wrong!==correct;
    const regular=dispatch.menu.reduce((n,row,i)=>n+(row[1]===o.from?r.visits[i]:0),0)>=2;
    // 旧存档没有出餐时刻，从第一次进店开始算。送完同店两单后，老板只提前一次。
    if(!Number.isFinite(o.readyAt)) o.readyAt=r.minute+o.wait;
    if(regular && !s.priority) {
      s.priority=true;
      o.readyAt=Math.max(0,o.readyAt-5);
      save();
    }
    const remaining=()=>Math.max(0,Math.ceil(o.readyAt-r.minute));
    const waiting=remaining()>0;
    const live=()=>r.orders.includes(o) && !o.picked;
    const scene={
      title:dispatch.title(o.from)+' · '+tickets[correct],
      hint:'',actions:[],spots:[],draw,
      quickLabel:waiting?'等好取走':'快速取餐',
      quick:()=>take(true)
    };

    // 状态切换后再播提示，避免刷新把“拿错袋”的提示盖掉。
    function change(note) {
      save();
      refresh();
      if(note)say(note);
    }
    function action(label,act) {
      scene.actions.push({label,act});
    }
    // 快速取餐会补足尚未出餐的时间；错餐一旦拿起就必须先放回原位。
    function take(quick) {
      if(!live())return;
      if(wrong)return say('先把 '+tickets[s.wrong]+' 放回原位。');
      if(remaining() && !quick)return say('老板：还在锅里呢，来帮个忙？');
      if(remaining()) advance(remaining());
      o.readyAt=0;
      o.wait=0;
      finish();
    }
    // 保留一次误取惩罚，直到主动走回原架归还，读档或换单都不会重抽号码。
    function check(i) {
      if(!live())return;
      if(wrong) {
        if(i!==s.wrong)return say('拿反了！放回 '+tickets[s.wrong]+' 号架。');
        delete s.wrong;
        return change('放回去了。找 '+tickets[correct]+' 号！');
      }
      if(i===correct || remaining())return take(false);
      s.wrong=i;
      advance(1);
      play('back');
      change('拿错了！耗时 1 分钟，点原架归还。');
    }
    // 帮忙只结算一次。已出餐也可做一回，老板会给一口试吃。
    function packed() {
      if(!live() || s.packed)return;
      const saved=remaining();
      s.prep=false;
      s.packed=true;
      r.hunger=Math.min(100,r.hunger+5);
      o.readyAt=0;
      o.wait=0;
      play('confirm');
      change((saved?'省了 '+saved+' 分钟 · ':'')+'试吃 +5，取 '+tickets[correct]+' 号！');
    }

    // 封口机按一次，指针对齐绿色热封区才算成功。失败可马上重试，也能随时交给店员。
    let phase=0;
    const cursor=()=>Math.round(160-95*Math.cos(phase*2.4));
    function seal() {
      if(Math.abs(cursor()-160)<=36)return packed();
      play('back');
      say('胶膜没压稳，指针进绿区再按！');
    }
    // 配方进度只认已经正确完成的步数。鸡桶在底，汤面分开，双蛋要打两次。
    function mix(index) {
      if(!live() || s.packed)return;
      if(index!==store.recipe[s.step]) {
        play('back');
        return say('老板：下一步是'+store.items[store.recipe[s.step]]+'。');
      }
      ++s.step;
      if(s.step===store.recipe.length)return packed();
      play('ping');
      change('下一步，点「'+store.items[store.recipe[s.step]]+'」。');
    }

    // 厨房操作既能点图内的原料，也能用按钮直接操作，给小屏保留足够大的触控区。
    function prepare() {
      scene.title=store.task+' · '+tickets[correct];
      if(o.from===6) {
        // 整条色带、标签和 E 都在按下时判定，避免骑手走过去时错过绿区。
        scene.hint='指针进绿区时，点色带或按 E 压膜！';
        scene.primary={x:160,y:93,label:'压膜',labelY:46,lit:true,act:seal,instant:true,prompt:'压膜',radius:102};
        scene.spots=[scene.primary];
        scene.update=dt=>{phase+=dt;};
        action('按下封口机',seal);
      } else {
        if(!Number.isInteger(s.step) || s.step<0 || s.step>=store.recipe.length)s.step=0;
        scene.hint=(s.step+1)+'/'+store.recipe.length+' · '+store.recipe.map((i,k)=>k===s.step?'【'+store.items[i]+'】':store.items[i]).join(' → ');
        for(let k=0;k<3;k++){
          const i=(o.id+k)%3,label=store.items[i],act=()=>mix(i);
          scene.spots.push({x:70+90*k,y:93,label,labelY:45,act});
          action(label,act);
        }
      }
      action('回取餐架',()=>{s.prep=false;change('返回取餐架 · '+tickets[correct]+' 号');});
    }
    // 原地等待、催餐和切另一单各是不同的时间取舍；提前出餐会同步到快速取餐按钮。
    function rack() {
      function setHint(){
        const status=waiting ? (has(9)?'还需 '+remaining()+' 分，帮忙可提前':'帮忙备餐或原地等餐') :
          has(8)?'点 OCR 标记的 '+tickets[correct]+' 号':'点 '+tickets[correct]+' 号取餐'+(s.packed?'':'，可先帮忙');
        scene.hint=wrong?'拿错了，点 '+tickets[s.wrong]+' 号架或按 E 归还':(regular?'熟客优先 · ':'')+status;
      }
      setHint();
      scene.spots=tickets.map((label,i)=>({
        x:55+70*i,y:93,label,labelY:45,act:()=>check(i),
        lit:wrong?i===s.wrong:has(8) && i===correct
      }));
      if(wrong) {
        scene.quick=false;
        scene.urgent=true;
        scene.primary=scene.spots[s.wrong];
        scene.primary.prompt='归还 '+tickets[s.wrong];
        return;
      }
      if(!s.packed)action('帮忙'+store.task,()=>{
        s.prep=true;
        change('帮忙提前出餐，送一份试吃。');
      });
      if(waiting) {
        if(!s.asked)action('催餐',()=>{
          if(s.asked || !live())return;
          s.asked=true;
          o.readyAt=Math.max(0,o.readyAt-4);
          change(remaining()?'商家：「马上好了，再等两分钟。」':'老板：先给你做！做好了。');
        });
        action('原地等餐',()=>{
          if(!live())return;
          advance(remaining());
          change(s.asked?'这句话怎么跟我以前跟产品经理说的一样？':'餐好了，记得看号码！');
        });
        // 有并单时直接切换追踪。离店不重置准备进度；无并单也可以出去接单。
        const other=r.orders.find(item=>item!==o && item.picked) || r.orders.find(item=>item!==o);
        if(other)action('先送另一单',()=>{
          if(!r.orders.includes(other))return;
          r.focus=other.id;
          r.pin=null;
          save();
          leave();
        });
        // 倒计时只改文案，保留键盘焦点。出餐时再更新整排按钮并通知玩家。
        let start=remaining();
        scene.update=()=>{
          const now=remaining();
          if(!now){play('ping');return change('餐好了！取 '+tickets[correct]+' 号。');}
          if(has(9) && now!==start){start=now;setHint();}
        };
      }
      // 同一天只领一顿，避免进出店铺无限补给。预留给“先送另一单”的按钮优先。
      if(regular && r.shopMealDay!==r.day && scene.actions.length<4)action('蹭顿'+store.snack,()=>{
        if(r.shopMealDay===r.day || !live())return;
        r.shopMealDay=r.day;
        r.hunger=Math.min(100,r.hunger+24);
        change('老板：老熟人，送你一份'+store.snack+'！饱腹 +24');
      });
    }

    // 沿用室内引擎的逻辑像素坐标。配餐台和取餐架在同一柜台位置切换。
    function draw(c,t) {
      kitchen(api,store,c,t);
      // 入口的叫号屏常亮，只写当下要做的一步；反馈信息仍由场外提示显示。
      const b=api.rect;
      const prompt=wrong?'请归还 '+tickets[s.wrong]+' 号':s.prep?
        o.from===6?'进绿区就按下':'下一步 · '+store.items[store.recipe[s.step]]:
        waiting?'备餐中 · 可帮忙':'请取 '+tickets[correct]+' 号餐';
      b(c,89,163,142,17,ink);
      b(c,91,165,138,13,wrong?'#a93540':ink);
      for(const x of [93,224])b(c,x,170,3,3,paper);
      api.text(c,prompt,160,171,wrong?paper:'#ffe46c',12);
      c.save();
      c.translate(0,6);
      if(!s.prep) {
        scene.spots.forEach(({x,lit},i)=>bag(api,c,x,store.color,lit,wrong && s.wrong===i,waiting));
      } else if(o.from===6) {
        b(c,58,55,204,15,ink);
        b(c,61,58,198,9,'#da5e54');
        b(c,124,58,73,9,mint);
        b(c,cursor()-3,53,7,19,ink);
        b(c,cursor()-1,54,3,17,paper);
      } else {
        scene.spots.forEach(({x},k)=>ingredient(api,c,x,(o.id+k)%3));
      }
      c.restore();
    }

    if(s.prep && !wrong && !s.packed)prepare();
    else rack();
    return scene;
  }
  return {scene};
})();
