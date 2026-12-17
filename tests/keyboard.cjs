// 弹窗快捷键回归：只在临时 Chrome 档案中玩新游戏、试跑，不写玩家的存档。
'use strict';
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
// 默认读取项目安装的 Playwright，也允许测试环境指定模块路径。
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url=pathToFileURL(path.join(__dirname,'..','程序员再就业指南-外卖篇.html')).href;

// 从玩家能看到的按钮、选中状态和存档结果断言，覆盖按住不放与重建面板。
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1160,height:710}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(4500);
    const keys=async sequence=>{for(const k of sequence.split(' '))await p.keyboard.press(k);};
    const current=()=>p.locator(':focus').innerText();
    const selected=()=>p.locator('.phone-tabs [aria-pressed=true]').getAttribute('data-menu-tab');
    const read=()=>p.evaluate(()=>localStorage.getItem('pixelwan:delivery:v1'));
    await p.goto(url);
    await p.locator('#options').click();
    // 系统要求减少动效时，隐藏的动画开关不能占一个选择位置。
    await keys('s Enter s');
    assert.equal(await current(),'完成');
    await keys('Enter');
    assert.equal(await p.locator('#settings').isVisible(),false);
    // 开局到接单台。教程不能用 Esc 跳过，长按 E 只能切换一次页签。
    for(const id of ['play','meet','finish','rent']) await p.locator('#'+id).click();
    await keys('Escape s w Enter');
    assert.equal(await current(),'接单');
    assert.equal(await p.locator('.phone-tabs button').count(),2);
    await p.keyboard.down('e');
    await p.keyboard.down('e');
    await p.keyboard.up('e');
    assert.equal(await selected(),'booked');
    await keys('q a');
    assert.equal(await current(),'放弃');
    await keys('d s s');
    assert.equal(await current(),'接单');
    assert(await p.locator(':focus').evaluate(b=>{
      const box=b.getBoundingClientRect();
      return box.top>=document.querySelector('.sheet-head').getBoundingClientRect().bottom &&
        box.bottom<=b.closest('dialog').getBoundingClientRect().bottom;
    }));
    // 接单后确认收工要明确选退出；切换夜间物件不花钱、不推进时间，接线保留格子。
    await keys('w w Enter h');
    assert.equal(await current(),'继续跑单');
    await keys('Enter b');
    assert.match(await current(),/找换电柜/);
    await keys('Escape h w Enter');
    const night=await read();
    await keys('e e d s');
    assert.match(await p.locator(':focus').getAttribute('aria-label'),/旋转接头 5/);
    assert.equal(await read(),night);
    await keys('Enter');
    assert.match(await p.locator(':focus').getAttribute('aria-label'),/旋转接头 5/);
    await keys('Escape s Enter');
    assert.equal(await current(),'保留进度');
    await keys('d Escape');
    const original=await read();
    assert.equal(JSON.parse(original).checkpoint,'night');

    // 试跑解锁第三页；修改规则后仅切页不保存，Esc 回街道后 E 即可进店。
    await p.goto(url+'?rush=1');
    await keys('s Enter p q');
    assert.equal(await selected(),'system');
    await keys('Control+a 5 d');
    assert.equal(await p.locator('.filters input').nth(1).evaluate(b=>b===document.activeElement),true);
    await keys('s Enter');
    assert.equal(await p.locator('.filters input[type=checkbox]').isChecked(),false);
    await keys('e');
    assert.equal(await selected(),'new');
    await keys('q');
    assert.equal(await p.locator('.filters input').first().inputValue(),'8');
    await keys('q');
    assert.equal(await selected(),'booked');
    await keys('Escape e');
    await p.locator('.walk-field').waitFor();
    await keys('w w d');
    assert.equal(await p.locator('.walk-field button:focus').count(),1);
    await keys('q');
    assert.equal(await p.locator('#sheet').isVisible(),false);
    assert.equal(await read(),original);
    assert.deepEqual(errors,[]);
    console.log('通过：设置、接单与滚动、长按翻页、收工保护、夜间接线、重开保护、试跑切页与取餐，正式档未变化。');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
