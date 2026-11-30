// Figma u3NSsvXRsTphMe0Jh4icTF / 40:31166. All interactions stay local to the prototype.
import { toggleFavorite } from './product-actions.mjs?v=1';
const recommendations={similar:['balance','balance2002','blue'],new:['balance2002','balance','blue'],delivery:['blue','balance2002','balance']};
const tabs=[['similar','Похожие объявления'],['new','Такие же, как новые'],['delivery','С доставкой']];

export function q1Card({p,state,image,money,escape,productRec}) {
  const art=(name,cls='')=>image(`q1-card/${name}`,cls);
  const favorite=state.favorites?.includes(p.id)||false;
  const count=state.cart.reduce((n,id)=>n+(state.quantities[id]||0),0);
  const selectedTab=state.q1Card?.tab||'similar';
  const heart=(position)=>`<button class="q1-heart ${position==='footer'?'button square':''}" data-q1="favorite" aria-label="${favorite?'Убрать из избранного':'В избранное'}" aria-pressed="${favorite}">${art(position==='footer'?'b8249.svg':'7d6e1.svg')}</button>`;
  return `<header class="q1-nav"><button data-action="back" aria-label="Назад" ${state.stack.length?'':'disabled'}>${art('25e29.svg')}</button><div class="q1-nav-actions"><button data-q1="share" aria-label="Поделиться">${art('c4686.svg')}</button>${heart('header')}<button data-q1="cart" aria-label="Корзина, ${count} товаров">${art('11f29.svg')}<span class="q1-cart-count" ${count?'':'hidden'}>${count}</span></button></div></header>
  <main class="screen-scroll q1-card" aria-label="Карточка товара Puma" tabindex="-1">
    <div class="q1-gallery" aria-label="Фотографии товара" tabindex="0">${p.gallery.map((file,i)=>`<button class="q1-photo" data-q1="photo" data-index="${i}" aria-label="Открыть фотографию ${i+1}">${art(file)}<span class="q1-photo-count">${i+1} из ${p.gallery.length}</span></button>`).join('')}</div>
    <section class="q1-overview" aria-label="Цена и сведения о товаре">
      <p class="q1-price">${money(p.price)}</p>
      <div class="q1-offers">
        <button class="q1-offer q1-sale" data-q1="benefits" aria-label="Скидки на товар"><span class="q1-old-price">10 000 ₽${art('23dc0.svg')}</span><span class="q1-percent">−20%</span><span class="q1-offer-icons">${art('73908.svg')}${art('499ac.svg')}${art('80ba5.svg')}</span></button>
        <button class="q1-offer q1-installment" data-q1="installment">3 625 ₽ × 4 ${art('d2454.svg')}</button>
        <button class="q1-offer q1-more" data-q1="benefits" aria-label="Подробнее о выгоде">${art('a87ae.svg')}</button>
      </div>
      <h1 class="q1-title">Кроссовки Puma INHALE Оригинал<br>с пойзон</h1>
      <div class="q1-chips">
        <button data-q1="stock">${art('8927f.svg')}<span>В наличии: ${p.stock}</span></button>
        <button data-q1="bonus">${art('7c5bd.svg')}<span>+200 бонусов</span></button>
        <button data-q1="delivery">${art('3c33f.svg')}<span>Скидка на доставку</span></button>
        <button data-q1="delivery">${art('3c33f.svg')}<span>от 51 ₽ · 1–2 дня</span></button>
      </div>
    </section>
    <section class="q1-seller" aria-label="Продавец Sport Plite">
      <button class="q1-seller-title" data-q1="seller"><h2>Sport Plite</h2></button>
      <button class="q1-avatar" data-q1="seller" aria-label="Информация о продавце">${art('cd771.png')}<span></span></button>
      <button class="q1-rating" data-q1="reviews"><span>${Array.from({length:5},()=>art('630f9.svg')).join('')}</span>4,9 · 362 отзыва</button>
      <div class="q1-seller-badges"><button data-q1="seller">15 клиентов заказывают повторно</button><button data-q1="seller">10 лет на Авито</button><button data-q1="seller">300 продаж с Авито Доставкой</button></div>
      <div class="q1-contact"><button class="button" data-q1="call">Позвонить</button><button class="button" data-action="chat" data-id="puma">Написать</button></div>
    </section>
    <section class="q1-description"><h2>Характеристики</h2><dl>${p.properties.map(([label,value])=>`<div><dt>${escape(label)}:</dt><dd>${escape(value)}</dd></div>`).join('')}</dl><h2>Описание</h2><p>${escape(p.description)}</p></section>
    <section class="q1-banner"><div><h2>Сюда писать заголовок</h2><p>Тут должно быть короткое описание того, что ты хочешь сказать пользователю</p><button class="button primary" data-q1="banner">Текст</button></div><div class="q1-banner-placeholder">Ваш контент</div></section>
    <section class="q1-recommendations"><h2>Рекомендации <span class="round-arrow">${art('caa9b.svg')}</span></h2><div class="q1-rec-tabs">${tabs.map(([id,label])=>`<button class="button ${selectedTab===id?'selected':''}" data-q1="rec-tab" data-tab="${id}" aria-pressed="${selectedTab===id}">${label}</button>`).join('')}</div><div class="product-recs horizontal" data-q1-recs>${recommendations[selectedTab].map(productRec).join('')}</div></section>
    <section class="q1-item-info"><button class="button" data-q1="report">Пожаловаться на объявление</button><p>Объявление № 890 089 099</p><p>Сегодня, 14:32</p><p>449 просмотров</p></section>
  </main>
  <footer class="bottom q1-footer"><div class="bottom-buttons"><button class="button primary buy" data-action="buy" data-id="puma">Купить</button>${heart('footer')}<button class="button square" data-action="chat" data-id="puma" aria-label="Написать продавцу" aria-haspopup="dialog">${art('86d58.svg')}</button></div></footer>`;
}

