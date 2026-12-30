'use strict';
(() => {
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const menu=$('.menu'), nav=$('nav'), narrow=matchMedia('(max-width:800px)'),advice=$('.advice');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function toggle(open){
   menu.setAttribute('aria-expanded',String(open));
   nav.classList.toggle('open',open);
 }
 menu.onclick=()=>toggle(!nav.classList.contains('open'));
 window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}
 });
 document.addEventListener('focusin',e=>{if(!e.target.closest('header'))toggle(false)});
 function arrange(){
   toggle(false);
   if(narrow.matches)nav.append(advice);
   else nav.after(advice);
 }
 arrange();
 narrow.addEventListener('change',arrange);

 const search=$('#query'),clear=$('#clear'),more=$('#more'),list=$('#tasks');
 const index=all('.task').map(taskSearch.index),filters=all('[data-filter]');
 let group='all', expanded=false;
 const limit=6;
 function move(el){
   el.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
 }
 function filter(reset=true,animate=true){
   if(reset)expanded=false;
   const q=search.value.trim();
   const ranked=index.map(item=>({...item,score:q?taskSearch.rank(item,q):1}))
     .filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
   const subset=ranked.filter(({card})=>group==='all'||card.dataset.category===group);
   const limited=group==='all'&&!q;
   const shown=limited&&!expanded?subset.slice(0,limit):subset;
   const prev=new Map(index.map(({card})=>[card,card.hidden?null:card.getBoundingClientRect()]));
   list.classList.toggle('results',!!q||group!=='all');
   list.classList.toggle('specific',group!=='all');
   for(const {card} of index)card.hidden=!shown.some(item=>item.card===card);
   // Keep keyboard and visual ordering identical.
   shown.forEach(({card},i)=>{if(list.children[i]!==card)list.insertBefore(card,list.children[i]||null)});
   if(animate&&!reduce.matches){
     shown.forEach(({card},i)=>{
       const old=prev.get(card),r=card.getBoundingClientRect();
       card.getAnimations().filter(a=>a.id==='rank').forEach(a=>a.cancel());
       const dy=old?Math.max(-58,Math.min(58,old.top-r.top)):13;
       card.animate([{opacity:old?.7:0,transform:'translateY('+dy+'px)'},{opacity:1,transform:'translateY(0)'}],
         {duration:240,delay:Math.min(5,i)*22,fill:'backwards',easing:'cubic-bezier(.2,.65,.3,1)',id:'rank'});
     });
   }
   filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===group)));
   clear.hidden=!search.value;
   $('#task-code .example-link').dataset.show=/калькул|расч[её]т/i.test(q)?'calc':'dev';
   const elsewhere=$('#elsewhere');
   elsewhere.hidden=!q||!ranked.length||!!subset.length;
   elsewhere.textContent='Искать во всех направлениях ('+ranked.length+') →';
   $('.empty').hidden=!!subset.length;
   $('.empty h3').textContent=ranked.length?'В этом разделе совпадений нет':'По этому запросу ничего не нашли';
   more.hidden=!limited;
   more.textContent=expanded?'Свернуть список':'Ещё '+(index.length-limit)+' задач +';
   more.setAttribute('aria-expanded',String(expanded));
   $('#count').textContent=limited?'Показано '+shown.length+' из '+subset.length:'Найдено задач — '+subset.length;
   $('#discuss-query').dataset.draft=q;
   $('#catalog [data-panel=help]').dataset.draft=q;
 }
 filters.forEach(b=>b.onclick=()=>{group=b.dataset.filter;filter()});
 search.oninput=()=>filter(true,false);
 clear.onclick=()=>{search.value='';filter();search.focus()};
 $('#reset').onclick=()=>{group='all';clear.click()};
 $('#elsewhere').onclick=()=>{group='all';filter();search.focus()};
 all('.search-hints button').forEach(b=>b.onclick=()=>{
   search.value=b.textContent;group='all';filter();
   search.focus({preventScroll:true})
 });
 search.onkeydown=e=>{
   if(e.key==='Enter'){
     const first=$('.task:not([hidden]) .expand')||$('#discuss-query');
     first.focus();
   }
 };
 more.onclick=()=>{
   expanded=!expanded;filter(false);
   if(expanded){
     const first=index[limit].card;
     first.querySelector('.expand').focus({preventScroll:true});move(first);
   }else{move($('#catalog'));$('#catalog-title').focus({preventScroll:true})}
 };
 const info=$('#info'),proceed=$('#proceed'),brief=$('#brief');
 let origin;
 info.querySelector('.x').onclick=()=>info.close();
 all('.expand').forEach(b=>b.onclick=()=>{
   origin=b;
   const card=b.closest('article');
   $('#info-art').src=card.querySelector('img').src;
   $('#info-title').textContent=b.textContent;
   $('#info-text').replaceChildren(card.querySelector('p').cloneNode(true),
     ...[...card.querySelector('.task-info').children].map(n=>{
       if(n.tagName!=='H4')return n.cloneNode(true);
       const heading=document.createElement('h3');heading.textContent=n.textContent;return heading;
     }));
   const key=card.id.slice(5);
   const link=$('#info-sample');
   link.dataset.show=key==='code'&&/калькул|расч[её]т/i.test(search.value)?'calc':card.dataset.sample;
   link.hidden=!link.dataset.show;
   proceed.dataset.task=key;
   proceed.firstChild.textContent=key.startsWith('help')?'Задать вопрос ':'Обсудить задачу ';
   info.showModal();info.scrollTop=0;
 });
 filter(true,false);
 document.addEventListener('click',e=>{
   const button=e.target.closest('[data-panel],[data-task],[data-show]');
   if(button&&!info.contains(button))origin=narrow.matches&&nav.contains(button)?menu:button;
   if(!menu.contains(e.target))toggle(false);
   if(!button)return;
   if(info.open)info.close();
   if(button.dataset.task||button.dataset.panel==='help')return;
   const dest=button.dataset.show?'examples':button.dataset.panel;
   if(dest==='catalog'){
     group=button.dataset.group||'all';
     search.value='';filter(true,false);
   }
   if(button.dataset.show)showSample(button.dataset.show);
   const area=document.getElementById(dest);
   area.querySelector('h2').focus({preventScroll:true});move(area);
 });
 for(const modal of [info,brief]){
   modal.addEventListener('close',()=>{
     if(!document.querySelector('dialog[open]') && !document.activeElement.matches('#examples-title'))
       origin?.focus({preventScroll:true});
   });
 }
 const amount=$('#amount'),sheets=$('#sheets');
 function estimate(){
   const n=amount.valueAsNumber;
   const good=Number.isInteger(n)&&n>0&&n<100000;
   amount.setAttribute('aria-invalid',String(!good));
   sheets.textContent=good?'Листов — '+Math.ceil(n/2)+(n%2?'. Останется место для одной открытки.':'. Все листы заполнены.'):'Введите целое число от 1 до 99 999.';
   $('.mini-print').classList.toggle('odd',good&&n%2===1);
 }
 amount.oninput=estimate;estimate();
 const samples=all('[data-example]');
 function showSample(id){
   samples.forEach(b=>{
     const key=b.dataset.example, active=id===key;
     b.setAttribute('aria-pressed',String(active));
     $('#scene-'+key).hidden=$('#copy-'+key).hidden=!active;
   });
 }
 const versions=all('[data-version]');
 versions.forEach(button=>button.onclick=()=>{
   const mode=button.dataset.version, scene=$('#scene-web');
   versions.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   scene.classList.toggle('phone',mode!=='desktop');
   scene.classList.toggle('before',mode==='before');
   $('#goto-session').disabled=mode==='before';
 });
 $('#goto-session').onclick=()=>{
   showSample('dev');
   $('#plus').focus({preventScroll:true});
 };
 samples.forEach(b=>b.onclick=()=>showSample(b.dataset.example));
 for(const [id,style,off,on] of [

   ['plain','plain','Показать исходник','Показать карточку'],
   ['bleed','trim','Показать линию реза','Скрыть линию реза']]){
   const b=$('#'+id);
   b.onclick=()=>{
     const active=b.closest('.scene').classList.toggle(style);
     b.setAttribute('aria-pressed',String(active));b.textContent=active?on:off;
   };
 }
 let guests=2, slot=null;
 const times=all('[data-cap]');
 function update(){
   $('#guests').value=guests;
   $('#minus').disabled=guests===1;$('#plus').disabled=guests===6;
   times.forEach(b=>{
     b.disabled=Number(b.dataset.cap)<guests;
     if(b.disabled&&b===slot)slot=null;
     b.setAttribute('aria-pressed',String(slot===b));
   });
   $('#availability').textContent=slot?'Выбрано '+slot.textContent+' · гостей '+guests+'. Это пример без бронирования.':'Доступно сеансов — '+times.filter(b=>!b.disabled).length+'. Выберите время.';
 }
 $('#minus').onclick=()=>{guests--;update()};
 $('#plus').onclick=()=>{guests++;update()};
 times.forEach(b=>b.onclick=()=>{slot=b;update()});
 update();
 if(!reduce.matches&&'IntersectionObserver' in window){
   const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
     if(entry.isIntersecting){entry.target.classList.add('entered');observer.unobserve(entry.target)}
   }),{threshold:.15});
   all('.steps-art,.invitation img,.artboard').forEach(el=>observer.observe(el));
 }
})();
