// New fixture only. The original OFX products, sellers and checkout rules stay intact.
export const q1Product = {
  id: 'puma', title: 'Кроссовки Puma INHALE Оригинал с пойзон', price: 25950,
  seller: 'sportPlite', image: 'q1-card/e3120.png',
  imageCrop: {width:100,height:186.4,left:0,top:-40.4},
  gallery: ['e3120.png','c3ed6.png'], stock:4, bonusPerUnit:200, realListing:true,
  properties:[['Состояние','Текст'],['Производитель','Текст'],['Тип автоусилителя','Текст'],['Тип автоусилителя','Текст'],['Тип автоусилителя','Текст']],
  description:'Здесь какое-то описание товара...Здесь какое-то описание товара...Здесь какое-то описание товара',
};
export const q1Seller = {
  name:'Sport Plite',rating:'4,9',reviewCount:'362 отзыва',online:true,canCall:true,
  carrier:'Авито',delivery:51,deliveryIcon:'96df1.png',timing:'1–2 дня',
  address:'Мирской переулок, 10',response:'Отвечает около 30 минут',
};
