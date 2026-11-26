import { catalog, basicItem, basicShipment, flags, createPreset, methods, trusts, titles } from './scenarios.mjs';
import { paymentMethods } from './payment.mjs';
import { sellers } from './content.js';
const has=(o,k)=>Object.hasOwn(o,k);
const num=(v,max=10000000,min=0)=>Number.isFinite(v)?Math.max(min, Math.min(max,Math.round(v*100)/100)):min;
const str=(v,max=160)=>typeof v==='string'?v.slice(0,max):'';
const choose=(v,list,fallback)=>list.includes(v)?v:fallback;
function fields(defaults,raw={}) {
  return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,typeof v==='boolean' ? (typeof raw[k]==='boolean'?raw[k]:v) : typeof v==='number' ? num(raw[k]??v) : typeof v==='string' ? str(raw[k]??v) : v]));
}
export function snapshot(s) {
  return {v:1,preset:s.preset,flags:s.flags,paymentMethod:s.paymentMethod,bonusEnabled:s.bonusEnabled,promoCode:s.promoCode,
    lines:s.cart.map(id=>({id,qty:s.quantities[id],selected:s.checkoutSelections[id]!==false,...s.items[id]})),
    shipments:Object.fromEntries([...new Set(s.cart.map(id=>s.items[id]?.group||1))].map(g=>[g,{...s.shipping[g],...s.deliverySelections[g],method:s.deliveryModes[g]||'pickup'}])),bundleSellers:s.bundleSellers};
}
export function restore(data) {
  if(data?.v!==1||!Array.isArray(data.lines)||data.lines.length>Object.keys(catalog).length)throw Error('Некорректный сценарий');
  const idx=Number.isInteger(data.preset)&&data.preset>=0&&data.preset<titles.length?data.preset:3;
  const s=createPreset(idx);
  Object.assign(s,{cart:[],items:{},quantities:{},checkoutSelections:{},shipping:{},deliverySelections:{},deliveryChoices:{},deliveryModes:{},flags:fields(flags(),data.flags),paymentMethod:choose(data.paymentMethod,paymentMethods.map(m=>m.id),'wallet'),bonusEnabled:data.bonusEnabled===true,promoCode:str(data.promoCode,32)});
  const sellerIds=[...Object.keys(sellers),'sportPlite'];
  s.bundleSellers=Array.isArray(data.bundleSellers)?data.bundleSellers.filter(x=>sellerIds.includes(x)):s.bundleSellers;
  for(const line of data.lines){
    const id=line.id;
    if(!has(catalog,id)||s.cart.includes(id))throw Error('Неизвестный товар');
    s.cart.push(id); s.quantities[id]=Math.floor(num(line.qty,999,1));s.checkoutSelections[id]=line.selected!==false;
    const it=s.items[id]=fields(basicItem(id),line);
    it.group=Math.floor(num(it.group,10,1));it.seller=choose(it.seller,sellerIds,catalog[id].seller);it.sale=Math.min(it.sale,it.price);
    it.trust=trusts.filter(x=>Array.isArray(line.trust)&&line.trust.includes(x));it.term=choose(it.term,['pre','post'],'pre');it.warranty=choose(it.warranty,['none','off','on','unavailable'],'none');
    const raw=data.shipments?.[it.group]||{},d=s.shipping[it.group]=fields(basicShipment(),raw);
    d.badge=choose(d.badge,['none','restriction','lower'],'none');d.skip=choose(d.skip,['none','off','on','unavailable'],'none');
    s.deliveryModes[it.group]=choose(raw.method,Object.keys(methods),'pickup');
    if(['avito','yandex','post'].includes(raw.id))s.deliverySelections[it.group]={id:raw.id};
    if(raw.slotId)s.deliverySelections[it.group]={...s.deliverySelections[it.group],slotId:str(raw.slotId,40)};
  }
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
