import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog,createPreset,materialize,priceOrder,reviewRules,selectedIds,groupsOf,shipOf } from '../scenarios.mjs';
import { snapshot,restore } from '../scenario-storage.mjs';
import { sellers,demoPricing } from '../content.js';
import { q1Seller } from '../q1-card-data.mjs';
const allSellers={...sellers,sportPlite:q1Seller};
function price(s){const products={...catalog};materialize(s,products);return priceOrder(s,products,allSellers,demoPricing)}
for(let i=0;i<14;i++)test('Пресет '+(i+1)+' — арифметика и восстановление',()=>{
  const s=createPreset(i);
  assert.deepEqual(price(s),price(restore(snapshot(s))));
  for(const id of [null,...s.cart]){
    if(id)s.checkoutSelections[id]=false;
    const t=price(s), ids=selectedIds(s), gs=groupsOf(s,ids);
    const expected=t.subtotal-t.productDiscount-t.bundleDiscount-t.bonus-t.promoDiscount+t.delivery+t.services;
    assert.equal(t.total,Math.round(expected*100)/100);
    assert.equal(t.delivery,gs.reduce((n,g)=>n+Math.max(0,shipOf(s,g).delivery-shipOf(s,g).discount),0));
    assert(t.total>=0);
  }
  assert.equal(price(s).total,0);
  assert(reviewRules(s).blockers.length>0);
});
test('Гарантия привязана к выбранным доступным единицам',()=>{
  const s=createPreset(7);s.quantities.coat=3;
  assert.equal(price(s).services,796);s.items.coat.available=false;
  assert.equal(price(s).services,199);s.checkoutSelections.loafers=false;
  assert.equal(price(s).services,0);
});
test('Ошибка промокода убирает только его скидку',()=>{
  const s=createPreset(8),valid=price(s);s.flags.promoError=true;
  const failed=price(s);assert.equal(failed.total-valid.total,valid.promoDiscount);assert.equal(failed.bonus,valid.bonus);
});
test('Общая отправка, смешанная оплата и пустой адрес отражены в разборе',()=>{
  const s=createPreset(4);s.items.coat.term='post';s.shipping[1].address='';
  assert.equal(reviewRules(s).questions.length,2);assert.equal(reviewRules(s).blockers.length,1);
});
