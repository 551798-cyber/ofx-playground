import {blockNumbers} from './order-blocks.mjs?v=condition-options-1';
import { pickupPoints, pickupFor } from './pickup-points.mjs';
import { catalog, basicItem, itemOf, shipOf, groupsOf, methods, headerTrusts, deliveryTrusts, chipLabels, offerParts, maxOfferParts, informerTypes } from './scenarios.mjs?v=condition-options-1';

function setupWorkbench({s,blocks,paymentMethods,escape,render,totals,changeMethod,closeLayers}){
  const $=x=>document.querySelector(x);
  let section='order', group=1;
  const selectedProducts=new Map();
  let mode=new URLSearchParams(location.search).get('mode')==='preview'?'preview':'playground';
  const opts=(obj,val)=>Object.entries(obj).map(([v,k])=>`<option value="${escape(v)}" ${String(v)===String(val)?'selected':''}>${escape(k)}</option>`).join('');
  const select=(label,path,obj,val)=>`<label class="pg-field"><span>${label}</span><select data-path="${path}">${opts(obj,val)}</select></label>`;
  const input=(label,path,val,type='number')=>`<label class="pg-field"><span>${label}</span><input data-path="${path}" type="${type}" ${type==='number'?'min="0" max="10000000" step="any"':'maxlength="160"'} value="${escape(val)}"></label>`;
  const toggle=(label,path,on)=>`<label class="pg-check"><span>${label}</span><input type="checkbox" data-path="${path}" ${on?'checked':''}></label>`;
  const btn=(a,l,attrs='')=>`<button type="button" data-pg="${a}" ${attrs}>${l}</button>`;
  const block=(h,html)=>`<section class="pg-block"><h3>${h}</h3>${html}</section>`;
  const options=arr=>Object.fromEntries(arr.map(x=>[x,x]));
  const counts=max=>options(Array.from({length:max},(_,i)=>i+1));
  function productFor(g){
    const ids=blocks.itemsIn(g),selected=selectedProducts.get(g);
    return ids.includes(selected)?selected:ids[0];
  }
  const productChoice=(field='target',g=group)=>select('Товар',field,Object.fromEntries(blocks.itemsIn(g).map((k,i)=>[k,`${i+1}. ${itemOf(s,k).title}`])),productFor(g));
  const shipmentChoice=()=>select('Настроить блок','group',Object.fromEntries(groupsOf(s).map(g=>[g,`Блок ${g}`])),group);
  function partsEditor(title,path,values,max=12){
    const counts=options(Array.from({length:max},(_,i)=>i+1));
    return select('Количество','size.'+path,counts,values.length)+values.map((value,i)=>input(`${title} ${i+1}`,`part.${path}.${i}`,value,'text')).join('');
  }
  function conditionsEditor(labels){
    return select('Количество','size.ship.labels',counts(2),labels.length)+labels.map((label,i)=>{
      const available=chipLabels.filter(value=>value===label||!labels.includes(value));
      return select('Условие '+(i+1),'part.ship.labels.'+i,options(available),label);
    }).join('');
  }
  const openSections=new Set(['header']);
  const fold=(key,title,html,g='')=>`<details class="pg-fold" data-fold="${key}" ${openSections.has(key+g)?'open':''}><summary>${title}</summary><div>${html}</div></details>`;
  function orderItems(g){
    const target=productFor(g);
    if(!target)return '';
    const it=itemOf(s,target);
    return productChoice('target',g)+input('Название','item.title',it.title,'text')+
      select('Фотография','item.photo',Object.fromEntries(Object.entries(catalog).map(([k,p])=>[k,p.title])),it.photo)+
      input('Базовая цена, ₽','item.price',it.price)+input('Количество, шт.','quantity',s.quantities[target])+
      toggle('Включён в заказ','selected',s.checkoutSelections[target]!==false);
  }
  function delivery(g){
    const sh=shipOf(s,g), mode=s.deliveryModes[g]||'pickup';
    const point=pickupFor(sh);
    const current=point?'':`<option disabled hidden selected value="">${escape(sh.carrier)}</option>`;
    const providers=Object.fromEntries(Object.entries(pickupPoints).map(([id,p])=>[id,p.carrier]));
    const pickup=mode==='pickup'?`<label class="pg-field"><span>Служба ПВЗ</span><select data-path="pickup">${current}${opts(providers,point?.id)}</select></label>`:'';
    return select('Способ получения','method',methods,mode)+pickup+
      input('Адрес','ship.address',sh.address,'text')+input('Срок получения','ship.timing',sh.timing,'text')+input('Тариф, ₽','ship.delivery',sh.delivery);
  }
  function orderBlock(g){
    const count=blocks.itemsIn(g).length;
    const controls=count?select('Товаров в блоке','blockSize',counts(blocks.capacity(g)),count)+
      fold('order-items','Товары',orderItems(g),g)+fold('order-ship','Доставка',delivery(g),g):'';
    return `<section class="pg-delivery-block" data-block="${g}"><label class="pg-check pg-block-switch"><strong>Блок ${g}</strong><input type="checkbox" role="switch" data-path="enabled" aria-controls="block-settings-${g}" ${count?'checked':''}></label><div id="block-settings-${g}" ${count?'':'hidden'}>${controls}</div></section>`;
  }
  function order(){
    return blockNumbers.map(orderBlock).join('')+
      fold('order-pay','Оплата',select('Способ оплаты','paymentMethod',Object.fromEntries(paymentMethods.map(x=>[x.id,x.title])),s.paymentMethod));
  }
  function promo(){
    const target=productFor(group),sh=shipOf(s,group),it=target&&itemOf(s,target);
    let shipping='',goods='';
    if(s.cart.length){
      const variants={none:'Без информера',...Object.fromEntries(Object.entries(informerTypes).map(([id,type])=>[id,type.label]))};
      shipping=fold('shipping','Промо доставки',select('Информер','ship.informer',variants,sh.informer)+
        '<h4>Условия получения</h4>'+conditionsEditor(sh.labels)+
        toggle('Показывать «Ещё»','ship.more',sh.more)+(sh.more?input('Количество в «Ещё»','ship.moreCount',sh.moreCount):''));
      goods=fold('goods','Промо товара',productChoice()+toggle('Подпись под названием','item.offer',it.offer)+
        (it.offer?partsEditor('Фрагмент','item.parts',it.parts,maxOfferParts):'')+
        toggle('Счётчик количества','item.stepper',it.stepper)+toggle('Блок «Авито Гарантия»','item.guarantee',it.guarantee)+(it.guarantee?'<p class="pg-hint">Переключатель в карточке показывает состояние гарантии. Её стоимость пока не входит в итог.</p>':''));
    }
    return (s.cart.length?shipmentChoice():'')+fold('header','Трасты над заказом','<p class="pg-hint">Всегда на экране · 1–2 сообщения</p>'+partsEditor('Сообщение','flags.trusts',s.flags.trusts,2))+
      shipping+goods+fold('banner','Баннер в блоке стоимости',toggle('Показывать баннер','flags.banner',s.flags.banner)+
        (s.flags.banner?input('Заголовок','flags.bannerTitle',s.flags.bannerTitle,'text')+input('Подзаголовок','flags.bannerSubtitle',s.flags.bannerSubtitle,'text')+input('Цвет фона','flags.bannerColor',s.flags.bannerColor,'color'):''))+
      fold('discount','Скидки и бонусы',(it?productChoice('discountTarget')+input('Скидка на единицу, ₽','item.sale',it.sale)+toggle('Скидка за количество в этом блоке','sellerBundle',s.bundleSellers.includes(it.seller))+input('Скидка на доставку, ₽','ship.discount',sh.discount):'')+costs());
  }

  function costs(){return toggle('Скидка за количество','flags.bundle',s.flags.bundle)+toggle('Промокоды','flags.promo',s.flags.promo)+
    (s.flags.promo?input('Промокод','promoCode',s.promoCode,'text'):'')+
    toggle('Бонусы','flags.bonuses',s.flags.bonuses)+(s.flags.bonuses?toggle('По правилам каталога','flags.catalogBonuses',s.flags.catalogBonuses)+(s.flags.catalogBonuses?'':input('Баланс, Б','flags.balance',s.flags.balance)+input('Можно списать, Б','flags.bonusLimit',s.flags.bonusLimit))+toggle('Списать бонусы','bonusEnabled',s.bonusEnabled):'')+
    toggle('Рассрочка','flags.installments',s.flags.installments)+(s.flags.installments?toggle('Включить рассрочку','flags.installmentOn',s.flags.installmentOn):'');}
  function renderLeft(){
    const scroll=$('#config .pg-module')?.scrollTop||0;
    for(const d of $('#config').querySelectorAll('[data-fold]')){
      const key=d.dataset.fold+(d.closest('[data-block]')?.dataset.block||'');
      if(d.open)openSections.add(key);else openSections.delete(key);
    }
    $('#config').innerHTML=
    `<nav class="pg-tabs pg-config-tabs" aria-label="Настройки экрана">${[['order','Чекаут'],['promo','Промо']].map(([k,l])=>btn('tab',l,`value="${k}" aria-pressed="${section===k}"`)).join('')}</nav>`+
    `<div class="pg-module">${section==='promo'?promo():order()}</div>`;
    $('#config .pg-module').scrollTop=scroll;
  }
  function renderRight(){
    const t=totals(),gs=groupsOf(s);
    const shipments=gs.map(g=>shipOf(s,g));
    const items=s.cart.map(id=>itemOf(s,id));
    const active=[
      'Трасты над заказом',
      ...shipments.map(sh=>informerTypes[sh.informer]?.label),
      ...shipments.flatMap(sh=>sh.labels),
      shipments.some(sh=>sh.more)&&'Ещё условия получения',
      items.some(it=>it.offer)&&'Подпись товара', items.some(it=>it.stepper)&&'Счётчик количества',
      items.some(it=>it.guarantee)&&'Авито Гарантия', s.flags.banner&&'Баннер в блоке стоимости',
      s.flags.promo&&'Промокоды', s.flags.bonuses&&'Бонусы', s.flags.installments&&'Рассрочка',
      s.flags.bundle&&'Скидка за количество', t.manual>0&&'Скидка на товар',
      t.walletDiscount>0&&'Скидка кошелька', t.discount>0&&'Хватамба', t.shippingDiscount>0&&'Скидка на доставку'
    ].filter(Boolean);
    $('#scenario').innerHTML=
    block('Активные функции',`<div class="pg-tags">${[...new Set(active)].map(x=>`<span>${escape(x)}</span>`).join('')}</div>`)+
    block('Правила расчёта',`<ul><li>Учитываются выбранные доступные товары.</li><li>Тариф начисляется один раз за непустую отправку.</li>${s.flags.bundle?'<li>Скидка 25% действует от трёх выбранных единиц в блоке, для которого она включена.</li>':''}${s.flags.bonuses?'<li>Списание ограничено балансом, лимитом и стоимостью товаров.</li>':''}${s.flags.installments?'<li>При рассрочке сумма делится на четыре платежа. Сегодня к оплате 0 ₽.</li>':''}</ul>`);
  }
  function draw(){
    if(!groupsOf(s).includes(group))group=groupsOf(s)[0]||1;
    renderLeft();renderRight();document.body.dataset.mode=mode;
    document.querySelectorAll('[data-pg=mode]').forEach(b=>b.setAttribute('aria-pressed',b.value===mode));
  }
  function refresh(){closeLayers();render(document.querySelector('#app main')?.scrollTop||0)}
  document.addEventListener('change',e=>{
    const el=e.target,path=el.dataset.path;if(!path)return;
    const [scope,key]=path.split('.');
    const v=el.type==='checkbox'?el.checked:el.type==='number'?Math.max(0,Math.min(10000000,Number(el.value)||0)):el.value;
    const owner=el.closest('[data-block]');
    const editedGroup=Number(owner?.dataset.block);
    if(owner)group=editedGroup;
    const target=productFor(group);
    function refocus(){
      const container=owner?document.querySelector(`[data-block="${editedGroup}"]`):$('#config');
      container?.querySelector(`[data-path="${path}"]`)?.focus({preventScroll:true});
    }
    if(scope==='enabled'){blocks.setEnabled(group,v);refresh();refocus();return}
    if(scope==='blockSize'){blocks.resize(group,+v);refresh();refocus();return}
    if(scope==='target'||scope==='discountTarget'){selectedProducts.set(group,v);draw();refocus();return}
    if(scope==='group'){group=+v;return draw()}
    if(scope==='size'||scope==='part'){
      const [,owner,field,position]=path.split('.');
      const record=owner==='flags'?s.flags:owner==='item'?s.items[target]:(s.shipping[group]=shipOf(s,group));
      if(owner==='ship')delete s.deliverySelections[group];
      const values=record[field].slice();
      const samples=field==='labels'?chipLabels:field==='parts'?offerParts:owner==='flags'?headerTrusts:deliveryTrusts;
      if(scope==='size'){
        const size=Number(v);
        if(!Number.isInteger(size)||size<1||size>(field==='parts'?maxOfferParts:2))return;
        while(values.length<size)values.push(field==='labels'?chipLabels.find(label=>!values.includes(label)):samples[values.length]||'Фрагмент '+(values.length+1));
        values.length=size;
      }else {
        if(field==='labels' && (!chipLabels.includes(v)||values.some((label,i)=>i!==Number(position)&&label===v)))return;
        values[Number(position)]=v.trim()||values[Number(position)];
      }
      record[field]=values;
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
    }else if(path==='ship.informer'){
      if(v==='none'||Object.hasOwn(informerTypes,v))s.shipping[group].informer=v;
    }else if(scope==='ship'){
      const sh=s.shipping[group]=shipOf(s,group);delete s.deliverySelections[group];sh[key]=key==='moreCount'?Math.max(1,Math.min(99,Math.floor(v))):typeof v==='string'?(v.trim() || (key==='badgeText'?sh[key]:'')):v;
    }else if(scope==='flags'){s.flags[key]=typeof v==='string'?(v.trim()||s.flags[key]):v;if(key==='installments'&&!v)s.flags.installmentOn=false}
    else if(['paymentMethod','promoCode','bonusEnabled'].includes(scope))s[scope]=scope==='promoCode'?String(v).trim().toUpperCase().slice(0,32):v;
    refresh();
    refocus();
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-pg]');if(!b)return;
    const a=b.dataset.pg;
    if(a==='mode'){mode=b.value;draw()}
    if(a==='tab'){section=b.value;draw()}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter' && e.target.matches('#config input[data-path]:not([type=checkbox]):not([type=color])'))e.target.blur();
    if(!e.defaultPrevented&&mode==='preview'&&e.key==='Escape'&&!document.querySelector('#device [role=dialog]')){mode='playground';draw()}});
  return {draw};
}

export { setupWorkbench };
