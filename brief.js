'use strict';
(() => {
 const $=s=>document.querySelector(s);
 const dialog=$('#brief'),answer=$('#answer'),next=$('#next'),final=$('#final'),copy=$('#copy');
 const notice=$('#notice'),live=$('#live');
 const examples={
   web:['layout',1,'Хочу исправить мобильную версию, чтобы главная кнопка была видна сразу.'],
   print:['print',null,'Нужно подготовить афишу к печати.'],
   dev:['code',0,'Хочу проверить в прототипе, как посетители выбирают время для всей группы.'],
   market:['market',0,'Хочу обновить обложку карточки товара и выделить на ней важные характеристики.'],
   calc:['code',0,'Хочу проверить в прототипе калькулятор заказа.']
 };
 const leads={
   site:['Нужно обновить текст на сайте.','Хочу заменить изображения на сайте.','Нужно обновить блоки на странице.','Хочу внести несколько изменений на сайте.'],
   print:['У меня есть требования типографии.','Требований типографии пока нет.','Нужен совет по подготовке файла для типографии.'],
   code:['Хочу проверить идею с помощью прототипа.','Хочу добавить функцию в продукт.','Хочу обсудить разработку веб-сервиса.','Хочу понять, с чего начать разработку.'],
   market:['Хочу доработать обложку карточки.','Хочу обновить галерею товара.','Нужны тексты для карточки товара.','Хочу обновить карточку товара целиком.'],
   banner:['Нужен материал для сайта.','Нужен материал для соцсетей.','Нужен рекламный материал.','Хочу обсудить баннер или текст.'],
   layout:['Есть макет для вёрстки.','Хочу доработать готовую страницу.','Есть идея страницы, пока без макета.'],
   speed:['Хочу улучшить навигацию по сайту.','Хочу понять, почему сайт долго загружается.','Хочу проверить навигацию и скорость сайта.'],
   ads:['Нужно проверить посадочную страницу.','Нужны UTM-метки для ссылок.','Нужен совет по подготовке страницы к рекламе.'],
   paper:['Есть редактируемый макет.','Из исходников есть PDF.','Есть только картинка.','Пока не знаю, в каком формате исходник.'],
   structure:['Хочу изменить структуру каталога.','Нужна помощь со структурой презентации.','Хочу переделать буклет.','Хочу обсудить структуру документа.'],
   image:['Нужно новое изображение для печати.','Нужны правки в изображении.','Нужно обработать фото для печати.']
 };
 let state=null;
 function compose(){
   const {id,choice,advice,seed}=state;
   const body=answer.value.trim();
   const lead=seed&&body===seed&&id!=='print'?'':leads[id]?.[choice];
   const tail=advice?'Подскажите, пожалуйста, с чего лучше начать?':'Что понадобится для оценки стоимости и срока?';
   return ['Здравствуйте!',[lead,body].filter(Boolean).join(' '),advice&&body.endsWith('?')?'':tail].filter(Boolean).join('\n\n');
 }
 function update(){
   const {topic,id,choice}=state;
   const placeholder=examplesByChoice[id]?.[choice]||topic?.example;
   answer.placeholder=state.advice&&id.startsWith('help-')?examplesByChoice[id][0]:state.advice?'Например, на телефоне не видно кнопку заказа. Что можно сделать?':placeholder;
   $('#chars').textContent=answer.value.length+' / 1000';
   next.disabled=!answer.value.trim()||(!state.free&&choice==null);
   notice.textContent=answer.value.trim()&&choice==null&&!state.free?'Выберите вариант ответа вверху.':'';
   const ready=answer.value.trim()||choice!=null;
   live.classList.toggle('muted',!ready);
   live.textContent=ready?compose():'Здесь появится текст обращения. Его можно будет отредактировать перед копированием.';
 }
 function pulse(el){
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
     el.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'});
 }
 function channel(key){
   state.channel=key;
   document.querySelectorAll('[data-channel]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.channel===key)));
   $('#mail-title').hidden=key!=='email';
   notice.textContent='';
 }
 document.querySelectorAll('[data-channel]').forEach(b=>b.onclick=()=>{channel(b.dataset.channel);pulse($('#letter'))});
 function view(review){
   state.review=review;
   dialog.classList.toggle('review',review);
   $('#question').hidden=review; live.hidden=review;final.hidden=!review;
   next.hidden=review;copy.hidden=!review;$('#back').hidden=!review;
   $('#draft-title').textContent=review?'Проверьте текст':'Ваше сообщение';
   notice.textContent='';
   if(review){
     const current=compose();
     if(state.last!==current){final.value=current;state.last=current}
     copy.disabled=!final.value.trim();
   }
   $('.brief-main').scrollTop=0;
   dialog.scrollTop=0;
   pulse(review?$('#letter'):$('#question'));
 }
 function open(button){
   const id=button.dataset.task||'ask',topic=briefs[id];
   const advice=id==='ask'||id.startsWith('help-');
   const free=advice||id==='custom';
   const name=id==='ask'?'Задать вопрос':id==='custom'?'Своя задача':$('#task-'+id+' h3').textContent;
   const example=examples[button.dataset.from];
   const seed=example?.[2]||'';
   state={id,topic,name,advice,free,choice:example?.[1]??null,seed,last:null};
   $('#subject').textContent=name;
   $('#mail-title').textContent='Тема письма — '+(id==='ask'?'Вопрос об услугах ателье':name);
   $('#options').hidden=free;
   const group=$('.picks');group.replaceChildren();
   if(!free){
     $('#options legend').textContent=topic.ask;
     topic.options.forEach((value,i)=>{
       const label=document.createElement('label'),input=document.createElement('input');
       label.className='choice';input.type='radio';input.name='answer-choice';
       input.checked=i===state.choice;
       input.onchange=()=>{
         state.choice=i;
         if(seed&&example[1]!=null&&answer.value===seed&&i!==example[1])answer.value='';
         update();pulse(live);
       };
       label.append(input,value);group.append(label);
     });
   }
   $('#prompt').textContent=advice?'Что хотите узнать?':topic.detail;
   $('.estimate-note').textContent=advice?'Можно задать один вопрос без выбора услуги.':'По описанию обсудим состав работы, материалы, цену и срок.';
   const query=$('#query').value.trim();
   const fromResults=!example&&(button.closest('.task')||button.id==='proceed'||button.closest('#catalog'));
   const request=fromResults&&query.split(/\s+/).length>=4?query:'';
   answer.value=seed||button.dataset.draft||request;
   final.value='';
   channel('chat');view(false);update();dialog.showModal();
   const first=free||state.choice!=null?answer:group.querySelector('input');
   first.focus({preventScroll:true});
   $('.brief-main').scrollTop=0;
 }
 answer.oninput=update;
 final.oninput=()=>{copy.disabled=!final.value.trim();notice.textContent=''};
 next.onclick=()=>{view(true);final.focus({preventScroll:true});final.setSelectionRange(0,0)};
 $('#back').onclick=()=>{view(false);answer.focus({preventScroll:true})};
 copy.onclick=async()=>{
   const active=state,prefix=active.channel==='email'?$('#mail-title').textContent+'\n\n':'';
   const value=prefix+final.value.trim();
   try{
     await navigator.clipboard.writeText(value);
     if(active===state&&active.review)notice.textContent='Скопировано. Ничего не отправлено.';
   }catch{
     if(state!==active||!active.review)return;
     notice.textContent=prefix?'Скопируйте текст вручную. Тема указана выше.':'Скопируйте выделенный текст вручную.';
     final.focus();final.select();
   }
 };
 $('#close').onclick=()=>dialog.close();
 dialog.onclose=()=>{
   if(dialog.open)return;
   state=null;answer.value=final.value='';live.replaceChildren();notice.replaceChildren();$('.picks').replaceChildren();
 };
 const triggers='[data-task],[data-panel="help"]';
 document.querySelectorAll(triggers+',#proceed').forEach(b=>b.setAttribute('aria-haspopup','dialog'));
 document.addEventListener('click',e=>{
   const button=e.target.closest(triggers);
   if(button)open(button);
 });
})();
