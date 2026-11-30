// Состояние сценария и совместимость редактируются независимо от представления.
import { products as originals } from './content.js';
import { q1Product } from './q1-card-data.mjs';
import { calculateTotals } from './pricing.mjs';
import { promoDiscountFor } from './promo.mjs';
import { checkoutCatalogSeller } from './checkout-catalog.mjs';

export const catalog = {
  loafers: {id:'loafers', title:'Solovair ботинки новые', image:'figma/04b92.png', price:10000, seller:'vladimir'},
  coat: {id:'coat', title:'Пуховик зимний', image:'figma/c5dbc.png', price:10000, seller:'vladimir'},
  ...originals, [q1Product.id]:q1Product
};
export const sequence = ['loafers','coat','pants','hat','light','pixel','skirt','beret','jacket',q1Product.id];
export const methods = {pickup:'Пункт выдачи', courier:'Курьер', self:'Самовывоз'};
export const titles = {0:'Минимальный чекаут',1:'Один товар со скидками',2:'Несколько единиц одного товара',3:'Несколько товаров одного продавца',5:'Несколько продавцов с разными доставками',8:'Скидки и бонусы',10:'Частично выбранный заказ',12:'Изменение стоимости заказа',13:'Большой заказ',14:'Промо из макета'};
export const presetIds=Object.keys(titles).map(Number);
export const notes = {0:'Один товар и одна доставка.',1:'Скидка на товар, кошелёк и списание бонусов.',2:'Меняйте количество и следите за скидкой продавца.',3:'Несколько позиций объединены в одну отправку.',5:'У каждого продавца своя доставка.',8:'Отключайте скидки по очереди и проверяйте итог.',10:'В стоимость входят только отмеченные позиции.',12:'Измените цену выбранной позиции и проследите за итогом.',13:'Десять товаров в одном заказе.',14:'Две отправки с разными бейджами, промо товара и баннер кошелька.'};
export const headerTrusts=['Платеж в безопасности','15 мин на проверку'];
export const deliveryTrusts=['без проверки и отказа','15 мин на проверку'];
export const conditionIcons = {
  'Постоплата':'788cc.svg',
  'С примеркой':'ab92a.svg',
  'Без примерки':'7056f.svg',
  'Без проверки':'f7576.svg',
  '15 минут на проверку':'a6147.svg'
};
export const chipLabels=Object.keys(conditionIcons);
export const maxOfferParts=4;
export const offerParts=['190 ₽ за шт','При покупке от 5 штук -10%'];
export const basicItem = id => ({
  seller:catalog[id].seller, group:1, price:catalog[id].price, sale:0,
  title:catalog[id].title, photo:id, offer:false, parts:[offerParts[0]],
  stepper:true, guarantee:false, guaranteeOn:false
});
export const informerTypes = {
  paid: {label:'Платный отказ', color:'#e8003e', icon:'7b12a.svg'},
  faster: {label:'есть доставка быстрее', color:'#965eeb', icon:'informer-fast.svg'},
  closer: {label:'есть ПВЗ ближе', color:'#c2c1be', icon:'b0604.svg'},
  lower: {label:'есть цена дешевле', color:'#c2c1be', icon:'b0604.svg'},
  restriction: {label:'без проверки и отказа', color:'#fca400', icon:'7b12a.svg'}
};
export const basicShipment = () => ({
  address:'Мирской переулок, 10', carrier:'Яндекс', delivery:100, timing:'',
  informer:'none', badge:'none', badgeText:'есть цена дешевле', badgeColor:'#c2c1be', trusts:[deliveryTrusts[0]],
  chips:true, labels:chipLabels.slice(0,2), more:true, moreCount:3, discount:0
});
export const flags = () => ({
  trusts:[...headerTrusts], banner:false,bannerTitle:'Возможна предоплата',
  bannerSubtitle:'При оплате заказа кошельком',bannerColor:'#f6f1fe',
  promo:false,bonuses:false,bundle:false,installments:false,installmentOn:false,
  bonusLimit:20,balance:35,catalogBonuses:false
});
export function createCheckout() {
  return {
    cart:[], quantities:{}, checkoutSelections:{}, items:{}, shipping:{},
    deliverySelections:{}, deliveryModes:{}, deliveryChoices:{},
    flags:{...flags(), bundle:true, promo:true, bonuses:true, catalogBonuses:true, installments:true},
    bonusEnabled:true, paymentMethod:'wallet', promoCode:'', bundleSellers:[checkoutCatalogSeller]
  };
}
export function createPreset(i) {
  if(!presetIds.includes(i))i=3;
  const n=({3:2,5:3,8:3,10:3,13:10,14:4})[i]||1;
  const s={preset:i, cart:sequence.slice(0,n), quantities:{}, checkoutSelections:{}, items:{}, shipping:{}, deliverySelections:{}, deliveryModes:{}, deliveryChoices:{}, flags:flags(), bonusEnabled:false, paymentMethod:'sbp', promoCode:'',bundleSellers:[checkoutCatalogSeller]};
  const rich=[1,3,8,13,14].includes(i);
  Object.assign(s.flags,{banner:i===14,promo:rich,bundle:rich||i===2,bonuses:rich,installments:rich});
  s.bonusEnabled=[1,8,13,14].includes(i);
  if(rich) s.paymentMethod='wallet';
  if(i===8 || i===13) s.promoCode='OFX';
  s.cart.forEach((id,k)=>{
    const it=s.items[id]=basicItem(id);
    it.seller=[5,13].includes(i) ? ['vladimir','kirill','shoes'][k%3] : 'vladimir';
    it.group=[5,13].includes(i) ? k%3+1 : 1;
    it.sale=rich?(k===0?2000:Math.min(it.price/2,6000)):0;
    if(i===3 && k===1) it.sale=6000;
    s.checkoutSelections[id]=!(i===10&&k===1 || i===13&&k===8);
    s.quantities[id]=i===2?3:i===13?k%3+1:1;
    const g=it.group;
    s.shipping[g]={...basicShipment(),badge:rich?'restriction':'none',more:rich,chips:rich,discount:i===8?100:0};
    s.deliveryModes[g]=g===2?'courier':g===3?'self':'pickup';
    if(g>1)Object.assign(s.shipping[g],{address:g===2?'Лесная улица, 7':'Садовая улица, 3',timing:g===2?'Завтра, 14–22':'Через 3 дня',delivery:g===2?349:0});
  });
  if(i===12) s.items.loafers.price=11200;
  if(i===14){
    for(const [index,id] of s.cart.entries()){
      const it=s.items[id], photo=index%2?'coat':'loafers';
      Object.assign(it,{photo,title:catalog[photo].title,price:10000,sale:index%2?6000:2000,
        seller:index<2?'vladimir':'kirill',group:index<2?1:2,
        offer:index===0,guarantee:index===0});
    }
    s.shipping[2]={...basicShipment(),badge:'restriction',chips:true,more:true};
    s.shipping[1].badge='lower';
  }
  return s;
}
export const itemOf=(s,id)=>s.items[id] || basicItem(id);
export function shipOf(s,g){
  const sh={...basicShipment(),...s.shipping[g],...s.deliverySelections[g]};
  sh.labels=sh.labels.filter(Boolean).slice(0,2);
  if(!sh.labels.length)sh.labels=[chipLabels[0]];
  return sh;
}
export const groupsOf=(s,ids=s.cart)=>[...new Set(ids.map(id=>itemOf(s,id).group))];
export const selectedIds=s=>s.cart.filter(id=>s.checkoutSelections[id]!==false);
export function materialize(s, products) {
  for(const [id,original] of Object.entries(catalog)){
    const it=itemOf(s,id);
    const photo=catalog[it.photo]||original;
    products[id]={...original,title:it.title,seller:it.seller,price:Math.max(0,it.price-it.sale),
      image:photo.image,imageCrop:photo.imageCrop,sourceCrop:photo.sourceCrop,screenshotPhoto:photo.screenshotPhoto};
  }
}
const cents=n=>Math.round(n*100)/100;
export function installmentPayments(total){
  const minor=Math.round(total*100);
  const part=Math.floor(minor/4);
  return Array.from({length:4},(_,index)=>(part+(index<minor%4?1:0))/100);
}
export function priceOrder(s,products,sellers,demoPricing) {
  const ids=selectedIds(s);
  // Базовый калькулятор сохраняет правила Хватамбы, кошелька и скидки за количество.
  const base=calculateTotals({...s,cart:ids,products,sellers,demoPricing,deliverySelections:{},bundleSellers:s.flags.bundle?s.bundleSellers:[],bonusEnabled:false,promoCode:''});
  const manual=ids.reduce((n,id)=>n+(itemOf(s,id).price-products[id].price)*s.quantities[id],0);
  const gs=groupsOf(s,ids);
  const shippingBase=gs.reduce((n,g)=>n+shipOf(s,g).delivery,0);
  const shippingDiscount=gs.reduce((n,g)=>{const d=shipOf(s,g);return n+Math.min(d.discount,d.delivery)},0);
  const goods=cents(Math.max(0,base.subtotal-base.discount-base.bundleDiscount));
  const bonusBalance=s.flags.catalogBonuses?base.availableBonus:s.flags.balance;
  const availableBonus=s.flags.bonuses?Math.min(goods,bonusBalance,s.flags.catalogBonuses?base.availableBonus:s.flags.bonusLimit):0;
  const bonus=s.bonusEnabled?availableBonus:0;
  const walletDiscount=Math.min(base.walletDiscount,goods-bonus);
  const promoDiscount=s.flags.promo?promoDiscountFor(s.promoCode,goods-bonus-walletDiscount):0;
  const delivery=cents(shippingBase-shippingDiscount);
  return {...base,subtotal:cents(base.subtotal+manual),manual,productDiscount:cents(base.discount+manual+walletDiscount),walletDiscount,shippingBase,shippingDiscount,delivery,bonusBalance,availableBonus,bonus,promoDiscount,total:cents(goods-walletDiscount-bonus-promoDiscount+delivery)};
}
export function reviewRules(s) {
  const ids=selectedIds(s), gs=groupsOf(s,ids), blockers=[], questions=[];
  if(!ids.length)blockers.push('Выберите доступный товар для оформления.');
  for(const g of gs){
    const d=shipOf(s,g);
    if(!d.address.trim())blockers.push('Доставка '+g+' — выберите адрес.');
    if(d.badge==='restriction' && d.trusts.includes(deliveryTrusts[0]) && (s.flags.trusts.includes(headerTrusts[1]) || (d.chips&&d.labels.includes(chipLabels[1]))))questions.push('Доставка '+g+' — как согласовать плашку «без проверки и отказа» с условиями в макете?');
  }
  return {blockers,questions};
}
// Preserve a seller’s existing shipment ID and tariff when the cart changes.
export function alignSellerGroups(s){
  const bySeller=new Map(),used=new Set();
  for(const id of s.cart){
    const it=s.items[id]??=basicItem(id);
    if(!bySeller.has(it.seller)){
      let g=it.group;
      if(used.has(g)){
        g=1;while(used.has(g)||s.cart.some(k=>itemOf(s,k).group===g))g++;
        s.shipping[g]={...shipOf(s,it.group)};
        s.deliveryModes[g]=s.deliveryModes[it.group]||'pickup';
        delete s.deliverySelections[g];delete s.deliveryChoices[g];
      }
      used.add(g);bySeller.set(it.seller,g);
    }
    it.group=bySeller.get(it.seller);
  }
}
