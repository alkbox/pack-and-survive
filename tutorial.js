(function(root){
'use strict';
const key='alkor.pack.guide.v1';
const initial=()=>({version:1,status:'active',rotated:false,departed:false,returned:false,packed:false});
function normalize(v){if(v?.version!==1||!['active','done','skipped'].includes(v.status))return null;return {...initial(),status:v.status,rotated:v.rotated===true,departed:v.departed===true,returned:v.returned===true,packed:v.packed===true}}
function read(storage,profile,trip){try{const old=normalize(JSON.parse(storage.getItem(key)));if(old)return old}catch(_){}return {...initial(),status:profile?.history?.length||Object.keys(profile?.paid||{}).length||trip?'skipped':'active'}}
function reduce(s,event){if(event==='restart')return initial();if(s.status!=='active')return s;if(event==='skip'||event==='done')return {...s,status:event==='skip'?'skipped':'done'};if(['rotated','departed','returned','packed'].includes(event))return s[event]?s:{...s,[event]:true};return s}
function step(s,c){
 if(!s||s.status!=='active')return null;
 const make=(n,title,body,target,action='Показать')=>({n,title,body,target,action});
 if(c.screen==='home'){
  if(c.view==='museum'&&s.returned)return make(6,'Музей путешественника','Здесь хранятся привезённые артефакты. Собирай коллекции, получай награды, а дубликаты продавай. Сюжетные находки открывают новые земли.',null,'Завершить обучение');
  if(s.returned){if(c.view!=='hub')return make(6,'Загляни в музей','Сначала вернись домой, затем открой музей. Здесь начинается твоя коллекция.','back');return make(6,'Твои открытия ждут','Открой музей. Привезённые находки остаются там; монеты можно потратить на снаряжение и расходники.','museum')}
  if(c.view==='regions')return make(1,'Выбери Таинственный остров','Начни с первой локации.','region:island','Показать');
  if(c.view!=='hub')return make(1,'Начни экспедицию','Вернись домой, чтобы собрать чемодан.','back');
  return make(1,'Первое путешествие','В путь! Собери чемодан. Снаряжение поможет преодолеть препятствия, а свободные клетки понадобятся для сокровищ.','start');
 }
 if(c.screen==='prep'){
  const items=c.placed||[],selected=c.selected,packed=items.some(p=>p.id===selected);
  if(!items.length&&!selected)return make(2,'Выбери инструмент','Нажми на лопату на складе. Она поможет откопать сокровище у корабля.','stock:shovel');
  if(!items.length&&selected&&!s.rotated)return make(2,'Попробуй поворот','Поверни выбранный предмет на 90°. Его форма изменится, как в настоящем чемодане.','rotate');
  if(selected&&!packed)return make(2,'Уложи предмет','Нажми любую подсвеченную клетку или перетащи вещь. Предмет сам займёт подходящее положение.','cell');
  if(items.length<2)return make(2,'Возьми ещё одну вещь','Вода восстанавливает энергию, а фонарик открывает тёмные проходы. Возьми одну из них, оставив место для находок.',items.some(p=>p.id==='water')||!c.available?.includes('water')?'stock:torch':'stock:water');
  return make(3,'Оставь место для находок','Не заполняй чемодан до краёв: артефакты занимают клетки. Когда готов — отправляйся на остров.','depart');
 }
 if(c.screen==='trip'){
  if(c.ending)return make(5,'Экспедиция завершена',c.ending==='Экспедиция провалена'?'Часть добычи потеряна. Снаряжение и сюжетные находки сохранены. Вернись домой и подготовься к следующей поездке.':['Досрочное возвращение','Эвакуация'].includes(c.ending)?'Упакованные находки сохранены, но награда за маршрут не начислена.':'Монеты и опыт начисляются за исследование и привезённые вещи. Теперь вернись домой.','return');
  if(c.puzzle)return make(4,'Древний тайник','Реши загадку, чтобы получить сюжетную находку. Можно пробовать сколько угодно раз или продолжить путь без неё.','puzzle');
  if(c.pending)return make(4,'Ты нашёл сокровище!',c.pick?'Выбери свободные клетки в чемодане. Если не хватает места, поверни предмет или оставь ненужное снаряжение.':'Нажми «Упаковать находку», затем выбери свободную клетку. Только помещённый в чемодан предмет вернётся домой.',c.pick?'loot-cell':'pack');
  if(c.exhausted)return make(3,'Энергия исчерпана','Восстанови силы или эвакуируйся с упакованными находками.',c.water?'use:water':null);
  if(c.node==='I01')return make(3,'Выбери маршрут','На каждом переходе расходуется энергия. Попробуй путь к кораблю — там можно найти сокровище.','choice:1');
  if(c.node==='I06')return make(3,'Снаряжение меняет выбор',c.shovel?'С лопатой можно откопать сундук, потратив меньше энергии.':'Без лопаты придётся потратить больше энергии. Можно выкопать сундук руками.','choice:'+(c.shovel?0:1));
  if(!c.packed&&c.energy<75&&c.water)return make(3,'Восстанови силы','Вода из чемодана возвращает энергию. Нажми, чтобы использовать один заряд.','use:water');
  if(c.packed)return make(5,'Найди обратный путь','Сокровище в чемодане! Можно продолжить исследование или выбрать безопасное возвращение. Следи за запасом энергии.',c.returnChoice!=null?'choice:'+c.returnChoice:null);
  return make(3,'Исследуй остров','Выбирай путь по запасу энергии и снаряжению. Недоступные действия требуют конкретный предмет. Ищи находки и путь домой.',null);
 }
 return null
}
root.TutorialCore={initial,normalize,read,reduce,step,key};
if(typeof window==='undefined'||typeof document==='undefined')return;
let storage;try{storage=window.localStorage}catch(_){storage={getItem:()=>null,setItem:()=>{}}}
let state=null,current=null,context=null;
function persist(next){state=next;try{storage.setItem(key,JSON.stringify(state))}catch(_){}}
function mark(event){if(!state)return;const next=reduce(state,event);if(next!==state)persist(next)}
function clear(){document.querySelectorAll('.guide-target').forEach(e=>e.classList.remove('guide-target'));document.querySelectorAll('.guide-panel').forEach(e=>e.remove())}
function targetFor(name,container){
 if(!name)return null;
 if(name.startsWith('stock:'))return container.querySelector('[data-item="'+name.slice(6)+'"]')||container.querySelector('#stock button');
 if(name==='cell'||name==='loot-cell')return container.querySelector('[data-guide-cell="true"]')||container.querySelector('.board');
 return container.querySelector('[data-guide="'+name+'"]')||document.getElementById(name)
}
function render(container,c){
 if(!state)return;current=container;context=c;clear();const info=step(state,c);if(!info)return;
 const panel=document.createElement('aside');panel.className='guide-panel';panel.setAttribute('aria-label','Обучение');panel.setAttribute('role','region');
 const top=document.createElement('div');top.className='guide-top';const counter=document.createElement('span');counter.textContent='Первые шаги · '+info.n+'/6';top.append(counter);const skip=document.createElement('button');skip.type='button';skip.className='guide-skip';skip.textContent='Пропустить';skip.onclick=()=>{mark('skip');clear()};top.append(skip);panel.append(top);
 const heading=document.createElement('h2');heading.textContent=info.title;panel.append(heading);const body=document.createElement('p');body.textContent=info.body;panel.append(body);
 if(info.target||info.action==='Завершить обучение'){const button=document.createElement('button');button.type='button';button.className='guide-action';button.textContent=info.action;button.onclick=()=>{if(!info.target){mark('done');clear();return}const target=targetFor(info.target,container);if(target&&!target.disabled){target.scrollIntoView({block:'center',behavior:'auto'});target.classList.add('guide-target');if(target.tagName==='BUTTON')target.focus({preventScroll:true})}};panel.append(button)}
 container.prepend(panel);
 requestAnimationFrame(()=>{if(!panel.isConnected)return;const target=targetFor(info.target,container);if(target&&!target.disabled)target.classList.add('guide-target')})
}
root.GuideUI={
 init(profile,trip){if(state)return;persist(read(storage,profile,trip))},
 mark,
 home(container,view){render(container,{screen:'home',view})},
 prep(container,placed,selected,available){render(container,{screen:'prep',placed,selected,available})},
 trip(container,s,pick,C,Exp){const choices=Exp.nodes[s.node]?.[2]||[];const returnChoice=Exp.exhausted(s)?-1:choices.findIndex(a=>['I09','I10','C06','V07','T07'].includes(a[1])&&(!a[4]||Exp.has(s,a[4]))&&!Exp.choiceBlocked(s,choices.indexOf(a))&&s.energy>=Exp.choiceCost(s,choices.indexOf(a)));render(container,{screen:'trip',node:s.node,pending:s.pending,puzzle:!!s.puzzle,ending:s.ending,pick,shovel:Exp.has(s,'shovel'),water:Exp.has(s,'water'),energy:s.energy,exhausted:Exp.exhausted(s),packed:s.bag.some(p=>C.get(p.id)?.loot),returnChoice:returnChoice<0?null:returnChoice})},
 restart(){mark('restart');if(context&&current?.isConnected)render(current,context)},
 get:()=>state&&({...state})
};
})(typeof module==='object'?module.exports:window);
