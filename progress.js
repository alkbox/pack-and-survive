const pk='alkor.pack.home.v1';const prices=Balance.prices;const costs=Balance.costs;let preparing=false,plannedRegion='island',museumRegion='all',museumRarity='all',museumTab='exhibits',shopTab='all';
function fresh(){return {coins:0,xp:0,owned:{},seen:{},delivered:{},collections:{},history:[],paid:{},supplies:{water:2,med:2,battery:1,provisions:0,thermos:0,bandage:0,repair_kit:0},upgrades:{},gear:{},bags:[0],activeBag:0,puzzleHints:{},daily:{count:0,lastDay:null,last:null,reserve:{}},adClaims:{tripCoins:{},shopDays:{}}}}
let profile=fresh();try{const raw=localStorage.getItem(pk);if(raw){const old=JSON.parse(raw);profile={...fresh(),...old,supplies:{...fresh().supplies,...old.supplies},upgrades:{...old.upgrades}}}}catch(e){}
function store(next){try{localStorage.setItem(pk,JSON.stringify(next));const delta=next.coins-profile.coins;const unlocked=typeof GameAudio!=='undefined'&&['city','caves','temple'].some(id=>!Exp.canTravel(id,Exp.storyKnown(profile))&&Exp.canTravel(id,Exp.storyKnown(next)));profile=next;if(typeof GameAudio!=='undefined'&&delta)GameFeel.money(delta,!unlocked);if(unlocked)GameAudio.play('unlock');return true}catch(e){if(typeof GameUI!=='undefined')GameUI.notice('Не удалось сохранить прогресс. Проверь доступ к хранилищу браузера.',{title:'Ошибка сохранения',danger:true});else alert('Не удалось сохранить прогресс.');return false}}
// Upgrades are stored separately so existing profiles and expeditions remain compatible.
function upgradeLevel(data,id){return Number(data.upgrades?.[id]||0)}
function nextUpgrade(data,id){const first=Balance.upgrades[id];if(!first)return null;return [first,...Balance.levels[id]][upgradeLevel(data,id)]||null}
function gearCapacity(data,id){const base=C.get(id)?.charges;const level=upgradeLevel(data,id);return level&&Balance.upgrades[id]?[Balance.upgrades[id],...Balance.levels[id]][level-1]?.capacity??base:base}
function activeBag(){return Balance.bags[profile.activeBag]||Balance.bags[0]}
function gearOwned(id){return !Balance.gear[id]||!!profile.gear?.[id]}
function completedTrips(){return profile.history.filter(t=>!['Досрочное возвращение','Эвакуация','Экспедиция провалена'].includes(t.ending)&&t.reward?.qualified!==false).length}
function gearRequirement(id){const g=Balance.gear[id];if(!g)return null;if(g.trips&&completedTrips()<g.trips)return 'Результативные поездки: '+completedTrips()+'/'+g.trips;if(g.region&&!Exp.canTravel(g.region,Exp.storyKnown(profile)))return 'Открой регион: '+Balance.story.regions[g.region].name;return null}
function purchaseGear(id){const g=Balance.gear[id];if(!g||gearOwned(id)||gearRequirement(id)||profile.coins<g.price)return false;const n=JSON.parse(JSON.stringify(profile));n.coins-=g.price;n.gear[id]=true;return store(n)}
function bagRequirement(i){const b=Balance.bags[i];if(!b)return 'Недоступно';const missing=[];if(completedTrips()<b.trips)missing.push('Поездки: '+completedTrips()+'/'+b.trips);if(i>0&&!profile.bags.includes(i-1))missing.push('Нужен предыдущий чемодан');if(b.region&&!Exp.canTravel(b.region,Exp.storyKnown(profile)))missing.push('Открой '+Balance.story.regions[b.region].name);return missing.join(' · ')}
function purchaseBag(i){const b=Balance.bags[i];if(!b||profile.bags.includes(i)||bagRequirement(i)||profile.coins<b.price)return false;const n=JSON.parse(JSON.stringify(profile));n.coins-=b.price;n.bags.push(i);return store(n)}
function selectBag(i){if(!profile.bags.includes(i)||!Balance.bags[i])return false;const n=JSON.parse(JSON.stringify(profile));n.activeBag=i;if(!store(n))return false;let retained=[];for(const p of placed)if(C.valid(retained,p,activeBag()))retained=C.put(retained,p,activeBag());placed=retained;save();return true}
function gearCharge(data,id){return data.supplies[id]??gearCapacity(data,id)}
function refillPrice(data,id){return costs[id]*Math.max(0,gearCapacity(data,id)-gearCharge(data,id))}
function purchaseSupply(id,units=Infinity){
 if(!Object.hasOwn(costs,id)||(units!==Infinity&&(!Number.isSafeInteger(units)||units<=0)))return false;
 const max=gearCapacity(profile,id),current=gearCharge(profile,id),amount=Math.min(max-current,units),cost=costs[id]*amount;
 if(!Number.isFinite(cost)||amount<=0||profile.coins<cost)return false;
 const n=JSON.parse(JSON.stringify(profile));n.coins-=cost;n.supplies[id]=current+amount;return store(n)
}
function purchaseUpgrade(id){
 const u=nextUpgrade(profile,id);if(!u||!gearOwned(id)||profile.coins<u.price)return false;
 const n=JSON.parse(JSON.stringify(profile));n.upgrades={...n.upgrades,[id]:upgradeLevel(profile,id)+1};n.coins-=u.price;
 if(Object.hasOwn(costs,id))n.supplies[id]=u.capacity;
 return store(n)
}
function emergencyWater(){
 if(profile.coins>=costs.water||gearCharge(profile,'water')!==0)return false;
 const n=JSON.parse(JSON.stringify(profile));n.supplies.water=1;return store(n)
}
function puzzleHintKey(s){return s?.puzzle&&((s.id||('legacy-'+s.seed))+'|'+s.puzzle.id)}
function hasPuzzleHint(s){const key=puzzleHintKey(s);return !!key&&!!profile.puzzleHints?.[key]}
function purchasePuzzleHint(s){const key=puzzleHintKey(s);if(!key||s.ending||hasPuzzleHint(s)||profile.coins<Puzzles.hintPrice)return false;const n=JSON.parse(JSON.stringify(profile));n.puzzleHints??={};n.puzzleHints[key]=true;n.coins-=Puzzles.hintPrice;return store(n)}
function tripKey(s){return s.id||'legacy-'+JSON.stringify(s.log)}
function deliveredIds(data){return new Set([...Object.keys(data.delivered||{}).filter(id=>data.delivered[id]),...Object.keys(data.owned||{}).filter(id=>data.owned[id]>0),...(data.history||[]).flatMap(t=>Array.isArray(t.loot)?t.loot:[])])}
function discoveryPreview(s,id){if(s.economyRevision!==Balance.economy.revision)return 0;const delivered=deliveredIds(profile),packed=new Set(s.bag.filter(p=>C.get(p.id)?.loot&&!delivered.has(p.id)).map(p=>p.id));return !delivered.has(id)&&!packed.has(id)&&packed.size<Balance.economy.maxDiscovery?Balance.economy.firstDelivery[s.region]||0:0}
function settle(s){const id=tripKey(s);if(profile.paid[id])return profile.paid[id];const n=JSON.parse(JSON.stringify(profile));const early=s.ending==='Досрочное возвращение';const region=Balance.story.regions[s.region]?s.region:'island';const reward=Exp.reward(s);const wasOpen=Exp.canTravel('city',Exp.storyKnown(profile)),cavesOpen=Exp.canTravel('caves',Exp.storyKnown(profile)),templeOpen=Exp.canTravel('temple',Exp.storyKnown(profile));const loot=s.bag.filter(p=>C.get(p.id).loot);const delivered=deliveredIds(profile);
const novel=[...new Set(loot.map(p=>p.id))].filter(id=>!delivered.has(id));
if(s.economyRevision===Balance.economy.revision&&reward.qualified&&novel.length){reward.discovery=Math.min(novel.length,Balance.economy.maxDiscovery)*Balance.economy.firstDelivery[region];reward.coins+=reward.discovery;reward.newExhibits=novel;}
for(const p of loot)delivered.add(p.id);n.delivered=Object.fromEntries([...delivered].map(id=>[id,true]));n.coins+=reward.coins;n.xp+=reward.xp;for(const id of s.discovered||[])if(C.get(id)?.loot)n.seen[id]=true;for(const p of loot){n.owned[p.id]=Balance.story.unique.includes(p.id)?1:(n.owned[p.id]||0)+1;n.seen[p.id]=true}for(const id of Object.keys(costs)){if(placed.some(p=>p.id===id))n.supplies[id]=s.bag.find(p=>p.id===id)?.charges||0}if(!wasOpen&&Exp.canTravel('city',Exp.storyKnown(n)))reward.unlocked='city';if(!cavesOpen&&Exp.canTravel('caves',Exp.storyKnown(n)))reward.unlocked='caves';if(!profile.owned.astral_core&&n.owned.astral_core)reward.astralCore=true;if(!templeOpen&&Exp.canTravel('temple',Exp.storyKnown(n)))reward.unlocked='temple';if(!profile.owned.star_navigator&&n.owned.star_navigator)reward.starNavigator=true;if(typeof GameCelebration!=='undefined'){const changes=GameCelebration.storyChanges(Exp.storyKnown(profile),Exp.storyKnown(n),Balance.story);if(changes.length)reward.storyProgress=changes}n.history.unshift({tripId:id,region,ending:s.ending,loot:loot.map(p=>p.id),log:s.log.slice(),reward});n.paid[id]=reward;return store(n)?reward:null}
function beginPrep(region){if(!Exp.canTravel(region,Exp.storyKnown(profile)))return false;plannedRegion=region;preparing=true;if(typeof GameAudio!=='undefined')GameAudio.play('open');placed=placed.filter(p=>profile.supplies[p.id]!==0);save();render();drawTrip();return true}
function currentDailyProfile(){try{const raw=localStorage.getItem(pk);if(raw){const old=JSON.parse(raw);return {...fresh(),...old,supplies:{...fresh().supplies,...old.supplies},upgrades:{...old.upgrades}}}}catch(e){}return profile}
function claimCollection(id){
 const current=currentDailyProfile();profile=current;const next=Collections.claim(current,id);
 return !!next&&store(next);
}
function sellExhibit(id,allowLast=false){
 const current=currentDailyProfile();profile=current;const next=Collections.sell(current,id,prices,allowLast);
 return !!next&&store(next);
}
function dailyRates(p){return Object.fromEntries(Daily.supplies.map(id=>[id,gearCapacity(p,id)]))}
function claimDaily(day,video=false){
 const current=currentDailyProfile();profile=current;const next=video?Daily.double(current,day,dailyRates(current)):Daily.claim(current,day,false,dailyRates(current));
 return !!next&&store(next)
}
function redeemDaily(id){const current=currentDailyProfile();profile=current;const next=Daily.redeem(current,id,gearCapacity(current,id));return !!next&&store(next)}
function drawHome(view='hub'){
 const h=$('home');h.replaceChildren();h.dataset.view=view;if(typeof GuideUI!=='undefined')GuideUI.home(h,view);if(typeof GameAudio!=='undefined'){GameAudio.scene('home');GameAudio.ambient?.('room');GameFeel.screen(h,'home:'+view)}
 function add(tag,t='',parent=h,cls=''){const e=document.createElement(tag);e.textContent=t;if(cls)e.className=cls;parent.append(e);return e}
 function button(t,fn,parent=h,disabled=false,cls=''){const b=add('button',t,parent,cls);b.type='button';b.onclick=fn;b.disabled=disabled;if(t==='← Дом')b.dataset.guide='back';return b}
 function icon(id,parent){const img=add('img','',parent,'home-icon');img.src=['coins','trophy','lock'].includes(id)?'assets/ui/hud/'+id+'.webp':'assets/ui/'+id+'.png';img.alt='';img.draggable=false;return img}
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
  if(typeof sceneAtmosphere==='function')sceneAtmosphere(hero,'dust');
  const head=add('div','',hero,'home-hero-head');add('h1','Дом путешественника',head);stats(head);
  const action=add('div','',hero,'home-action');
  const bagMeta=add('div','',action,'home-bag-meta');icon('bag',bagMeta);add('p',activeBag().name+' · '+activeBag().w*activeBag().h+' клеток',bagMeta,'bag-current');
  const start=button('Собрать чемодан →',()=>beginPrep('island'),action,false,'home-start');
  start.title='Подготовиться к экспедиции';start.dataset.guide='start';
  const nav=add('nav','',h,'home-nav');nav.setAttribute('aria-label','Разделы дома');
  for(const [id,label] of [['museum','Музей'],['shop','Магазин'],['journal','Журнал']]){
   const b=button('',()=>{if(id==='museum'&&Collections.summary(profile).ready)museumTab='collections';drawHome(id);h.scrollIntoView({block:'start'})},nav,false,'home-nav-button');icon(id,b);add('span',label,b);b.dataset.guide=id;
   if(id==='museum'){const count=Collections.summary(profile).ready;if(count)add('small','Наград: '+count,b,'museum-nav-ready')}
  }
  const daily=Daily.status(profile,RewardAds.dayKey());
  const entry=add('section','',h,'daily-entry');
  const art=icon('coins',entry);art.className='daily-entry-icon';
  const desc=add('div','',entry,'daily-entry-copy');
  add('h2','Ежедневные награды',desc);
  add('p',daily.available?'День '+(daily.index+1)+' · '+daily.base+' монет ждут тебя':daily.canDouble&&RewardAds.available()?'Награда получена · доступно удвоение':daily.back?'Проверь дату устройства':'Сегодня награда получена',desc);
  button(daily.available?'Получить':'Календарь',()=>{drawHome('daily');h.scrollIntoView({block:'start'})},entry,false,'daily-entry-button');
  const panel=add('section','',h,'story-panel');
  const known=Exp.storyKnown(profile),open=Exp.canTravel('city',known);
  add('h2','Экспедиции',panel);
  const city=add('article','',panel,'region-card'+(open?'':' region-locked'));const image=add('img','',city);image.loading='lazy';image.decoding='async';image.src='assets/backgrounds/lost_city.webp?v=020a24ux';image.alt='Руины Затерянного города';
  const copy=add('div','',city,'region-copy');add('h3','Глава II · Затерянный город',copy);add('p',open?'Путь открыт · сложнее маршрут, ценнее награда':'Собери древнюю печать: '+Balance.story.shards.filter(id=>known.includes(id)).length+'/3',copy);
  button(open?'Собрать чемодан →':'Посмотреть осколки',()=>{if(open)beginPrep('city');else{museumTab='exhibits';drawHome('museum')}},copy,false,'home-start');
  const caveOpen=Exp.canTravel('caves',known),mapCount=Balance.story.mapFragments.filter(id=>known.includes(id)).length;
  const cave=add('article','',panel,'region-card'+(caveOpen?'':' region-locked'));const caveArt=add('img','',cave);caveArt.loading='lazy';caveArt.decoding='async';caveArt.src='assets/backgrounds/crystal_caves.webp';caveArt.alt='Кристальные пещеры';
  const caveCopy=add('div','',cave,'region-copy');add('h3','Глава III · Кристальные пещеры',caveCopy);
  add('p',caveOpen?'Путь открыт · переходы на 35% дороже по энергии':open?'Собери карту города: '+mapCount+'/4':'Сначала открой Затерянный город',caveCopy);
  button(caveOpen?'Собрать чемодан →':'Посмотреть карту',()=>{if(caveOpen)beginPrep('caves');else{museumTab='exhibits';drawHome('museum')}},caveCopy,false,'home-start');
  const templeOpen=Exp.canTravel('temple',known),temple=add('article','',panel,'region-card'+(templeOpen?'':' region-locked')),templeArt=add('img','',temple);templeArt.loading='lazy';templeArt.decoding='async';templeArt.src='assets/backgrounds/star_temple.webp';templeArt.alt='Храм звёзд под ночным небом';const templeCopy=add('div','',temple,'region-copy');add('h3','Глава IV · Храм звёзд',templeCopy);add('p',templeOpen?'Путь открыт · переходы на 50% дороже по энергии':'Привези Астральное ядро из Кристальных пещер',templeCopy);button(templeOpen?'Собрать чемодан →':'Посмотреть артефакт',()=>{if(templeOpen)beginPrep('temple');else{museumTab='exhibits';drawHome('museum')}},templeCopy,false,'home-start');
  return;
 }
 if(view==='daily'){
  profile=currentDailyProfile();
  const bar=add('div','',h,'home-section-header');button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},bar);
  add('h1','Ежедневные награды',bar);stats(h);
  const day=RewardAds.dayKey(),state=Daily.status(profile,day),panel=add('section','',h,'daily-panel');
  add('h2','Календарь путешественника',panel);add('p','Заходи каждый день. Пропуски не обнуляют прогресс.',panel,'daily-intro');
  const calendar=add('div','',panel,'daily-calendar');
  Daily.rewards.forEach((value,i)=>{
   const completed=i<state.completed,active=i===state.index&&!state.today&&!state.back;
   const cell=add('article','',calendar,'daily-day'+(i===6?' daily-final':'')+(completed?' daily-done':'')+(active?' daily-active':''));
   add('span','День '+(i+1),cell,'daily-day-label');
   icon('coins',cell);add('strong',String(value),cell,'daily-amount');
   if(i===6)add('small','+ случайный расходник',cell);
   add('span',completed?'✓ Получено':active?'Доступно':'Позже',cell,'daily-day-state');
  });
  const box=add('section','',panel,'daily-claim');const feedback=add('p','',box,'reward-status');feedback.setAttribute('role','status');
  function refresh(msg){if(h.dataset.view!=='daily')return;drawHome('daily');const target=h.querySelector('.reward-status');if(target)target.textContent=msg}
  if(state.back){add('p','Дата устройства раньше последней награды. Проверь настройки даты.',box);return}
  if(state.today){
   const rec=state.receipt;add('h3','Сегодня получено: '+rec.coins+' монет',box);
   if(rec.supply)add('p','Бонус дня 7: '+C.get(rec.supply).name+' +1'+(rec.reserved?' · в запасе, забери в магазине':''),box);
   if(rec.doubled)add('p','Награда удвоена. Следующая доступна завтра.',box);
   else add('p','Следующая награда завтра.',box);
  }else{
   add('h3','Сегодня: '+state.base+' монет',box);
   if(state.index===6)add('p','И один случайный расходник. Если запас полный, бонус останется в резерве.',box);
   const get=button('Получить '+state.base+' монет',()=>{if(claimDaily(day))refresh('Награда получена.');else refresh('Награда уже получена или недоступна.')},box,false,'daily-primary');
  }
  if(RewardAds.available()&&(state.available||state.canDouble)){
   const ad=button((RewardAds.isTest()?'Тест · ':'')+(state.today?'Удвоить: +'+state.base+' монет':'Получить '+state.base*2+' монет за видео'),async()=>{
    if(ad.disabled)return;ad.disabled=true;
    const result=await RewardAds.request('daily_coins:'+day,()=>claimDaily(day,true));
    refresh(RewardAds.messages[result]);
   },box,RewardAds.busy(),'reward-button');
  }else if(!state.today||state.canDouble)add('small','Удвоение станет доступно при подключении рекламного сервиса.',box);
  const reserved=Daily.supplies.reduce((sum,id)=>sum+(state.reserve[id]||0),0);
  if(reserved){add('p','В резерве: '+reserved+' расходников.',box);button('Забрать в магазине →',()=>drawHome('shop'),box,false,'daily-entry-button')}
  return;
 }
 if(view==='museum'){
  const hero=add('div','',h,'museum-hero'),pic=add('picture','',hero,'museum-scene');
  const source=add('source','',pic);source.media='(min-width: 651px)';source.srcset='assets/backgrounds/museum_landscape.webp';
  const img=add('img','',pic);img.src='assets/backgrounds/museum_portrait.webp';img.alt='Золотой зал музея путешественника с витринами';img.fetchPriority='high';
  if(typeof sceneAtmosphere==='function')sceneAtmosphere(hero,'dust');
  const head=add('div','',hero,'museum-hero-head');
  button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},head,false,'museum-back');
  add('h1','Музей путешественника',head);stats(head);
  const discovered=C.loot.filter(i=>profile.seen[i.id]||(profile.owned[i.id]||0)>0).length;
  const collected=C.loot.filter(i=>(profile.owned[i.id]||0)>0).length;
  const gallery=add('section','',h,'museum-gallery');
  const info=add('div','',gallery,'museum-gallery-head');
  add('h2','Коллекция находок',info);
  const progress=add('div','',info,'museum-progress');
  add('span',`Открыто ${discovered}/${C.loot.length}`,progress);
  add('span',`В витрине ${collected}/${C.loot.length}`,progress);
  const meter=add('progress','',info,'museum-meter');meter.max=C.loot.length;meter.value=discovered;meter.setAttribute('aria-label','Открытые экспонаты');
  const summary=Collections.summary(profile),tabs=add('nav','',gallery,'museum-tabs');tabs.setAttribute('aria-label','Разделы музея');
  for(const [id,title] of [['exhibits','Экспонаты'],['collections','Коллекции · '+summary.claimed+'/'+summary.total+(summary.ready?' · '+summary.ready+' нагр.':'')]]){
   const b=button(title,()=>{museumTab=id;drawHome('museum')},tabs,false,'museum-tab'+(museumTab===id?' active':''));b.setAttribute('aria-pressed',String(museumTab===id));
  }
  if(museumTab==='collections'){
   add('p','Привези все предметы из набора и получи награду. После получения один экземпляр каждого предмета закрепляется в музее; лишние можно продавать.',gallery,'collection-intro');
   const feedback=add('p','',gallery,'collection-feedback');feedback.setAttribute('role','status');
   const sets=add('div','',gallery,'collection-grid');
   for(const d of Collections.definitions){
    const st=Collections.status(profile,d.id),card=add('article','',sets,'collection-card'+(st.claimed?' claimed':st.ready?' ready':''));
    const top=add('div','',card,'collection-card-head');const title=add('div','',top);
    add('h3',d.name,title);add('small',d.region+' · '+d.hint,title);
    add('strong',st.owned.length+'/'+st.total,top,'collection-progress');
    const bar=add('progress','',card,'museum-meter');bar.max=st.total;bar.value=st.owned.length;bar.setAttribute('aria-label',d.name+' — собранные предметы');
    const items=add('div','',card,'collection-items');items.style.setProperty('--count',String(st.total));
    for(const id of d.items){
     const have=st.owned.includes(id),slot=add('div','',items,'collection-slot'+(have?' has-item':' missing-item'));
     const art=add('img','',slot);art.loading='lazy';art.decoding='async';art.src=itemSrc(id);art.alt='';art.draggable=false;
     add('span',C.get(id).name,slot);
     add('small',have?'✓ В музее':profile.seen[id]?'Найди снова':'Не найден',slot,'collection-slot-state');
    }
    const footer=add('div','',card,'collection-footer'),reward=add('div','',footer,'collection-reward');
    icon('coins',reward);add('strong',String(d.coins),reward);add('small','+'+d.xp+' опыта',reward);
    const b=button(st.claimed?'✓ Награда получена':st.ready?'Забрать награду':'Собери весь набор',()=>{
     const success=claimCollection(d.id);drawHome('museum');const target=$('home').querySelector('.collection-feedback');if(target)target.textContent=success?'Награда получена: +'+d.coins+' монет и '+d.xp+' опыта.':'Награда уже получена или набор неполный.';
    },footer,!st.ready,'collection-claim');
    if(st.claimed)add('p','Экспонаты закреплены. Дубликаты можно продать.',card,'collection-locked-note');
   }
   return;
  }
  const story=add('section','',gallery,'story-panel');const known=Exp.storyKnown(profile),open=Exp.canTravel('city',known);
  add('h2','Древняя печать',story);add('p',open?'Печать восстановлена! Открыт Затерянный город.':'Привези домой три разных осколка, чтобы открыть Затерянный город.',story);
  const track=add('progress','',story,'museum-meter');track.max=3;track.value=Balance.story.shards.filter(id=>known.includes(id)).length;track.setAttribute('aria-label','Осколки печати');add('p',Balance.story.shards.filter(id=>known.includes(id)).length+'/3 осколка',story);
  const slots=add('div','',story,'story-shards');
  for(const [index,id] of Balance.story.shards.entries()){
   const got=known.includes(id),slot=add('div','',slots,'story-shard'+(got?' has-shard':''));
   const art=add('img','',slot);art.loading='lazy';art.decoding='async';art.src=got?itemSrc(id):'assets/ui/hud/lock.webp';art.alt='';
   add('strong',C.get(id).name.split(': ')[1],slot);add('small',got?'Привезён':Balance.story.clues[index],slot);
  }
  if(open){const art=add('img','',story,'story-seal');art.loading='lazy';art.decoding='async';art.src=itemSrc('seal_complete');art.alt='Восстановленная печать';button('В Затерянный город →',()=>beginPrep('city'),story,false,'home-start')}
  const mapPanel=add('section','',gallery,'story-panel'),mapOpen=Exp.canTravel('caves',known),mapCount=Balance.story.mapFragments.filter(id=>known.includes(id)).length;
  add('h2','Древняя карта подземелий',mapPanel);
  add('p',mapOpen?'Карта восстановлена! Открыты Кристальные пещеры.':open?'Найди четыре части карты в городе и привези их домой.':'Открой Затерянный город, чтобы начать поиски карты.',mapPanel);
  const mapMeter=add('progress','',mapPanel,'museum-meter');mapMeter.max=4;mapMeter.value=mapCount;mapMeter.setAttribute('aria-label','Части карты');
  add('p',mapCount+'/4 части карты',mapPanel);const fragments=add('div','',mapPanel,'story-shards map-fragments');
  for(const [index,id] of Balance.story.mapFragments.entries()){
   const got=known.includes(id),slot=add('div','',fragments,'story-shard'+(got?' has-shard':''));const art=add('img','',slot);art.loading='lazy';art.decoding='async';art.src=got?itemSrc(id):'assets/ui/hud/lock.webp';art.alt='';
   add('strong',C.get(id).name.split(': ')[1],slot);add('small',got?'Привезён':Balance.story.mapClues[index],slot);
  }
  if(mapOpen){const art=add('img','',mapPanel,'story-seal');art.loading='lazy';art.decoding='async';art.src=itemSrc('map_complete');art.alt='Собранная карта';button('В Кристальные пещеры →',()=>beginPrep('caves'),mapPanel,false,'home-start')}
  if(mapOpen){const core=add('section','',gallery,'story-panel');add('h2','Астральный механизм',core);const got=known.includes('astral_core');add('p',got?'Астральное ядро найдено. Странный компас указал путь к Храму звёзд.':'Найди зал механизма в пещерах. Зажги девять кристаллов и привези ядро домой.',core);if(got){const img=add('img','',core,'story-seal');img.src=itemSrc('astral_core');img.alt='Астральное ядро';if(Exp.canTravel('temple',known))button('В Храм звёзд →',()=>beginPrep('temple'),core,false,'home-start')}}
  if(Exp.canTravel('temple',known)){const temple=add('section','',gallery,'story-panel');add('h2','Небесный навигатор',temple);const got=known.includes('star_navigator');add('p',got?'Навигатор показал неизвестное созвездие. Компас ожил. История продолжится.':'Восстанови порядок созвездий в центральном святилище и привези навигатор домой.',temple);if(got){const art=add('img','',temple,'story-seal');art.loading='lazy';art.decoding='async';art.src=itemSrc('star_navigator');art.alt='Звёздный навигатор'}}
  const filters=add('div','',gallery,'museum-filters');
  function filterRow(label,values,current,set){
   const row=add('div','',filters,'museum-filter-row');add('span',label,row);
   const options=add('div','',row,'museum-filter-options');
   for(const [id,title] of values){const b=button(title,()=>{set(id);drawHome('museum')},options,false,'museum-filter'+(current===id?' active':''));b.setAttribute('aria-pressed',String(current===id))}
  }
  filterRow('Регион',[['all','Все'],['island','Остров'],['city','Город'],['caves','Пещеры'],['temple','Храм']],museumRegion,id=>museumRegion=id);
  filterRow('Редкость',[['all','Все'],...Object.entries(LootCatalog.rarity).map(([id,r])=>[id,r.label])],museumRarity,id=>museumRarity=id);
  const visible=C.loot.filter(i=>!Balance.story.unique.includes(i.id)&&(museumRegion==='all'||[museumRegion,'both'].includes(LootCatalog.region(i.id)))&&(museumRarity==='all'||LootCatalog.tier(i.id)===museumRarity));
  add('p','Экспонатов: '+visible.length,filters,'museum-filter-count');
  const grid=add('div','',gallery,'museum-grid');
  for(const i of visible){
   const frameInfo=LootCatalog.info(i.id);
   const count=profile.owned[i.id]||0,known=!!profile.seen[i.id]||count>0;
   const card=add('article','',grid,'museum-card '+(!known?'is-locked':count?'is-owned':'is-archived'));
   const frame=add('div','',card,'museum-case');
   frame.dataset.frame=known?frameInfo[0]:'common';
   const specimen=add('img','',frame,'museum-specimen');
   specimen.loading='lazy';specimen.decoding='async';specimen.src=known?itemSrc(i.id):'assets/ui/hud/lock.webp';specimen.alt='';specimen.draggable=false;
   if(known&&count)add('span','×'+count,frame,'museum-count');
   add('h3',known?i.name:'Неизвестная находка',card);
   add('p',!known?'Не обнаружено':count?frameInfo[1]:'Обнаружено · не в витрине',card,'museum-state');
   if(known&&Balance.lootInfo[i.id])add('p',Balance.lootInfo[i.id][2],card,'museum-note');
   if(known&&count&&prices[i.id]){
    const sale=Collections.saleInfo(profile,i.id,prices),set=Collections.byId[sale.setId];
    if(set)add('p',sale.reserved?'Закреплён в коллекции «'+set.name+'»':'Коллекция: '+set.name,card,'museum-note');
    const sell=button(sale.allowed?'Продать за '+sale.amount:'В коллекции',()=>{
     const last=Collections.saleInfo(currentDailyProfile(),i.id,prices).last;
     const sellNow=()=>{if(sellExhibit(i.id,last))drawHome('museum')};
     if(last){const message='Это последний экземпляр. Продажа отдалит завершение коллекции.';if(typeof GameUI!=='undefined')GameUI.ask(message,sellNow,{title:'Продать экспонат?',accept:'Продать',danger:true});else if(confirm(message+' Продать?'))sellNow()}else sellNow();
    },card,!sale.allowed,'museum-sell');
    sell.title=sale.allowed?'Продать один экземпляр':'Один экземпляр закреплён в музее';
   }else if(known&&count){add('p','Не продаётся',card,'museum-note');const set=Collections.byId[Collections.byItem[i.id]];if(set)add('p','Коллекция: '+set.name,card,'museum-note')}
  }
  return;
 }
 if(view==='shop'){
  const hero=add('div','',h,'museum-hero shop-hero'),pic=add('picture','',hero,'museum-scene');
  const source=add('source','',pic);source.media='(min-width: 651px)';source.srcset='assets/backgrounds/shop_landscape.webp';
  const img=add('img','',pic);img.src='assets/backgrounds/shop_portrait.webp';img.alt='Лавка с походным снаряжением и глобусом';img.fetchPriority='high';
  if(typeof sceneAtmosphere==='function')sceneAtmosphere(hero,'dust');
  const head=add('div','',hero,'museum-hero-head');
  button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},head,false,'museum-back');
  add('h1','Лавка путешественника',head);stats(head);
  const panel=add('section','',h,'shop-panel');
  const shopTabs=add('nav','',panel,'museum-tabs shop-tabs');shopTabs.setAttribute('aria-label','Разделы лавки');
  for(const [id,title] of [['all','Все'],['supplies','Расходники'],['upgrades','Улучшения'],['gear','Снаряжение'],['bags','Чемоданы']]){
   const b=button(title,()=>{shopTab=id;drawHome('shop')},shopTabs,false,'museum-tab'+(shopTab===id?' active':''));b.setAttribute('aria-pressed',String(shopTab===id))
  }
  const section=id=>{const el=add('section','',panel,'shop-section');el.hidden=shopTab!=='all'&&shopTab!==id;return el};
  const status=add('p','',panel,'shop-status');status.setAttribute('role','status');
  const suppliesSection=section('supplies'),upgradesSection=section('upgrades'),gearSection=section('gear'),bagsSection=section('bags');
  function refresh(message,purchased=false){drawHome('shop');const feedback=$('home').querySelector('.shop-status');if(feedback)feedback.textContent=message;if(purchased&&typeof GameCelebration!=='undefined')GameCelebration.purchase(message)}
  function product(id,title,info,price,disabled,fn,notice,upgrade=false){
   const card=add('article','',grid,'shop-card'+(upgrade?' shop-upgrade':''));
   const frame=add('div','',card,'shop-product-art');
   const art=add('img','',frame);art.loading='lazy';art.decoding='async';art.src=id==='bag'?'assets/ui/bag.png':itemSrc(id);art.alt='';art.draggable=false;
   const body=add('div','',card,'shop-product-copy');add('h3',title,body);add('p',info,body,'shop-product-info');
   if(notice)add('p',notice,body,'shop-product-notice');
   const action=button('',fn,card,disabled,'shop-buy');
   if(price!==null){icon('coins',action);add('span',(upgrade?'Купить за ':'Пополнить за ')+price,action)}
   else add('span',upgrade?'Улучшено':'Запас полон',action);
   return body;
  }
  if(typeof Daily!=='undefined'){
   const reserve=Daily.read(profile).reserve;
   if(Daily.supplies.some(id=>(reserve[id]||0)>0)){
    const gifts=add('section','',suppliesSection,'reward-card');
    add('h3','Резерв ежедневных наград',gifts);add('p','Бесплатные порции расходников. Забери их, когда освободится место в запасе.',gifts);
    for(const id of Daily.supplies)if(reserve[id]>0){
     const full=gearCharge(profile,id)>=gearCapacity(profile,id);
     button(C.get(id).name+' · '+reserve[id]+(full?' (запас полон)':' · забрать +1'),()=>{if(redeemDaily(id))refresh('Расходник получен.')},gifts,full,'reward-button')
    }
   }
  }
  add('h2','Расходники',suppliesSection);add('p','Платишь только за недостающие заряды.',suppliesSection,'shop-intro');
  let grid=add('div','',suppliesSection,'shop-grid');
  for(const id of Object.keys(costs)){
   const cost=refillPrice(profile,id),max=gearCapacity(profile,id),current=gearCharge(profile,id),full=current>=max;
   const body=product(id,C.get(id).name,`Запас: ${current}/${max}`,cost,full||profile.coins<cost,()=>{if(purchaseSupply(id))refresh(C.get(id).name+': запас пополнен.',true)},full?'Запас полон':profile.coins<cost?(profile.coins>=costs[id]?'Не хватает на полный запас':'Недостаточно монет'):'');
   add('p',Balance.supplyInfo[id]+' · '+C.get(id).w+'×'+C.get(id).h,body,'shop-product-info');const m=add('progress','',body,'shop-stock-meter');m.max=max;m.value=current;m.setAttribute('aria-label','Текущий запас');
   if(max-current>1)button('Пополнить +1 за '+costs[id],()=>{if(purchaseSupply(id,1))refresh(C.get(id).name+': +1 заряд.',true)},body,profile.coins<costs[id],'shop-single-charge');
  }
  if(profile.coins<costs.water&&gearCharge(profile,'water')===0)button('Бесплатный базовый запас воды',()=>{if(emergencyWater())refresh('Получена одна порция воды.')},suppliesSection,false,'shop-free');
  if(typeof RewardAds!=='undefined'&&RewardAds.available()){
   const box=add('section','',suppliesSection,'reward-card');
   add('h3',RewardAds.isTest()?'Тест видео: пополнение запаса':'Бесплатное пополнение',box);
   const desc=add('p','Полный запас одного расходника за подтверждённый просмотр, один раз в день.',box);
   const day=RewardAds.dayKey();
   if(RewardAds.shopClaimed(profile,day))add('p','Сегодня награда уже получена.',box,'reward-status');
   else{
    const eligible=['water','med','battery'].filter(id=>gearCharge(profile,id)<gearCapacity(profile,id));
    if(!eligible.length)add('p','Все запасы полны. Предложение появится, когда потратишь расходники.',box,'reward-status');
    else for(const id of eligible){
     const b=button('Пополнить: '+C.get(id).name,async()=>{
      if(b.disabled)return;b.disabled=true;
      const result=await RewardAds.request('shop_supply:'+id,()=>{
       const n=RewardAds.grantSupply(profile,id,gearCapacity(profile,id),RewardAds.dayKey());return !!n&&store(n)
      });
      if($('home').dataset.view==='shop')refresh(RewardAds.messages[result]);
     },box,false,'reward-button');icon('video',b);
    }
   }
  }
  add('h2','Постоянные улучшения',upgradesSection);
  add('p','Больше зарядов в том же объёме чемодана. Каждый уровень покупается последовательно.',upgradesSection,'shop-intro');
  grid=add('div','',upgradesSection,'shop-grid');
  for(const [id,base] of Object.entries(Balance.upgrades)){
   const u=nextUpgrade(profile,id),lvl=upgradeLevel(profile,id),max=1+Balance.levels[id].length;
   product(id,base.name,'Уровень '+(lvl+1)+'/'+(max+1)+' · '+gearCapacity(profile,id)+' зарядов'+(u?' → '+u.capacity:''),u?.price??null,!u||!gearOwned(id)||profile.coins<u.price,()=>{if(purchaseUpgrade(id))refresh(base.name+': улучшение куплено.',true)},!u?'Максимальный уровень':!gearOwned(id)?'Сначала купи инструмент':profile.coins<u.price?'Недостаточно монет':'Новый запас при выходе',true);
  }
  add('h2','Новое снаряжение',gearSection);grid=add('div','',gearSection,'shop-grid');
  for(const [id,g] of Object.entries(Balance.gear)){
   const bought=gearOwned(id),i=C.get(id),requirement=gearRequirement(id);
   product(id,i.name,i.w+'×'+i.h+' · '+g.description,bought?null:g.price,bought||!!requirement||profile.coins<g.price,()=>{if(purchaseGear(id))refresh(i.name+' доступен на складе.',true)},bought?'На складе':requirement|| (profile.coins<g.price?'Недостаточно монет':'Доступно для покупки'),true);
  }
  add('h2','Чемоданы',bagsSection);add('p','Больше места — редкая привилегия. Требуются результативные поездки, предыдущий чемодан и, для старших моделей, открытие новой главы.',bagsSection,'shop-intro');grid=add('div','',bagsSection,'shop-grid');
  for(const [i,b] of Balance.bags.entries()){
   const bought=profile.bags.includes(i),active=profile.activeBag===i,requirement=bagRequirement(i),locked=!!requirement;
   const card=add('article','',grid,'shop-card shop-upgrade');
   const frame=add('div','',card,'shop-product-art');icon('bag',frame);
   const body=add('div','',card,'shop-product-copy');add('h3',b.name,body);add('p',b.w+'×'+b.h+' · '+b.w*b.h+' клеток',body,'shop-product-info');
   add('p',bought?(active?'Используется':'В коллекции'):requirement||'Требования выполнены',body,'shop-product-notice');
   button(bought?(active?'Выбран':'Выбрать'):'Купить за '+b.price,()=>{if(bought){if(selectBag(i))refresh('Чемодан выбран. Не поместившиеся вещи возвращены на склад.')}else if(purchaseBag(i))refresh('Чемодан куплен. Его можно выбрать.',true)},card,active||(!bought&&(locked||profile.coins<b.price)),'shop-buy');
  }
  return;
 }
 const bar=add('div','',h,'home-section-header');button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},bar);
 const titles={journal:'Журнал поездок'};
 add('h1',titles[view],bar);stats(h);
 const panel=add('div','',h,'home-section-panel');
 if(view==='journal'){
  if(!profile.history.length)add('p','Здесь появятся записи после первой экспедиции.',panel);
  for(const t of profile.history){const d=add('details','',panel,'home-data-row');add('summary',t.ending+' · '+(t.reward.coins+(t.adBonus||0))+' монет',d);add('p',t.log.join(' → '),d);if(t.adBonus)add('p','Бонус за видео: +'+t.adBonus+' монет',d)}
 }
}
