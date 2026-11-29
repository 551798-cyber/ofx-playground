import { catalog, sequence, basicItem, itemOf, shipOf, groupsOf, selectedIds, methods, headerTrusts, deliveryTrusts, chipLabels, offerParts, presetIds, createPreset, titles, notes, reviewRules } from './scenarios.mjs?v=promo-controls-3';
import { snapshot, restore, shareURL } from './scenario-storage.mjs?v=promo-controls-3';

const statuses=['Не проверен','Проверен','Требует доработки','Требует продуктового решения'];
const storeKey='ofx-playground.v1.';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(storeKey+key))??fallback}catch{return fallback}}
function setupWorkbench({s,products,sellers,paymentMethods,money,escape,render,reset,totals,changeMethod,closeLayers}){
  const $=x=>document.querySelector(x);
  let section='promo', target='',group=1, mode=new URLSearchParams(location.search).get('mode')||'playground', mobile=mode==='review'?'scenario':'phone';
  if(!['review','preview','playground'].includes(mode))mode='playground';
  let saved=read('saved',[]),checked=read('checks',{}),message='';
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
      select('Продавец','item.seller',Object.fromEntries(Object.entries(sellers).map(([k,v])=>[k,v.name])),it.seller)+
      toggle('Включён в заказ','selected',s.checkoutSelections[target]!==false);
  }
  function order(){
    const sh=shipOf(s,group);
    return fold('order-items','Товары',orderItems())+
      (s.cart.length?fold('order-ship','Доставка',shipmentChoice()+select('Способ','method',methods,s.deliveryModes[group]||'pickup')+
        input('Адрес','ship.address',sh.address,'text')+input('Срок получения','ship.timing',sh.timing,'text')+input('Тариф, ₽','ship.delivery',sh.delivery)):'')+
      fold('order-pay','Оплата',select('Способ оплаты','paymentMethod',Object.fromEntries(paymentMethods.map(x=>[x.id,x.title])),s.paymentMethod));
  }
  function promo(){
    const sh=shipOf(s,group),it=target&&itemOf(s,target);
    let shipping='',goods='';
    if(s.cart.length){
      const badge=sh.badge==='restriction'
        ? `<h4>Трасты у службы доставки</h4><p class="pg-hint">Всегда в этой отправке · 1–2 сообщения</p>`+partsEditor('Сообщение','ship.trusts',sh.trusts,2)
        : toggle('Бейдж у службы доставки','offerBadge',sh.badge==='lower')+(sh.badge==='lower'?input('Текст бейджа','ship.badgeText',sh.badgeText,'text')+input('Цвет бейджа','ship.badgeColor',sh.badgeColor,'color'):'');
      shipping=fold('shipping','Промо доставки',shipmentChoice()+badge+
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
    $('#config').innerHTML=`<div class="pg-panel-title"><h2>Конфигурация</h2></div>`+
    block('Сценарий',`<label class="pg-only-select"><span class="sr-only">Готовый сценарий</span><select data-path="preset">${opts(titles,s.preset)}</select></label><div class="pg-pair">${btn('min','Минимум')}${btn('max','Максимум')}</div><details class="pg-old-ref"><summary>Макеты Figma</summary><div class="pg-pair">${btn('refA','Без проверки')}${btn('refB','Есть цена ниже')}</div></details>`)+
    `<nav class="pg-tabs pg-config-tabs" aria-label="Настройки экрана">${[['promo','Промо'],['order','Чекаут']].map(([k,l])=>btn('tab',l,`value="${k}" aria-pressed="${section===k}"`)).join('')}</nav>`+
    `<div class="pg-module">${section==='promo'?promo():order()}</div>`+
    block('Мои сценарии',`<div class="pg-save"><input id="save-name" aria-label="Название сценария" maxlength="60" placeholder="Название сценария">${btn('save','Сохранить')}</div>`+
    (saved.length?`<label class="pg-only-select"><span class="sr-only">Сохранённый сценарий</span><select data-path="saved"><option value="">Открыть сохранённый…</option>${opts(saved.map(r=>r.name),'')}</select></label>`:''))+btn('reset','Сбросить настройки');
  }
  function renderRight(){
    const t=totals(),ids=selectedIds(s),gs=groupsOf(s,ids),{questions,blockers}=reviewRules(s);
    const active=['Трасты над заказом',s.flags.banner&&'Баннер кошелька',s.cart.some(id=>itemOf(s,id).offer)&&'Подпись товара',s.cart.some(id=>itemOf(s,id).guarantee)&&'Авито Гарантия',s.flags.promo&&'Промокоды',s.flags.bonuses&&'Бонусы',s.flags.installments&&'Рассрочка',s.flags.bundle&&'Скидка за количество',t.manual>0&&'Скидка на товар',t.shippingDiscount>0&&'Скидка на доставку',...new Set(gs.flatMap(g=>shipOf(s,g).chips?shipOf(s,g).labels:[])),...new Set(gs.map(g=>methods[s.deliveryModes[g]||'pickup']))].filter(Boolean);
    const modified=JSON.stringify(snapshot(s))!==JSON.stringify(snapshot(createPreset(s.preset)));
    $('#scenario').innerHTML=`<div class="pg-panel-title"><h2>${mode==='review'?'Обзор сценариев':'Сценарий'}</h2><span>${String(presetIds.indexOf(s.preset)+1).padStart(2,'0')} / ${presetIds.length}</span></div><div class="pg-scenario"><h3>${titles[s.preset]}</h3><p>${notes[s.preset]}</p>${modified?'<small>Настройки изменены</small>':''}</div>`+
    (mode==='review'?`<div class="pg-pair">${btn('prev','Назад',s.preset===0?'disabled':'')}${btn('next','Далее',s.preset===presetIds.at(-1)?'disabled':'')}</div>`:'')+
    `<div class="pg-stats"><div><b>${t.count}</b><span>Единиц</span></div><div><b>${gs.length}</b><span>Доставок</span></div><div><b>${money(t.total)}</b><span>Итого</span></div></div>`+
    block('Активные функции',`<div class="pg-tags">${active.map(x=>`<span>${escape(x)}</span>`).join('')}</div>`)+
    block('Правила расчёта',`<ul><li>Учитываются выбранные доступные товары.</li><li>Тариф начисляется один раз за непустую отправку.</li>${s.flags.bundle?'<li>Скидка 25% действует от трёх выбранных единиц участвующего продавца.</li>':''}${s.flags.bonuses?'<li>Списание ограничено балансом, лимитом и стоимостью товаров.</li>':''}${s.flags.installments?'<li>Сумма в строке рассрочки взята из макета.</li>':''}</ul>`)+
    (blockers.length?block('Ограничения',`<ul class="pg-warning">${blockers.map(x=>`<li>${x}</li>`).join('')}</ul>`):'')+
    block('Продуктовые вопросы',questions.length?`<ul class="pg-warning">${questions.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p>Для текущего сочетания открытых вопросов нет.</p>')+
    `<details id="checklist" ${mode==='review'||$('#checklist')?.open?'open':''}><summary>Чек-лист сценариев</summary>${presetIds.map((id,i)=>`<label class="pg-review-row"><span>${i+1}. ${titles[id]}</span><select data-path="check.${id}">${opts(options(statuses),checked[id]||statuses[0])}</select></label>`).join('')}</details>`;
  }
  function draw(){
    if(!s.cart.includes(target))target=s.cart[0]||'';
    if(!groupsOf(s).includes(group))group=groupsOf(s)[0]||1;
    renderLeft();renderRight();document.body.dataset.mode=mode;document.body.dataset.mobile=mobile;
    document.querySelectorAll('[data-pg=mode]').forEach(b=>b.setAttribute('aria-pressed',b.value===mode));
    document.querySelectorAll('[data-pg=mobile]').forEach(b=>b.setAttribute('aria-pressed',b.value===mobile));
  }
  function refresh(){closeLayers();render(document.querySelector('#app main')?.scrollTop||0)}
  function persist(k,v){try{localStorage.setItem(storeKey+k,JSON.stringify(v));return true}catch{notify('В браузере недоступно сохранение. Скопируйте ссылку.');return false}}
  function notify(m){$('#pg-notice').textContent=m;clearTimeout(message);message=setTimeout(()=>$('#pg-notice').textContent='',4200)}
  function preset(i){target='';group=1;reset(createPreset(i));}
  function resizeCart(n){
    for(const id of [...sequence,...Object.keys(catalog)]){if(s.cart.length>=n)break;if(!s.cart.includes(id)){s.cart.push(id);s.items[id]=basicItem(id);s.quantities[id]=1;s.checkoutSelections[id]=true}}
    s.cart.splice(n);refresh();
  }
  document.addEventListener('change',e=>{
    const el=e.target,path=el.dataset.path;if(!path)return;
    const [scope,key]=path.split('.');
    const v=el.type==='checkbox'?el.checked:el.type==='number'?Math.max(0,Math.min(10000000,Number(el.value)||0)):el.value;
    if(scope==='preset')return preset(+v);
    if(scope==='saved'){if(v!==''){target='';reset(restore(saved[+v].data))}return}
    if(scope==='check'){checked[key]=v;persist('checks',checked);return}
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
    }else if(scope==='offerBadge'){
      const sh=s.shipping[group]=shipOf(s,group);delete s.deliverySelections[group];
      if(sh.badge!=='restriction')sh.badge=v?'lower':'none';
    }else if(scope==='quantity')s.quantities[target]=Math.max(1,Math.min(999,Math.floor(v)));
    else if(scope==='sellerBundle'){const seller=itemOf(s,target).seller;s.bundleSellers=s.bundleSellers.filter(id=>id!==seller);if(v)s.bundleSellers.push(seller)}
    else if(scope==='selected')s.checkoutSelections[target]=v;
    else if(scope==='method')changeMethod(group,v);
    else if(scope==='item'){
      const it=s.items[target]??=basicItem(target);
      if(key==='seller'){
        const peer=s.cart.find(id=>id!==target && itemOf(s,id).seller===v);
        if(peer)it.group=itemOf(s,peer).group;
      }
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
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-pg]');if(!b)return;
    const a=b.dataset.pg;
    if(a==='mode'){mode=b.value;mobile=mode==='review'?'scenario':'phone';draw()}
    if(a==='mobile'){mobile=b.value;draw()}
    if(a==='tab'){section=b.value;draw()}
    if(a==='refA'||a==='refB'){const ref=createPreset(3);ref.bonusEnabled=a==='refB';ref.shipping[1].badge=a==='refB'?'lower':'restriction';if(a==='refB')Object.assign(ref.shipping[1],{badgeText:'есть цена ниже',badgeColor:'#00bd59'});target='';group=1;reset(ref)}
    if(a==='count')resizeCart(+b.value);
    if(a==='min')preset(0);if(a==='max')preset(13);if(a==='reset')preset(s.preset);
    if(a==='prev'||a==='next')preset(presetIds[presetIds.indexOf(s.preset)+(a==='next'?1:-1)]);
    if(a==='save'){
      const name=$('#save-name').value.trim()||titles[s.preset];
      const next=[...saved,{name,data:snapshot(s)}];if(persist('saved',next)){saved=next;draw();notify('Сценарий сохранён в этом браузере')}
    }
    if(a==='share'){
      const url=await shareURL(s);try{await navigator.clipboard.writeText(url);notify('Ссылка на текущий сценарий скопирована')}catch{window.prompt('Скопируйте ссылку на сценарий',url)}
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter' && e.target.matches('#config input[data-path]:not([type=checkbox]):not([type=color])'))e.target.blur();
    if(mode==='preview'&&e.key==='Escape'&&!document.querySelector('#device [role=dialog]')){mode='playground';draw()}});
  return {draw,notify};
}

export { setupWorkbench };
