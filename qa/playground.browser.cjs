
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
    const el=s=>p.locator(s), click=s=>el(s).first().click();
    let editingBlock=1;
    const path=k=>el(`:is([data-block="${editingBlock}"], .pg-module:not(:has([data-block]))) [data-path="${k}"]`);
    const switchFor=n=>el(`[data-block="${n}"] [role=switch]`);
    const ready=()=>el('#app[data-screen=checkout]').waitFor({timeout:45000});
    const total=async()=>Number(await el('[data-total]').getAttribute('data-total'));
    await p.goto(url);await ready();
    await p.screenshot({path:output+'/desktop.png'});await el('#viewport').screenshot({path:output+'/reference-a.png'});
    async function fold(key){
      const d=el((key==='order-ship'||key==='order-items'?`[data-block="${editingBlock}"] `:'')+'[data-fold="'+key+'"]');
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
    assert.deepEqual(await el('.pg-config-tabs button').allTextContents(),['Чекаут','Промо']);
    assert.equal(await el('.pg-config-tabs [aria-pressed=true]').innerText(),'Чекаут');
    assert.deepEqual(await el('.pg-modes button').allTextContents(),['Playground','Preview']);
    assert.deepEqual(await el('#scenario h3').allTextContents(),['Активные функции','Правила расчёта']);
    assert.equal(await el('#config > :first-child').getAttribute('aria-label'),'Настройки экрана');
    assert.equal(await el('[data-path=preset],#save-name,#checklist,[data-pg=share]').count(),0);

    const firstLine=el('.delivery-line').first();
    const normalized=text=>text.replace(/\s+/g,' ').trim();
    const lineText=async()=>normalized(await firstLine.innerText());
    async function checkLine(){
      const fee=Number(await path('ship.delivery').inputValue());
      const expected=[fee+' ₽',await path('ship.timing').inputValue(),await path('ship.address').inputValue()].filter(Boolean).join(' · ');
      assert.equal(await lineText(),normalized(expected));
      assert.equal(await el('.ofx-next img').first().getAttribute('src'),'assets/figma/pickup-chevron.svg');
      assert.equal(await el('.ofx-next').first().evaluate(n=>getComputedStyle(n).backgroundColor),'rgba(0, 0, 0, 0)');
    }
    assert.equal(await lineText(),'51 ₽ · 1–2 дня · Мирской переулок, 10');
    assert.equal(await firstLine.evaluate(n=>n.offsetHeight),20);
    const summaryFonts=await el('.ofx-summary .ofx-row :is(span,button,small,em)').evaluateAll(nodes=>nodes.map(n=>[getComputedStyle(n).fontFamily,getComputedStyle(n).fontWeight]));
    const deliveryFont=await firstLine.evaluate(n=>[getComputedStyle(n).fontFamily,getComputedStyle(n).fontWeight]);
    assert.equal(deliveryFont[1],'400');
    for(const style of summaryFonts)assert.deepEqual(style,deliveryFont);
    assert.equal(await el('.see-more img').count(),0);
    await click('.see-more');assert(await el('#ofx-dialog').isVisible());await click('#ofx-dialog [data-sheet=close]');
    const more=id=>el('.ofx-item-more[data-id="'+id+'"]');
    await more('puma').click();
    assert.deepEqual(await el('[data-item-command]').allTextContents(),['Добавить в избранное','Найти похожее','Удалить']);
    assert.equal(await el('.item-actions-sheet h2').count(),0);
    await click('[data-item-command=favorite]');await more('puma').click();
    assert.equal(await el('[data-item-command=favorite]').innerText(),'Убрать из избранного');
    await click('[data-item-command=similar]');
    assert.equal(await el('.checkout-recs h2').innerText(),'Похожие товары');
    assert.equal(await el('.checkout-recs [data-action=add-recommendation][data-id=puma]').count(),0);
    await click('.checkout-recs [data-action=add-recommendation][data-id=balance]');
    await click('[data-action=all-recommendations]');
    await click('.checkout-item [data-action=increase][data-id=balance]');
    await more('balance').click();await click('[data-item-command=remove]');
    assert.equal(await el('[data-product-id=balance]').count(),0);
    assert.equal(await el('.checkout-item').count(),1);
    const geometry=()=>el('.ofx-pay').evaluate(node=>Array.from(node.children,element=>[element.offsetLeft,element.offsetWidth,element.offsetHeight]));
    const layout=await geometry();
    assert.deepEqual(layout,[[16,114,56],[136,223,52]]);
    const wallet=el('.ofx-wallet');
    async function checkWallet(){
      assert.equal(await wallet.locator('.ofx-wallet-title').innerText(),'Кошелёк');
      assert.equal(normalized(await wallet.locator('.ofx-wallet-balance').innerText()),'1 326 ₽');
      assert.doesNotMatch(await wallet.innerText(),/СБП/);
      const logo=wallet.locator('img');
      assert.equal(await logo.getAttribute('src'),'assets/figma/a9ecb.svg');
      assert.deepEqual(await logo.evaluate(n=>[n.offsetWidth,n.offsetHeight]),[19,18]);
      const box=await wallet.evaluate(n=>[getComputedStyle(n).backgroundColor,getComputedStyle(n).borderTopWidth,...Array.from(n.children,c=>[c.offsetLeft,c.offsetTop])]);
      assert.deepEqual(box,['rgb(235, 235, 235)','0px',[10,7],[87,6],[11,27]]);
    }
    await checkWallet();assert.equal(await el('.ofx-pay .pay-button').innerText(),'Пополнить и оплатить');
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
    await click('[data-pg=tab][value=promo]');await fold('goods');await path('item.offer').check();await assertSelectionOnPhotos();
    await more('puma').click();await el('.item-actions-sheet').waitFor();await p.keyboard.press('Escape');
    assert(await el('#info-layer').isHidden());
    await click('[data-action=toggle-checkout-item][data-id=puma]');await assertSelectionOnPhotos();
    await click('[data-action=toggle-checkout-item][data-id=puma]');await path('item.offer').uncheck();
    const beforePromo=await total();await click('[data-action=promo-edit]');await el('#promo-code').fill('DEMO');await el('#promo-code').press('Enter');
    assert.equal(beforePromo-await total(),3000);
    await click('[data-action=bundle]');await click('[data-action=bundle-add]');await click('.bundle-close');
    assert.equal(await el('.checkout-item').count(),3);
    await fold('shipping');
    const informer=path('ship.informer'), badgeIn=(index)=>el('.seller-group').nth(index).locator('.ofx-badge');
    const groups=await path('group').locator('option').evaluateAll(options=>options.map(option=>option.value));
    const variants=[
      ['paid','Платный отказ','rgb(232, 0, 62)','7b12a.svg'],
      ['faster','есть доставка быстрее','rgb(150, 94, 235)','informer-fast.svg'],
      ['closer','есть ПВЗ ближе','rgb(194, 193, 190)','b0604.svg'],
      ['lower','есть цена дешевле','rgb(194, 193, 190)','b0604.svg'],
      ['restriction','без проверки и отказа','rgb(252, 164, 0)','7b12a.svg']
    ];
    assert.equal(await informer.inputValue(),'none');
    assert.deepEqual(await informer.locator('option').allTextContents(),['Без информера',...variants.map(v=>v[1])]);
    for(const [id,label,color,icon] of variants){
      await informer.selectOption(id);
      assert.equal(await badgeIn(0).count(),1);assert.equal(await badgeIn(1).count(),0);
      assert.equal(await badgeIn(0).innerText(),label);
      const badgeType=await badgeIn(0).evaluate(node=>{
        const style=getComputedStyle(node);
        return [style.fontFamily.split(',')[0].replaceAll('"','').trim(),style.fontWeight,document.fonts.check('400 11px "Avito Sans Text"',node.textContent)];
      });
      assert.deepEqual(badgeType,['Avito Sans Text','400',true]);
      assert.equal(await badgeIn(0).evaluate(n=>getComputedStyle(n).backgroundColor),color);
      assert.equal(await badgeIn(0).locator('img').getAttribute('src'),'assets/figma/'+icon);
      assert.deepEqual(await badgeIn(0).locator('img').evaluate(n=>[n.offsetWidth,n.offsetHeight]),[16,16]);
      assert((await el('.pg-tags span').allTextContents()).includes(label));
    }
    await path('group').selectOption(groups[1]);await informer.selectOption('paid');
    assert.equal(await badgeIn(0).innerText(),'без проверки и отказа');
    assert.equal(await badgeIn(1).innerText(),'Платный отказ');
    await informer.selectOption('none');await path('group').selectOption(groups[0]);
    assert.equal(await informer.inputValue(),'restriction');
    await informer.selectOption('none');assert.equal(await el('.ofx-badge').count(),0);
    await click('[data-pg=tab][value=order]');await fold('order-ship');
    assert.equal(await path('item.seller').count(),0);
    assert.deepEqual(await path('pickup').locator('option:not(:disabled)').allTextContents(),['5Post','Яндекс','Почта России']);
    const carrier=el('.ofx-carrier').first(), logo=carrier.locator('.ofx-carrier-icon');
    assert.equal(await logo.getAttribute('src'),'assets/figma/a9ecb.svg');
    assert.deepEqual(await logo.evaluate(n=>[n.offsetWidth,n.offsetHeight]),[19,18]);
    const subtotalWithoutFirstDelivery=await total()-Number(await path('ship.delivery').inputValue());
    for(const [id,name,file,fee] of [['fivepost','5Post','delivery/5post.png',19],['yandex','Яндекс','60d3d.png',1],['post','Почта России','delivery/139e1.png',120]]){
      await path('pickup').selectOption(id);await checkLine();
      assert.equal(await carrier.locator('strong').innerText(),name);
      assert.equal(await logo.getAttribute('src'),'assets/'+file);
      assert.deepEqual(await logo.evaluate(n=>[n.offsetWidth,n.offsetHeight]),[16,16]);
      assert.equal(await total(),subtotalWithoutFirstDelivery+fee);
    }
    for(const mode of ['courier','self']){
      await path('method').selectOption(mode);await checkLine();assert.equal(await path('pickup').count(),0);
    }
    await path('method').selectOption('pickup');assert.equal(await path('pickup').inputValue(),'post');
    await click('.ofx-next');await click('[data-sheet=address]');
    assert.equal(await el('input[name=pickup-address]:checked').inputValue(),'post');
    await click('[data-delivery-action=map]');await click('[data-point=fivepost]');
    assert.equal(await el('.pickup-logo').getAttribute('src'),'assets/delivery/5post.png');
    await click('[data-delivery-action=confirm-point]');assert(await el('#delivery-layer').isHidden());
    assert.equal(await path('pickup').inputValue(),'fivepost');
    assert.equal(await total(),subtotalWithoutFirstDelivery+19);
    const originalAddress=await path('ship.address').inputValue();
    await edit('ship.address','Санкт-Петербург, Большой проспект Петроградской стороны, дом 27, корпус 2');
    assert(await firstLine.evaluate(n=>n.offsetHeight>20 && n.scrollWidth<=n.clientWidth));
    await edit('ship.address',originalAddress);await checkLine();
    const timing=await path('ship.timing').inputValue();
    await edit('ship.delivery','0');await edit('ship.timing','');await checkLine();
    assert.equal(await lineText(),'0 ₽ · '+originalAddress);
    await edit('ship.delivery','19');await edit('ship.timing',timing);
    await click('[data-pg=tab][value=promo]');await fold('discount');await edit('ship.discount','4');
    assert.equal(await lineText(),'15 ₽ · '+timing+' · '+originalAddress);
    await edit('ship.discount','0');
    for(const id of ['sbp','cash','sber','tbank','new-card','wallet']){
      await click('.ofx-pay .payment-logo');await click('.payment-option[data-method='+id+']');
      assert.deepEqual(await geometry(),layout);
      assert.deepEqual(await el('.payment-logo > span').evaluate(n=>[n.offsetWidth,n.offsetHeight]),[114,51]);
      assert.equal(await el('.ofx-wallet').count(),Number(id==='wallet'));
      if(id==='wallet')await checkWallet();
    }
    await click('[data-pg=tab][value=order]');await fold('order-items');await edit('item.title','Моя пара');assert.match(await el('.checkout-item').first().innerText(),/Моя пара/);
    const finalTotal=await total();
    await click('[data-pg=mode][value=preview]');assert(await el('#config').isHidden());assert(await el('#scenario').isHidden());
    await more('puma').click();await p.keyboard.press('Escape');assert(await el('#info-layer').isHidden());
    assert.equal(await el('body').getAttribute('data-mode'),'preview');await click('.pg-exit');assert.equal(await total(),finalTotal);
    await click('[data-action=back]');assert(await el('.q1-card').isVisible());await click('.q1-footer [data-action=buy]');await ready();
    for(const [width,height] of [[320,568],[390,844],[1280,800]]){
      await p.setViewportSize({width,height});await p.screenshot({path:output+'/screen-'+width+'.png'});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      await assertSelectionOnPhotos();assert.deepEqual(await geometry(),layout);
      await click('[data-pg=mode][value=preview]');assert(await el('.checkout-scroll').isVisible());await click('.pg-exit');
    }
    await p.goto(url);await ready();
    assert.equal(await el('[data-path=itemCount],[data-path=blockCount],[data-path=group]').count(),0);
    assert.equal(await el('.pg-block-switch').count(),3);
    assert(await switchFor(1).isChecked());assert(!await switchFor(2).isChecked());assert(!await switchFor(3).isChecked());
    assert(await el('#block-settings-2').isHidden());
    assert.deepEqual(await path('blockSize').locator('option').allTextContents(),['1','2','3','4']);
    await path('blockSize').selectOption('2');
    for(const n of [3,2]){
      await switchFor(n).check();editingBlock=n;await path('blockSize').selectOption('2');
    }
    const blocks=el('.seller-group');
    const sizes=()=>blocks.evaluateAll(nodes=>nodes.map(n=>n.querySelectorAll('.checkout-item').length));
    assert.deepEqual(await sizes(),[2,2,2]);
    const middle='2';
    await path('blockSize').selectOption('3');
    assert.deepEqual(await sizes(),[2,3,2]);
    await path('blockSize').selectOption('2');await fold('order-ship');
    await edit('ship.address','Большая улица, 5');
    assert.match(await blocks.nth(1).innerText(),/Большая улица, 5/);
    assert.doesNotMatch(await blocks.first().innerText(),/Большая улица/);
    await click('[data-pg=tab][value=promo]');await fold('shipping');await fold('goods');
    assert.equal(await path('group').inputValue(),middle);
    assert.deepEqual(await path('size.ship.labels').locator('option').allTextContents(),['1','2']);
    assert.equal(await path('size.ship.labels').inputValue(),'2');assert(await path('ship.more').isChecked());
    const benefits=i=>blocks.nth(i).locator('.ofx-benefits button');
    assert.equal(await benefits(1).count(),3);assert.deepEqual(await benefits(0).allTextContents(),['Постоплата','С примеркой','Ещё 3']);
    await path('ship.more').uncheck();await path('size.ship.labels').selectOption('1');
    assert.equal(await benefits(1).count(),1);
    const conditions=[
      ['Постоплата','788cc',16,16],['С примеркой','ab92a',14,16],['Без примерки','7056f',14,16],
      ['Без проверки','f7576',16,20],['15 минут на проверку','a6147',16,20]
    ];
    const firstCondition=path('part.ship.labels.0');
    assert.deepEqual(await firstCondition.locator('option').allTextContents(),conditions.map(row=>row[0]));
    for(const [label,icon,w,h] of conditions){
      await firstCondition.selectOption(label);
      const chip=benefits(1).first(),img=chip.locator('img');
      assert.equal(await chip.innerText(),label);
      assert.equal(await img.getAttribute('src'),'assets/figma/'+icon+'.svg');
      assert.deepEqual(await img.evaluate(n=>[n.offsetWidth,n.offsetHeight,n.complete&&n.naturalWidth>0]),[w,h,true]);
      assert.equal(await chip.evaluate(n=>n.offsetHeight),28);
    }
    await path('size.ship.labels').selectOption('2');
    assert.equal(await path('part.ship.labels.1').inputValue(),'Постоплата');
    assert(!await path('part.ship.labels.1').locator('option').allTextContents().then(options=>options.includes('15 минут на проверку')));
    const itemIds=await blocks.nth(1).locator('.checkout-item').evaluateAll(nodes=>nodes.map(n=>n.dataset.productId));
    assert.deepEqual(await path('target').locator('option').evaluateAll(nodes=>nodes.map(n=>n.value)),itemIds);
    await path('target').selectOption(itemIds[1]);await path('item.offer').check();
    assert.equal(await path('size.item.parts').inputValue(),'1');
    assert.deepEqual(await path('size.item.parts').locator('option').allTextContents(),['1','2','3','4']);
    await path('size.item.parts').selectOption('4');await edit('part.item.parts.3','Четвёртая подпись');
    assert.match(await el('.ofx-unit-offer').innerText(),/Четвёртая подпись$/);
    assert.equal(await el('.ofx-unit-offer').count(),1);
    assert.equal(await el('.ofx-unit-offer').evaluate(n=>n.closest('.checkout-item').dataset.productId),itemIds[1]);
    assert.equal(await el('[data-fold=banner] summary').innerText(),'Баннер в блоке стоимости');
    const allOn=await total();
    await click('[data-pg=tab][value=order]');await switchFor(2).uncheck();
    assert.deepEqual(await sizes(),[2,2]);assert(await total()<allOn);assert(await el('#block-settings-2').isHidden());
    assert.deepEqual(await blocks.evaluateAll(nodes=>nodes.map(n=>n.dataset.seller)),['1','3']);
    await click('[data-pg=tab][value=promo]');
    assert.deepEqual(await path('group').locator('option').allTextContents(),['Блок 1','Блок 3']);
    await click('[data-pg=tab][value=order]');await switchFor(1).uncheck();await switchFor(3).uncheck();
    assert.equal(await total(),0);assert.equal(await blocks.count(),0);
    for(const n of [3,1,2])await switchFor(n).check();
    assert.deepEqual(await sizes(),[2,2,2]);assert.equal(await total(),allOn);
    assert.match(await blocks.nth(1).innerText(),/Большая улица, 5/);
    assert.equal(await el('.ofx-unit-offer').evaluate(n=>n.closest('.checkout-item').dataset.productId),itemIds[1]);
    const installmentSwitch=el('.ofx-installment-switch'),apply=el('.pay-button');
    async function checkSchedule(expected){
      assert.equal(await total(),0);assert(await apply.isEnabled());
      assert.equal(await apply.innerText(),'Оформить рассрочку');await apply.click();
      const rows=el('#ofx-dialog .ofx-row');
      assert.equal(await rows.count(),5);
      const amounts=await rows.evaluateAll(nodes=>nodes.map(n=>Math.round(Number(n.lastElementChild.textContent.replace(/[^0-9,]/g,'').replace(',','.'))*100)));
      assert.equal(amounts[0],0);assert.equal(amounts.reduce((sum,x)=>sum+x,0),Math.round(expected*100));
      assert(Math.max(...amounts.slice(1))-Math.min(...amounts.slice(1))<=1);
      await click('#ofx-dialog [data-sheet=close]');
    }
    const beforeInstallments=await total();await installmentSwitch.click();await checkSchedule(beforeInstallments);
    await installmentSwitch.click();assert.equal(await total(),beforeInstallments);
    await click('[data-action=toggle-checkout-item][data-id='+itemIds[1]+']');
    const reducedTotal=await total();assert(reducedTotal<beforeInstallments);
    await installmentSwitch.click();await checkSchedule(reducedTotal);
    for(const selected of await el('.ofx-select[aria-pressed=true]').evaluateAll(nodes=>nodes.map(n=>n.dataset.id))){
      await click('.ofx-select[data-id='+selected+']');
    }
    assert(await apply.isDisabled());assert.equal(await total(),0);
    await click('[data-pg=tab][value=order]');
    for(const n of [1,2,3]){
      editingBlock=n;await path('blockSize').selectOption('4');
    }
    const recommendation=el('[data-action=add-recommendation]').first();
    await recommendation.click();
    assert.deepEqual(await sizes(),[4,4,4]);
    assert.match(await el('#purchase-toast').innerText(),/до 4 разных товаров/);
    const stepper=blocks.first().locator('.stepper').first();
    const units=Number(await stepper.locator('.quantity-value').innerText());
    await stepper.locator('[data-action=increase]').click();
    assert.equal(Number(await stepper.locator('.quantity-value').innerText()),units+1);
    await path('blockSize').selectOption('3');await recommendation.click();
    assert.deepEqual(await sizes(),[4,4,4]);
    await p.waitForLoadState('networkidle');assert.deepEqual(errors,[]);console.log('PASS: direct checkout, discounts, delivery, exclusive informers, payment methods, panels and preview');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
