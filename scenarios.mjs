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
export const methods = {pickup:'Пункт выдачи', courier:'Курьер', locker:'Постамат', self:'Самовывоз'};
export const terms = {pre:'Предоплата', post:'Постоплата'};
export const trusts = ['Безопасная сделка','Документы проверены','Надёжный продавец'];
export const titles = ['Минимальный чекаут','Один товар со всеми функциями','Несколько единиц одного товара','Несколько товаров одного продавца','Мультиселлер с общей доставкой','Мультиселлер с разными доставками','Разные траст-факторы','Дополнительные услуги','Максимум скидок и бонусов','Разные условия оплаты','Частично выбранный заказ','Недоступный товар','Изменение стоимости заказа','Максимальный стресс-кейс'];
export const notes = ['Базовый заказ с одним товаром и одной доставкой.','Проверьте сочетание скидок, гарантий и условий получения.','Меняйте количество и следите за порогом скидки продавца.','Несколько позиций объединены в одну отправку.','Два продавца делят одну отправку. Проверьте это продуктовое допущение.','У каждой отправки свой адрес, способ и тариф.','У одного товара нет отметок, у других они различаются.','Выключите товар с гарантией и сравните стоимость услуг.','Отключайте скидки по очереди и проверяйте итог.','В заказе есть предоплата и постоплата. Разделение платежа требует решения.','В стоимость входят только отмеченные позиции.','Недоступный товар остаётся в списке и исключается из расчёта.','Измените цену выбранной позиции и проследите за итогом.','Десять товаров, несколько отправок и конфликтующие условия.'];
export const basicItem = id => ({seller:catalog[id].seller, group:1, price:catalog[id].price, sale:0, available:true, long:false, specs:false, trust:[], warranty:'none', serviceFee:199, term:'pre'});
export const basicShipment = () => ({address:'Мирской переулок, 10', carrier:'Яндекс', delivery:100, timing:'', badge:'none', fit:false, inspect:true, refuse:true, skip:'none', available:true, discount:0, more:false});
export const flags = () => ({informer:false, promo:false, promoError:false, bonuses:false, bundle:false, installments:false, installmentOn:false, bonusLimit:20, balance:35, catalogBonuses:false});
export function createPreset(i) {
  const n=[1,1,1,2,2,3,3,2,3,2,3,2,1,10][i] || 1;
  const s={preset:i, cart:sequence.slice(0,n), quantities:{}, checkoutSelections:{}, items:{}, shipping:{}, deliverySelections:{}, deliveryModes:{}, deliveryChoices:{}, flags:flags(), bonusEnabled:false, paymentMethod:'sbp', promoCode:'',bundleSellers:[checkoutCatalogSeller]};
  const rich=[1,3,8,13].includes(i);
  Object.assign(s.flags,{informer:rich,promo:rich,bundle:rich||i===2,bonuses:rich,installments:rich});
  s.bonusEnabled=[1,8,13].includes(i);
  if(rich) s.paymentMethod='wallet';
  if(i===8 || i===13) s.promoCode='OFX';
  s.cart.forEach((id,k)=>{
    const it=s.items[id]=basicItem(id);
    it.seller=k && [4,5,13].includes(i) ? (k%2?'kirill':'shoes') : 'vladimir';
    it.group=[5,13].includes(i) ? k%3+1 : 1;
    it.sale=rich?(k===0?2000:Math.min(it.price/2,6000)):0;
    if(i===3 && k===1) it.sale=6000;
    it.term=rich?'post':'pre';
    if(i===9||i===13) it.term=k%2?'post':'pre';
    it.warranty=[1,7,13].includes(i)?(i===13&&k===2?'unavailable':'on'):'none';
    if(i===6||i===13)it.trust=trusts.slice(0,k%4);
    it.long=i===13&&k%2===1; it.specs=i===13;
    it.available=!(i===11&&k===1 || i===13&&k===9);
    s.checkoutSelections[id]=!(i===10&&k===1 || i===13&&k===8);
    s.quantities[id]=i===2?3:i===13?k%3+1:1;
    const g=it.group;
    s.shipping[g]={...basicShipment(),badge:rich?'restriction':'none',more:rich,fit:rich,inspect:!rich,refuse:!rich,skip:[1,7,13].includes(i)?'on':'none',discount:i===8?100:0};
    s.deliveryModes[g]=g===2?'courier':g===3?'locker':'pickup';
    if(g>1)Object.assign(s.shipping[g],{address:g===2?'Лесная улица, 7':'Садовая улица, 3',timing:g===2?'Завтра, 14–22':'Через 3 дня',delivery:g===2?349:0});
  });
  if(i===12) s.items.loafers.price=11200;
  if(i===13)Object.assign(s.shipping[3],{available:false,address:''});
  return s;
}
export const itemOf=(s,id)=>s.items[id] || basicItem(id);
export const shipOf=(s,g)=>({...basicShipment(),...s.shipping[g],...s.deliverySelections[g]});
export const groupsOf=(s,ids=s.cart)=>[...new Set(ids.map(id=>itemOf(s,id).group))];
export const selectedIds=s=>s.cart.filter(id=>s.checkoutSelections[id]!==false && itemOf(s,id).available);
export function materialize(s, products) {
  for(const [id,original] of Object.entries(catalog)){
    const it=itemOf(s,id);
    products[id]={...original,seller:it.seller,price:Math.max(0,it.price-it.sale),title:original.title+(it.long?' в отличном состоянии, оригинал в заводской упаковке, с полным комплектом':'')};
  }
}
const cents=n=>Math.round(n*100)/100;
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
  const promoDiscount=s.flags.promo&&!s.flags.promoError?promoDiscountFor(s.promoCode,goods-bonus-walletDiscount):0;
  const services=ids.reduce((n,id)=>{const it=itemOf(s,id);return n+(it.warranty==='on'?it.serviceFee*s.quantities[id]:0)},0);
  const delivery=cents(shippingBase-shippingDiscount);
  return {...base,subtotal:cents(base.subtotal+manual),manual,productDiscount:cents(base.discount+manual+walletDiscount),walletDiscount,shippingBase,shippingDiscount,delivery,services,bonusBalance,availableBonus,bonus,promoDiscount,total:cents(goods-walletDiscount-bonus-promoDiscount+delivery+services)};
}
export function reviewRules(s) {
  const ids=selectedIds(s), gs=groupsOf(s,ids), blockers=[], questions=[];
  if(!ids.length)blockers.push('Выберите доступный товар для оформления.');
  for(const g of gs){
    const d=shipOf(s,g);
    if(!d.address.trim())blockers.push('Доставка '+g+' — выберите адрес.');
    if(!d.available)blockers.push('Доставка '+g+' — способ недоступен.');
    const items=ids.filter(id=>itemOf(s,id).group===g);
    if(new Set(items.map(id=>itemOf(s,id).seller)).size>1)questions.push('Доставка '+g+' — можно ли объединять товары разных продавцов и кто оплачивает отправку?');
    if(d.fit&&(!d.inspect||d.skip==='on'))questions.push('Доставка '+g+' — доступна ли примерка при получении без проверки?');
  }
  if(new Set(ids.map(id=>itemOf(s,id).term)).size>1)questions.push('Как разделять сумму предоплаты и постоплаты в одном заказе?');
  if(s.flags.informer && gs.some(g=>!shipOf(s,g).inspect||shipOf(s,g).skip==='on'))questions.push('Какой текст показывать в верхнем информере, если для части заказа проверка недоступна?');
  if(s.flags.installmentOn)questions.push('Условия рассрочки и её совместимость с выбранным способом оплаты требуют согласования.');
  return {blockers,questions};
}
