import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog,presetIds,createPreset,materialize,priceOrder,reviewRules,selectedIds,groupsOf,shipOf } from '../scenarios.mjs';
import { snapshot,restore } from '../scenario-storage.mjs';
import { sellers,demoPricing } from '../content.js';
import { q1Seller } from '../q1-card-data.mjs';
const allSellers={...sellers,sportPlite:q1Seller};
function price(s){const products={...catalog};materialize(s,products);return priceOrder(s,products,allSellers,demoPricing)}
for(const i of presetIds)test('Пресет '+(i+1)+' — арифметика и восстановление',()=>{
  const s=createPreset(i);
  assert.deepEqual(price(s),price(restore(snapshot(s))));
  for(const id of [null,...s.cart]){
    if(id)s.checkoutSelections[id]=false;
    const t=price(s), ids=selectedIds(s), gs=groupsOf(s,ids);
    const expected=t.subtotal-t.productDiscount-t.bundleDiscount-t.bonus-t.promoDiscount+t.delivery;
    assert.equal(t.total,Math.round(expected*100)/100);
    assert.equal(t.delivery,gs.reduce((n,g)=>n+Math.max(0,shipOf(s,g).delivery-shipOf(s,g).discount),0));
    assert(t.total>=0);
  }
  assert.equal(price(s).total,0);
  assert(reviewRules(s).blockers.length>0);
});
test('Старые ссылки восстанавливают товары и промокод без дополнительных услуг',()=>{
  const s=createPreset(8);
  const legacy=snapshot(s);
  legacy.v=1;legacy.preset=7;legacy.flags.promoError=true;
  Object.assign(legacy.lines[0],{warranty:'on',serviceFee:999,trust:['Надёжный продавец'],specs:true,term:'post'});
  Object.assign(legacy.shipments[1],{skip:'on',method:'locker'});
  const clean=restore(legacy);
  assert(clean.shipping[1].labels.includes('Постоплата'));
  assert.equal(clean.deliveryModes[1],'pickup');
  assert.deepEqual(price(clean),price(s));
  assert(!('warranty' in clean.items.loafers));
  assert(!('skip' in clean.shipping[1]));
  assert(!('promoError' in clean.flags));
  assert.equal(price(clean).promoDiscount,3000);
});
test('Старая ссылка с недоступным товаром сохраняет его исключённым',()=>{
  const data=snapshot(createPreset(3));data.v=1;data.lines[1].available=false;
  assert.deepEqual(selectedIds(restore(data)),['loafers']);
});

test('Ссылка сохраняет промоблоки обоих продавцов',()=>{
  const s=createPreset(14);
  Object.assign(s.flags,{trusts:['Можно проверить'],bannerColor:'#123abc',bannerSubtitle:'По выбранному адресу'});
  Object.assign(s.shipping[2],{trusts:['Первое','Второе'],labels:['Первое','Второе','Третье'],moreCount:6});
  Object.assign(s.items.loafers,{photo:'coat',title:'Мой товар',stepper:false,guaranteeOn:true,parts:['Описание','Условия']});
  assert.deepEqual(snapshot(restore(JSON.parse(JSON.stringify(snapshot(s))))),snapshot(s));
});
