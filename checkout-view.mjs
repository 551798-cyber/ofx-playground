import { itemOf, shipOf, groupsOf, selectedIds, methods, terms, reviewRules } from './scenarios.mjs';
import { checkoutRecommendations } from './content.js';

function makeCheckout({s,products,sellers,money,escape:e,image,productPhoto,productPreview,quantityStepper,checkoutRec,header,statusBar,paymentIcon,paymentMethods,countLabel,totals}){
  const fig=(file,cl='')=>image('figma/'+file,cl);
  const action=(a,label,attrs='')=>`<button data-action="${a}" ${attrs}>${label}</button>`;
  const arrow=()=>fig('b764d.svg','summary-arrow');
  const sw=(a,on,label,attrs='')=>action(a,fig(on?'ec274.svg':'babe7.svg'),`class="ofx-switch" role="switch" aria-checked="${on}" aria-label="${e(label)}" ${attrs}`);
  function item(id,t){
    const p=products[id],it=itemOf(s,id),on=it.available&&s.checkoutSelections[id]!==false;
    const price=t.unitPrices[id]??p.price;
    const mixed=new Set(selectedIds(s).map(k=>itemOf(s,k).term)).size>1;
    return `<article class="checkout-item ${on?'':'is-unselected'}" data-product-id="${id}">${productPreview(p,productPhoto(p),'checkout-image')}<div class="checkout-item-info"><p class="checkout-price"><strong>${money(price)}</strong>${price<it.price?`<s>${money(it.price)}</s>`:''}</p>${productPreview(p,e(p.title),'checkout-item-title')}${mixed?`<small class="ofx-meta">${terms[it.term]}</small>`:''}${it.specs?'<p class="ofx-meta">Состояние · Новый</p>':''}${it.available?quantityStepper(id):'<p class="ofx-meta">Товар недоступен</p>'}${it.trust.map(x=>`<small class="ofx-trust">${e(x)}</small>`).join('')}${it.warranty!=='none'?action('warranty',`Гарантия · ${it.warranty==='unavailable'?'недоступна':money(it.serviceFee)+' / шт.'}`,`data-id="${id}" class="ofx-option" aria-pressed="${it.warranty==='on'}" ${on&&it.warranty!=='unavailable'?'':'disabled'}`):''}</div>${action('toggle-checkout-item',on?fig('fadce.svg'):'',`class="ofx-select" data-id="${id}" aria-label="${on?'Исключить':'Выбрать'} ${e(p.title)}" aria-pressed="${on}" ${it.available?'':'disabled'}`)}</article>`;
  }
  function shipment(g,t){
    const d=shipOf(s,g),ids=s.cart.filter(id=>itemOf(s,id).group===g),mode=s.deliveryModes[g]||'pickup';
    const carrier=mode==='pickup'?d.carrier:methods[mode], title=e(carrier);
    const hasPost=ids.some(id=>itemOf(s,id).term==='post'),multi=new Set(s.cart.map(id=>itemOf(s,id).seller)).size>1;
    const badges=[];
    if(hasPost)badges.push(fig('788cc.svg')+'Постоплата');
    if(d.fit)badges.push(fig('ab92a.svg')+'С примеркой');
    if(d.more)badges.push('Ещё 3 '+fig('d1c46.svg'));
    return `<section class="seller-group" data-seller="${g}" aria-label="Доставка ${g}"><div class="ofx-delivery"><div class="ofx-carrier">${mode==='pickup'?image(d.deliveryIcon||(d.carrier==='Авито'?'delivery/56c9e.png':d.carrier==='Почта России'?'delivery/139e1.png':'figma/60d3d.png'),'ofx-carrier-icon'):''}<strong>${title}</strong>${d.badge!=='none'?action('shipping-options',(d.badge==='lower'?'есть цена ниже ':'без проверки и отказа ')+fig(d.badge==='lower'?'b0604.svg':'7b12a.svg'),`class="ofx-badge ${d.badge}" data-seller="${g}"`):''}</div><p>${e(d.address||'Выберите адрес')}</p>${d.timing?`<small>${e(d.timing)}</small>`:''}${!d.available?'<small>Способ недоступен</small>':''}${multi?`<small>${[...new Set(ids.map(id=>sellers[products[id].seller].name))].map(e).join(' · ')}</small>`:''}${action('shipping-options',fig('delivery-next.svg'),`data-seller="${g}" class="ofx-next" aria-label="Изменить доставку ${g}"`)}</div>${badges.length?`<div class="ofx-benefits">${badges.map((v,i)=>action('shipping-options',v,`data-seller="${g}" class="${d.more&&i===badges.length-1?'see-more':''}"`)).join('')}</div>`:''}${d.skip!=='none'?action('skip',`Заберу без проверки${d.skip==='unavailable'?' · недоступно':''}`,`class="ofx-option ship-skip" data-seller="${g}" aria-pressed="${d.skip==='on'}" ${d.skip==='unavailable'||!d.available?'disabled':''}`):''}<div class="group-products">${ids.map(id=>item(id,t)).join('')}</div></section>`;
  }
  const row=(label,right,a='',attrs='')=>`<${a?'button':'div'} class="ofx-row" ${a?`data-action="${a}"`:''} ${attrs}><span>${label}</span><span>${right}</span></${a?'button':'div'}>`;
  const red=v=>`<em>−${money(v)}</em>`;
  function summary(t){
    const ids=selectedIds(s), groups=groupsOf(s,ids);
    return `<section class="totals ofx-summary"><h2>Стоимость</h2>`+
    row(countLabel(t.count),money(t.subtotal)+(t.count?arrow():''),t.count?'summary-products':'')+
    (s.productsExpanded?ids.map(id=>row(e(products[id].title)+' × '+s.quantities[id],money(itemOf(s,id).price*s.quantities[id]),'','data-detail')).join(''):'')+
    (t.productDiscount?row('Скидки на товары',red(t.productDiscount)+fig('c4ea9.svg','summary-arrow'),'toggle-discounts'):'')+
    (s.discountsExpanded&&t.productDiscount?[['Скидки товаров',t.manual],['Скидка кошелька',t.walletDiscount],['Хватамба',t.discount]].filter(x=>x[1]).map(([l,v])=>row(l,red(v),'','data-detail')).join(''):'')+
    (groups.length?row('Авито Доставка',money(t.shippingBase)+arrow(),'summary-delivery'):'')+
    (s.deliveryExpanded?groups.map(g=>row(methods[s.deliveryModes[g]||'pickup']+' · '+g,money(shipOf(s,g).delivery),'','data-detail')).join(''):'')+
    (t.shippingDiscount?row('Скидка на доставку',red(t.shippingDiscount)):'')+
    (s.flags.bundle?row('Скидка за количество',t.bundleDiscount?red(t.bundleDiscount):'<small>Применить</small>','bundle'):'')+
    (s.flags.promo?(s.promoEditing?`<form class="ofx-promo" data-promo-form><input id="promo-code" aria-label="Промокод" placeholder="Введите промокод" maxlength="32" value="${e(s.promoDraft)}"><button>Применить</button></form>`:row('Промокод'+(s.promoCode?' · '+e(s.promoCode):''),t.promoDiscount?red(t.promoDiscount):'<small>Применить</small>','promo-edit')):'')+
    (s.flags.promo&&s.flags.promoError&&s.promoCode?'<p class="ofx-error">Не удалось применить промокод</p>':'')+
    (s.flags.bonuses?`<div class="ofx-row">${action('bonus-info','Бонусы  '+t.bonusBalance+' Б')}<span class="ofx-bonus ${s.bonusEnabled?'on':''}">−${money(t.availableBonus)} ${sw('toggle-bonus',s.bonusEnabled,'Списать бонусы')}</span></div>`:'')+
    (t.services?row('Гарантия',money(t.services)):'')+
    row('Итого',`<strong data-total="${t.total}">${money(t.total)}</strong>`,'','data-final')+'</section>';
  }
  function footer(t){
    const wallet=s.paymentMethod==='wallet',blocked=reviewRules(s).blockers.length>0;
    const label=blocked?'Проверьте заказ':wallet&&t.total>1326?'Пополнить и оплатить':`Оформить заказ`;
    return `<footer class="ofx-footer">${s.flags.installments?`<div class="ofx-installment">${fig('c7b4f.svg')}<span>${money(Math.ceil(t.total/10))} × 10 мес. в рассрочку</span>${sw('installments',s.flags.installmentOn,'Рассрочка')}</div>`:''}<div class="ofx-pay">${action('payment',wallet?fig('wallet.png','ofx-wallet'):paymentIcon(s.paymentMethod,image),`class="payment-logo" aria-label="Способ оплаты — ${e(paymentMethods.find(x=>x.id===s.paymentMethod).title)}"`)}${action('order-info',label,`class="pay-button button primary" ${blocked?'disabled':''}`)}</div><div class="ofx-home" aria-hidden="true"></div></footer>`;
  }
  function page(){
    const t=totals();
    return header(true)+`<main class="screen-scroll checkout-scroll" aria-label="Чекаут" tabindex="-1">${s.flags.informer?action('save-info',fig('b00c3.svg')+'Платеж в безопасности · 15 мин на проверку','class="guarantee"'):''}<div class="seller-groups">${groupsOf(s).map(g=>shipment(g,t)).join('')||'<p class="ofx-empty">Добавьте товар из рекомендаций</p>'}</div>${summary(t)}<section class="checkout-recs"><h2>Может заинтересовать</h2><div class="checkout-grid">${[...new Set(['coat','pants',...checkoutRecommendations])].map(checkoutRec).join('')}</div></section></main>`+footer(t);
  }
  return {page,summary,footer};
}

export { makeCheckout };
