import { catalog, sequence, basicItem } from './scenarios.mjs?v=order-blocks-1';

const inventory=[...new Set([...sequence,...Object.keys(catalog)])];
const sellers=[...new Set(inventory.map(id=>catalog[id].seller))];
export const maxItems=inventory.length;
export const maxBlocks=sellers.length;

function blocksIn(s){
  const blocks=new Map();
  for(const id of s.cart){
    const seller=s.items[id].seller;
    if(!blocks.has(seller))blocks.set(seller,{seller,ids:[]});
    blocks.get(seller).ids.push(id);
  }
  return [...blocks.values()];
}

function addItem(s,block){
  const available=inventory.filter(id=>!s.cart.includes(id));
  const id=available.find(id=>catalog[id].seller===block.seller)??available[0];
  s.items[id]=basicItem(id);
  s.items[id].seller=block.seller;
  s.quantities[id]=1;
  s.checkoutSelections[id]=true;
  s.cart.push(id);
  block.ids.push(id);
}
function removeLast(s,block){
  const id=block.ids.pop();
  s.cart=s.cart.filter(key=>key!==id);
  delete s.items[id];
  delete s.quantities[id];
  delete s.checkoutSelections[id];
}
function commitBlocks(s,blocks){
  s.cart=blocks.flatMap(block=>block.ids);
  for(const block of blocks)for(const id of block.ids)s.items[id].seller=block.seller;
}
const largest=blocks=>blocks.reduce((a,b)=>a.ids.length>b.ids.length?a:b);
const smallest=blocks=>blocks.reduce((a,b)=>a.ids.length<=b.ids.length?a:b);
const emptyBlock=blocks=>({seller:sellers.find(seller=>!blocks.some(b=>b.seller===seller)),ids:[]});

export function setItemCount(s,count){
  if(!Number.isInteger(count)||count<1||count>maxItems)return;
  const blocks=blocksIn(s);
  if(!blocks.length)blocks.push(emptyBlock(blocks));
  while(s.cart.length<count)addItem(s,smallest(blocks));
  while(s.cart.length>count){
    const block=largest(blocks);
    removeLast(s,block);
    if(!block.ids.length)blocks.splice(blocks.indexOf(block),1);
  }
  commitBlocks(s,blocks);
}

export function setBlockCount(s,count){
  if(!Number.isInteger(count)||count<1||count>maxBlocks)return;
  const blocks=blocksIn(s);
  while(blocks.length>count){
    const removed=blocks.pop();
    for(const id of removed.ids)smallest(blocks).ids.push(id);
  }
  while(blocks.length<count)blocks.push(emptyBlock(blocks));
  for(const block of blocks.filter(b=>!b.ids.length)){
    const donor=largest(blocks);
    if(donor.ids.length>1)block.ids.push(donor.ids.pop());
    else addItem(s,block);
  }
  while(largest(blocks).ids.length-smallest(blocks).ids.length>1){
    smallest(blocks).ids.push(largest(blocks).ids.pop());
  }
  commitBlocks(s,blocks);
}

export function setItemsInBlock(s,group,count){
  const blocks=blocksIn(s);
  const block=blocks.find(b=>b.seller===s.shipping[group]?.seller);
  if(!block||!Number.isInteger(count)||count<1||count>maxItems-s.cart.length+block.ids.length)return;
  while(block.ids.length<count)addItem(s,block);
  while(block.ids.length>count)removeLast(s,block);
  commitBlocks(s,blocks);
}
