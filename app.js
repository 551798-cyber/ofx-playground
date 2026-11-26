import { makeCheckout } from './checkout-view.mjs';
import { createPreset, catalog, basicItem, basicShipment, itemOf, shipOf, groupsOf, selectedIds, materialize, priceOrder, methods, terms, reviewRules } from './scenarios.mjs';
import { fromURL } from './scenario-storage.mjs';
import { setupWorkbench } from './workbench.mjs';
import { normalizePromoCode } from './promo.mjs?v=summary-promo-1';
import { sellers as originalSellers, productRecommendations, demoPricing } from './content.js?v=recommendations-1';
import { q1Product, q1Seller } from './q1-card-data.mjs?v=1';
import { q1Card, setupQ1Card } from './q1-card.mjs?v=1';
import { checkoutCatalogSeller } from './checkout-catalog.mjs?v=1';
import { bundlePage, bundleProgress, prepareBundleCatalog } from './bundle.mjs?v=catalog-1';
import { listingBody } from './listing.js?v=card-cleanup-1';
import { setupDelivery } from './delivery.mjs?v=address-fee-1';
import { selectDeliveryMethod, courierSelection, sellerAddress } from './delivery-modes.mjs?v=address-fee-1';
import { setupPayment, paymentIcon, paymentMethods } from './payment.mjs?v=payment-1';
import { setupInfoSheets } from './info-sheets.mjs?v=info-1';
import { setupProductActions } from './product-actions.mjs?v=1';
import { toggleCheckoutItem } from './checkout-selection.mjs?v=1';

