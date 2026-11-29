
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium,webkit}=require(process.argv[2]||'playwright');
const url=process.argv[3]||'http://127.0.0.1:4257/';
const output=process.env.QA_OUTPUT||'/tmp/ofx-playground-qa';
const engine=process.env.QA_ENGINE||'chromium';
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const b=engine==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try{
    const p=await b.newPage({viewport:{width:1440,height:1154}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    const el=s=>p.locator(s), click=s=>el(s).first().click(), path=k=>el(`[data-path="${k}"]`);
    const ready=()=>el('#app[data-screen=checkout]').waitFor({timeout:45000});
    const total=async()=>Number(await el('[data-total]').getAttribute('data-total'));
    const setPreset=n=>path('preset').selectOption(String(n));
    await p.goto(url);await ready();
    await p.screenshot({path:output+'/desktop.png'});await el('#viewport').screenshot({path:output+'/reference-a.png'});
    async function fold(key){
      const d=el('[data-fold="'+key+'"]');
      if(!await d.evaluate(n=>n.open))await d.locator('summary').click();
    }
    async function edit(key,value){await path(key).fill(value);await path(key).press('Enter');await path(key).press('Tab')}
    assert.equal(await path('preset').inputValue(),'14');
    assert.equal((await el('.ofx-wallet-balance').innerText()).replace(/\s/g,' '),'1 326 ₽');
    assert.equal(await el('.ofx-wallet-sbp').innerText(),'СБП');
    assert.equal(await el('.ofx-pay .pay-button').innerText(),'Пополнить и оплатить');
    const installment=el('[data-action=installments]');
    await installment.click();assert.equal(await installment.getAttribute('aria-checked'),'true');
    await installment.click();assert.equal(await installment.getAttribute('aria-checked'),'false');
    assert.equal(await el('.ofx-prepay').count(),1);
    await path('size.flags.trusts').selectOption('1');
    await edit('part.flags.trusts.0','Проверенный заказ');
    assert.equal(await el('.guarantee').innerText(),'Проверенный заказ');
    await fold('shipping');await path('offerBadge').uncheck();
    assert.equal(await el('.ofx-badge.lower').count(),0);
    await path('offerBadge').check();await edit('ship.badgeText','Дешевле здесь');
    await path('ship.badgeColor').fill('#123456');
    assert.equal(await el('.ofx-badge.lower').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(18, 52, 86)');
    await path('ship.more').uncheck();assert.equal(await el('.seller-group').first().locator('.see-more').count(),0);
    await path('size.ship.labels').selectOption('3');await edit('part.ship.labels.2','По записи');
    assert.match(await el('.seller-group').first().innerText(),/По записи/);
    await path('ship.chips').uncheck();assert.equal(await el('.seller-group').first().locator('.ofx-benefits').count(),0);
    await path('group').selectOption('2');assert.equal(await path('offerBadge').count(),0);
    await path('size.ship.trusts').selectOption('2');await edit('part.ship.trusts.1','Получение сегодня');
    assert.match(await el('.ofx-badge.restriction').innerText(),/ · Получение сегодня/);
    await fold('goods');await path('size.item.parts').selectOption('3');await edit('part.item.parts.2','В наличии');
    assert.match(await el('.ofx-unit-offer').innerText(),/ · В наличии/);
    await path('item.stepper').uncheck();assert.equal(await el('[data-product-id=loafers] .stepper').count(),0);
    await click('[data-action=guarantee]');assert.equal(await el('[data-action=guarantee]').getAttribute('aria-checked'),'true');
    await path('item.guarantee').uncheck();assert.equal(await el('.ofx-guarantee').count(),0);
    await path('item.offer').uncheck();assert.equal(await el('.ofx-unit-offer').count(),0);
    await fold('banner');await edit('flags.bannerTitle','Предоплата кошельком');
    await edit('flags.bannerSubtitle','Условия заказа');await path('flags.bannerColor').fill('#f0eadc');
    assert.match(await el('.ofx-prepay').innerText(),/Условия заказа/);
    await path('flags.banner').uncheck();assert.equal(await el('.ofx-prepay').count(),0);
    await click('[data-pg=tab][value=order]');await fold('order-items');await edit('item.title','Мои ботинки');
    await path('item.photo').selectOption('coat');assert.match(await el('[data-product-id=loafers]').innerText(),/Мои ботинки/);
    assert.match(await el('[data-product-id=loafers] .checkout-image img').getAttribute('src'),/c5dbc/);
    await el('#save-name').fill('Промо QA');await click('[data-pg=save]');await setPreset(3);await path('saved').selectOption('0');
    assert.equal(await el('.ofx-prepay').count(),0);assert.match(await el('.ofx-badge.restriction').innerText(),/Получение сегодня/);
    assert.equal(await el('.guarantee').innerText(),'Проверенный заказ');
    await el('#viewport').screenshot({path:output+'/promo-configured.png'});
    const expected={0:1,1:1,2:1,3:2,5:3,8:3,10:3,12:1,13:10,14:4};
    assert.equal(await path('preset').locator('option').count(),Object.keys(expected).length);
    for(const [id,count] of Object.entries(expected)){
      await setPreset(id);
      assert.equal(await el('.checkout-item').count(),count);
      assert.equal(await el('[data-action=skip],[data-action=warranty],[data-path="ship.skip"],[data-path="item.warranty"]').count(),0);
      assert(Number.isFinite(await total()));
    }
    await setPreset(3);const beforeExclude=await total();await click('[data-action=toggle-checkout-item][data-id=coat]');assert.equal(beforeExclude-await total(),4000);
    await setPreset(0);await click('[data-pg=tab][value=order]');await click('[data-action=increase][data-id=loafers]');assert.equal(await path('quantity').inputValue(),'2');
    await path('item.price').fill('11000');await path('item.price').press('Tab');assert.equal(await total(),22100);
    await click('[data-action=add-recommendation][data-id=pants]');assert.equal(await el('.checkout-item').count(),2);await path('target').selectOption('pants');
    await fold('order-ship');await path('group').selectOption('2');await path('method').selectOption('courier');
    assert.equal(await path('method').locator('option').count(),3);
    await setPreset(3);await click('.ofx-next');await click('[data-sheet=address]');await click('[data-delivery-action=map]');await click('[data-delivery-action=confirm-point]');assert.equal(await el('#delivery-layer').isHidden(),true);
    await click('[data-action=payment]');await click('.payment-option[data-method=sbp]');assert.equal(await el('.ofx-wallet').count(),0);
    await click('[data-action=bundle]');await click('[data-action=bundle-add]');await click('.bundle-close');assert.equal(await el('.checkout-item').count(),3);
    const beforePromo=await total();await click('[data-action=promo-edit]');await el('#promo-code').fill('DEMO');await el('#promo-code').press('Enter');assert.match(await el('.ofx-summary').innerText(),/DEMO/);
    await click('[data-pg=tab][value=promo]');assert.equal(beforePromo-await total(),3000);
    await el('#save-name').fill('Демо QA');await click('[data-pg=save]');const savedTotal=await total();
    await setPreset(0);await path('saved').selectOption('1');assert.equal(await total(),savedTotal);
    let shared;
    if(engine==='chromium'){await p.context().grantPermissions(['clipboard-read','clipboard-write']);await click('[data-pg=share]');await el('#pg-notice').filter({hasText:'скопирована'}).waitFor();shared=await p.evaluate(()=>navigator.clipboard.readText())}
    else{shared=await p.evaluate(async()=>{const {restore,shareURL}=await import('./scenario-storage.mjs');return shareURL(restore(JSON.parse(localStorage.getItem('ofx-playground.v1.saved'))[1].data))})}
    assert(shared.includes('#'));await p.goto(shared);await p.reload();await ready();assert.equal(await total(),savedTotal);assert.match(await el('.ofx-summary').innerText(),/DEMO/);
    await click('[data-pg=mode][value=review]');await click('[data-pg=next]');await path('check.5').selectOption('Проверен');await click('[data-pg=prev]');
    await click('[data-pg=mode][value=preview]');assert(await el('#config').isHidden());assert(await el('#scenario').isHidden());await click('.pg-exit');
    await setPreset(3);await click('[data-action=back]');assert(await el('.q1-card').isVisible());await click('.q1-footer [data-action=buy]');await ready();
    for(const [width,height] of [[320,568],[390,844],[1280,800]]){
      await p.setViewportSize({width,height});await p.screenshot({path:output+'/screen-'+width+'.png'});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      if(width<500){await click('[data-pg=mobile][value=config]');await click('[data-pg=max]');await click('[data-pg=mobile][value=phone]');assert.equal(await el('.checkout-item').count(),10);await click('[data-pg=mode][value=preview]');assert(await el('.checkout-scroll').isVisible());await click('.pg-exit')}
    }
    await p.waitForLoadState('networkidle');assert.deepEqual(errors,[]);console.log('PASS: panels, Figma-only options, totals, maps, promo, payment, bundle, recommendations, save/share, review, preview, Q1 card and responsive sizes');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
