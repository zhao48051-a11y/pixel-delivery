// 街坊委托和平台订单各算各的：随时能离开解谜页，不占并单名额，不强制切换导航。
const errands = (() => {
  'use strict';
  // 每天两站接力，每四天换一轮。每项依次指定终点、谜题、委托名、物件、交付对白和可选的谜题素材。
  const stories = [
    [
      [5,echo,'叫号器罢工','叫号铃','老板一按铃，整条街都来端面了。'],
      [4,stack,'面条也有栈','三碗面','大爷：「送面还得懂数据结构？」',['牛肉面','拌面','宽面']]
    ],
    [
      [1,change,'给早市破个零','零钱袋','摊主塞给你一张饼：「这是找你的葱。」'],
      [2,pairs,'早餐连连看','早餐盒','小朋友：「叔叔，你的头盔也像个蛋黄！」',['豆浆','饭团','鸡蛋']]
    ],
    [
      [6,stack,'印厂发货了','奶茶贴纸','店员：「贴完这批，今天就不加班了……吧。」',['芋圆','红豆','布丁']],
      [7,echo,'前同事的暗号','茶歇铃','铃一响，前同事集体下线喝奶茶。']
    ],
    [
      [8,pairs,'失散的接头','转接线','师傅：「剩下这根网线，能不能连上隔壁的网？」',['圆口','方口','扁口']],
      [12,change,'小店缺零钱','零钱包','店主：「还是现金好，断网也能结账。」']
    ]
  ];
  const reward = 8; // 单次送到手的现金酬谢，每天最多领两次。
  // step 0/2 在起点，1/3 在途中，4 已领完。旧档或隔天从头开始，同日异常阶段停止发奖。
  function progress(r) {
    const saved = r.errand;
    if (saved?.day !== r.day) return {day:r.day,step:0,moves:[]};
    if (!Number.isInteger(saved.step) || saved.step<0 || saved.step>4) return {step:4};
    return saved;
  }

  // 返回街景与地图共用的当前位置目标；完工返回 null，不从存档读取地点、对白或报酬。
  function current(r) {
    const {step} = progress(r);
    if (step===4) return null;
    const pair = stories[(r.day-1)%stories.length];
    const [to,,heading,brief] = pair[Math.floor(step/2)];
    const from = step>=2 ? pair[0][0] : r.day===1 ? 9 : 0;
    const carrying = step%2===1;
    return {from,to,heading,brief,carrying,spot:carrying ? to : from};
  }

  // 用跑单面板已有的按钮摆成一排。已选的格子不能再次点，手机也能直接翻牌。
  function row(ui,labels,choose,selected=[]) {
    const bar = ui.message('');
    bar.className='choices';
    labels.forEach((label,i)=>{
      const used = selected.includes(i);
      const key = ui.option(label,used ? null : ()=>choose(i));
      key.classList.toggle('sunny',used);
      bar.append(key);
    });
  }

  // 记下铃声后复现。无倒计时，听不到音效也能按文字完成；点错后可以重新看谱。
  function echo({ui,day,moves,save,finish}) {
    const sounds = ['叮','咚','哒'];
    const tune = [0,1,0,2].map(i=>(i+day-1)%3).slice(0,day===1 ? 3 : 4);
    // 录制时遮住乐谱，只显示已输入的正确音符。
    function record(notes) {
      ui.message('按刚才的顺序敲一遍。');
      ui.message(tune.map((_,i)=>sounds[notes[i]] || '＿').join('　')).className='offer';
      row(ui,sounds,i=>{
        if (i!==tune[notes.length]) return save([],'打错拍了，再看一眼乐谱。');
        if (notes.length+1===tune.length) return finish();
        save([...notes,i]);
        ui.play(['ping','back','confirm'][i]);
      });
      ui.option('重新看谱',()=>save([]));
    }
    if (moves.length && moves.length<tune.length && moves.every((m,i)=>m===tune[i])) return record(moves);
    ui.message('这只铃缺个铃声。先记住乐谱，再凭记忆录进去。');
    ui.message(tune.map(i=>sounds[i]).join('　→　')).className='offer';
    ui.main('记住了，开始录音',()=>{ui.panel('录制铃声');record([]);});
  }

  // 后装先取，打乱取件顺序。点错只提示，不清掉已经装好的层。
  function stack({ui,day,items,moves,save,finish}) {
    const order = [[1,0,2],[2,1,0],[0,2,1]][Math.floor(day/2)%3];
    const packed = moves.length<3 && moves.every((m,i)=>m===order[2-i]) ? moves : [];
    ui.message('取出顺序：'+order.map(i=>items[i]).join(' → '));
    ui.message('箱子只能从上面开。先装哪份压在底下？');
    ui.message('箱底 '+[0,1,2].map(i=>items[packed[i]] || '＿').join(' / ')+' 箱口').className='offer';
    row(ui,items,i=>{
      if (i!==order[2-packed.length]) return save(packed,'先装后取，试试倒过来。');
      if (packed.length===2) return finish();
      save([...packed,i]);
    },packed);
  }

  // 每种面额都能重复选，题目保证三张能凑够。凑错可撤回，永远不扣玩家的钱。
  function change({ui,day,moves,save,finish}) {
    const values = [1,2,5];
    const goal = [8,9,12,6][(day/2-1)%4]; // 仅偶数日柜台换零，四种题轮流出现。
    const bills = moves.length<=2 && moves.every(i=>i<3) ? moves : [];
    const sum = bills.reduce((n,i)=>n+values[i],0);
    ui.message('从柜台里正好拿 3 张，一共凑 ¥'+goal+'。面额能重复选。');
    ui.message('已装 '+bills.length+'/3 张　¥'+sum+' / ¥'+goal).className='offer';
    row(ui,values.map(n=>'¥'+n),i=>{
      if (bills.length<2) return save([...bills,i]);
      if (sum+values[i]===goal) return finish();
      save([],'这三张合计 ¥'+(sum+values[i])+'，再凑一遍。');
    });
    if (bills.length) ui.option('拿回上一张',()=>save(bills.slice(0,-1)));
  }

  // 每轮洗牌后按天固定牌面。翻错时两张一起显示，玩家确认后仅盖回这两张。
  function pairs({ui,day,items,moves,save,finish}) {
    const pattern = [[0,1,2,1,0,2],[2,0,2,1,1,0],[1,2,0,2,0,1]][Math.floor(day/2)%3];
    // 只有最后翻开的两张允许不匹配，前面必须都成对，而且同一张牌不能翻两遍。
    const matched = moves.every((m,i)=>i%2===0 || i===moves.length-1 || pattern[m]===pattern[moves[i-1]]);
    const seen = matched && new Set(moves).size===moves.length && moves.length<6 ? moves : [];
    const miss = seen.length>0 && seen.length%2===0 && pattern[seen[seen.length-1]]!==pattern[seen[seen.length-2]];
    ui.message(miss ? '这两个不一样，记好位置再盖回去。' : '翻开两个相同的配成一对，找齐三对就能出发。');
    for (const start of [0,3]) {
      const labels = [0,1,2].map(i=>seen.includes(start+i) ? items[pattern[start+i]] : '? '+(start+i+1));
      row(ui,labels,i=>{
        const index = start+i;
        if (seen.length===5 && pattern[seen[4]]===pattern[index]) return finish();
        save([...seen,index]);
      },miss ? [0,1,2] : seen.map(m=>m-start));
    }
    if (miss) ui.main('盖回这两张',()=>save(seen.slice(0,-2)));
  }

  // 入口由地图或街景主动打开。未到现场只可导航，装好物品后也必须亲自送到终点。
  function open(r,ui,hint='') {
    const task = current(r);
    if (!task) {
      ui.panel('街坊委托');
      ui.message('今天两件事都帮完啦，明天再来！');
      return ui.main('返回街道',ui.close);
    }
    const {from,to,heading,brief,carrying,spot} = task;
    const {day,step,moves} = progress(r);
    const [,puzzle,,,reply,items] = stories[(day-1)%stories.length][Math.floor(step/2)];
    ui.panel(heading+' · '+(step<2 ? 1 : 2)+'/2');
    ui.message(dispatch.title(from)+' → '+dispatch.title(to)+'　酬谢 ¥'+reward);
    if (!dispatch.nearby(r,spot)) {
      ui.message((carrying ? '车上带着' : '过去帮忙准备')+brief+'，收工前送到就行。');
      // 委托与取送可能共用同一门店，导航时需记录本次是去领物件还是交给街坊。
      ui.main('带路去'+dispatch.title(spot),()=>ui.pin(spot,'errand'));
      ui.option('先忙别的',ui.close);
      return;
    }

    // 只存本轮所需的操作序号。检查同日、同阶段、同位置，防止旧按钮跨日或重复结算。
    function write(next,picks=[]) {
      if (r.day!==day || progress(r).step!==step || !dispatch.nearby(r,spot)) return false;
      r.errand={day,step:next,moves:picks};
      // 仅在跨阶段时收起本次委托导航。途中的解谜进度、其它任务和普通地点标记均保留。
      if (next!==step && r.pinKind==='errand' && r.pin===spot) {
        r.pin=null;r.pinKind='';
        ui.resetRoute?.();
      }
      return true;
    }
    if (carrying) {
      ui.main('交给街坊 · '+brief,()=>{
        if (!write(step+1)) return;
        // 和阶段一起入账，委托不算平台订单，不增加本月单量或改变当前订单。
        r.cash+=reward;
        r.today+=reward;
        r.earned+=reward;
        ui.commit();
        ui.panel('街坊酬谢 · +¥'+reward);
        ui.play('confirm');
        ui.message(reply);
        const next=current(r);
        if (next) ui.option('顺便看看 · '+next.heading,()=>open(r,ui));
        else ui.message('今天两件委托都完成了！');
        ui.main('返回街道',ui.close);
      });
      return;
    }
    if (hint) ui.message(hint);
    // 每一步都能刷新续玩；仅当前谜题的操作异常时，重置解谜步骤，不回退已领报酬。
    const safe = Array.isArray(moves) && moves.length<=6 && moves.every(n=>Number.isInteger(n)&&n>=0&&n<6);
    puzzle({ui,day,items,moves:safe ? moves : [],
      save(picks,notice) {
        if (!write(step,picks)) return;
        ui.commit();
        open(r,ui,notice);
      },
      finish() {
        if (!write(step+1)) return;
        ui.commit();
        open(r,ui);
        ui.play('ping');
      }
    });
  }
  return {current,open};
})();
