// 运行 npm test：从空档开始，真实触摸微信画布，不直接调用按钮回调或修改游戏状态。
'use strict';
const assert = require('node:assert/strict');
const launch = require('./runtime.cjs');

/** 走完首单与第一晚，用同一临时档案重启小游戏，检查继续游戏是否恢复当晚的维修进度。 */
async function play() {
  // 可选导出两组三张流程参考图，单独保存，不进入小游戏代码包。
  const capture = process.argv.includes('--screenshots');
  const { page, tap, close, errors } = await launch(capture ? {width:430,height:932,pixelRatio:2} : {});
  async function screenshot(name) {
    if (!capture) return;
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.screenshot({path:'release/参考图/' + name + '.png'});
  }
  page.setDefaultTimeout(6000);

  // 只读取游戏自己的存档，兼容小游戏存对象或保留原来的 JSON 字符串。
  const save = () => page.evaluate(() => {
    const raw = wx.getStorageSync('pixelwan:delivery:v1');
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  });

  // 等控件真正绘制后，再把热区中心从画布坐标换回设备逻辑像素。同名接单键取第一单。
  async function point(name, timeout = 6000) {
    const handle = await page.waitForFunction(name => {
      const ui = mini.ui;
      const area = ui.hits.find(({ node, label }) => !node.disabled &&
        (name === '#' + node.id || label === name || label.startsWith(name + '，')));
      if (!area) return null;
      return [(area.x + area.w / 2) * innerWidth / ui.W, (area.y + area.h / 2) * innerHeight / ui.H];
    }, name, { timeout }).catch(error => {
      throw new Error('等待可触摸控件失败：' + name, { cause: error });
    });
    const coords = await handle.jsonValue();
    await handle.dispose();
    return coords;
  }
  async function press(name) {
    await tap(...await point(name));
  }

  // 按住导航直至街道动作切换到取餐或送达。红灯会影响到达时间，不能按固定秒数松手。
  async function rideTo(action) {
    const [clientX, clientY] = await point('#guide');
    const touch = { identifier: 2, clientX, clientY };
    const finger = down => page.evaluate(({ down, touch }) => {
      wx.emit(down ? 'TouchStart' : 'TouchEnd', {
        touches: down ? [touch] : [], changedTouches: [touch], timeStamp: performance.now()
      });
    }, { down, touch });
    await finger(true);
    try {
      await point(action, 35000);
    } finally {
      await finger(false);
    }
    await press('#act');
  }

  try {
    // 租车后当天最多扣一次车租；地图只预览选点，返回街道再打开接单台。
    await page.evaluate(() => mini.ready.then(() => true));
    await screenshot('场景1-像素湾');
    for (const name of ['开始游戏', '#meet', '#finish', '#skipWalk', '#rent', '先去街上逛逛']) await press(name);
    const morning = await save();
    assert.equal(morning.checkpoint, 'ride');
    assert.equal(morning.run.cash, 110);
    await press('#atlas');
    await press('选择街区 ▾');
    await press('兰州拉面');
    await point('前往兰州拉面');
    await press('返回街道');
    await press('#phone');
    await screenshot('玩法1-选单');
    await press('接单');
    const order = (await save()).run.orders[0];
    assert.equal(order.kind, 0, '第一张教学单应为兰州拉面');

    // 第一通前老板来电选择回滚。确认奖金落盘后，用长按导航和室内快捷按钮完成两段路。
    await press('6分赚¥8');
    const call = (await save()).run;
    assert.equal(call.radio.active, null);
    assert.equal(call.cash, morning.run.cash + 8);
    await screenshot('场景2-骑行');
    await rideTo('取餐');
    await screenshot('玩法2-取餐');
    await press('快速取餐');
    const picked = (await save()).run.orders[0];
    assert.equal(picked.id, order.id);
    assert.equal(picked.picked, true);
    await rideTo('送达');
    await press('快速送达');
    await point('再接一单');
    // 等限时成就提示自然消失，再截取无遮挡的配送费与账户余额。
    if (capture) await page.waitForFunction(() => mini.ui.$('award').hidden);
    await screenshot('玩法3-结算');
    const delivered = (await save()).run;
    assert.equal(delivered.delivered, 1);
    assert.equal(delivered.orders.length, 0);
    assert.ok(delivered.cash > call.cash, '送达后应收到配送费');

    // 收工后转动维修板中央接头，切后台再返回，重载时只通过“继续游戏”恢复。
    for (const name of ['返回街道', '#endDay', '回出租屋', '接维修委托', '旋转接头 5']) await press(name);
    const night = await save();
    assert.equal(night.checkpoint, 'night');
    assert.equal(night.run.evening.wires.angles.length, 9);
    await page.evaluate(() => wx.emit('Hide'));
    await page.evaluate(() => wx.emit('Show'));
    await point('旋转接头 5');
    await page.reload();
    await page.evaluate(() => mini.ready.then(() => true));
    await press('继续游戏');
    await point('打开电脑');
    await screenshot('场景3-出租屋');
    await press('接维修委托');
    await point('旋转接头 5');
    const resumed = (await save()).run;
    assert.deepEqual(resumed.evening.wires, night.run.evening.wires);
    assert.equal(resumed.cash, night.run.cash);
    assert.equal(resumed.delivered, 1);
    assert.deepEqual(errors, []);
    console.log('通过：开局租车、地图选点、接单、来电、长按导航、快捷取送、收工维修、切后台与重启续玩。');
  } catch (error) {
    // 出错时保留当前画面的按钮和运行异常，定位是场景没有切换，还是按钮没有绘制。
    const labels = await page.evaluate(() => window.mini?.ui?.hits.map(hit => hit.label)).catch(() => []);
    console.error('当前热区：', labels, '运行异常：', errors);
    throw error;
  } finally {
    await close();
  }
}

play().catch(error => { console.error(error); process.exitCode = 1; });
