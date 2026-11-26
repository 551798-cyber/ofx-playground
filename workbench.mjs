import { catalog, sequence, basicItem, itemOf, shipOf, groupsOf, selectedIds, methods, presetIds, createPreset, titles, notes, reviewRules } from './scenarios.mjs?v=figma-only-2';
import { snapshot, restore, shareURL } from './scenario-storage.mjs?v=figma-only-2';

const statuses=['Не проверен','Проверен','Требует доработки','Требует продуктового решения'];
const storeKey='ofx-playground.v1.';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(storeKey+key))??fallback}catch{return fallback}}
function setupWorkbench({s,products,sellers,paymentMethods,money,escape,render,reset,totals,changeMethod,closeLayers}){
  const $=x=>document.querySelector(x);
  let section='items', target='',group=1, mode=new URLSearchParams(location.search).get('mode')||'playground', mobile=mode==='review'?'scenario':'phone';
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
  function items(){
    const id=target,it=id&&itemOf(s,id);
    const selector=select('Товар','target',Object.fromEntries(s.cart.map((k,i)=>[k,(i+1)+'. '+catalog[k].title])),id);
    if(!id)return countControl();
    return countControl()+selector+
      select('Продавец','item.seller',Object.fromEntries(Object.entries(sellers).map(([k,v])=>[k,v.name])),it.seller)+
      toggle('Скидка за количество у продавца','sellerBundle',s.bundleSellers.includes(it.seller))+input('Количество, шт.','quantity',s.quantities[id])+input('Базовая цена, ₽','item.price',it.price)+input('Скидка на единицу, ₽','item.sale',it.sale)+
      toggle('Включён в заказ','selected',s.checkoutSelections[id]!==false);
  }
  function delivery(){
    const gs=groupsOf(s);
    if(!gs.length)return '<p>Добавьте товар для настройки доставки.</p>';
    const sh=shipOf(s,group);
    return select('Редактировать доставку','group',Object.fromEntries(gs.map(k=>[k,'Отправка '+k])),group)+
      select('Способ','method',methods,s.deliveryModes[group]||'pickup')+input('Адрес','ship.address',sh.address,'text')+input('Срок получения','ship.timing',sh.timing,'text')+
      input('Тариф, ₽','ship.delivery',sh.delivery)+input('Скидка на доставку, ₽','ship.discount',sh.discount)+
      block('Получение',select('Плашка','ship.badge',{none:'Без плашки',restriction:'Без проверки и отказа',lower:'Есть цена ниже'},sh.badge)+toggle('Постоплата','ship.post',sh.post)+toggle('С примеркой','ship.fit',sh.fit)+toggle('Ещё 3','ship.more',sh.more));
  }
  function costs(){return select('Способ оплаты','paymentMethod',Object.fromEntries(paymentMethods.map(x=>[x.id,x.title])),s.paymentMethod)+
    toggle('Скидка за количество','flags.bundle',s.flags.bundle)+toggle('Промокоды','flags.promo',s.flags.promo)+
    (s.flags.promo?input('Промокод','promoCode',s.promoCode,'text'):'')+
    toggle('Бонусы','flags.bonuses',s.flags.bonuses)+(s.flags.bonuses?toggle('По правилам каталога','flags.catalogBonuses',s.flags.catalogBonuses)+(s.flags.catalogBonuses?'':input('Баланс, Б','flags.balance',s.flags.balance)+input('Можно списать, Б','flags.bonusLimit',s.flags.bonusLimit))+toggle('Списать бонусы','bonusEnabled',s.bonusEnabled):'')+
    toggle('Рассрочка','flags.installments',s.flags.installments)+(s.flags.installments?toggle('Включить рассрочку','flags.installmentOn',s.flags.installmentOn):'');}
  function renderLeft(){
    $('#config').innerHTML=`<div class="pg-panel-title"><h2>Конфигурация</h2></div>`+
    block('Сценарий',`<label class="pg-only-select"><span class="sr-only">Готовый сценарий</span><select data-path="preset">${opts(titles,s.preset)}</select></label><div class="pg-pair">${btn('min','Минимум')}${btn('max','Максимум')}</div>`)+
    block('Экран',toggle('Верхний информер','flags.informer',s.flags.informer)+`<div class="pg-reference"><span>Макеты Figma</span><div class="pg-pair">${btn('refA','Без проверки')}${btn('refB','Есть цена ниже')}</div></div>`)+
    `<div class="pg-tabs" aria-label="Модули">${[['items','M0','Товары'],['delivery','M1','Доставка'],['cost','M2','Стоимость']].map(([k,m,l])=>btn('tab',`<small>${m}</small>${l}`,`value="${k}" aria-pressed="${section===k}"`)).join('')}</div>`+
    `<div class="pg-module">${section==='items'?items():section==='delivery'?delivery():costs()}</div>`+
    block('Мои сценарии',`<div class="pg-save"><input id="save-name" aria-label="Название сценария" maxlength="60" placeholder="Название сценария">${btn('save','Сохранить')}</div>`+
    (saved.length?`<label class="pg-only-select"><span class="sr-only">Сохранённый сценарий</span><select data-path="saved"><option value="">Открыть сохранённый…</option>${opts(saved.map(r=>r.name),'')}</select></label>`:''))+btn('reset','Сбросить настройки');
  }
  function renderRight(){
    const t=totals(),ids=selectedIds(s),gs=groupsOf(s,ids),{questions,blockers}=reviewRules(s);
    const active=[s.flags.informer&&'Информер',s.flags.promo&&'Промокоды',s.flags.bonuses&&'Бонусы',s.flags.installments&&'Рассрочка',s.flags.bundle&&'Скидка за количество',t.manual>0&&'Скидка на товар',t.shippingDiscount>0&&'Скидка на доставку',gs.some(g=>shipOf(s,g).post)&&'Постоплата',gs.some(g=>shipOf(s,g).fit)&&'С примеркой',...new Set(gs.map(g=>methods[s.deliveryModes[g]||'pickup']))].filter(Boolean);
    const modified=JSON.stringify(snapshot(s))!==JSON.stringify(snapshot(createPreset(s.preset)));
    $('#scenario').innerHTML=`<div class="pg-panel-title"><h2>${mode==='review'?'Обзор сценариев':'Сценарий'}</h2><span>${String(presetIds.indexOf(s.preset)+1).padStart(2,'0')} / ${presetIds.length}</span></div><div class="pg-scenario"><h3>${titles[s.preset]}</h3><p>${notes[s.preset]}</p>${modified?'<small>Настройки изменены</small>':''}</div>`+
    (mode==='review'?`<div class="pg-pair">${btn('prev','Назад',s.preset===0?'disabled':'')}${btn('next','Далее',s.preset===13?'disabled':'')}</div>`:'')+
    `<div class="pg-stats"><div><b>${t.count}</b><span>Единиц</span></div><div><b>${gs.length}</b><span>Доставок</span></div><div><b>${money(t.total)}</b><span>Итого</span></div></div>`+
    block('Активные функции',`<div class="pg-tags">${active.map(x=>`<span>${x}</span>`).join('')}</div>`)+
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
    if(scope==='target'){target=v;group=itemOf(s,v).group;return draw()}
    if(scope==='group'){group=+v;return draw()}
    if(scope==='quantity')s.quantities[target]=Math.max(1,Math.min(999,Math.floor(v)));
    else if(scope==='sellerBundle'){const seller=itemOf(s,target).seller;s.bundleSellers=s.bundleSellers.filter(id=>id!==seller);if(v)s.bundleSellers.push(seller)}
    else if(scope==='selected')s.checkoutSelections[target]=v;
    else if(scope==='method')changeMethod(group,v);
    else if(scope==='item'){
      const it=s.items[target]??=basicItem(target);
      if(key==='seller'){
        const peer=s.cart.find(id=>id!==target && itemOf(s,id).seller===v);
        if(peer)it.group=itemOf(s,peer).group;
      }
      it[key]=v;
      it.sale=Math.min(it.price,it.sale);
    }else if(scope==='ship'){
      const sh=s.shipping[group]=shipOf(s,group);delete s.deliverySelections[group];sh[key]=v;
    }else if(scope==='flags'){s.flags[key]=v;if(key==='installments'&&!v)s.flags.installmentOn=false}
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
    if(a==='refA'||a==='refB'){const ref=createPreset(3);ref.bonusEnabled=a==='refB';ref.shipping[1].badge=a==='refB'?'lower':'restriction';target='';group=1;reset(ref)}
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
  document.addEventListener('keydown',e=>{if(mode==='preview'&&e.key==='Escape'&&!document.querySelector('#device [role=dialog]')){mode='playground';draw()}});
  return {draw,notify};
}

export { setupWorkbench };