const app = document.querySelector('#app');
const products = { ...catalog };
const sellers = { ...originalSellers, [q1Product.seller]: q1Seller };
const bundleLayer = document.querySelector('#bundle-layer');
let bundleCheckoutScroll = 0;
const activeMain = () => (state.screen === 'bundle' ? bundleLayer : app).querySelector('main');
const state = {screen:'checkout', productId:'sneakers', stack:[], discountsExpanded:false, productsExpanded:false, deliveryExpanded:false, promoDraft:'', promoEditing:false, bundleSeller:null, bundleRecommendations:[]};
const requestedProduct = new URLSearchParams(location.search).get('product');
state.productId = Object.hasOwn(products, requestedProduct) ? requestedProduct : q1Product.id;
const money = n => `${new Intl.NumberFormat('ru-RU', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n)} ₽`;
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image = (file, className = '', alt = '') => `<img src="assets/${escape(file)}" class="${className}" alt="${escape(alt)}" draggable="false">`;
// Screenshot regions use the displayed 945×2048 coordinate space. The original
// 1290×2796 PNG bytes stay unchanged; only original graphic regions are clipped.
function cropAsset(file, [x,y,w,h], className = '', alt = '') {
  return `<span class="asset-crop ${className}"><img src="assets/${escape(file)}" alt="${escape(alt)}" draggable="false" style="width:${945/w*100}%;height:${2048/h*100}%;left:${-x/w*100}%;top:${-y/h*100}%"></span>`;
}
function productPhoto(p, className = '', square = true) {
  if (p.imageCrop) { const c = p.imageCrop; return `<span class="product-image-crop ${className}"><img src="assets/${escape(p.image)}" alt="${escape(p.title)}" style="width:${c.width}%;height:${c.height}%;left:${c.left}%;top:${c.top}%"></span>`; }
  if (p.screenshotPhoto) return cropAsset(p.image, square ? [0,551.5,945,945] : [0,394,945,1260],className,p.title);
  if (p.sourceCrop) {
    const [x,y,w,h] = p.sourceCrop, size = Math.min(w,h);
    const crop = square ? [x+(w-size)/2,y+(h-size)/2,size,size] : p.sourceCrop;
    return cropAsset(p.image,crop,className,p.title);
  }
  return image(p.image,className,p.title);
}
function productPreview(p, content, className) {
  return p.checkoutOnly
    ? `<div class="${className}" title="${escape(p.title)}">${content}</div>`
    : `<button class="${className}" data-action="product" data-id="${p.id}" aria-label="Открыть товар: ${escape(p.title)}">${content}</button>`;
}
const icon = (file, small = false) => image(file, `icon${small ? ' small' : ''}`);
const later = 'disabled title="Подключим в следующей итерации"';
const countLabel = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'товар' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'товара' : 'товаров'}`;
const stars = () => `<span class="stars">${[0,1,2,3].map(() => image('4f8d0.svg')).join('')}${image('def63.svg')}</span>`;
const gap = () => '<div class="space"></div>';

const quantity = id => state.quantities[id] || 0;
const cartCount = () => state.cart.reduce((sum, id) => sum + quantity(id), 0);
const selectedCart = () => selectedIds(state);
Object.assign(state,createPreset(3),{screen:requestedProduct?'product':'checkout'});
if(requestedProduct){
  Object.assign(state,createPreset(0),{cart:[],items:{},quantities:{},shipping:{},paymentMethod:'wallet',bonusEnabled:true});
  Object.assign(state.flags,{informer:true,bundle:true,promo:true,bonuses:true,catalogBonuses:true});
}
materialize(state,products);
const bundleCount = () => selectedCart().filter(id => products[id].seller === state.bundleSeller).reduce((sum,id) => sum + quantity(id),0);

function totals() {
  return priceOrder(state, products, sellers, demoPricing);
}

function statusBar(checkout) {
  return checkout
    ? `<div class="status checkout" aria-hidden="true"><span class="time">9:41</span>${image('figma/38b88.svg','system-image')}</div>`
    : `<div class="status" aria-hidden="true"><span class="time">12:22</span>${image('b3485.svg','location')}${image('774cb.svg','battery')}${image('b9b18.svg','wifi')}${image('4226f.svg','signal')}</div>`;
}

function header(checkout = false) {
  const pill = state.cart.length ? `<button class="cart-pill" data-action="checkout" aria-label="Открыть чекаут: ${countLabel(cartCount())}"><span class="cart-thumbs">${state.cart.slice(0, 3).map(id => productPhoto(products[id])).join('')}</span><span>${countLabel(cartCount())}</span></button>` : '';
  return `<header class="topbar">${statusBar(checkout)}<nav class="nav" aria-label="Навигация"><button class="back" data-action="back" aria-label="Назад" ${state.stack.length || checkout ? '' : 'disabled'}>${icon(checkout ? 'figma/56417.svg' : '08eba.svg')}</button>${checkout ? '<h1 tabindex="-1">Безопасная сделка</h1>' : pill}${checkout ? '' : `<button class="share" ${later} aria-label="Поделиться">${icon('f20b4.svg')}</button>`}</nav></header>`;
}

function productPage() {
  const p = products[state.productId];
  const seller = {...sellers[catalog[p.id].seller],...sellers[p.seller]};
  if (p.id === q1Product.id) return q1Card({ p, state, image, money, escape, productRec });
  if (p.realListing) return `${header()}${listingBody(p, seller, {image,icon,cropAsset,productPhoto,productRec,money,escape,later})}<footer class="bottom"><div class="bottom-buttons"><button class="button primary buy" data-action="buy" data-id="${p.id}">Купить</button>${productActions.favoriteButton(p)}<button class="button square" data-action="chat" data-id="${p.id}" aria-label="Написать продавцу" aria-haspopup="dialog">${icon('e0764.svg')}</button></div><div class="home-indicator" aria-hidden="true"></div></footer>`;
  const recs = productRecommendations.filter(id => id !== p.id);
  if (p.id !== 'sneakers') recs.push('sneakers');
  return `${header()}<main class="screen-scroll" aria-label="Карточка товара" tabindex="-1">
    <div class="gallery horizontal"><div class="photo first ${p.galleryCrop ? 'cropped' : ''}">${productPhoto(p,'',false)}</div>${p.secondImage ? `<div class="photo second cropped">${image(p.secondImage,'',p.title)}</div>` : `<div class="photo second">${productPhoto(p)}</div>`}</div>
    <section class="pad"><p class="product-price"><strong>${money(p.price)}</strong></p><h1 class="product-title">${escape(p.title)}</h1><p class="availability">В наличии: несколько</p><div class="anchors">
      <button class="anchor" ${later}>${image('anchor-1-2268.svg')}От 130 ₽, от 1 дня</button><button class="anchor" ${later}>${image('anchor-1-175.svg')}Можно примерить</button>
      <button class="anchor" ${later}>${image('anchor-1-2325.svg')}4,9 · 349 отзывов</button><button class="anchor" ${later}>Ещё 1</button>
    </div></section>
    <section class="delivery-section"><div class="pad"><h2>Способ получения</h2><p>Может приехать завтра, от 130 ₽</p></div><div class="delivery-options horizontal"><button class="delivery-option" ${later}><div class="green">Лучшая цена</div><div class="muted">Авито</div><div class="cost">130 ₽, 1–2 дня</div></button><button class="delivery-option" ${later}><div class="purple">Вы уже выбирали</div><div class="muted">Почта России</div><div class="cost">480 ₽, 1–2 дня</div></button><button class="delivery-option" ${later}>Доставка<br>в пункт выдачи<div class="cost">от N ₽</div></button></div></section>
    ${gap()}<section class="seller-small pad"><h2>${escape(seller.name)} <span class="green">в сети</span></h2><div class="rating">4,4 ${stars()} N отзывов</div><p>Отвечает в течении N</p><div class="contact-buttons"><button class="button" ${later}>Позвонить</button><button class="button" ${later}>Написать</button></div></section>
    ${gap()}<section class="address pad"><div><span class="metro"></span> Метро <span class="muted">7 мин. ${image('b90f5.svg','icon small')}</span></div><p>Город, улица и дом</p><button ${later} style="color:#0099f7">Показать на карте</button></section>
    ${gap()}<section class="pad"><div class="badge"><div class="badge-image">${image('99e1b.png')}</div><div><h3>Заголовок</h3><p>Описание</p></div>${image('14405.svg','arrow')}</div></section>
    ${gap()}<section class="description pad"><h2>Характеристики</h2><div class="properties"><p><span>Состояние:</span>Текст</p><p><span>Производитель:</span>Текст</p>${[1,2,3].map(() => '<p><span>Тип автоусилителя:</span>Текст</p>').join('')}</div><h2>Описание</h2><p>Здесь какое-то описание товара...Здесь какое-то описание товара...Здесь какое-то описание товара</p></section>
    ${gap()}<section class="banner"><div class="banner-copy"><h2>Сюда писать заголовок</h2><p>Тут должно быть короткое описание того, что ты хочешь сказать пользователю</p><button class="button primary" ${later}>Текст</button></div><div class="banner-placeholder">Ваш контент</div></section>
    ${gap()}<section class="question pad"><h2>Спросите у продавца</h2><div class="question-box"><div class="question-text"><span>Здравствуйте! Ещё продаётся?!</span>${icon('69620.svg')}</div><div class="question-chips"><button class="button primary" ${later}>Еще продаёте?</button><button class="button primary" ${later}>Торг уместен?</button><button class="button primary" ${later}>Отправите Авито Доставкой?</button></div></div></section>
    ${gap()}<section class="seller-full pad"><h2>${escape(seller.name)}</h2>${image('616e0.png','avatar')}<div class="rating">4,4 ${stars()} N отзывов</div><p>N объявлений</p><button ${later} style="color:#0099f7;font-size:15px">Подписаться</button><div class="badges"><span>879 продаж с Авито Доставкой</span><span>10 лет на Авито</span><span>Документы проверены</span><span>Текст</span><span>Текст</span></div><h3>Екатерина Анисимова</h3><p>Контактное лицо</p></section>
    <div style="height:28px"></div><section class="recommendations"><h2 class="pad">Рекомендации <span class="round-arrow">${image('caa9b.svg')}</span></h2><div class="rec-tabs horizontal"><button class="button selected" ${later}>Похожие объявления</button><button class="button" ${later}>Такие же, как новые</button><button class="button" ${later}>С доставкой</button></div><div class="product-recs horizontal">${recs.map(productRec).join('')}</div></section>
    <section class="item-info"><button class="button" ${later}>Пожаловаться на объявление</button><p>Объявление № 890 089 099</p></section>
  </main><footer class="bottom"><div class="bottom-buttons"><button class="button primary buy" data-action="buy" data-id="${p.id}">Купить</button>${productActions.favoriteButton(p)}<button class="button square" data-action="chat" data-id="${p.id}" aria-label="Написать продавцу" aria-haspopup="dialog">${icon('e0764.svg')}</button></div><div class="home-indicator" aria-hidden="true"></div></footer>`;
}

function productRec(id) {
  const p = products[id];
  return `<button class="product-rec" data-action="product" data-id="${id}" aria-label="Открыть товар: ${escape(p.title)}">${productPhoto(p,'product-rec-image')}<div class="product-rec-text"><p class="product-rec-title">${escape(p.title)}</p>${icon('4e51c.svg')}<strong>${money(p.price-(p.bonusPerUnit || 0))}</strong>${p.city || !p.realListing?`<p class="product-rec-meta">${image('75c0d.svg')} ${escape(p.city || 'Московская обл…')}</p>`:''}${p.city || p.realListing ? '' : '<p class="muted">25 августа, 18:35</p>'}</div></button>`;
}

function quantityStepper(id, recommendation = false) {
  return `<div class="stepper ${recommendation ? 'recommendation-stepper' : ''}" role="group" aria-label="Количество: ${escape(products[id].title)}"><button data-action="decrease" data-id="${id}" aria-label="Уменьшить количество: ${escape(products[id].title)}">${image('40866.svg')}</button><span class="quantity-value">${quantity(id)}</span><button data-action="increase" data-id="${id}" aria-label="Увеличить количество: ${escape(products[id].title)}">${image('61cb0.svg')}</button></div>`;
}

function recommendationControl(id) {
  return quantity(id) > 0
    ? quantityStepper(id, true)
    : `<button class="rec-buy" data-action="add-recommendation" data-id="${id}" aria-label="Купить: ${escape(products[id].title)}">Купить</button>`;
}

function checkoutRec(id, index) {
  const p = products[id];
  if (p.checkoutOnly) return `<article class="checkout-rec compact-catalog">${productPreview(p,productPhoto(p,'card-picture'),'card-open')}<div class="rec-info">${productPreview(p,`<strong>${money(p.price)}</strong><p class="name">${escape(p.description)}</p>`,'card-open')}<div class="rec-control" data-id="${id}" data-recommendation="${index}">${recommendationControl(id)}</div></div></article>`;
  return `<article class="checkout-rec"><button class="card-open" data-action="product" data-id="${id}" aria-label="Открыть товар: ${escape(p.title)}">${productPhoto(p,'card-picture')}</button><div class="rec-info"><button class="card-open" data-action="product" data-id="${id}"><strong>${money(p.price)}</strong><p class="name">${escape(p.title)}</p></button>${image('93c6e.svg','rec-heart')}<p class="seller">${sellers[p.seller].name}</p><div class="rec-control" data-id="${id}" data-recommendation="${index}">${recommendationControl(id)}</div></div></article>`;
}

const checkout = makeCheckout({s:state,products,sellers,money,escape,image,productPhoto,productPreview,quantityStepper,checkoutRec,header,statusBar,paymentIcon,paymentMethods,countLabel,totals});
const checkoutPage=checkout.page;
function editPromo() {
  state.promoDraft = state.promoCode;
  state.promoEditing = true;
  refreshCheckoutTotals();
  const input = app.querySelector('#promo-code');
  input.focus({ preventScroll: true });
  input.select();
  input.scrollIntoView({ block: 'nearest' });
}

function submitPromo() {
  const code = normalizePromoCode(state.promoDraft);
  state.promoCode = code;
  state.promoEditing = false;
  refreshCheckoutTotals('promo-edit');
  document.querySelector('#announcement').textContent = code
    ? `Промокод ${code} применён. Итого ${money(totals().total)}`
    : 'Промокод удалён';
}

function refreshCheckoutTotals(action) {
  render(activeMain().scrollTop);
  app.querySelector(`[data-action="${action}"]`)?.focus({preventScroll:true});
}

function toggleCheckoutSelection(id) {
  const main = app.querySelector('main');
  const scrollTop = main.scrollTop;
  const selected = toggleCheckoutItem(state.checkoutSelections, id);
  render(scrollTop);
  app.querySelector(`[data-action="toggle-checkout-item"][data-id="${id}"]`)?.focus({ preventScroll: true });
  document.querySelector('#announcement').textContent = selected
    ? `${products[id].title} добавлен к оплате`
    : `${products[id].title} исключён из оплаты`;
}

let toastTimer;
function hidePurchaseToast() {
  clearTimeout(toastTimer);
  document.querySelector('#purchase-toast').hidden = true;
  document.querySelector('#announcement').textContent = '';
}

function showPurchaseToast(message = 'Товар добавлен к покупке') {
  clearTimeout(toastTimer);
  document.querySelector('#purchase-toast').textContent = message;
  document.querySelector('#purchase-toast').hidden = false;
  document.querySelector('#announcement').textContent = message;
  toastTimer = setTimeout(hidePurchaseToast, 3000);
}

function changeCheckoutQuantity(id, delta, trigger) {
  const hadDiscount = totals().discount + totals().bundleDiscount > 0;
  const previous = quantity(id);
  const next = Math.min(999,Math.max(0, previous + delta));
  if (next === previous) return;
  const main = app.querySelector('main');
  const recommendations = main.querySelector('.checkout-recs');
  const fromRecommendations = !!trigger.closest('.rec-control');
  const controlIndex = trigger.closest('.rec-control')?.dataset.recommendation;
  const oldScroll = main.scrollTop;
  const visibleOffset = recommendations.offsetTop - oldScroll;
  state.quantities[id] = next;
  if (next && !state.cart.includes(id)) state.cart.push(id);
  if (!next) {
    state.cart = state.cart.filter(itemId => itemId !== id);
    delete state.checkoutSelections[id];
  } else if (previous === 0) state.checkoutSelections[id] = true;
  if (!hadDiscount && totals().discount + totals().bundleDiscount > 0) state.discountsExpanded = true;

  render(oldScroll);
  const newMain=activeMain();
  if(fromRecommendations)newMain.scrollTop=newMain.querySelector('.checkout-recs').offsetTop-visibleOffset;
  const focusTarget=fromRecommendations?newMain.querySelector(`[data-recommendation="${controlIndex}"] button`):newMain.querySelector(`button[data-id="${id}"][data-action="${trigger.dataset.action}"]`);
  focusTarget?.focus({preventScroll:true});
  if (previous === 0 && next > 0) showPurchaseToast();
  else {
    hidePurchaseToast();
    document.querySelector('#announcement').textContent = next
      ? `${products[id].title}: ${next} шт.`
      : `${products[id].title} удалён из покупки`;
  }
}

function render(scrollTop = 0) {
  for(const id of state.cart){
    if(!state.items[id]){
      const it=state.items[id]=basicItem(id);
      const peer=state.cart.find(k=>k!==id&&state.items[k]?.seller===it.seller);
      it.group=peer?itemOf(state,peer).group:Math.min(10,Math.max(0,...state.cart.filter(k=>k!==id).map(k=>state.items[k]?.group||0))+1);
      if(!state.shipping[it.group]){
        const seller=sellers[it.seller];
        state.shipping[it.group]={...basicShipment(),carrier:seller.carrier,delivery:it.seller==='vladimir'?175:seller.delivery,address:seller.address,timing:seller.timing};
      }
    }
  }
  materialize(state,products);
  hidePurchaseToast();
  productActions.hideToast();
  const isBundle = state.screen === 'bundle';
  app.innerHTML = isBundle || state.screen === 'checkout' ? checkoutPage() : productPage();
  app.dataset.screen = state.screen;
  app.querySelector('main').scrollTop = isBundle ? bundleCheckoutScroll : scrollTop;
  bundleLayer.hidden = !isBundle;
  bundleLayer.innerHTML = isBundle ? bundlePage({products, sellers, quantity, count:bundleCount(), recommendations:state.bundleRecommendations, productPhoto, productPreview, quantityStepper, image, money, escape}) : '';
  app.inert = isBundle;
  if (isBundle) activeMain().scrollTop = scrollTop;
  workbench.draw();
}

function changeBundleQuantity(id, delta, trigger) {
  const beforeCount = bundleCount();
  const previous = quantity(id);
  const next = Math.min(999,Math.max(0, previous + delta));
  if (next === previous) return;
  state.quantities[id] = next;
  if (next && !state.cart.includes(id)) state.cart.push(id);
  if (!next) {
    state.cart = state.cart.filter(itemId => itemId !== id);
    delete state.checkoutSelections[id];
  } else if (previous === 0) state.checkoutSelections[id] = true;
  if (beforeCount < 3 && bundleCount() >= 3) state.discountsExpanded = true;
  const control = trigger.closest('.rec-control');
  if (previous && next) control.querySelector('.quantity-value').textContent = next;
  else {
    control.innerHTML = next ? quantityStepper(id,true) : `<button class="rec-buy" data-action="bundle-add" data-id="${id}" aria-label="В корзину: ${escape(products[id].title)}">В корзину</button>`;
    control.querySelector(next ? '[data-action=increase]' : 'button').focus({preventScroll:true});
  }
  bundleLayer.querySelector('.bundle-progress').textContent = bundleProgress(bundleCount());
  app.innerHTML = checkoutPage();
  app.querySelector('main').scrollTop = bundleCheckoutScroll;
  workbench.draw();
  if (delta > 0) showPurchaseToast(beforeCount < 3 && bundleCount() >= 3 ? 'Скидка за товары успешно применилась' : 'Товар добавлен к покупке');
  else hidePurchaseToast();
}

function navigate(screen, productId) {
  state.stack.push({ screen: state.screen, productId: state.productId, scroll: activeMain().scrollTop });
  state.screen = screen;
  if (productId) state.productId = productId;
  render();
  (screen === 'bundle' ? bundleLayer.querySelector('[role=dialog]') : activeMain()).focus({ preventScroll: true });
}

function goBack() {
  const wasBundle = state.screen === 'bundle';
  const prev = state.stack.pop();
  if (!prev) return;
  state.screen = prev.screen;
  state.productId = prev.productId;
  render(prev.scroll);
  const target = wasBundle ? app.querySelector('[data-action=bundle]') : null;
  (target || activeMain()).focus({preventScroll:true});
}

function add(id) {
  const hadDiscount = totals().discount + totals().bundleDiscount > 0;
  if (!state.cart.includes(id)) { state.cart.push(id); state.quantities[id] = 1; }
  state.checkoutSelections[id] = true;
  if (!hadDiscount && totals().discount + totals().bundleDiscount > 0) state.discountsExpanded = true;
}

const deliveryFlow = setupDelivery({ app, state, render, image, icon, statusBar, money, escape, orderSummary(sellerId) {
  const allIds = state.cart.filter(id=>String(itemOf(state,id).group)===String(sellerId));
  const ids = allIds.filter(id=>selectedIds(state).includes(id));
  const prices = totals().unitPrices;
  return {summary:`${countLabel(ids.reduce((n,id)=>n+quantity(id),0))} · ${money(ids.reduce((n,id)=>n+prices[id]*quantity(id),0))}`,photo:productPhoto(products[ids[0] || allIds[0]])};
} });
const infoSheets = setupInfoSheets({ app, image });
const productActions = setupProductActions({ app, state, products, sellers, image, icon, cropAsset, productPhoto, escape, money, hidePurchaseToast });
setupQ1Card({ app, state, p:q1Product, image, money, escape, add, navigate, showToast:showPurchaseToast, productRec });
const paymentFlow = setupPayment({ app, state, image, onSelect(id) {
  const hadDiscount = totals().productDiscount > 0;
  state.paymentMethod = id;
  if (!hadDiscount && totals().productDiscount > 0) state.discountsExpanded = true;
  refreshCheckoutTotals('payment');
  const button = app.querySelector('.payment-logo');

  const title = paymentMethods.find(method => method.id === id).title;
  button.title = title;
  document.querySelector('#announcement').textContent = `Способ оплаты: ${title}. Итого ${money(totals().total)}. Это прототип, оплата не выполняется.`;
} });

function handleAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const { action, id } = button.dataset;
  if (action === 'shipping-options') { openShipping(Number(button.dataset.seller)); return; }
  if (action === 'warranty') {const it=state.items[id];it.warranty=it.warranty==='on'?'off':'on';render(activeMain().scrollTop);return}
  if (action === 'skip') {const g=button.dataset.seller;state.shipping[g]={...shipOf(state,g),skip:shipOf(state,g).skip==='on'?'off':'on'};render(activeMain().scrollTop);return}
  if (action === 'installments') {state.flags.installmentOn=!state.flags.installmentOn;render(activeMain().scrollTop);return}
  if (action === 'order-info') {const t=totals();openDialog('Оформление заказа',`<p>Итого ${money(t.total)}. Это демонстрационный чекаут, деньги не списываются.</p>`);return}
  if (action === 'promo-edit') { editPromo(); }
  else if (action === 'summary-products') {

    state.productsExpanded = !state.productsExpanded;
    refreshCheckoutTotals(action);
  }
  else if (action === 'summary-delivery') {
    state.deliveryExpanded = !state.deliveryExpanded;
    refreshCheckoutTotals(action);
  }
  else if (action === 'summary-discount-info') {
    document.querySelector('#announcement').textContent = 'Хватамба: скидка действует от трёх товаров в заказе на участвующие демонстрационные товары.';
    showPurchaseToast('Хватамба: скидка от 3 товаров');
  }
  else if (action === 'favorite') { productActions.favorite(id, button); }
  else if (action === 'chat') { productActions.open(id, button); }
  else if (action === 'bundle') {
    state.bundleSeller = checkoutCatalogSeller;
    if (!state.bundleSellers.includes(state.bundleSeller)) state.bundleSellers.push(state.bundleSeller);
    state.bundleRecommendations = prepareBundleCatalog(products, state.bundleSeller);
    bundleCheckoutScroll = app.querySelector('main').scrollTop;
    navigate('bundle');
  }
  else if (state.screen === 'bundle' && ['bundle-add','increase','decrease'].includes(action)) changeBundleQuantity(id, action === 'decrease' ? -1 : 1, button);
  else if (action === 'delivery-mode') {
    const sellerId = button.dataset.seller;
    if (selectDeliveryMethod(state,sellerId,button.dataset.method)) {
      const scroll = app.querySelector('main').scrollTop;
      render(scroll);
      app.querySelector(`[data-action="delivery-mode"][data-seller="${sellerId}"][data-method="${button.dataset.method}"]`).focus({preventScroll:true});
    }
  }
  else if (action === 'delivery') { hidePurchaseToast(); deliveryFlow.open(button.dataset.seller, button); }
  else if (action === 'payment') { hidePurchaseToast(); paymentFlow.open(button); }
  else if (action === 'save-info' || action === 'bonus-info') { hidePurchaseToast(); infoSheets.open(action === 'save-info' ? 'save' : 'bonus', button); }
  else if (action === 'toggle-checkout-item') { toggleCheckoutSelection(id); }
  else if (action === 'back') {
    if(!state.stack.length && state.screen==='checkout')navigate('product',q1Product.id);else goBack();
  } else if (action === 'product' && !products[id].checkoutOnly) navigate('product', id);
  else if (action === 'checkout') navigate('checkout');
  else if (action === 'buy') { add(id); navigate('checkout'); }
  else if (action === 'toggle-discounts') {
    state.discountsExpanded = !state.discountsExpanded;
    refreshCheckoutTotals(action);
  } else if (action === 'toggle-bonus') {
    state.bonusEnabled = !state.bonusEnabled;
    refreshCheckoutTotals(action);
    document.querySelector('#announcement').textContent = state.bonusEnabled ? 'Списание бонусов включено' : 'Списание бонусов выключено';
  }
  else if (action === 'add-recommendation') {
    if (!quantity(id)) changeCheckoutQuantity(id, 1, button);
  } else if (action === 'increase' || action === 'decrease') {
    changeCheckoutQuantity(id, action === 'increase' ? 1 : -1, button);
  }
}
app.addEventListener('click', handleAction);
app.addEventListener('input', event => {
  if (event.target.id !== 'promo-code') return;
  state.promoDraft = event.target.value;
});
app.addEventListener('submit', event => {
  if (!event.target.matches('[data-promo-form]')) return;
  event.preventDefault();
  submitPromo();
});
app.addEventListener('keydown', event => {
  if (event.target.id !== 'promo-code' || event.key !== 'Escape') return;
  event.preventDefault();
  state.promoEditing = false;
  refreshCheckoutTotals('promo-edit');
});
// Commit on blur, updating only the promo row so neighbouring click targets
// and modal openers survive a pointer press or a focus change.
app.addEventListener('focusout', event => {
  if (event.target.id !== 'promo-code' || !state.promoEditing || !event.target.isConnected) return;
  if (event.relatedTarget?.closest('[data-promo-form]')) return;
  // Let the adjacent button receive the click before replacing its DOM.
  setTimeout(()=>{if(state.promoEditing && !app.querySelector('#promo-code')?.matches(':focus'))submitPromo()},150);
});
bundleLayer.addEventListener('click', handleAction);
bundleLayer.addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); goBack(); return; }
  if (event.key !== 'Tab') return;
  const buttons = [...bundleLayer.querySelectorAll('button:not([tabindex="-1"]):not(:disabled)')];
  const first = buttons[0], last = buttons.at(-1);
  if (event.shiftKey && (document.activeElement === first || document.activeElement.matches('[role=dialog]'))) {
    event.preventDefault(); last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault(); first.focus();
  }
});
let bundleDragY = null;
bundleLayer.addEventListener('pointerdown', event => {
  const grip = event.target.closest('.bundle-grip');
  if (!grip) return;
  bundleDragY = event.clientY;
  grip.setPointerCapture(event.pointerId);
});
bundleLayer.addEventListener('pointerup', event => {
  if (bundleDragY === null) return;
  const delta = (event.clientY - bundleDragY) / (document.querySelector('#viewport').clientWidth / 375);
  bundleDragY = null;
  if (delta > 30) goBack();
});
bundleLayer.addEventListener('pointercancel', () => { bundleDragY = null; });

function resize() {
  const viewport = document.querySelector('#viewport');
  const device = document.querySelector('#device');
  const scale = viewport.clientWidth / 375;
  device.style.height = `${viewport.clientHeight / scale}px`;
  device.style.transform = `scale(${scale})`;
}
new ResizeObserver(resize).observe(document.querySelector('#viewport'));
resize();

// Отдельный предварительный прогрев: первый переход показывает готовые ассеты.
const loadedImages = new Map();
function preloadImage(src) {
  if (loadedImages.has(src)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timeout = setTimeout(() => { img.onload = null; img.onerror = null; reject(new Error(`Timeout: ${src}`)); }, 20000);
    img.onload = async () => {
      try { await img.decode(); clearTimeout(timeout); loadedImages.set(src,img); resolve(); }
      catch (error) { clearTimeout(timeout); reject(error); }
    };
    img.onerror = () => { clearTimeout(timeout); reject(new Error(`Image: ${src}`)); };
    img.src = src;
  });
}

async function start() {
  const loader = document.querySelector('#loader');
  const message = loader.querySelector('p');
  const progress = loader.querySelector('progress');
  document.querySelector('#retry').hidden = true;
  message.textContent = 'Загружаем прототип…';
  try {
    const response = await fetch('./assets.json?v=q1-card-1', { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Asset manifest unavailable');
    const manifest = await response.json();
    const urls = [...new Set(manifest.assets.filter(a => a.kind === 'image' && a.used && (a.path.startsWith('assets/figma/') || !a.path.includes('/',7))).map(a => a.path))];
    let cursor = 0, completed = 0;
    progress.max = urls.length; progress.value = 0;
    await Promise.all(Array.from({length:6}, async () => {
      while(cursor < urls.length) { const url = urls[cursor++]; await preloadImage(url); progress.value = ++completed; }
    }));
    await Promise.all(manifest.assets.filter(a => a.kind === 'font' && a.used).map(async font => {
      const faces = await document.fonts.load(`${font.weight} 15px "${font.family}"`, 'Товар 123 ₽');
      if (!faces.length) throw new Error(`Font unavailable: ${font.family} ${font.weight}`);
    }));
    await document.fonts.ready;
    let shared;
    try { shared=await fromURL() } catch {workbench.notify('Ссылка повреждена. Открыт исходный сценарий.')}
    if(shared)Object.assign(state,shared,{screen:'checkout'});
    render();
    await new Promise(requestAnimationFrame);
    app.inert = false; app.setAttribute('aria-busy','false'); loader.hidden = true;
  } catch (error) {
    console.error(error);
    message.textContent = 'Не удалось загрузить все ресурсы. Попробуйте ещё раз.';
    document.querySelector('#retry').hidden = false;
  }
}

const dialog=document.querySelector('#ofx-dialog');
function openDialog(title,content){
  dialog.innerHTML=`<div class="ofx-sheet-head"><h2>${title}</h2><button data-sheet="close" aria-label="Закрыть">${image('info/close.svg')}</button></div>${content}`;
  if(!dialog.open)dialog.showModal();
  const r=document.querySelector('#viewport').getBoundingClientRect();
  dialog.style.left=r.left+'px';dialog.style.top=Math.max(r.top,r.bottom-dialog.offsetHeight)+'px';
}
function closeLayers(){
  if(dialog.open)dialog.close();
  for(const id of ['delivery','payment','info','chat','q1']){
    const layer=document.querySelector('#'+id+'-layer');
    if(!layer.hidden){layer.hidden=true;layer.innerHTML=''}
  }
  app.inert=false;
}
function changeMethod(g,m){
  if(!(m in methods)||m===(state.deliveryModes[g]||'pickup'))return;
  const current=state.deliveryModes[g]||'pickup';
  const choices=state.deliveryChoices[g]??={};
  choices[current]={...shipOf(state,g)};
  state.deliveryModes[g]=m;
  const fallback={pickup:{address:'Мирской переулок, 10',delivery:100,timing:''},locker:{address:'',delivery:100,timing:''},courier:courierSelection(),self:{address:sellerAddress,delivery:1,timing:'Завтра'}};
  const conditions=shipOf(state,g);
  state.shipping[g]={...conditions,...(choices[m]||fallback[m]),available:true};
  delete state.deliverySelections[g];
}
function openShipping(g){
  const d=shipOf(state,g),m=state.deliveryModes[g]||'pickup';
  const modeButtons=Object.entries(methods).map(([k,l])=>`<button data-sheet="method" value="${k}" aria-pressed="${k===m}">${l}</button>`).join('');
  const extra=`<ul><li>${d.inspect?'Проверка разрешена':'Без проверки'}</li><li>${d.fit?'Можно примерить':'Без примерки'}</li><li>${d.refuse?'Можно отказаться':'Без отказа'}</li></ul>`;
  openDialog('Способ получения',`<div class="ofx-methods">${modeButtons}</div><h3>${escape(d.address||'Адрес не выбран')}</h3><p>${money(d.delivery)}${d.timing?' · '+escape(d.timing):''}</p>${extra}${m==='locker'?'<label>Адрес постамата<input id="locker-address" maxlength="160" value="'+escape(d.address)+'"></label>':''}${!d.available?'<p>Этот способ недоступен. Выберите другой.</p>':''}<button class="button primary" data-sheet="address" ${!d.available?'disabled':''}>${m==='locker'?'Сохранить адрес':'Выбрать адрес и условия'}</button>`);
  dialog.dataset.group=g;
}
dialog.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-sheet]');if(!b)return;
  const g=Number(dialog.dataset.group);
  if(b.dataset.sheet==='close')return dialog.close();
  if(b.dataset.sheet==='method'){changeMethod(g,b.value);render(activeMain().scrollTop);openShipping(g)}
  if(b.dataset.sheet==='address'){
    if(state.deliveryModes[g]==='locker'){
      state.shipping[g]={...shipOf(state,g),address:dialog.querySelector('input').value.trim()};
      delete state.deliverySelections[g];dialog.close();render(activeMain().scrollTop);
    }else{
      dialog.close();const opener=app.querySelector(`.ofx-next[data-seller="${g}"]`);deliveryFlow.open(String(g),opener);
    }
  }
});

function resetScenario(next){
  closeLayers();
  Object.assign(state,next,{screen:'checkout',stack:[],promoEditing:false,productsExpanded:false,deliveryExpanded:false,discountsExpanded:false});
  render();
}
const workbench=setupWorkbench({s:state,products,sellers,paymentMethods,money,escape,render,totals,changeMethod,closeLayers,reset:resetScenario});
window.addEventListener('hashchange',async()=>{
  try{const shared=await fromURL();if(shared)resetScenario(shared)}
  catch{workbench.notify('Не удалось открыть сценарий по ссылке')}
});
document.querySelector('#retry').addEventListener('click', start);
start();
