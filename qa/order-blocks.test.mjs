import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blockNumbers, setupOrderBlocks} from '../order-blocks.mjs';
import {catalog, createCheckout, groupsOf} from '../scenarios.mjs';
import {sellers} from '../content.js';
import {q1Seller} from '../q1-card-data.mjs';

function checkout(){
  const s=createCheckout(), blocks=setupOrderBlocks(s,{...sellers,sportPlite:q1Seller});
  function buy(id){s.cart.push(id);s.quantities[id]=1;blocks.sync()}
  return {s,blocks,buy};
}

test('Покупки из каталога ограничены тремя блоками и сохраняют скидки продавцов',()=>{
  const {s,blocks,buy}=checkout();
  for(const id of Object.keys(catalog)){
    buy(id);
    assert(groupsOf(s).every(g=>blockNumbers.includes(g)));
    assert.equal(s.items[id].seller,catalog[id].seller);
  }
  assert.deepEqual(groupsOf(s),blockNumbers);
  for(const n of blockNumbers)blocks.setEnabled(n,false);
  assert.equal(s.cart.length,0);
  for(const n of [3,1,2])blocks.setEnabled(n,true);
  blocks.sync();
  assert.equal(s.cart.length,Object.keys(catalog).length);
  assert.equal(new Set(s.cart).size,s.cart.length);
});

test('Одна рекомендация из выключенного блока возвращает только выбранную позицию',()=>{
  const {s,blocks,buy}=checkout();buy('puma');
  blocks.setEnabled(3,true);blocks.resize(3,3);
  const ids=blocks.itemsIn(3);s.quantities[ids[1]]=4;s.checkoutSelections[ids[1]]=false;
  blocks.setEnabled(3,false);buy(ids[0]);
  assert.deepEqual(blocks.itemsIn(3),[ids[0]]);
  blocks.setEnabled(3,false);blocks.setEnabled(3,true);
  assert.deepEqual(blocks.itemsIn(3),ids);
  assert.equal(s.quantities[ids[1]],4);assert.equal(s.checkoutSelections[ids[1]],false);
});

test('При максимальном составе блока можно включить и два других блока',()=>{
  const {blocks,buy}=checkout();buy('puma');
  blocks.resize(1,blocks.capacity(1));
  blocks.setEnabled(3,true);blocks.setEnabled(2,true);
  assert.equal(blocks.itemsIn(3).length,1);assert.equal(blocks.itemsIn(2).length,1);
});
