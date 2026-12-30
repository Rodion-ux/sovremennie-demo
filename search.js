'use strict';
// Local search. Normalize frequent word forms, then rank the actual service
// above a keyword or an incidental mention of the same word.
const taskSearch=(()=>{
 const aliases={
  site:'обновление сайта доработать сайт заменить фото заменить текст редактировать цену блок страница лендинг тильда tilda wordpress контент картинка',
  layout:'лендинг разработка сайта сверстать сайт верстка посадочная страница мобильная версия адаптация кнопка не видно не работает меню телефон дизайн сайта figma',
  speed:'сайт медленно тормозит ускорить загрузку структура сайта навигация',
  market:'оформить карточку товара карточка товара дизайн карточек маркетплейс фото товара wb озон инфографика wildberries',
  print:'афиша постер флаер буклет печать типография листовка открытка визитка тираж',
  paper:'афиша печать макет обновить цены прайс лист меню кафе визитка',
  image:'обработать фото ретушь печать рисунок иллюстрация фон',
  structure:'переделать презентацию каталог буклет',
  code:'онлайн запись запись на сеанс бронирование регистрация авторизация заявка сервисе калькулятор расчет заказа приложение разработать сервис вайбкод программирование автоматизация создать функцию',
  banner:'рекламный баннер объявление тексты соцсети пост контекст',
  ads:'настроить рекламу метки реклама посадочная ссылка utm',
  'help-web':'нужен совет помощь сайт лендинг реклама',
  'help-print':'нужен совет помощь типография печать афиша',
  'help-dev':'нужен совет помощь разработка онлайн запись приложение'
 };
 const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/gi,' ').trim();
 const families=[
  /^(сайт|website)/,/^карточ/,/^товар/,/^доработ/,/^обнов/,/^(меня|помен|замен|измен)/,/^(поправ|исправ|правк|редакт)/,
  /^(верст|сверст)/,/^мобил/,/^верси/,/^фот/,/^афиш/,/^страниц/,/^презентац/,/^типограф/,/^печат/,/^визит/,
  /^макет/,/^цен[аыуе]?$/,/^(запис|запиш)/,/^площадк/,/^маркетпл/,/^иллюстрац/,/^картин/,/^изображ/,/^кноп/,/^текст/,
  /^реклам/,/^лендинг/,/^дизайн/,/^баннер/,/^блок/,/^телефон/,/^разраб/,/^настро/,/^заказ/,/^расчет/,/^сервис/,/^экран/,
  /^групп/,/^слайд/,/^буклет/,/^листов/,/^скорост/,/^калькул/,/^вайбкод/,/^функци/,/^прототип/,/^магазин/,/^консультац/
 ];
 const filler=/^(мне|мы|у|для|с|в|на|надо|нужн(о|а|ы|ый)?|хочу|хотим|пожалуйста|и|как|бы|к|сделать|свой|мой|моем|помогите|быстро|новый|новую|по|заказать)$/;
 const tokens=s=>normalize(s).split(' ').filter(w=>w&&!filler.test(w));
 const family=w=>families.findIndex(re=>re.test(w));
 function index(card){
   const id=card.id.slice(5);
   const spec=briefs[id];
   const parts=[card.querySelector('h3').textContent,aliases[id],spec.keywords,card.querySelector('p').textContent,card.querySelector('.task-info').textContent];
   const collection=parts.flatMap((part,i)=>tokens(part).map(w=>({w,f:family(w),weight:[10,7,5,3,1][i]})));
   return {card,id,collection};
 }
 function rank(entry,query){
   const words=tokens(query);
   if(!words.length)return 0;
   let score=0,matched=0;
   for(const word of new Set(words)){
     const f=family(word);
     let best=0;
     for(const item of entry.collection){
       const quality=item.w===word?1:f>=0&&f===item.f?.96:word.length>=2&&item.w.startsWith(word)?.8:0;
       best=Math.max(best,quality*item.weight);
     }
     if(best){score+=best;matched++}
   }
   const unique=new Set(words).size;
   if(!matched||matched<Math.min(2,unique)||matched<unique*.55)return 0;
   const q=normalize(query),id=entry.id;
   if(/карточ|маркетплейс/.test(q)&&id==='market')score+=22;
   if(/калькул|онлайн запис|бронир/.test(q)&&id==='code')score+=20;
   if(/мобил|лендинг|не видно|кноп/.test(q)&&id==='layout')score+=16;
   if(/замен|обнов|помен|доработ/.test(q)&&id==='site'&&!/печат|макет/.test(q))score+=12;
   if(/афиш/.test(q)&&id==='print')score+=9;
   if(id.startsWith('help-'))score*=q.includes('совет')?3:.55;
   return score*matched/unique;
 }
 return {index,rank};
})();
