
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
    await p.goto(url);await ready();
    await p.screenshot({path:output+'/desktop.png'});await el('#viewport').screenshot({path:output+'/reference-a.png'});
    async function fold(key){
      const d=el('[data-fold="'+key+'"]');
      if(!await d.evaluate(n=>n.open))await d.locator('summary').click();
    }
    async function edit(key,value){await path(key).fill(value);await path(key).press('Enter');await path(key).press('Tab')}
    async function assertSelectionOnPhotos(){
      const positions=await el('.checkout-item').evaluateAll(items=>items.map(item=>{
        const photo=item.querySelector('.checkout-image').getBoundingClientRect();
        const check=item.querySelector('.ofx-select').getBoundingClientRect();
        return {id:item.dataset.productId, anchored:Math.abs(check.left-photo.left)<1 && Math.abs(check.top-photo.top)<1 && check.right<=photo.right && check.bottom<=photo.bottom};
      }));
      assert(positions.length>0);
      for(const {id,anchored} of positions)assert(anchored,'Чекбокс на фотографии: '+id);
    }
    await assertSelectionOnPhotos();
    assert.equal(await el('.checkout-item').count(),1);
    assert.deepEqual(await el('.pg-modes button').allTextContents(),['Playground','Preview']);
    assert.deepEqual(await el('#scenario h3').allTextContents(),['Активные функции','Правила расчёта']);
    assert.equal(await el('#config > :first-child').getAttribute('aria-label'),'Настройки экрана');
    assert.equal(await el('[data-path=preset],#save-name,#checklist,[data-pg=share]').count(),0);

    const geometry=()=>el('.ofx-pay').evaluate(node=>Array.from(node.children,element=>[element.offsetLeft,element.offsetWidth,element.offsetHeight]));
    const layout=await geometry();
    assert.deepEqual(layout,[[16,114,56],[136,223,52]]);
    const base=await total();
    await click('[data-action=add-recommendation][data-id=premiataLaces]');
    assert.equal(await total()-base,396+175);
    await click('.checkout-item [data-action=increase][data-id=premiataLaces]');
    await click('.checkout-item [data-action=increase][data-id=premiataLaces]');
    assert.equal(await total()-base,396*3*.75+175);
    assert.equal(await el('.seller-group').count(),2);
    for(const delivery of await el('.ofx-delivery').all())assert.doesNotMatch(await delivery.innerText(),/Sport Plite|Владимир Петербургский/);
    await click('[data-action=toggle-checkout-item][data-id=premiataLaces]');assert.equal(await total(),base);
    await click('[data-action=toggle-checkout-item][data-id=premiataLaces]');
    await assertSelectionOnPhotos();
    await fold('goods');await path('item.offer').check();await assertSelectionOnPhotos();
    await click('[data-action=toggle-checkout-item][data-id=puma]');await assertSelectionOnPhotos();
    await click('[data-action=toggle-checkout-item][data-id=puma]');await path('item.offer').uncheck();
    const beforePromo=await total();await click('[data-action=promo-edit]');await el('#promo-code').fill('DEMO');await el('#promo-code').press('Enter');
    assert.equal(beforePromo-await total(),3000);
    await click('[data-action=bundle]');await click('[data-action=bundle-add]');await click('.bundle-close');
    assert.equal(await el('.checkout-item').count(),3);
    await fold('shipping');
    await path('informer.lower').check();await path('informer.restriction').check();
    assert.equal(await el('.seller-group').first().locator('.ofx-badge').count(),2);
    assert.equal(await el('.seller-group').last().locator('.ofx-badge').count(),0);
    assert.match(await el('#scenario').innerText(),/без проверки и отказа/);
    await path('informer.lower').uncheck();assert.equal(await el('.ofx-badge.lower').count(),0);
    await path('informer.restriction').uncheck();assert.equal(await el('.ofx-badge').count(),0);
    await click('[data-pg=tab][value=order]');await fold('order-ship');
    assert.equal(await path('item.seller').count(),0);
    assert.deepEqual(await path('pickup').locator('option:not(:disabled)').allTextContents(),['5Post','Яндекс','Почта России']);
    const carrier=el('.ofx-carrier').first(), logo=carrier.locator('.ofx-carrier-icon');
    assert.equal(await logo.getAttribute('src'),'assets/figma/a9ecb.svg');
    assert.deepEqual(await logo.evaluate(n=>[n.offsetWidth,n.offsetHeight]),[19,18]);
    const subtotalWithoutFirstDelivery=await total()-Number(await path('ship.delivery').inputValue());
    for(const [id,name,file,fee] of [['fivepost','5Post','delivery/5post.png',19],['yandex','Яндекс','60d3d.png',1],['post','Почта России','delivery/139e1.png',120]]){
      await path('pickup').selectOption(id);
      assert.equal(await carrier.locator('strong').innerText(),name);
      assert.equal(await logo.getAttribute('src'),'assets/'+file);
      assert.deepEqual(await logo.evaluate(n=>[n.offsetWidth,n.offsetHeight]),[16,16]);
      assert.equal(await total(),subtotalWithoutFirstDelivery+fee);
    }
    for(const mode of ['courier','self']){
      await path('method').selectOption(mode);assert.equal(await path('pickup').count(),0);
    }
    await path('method').selectOption('pickup');assert.equal(await path('pickup').inputValue(),'post');
    await click('.ofx-next');await click('[data-sheet=address]');
    assert.equal(await el('input[name=pickup-address]:checked').inputValue(),'post');
    await click('[data-delivery-action=map]');await click('[data-point=fivepost]');
    assert.equal(await el('.pickup-logo').getAttribute('src'),'assets/delivery/5post.png');
    await click('[data-delivery-action=confirm-point]');assert(await el('#delivery-layer').isHidden());
    assert.equal(await path('pickup').inputValue(),'fivepost');
    assert.equal(await total(),subtotalWithoutFirstDelivery+19);
    for(const id of ['sbp','cash','sber','tbank','new-card','wallet']){
      await click('.ofx-pay .payment-logo');await click('.payment-option[data-method='+id+']');
      assert.deepEqual(await geometry(),layout);
      assert.deepEqual(await el('.payment-logo > span').evaluate(n=>[n.offsetWidth,n.offsetHeight]),[114,51]);
      assert.equal(await el('.ofx-wallet').count(),Number(id==='wallet'));
    }
    await click('[data-pg=tab][value=order]');await edit('item.title','Моя пара');assert.match(await el('.checkout-item').first().innerText(),/Моя пара/);
    const finalTotal=await total();
    await click('[data-pg=mode][value=preview]');assert(await el('#config').isHidden());assert(await el('#scenario').isHidden());await click('.pg-exit');assert.equal(await total(),finalTotal);
    await click('[data-action=back]');assert(await el('.q1-card').isVisible());await click('.q1-footer [data-action=buy]');await ready();
    for(const [width,height] of [[320,568],[390,844],[1280,800]]){
      await p.setViewportSize({width,height});await p.screenshot({path:output+'/screen-'+width+'.png'});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      await assertSelectionOnPhotos();assert.deepEqual(await geometry(),layout);
      await click('[data-pg=mode][value=preview]');assert(await el('.checkout-scroll').isVisible());await click('.pg-exit');
    }
    await p.waitForLoadState('networkidle');assert.deepEqual(errors,[]);console.log('PASS: direct checkout, discounts, delivery, informer combinations, payment methods, panels and preview');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
