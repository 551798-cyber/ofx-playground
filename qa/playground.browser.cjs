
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
    await click('[data-pg=tab][value=delivery]');await path('ship.badge').selectOption('lower');
    await click('[data-action=toggle-bonus]');
    await el('#viewport').screenshot({path:output+'/reference-b.png'});
    const expected=[1,1,1,2,2,3,3,2,3,2,3,2,1,10];
    for(let i=0;i<14;i++){await setPreset(i);assert.equal(await el('.checkout-item').count(),expected[i]);assert(Number.isFinite(await total()));}
    console.log('14 presets rendered');
    await setPreset(7);const withServices=await total();await click('[data-action=toggle-checkout-item][data-id=coat]');assert.equal(withServices-await total(),10199);
    await click('[data-action=warranty][data-id=loafers]');assert.equal(await total(),10100);
    await setPreset(0);await click('[data-pg=tab][value=items]');await click('[data-action=increase][data-id=loafers]');assert.equal(await path('quantity').inputValue(),'2');
    await path('item.price').fill('11000');await path('item.price').press('Tab');assert.equal(await total(),22100);
    await click('[data-action=add-recommendation][data-id=pants]');assert.equal(await el('.checkout-item').count(),2);await path('target').selectOption('pants');
    await click('[data-pg=tab][value=delivery]');await path('item.group').selectOption('2');await path('method').selectOption('locker');await path('ship.address').fill('');await path('ship.address').press('Tab');assert(await el('.pay-button').isDisabled());
    await click('[data-action=shipping-options][data-seller="2"]');await el('#locker-address').fill('Постамат на Садовой');await click('[data-sheet=address]');assert(!(await el('.pay-button').isDisabled()));
    await setPreset(3);await click('.ofx-next');await click('[data-sheet=address]');await click('[data-delivery-action=map]');await click('[data-delivery-action=confirm-point]');assert.equal(await el('#delivery-layer').isHidden(),true);
    await click('[data-action=payment]');await click('.payment-option[data-method=sbp]');assert.equal(await el('.ofx-wallet').count(),0);
    await click('[data-action=bundle]');await click('[data-action=bundle-add]');await click('.bundle-close');assert.equal(await el('.checkout-item').count(),3);
    await click('[data-action=promo-edit]');await el('#promo-code').fill('DEMO');await el('#promo-code').press('Enter');assert.match(await el('.ofx-summary').innerText(),/DEMO/);
    await click('[data-pg=tab][value=cost]');await path('flags.promoError').check();assert(await el('.ofx-error').isVisible());
    await el('#save-name').fill('Демо QA');await click('[data-pg=save]');const savedTotal=await total();
    await setPreset(0);await path('saved').selectOption('0');assert.equal(await total(),savedTotal);
    let shared;
    if(engine==='chromium'){await p.context().grantPermissions(['clipboard-read','clipboard-write']);await click('[data-pg=share]');await el('#pg-notice').filter({hasText:'скопирована'}).waitFor();shared=await p.evaluate(()=>navigator.clipboard.readText())}
    else{shared=await p.evaluate(async()=>{const {restore,shareURL}=await import('./scenario-storage.mjs');return shareURL(restore(JSON.parse(localStorage.getItem('ofx-playground.v1.saved'))[0].data))})}
    assert(shared.includes('#'));await p.goto(shared);await p.reload();await ready();assert.equal(await total(),savedTotal);assert(await el('.ofx-error').isVisible());
    await click('[data-pg=mode][value=review]');await click('[data-pg=next]');await path('check.4').selectOption('Проверен');await click('[data-pg=prev]');
    await click('[data-pg=mode][value=preview]');assert(await el('#config').isHidden());assert(await el('#scenario').isHidden());await click('.pg-exit');
    await setPreset(3);await click('[data-action=back]');assert(await el('.q1-card').isVisible());await click('.q1-footer [data-action=buy]');await ready();
    for(const [width,height] of [[320,568],[390,844],[1280,800]]){
      await p.setViewportSize({width,height});await p.screenshot({path:output+'/screen-'+width+'.png'});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      if(width<500){await click('[data-pg=mobile][value=config]');await click('[data-pg=max]');await click('[data-pg=mobile][value=phone]');assert.equal(await el('.checkout-item').count(),10);await click('[data-pg=mode][value=preview]');assert(await el('.checkout-scroll').isVisible());await click('.pg-exit')}
    }
    await p.waitForLoadState('networkidle');assert.deepEqual(errors,[]);console.log('PASS: panels, services, totals, maps, promo, payment, bundle, recommendations, save/share, review, preview, Q1 card and responsive sizes');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
