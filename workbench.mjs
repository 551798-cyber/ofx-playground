import { pickupPoints, pickupFor } from './pickup-points.mjs';
import { catalog, sequence, basicItem, itemOf, shipOf, groupsOf, methods, headerTrusts, deliveryTrusts, chipLabels, offerParts, informerTypes, informerText } from './scenarios.mjs?v=free-order-1';

function setupWorkbench({s,paymentMethods,escape,render,totals,changeMethod,closeLayers}){
  const $=x=>document.querySelector(x);
  let section='promo', target='', group=1;
  let mode=new URLSearchParams(location.search).get('mode')==='preview'?'preview':'playground';
  const opts=(obj,val)=>Object.entries(obj).map(([v,k])=>`<option value="${escape(v)}" ${String(v)===String(val)?'selected':''}>${escape(k)}</option>`).join('');
  const select=(label,path,obj,val)=>`<label class="pg-field"><span>${label}</span><select data-path="${path}">${opts(obj,val)}</select></label>`;
  const input=(label,path,val,type='number')=>`<label class="pg-field"><span>${label}</span><input data-path="${path}" type="${type}" ${type==='number'?'min="0" max="10000000" step="any"':'maxlength="160"'} value="${escape(val)}"></label>`;
  const toggle=(label,path,on)=>`<label class="pg-check"><span>${label}</span><input type="checkbox" data-path="${path}" ${on?'checked':''}></label>`;
  const btn=(a,l,attrs='')=>`<button type="button" data-pg="${a}" ${attrs}>${l}</button>`;
  const block=(h,html)=>`<section class="pg-block"><h3>${h}</h3>${html}</section>`;
  const options=arr=>Object.fromEntries(arr.map(x=>[x,x]));
  function countControl(){return `<div class="pg-field"><span>Уникальных товаров</span><div class="pg-count">${[1,2,3,5,10].map(n=>btn('count',n,`value="${n}" aria-pressed="${s.cart.length===n}"`)).join('')}</div></div>`}

  const productChoice=(field='target')=>select('Товар',field,Object.fromEntries(s.cart.map((k,i)=>[k,`${i+1}. ${itemOf(s,k).title}`])),target);
  const shipmentChoice=(field='group')=>select('Отправка',field,Object.fromEntries(groupsOf(s).map(g=>[g,`Доставка ${g}`])),group);
  function partsEditor(title,path,values,max=12){
    const counts=options(Array.from({length:max},(_,i)=>i+1));
    return select('Количество','size.'+path,counts,values.length)+values.map((value,i)=>input(`${title} ${i+1}`,`part.${path}.${i}`,value,'text')).join('');
  }
  const openSections=new Set(['header','order-items']);
  const fold=(key,title,html)=>`<details class="pg-fold" data-fold="${key}" ${openSections.has(key)?'open':''}><summary>${title}</summary><div>${html}</div></details>`;
  function orderItems(){
    if(!target)return countControl();
    const it=itemOf(s,target);
    return countControl()+productChoice()+input('Название','item.title',it.title,'text')+
      select('Фотография','item.photo',Object.fromEntries(Object.entries(catalog).map(([k,p])=>[k,p.title])),it.photo)+
      input('Базовая цена, ₽','item.price',it.price)+input('Количество, шт.','quantity',s.quantities[target])+
      toggle('Включён в заказ','selected',s.checkoutSelections[target]!==false);
  }
  function order(){
    const sh=shipOf(s,group), mode=s.deliveryModes[group]||'pickup';
    const point=pickupFor(sh);
    const current=point?'':`<option disabled hidden selected value="">${escape(sh.carrier)}</option>`;
    const providers=Object.fromEntries(Object.entries(pickupPoints).map(([id,p])=>[id,p.carrier]));
    const pickup=mode==='pickup'?`<label class="pg-field"><span>Служба ПВЗ</span><select data-path="pickup">${current}${opts(providers,point?.id)}</select></label>`:'';
    return fold('order-items','Товары',orderItems())+
      (s.cart.length?fold('order-ship','Доставка',shipmentChoice()+select('Способ получения','method',methods,mode)+pickup+
        input('Адрес','ship.address',sh.address,'text')+input('Срок получения','ship.timing',sh.timing,'text')+input('Тариф, ₽','ship.delivery',sh.delivery)):'')+
      fold('order-pay','Оплата',select('Способ оплаты','paymentMethod',Object.fromEntries(paymentMethods.map(x=>[x.id,x.title])),s.paymentMethod));
  }
  function promo(){
    const sh=shipOf(s,group),it=target&&itemOf(s,target);
    let shipping='',goods='';
    if(s.cart.length){
      const badges=informerTypes.map(({id,label})=>toggle(label,'informer.'+id,sh.informers.includes(id))).join('');
      shipping=fold('shipping','Промо доставки',shipmentChoice()+'<h4>Информеры</h4>'+badges+
        (sh.informers.includes('lower')?input('Текст серой плашки','ship.badgeText',sh.badgeText,'text')+input('Цвет плашки','ship.badgeColor',sh.badgeColor,'color'):'')+
        (sh.informers.includes('restriction')?partsEditor('Сообщение','ship.trusts',sh.trusts,2):'')+
        toggle('Условия получения','ship.chips',sh.chips)+(sh.chips?partsEditor('Условие','ship.labels',sh.labels)+toggle('Показывать «Ещё»','ship.more',sh.more)+(sh.more?input('Количество в «Ещё»','ship.moreCount',sh.moreCount):''):''));
      goods=fold('goods','Промо товара',productChoice()+toggle('Подпись под названием','item.offer',it.offer)+
        (it.offer?partsEditor('Фрагмент','item.parts',it.parts):'')+
        toggle('Счётчик количества','item.stepper',it.stepper)+toggle('Блок «Авито Гарантия»','item.guarantee',it.guarantee)+(it.guarantee?'<p class="pg-hint">Переключатель в карточке показывает состояние гарантии. Её стоимость пока не входит в итог.</p>':''));
    }
    return fold('header','Трасты над заказом','<p class="pg-hint">Всегда на экране · 1–2 сообщения</p>'+partsEditor('Сообщение','flags.trusts',s.flags.trusts,2))+
      shipping+goods+fold('banner','Баннер кошелька',toggle('Показывать баннер','flags.banner',s.flags.banner)+
        (s.flags.banner?input('Заголовок','flags.bannerTitle',s.flags.bannerTitle,'text')+input('Подзаголовок','flags.bannerSubtitle',s.flags.bannerSubtitle,'text')+input('Цвет фона','flags.bannerColor',s.flags.bannerColor,'color'):''))+
      fold('discount','Скидки и бонусы',(it?productChoice('discountTarget')+input('Скидка на единицу, ₽','item.sale',it.sale)+toggle('Скидка за количество у продавца','sellerBundle',s.bundleSellers.includes(it.seller))+shipmentChoice('discountGroup')+input('Скидка на доставку, ₽','ship.discount',sh.discount):'')+costs());
  }

  function costs(){return toggle('Скидка за количество','flags.bundle',s.flags.bundle)+toggle('Промокоды','flags.promo',s.flags.promo)+
    (s.flags.promo?input('Промокод','promoCode',s.promoCode,'text'):'')+
    toggle('Бонусы','flags.bonuses',s.flags.bonuses)+(s.flags.bonuses?toggle('По правилам каталога','flags.catalogBonuses',s.flags.catalogBonuses)+(s.flags.catalogBonuses?'':input('Баланс, Б','flags.balance',s.flags.balance)+input('Можно списать, Б','flags.bonusLimit',s.flags.bonusLimit))+toggle('Списать бонусы','bonusEnabled',s.bonusEnabled):'')+
    toggle('Рассрочка','flags.installments',s.flags.installments)+(s.flags.installments?toggle('Включить рассрочку','flags.installmentOn',s.flags.installmentOn):'');}
  function renderLeft(){
    for(const d of $('#config').querySelectorAll('[data-fold]')){
      if(d.open)openSections.add(d.dataset.fold);else openSections.delete(d.dataset.fold);
    }
    $('#config').innerHTML=
    `<nav class="pg-tabs pg-config-tabs" aria-label="Настройки экрана">${[['promo','Промо'],['order','Чекаут']].map(([k,l])=>btn('tab',l,`value="${k}" aria-pressed="${section===k}"`)).join('')}</nav>`+
    `<div class="pg-module">${section==='promo'?promo():order()}</div>`;
  }
  function renderRight(){
    const t=totals(),gs=groupsOf(s);
    const shipments=gs.map(g=>shipOf(s,g));
    const items=s.cart.map(id=>itemOf(s,id));
    const active=[
      'Трасты над заказом',
      ...shipments.flatMap(sh=>informerTypes.filter(type=>sh.informers.includes(type.id)).map(type=>informerText(type,sh))),
      ...shipments.flatMap(sh=>sh.chips?sh.labels:[]),
      shipments.some(sh=>sh.chips&&sh.more)&&'Ещё условия получения',
      items.some(it=>it.offer)&&'Подпись товара', items.some(it=>it.stepper)&&'Счётчик количества',
      items.some(it=>it.guarantee)&&'Авито Гарантия', s.flags.banner&&'Баннер кошелька',
      s.flags.promo&&'Промокоды', s.flags.bonuses&&'Бонусы', s.flags.installments&&'Рассрочка',
      s.flags.bundle&&'Скидка за количество', t.manual>0&&'Скидка на товар',
      t.walletDiscount>0&&'Скидка кошелька', t.discount>0&&'Хватамба', t.shippingDiscount>0&&'Скидка на доставку'
    ].filter(Boolean);
    $('#scenario').innerHTML=
    block('Активные функции',`<div class="pg-tags">${[...new Set(active)].map(x=>`<span>${escape(x)}</span>`).join('')}</div>`)+
    block('Правила расчёта',`<ul><li>Учитываются выбранные доступные товары.</li><li>Тариф начисляется один раз за непустую отправку.</li>${s.flags.bundle?'<li>Скидка 25% действует от трёх выбранных единиц участвующего продавца.</li>':''}${s.flags.bonuses?'<li>Списание ограничено балансом, лимитом и стоимостью товаров.</li>':''}${s.flags.installments?'<li>Сумма в строке рассрочки взята из макета.</li>':''}</ul>`);
  }
  function draw(){
    if(!s.cart.includes(target))target=s.cart[0]||'';
    if(!groupsOf(s).includes(group))group=groupsOf(s)[0]||1;
    renderLeft();renderRight();document.body.dataset.mode=mode;
    document.querySelectorAll('[data-pg=mode]').forEach(b=>b.setAttribute('aria-pressed',b.value===mode));
  }
  function refresh(){closeLayers();render(document.querySelector('#app main')?.scrollTop||0)}
  function resizeCart(n){
    for(const id of [...sequence,...Object.keys(catalog)]){if(s.cart.length>=n)break;if(!s.cart.includes(id)){s.cart.push(id);s.quantities[id]=1;s.checkoutSelections[id]=true}}
    for(const id of s.cart.splice(n)){delete s.quantities[id];delete s.checkoutSelections[id]}
    refresh();
  }
  document.addEventListener('change',e=>{
    const el=e.target,path=el.dataset.path;if(!path)return;
    const [scope,key]=path.split('.');
    const v=el.type==='checkbox'?el.checked:el.type==='number'?Math.max(0,Math.min(10000000,Number(el.value)||0)):el.value;
    if(scope==='target'||scope==='discountTarget'){target=v;group=itemOf(s,v).group;return draw()}
    if(scope==='group'||scope==='discountGroup'){group=+v;return draw()}
    if(scope==='size'||scope==='part'){
      const [,owner,field,position]=path.split('.');
      const record=owner==='flags'?s.flags:owner==='item'?s.items[target]:(s.shipping[group]=shipOf(s,group));
      if(owner==='ship')delete s.deliverySelections[group];
      const values=record[field].slice();
      const samples=field==='labels'?chipLabels:field==='parts'?offerParts:owner==='flags'?headerTrusts:deliveryTrusts;
      if(scope==='size'){
        const size=Number(v);
        while(values.length<size)values.push(samples[values.length] || (field==='labels'?'Условие ':'Фрагмент ')+(values.length+1));
        values.length=size;
      }else values[Number(position)]=v.trim()||values[Number(position)];
      record[field]=values;
    }else if(scope==='informer'){
      const sh=s.shipping[group]=shipOf(s,group);
      sh.informers=informerTypes.filter(type=>type.id===key?v:sh.informers.includes(type.id)).map(type=>type.id);
    }else if(scope==='quantity')s.quantities[target]=Math.max(1,Math.min(999,Math.floor(v)));
    else if(scope==='sellerBundle'){const seller=itemOf(s,target).seller;s.bundleSellers=s.bundleSellers.filter(id=>id!==seller);if(v)s.bundleSellers.push(seller)}
    else if(scope==='selected')s.checkoutSelections[target]=v;
    else if(scope==='method')changeMethod(group,v);
    else if(scope==='pickup' && pickupPoints[v])s.deliverySelections[group]={...pickupPoints[v]};
    else if(scope==='item'){
      const it=s.items[target]??=basicItem(target);
      it[key]=key==='title'?(v.trim()||it.title):v;
      if(key==='guarantee'&&!v)it.guaranteeOn=false;
      it.sale=Math.min(it.price,it.sale);
    }else if(scope==='ship'){
      const sh=s.shipping[group]=shipOf(s,group);delete s.deliverySelections[group];sh[key]=key==='moreCount'?Math.max(1,Math.min(99,Math.floor(v))):typeof v==='string'?(v.trim() || (key==='badgeText'?sh[key]:'')):v;
    }else if(scope==='flags'){s.flags[key]=typeof v==='string'?(v.trim()||s.flags[key]):v;if(key==='installments'&&!v)s.flags.installmentOn=false}
    else if(['paymentMethod','promoCode','bonusEnabled'].includes(scope))s[scope]=scope==='promoCode'?String(v).trim().toUpperCase().slice(0,32):v;
    refresh();
    document.querySelector('[data-path="'+path+'"]')?.focus({preventScroll:true});
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-pg]');if(!b)return;
    const a=b.dataset.pg;
    if(a==='mode'){mode=b.value;draw()}
    if(a==='tab'){section=b.value;draw()}
    if(a==='count')resizeCart(+b.value);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter' && e.target.matches('#config input[data-path]:not([type=checkbox]):not([type=color])'))e.target.blur();
    if(!e.defaultPrevented&&mode==='preview'&&e.key==='Escape'&&!document.querySelector('#device [role=dialog]')){mode='playground';draw()}});
  return {draw};
}

export { setupWorkbench };