export function setupQ1Card({app,state,p,image,money,escape,add,navigate,showToast,productRec}) {
  const layer=document.querySelector('#q1-layer');
  const art=(file,cls='')=>image(`q1-card/${file}`,cls);
  const cardState=state.q1Card||={tab:'similar',galleryScroll:0,recsScroll:0,tabsScroll:0};
  const scrollAreas=[['.q1-gallery','galleryScroll'],['[data-q1-recs]','recsScroll'],['.q1-rec-tabs','tabsScroll']];
  app.addEventListener('scroll',event=>{
    for(const [selector,key] of scrollAreas)if(event.target.matches?.(selector))cardState[key]=event.target.scrollLeft;
  },true);
  // Restore only this card after the shared renderer replaces app's children.
  new MutationObserver(()=>{
    for(const [selector,key] of scrollAreas){const element=app.querySelector(selector);if(element)element.scrollLeft=cardState[key];}
  }).observe(app,{childList:true});
  let opener,photoIndex=0;
  const messages={
    stock:['В наличии: 4','У продавца четыре товара. Уточнить нужный размер и наличие можно в чате.'],
    bonus:['+200 бонусов','В карточке показано предложение с бонусами. Итоговая стоимость и доступные скидки отображаются при оформлении заказа.'],
    delivery:['Авито Доставка','Доставка за 1–2 дня, от 51 ₽. Выбрать пункт выдачи, курьера или самовывоз можно при оформлении заказа.'],
    installment:['Оплата частями','Доступные способы оплаты и условия можно посмотреть при оформлении заказа.'],
    seller:['Sport Plite','10 лет на Авито. 300 продаж с Авито Доставкой. 15 клиентов заказывают повторно.'],
    reviews:['Отзывы о продавце','Рейтинг Sport Plite — 4,9 на основе 362 отзывов.'],
    call:['Связаться с продавцом','В этом прототипе звонки не совершаются. Можно открыть чат и написать вопрос продавцу.'],
    banner:['Сюда писать заголовок','Тут должно быть короткое описание того, что ты хочешь сказать пользователю'],
  };
  function close({restore=true}={}) {
    if(layer.hidden)return;
    layer.hidden=true;layer.innerHTML='';app.inert=false;app.classList.remove('q1-underlay');
    if(restore&&opener?.isConnected)opener.focus({preventScroll:true});
  }
  function open(title,body,trigger,footer='',kind='') {
    opener=trigger;layer.innerHTML=`<button class="q1-scrim" data-q1-close aria-label="Закрыть"></button><section class="q1-sheet ${kind}" role="dialog" aria-modal="true" aria-label="${escape(title)}" tabindex="-1"><span class="q1-grip" aria-hidden="true"></span><header><button data-q1-close aria-label="Закрыть окно">${image('info/close.svg')}</button><h2>${escape(title)}</h2></header><div class="q1-sheet-body">${body}</div>${footer?`<footer>${footer}</footer>`:''}</section>`;
    layer.hidden=false;app.classList.add('q1-underlay');app.inert=true;layer.querySelector('[role=dialog]').focus({preventScroll:true});
  }
  const primary=(text,action)=>`<button class="button primary" data-q1-dialog="${action}">${text}</button>`;
  function photo(index,trigger) {
    photoIndex=Math.max(0,Math.min(index,p.gallery.length-1));
    const saved=opener;
    open(`Фото ${photoIndex+1} из ${p.gallery.length}`,`<div class="q1-full-photo">${art(p.gallery[photoIndex])}</div>`,trigger,`<div class="q1-photo-controls"><button class="button" data-q1-dialog="prev-photo" ${photoIndex===0?'disabled':''}>Назад</button><button class="button" data-q1-dialog="next-photo" ${photoIndex===p.gallery.length-1?'disabled':''}>Далее</button></div>`,'q1-photo-sheet');
    if(!trigger)opener=saved;
  }
  function updateFavorites() {
    const selected=state.favorites?.includes(p.id)||false;
    app.querySelectorAll('.q1-heart').forEach(button=>{button.setAttribute('aria-pressed',String(selected));button.setAttribute('aria-label',selected?'Убрать из избранного':'В избранное');});
  }
  function openCart(trigger) {
    const count=state.cart.reduce((sum,id)=>sum+(state.quantities[id]||0),0);
    open('Корзина',`<p>${count?`Товаров в корзине: ${count}. Перейдите к оформлению, чтобы проверить состав заказа.`:'В корзине пока нет товаров.'}</p>`,trigger,count?primary('Перейти к оформлению','checkout'):primary('Добавить этот товар','add-cart'));
  }
  app.addEventListener('click',async event=>{
    const button=event.target.closest('[data-q1]');if(!button)return;
    const action=button.dataset.q1;
    if(action==='favorite'){toggleFavorite(state,p.id);updateFavorites();showToast(state.favorites.includes(p.id)?'Объявление добавлено в избранное':'Объявление удалено из избранного');}
    else if(action==='photo')photo(Number(button.dataset.index),button);
    else if(action==='cart')openCart(button);
    else if(action==='share'){
      const url=new URL(location.href);url.search='';url.hash='';
      try{await navigator.clipboard.writeText(url.href);showToast('Ссылка скопирована');}catch{open('Поделиться',`<label class="q1-share-label">Ссылка на карточку<input readonly value="${escape(url.href)}" aria-label="Ссылка на карточку"></label>`,button,primary('Закрыть','close'));}
    }
    else if(action==='benefits')open('Купить ещё выгоднее',`<div class="q1-benefit-list"><div><h3>Скидки на товары</h3><p>Доступные скидки и итоговая сумма отображаются при оформлении заказа.</p></div><div><h3>С промокодом</h3><p>Введите промокод при оформлении заказа, чтобы применить скидку.</p></div><div><h3>Скидка на доставку</h3><p>Выберите удобный способ получения заказа.</p></div></div>`,button,primary('Перейти к покупке','buy'));
    else if(action==='rec-tab'){
      cardState.tab=button.dataset.tab;
      app.querySelectorAll('[data-q1=rec-tab]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});
      const rail=app.querySelector('[data-q1-recs]');
      rail.innerHTML=recommendations[cardState.tab].map(productRec).join('');
      rail.scrollLeft=0;cardState.recsScroll=0;
    }
    else if(action==='report')open('Пожаловаться на объявление',`<p>Выберите причину</p><div class="q1-report-options">${['Товар уже продан','Неверное описание','Другая причина'].map(label=>`<button class="button" data-q1-dialog="report">${label}</button>`).join('')}</div>`,button);
    else if(messages[action]){const [title,text]=messages[action];open(title,`<p>${escape(text)}</p>`,button,action==='call'?primary('Открыть чат','chat'):action==='delivery'||action==='installment'?primary('Перейти к покупке','buy'):primary('Понятно','close'));}
  });
  layer.addEventListener('click',event=>{
    if(event.target.closest('[data-q1-close]'))return close();
    const button=event.target.closest('[data-q1-dialog]');if(!button||button.disabled)return;
    const action=button.dataset.q1Dialog;
    if(action==='prev-photo'||action==='next-photo')return photo(photoIndex+(action==='next-photo'?1:-1));
    if(action==='report'){close();showToast('Причина выбрана. Жалоба не отправлялась');return;}
    if(action==='add-cart'){
      if(!add(p.id))return;close();const count=state.cart.reduce((sum,id)=>sum+(state.quantities[id]||0),0),badge=app.querySelector('.q1-cart-count');badge.hidden=false;badge.textContent=count;badge.parentElement.setAttribute('aria-label',`Корзина, ${count} товаров`);showToast('Товар добавлен в корзину');return;
    }
    close({restore:action==='close'});
    if(action==='buy' && add(p.id))navigate('checkout');
    if(action==='checkout')navigate('checkout');
    if(action==='chat')app.querySelector('.q1-footer [data-action=chat]').click();
  });
  layer.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();close();return;}
    if(event.key!=='Tab')return;
    const list=[...layer.querySelectorAll('.q1-sheet button:not(:disabled),.q1-sheet input')],first=list[0],last=list.at(-1);
    if(event.shiftKey&&(document.activeElement===first||document.activeElement.matches('[role=dialog]'))){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  });
  app.addEventListener('keydown',event=>{
    const gallery=event.target.closest('.q1-gallery');if(!gallery||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();gallery.scrollBy({left:event.key==='ArrowRight'?232:-232,behavior:'smooth'});
  });
  return {close};
}
