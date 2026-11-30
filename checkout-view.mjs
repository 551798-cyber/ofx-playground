import { deliveryLine } from './delivery-line.mjs';
import { pickupLogo } from './pickup-points.mjs';
import { itemOf, shipOf, groupsOf, selectedIds, methods, conditionIcons, informerTypes, installmentPayments } from './scenarios.mjs?v=condition-options-1';
import { checkoutRecommendations } from './content.js';

function makeCheckout({s,products,money,escape:e,image,productPhoto,productPreview,quantityStepper,checkoutRec,header,paymentIcon,paymentMethods,countLabel,totals}){
  const fig=(file,cl='')=>image('figma/'+file,cl);
  const action=(a,label,attrs='')=>`<button data-action="${a}" ${attrs}>${label}</button>`;
  const arrow=()=>fig('b764d.svg','summary-arrow');
  const sw=(a,on,label,attrs='')=>action(a,fig(on?'ec274.svg':'babe7.svg'),`class="ofx-switch" role="switch" aria-checked="${on}" aria-label="${e(label)}" ${attrs}`);
  function item(id,t){
    const p=products[id],it=itemOf(s,id),on=s.checkoutSelections[id]!==false;
    const price=t.unitPrices[id]??p.price;
    const offer=it.offer?`<p class="ofx-unit-offer">${it.parts.map(e).join(' · ')}</p>`:'';
    const guarantee=it.guarantee?action('guarantee',`Авито Гарантия · 1 990 ₽ ${fig(it.guaranteeOn?'ec274.svg':'guarantee-off.svg')}`,`class="ofx-guarantee" role="switch" aria-checked="${it.guaranteeOn}" data-id="${id}" ${on?'':'disabled'}`):'';
    const selection=action('toggle-checkout-item',on?fig('item-checkbox.svg'):'',`class="ofx-select" data-id="${id}" aria-label="${on?'Исключить':'Выбрать'} ${e(p.title)}" aria-pressed="${on}"`);
    return `<article class="checkout-item ${on?'':'is-unselected'}" data-product-id="${id}"><div class="checkout-photo">${productPreview(p,productPhoto(p),'checkout-image')}${selection}</div><div class="checkout-item-info"><p class="checkout-price"><strong>${money(price)}</strong>${price<it.price?`<s>${money(it.price)}</s>`:''}</p>${productPreview(p,e(p.title),'checkout-item-title')}${action('item-actions',fig('item-more.svg'),`class="ofx-item-more" data-id="${id}" aria-label="Действия с товаром: ${e(p.title)}" aria-haspopup="dialog"`)}${offer}${it.stepper?quantityStepper(id):''}${guarantee}</div></article>`;
  }
  function shipment(g,t){
    const d=shipOf(s,g),ids=s.cart.filter(id=>itemOf(s,id).group===g),mode=s.deliveryModes[g]||'pickup';
    const carrier=mode==='pickup'?d.carrier:methods[mode], title=e(carrier);
    const logo=mode==='pickup'&&pickupLogo(d);
    const badges=d.labels.map(label=>{
      const icon=conditionIcons[label];
      const graphic=icon?fig(icon):'';
      return (icon==='a6147.svg'?`<span class="condition-eye">${graphic}</span>`:graphic)+e(label);
    });
    if(d.more)badges.push('Ещё '+d.moreCount+' '+fig('d1c46.svg'));
    const details=deliveryLine(money,Math.max(0,d.delivery-d.discount),d.timing,d.address||'Выберите адрес');
    const type=informerTypes[d.informer];
    const informer=type?`<span class="ofx-badge" style="background:${type.color}">${e(type.label)}${fig(type.icon)}</span>`:'';
    return `<section class="seller-group" data-seller="${g}" aria-label="Доставка ${g}"><div class="ofx-delivery"><div class="ofx-carrier">${logo?image(logo,'ofx-carrier-icon'):''}<strong>${title}</strong>${informer}</div><p class="delivery-line">${e(details)}</p>${action('shipping-options',fig('pickup-chevron.svg'),`data-seller="${g}" class="ofx-next" aria-label="Изменить доставку ${g}"`)}</div>${badges.length?`<div class="ofx-benefits">${badges.map((v,i)=>action('shipping-options',v,`data-seller="${g}" class="${d.more&&i===badges.length-1?'see-more':''}"`)).join('')}</div>`:''}<div class="group-products">${ids.map(id=>item(id,t)).join('')}</div></section>`;
  }
  const row=(label,right,a='',attrs='')=>`<${a?'button':'div'} class="ofx-row" ${a?`data-action="${a}"`:''} ${attrs}><span>${label}</span><span>${right}</span></${a?'button':'div'}>`;
  const red=v=>`<em>−${money(v)}</em>`;
  function summary(t){
    const ids=selectedIds(s), groups=groupsOf(s,ids);
    const deferred=s.flags.installments&&s.flags.installmentOn;
    const due=deferred?0:t.total;
    return `<section class="totals ofx-summary"><h2>Стоимость</h2>`+
    (s.flags.banner?action('payment',`${fig('prepay.svg')}<span><strong>${e(s.flags.bannerTitle)}</strong><small>${e(s.flags.bannerSubtitle)}</small></span>${fig('prepay-arrow.svg')}`,`class="ofx-prepay" style="background:${s.flags.bannerColor}"`):'')+
    row(countLabel(t.count),money(t.subtotal)+(t.count?arrow():''),t.count?'summary-products':'')+
    (s.productsExpanded?ids.map(id=>row(e(products[id].title)+' × '+s.quantities[id],money(itemOf(s,id).price*s.quantities[id]),'','data-detail')).join(''):'')+
    (t.productDiscount?row('Скидки на товары',red(t.productDiscount)+fig('c4ea9.svg','summary-arrow'),'toggle-discounts'):'')+
    (s.discountsExpanded&&t.productDiscount?[['Скидки товаров',t.manual],['Скидка кошелька',t.walletDiscount],['Хватамба',t.discount]].filter(x=>x[1]).map(([l,v])=>row(l,red(v),'','data-detail')).join(''):'')+
    (groups.length?row('Авито Доставка',money(t.delivery)+arrow(),'summary-delivery'):'')+
    (s.deliveryExpanded?groups.map(g=>row(methods[s.deliveryModes[g]||'pickup']+' · '+g,money(shipOf(s,g).delivery),'','data-detail')).join(''):'')+
    (s.deliveryExpanded&&t.shippingDiscount?row('Скидка на доставку',red(t.shippingDiscount),'','data-detail'):'')+
    (s.flags.bundle?row('Скидка за количество',t.bundleDiscount?red(t.bundleDiscount):'<small>Применить</small>','bundle'):'')+
    (s.flags.promo?(s.promoEditing?`<form class="ofx-promo" data-promo-form><input id="promo-code" aria-label="Промокод" placeholder="Введите промокод" maxlength="32" value="${e(s.promoDraft)}"><button>Применить</button></form>`:row('Промокод'+(s.promoCode?' · '+e(s.promoCode):''),t.promoDiscount?red(t.promoDiscount):'<small>Применить</small>','promo-edit')):'')+
    (s.flags.bonuses?`<div class="ofx-row">${action('bonus-info','Бонусы  '+t.bonusBalance+' Б')}<span class="ofx-bonus ${s.bonusEnabled?'on':''}">−${money(t.availableBonus)} ${sw('toggle-bonus',s.bonusEnabled,'Списать бонусы')}</span></div>`:'')+
    (deferred?row('Стоимость заказа',money(t.total)):'')+
    row(deferred?'К оплате сейчас':'Итого',`<strong data-total="${due}">${money(due)}</strong>`,'','data-final')+'</section>';
  }
  function footer(t){
    const method=paymentMethods.find(option=>option.id===s.paymentMethod);
    const wallet=method.id==='wallet';
    const topUp=wallet&&t.total>method.balance;
    const deferred=s.flags.installments&&s.flags.installmentOn;
    const label=deferred?'Оформить рассрочку':topUp?'Пополнить и оплатить':`Оплатить ${money(t.total)}`;
    const symbol=wallet
      ? `<span class="ofx-wallet">${fig('a9ecb.svg')}<span class="ofx-wallet-balance">${money(method.balance)}</span><span class="ofx-wallet-sbp">СБП</span></span>`
      : `<span class="ofx-payment-method"><span class="ofx-method-icon">${paymentIcon(method.id,image)}</span><span class="ofx-method-name">${e(method.id==='cash'?'Наличными':method.title)}</span></span>`;
    const methodLabel=wallet?`Кошелёк, ${money(method.balance)}, СБП`:method.title;
    const selector=action('payment',symbol,`class="payment-logo" aria-label="Способ оплаты — ${e(methodLabel)}"`);
    const payments=installmentPayments(t.total);
    const installmentText=payments[0]===payments[3]?`${money(payments[0])} × 4 в рассрочку`:`Рассрочка в 4 платежа от ${money(payments[3])}`;
    const installment=s.flags.installments?`<div class="ofx-installment"><span class="ofx-installment-icon">${fig('c7b4f.svg')}</span><span>${installmentText}</span>${action('installments',fig(s.flags.installmentOn?'ec274.svg':'d24e0.svg'),`class="ofx-installment-switch" role="switch" aria-checked="${s.flags.installmentOn}" aria-label="Рассрочка"`)}</div>`:'';
    return `<footer class="ofx-footer">${installment}<div class="ofx-pay">${selector}<button class="pay-button button primary" ${deferred&&t.count&&t.total>0?'data-action="apply-installments"':'disabled'}>${label}</button></div><div class="ofx-home" aria-hidden="true"></div></footer>`;
  }
  function recommendations(){
    let ids=checkoutRecommendations;
    const relatedTo=s.similarTo;
    if(relatedTo){
      const groups=[
        ['puma','sneakers','balance','balance2002','blue','loafers','nikeBlack','adidasHellstar','margielaWhite','margielaBlack'],
        ['premiataLaces','flatLaces','rickLaces','nikeBuckles'], ['tarrago','textileDye','masterPolish','washBag'],
        ['coat','carhartt','jacket'], ['pants','skirt'], ['hat','beret']
      ];
      ids=(groups.find(group=>group.includes(relatedTo))||[]).filter(id=>id!==relatedTo);
    }
    return `<section class="checkout-recs"><h2 tabindex="-1">${relatedTo?'Похожие товары':'Может заинтересовать'}</h2>${relatedTo?action('all-recommendations','Все рекомендации','class="ofx-all-recs"'):''}${ids.length?`<div class="checkout-grid">${ids.map(checkoutRec).join('')}</div>`:'<p class="ofx-empty">В каталоге прототипа пока нет похожих товаров.</p>'}</section>`;
  }
  function page(){
    const t=totals();
    return header(true)+`<main class="screen-scroll checkout-scroll" aria-label="Чекаут" tabindex="-1">${action('save-info',fig('b00c3.svg')+'<span>'+s.flags.trusts.map(e).join(' · ')+'</span>','class="guarantee"')}<div class="seller-groups">${groupsOf(s).map(g=>shipment(g,t)).join('')||'<p class="ofx-empty">Добавьте товар из рекомендаций</p>'}</div>${summary(t)}${recommendations()}</main>`+footer(t);
  }
  return {page,summary,footer};
}

export { makeCheckout };
