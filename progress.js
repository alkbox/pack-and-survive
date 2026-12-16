const pk='alkor.pack.home.v1';const prices=Balance.prices;const costs=Balance.costs;let preparing=false;
function fresh(){return {coins:0,xp:0,owned:{},seen:{},history:[],paid:{},supplies:{water:2,med:2,battery:1}}}
let profile=fresh();try{const raw=localStorage.getItem(pk);if(raw)profile=JSON.parse(raw)}catch(e){}
function store(next){try{localStorage.setItem(pk,JSON.stringify(next));profile=next;return true}catch(e){alert('Не удалось сохранить прогресс.');return false}}
function settle(s){const id=s.id||'legacy-'+JSON.stringify(s.log);if(profile.paid[id])return profile.paid[id];const n=JSON.parse(JSON.stringify(profile));const early=s.ending==='Досрочное возвращение';const reward={...Balance.rewards[early?"early":"normal"]};n.coins+=reward.coins;n.xp+=reward.xp;const loot=s.bag.filter(p=>C.get(p.id).loot);for(const p of loot){n.owned[p.id]=(n.owned[p.id]||0)+1;n.seen[p.id]=true}for(const id of Object.keys(costs)){if(placed.some(p=>p.id===id))n.supplies[id]=s.bag.find(p=>p.id===id)?.charges||0}n.history.unshift({ending:s.ending,loot:loot.map(p=>p.id),log:s.log.slice(),reward});n.paid[id]=reward;return store(n)?reward:null}
function drawHome(view='hub'){
 const h=$('home');h.replaceChildren();h.dataset.view=view;
 function add(tag,t='',parent=h,cls=''){const e=document.createElement(tag);e.textContent=t;if(cls)e.className=cls;parent.append(e);return e}
 function button(t,fn,parent=h,disabled=false,cls=''){const b=add('button',t,parent,cls);b.type='button';b.onclick=fn;b.disabled=disabled;return b}
 function icon(id,parent){const img=add('img','',parent,'home-icon');img.src='assets/ui/'+id+'.png';img.alt='';img.draggable=false;return img}
 function change(fn){const n=JSON.parse(JSON.stringify(profile));fn(n);if(store(n))drawHome(view)}
 function stats(parent){const bar=add('div','',parent,'home-stats');
  for(const [id,label,v] of [['coins','Монеты',profile.coins],['trophy','Опыт',profile.xp],['bag','Поездки',profile.history.length]]){
   const tile=add('div','',bar,'home-stat');icon(id,tile);const desc=add('div','',tile);add('strong',String(v),desc);add('span',label,desc);
  }
 }
 if(view==='hub'){
  const hero=add('div','',h,'home-hero');
  const pic=add('picture','',hero,'home-scene');
  const source=add('source','',pic);source.media='(min-width: 651px)';source.srcset='assets/backgrounds/home_landscape.webp';
  const img=add('img','',pic);img.src='assets/backgrounds/home_portrait.webp';img.alt='Кабинет путешественника с картой и видом на тропический остров';img.fetchPriority='high';
  const head=add('div','',hero,'home-hero-head');add('h1','Дом путешественника',head);stats(head);
  const action=add('div','',hero,'home-action');
  const start=button('Собрать чемодан →',()=>{preparing=true;placed=placed.filter(p=>profile.supplies[p.id]!==0);save();render();drawTrip()},action,false,'home-start');
  start.title='Подготовиться к экспедиции';
  const nav=add('nav','',h,'home-nav');nav.setAttribute('aria-label','Разделы дома');
  for(const [id,label] of [['museum','Музей'],['shop','Магазин'],['journal','Журнал']]){
   const b=button('',()=>{drawHome(id);h.scrollIntoView({block:'start'})},nav,false,'home-nav-button');icon(id,b);add('span',label,b);
  }
  return;
 }
 if(view==='museum'){
  const hero=add('div','',h,'museum-hero'),pic=add('picture','',hero,'museum-scene');
  const source=add('source','',pic);source.media='(min-width: 651px)';source.srcset='assets/backgrounds/museum_landscape.webp';
  const img=add('img','',pic);img.src='assets/backgrounds/museum_portrait.webp';img.alt='Золотой зал музея путешественника с витринами';img.fetchPriority='high';
  const head=add('div','',hero,'museum-hero-head');
  button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},head,false,'museum-back');
  add('h1','Музей путешественника',head);stats(head);
  const discovered=C.loot.filter(i=>profile.seen[i.id]||(profile.owned[i.id]||0)>0).length;
  const collected=C.loot.filter(i=>(profile.owned[i.id]||0)>0).length;
  const gallery=add('section','',h,'museum-gallery');
  const info=add('div','',gallery,'museum-gallery-head');
  add('h2','Таинственный остров',info);
  const progress=add('div','',info,'museum-progress');
  add('span',`Открыто ${discovered}/${C.loot.length}`,progress);
  add('span',`В витрине ${collected}/${C.loot.length}`,progress);
  const meter=add('progress','',info,'museum-meter');meter.max=C.loot.length;meter.value=discovered;meter.setAttribute('aria-label','Открытые экспонаты');
  const grid=add('div','',gallery,'museum-grid');
  const frames={coin:['common','Обычная находка'],ring:['green','Необычная находка'],shell:['green','Необычная находка'],crystal:['purple','Эпическая находка'],odd_compass:['gold','Сюжетная находка'],map:['gold','Сюжетная находка']};
  for(const i of C.loot){
   const count=profile.owned[i.id]||0,known=!!profile.seen[i.id]||count>0;
   const card=add('article','',grid,'museum-card '+(!known?'is-locked':count?'is-owned':'is-archived'));
   const frame=add('div','',card,'museum-case');
   frame.dataset.frame=known?frames[i.id]?.[0]||'common':'common';
   const specimen=add('img','',frame,'museum-specimen');
   specimen.src=known?itemSrc(i.id):'assets/ui/lock.png';specimen.alt='';specimen.draggable=false;
   if(known&&count)add('span','×'+count,frame,'museum-count');
   add('h3',known?i.name:'Неизвестная находка',card);
   add('p',!known?'Не обнаружено':count?frames[i.id]?.[1]||'Находка':'Обнаружено ранее · в архиве',card,'museum-state');
   if(known&&count&&prices[i.id]){
    const price=prices[i.id];
    const sell=button('Продать за '+price,()=>{if((profile.owned[i.id]||0)>0)change(n=>{n.owned[i.id]--;n.seen[i.id]=true;n.coins+=price})},card,false,'museum-sell');
    sell.title='Продать один экземпляр';
   }else if(known&&count)add('p','Не продаётся',card,'museum-note');
  }
  return;
 }
 const bar=add('div','',h,'home-section-header');button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},bar);
 const titles={shop:'Магазин расходников',journal:'Журнал поездок'};
 add('h1',titles[view],bar);stats(h);
 const panel=add('div','',h,'home-section-panel');
 if(view==='shop'){
  for(const [id,cost] of Object.entries(costs)){
   const max=C.get(id).charges,row=add('div','',panel,'home-data-row');
   add('p',`${C.get(id).name}: ${profile.supplies[id]}/${max}`,row);
   button('Пополнить за '+cost,()=>change(n=>{n.coins-=cost;n.supplies[id]=max}),row,profile.coins<cost||profile.supplies[id]>=max);
  }
  if(profile.coins<30&&profile.supplies.water===0)button('Бесплатный базовый запас воды',()=>change(n=>{n.supplies.water=1}),panel);
 }else if(view==='journal'){
  if(!profile.history.length)add('p','Здесь появятся записи после первой экспедиции.',panel);
  for(const t of profile.history){const d=add('details','',panel,'home-data-row');add('summary',t.ending+' · '+t.reward.coins+' монет',d);add('p',t.log.join(' → '),d)}
 }
}
