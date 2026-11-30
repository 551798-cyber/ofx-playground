export const pickupPoints = {
  fivepost: { id:'fivepost', carrier:'5Post', title:'5Post', address:'Мирской переулок, 10', label:'5Post, Мирской переулок, 10', timing:'5–11 дней', delivery:19, deliveryIcon:'delivery/5post.png', x:55, y:61 },
  yandex: { id: 'yandex', carrier: 'Яндекс', title: 'Яндекс Доставка', address: 'Санкт-Петербург, Пулковское шоссе, 71к2', label: 'Яндекс Доставка, Пулковское шоссе, 71к2', timing: '4–7 дней', delivery: 1, oldPrice: 719, storage: '7 дней', hint: 'При оплате кошельком', deliveryIcon: '60d3d.png', x: 77, y: 38 },
  post: { id: 'post', carrier: 'Почта России', title: 'Почта России', address: 'Кожевническая, 5', label: 'Почта России, Кожевническая, 5', timing: '2–4 дня', delivery: 120, storage: '10 дней', hint: 'Заказывали в прошлый раз', deliveryIcon: 'delivery/139e1.png', x: 20, y: 33 },
};

export function pickupFor(shipment) {
  return Object.values(pickupPoints).find(point=>point.carrier===shipment.carrier);
}

export function pickupLogo(shipment) {
  if(shipment.carrier==='Авито')return 'figma/a9ecb.svg';
  return pickupFor(shipment)?.deliveryIcon || shipment.deliveryIcon;
}
