import { catalog, basicItem, basicShipment, flags, createPreset, methods, maxOfferParts, alignSellerGroups, presetIds } from './scenarios.mjs?v=condition-options-1';
import { paymentMethods } from './payment.mjs';
import { sellers } from './content.js';
const has=(o,k)=>Object.hasOwn(o,k);
const num=(v,max=10000000,min=0)=>Number.isFinite(v)?Math.max(min, Math.min(max,Math.round(v*100)/100)):min;
const str=(v,max=160)=>typeof v==='string'?v.slice(0,max):'';
const choose=(v,list,fallback)=>list.includes(v)?v:fallback;
function parts(raw,defaults,max){
  if(!Array.isArray(raw))return [...defaults];
  const list=raw.slice(0,max).map(v=>str(v).trim()).filter(Boolean);
  return list.length?list:[defaults[0]];
}
const color=(raw,fallback)=>/^#[0-9a-f]{6}$/i.test(raw)?raw:fallback;
function fields(defaults,raw={}) {
  return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,typeof v==='boolean' ? (typeof raw[k]==='boolean'?raw[k]:v) : typeof v==='number' ? num(raw[k]??v) : typeof v==='string' ? str(raw[k]??v) : v]));
}
export function snapshot(s) {
  return {v:3,preset:s.preset,flags:s.flags,paymentMethod:s.paymentMethod,bonusEnabled:s.bonusEnabled,promoCode:s.promoCode,
    lines:s.cart.map(id=>({id,qty:s.quantities[id],selected:s.checkoutSelections[id]!==false,...s.items[id]})),
    shipments:Object.fromEntries([...new Set(s.cart.map(id=>s.items[id]?.group||1))].map(g=>[g,{...s.shipping[g],...s.deliverySelections[g],method:s.deliveryModes[g]||'pickup'}])),bundleSellers:s.bundleSellers};
}
export function restore(data) {
  if(![1,2,3].includes(data?.v)||!Array.isArray(data.lines)||data.lines.length>Object.keys(catalog).length)throw Error('Некорректный сценарий');
  const idx=presetIds.includes(data.preset)?data.preset:3;
  const s=createPreset(idx);
  Object.assign(s,{cart:[],items:{},quantities:{},checkoutSelections:{},shipping:{},deliverySelections:{},deliveryChoices:{},deliveryModes:{},flags:fields(flags(),data.flags),paymentMethod:choose(data.paymentMethod,paymentMethods.map(m=>m.id),'wallet'),bonusEnabled:data.bonusEnabled===true,promoCode:str(data.promoCode,32)});
  s.flags.trusts=parts(data.flags?.trusts,s.flags.trusts,2);
  s.flags.bannerColor=color(s.flags.bannerColor,flags().bannerColor);
  const sellerIds=[...Object.keys(sellers),'sportPlite'];
  s.bundleSellers=Array.isArray(data.bundleSellers)?data.bundleSellers.filter(x=>sellerIds.includes(x)):s.bundleSellers;
  for(const line of data.lines){
    const id=line.id;
    if(!has(catalog,id)||s.cart.includes(id))throw Error('Неизвестный товар');
    s.cart.push(id); s.quantities[id]=Math.floor(num(line.qty,999,1));s.checkoutSelections[id]=line.selected!==false && line.available!==false;
    const it=s.items[id]=fields(basicItem(id),line);
    it.title=it.title.trim()||catalog[id].title;
    it.photo=has(catalog,it.photo)?it.photo:id;
    it.parts=parts(line.parts,it.parts,maxOfferParts);
    it.group=Math.floor(num(it.group,100,1));it.seller=choose(it.seller,sellerIds,catalog[id].seller);it.sale=Math.min(it.sale,it.price);
    const raw=data.shipments?.[it.group]||{},d=s.shipping[it.group]=fields(basicShipment(),raw);
    d.badge=choose(d.badge,['none','restriction','lower'],'none');
    d.badgeColor=color(d.badgeColor,basicShipment().badgeColor);
    d.trusts=parts(raw.trusts,d.trusts,2);
    d.labels=parts(raw.labels,d.labels,12);d.moreCount=Math.max(1,Math.floor(num(d.moreCount,99)));
    if(data.v<3){
      const post=data.v===1?data.lines.some(l=>l.group===it.group&&l.term==='post'):raw.post;
      d.labels=[post&&'Постоплата',raw.fit&&'С примеркой'].filter(Boolean);
      d.chips=Boolean(d.labels.length||raw.more);
      if(!d.labels.length)d.labels=['Постоплата'];
      if(d.badge==='lower'){d.badgeText='есть цена ниже';d.badgeColor='#00bd59'}
    }
    s.deliveryModes[it.group]=choose(raw.method,Object.keys(methods),'pickup');
    if(['avito','yandex','post'].includes(raw.id))s.deliverySelections[it.group]={id:raw.id};
    if(raw.slotId)s.deliverySelections[it.group]={...s.deliverySelections[it.group],slotId:str(raw.slotId,40)};
  }
  alignSellerGroups(s);
  return s;
}
export async function shareURL(s) {
  const bytes=new TextEncoder().encode(JSON.stringify(snapshot(s)));
  const compressed=typeof CompressionStream==='function';
  const buffer=compressed?new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()):bytes;
  const url=new URL(location.href);url.search='';url.hash=(compressed?'s=':'j=')+btoa(String.fromCharCode(...buffer)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  return url.href;
}
export async function fromURL() {
  const match=location.hash.match(/^#([sj])=([\w-]+)$/);
  if(!match)return null;
  if(match[2].length>80000)throw Error('Слишком длинная ссылка');
  const bytes=Uint8Array.from(atob(match[2].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream();
  const body=await new Response(match[1]==='s'?stream.pipeThrough(new DecompressionStream('deflate')):stream).text();
  return restore(JSON.parse(body));
}
