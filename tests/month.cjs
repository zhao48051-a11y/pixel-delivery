// 整月模拟：从空浏览器逐日走 UI，读取游戏自己保存的值。只接管帧时钟，绝不写档或直接调用业务逻辑。
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
// 默认读取项目安装的 Playwright，也允许测试环境指定模块路径。
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname,'..');
const entry = process.argv.includes('--source') ? 'index.html' : '程序员再就业指南-外卖篇.html';
const url = pathToFileURL(path.join(root,entry)).href;
// 开局现金已经扣除预交的两千二，月中只补房租差额。出勤一小时每人贡献一单和一元。
const opening = 128, vehicle = 18, hire = 40, rent = 2800 - 2200;
const results = [];

// 按每帧 120 毫秒推进游戏原有时钟。街道画布仅丢弃绘图调用，出租屋和结局正常绘制。
function testClock() {
  let now = 0, seq = 0;
  const queue = new Map();
  performance.now = () => now;
  window.requestAnimationFrame = fn => {queue.set(++seq,fn);return seq;};
  window.cancelAnimationFrame = id => queue.delete(id);
  window.tick = count => {
    for(let i=0;i<count;i++){
      now+=120;
      const callbacks = Array.from(queue.values());
      queue.clear();
      for(const fn of callbacks) fn(now);
    }
  };
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(...args) {
    const ctx = get.apply(this,args);
    if(this.id==='city') {
      for(const name of ['drawImage','fillRect','strokeRect','fillText','strokeText']) ctx[name] = () => {};
    }
    return ctx;
  };
}

// 每轮使用新的隔离档案，按计划等待指定的营业时间，逐次检查扣款和队员订单。
async function play(browser, goal) {
  const ctx = await browser.newContext({offline:true,viewport:{width:1200,height:760}});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(4500);
  await page.addInitScript(testClock);
  await page.goto(url);
  const read = () => page.evaluate(()=>JSON.parse(localStorage.getItem('pixelwan:delivery:v1')).run);
  const click = selector => page.locator(selector).first().click();
  const byLabel = label => page.getByRole('button',{name:label}).first().click();
  // 前五晚每晚招一人，现金不足的第 4 天应自动换免费自行车。第 6 天起均匀安排满编班次。
  // 999 单组只在第 2 天提前一小时收工，单人出勤少一单，其他排班完全相同。
  function slot(day) {
    if(day===1) return 0;
    if(day<=5) return day===2 && goal===999 ? 16 : 17;
    if(day<=21) return goal===1125 ? 8 : 7;
    return goal===1125 ? 7 : 6;
  }
  try {
    assert.equal(await page.evaluate(()=>localStorage.getItem('pixelwan:delivery:v1')),null);
    await click('#play');
    await click('#meet');
    await click('#finish');
    await page.evaluate(()=>window.tick(38));
    await click('#rent');
    let count=0, paidDay=0, deferred=0;
    for(let day=1;day<=30;day++){
      const before=await read();
      assert.equal(before.day,day);
      assert.equal(before.team,Math.min(day-1,5));
      assert.equal(before.jobs,count);
      const expected = opening-vehicle*Math.min(day,3)-hire*before.team+count-(paidDay?rent:0);
      assert.equal(before.cash,expected,'第 '+day+' 天出车后的余额不符');
      assert.equal(before.bike,day>=4,'第 '+day+' 天出车车型不符');
      assert.equal(before.housing,rent);
      assert.equal(before.rentDay,paidDay ? 38 : 8);
      assert.deepEqual(before.lease,{day:Math.min(day,3),fee:vehicle});
      if(day===4) {
        assert.ok(before.cash<vehicle);
        results.push(goal+' 目标 · 前三天电动车租金共 ¥54；第 4 天余额 ¥'+before.cash+'，自动改骑免费自行车。');
      }
      await byLabel('先去街上逛逛');
      // 每小时需 15 秒，即 125 个 120ms 的帧；多一帧防止浮点进位误差。
      await page.evaluate(n=>window.tick(n),slot(day)*125+1);
      await click('#endDay');
      await byLabel('回出租屋');
      const earned=slot(day)*before.team;
      count+=earned;
      const night=await read();
      assert.equal(night.teamToday,earned);
      assert.equal(night.delivered,earned);
      assert.equal(night.jobs,count);
      assert.equal(night.earned,count);
      assert.equal(night.cash,before.cash+earned);
      assert.equal(night.endings.includes('单王'),count>=1000);
      if(day<=5){
        await byLabel('再就业计划');
        await byLabel('招募骑手');
        const hired=await read();
        assert.equal(hired.team,day);
        assert.equal(hired.cash,night.cash-hire);
        assert.equal(hired.endings.includes('骑手站长'),day>=3);
        await click('#night .n-heading button');
      }
      if(day<30) {
        await byLabel('睡觉');
        // 第 7 晚余额不足，实际选择继续出勤。第一次攒够余款时缴清，此后不应再扣。
        if(day>=7 && !paidDay) {
          if(night.cash<rent) {
            await byLabel('再跑一天');
            deferred++;
          } else {
            await byLabel('交租');
            paidDay=day;
          }
          const awake=await read();
          assert.equal(awake.day,day+1);
          assert.equal(awake.cash,night.cash-(paidDay ? rent : 0));
          if(paidDay) {
            assert.equal(deferred,paidDay-7);
            results.push(goal+' 目标 · 第 7 晚起延期 '+deferred+' 次，未提前扣款；第 '+paidDay+' 晚补交 ¥'+rent+'，余额 ¥'+night.cash+' → ¥'+awake.cash+'，后续未重扣。');
          }
        }
      }
    }
    assert.equal(count,goal);
    assert.ok(paidDay>7 && paidDay<30);
    await byLabel('选择本月结局');
    assert.equal(await page.getByRole('button',{name:'单王'}).isEnabled(),goal>=1000);
    const ending=goal===999 ? '骑手站长' : '单王';
    await byLabel(ending);
    const final=await read();
    assert.equal(final.evening.final,ending);
    await page.reload();
    await click('#play');
    assert.equal(await page.locator('#night .n-heading h2').innerText(),ending);
    assert.deepEqual(await read(),final);
    assert.deepEqual(errors,[]);
    assert.equal(final.cash,opening-vehicle*3-hire*5+goal-rent);
    results.push('通过 · 第 30 晚 '+count+' 单，余额 ¥'+final.cash+'。单王'+(goal<1000?'不可选':'可选')+'，选择「'+ending+'」，刷新后原样恢复。');
  } finally {await ctx.close();}
}

// 三个独立月分别检查自然满编节奏及 999 / 1000 单边界。
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    results.push('Chrome '+browser.version()+' · node tests/month.cjs'+(entry==='index.html'?' --source':'')+' · '+entry+' · 离线三轮隔离空档。');
    results.push('通过 UI 前五晚各花 ¥40 招一人。首日立即收工，第 2～5 天出勤 17 小时（999 单组第 2 天为 16 小时）。玩家本人不接单。');
    results.push('第 6～21 天每日出勤 7 小时，第 22～30 天每日 6 小时；1125 单组这两段各多 1 小时。核对初始 ¥128、车租、预缴后待补房租 ¥600 及逐日余额。');
    results.push('以每帧 120 毫秒加速时钟，跳过街道画布绘制，不修改代码、存档或业务参数。未实测 30 天真人耗时。');
    for(const goal of [1125,1000,999]) {
      await play(browser,goal);
      console.log(results.slice(-3).join('\n'));
    }
    fs.writeFileSync(path.join(__dirname,'month-result.txt'),results.join('\n')+'\n');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
