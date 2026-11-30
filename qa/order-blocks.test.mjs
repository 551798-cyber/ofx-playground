import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blockNumbers, setupOrderBlocks} from '../order-blocks.mjs';
import {catalog, createCheckout, groupsOf} from '../scenarios.mjs';
import {sellers} from '../content.js';
import {q1Seller} from '../q1-card-data.mjs';

function checkout(){
  const s=createCheckout(), blocks=setupOrderBlocks(s,{...sellers,sportPlite:q1Seller});
  function buy(id){const added=blocks.addProduct(id);blocks.sync();return added}
  return {s,blocks,buy};
}

test('Покупки из каталога ограничены тремя блоками и сохраняют скидки продавцов',()=>{
  const {s,blocks,buy}=checkout();
  for(const id of Object.keys(catalog)){
    const before=s.cart.length;
    assert.equal(buy(id),before<12);
    assert(blockNumbers.every(g=>blocks.itemsIn(g).length<=4));
    if(before<12)assert.equal(s.items[id].seller,catalog[id].seller);
    else assert(!s.cart.includes(id));
  }
  assert.deepEqual(groupsOf(s),blockNumbers);
  for(const n of blockNumbers)blocks.setEnabled(n,false);
  assert.equal(s.cart.length,0);
  for(const n of [3,1,2])blocks.setEnabled(n,true);
  blocks.sync();
  assert.equal(s.cart.length,12);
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
  assert.equal(blocks.capacity(1),4);
  blocks.resize(1,5);assert.equal(blocks.itemsIn(1).length,1);
  blocks.resize(1,4);assert.equal(blocks.itemsIn(1).length,4);
  blocks.setEnabled(3,true);blocks.setEnabled(2,true);
  assert.equal(blocks.itemsIn(3).length,1);assert.equal(blocks.itemsIn(2).length,1);
});
