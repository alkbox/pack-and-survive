const pk='alkor.pack.home.v1';const prices=Balance.prices;const costs=Balance.costs;let extrasTab='bag',previewStyle=null,preparing=false,plannedRegion='island',plannedSpecial=null,museumRegion='all',museumRarity='all',museumStatus='all',museumTab='exhibits',shopTab='all',journalFilter='all',journalLimit=12;
function fresh(){return {coins:0,xp:0,owned:{},seen:{},delivered:{},collections:{},history:[],paid:{},supplies:{water:2,med:2,battery:1,provisions:0,thermos:0,bandage:0,repair_kit:0},upgrades:{},gear:{},bags:[0],activeBag:0,puzzleHints:{},daily:{count:0,lastDay:null,last:null,reserve:{}},adClaims:{tripCoins:{},shopDays:{}}}}
function validateProfile(raw){return SaveCore.profile(raw,fresh(),Balance,Core)}
let profile=fresh();try{if(typeof SaveManager!=='undefined')profile=SaveManager.read(pk,validateProfile)||profile;else{const raw=localStorage.getItem(pk);if(raw){const old=JSON.parse(raw);profile={...fresh(),...old,supplies:{...fresh().supplies,...old.supplies},upgrades:{...old.upgrades}}}}}catch(e){}
function saveProblem(key){return typeof SaveManager!=='undefined'&&SaveManager.status(key)==='conflict'?'Прогресс изменился в другой вкладке. Перезагрузи игру, чтобы продолжить.':'Не удалось сохранить прогресс. Проверь доступ к хранилищу браузера.'}
function store(next){
 const previous=profile;
 try{if(typeof SaveManager!=='undefined'){if(!SaveManager.write(pk,next,validateProfile))throw Error('save')}else localStorage.setItem(pk,JSON.stringify(next))}
 catch(e){if(typeof GameUI!=='undefined')GameUI.notice(saveProblem(pk),{title:'Ошибка сохранения',danger:true});else alert('Не удалось сохранить прогресс.');return false}
 // A successful write is final. A cosmetic effect must never invalidate it.
 profile=next;
 try{if(typeof GameAudio!=='undefined'){const delta=next.coins-previous.coins;const unlocked=['city','caves','temple'].some(id=>!Exp.canTravel(id,Exp.storyKnown(previous))&&Exp.canTravel(id,Exp.storyKnown(next)));if(delta&&typeof GameFeel!=='undefined')GameFeel.money(delta,!unlocked);if(unlocked)GameAudio.play('unlock')}}
 catch(e){console.warn('ALKOR: reward feedback unavailable',e)}
 return true
}
// Upgrades are stored separately so existing profiles and expeditions remain compatible.
function upgradeLevel(data,id){return Number(data.upgrades?.[id]||0)}
function nextUpgrade(data,id){const first=Balance.upgrades[id];if(!first)return null;return [first,...Balance.levels[id]][upgradeLevel(data,id)]||null}
function gearCapacity(data,id){const base=C.get(id)?.charges;const level=upgradeLevel(data,id);return level&&Balance.upgrades[id]?[Balance.upgrades[id],...Balance.levels[id]][level-1]?.capacity??base:base}
function activeBag(){return Balance.bags[profile.activeBag]||Balance.bags[0]}
function gearOwned(id){return !Balance.gear[id]||!!profile.gear?.[id]}
function qualifyingTrip(t){return !['Досрочное возвращение','Эвакуация','Экспедиция провалена'].includes(t.ending)&&t.reward?.qualified!==false}
function completedTrips(){return profile.history.filter(qualifyingTrip).length}
function tripCoins(t){return (Number.isFinite(t.reward?.coins)?t.reward.coins:0)+(Number.isFinite(t.adBonus)?t.adBonus:0)}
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
function discoveryPreview(s,id){const rules=Exp.discoveryRules(s);if(!rules)return 0;const delivered=deliveredIds(profile),packed=new Set(s.bag.filter(p=>C.get(p.id)?.loot&&!delivered.has(p.id)).map(p=>p.id));return !delivered.has(id)&&!packed.has(id)&&packed.size<rules.maxDiscovery?rules.firstDelivery[s.region]||0:0}
function settle(s){const id=tripKey(s);if(typeof SaveManager!=='undefined')profile=currentDailyProfile();if(Object.hasOwn(profile.paid,id))return profile.paid[id];const n=JSON.parse(JSON.stringify(profile));const early=s.ending==='Досрочное возвращение';const region=Balance.story.regions[s.region]?s.region:'island';const reward=Exp.reward(s);const wasOpen=Exp.canTravel('city',Exp.storyKnown(profile)),cavesOpen=Exp.canTravel('caves',Exp.storyKnown(profile)),templeOpen=Exp.canTravel('temple',Exp.storyKnown(profile));const loot=s.bag.filter(p=>C.get(p.id).loot);const delivered=deliveredIds(profile);
const novel=[...new Set(loot.map(p=>p.id))].filter(id=>!delivered.has(id));
// Presentation metadata is committed with the original receipt, including early extraction.
reward.firstDelivered=novel;
const rules=Exp.discoveryRules(s);if(rules&&reward.qualified&&novel.length){reward.discovery=Math.min(novel.length,rules.maxDiscovery)*rules.firstDelivery[region];reward.coins+=reward.discovery;reward.newExhibits=novel;}
if(s.economyPolicy===Balance.economy.policy&&reward.qualified)reward.adCoins=reward.coins-(reward.discovery||0);
for(const p of loot)delivered.add(p.id);n.delivered=Object.fromEntries([...delivered].map(id=>[id,true]));n.coins+=reward.coins;n.xp+=reward.xp;for(const id of s.discovered||[])if(C.get(id)?.loot)n.seen[id]=true;for(const p of loot){n.owned[p.id]=Balance.story.unique.includes(p.id)?1:(n.owned[p.id]||0)+1;n.seen[p.id]=true}for(const id of Object.keys(costs)){if((s.departureSupplies||placed.map(p=>p.id)).includes(id))n.supplies[id]=s.bag.find(p=>p.id===id)?.charges||0}if(!wasOpen&&Exp.canTravel('city',Exp.storyKnown(n)))reward.unlocked='city';if(!cavesOpen&&Exp.canTravel('caves',Exp.storyKnown(n)))reward.unlocked='caves';if(!profile.owned.astral_core&&n.owned.astral_core)reward.astralCore=true;if(!templeOpen&&Exp.canTravel('temple',Exp.storyKnown(n)))reward.unlocked='temple';if(!profile.owned.star_navigator&&n.owned.star_navigator)reward.starNavigator=true;if(typeof GameCelebration!=='undefined'){const changes=GameCelebration.storyChanges(Exp.storyKnown(profile),Exp.storyKnown(n),Balance.story);if(changes.length)reward.storyProgress=changes}if(typeof StoryArc!=='undefined'){const clues=StoryArc.gained(profile,n);if(clues.length)reward.mystery=clues;if(!StoryArc.state(profile).complete&&StoryArc.state(n).complete)reward.storyFinale=true;}if(typeof Extras!=='undefined')Extras.consume(n,s);n.history.unshift({tripId:id,region,...(s.special?{specialDay:s.special.day,specialCondition:s.special.condition}:{}),completedDay:typeof Extras!=='undefined'?Extras.day():null,exploredCount:s.explored?.length||0,finalHp:s.hp,finalEnergy:s.energy,ending:s.ending,loot:loot.map(p=>p.id),log:s.log.slice(),reward});if(typeof Achievements!=='undefined'){const titles=Achievements.newlyReady(profile,n);if(titles.length)reward.achievements=titles;}n.paid[id]=reward;return store(n)?reward:null}
function specialOffer(){return typeof SpecialExpedition==='undefined'?null:SpecialExpedition.offer(profile,RewardAds.dayKey(),Object.keys(Balance.story.regions).filter(r=>Exp.canTravel(r,Exp.storyKnown(profile))),completedTrips())}
function beginPrep(region,special=null){if(!Exp.canTravel(region,Exp.storyKnown(profile)))return false;if(special&&(!SpecialExpedition.same(special,specialOffer())||special.region!==region))return false;plannedSpecial=special;plannedRegion=region;preparing=true;if(typeof GameAudio!=='undefined')GameAudio.play('open');placed=placed.filter(p=>profile.supplies[p.id]!==0);save();render();drawTrip();return true}
function currentDailyProfile(){try{if(typeof SaveManager!=='undefined')return SaveManager.read(pk,validateProfile)||profile;const raw=localStorage.getItem(pk);if(raw){const old=JSON.parse(raw);return {...fresh(),...old,supplies:{...fresh().supplies,...old.supplies},upgrades:{...old.upgrades}}}}catch(e){}return profile}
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
 const h=$('home');h.replaceChildren();h.dataset.view=view;if(typeof Extras!=='undefined'){h.dataset.homeSkin=Extras.style(profile,'home');h.dataset.museumSkin=Extras.style(profile,'museum')}if(typeof GuideUI!=='undefined')GuideUI.home(h,view);if(typeof GameAudio!=='undefined'){GameAudio.scene('home');GameAudio.ambient?.('room');GameFeel.screen(h,'home:'+view)}
 function add(tag,t='',parent=h,cls=''){const e=document.createElement(tag);e.textContent=t;if(cls)e.className=cls;parent.append(e);return e}
 function button(t,fn,parent=h,disabled=false,cls=''){const b=add('button',t==='← Дом'?'Дом':t,parent,cls);b.type='button';b.onclick=fn;b.disabled=disabled;if(t==='← Дом'||t==='← Назад')b.dataset.guide='back';if(t==='← Дом')b.dataset.homeReturn='true';return b}
 function icon(id,parent){const img=add('img','',parent,'home-icon');img.src=['coins','trophy','lock'].includes(id)?'assets/ui/hud/'+id+'.webp':'assets/ui/'+id+'.png';img.alt='';img.draggable=false;return img}
 function change(fn){const n=JSON.parse(JSON.stringify(profile));fn(n);if(store(n))drawHome(view)}
 function bg(img,src,thumb=false){if(typeof photoSrc==='function')photoSrc(img,src,thumb);else img.src=src}
 function wideSource(source,src){source.sizes='(max-width: 1200px) 100vw, 1200px';source.srcset=typeof backgroundSet==='function'?backgroundSet(src,false)||src:src}
 function skinScene(kind,orientation){const chosen=typeof Extras!=='undefined'?Extras.cosmeticArt(kind,Extras.style(profile,kind)):null;return chosen||'assets/backgrounds/'+kind+'_'+orientation+'.webp'}
 function styleAction(d,parent,state){
  const owned=!!state.owned[d.id],active=state.active[d.kind]===d.id;
  const refresh=()=>drawHome(h.dataset.view);
  if(owned){button(active?'Используется':'Применить',()=>{const n=Extras.select(profile,d.kind,d.id);if(n&&store(n))refresh()},parent,active,'shop-buy');return}
  button('Купить · '+d.price,()=>{const buy=()=>{const n=Extras.purchase(profile,d.id);if(n&&store(n))refresh()};if(typeof GameUI!=='undefined')GameUI.ask('Потратить '+d.price+' монет на «'+d.name+'»?',buy,{title:'Покупка',accept:'Купить'});else buy();},parent,profile.coins<d.price,'shop-buy');
 }
 function stats(parent){const bar=add('div','',parent,'home-stats');
  for(const [id,label,v] of [['coins','Монеты',profile.coins],['trophy','Опыт',profile.xp],['bag','Поездки',profile.history.length]]){
   const tile=add('div','',bar,'home-stat');tile.dataset.stat=id;const medallion=add('div','',tile,'stat-medallion');icon(id,medallion);const desc=add('div','',tile);add('strong',String(v),desc);add('span',label,desc);
  }
 }
 function achievementEntry(parent){
  if(typeof Achievements==='undefined')return;
  const a=Achievements.summary(profile),entry=add('section','',parent,'club-entry achievement-entry');
  const img=add('img','',entry,'home-icon');img.src=a.active?itemSrc(a.active.art):'assets/ui/hud/trophy.webp';img.alt='';
  const desc=add('div','',entry,'club-entry-copy');add('h2','Достижения',desc);
  add('p',a.active?a.active.title:'Титулы: '+a.claimed+'/'+a.total,desc);
  if(a.ready)add('small','Доступно титулов: '+a.ready,desc,'achievement-ready');
  button(a.ready?'Получить титулы':'Открыть',()=>{drawHome('achievements');h.scrollIntoView({block:'start'})},entry,false,'daily-entry-button');
 }
 function nextGoal(parent){
  if(typeof Goals==='undefined')return;
  const g=Goals.next(profile);if(!g)return;
  const card=add('section','',parent,'next-goal');card.dataset.goal=g.id;
  const art=add('div','',card,'next-goal-art');
  if(['bag','museum','trophy'].includes(g.art))icon(g.art,art);else{const img=add('img','',art);img.src=itemSrc(g.art);img.alt='';img.draggable=false}
  const copy=add('div','',card,'next-goal-copy');add('h2','Следующая цель',copy);add('h3',g.title,copy);add('p',g.hint,copy);
  if(g.total){const row=add('div','',copy,'next-goal-progress');const meter=add('progress','',row);meter.max=g.total;meter.value=g.count;meter.setAttribute('aria-label','Следующая цель');add('strong',g.count+'/'+g.total,row)}
  const go=button(g.action==='trip'?'В экспедицию →':g.action==='regions'?'Собрать чемодан →':g.action==='museum'&&g.id==='collection-ready'?'Забрать награду':g.id==='guardian'?'Получить титул':'Открыть',()=>{
   if(g.action==='trip'){if(beginPrep(g.region))$('prep')?.scrollIntoView?.({block:'start'});return}
   if(g.action==='museum')museumTab='collections';
   drawHome(g.action);h.scrollIntoView({block:'start'});
  },card,false,'home-start next-goal-action');go.dataset.goalAction=g.action;
 }
 function mysteryEntry(parent){
  if(typeof StoryArc==='undefined')return;
  const arc=StoryArc.state(profile),entry=add('section','',parent,'club-entry mystery-entry');
  const img=add('img','',entry,'home-icon');img.src=itemSrc('odd_compass');img.alt='';
  const desc=add('div','',entry,'club-entry-copy');add('h2','Тайна компаса',desc);
  add('p',arc.complete?'Тайна раскрыта':(arc.next.title+' · '+arc.count+'/'+arc.total),desc);
  button('Открыть досье',()=>{drawHome('mystery');h.scrollIntoView({block:'start'})},entry,false,'daily-entry-button');
 }
 // One directory is shared by the home screen and the expedition picker.
 function regionCards(parent,title,compact=false){
  const rare=specialOffer();
  if(rare){
   const config=SpecialExpedition.conditions[rare.condition],region=SpecialExpedition.regions[rare.region],card=add('section','',parent,'special-offer'+(rare.used?' special-used':''));
   const art=add('img','',card,'special-scene');art.src=region.art;art.alt='';art.loading='lazy';
   const copy=add('div','',card,'special-copy');add('small','Особая экспедиция',copy,'special-kicker');
   add('h2',Balance.story.regions[rare.region].name,copy);add('p',config.title+' · '+config.text,copy);
   const item=add('div','',copy,'special-prize'),image=add('img','',item);image.src=itemSrc(region.loot);image.alt='';add('span',C.get(region.loot).name,item);
   add('small',rare.used?'Попытка сегодня использована':'Одна попытка в день · две точки до тайника',copy,'special-note');
   if(!rare.used)button('Принять вызов',()=>{if(beginPrep(rare.region,rare))$('prep')?.scrollIntoView?.({block:'start'});else drawHome(view)},copy,false,'home-start');
  }
  const panel=add('section','',parent,'story-panel region-directory'+(compact?' region-picker':''));
  if(title)add('h2',title,panel);
  const known=Exp.storyKnown(profile),cityOpen=Exp.canTravel('city',known);
  const regions=[
   ['island','Глава I · Таинственный остров','assets/scenes/beach.webp','Таинственный остров','Путь открыт · первая экспедиция','','',''],
   ['city','Глава II · Затерянный город','assets/backgrounds/lost_city.webp?v=020a24ux','Руины Затерянного города','Путь открыт · сложнее маршрут, ценнее награда','Собери древнюю печать: '+Balance.story.shards.filter(id=>known.includes(id)).length+'/3','Посмотреть осколки','seal'],
   ['caves','Глава III · Кристальные пещеры','assets/backgrounds/crystal_caves.webp','Кристальные пещеры','Путь открыт · переходы на 35% дороже по энергии',cityOpen?'Собери карту города: '+Balance.story.mapFragments.filter(id=>known.includes(id)).length+'/4':'Сначала открой Затерянный город','Посмотреть карту','map'],
   ['temple','Глава IV · Храм звёзд','assets/backgrounds/star_temple.webp','Храм звёзд под ночным небом','Путь открыт · переходы на 50% дороже по энергии','Привези Астральное ядро из Кристальных пещер','Посмотреть артефакт','core']
  ];
  for(const [id,name,src,alt,openText,lockedText,lockedAction,story] of regions){
   const open=Exp.canTravel(id,known),card=add('article','',panel,'region-card'+(open?'':' region-locked'));card.dataset.region=id;
   const image=add('img','',card);image.loading=compact&&id==='island'?'eager':'lazy';image.decoding='async';bg(image,src);image.alt=alt;
   const copy=add('div','',card,'region-copy');add('h3',name,copy);add('p',open?openText:lockedText,copy);
   const action=button(open?'Собрать чемодан →':lockedAction,()=>{
    if(open){if(beginPrep(id))$('prep')?.scrollIntoView?.({block:'start',behavior:'auto'});}
    else{museumTab='story';drawHome('museum');h.querySelector('[data-story="'+story+'"]')?.scrollIntoView({block:'start'});}
   },copy,false,'home-start');action.dataset.guide='region:'+id;
  }
 }
 if(view==='regions'){
  const head=add('header','',h,'region-picker-head');
  button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start',behavior:'auto'})},head,false,'museum-back');
  add('h1','Выбери локацию',head);
  regionCards(h,'',true);return;
 }
 if(view==='hub'){
  const hero=add('div','',h,'home-hero');
  const pic=add('picture','',hero,'home-scene');
  const source=add('source','',pic);source.media='(min-width: 651px)';wideSource(source,skinScene('home','landscape'));
  const img=add('img','',pic);bg(img,skinScene('home','portrait'));img.alt=typeof Extras!=='undefined'&&Extras.style(profile,'home')?Extras.byId[Extras.read(profile).active.home].name:'Кабинет путешественника с картой и видом на тропический остров';img.fetchPriority='high';
  if(typeof sceneAtmosphere==='function')sceneAtmosphere(hero,'dust');
  const head=add('div','',hero,'home-hero-head');add('h1','Дом путешественника',head);stats(head);
  const action=add('div','',hero,'home-action');
  const bagMeta=add('div','',action,'home-bag-meta');icon('bag',bagMeta);add('p',activeBag().name+' · '+activeBag().w*activeBag().h+' клеток',bagMeta,'bag-current');
  const start=button('Собрать чемодан →',()=>{drawHome('regions');h.scrollIntoView({block:'start',behavior:'auto'})},action,false,'home-start');
  start.title='Выбери локацию';start.dataset.guide='start';
  const nav=add('nav','',h,'home-nav');nav.setAttribute('aria-label','Разделы дома');
  for(const [id,label] of [['museum','Музей'],['shop','Магазин'],['journal','Журнал']]){
   const b=button('',()=>{if(id==='museum'&&Collections.summary(profile).ready)museumTab='collections';drawHome(id);h.scrollIntoView({block:'start'})},nav,false,'home-nav-button');icon(id,b);add('span',label,b);b.dataset.guide=id;
   if(id==='museum'){const count=Collections.summary(profile).ready;if(count)add('small','Наград: '+count,b,'museum-nav-ready')}
  }
  nextGoal(h);
  mysteryEntry(h);
  achievementEntry(h);
  if(typeof Extras!=='undefined'){
   const mission=Extras.mission(profile),box=add('section','',h,'club-entry');icon('journal',box);
   const desc=add('div','',box,'club-entry-copy');add('h2','Клуб исследователей',desc);add('p',mission.claimed?'Сегодняшнее задание выполнено':mission.name+' · '+mission.count+'/'+mission.target,desc);
   button(mission.ready?'Забрать награду':'Открыть',()=>{drawHome('club');h.scrollIntoView({block:'start'})},box,false,'daily-entry-button');
   const curios=Extras.catalog.filter(d=>d.kind==='curio'&&Extras.read(profile).owned[d.id]);if(curios.length){const shelf=add('section','',h,'club-shelf');add('h3','Личные трофеи',shelf);for(const d of curios){const badge=add('div','',shelf,'club-souvenir');const img=add('img','',badge);img.src=itemSrc(d.value);img.alt=d.name;add('small',d.name,badge)}}
  }
  if(typeof Mastery!=='undefined'&&Mastery.unlocked(profile)){
   const a=Mastery.atlas(profile),w=Mastery.weekly(profile,Extras.day()),entry=add('section','',h,'club-entry mastery-entry');icon('trophy',entry);
   const desc=add('div','',entry,'club-entry-copy');add('h2','Атлас исследователя',desc);add('p',a.count===a.total?'Мастер всех регионов': 'Медали: '+a.count+'/'+a.total,desc);
   button(w?.ready?'Забрать награду':'Открыть',()=>{drawHome('mastery');h.scrollIntoView({block:'start'})},entry,false,'daily-entry-button');
  }
  const daily=Daily.status(profile,RewardAds.dayKey());
  const entry=add('section','',h,'daily-entry');
  const art=icon('coins',entry);art.className='daily-entry-icon';
  const desc=add('div','',entry,'daily-entry-copy');
  add('h2','Ежедневные награды',desc);
  add('p',daily.available?'День '+(daily.index+1)+' · '+daily.base+' монет ждут тебя':daily.canDouble&&RewardAds.available()?'Награда получена · доступно удвоение':daily.back?'Проверь дату устройства':'Сегодня награда получена',desc);
  if(daily.today&&!daily.back)add('small','Завтра: '+Daily.rewards[daily.count%Daily.rewards.length]+' монет',desc,'daily-tomorrow');
  button(daily.available?'Получить':'Календарь',()=>{drawHome('daily');h.scrollIntoView({block:'start'})},entry,false,'daily-entry-button');
  regionCards(h,'Экспедиции');
  return;
 }
 if(view==='mystery'&&typeof StoryArc!=='undefined'){
  const arc=StoryArc.state(profile),head=add('header','',h,'mystery-header');
  button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},head,false,'museum-back');
  add('h1','Тайна компаса',head);
  const intro=add('div','',head,'mystery-intro');const emblem=add('img','',intro);emblem.src=itemSrc('odd_compass');emblem.alt='';
  const text=add('div','',intro);add('h2',arc.complete?'Тайна раскрыта':'Досье путешественника',text);
  add('p',arc.complete?StoryArc.finale:'Доставляй улики домой, чтобы разгадать назначение компаса.',text);
  const meter=add('progress','',text,'mystery-meter');meter.max=arc.total;meter.value=arc.count;meter.setAttribute('aria-label','Улики');add('strong',arc.count+'/'+arc.total,text);
  if(arc.complete){
   const tour=StoryArc.grandTour(profile),panel=add('section','',h,'grand-tour');
   const art=add('div','',panel,'grand-tour-scene'),img=add('img','',art);bg(img,'assets/backgrounds/star_temple.webp');img.alt='';img.loading='lazy';
   const body=add('div','',panel,'grand-tour-copy');add('h2','Большое путешествие',body);add('p',StoryArc.tourRule,body);
   const meter=add('progress','',body);meter.max=tour.total;meter.value=tour.count;meter.setAttribute('aria-label','Большое путешествие');add('strong',tour.count+'/'+tour.total,body);
   const grid=add('div','',body,'grand-tour-grid');
   for(const r of tour.rows){
    const row=add('div','',grid,'grand-tour-region');row.dataset.tourRegion=r.region;row.dataset.done=String(r.done);
    icon(r.done?'trophy':'bag',row);add('strong',Balance.story.regions[r.region].name,row);
    if(r.done)add('span','✓ Испытание пройдено',row);else if(Exp.canTravel(r.region,Exp.storyKnown(profile)))button('В экспедицию →',()=>{if(beginPrep(r.region))$('prep')?.scrollIntoView?.({block:'start'})},row,false,'home-start');
   }
   if(tour.complete){add('h3','Хранитель четырёх земель',body);button(profile.achievements?.claimed?.guardian?'Открыть достижения':'Получить титул',()=>{drawHome('achievements');h.scrollIntoView({block:'start'})},body,false,'home-start')}
  }
  const list=add('section','',h,'mystery-list');
  for(const d of arc.rows){
   const active=d.id===arc.next?.id,card=add('article','',list,'mystery-clue'+(d.done?' mystery-found':active?' mystery-active':' mystery-locked'));
   const art=add('div','',card,'mystery-art'),img=add('img','',art);img.src=d.done||active?itemSrc(d.art):'assets/ui/hud/lock.webp';img.alt='';img.loading='lazy';
   const copy=add('div','',card,'mystery-copy');
   add('small',d.done?'Улика подтверждена':active?'Следующая цель':'Нужна новая улика',copy,'mystery-state');
   add('h2',d.title,copy);
   if(d.done)add('p',d.reveal,copy);
   else if(active){add('p',d.hint,copy);if(d.total>1)add('strong',d.count+'/'+d.total,copy,'mystery-count');
    const known=Exp.storyKnown(profile);
    if(Exp.canTravel(d.region,known))button('Отправиться за уликой',()=>{if(beginPrep(d.region))$('prep')?.scrollIntoView?.({block:'start'})},copy,false,'home-start');
    if(d.museum)button('Посмотреть находки',()=>{museumTab='story';drawHome('museum');h.querySelector('[data-story="'+d.museum+'"]')?.scrollIntoView({block:'start'})},copy,false,'mystery-secondary');
   }else if(d.count)add('p',d.count+'/'+d.total,copy);
  }
  return;
 }
 if(view==='achievements'&&typeof Achievements!=='undefined'){
  profile=currentDailyProfile();const a=Achievements.summary(profile);
  const head=add('header','',h,'achievement-header');button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},head,false,'museum-back');
  add('h1','Достижения',head);
  const info=add('div','',head,'achievement-overview');icon('trophy',info);const count=add('div','',info);
  add('strong','Титулы: '+a.claimed+'/'+a.total,count);const meter=add('progress','',count);meter.max=a.total;meter.value=a.claimed;meter.setAttribute('aria-label','Полученные титулы');
  add('p',a.active?a.active.title:'Выбери титул после получения.',count);
  const grid=add('section','',h,'achievement-grid');
  function act(id,claim){const current=currentDailyProfile(),next=claim?Achievements.claim(current,id):Achievements.equip(current,id);if(next&&store(next)){const scroll=window.scrollY;drawHome('achievements');window.scrollTo?.(0,scroll)}}
  const cards=[...a.list].sort((x,y)=>Number(y.ready)-Number(x.ready)||Number(y.active)-Number(x.active)||Number(x.claimed)-Number(y.claimed));
  for(const d of cards){
   const card=add('article','',grid,'achievement-card'+(d.ready?' achievement-claimable':d.claimed?' achievement-earned':' achievement-locked'));card.dataset.grade=d.grade;
   const crest=add('div','',card,'achievement-crest'),img=add('img','',crest);img.src=itemSrc(d.art);img.alt='';img.loading='lazy';
   const copy=add('div','',card,'achievement-copy');add('small',d.active?'Титул выбран':d.claimed?'Титул получен':d.ready?'Титул доступен':'Титул не открыт',copy,'achievement-state');
   add('h2',d.title,copy);add('p',d.goal,copy);
   const line=add('div','',copy,'achievement-progress');const bar=add('progress','',line);bar.max=d.target;bar.value=d.count;bar.setAttribute('aria-label',d.goal);add('strong',d.count+'/'+d.target,line);
   if(d.ready)button('Получить титул',()=>act(d.id,true),copy,false,'home-start');
   else if(d.active)button('Снять титул',()=>act(null,false),copy,false,'achievement-secondary');
   else if(d.claimed)button('Выбрать титул',()=>act(d.id,false),copy,false,'home-start');
  }
  return;
 }
 if(view==='mastery'&&typeof Mastery!=='undefined'){
  profile=currentDailyProfile();if(!Mastery.unlocked(profile)){drawHome();return;}
  const head=add('header','',h,'journal-hero');button('← Дом',()=>drawHome(),head,false,'museum-back');add('h1','Атлас исследователя',head);stats(head);
  const atlas=Mastery.atlas(profile),w=Mastery.weekly(profile,Extras.day());
  function goals(list,parent){
   for(const g of list){const row=add('div','',parent,'mastery-goal');const line=add('div','',row,'mastery-line');add('span',g.done?'✓ '+g.label:g.label,line);add('strong',g.count+'/'+g.target,line);const bar=add('progress','',row);bar.max=g.target;bar.value=g.count;bar.setAttribute('aria-label',g.label);}
  }
  const week=add('section','',h,'mastery-week');add('h2','Недельная экспедиция',week);
  add('p',w.start+' — '+w.end,week,'mastery-date');add('h3',w.name,week);
  goals(w.goals,week);add('p','180 монет и 150 опыта',week,'mastery-reward');
  button(w.blocked?'Проверь дату устройства':w.claimed?'Награда получена':'Забрать награду',()=>{const current=currentDailyProfile(),next=Mastery.claim(current,Extras.day());if(next&&store(next))drawHome('mastery')},week,!w.ready,'home-start');
  const panel=add('section','',h,'mastery-panel');add('h2','Медали регионов · '+atlas.count+'/'+atlas.total,panel);
  add('p','Безопасное возвращение: находка, не менее 75 здоровья и 10 энергии.',panel,'mastery-hint');
  if(atlas.count===atlas.total){const banner=add('div','',panel,'mastery-champion');icon('trophy',banner);add('strong','Мастер всех регионов',banner)}
  const grid=add('div','',panel,'mastery-grid');
  const scenes={island:'assets/scenes/beach.webp',city:'assets/backgrounds/lost_city.webp',caves:'assets/backgrounds/crystal_caves.webp',temple:'assets/backgrounds/star_temple.webp'};
  for(const a of atlas.cards){const card=add('article','',grid,'mastery-card');card.dataset.medal=a.done?'earned':'pending';
   const picture=add('div','',card,'mastery-scene');const image=add('img','',picture);bg(image,scenes[a.region],true);image.alt='';image.loading='lazy';
   const badge=icon('trophy',picture);badge.className='mastery-medal';add('h3',a.name,card);goals(a.goals,card);
   if(a.done)add('p','✓ Медаль получена',card,'mastery-reward');
   button('В экспедицию →',()=>beginPrep(a.region),card,false,'home-start');
  }
  return;
 }
 if(view==='style-preview'&&typeof Extras!=='undefined'){
  const d=Extras.byId[previewStyle],src=d&&Extras.cosmeticArt(d.kind,d.value);
  if(!src){drawHome('club');return;}
  const head=add('header','',h,'region-picker-head');
  button('← Назад',()=>{drawHome('club');h.querySelector?.('[data-product="'+d.id+'"]')?.scrollIntoView?.({block:'center',behavior:'auto'})},head,false,'museum-back');
  add('h1',d.name,head);
  const panel=add('section','',h,'club-panel style-preview-panel');panel.dataset.kind=d.kind;
  const art=add('img','',panel,'style-preview-art');art.src=src;art.alt=d.name;art.decoding='async';
  add('p',d.description,panel);add('p','Только внешний вид · без влияния на характеристики',panel,'style-preview-note');
  styleAction(d,panel,Extras.read(profile));return;
 }
 if(view==='club'&&typeof Extras!=='undefined'){
  const head=add('header','',h,'journal-hero');button('← Дом',()=>drawHome(),head,false,'museum-back');add('h1','Клуб исследователей',head);stats(head);
  const panel=add('section','',h,'club-panel');
  const state=Extras.read(profile),mission=Extras.mission(profile),goal=add('article','',panel,'club-goal');
  add('h2','Задание дня',goal);add('p',mission.name,goal);
  const progress=add('progress','',goal);progress.max=mission.target;progress.value=mission.count;progress.setAttribute('aria-label','Выполнено '+mission.count+' из '+mission.target);
  add('p',mission.count+'/'+mission.target+' · '+mission.reward+' монет и 60 опыта',goal);
  button(mission.claimed?'Награда получена':'Забрать награду',()=>{const current=currentDailyProfile();const next=Extras.claim(current);if(next&&store(next))drawHome('club')},goal,!mission.ready,'home-start');
  const tabs=add('nav','',panel,'club-tabs');tabs.setAttribute('aria-label','Категории клуба');
  for(const [id,title] of [['bag','Чемоданы'],['museum','Музей'],['home','Кабинет'],['chart','Карты'],['boost','Резервы'],['curio','Трофеи']]){
   const b=button(title,()=>{extrasTab=id;drawHome('club')},tabs,false,'museum-tab'+(extrasTab===id?' active':''));b.setAttribute('aria-pressed',String(extrasTab===id));
  }
  const labels={bag:'Облик чемодана',museum:'Оформление музея',home:'Оформление кабинета',chart:'Карты тайных маршрутов',boost:'Одноразовые резервы',curio:'Личная коллекция'};
  add('h2',labels[extrasTab],panel);
  if(['bag','home','museum'].includes(extrasTab))button('Стандартное оформление',()=>{const n=Extras.select(profile,extrasTab,null);if(n&&store(n))drawHome('club')},panel,!state.active[extrasTab],'museum-filter');
  const grid=add('div','',panel,'club-grid');
  for(const d of Extras.catalog.filter(d=>d.kind===extrasTab)){
   const card=add('article','',grid,'club-card');card.dataset.product=d.id;const owned=!!state.owned[d.id],active=state.active[d.kind]===d.id;
   const picture=add('div','',card,'club-art');picture.dataset.variant=d.value;picture.dataset.kind=d.kind;
   const cosmetic=Extras.cosmeticArt(d.kind,d.value);const art=add('img','',picture);art.loading='lazy';bg(art,cosmetic||(d.kind==='curio'?itemSrc(d.value):'assets/ui/'+d.art),true);art.alt=cosmetic?d.name:'';
   add('h3',d.name,card);add('p',d.description,card);
   const available=d.kind!=='chart'||Exp.canTravel(d.value,Exp.storyKnown(profile));
   if(cosmetic){
    button('Предпросмотр',()=>{previewStyle=d.id;drawHome('style-preview');h.scrollIntoView({block:'start',behavior:'auto'})},card,false,'museum-filter club-preview-button');
    styleAction(d,card,state);
   }
   else if(owned)button(d.kind==='chart'?'Карта открыта':'В коллекции',()=>{},card,true,'shop-buy');
   else if(d.kind==='boost'&&state.boost)button(state.boost===d.id?'В резерве':'Резерв уже приобретён',()=>{},card,true,'shop-buy');
   else button(available?'Купить · '+d.price:'Сначала открой регион',()=>{
    const buy=()=>{const n=Extras.purchase(profile,d.id,r=>Exp.canTravel(r,Exp.storyKnown(profile)));if(n&&store(n))drawHome('club')};
    if(typeof GameUI!=='undefined')GameUI.ask('Потратить '+d.price+' монет на «'+d.name+'»?',buy,{title:'Покупка',accept:'Купить'});else buy();
   },card,!available||profile.coins<d.price,'shop-buy');
  }
  return;
 }
 if(view==='daily'){
  profile=currentDailyProfile();
  const hero=add('header','',h,'daily-hero journal-hero');button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},hero,false,'museum-back');
  add('h1','Ежедневные награды',hero);
  const wallet=add('div','',hero,'daily-wallet');icon('coins',wallet);add('strong',String(profile.coins),wallet);
  const day=RewardAds.dayKey(),state=Daily.status(profile,day),panel=add('section','',h,'daily-panel');
  add('h2','Календарь путешественника',panel);add('p','Заходи каждый день. Пропуски не обнуляют прогресс.',panel,'daily-intro');
  const cycle=add('div','',panel,'daily-cycle');add('strong',state.completed+'/7 получено',cycle);
  const progress=add('progress','',cycle,'museum-meter');progress.max=7;progress.value=state.completed;progress.setAttribute('aria-label','Награды цикла');
  if(state.completed===7)add('small','Цикл завершён. Завтра начнётся новый.',cycle);
  const calendar=add('div','',panel,'daily-calendar');
  Daily.rewards.forEach((value,i)=>{
   const completed=i<state.completed,active=i===state.index&&!state.today&&!state.back,today=state.today&&i===state.index;
   const cell=add('article','',calendar,'daily-day'+(i===6?' daily-final':'')+(completed?' daily-done':'')+(active?' daily-active':''));
   add('span','День '+(i+1),cell,'daily-day-label');
   cell.dataset.dailyIndex=String(i);
   icon('coins',cell);add('strong',String(today&&state.receipt?state.receipt.coins:value),cell,'daily-amount');
   if(i===6){const bonus=add('div','',cell,'daily-bonus');const art=add('img','',bonus);art.src=today&&state.receipt?.supply?itemSrc(state.receipt.supply):'assets/ui/hud/chest.webp';art.alt='';add('small',today&&state.receipt?.supply?C.get(state.receipt.supply).name+' +1':'+ случайный расходник',bonus)}
   add('span',today?(state.receipt?.doubled?'✓ Получено ×2':'✓ Сегодня получено'):completed?'✓ Получено':active?'Забрать сегодня':'Позже',cell,'daily-day-state');
  });
  const box=add('section','',panel,'daily-claim');box.dataset.claimState=state.back?'blocked':state.today?'claimed':'ready';const feedback=add('p','',box,'reward-status');feedback.setAttribute('role','status');
  function refresh(msg,earned=0){if(h.dataset.view!=='daily')return;drawHome('daily');const target=h.querySelector('.reward-status');if(target)target.textContent=msg;if(earned>0&&typeof GameFeedback!=='undefined')GameFeedback.show({title:'Ежедневная награда',icon:'assets/ui/hud/coins.webp',detail:'+'+earned+' монет',tone:'positive'})}
  if(state.back){add('p','Дата устройства раньше последней награды. Проверь настройки даты.',box);return}
  if(state.today){
   const rec=state.receipt;add('h3',rec?'Сегодня получено: '+rec.coins+' монет':'Сегодня награда уже получена',box);
   if(rec?.supply)add('p','Бонус дня 7: '+C.get(rec.supply).name+' +1'+(rec.reserved?' · в запасе, забери в магазине':''),box);
   if(rec?.doubled)add('p','Награда удвоена. Следующая доступна завтра.',box);
   else add('p','Следующая награда завтра.',box);
  }else{
   add('h3','Сегодня: '+state.base+' монет',box);
   if(state.index===6)add('p','И один случайный расходник. Если запас полный, бонус останется в резерве.',box);
   const get=button('Получить '+state.base+' монет',()=>{if(claimDaily(day))refresh('Награда получена.',state.base);else refresh('Награда уже получена или недоступна.')},box,false,'daily-primary');
  }
  if(RewardAds.available()&&(state.available||state.canDouble)){
   const ad=button((RewardAds.isTest()?'Тест · ':'')+(state.today?'Удвоить: +'+state.base+' монет':'Получить '+state.base*2+' монет за видео'),async()=>{
    if(ad.disabled)return;ad.disabled=true;
    let earned=0;
    const result=await RewardAds.request('daily_coins:'+day,()=>{
     const prior=Daily.status(currentDailyProfile(),day);
     if(!claimDaily(day,true))return false;
     const receipt=Daily.status(profile,day).receipt;earned=(receipt?.coins||0)-(prior.receipt?.coins||0);return true
    });
    refresh(RewardAds.messages[result],result==='granted'?earned:0);
   },box,RewardAds.busy(),'reward-button');
  }else if(!state.today||state.canDouble)add('small','Видео сейчас недоступно.',box);
  const reserved=Daily.supplies.reduce((sum,id)=>sum+(state.reserve[id]||0),0);
  if(reserved){const reserve=add('div','',box,'daily-reserve');add('h3','В резерве: '+reserved+' расходников',reserve);for(const id of Daily.supplies)if(state.reserve[id]>0){const tile=add('div','',reserve,'daily-reserve-item');const art=add('img','',tile);art.src=itemSrc(id);art.alt='';add('span',C.get(id).name+' ×'+state.reserve[id],tile)}button('Забрать в магазине →',()=>{shopTab='supplies';drawHome('shop');h.scrollIntoView({block:'start'})},reserve,false,'daily-entry-button')}
  return;
 }
 if(view==='museum'){
  const hero=add('div','',h,'museum-hero'),pic=add('picture','',hero,'museum-scene');
  const source=add('source','',pic);source.media='(min-width: 651px)';wideSource(source,skinScene('museum','landscape'));
  const img=add('img','',pic);bg(img,skinScene('museum','portrait'));img.alt=typeof Extras!=='undefined'&&Extras.style(profile,'museum')?Extras.byId[Extras.read(profile).active.museum].name:'Золотой зал музея путешественника с витринами';img.fetchPriority='high';
  if(typeof sceneAtmosphere==='function')sceneAtmosphere(hero,'dust');
  const head=add('div','',hero,'museum-hero-head');
  button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},head,false,'museum-back');
  add('h1','Музей путешественника',head);stats(head);
  const exhibitList=C.loot.filter(i=>!Balance.story.unique.includes(i.id));
  const isKnown=i=>!!profile.seen[i.id]||(profile.owned[i.id]||0)>0;
  const isOwned=i=>(profile.owned[i.id]||0)>0;
  const discovered=exhibitList.filter(isKnown).length,collected=exhibitList.filter(isOwned).length;
  const allStory=Exp.storyKnown(profile),storyCount=Balance.story.unique.length;
  const gallery=add('section','',h,'museum-gallery');
  const info=add('div','',gallery,'museum-gallery-head');
  add('h2','Коллекция находок',info);
  const meters=add('div','',info,'museum-overview');
  function overview(label,value,total,art){
   const tile=add('div','',meters,'museum-overview-tile');icon(art,tile);
   const detail=add('div','',tile,'museum-overview-copy');add('small',label,detail);add('strong',value+'/'+total,detail);
   const meter=add('progress','',tile,'museum-meter');meter.max=total;meter.value=value;meter.setAttribute('aria-label',label);
  }
  overview('Обнаружено',discovered,exhibitList.length,'journal');
  overview('В витрине',collected,exhibitList.length,'museum');
  const summary=Collections.summary(profile),tabs=add('nav','',gallery,'museum-tabs');tabs.setAttribute('aria-label','Разделы музея');
  for(const [id,title,art] of [['exhibits','Экспонаты','assets/ui/museum.png'],['collections','Коллекции · '+summary.claimed+'/'+summary.total+(summary.ready?' · '+summary.ready+' нагр.':''),'assets/ui/hud/chest.webp'],['story','Сюжет · '+allStory.length+'/'+storyCount,itemSrc('seal_complete')]]){
   const b=button(title,()=>{museumTab=id;drawHome('museum')},tabs,false,'museum-tab museum-category'+(museumTab===id?' active':''));b.setAttribute('aria-pressed',String(museumTab===id));b.dataset.museumTab=id;
   const picture=add('img','',b,'museum-tab-art');picture.src=art;picture.alt='';
  }
  if(museumTab==='collections'){
   add('p','Привези все предметы из набора и получи награду. После получения один экземпляр каждого предмета закрепляется в музее; лишние можно продавать.',gallery,'collection-intro');
   const feedback=add('p','',gallery,'collection-feedback');feedback.setAttribute('role','status');
   const sets=add('div','',gallery,'collection-grid');
   const ordered=Collections.definitions.map(d=>({d,st:Collections.status(profile,d.id)})).sort((a,b)=>Number(b.st.ready)-Number(a.st.ready)||Number(a.st.claimed)-Number(b.st.claimed)||b.st.owned.length/b.st.total-a.st.owned.length/a.st.total);
   for(const {d,st} of ordered){
    const card=add('article','',sets,'collection-card'+(st.claimed?' claimed':st.ready?' ready':''));
    card.dataset.collection=d.id;card.dataset.region=d.region;card.dataset.state=st.claimed?'claimed':st.ready?'ready':'collecting';
    const top=add('div','',card,'collection-card-head');const title=add('div','',top);
    add('h3',d.name,title);add('small',d.region+' · '+d.hint,title);
    const countBox=add('div','',top,'collection-count-block');add('strong',st.owned.length+'/'+st.total,countBox,'collection-progress');
    if(st.ready)add('small','Награда готова',countBox,'collection-ready-label');else if(st.claimed)add('small','Завершено',countBox,'collection-ready-label');
    const bar=add('progress','',card,'museum-meter');bar.max=st.total;bar.value=st.owned.length;bar.setAttribute('aria-label',d.name+' — собранные предметы');
    const items=add('div','',card,'collection-items');items.style.setProperty('--count',String(st.total));items.dataset.total=String(st.total);
    for(const id of d.items){
     const have=st.owned.includes(id),slot=add('div','',items,'collection-slot'+(have?' has-item':' missing-item'));
     const art=add('img','',slot);art.loading='lazy';art.decoding='async';art.src=itemSrc(id);art.alt='';art.draggable=false;
     add('span',C.get(id).name,slot);
     add('small',have?'✓ В музее':profile.seen[id]?'Найди снова':'Не найден',slot,'collection-slot-state');
    }
    const footer=add('div','',card,'collection-footer'),reward=add('div','',footer,'collection-reward');
    icon('coins',reward);add('strong','+'+d.coins,reward);icon('trophy',reward);add('small','+'+d.xp+' опыта',reward);
    const b=button(st.claimed?'✓ Награда получена':st.ready?'Забрать награду':'Собери весь набор',()=>{
     const success=claimCollection(d.id);drawHome('museum');const target=$('home').querySelector('.collection-feedback');if(target)target.textContent=success?'Награда получена: +'+d.coins+' монет и '+d.xp+' опыта.':'Награда уже получена или набор неполный.';if(success&&typeof GameAudio!=='undefined')GameAudio.play('reward');if(success&&typeof GameFeedback!=='undefined')GameFeedback.show({title:'Коллекция собрана',icon:'assets/ui/hud/chest.webp',detail:d.name+' · +'+d.coins+' монет и '+d.xp+' опыта',tone:'positive'});
    },footer,!st.ready,'collection-claim');
    if(st.claimed)add('p','Экспонаты закреплены. Дубликаты можно продать.',card,'collection-locked-note');
   }
   return;
  }
  if(museumTab==='story'){
  const story=add('section','',gallery,'story-panel museum-story-card');story.dataset.story='seal';const known=Exp.storyKnown(profile),open=Exp.canTravel('city',known);
  add('h2','Древняя печать',story);add('p',open?'Печать восстановлена! Открыт Затерянный город.':'Привези домой три разных осколка, чтобы открыть Затерянный город.',story);
  const track=add('progress','',story,'museum-meter');track.max=3;track.value=Balance.story.shards.filter(id=>known.includes(id)).length;track.setAttribute('aria-label','Осколки печати');add('p',Balance.story.shards.filter(id=>known.includes(id)).length+'/3 осколка',story);
  const slots=add('div','',story,'story-shards');
  for(const [index,id] of Balance.story.shards.entries()){
   const got=known.includes(id),slot=add('div','',slots,'story-shard'+(got?' has-shard':''));
   const art=add('img','',slot);art.loading='lazy';art.decoding='async';art.src=got?itemSrc(id):'assets/ui/hud/lock.webp';art.alt='';
   add('strong',C.get(id).name.split(': ')[1],slot);add('small',got?'Привезён':Balance.story.clues[index],slot);
  }
  if(open){const art=add('img','',story,'story-seal');art.loading='lazy';art.decoding='async';art.src=itemSrc('seal_complete');art.alt='Восстановленная печать';button('В Затерянный город →',()=>beginPrep('city'),story,false,'home-start')}
  const mapPanel=add('section','',gallery,'story-panel museum-story-card'),mapOpen=Exp.canTravel('caves',known),mapCount=Balance.story.mapFragments.filter(id=>known.includes(id)).length;
  mapPanel.dataset.story='map';
  add('h2','Древняя карта подземелий',mapPanel);
  add('p',mapOpen?'Карта восстановлена! Открыты Кристальные пещеры.':open?'Найди четыре части карты в городе и привези их домой.':'Открой Затерянный город, чтобы начать поиски карты.',mapPanel);
  const mapMeter=add('progress','',mapPanel,'museum-meter');mapMeter.max=4;mapMeter.value=mapCount;mapMeter.setAttribute('aria-label','Части карты');
  add('p',mapCount+'/4 части карты',mapPanel);const fragments=add('div','',mapPanel,'story-shards map-fragments');
  for(const [index,id] of Balance.story.mapFragments.entries()){
   const got=known.includes(id),slot=add('div','',fragments,'story-shard'+(got?' has-shard':''));const art=add('img','',slot);art.loading='lazy';art.decoding='async';art.src=got?itemSrc(id):'assets/ui/hud/lock.webp';art.alt='';
   add('strong',C.get(id).name.split(': ')[1],slot);add('small',got?'Привезён':Balance.story.mapClues[index],slot);
  }
  if(mapOpen){const art=add('img','',mapPanel,'story-seal');art.loading='lazy';art.decoding='async';art.src=itemSrc('map_complete');art.alt='Собранная карта';button('В Кристальные пещеры →',()=>beginPrep('caves'),mapPanel,false,'home-start')}
  if(mapOpen){const core=add('section','',gallery,'story-panel museum-story-card');core.dataset.story='core';add('h2','Астральный механизм',core);const got=known.includes('astral_core');add('p',got?'Астральное ядро найдено. Странный компас указал путь к Храму звёзд.':'Найди зал механизма в пещерах. Зажги девять кристаллов и привези ядро домой.',core);if(got){const img=add('img','',core,'story-seal');img.src=itemSrc('astral_core');img.alt='Астральное ядро';if(Exp.canTravel('temple',known))button('В Храм звёзд →',()=>beginPrep('temple'),core,false,'home-start')}}
  if(!mapOpen){const lockedCore=add('section','',gallery,'story-panel museum-story-card');lockedCore.dataset.story='core';add('h2','Астральный механизм',lockedCore);add('p','Сначала восстанови карту и открой Кристальные пещеры.',lockedCore);icon('lock',lockedCore)}
  if(Exp.canTravel('temple',known)){const temple=add('section','',gallery,'story-panel museum-story-card');temple.dataset.story='navigator';add('h2','Небесный навигатор',temple);const got=known.includes('star_navigator');add('p',got?'Навигатор показал неизвестное созвездие. Сопоставь улики в досье компаса.':'Восстанови порядок созвездий в центральном святилище и привези навигатор домой.',temple);if(got){const art=add('img','',temple,'story-seal');art.loading='lazy';art.decoding='async';art.src=itemSrc('star_navigator');art.alt='Звёздный навигатор'}}
  return;
  }
  const filters=add('div','',gallery,'museum-filters');
  function filterRow(label,values,current,set){
   const row=add('div','',filters,'museum-filter-row');add('span',label,row);
   const options=add('div','',row,'museum-filter-options');
   for(const [id,title] of values){const b=button(title,()=>{set(id);drawHome('museum')},options,false,'museum-filter'+(current===id?' active':''));b.setAttribute('aria-pressed',String(current===id))}
  }
  filterRow('Регион',[['all','Все'],['island','Остров'],['city','Город'],['caves','Пещеры'],['temple','Храм']],museumRegion,id=>museumRegion=id);
  filterRow('Редкость',[['all','Все'],...Object.entries(LootCatalog.rarity).map(([id,r])=>[id,r.label])],museumRarity,id=>museumRarity=id);
  filterRow('Статус',[['all','Все'],['owned','В витрине'],['missing','Не найдены'],['archived','Нет в витрине']],museumStatus,id=>museumStatus=id);
  const visible=exhibitList.filter(i=>(museumRegion==='all'||[museumRegion,'both'].includes(LootCatalog.region(i.id)))&&(museumRarity==='all'||LootCatalog.tier(i.id)===museumRarity)&&(museumStatus==='all'||(museumStatus==='owned'&&isOwned(i))||(museumStatus==='missing'&&!isKnown(i))||(museumStatus==='archived'&&isKnown(i)&&!isOwned(i))));
  const filterFoot=add('div','',filters,'museum-filter-foot');add('p','Экспонатов: '+visible.length,filterFoot,'museum-filter-count');
  if(museumRegion!=='all'||museumRarity!=='all'||museumStatus!=='all')button('Сбросить',()=>{museumRegion=museumRarity=museumStatus='all';drawHome('museum')},filterFoot,false,'museum-filter-reset');
  if(!visible.length){add('p','Нет экспонатов с такими фильтрами.',gallery,'museum-empty');return}
  const grid=add('div','',gallery,'museum-grid');
  for(const i of visible){
   const frameInfo=LootCatalog.info(i.id);
   const count=profile.owned[i.id]||0,known=!!profile.seen[i.id]||count>0;
   const card=add('article','',grid,'museum-card '+(!known?'is-locked':count?'is-owned':'is-archived'));
   card.dataset.exhibit=i.id;card.dataset.rarity=known?LootCatalog.tier(i.id):'unknown';
   const details=()=>{const set=Collections.byId[Collections.byItem[i.id]];const description=Balance.lootInfo[i.id]?.[2]||frameInfo[2]||'';const details=[frameInfo[1],description,(count?'В витрине: '+count:'Обнаружено, но отсутствует в витрине'),set?'Коллекция: '+set.name+' · '+set.hint:''].filter(Boolean).join('\n\n');GameUI.notice(details,{title:i.name,art:itemSrc(i.id)})};
   const frame=known&&typeof GameUI!=='undefined'?button('',details,card,false,'museum-case museum-inspect'):add('div','',card,'museum-case');
   if(known&&typeof GameUI!=='undefined'){frame.setAttribute('aria-label','Рассмотреть '+i.name);frame.title='Рассмотреть экспонат'}
   frame.dataset.frame=known?frameInfo[0]:'common';
   const specimen=add('img','',frame,'museum-specimen');
   specimen.loading='lazy';specimen.decoding='async';specimen.src=known?itemSrc(i.id):'assets/ui/hud/lock.webp';specimen.alt='';specimen.draggable=false;
   if(known&&count)add('span','×'+count,frame,'museum-count');
   add('h3',known?i.name:'Неизвестная находка',card);
   const state=add('p',!known?'Не обнаружено':count?frameInfo[1]:'Обнаружено · не в витрине',card,'museum-state');state.dataset.state=!known?'unknown':count?'owned':'archived';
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
  const source=add('source','',pic);source.media='(min-width: 651px)';wideSource(source,'assets/backgrounds/shop_landscape.webp');
  const img=add('img','',pic);bg(img,'assets/backgrounds/shop_portrait.webp');img.alt='Лавка с походным снаряжением и глобусом';img.fetchPriority='high';
  if(typeof sceneAtmosphere==='function')sceneAtmosphere(hero,'dust');
  const head=add('div','',hero,'museum-hero-head');
  button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},head,false,'museum-back');
  add('h1','Лавка путешественника',head);stats(head);
  const panel=add('section','',h,'shop-panel');
  if(typeof Extras!=='undefined')button('Клуб исследователей · декор, карты, резервы →',()=>drawHome('club'),panel,false,'club-shop-link');
  const shopTabs=add('nav','',panel,'museum-tabs shop-tabs');shopTabs.setAttribute('aria-label','Разделы лавки');
  for(const [id,title,art] of [['all','Все','assets/ui/shop.png'],['supplies','Расходники',itemSrc('water')],['upgrades','Улучшения',itemSrc('torch')],['gear','Снаряжение',itemSrc('binoculars')],['bags','Чемоданы','assets/ui/bag.png']]){
   const b=button('',()=>{shopTab=id;drawHome('shop');$('home').querySelector('.shop-tabs')?.scrollIntoView({block:'nearest',behavior:'auto'})},shopTabs,false,'museum-tab shop-tab'+(shopTab===id?' active':''));
   const iconArt=add('img','',b,'shop-tab-art');iconArt.src=art;iconArt.alt='';add('span',title,b);b.setAttribute('aria-pressed',String(shopTab===id));b.dataset.shopCategory=id;
  }
  const section=id=>{const el=add('section','',panel,'shop-section');el.hidden=shopTab!=='all'&&shopTab!==id;return el};
  const status=add('p','',panel,'shop-status');status.setAttribute('role','status');
  const suppliesSection=section('supplies'),upgradesSection=section('upgrades'),gearSection=section('gear'),bagsSection=section('bags');
  function refresh(message,purchased=false){drawHome('shop');const feedback=$('home').querySelector('.shop-status');if(feedback)feedback.textContent=message;if(purchased&&typeof GameCelebration!=='undefined')GameCelebration.purchase(message)}
  function product(id,title,info,price,disabled,fn,notice,kind='supply',state='available'){
   const card=add('article','',grid,'shop-card'+(kind!=='supply'?' shop-upgrade':''));
   card.dataset.product=id;card.dataset.kind=kind;card.dataset.state=state;
   const frame=add('div','',card,'shop-product-art');
   const art=add('img','',frame);art.loading='lazy';art.decoding='async';art.src=id==='bag'?'assets/ui/bag.png':itemSrc(id);art.alt='';art.draggable=false;
   const body=add('div','',card,'shop-product-copy');add('h3',title,body);add('p',info,body,'shop-product-info');
   if(notice){const note=add('p',notice,body,'shop-product-notice');note.dataset.state=state}
   const action=button('',fn,card,disabled,'shop-buy');
   if(price!==null){icon('coins',action);add('span',(kind==='supply'?'Пополнить за ':'Купить за ')+price,action)}
   else add('span',kind==='supply'?'Запас полон':kind==='gear'?'На складе':'Максимум',action);
   if(state==='locked')icon('lock',frame);
   if(price!==null&&profile.coins<price)add('small','Не хватает '+(price-profile.coins)+' монет',body,'shop-shortfall');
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
   const state=full?'owned':profile.coins<cost?'poor':current===0?'empty':'available';
   const body=product(id,C.get(id).name,`Запас: ${current}/${max}`,full?null:cost,full||profile.coins<cost,()=>{if(purchaseSupply(id))refresh(C.get(id).name+': запас пополнен.',true)},full?'':current===0?'Запас исчерпан':profile.coins<cost&&profile.coins>=costs[id]?'Можно купить по одному':'','supply',state);
   add('p',Balance.supplyInfo[id]+' · '+C.get(id).w+'×'+C.get(id).h,body,'shop-product-info');const m=add('progress','',body,'shop-stock-meter');m.max=max;m.value=current;m.setAttribute('aria-label','Текущий запас');
   if(max-current>1)button('Пополнить +1 за '+costs[id],()=>{if(purchaseSupply(id,1))refresh(C.get(id).name+': +1 заряд.',true)},body,profile.coins<costs[id],'shop-single-charge');
  }
  if(profile.coins<costs.water&&gearCharge(profile,'water')===0)button('Бесплатный базовый запас воды',()=>{if(emergencyWater())refresh('Получена одна порция воды.')},suppliesSection,false,'shop-free');
  if(typeof RewardAds!=='undefined'&&RewardAds.available()){
   const box=add('section','',suppliesSection,'reward-card');
   add('h3',RewardAds.isTest()?'Тест видео: пополнение запаса':'Бесплатное пополнение',box);
   const desc=add('p','Полный запас одного расходника за подтверждённый просмотр, один раз в день.',box);
   const day=RewardAds.dayKey();
   if(RewardAds.dayBlocked(profile,day,'shopDays'))add('p','Проверь дату устройства',box,'reward-status');
   else if(RewardAds.shopClaimed(profile,day))add('p','Сегодня награда уже получена.',box,'reward-status');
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
     },box,false,'reward-button');
    }
   }
  }
  add('h2','Постоянные улучшения',upgradesSection);
  add('p','Больше зарядов в том же объёме чемодана. Каждый уровень покупается последовательно.',upgradesSection,'shop-intro');
  grid=add('div','',upgradesSection,'shop-grid');
  for(const [id,base] of Object.entries(Balance.upgrades)){
   const u=nextUpgrade(profile,id),lvl=upgradeLevel(profile,id),max=1+Balance.levels[id].length;
   const state=!u?'owned':!gearOwned(id)?'locked':profile.coins<u.price?'poor':'available';
   const body=product(id,base.name,'Уровень '+(lvl+1)+'/'+(max+1)+' · '+gearCapacity(profile,id)+' зарядов'+(u?' → '+u.capacity:''),u?.price??null,!u||!gearOwned(id)||profile.coins<u.price,()=>{if(purchaseUpgrade(id))refresh(base.name+': улучшение куплено.',true)},!u?'Максимальный уровень':!gearOwned(id)?'Сначала купи инструмент':u?'Тот же размер предмета':'','upgrade',state);
   const levels=add('div','',body,'shop-levels');levels.setAttribute('aria-label','Уровень '+(lvl+1)+' из '+(max+1));for(let k=0;k<=max;k++)add('span','',levels,'shop-level'+(k<=lvl?' reached':''));
  }
  add('h2','Новое снаряжение',gearSection);grid=add('div','',gearSection,'shop-grid');
  for(const [id,g] of Object.entries(Balance.gear)){
   const bought=gearOwned(id),i=C.get(id),requirement=gearRequirement(id);
   product(id,i.name,i.w+'×'+i.h+' · '+g.description,bought?null:g.price,bought||!!requirement||profile.coins<g.price,()=>{if(purchaseGear(id))refresh(i.name+' доступен на складе.',true)},bought?'':requirement||'','gear',bought?'owned':requirement?'locked':profile.coins<g.price?'poor':'available');
  }
  add('h2','Чемоданы',bagsSection);add('p','Больше места — редкая привилегия. Требуются результативные поездки, предыдущий чемодан и, для старших моделей, открытие новой главы.',bagsSection,'shop-intro');grid=add('div','',bagsSection,'shop-grid');
  for(const [i,b] of Balance.bags.entries()){
   const bought=profile.bags.includes(i),active=profile.activeBag===i,requirement=bagRequirement(i),locked=!!requirement;
   const card=add('article','',grid,'shop-card shop-upgrade shop-bag-card');
   card.dataset.product='bag-'+i;card.dataset.kind='bag';card.dataset.state=active?'active':bought?'owned':locked?'locked':profile.coins<b.price?'poor':'available';
   const frame=add('div','',card,'shop-product-art shop-bag-art');icon('bag',frame);if(!bought&&locked)icon('lock',frame);
   const body=add('div','',card,'shop-product-copy');add('h3',b.name,body);add('p',b.w+'×'+b.h+' · '+b.w*b.h+' клеток',body,'shop-product-info');
   const preview=add('div','',body,'shop-bag-preview');preview.setAttribute('role','img');preview.setAttribute('aria-label','Схема чемодана '+b.w+' на '+b.h);preview.setAttribute('style','--bag-cols:'+b.w+';--bag-rows:'+b.h);
   for(let k=0;k<b.w*b.h;k++)add('span','',preview,'shop-bag-cell').setAttribute('aria-hidden','true');
   const note=add('p',bought?(active?'Используется':'В коллекции'):requirement||'Требования выполнены',body,'shop-product-notice');note.dataset.state=card.dataset.state;
   if(!bought&&b.trips>0){const trips=completedTrips();const meter=add('progress','',body,'shop-stock-meter');meter.max=b.trips;meter.value=Math.min(trips,b.trips);meter.setAttribute('aria-label','Результативные поездки: '+trips+' из '+b.trips)}
   if(!bought&&profile.coins<b.price)add('small','Не хватает '+(b.price-profile.coins)+' монет',body,'shop-shortfall');
   const action=button('',()=>{if(bought){if(selectBag(i))refresh('Чемодан выбран. Не поместившиеся вещи возвращены на склад.')}else if(purchaseBag(i))refresh('Чемодан куплен. Его можно выбрать.',true)},card,active||(!bought&&(locked||profile.coins<b.price)),'shop-buy');
   if(!bought)icon('coins',action);add('span',bought?(active?'Выбран':'Выбрать'):'Купить за '+b.price,action);
  }
  return;
 }
 if(view==='journal'){
  const hero=add('header','',h,'journal-hero');button('← Дом',()=>{drawHome();h.scrollIntoView({block:'start'})},hero,false,'museum-back');
  add('h1','Журнал поездок',hero);const overview=add('div','',hero,'journal-overview');
  for(const [label,value,art] of [['Поездок',profile.history.length,'journal'],['Результативных',completedTrips(),'trophy'],['Заработано в поездках',profile.history.reduce((sum,t)=>sum+tripCoins(t),0),'coins']]){
   const tile=add('div','',overview,'journal-stat');icon(art,tile);add('strong',String(value),tile);add('small',label,tile);
  }
  mysteryEntry(h);
  achievementEntry(h);
  const panel=add('section','',h,'journal-panel');
  if(!profile.history.length){const empty=add('div','',panel,'journal-empty');icon('journal',empty);add('h2','Первая экспедиция впереди',empty);add('p','Отправься на остров, чтобы начать историю путешествий.',empty);button('Собрать чемодан →',()=>beginPrep('island'),empty,false,'home-start');return}
  const filters=add('nav','',panel,'journal-filters');filters.setAttribute('aria-label','Результаты поездок');
  for(const [id,title] of [['all','Все'],['qualified','Результативные'],['other','Без зачёта']]){
   const b=button(title,()=>{journalFilter=id;journalLimit=12;drawHome('journal')},filters,false,'museum-filter'+(journalFilter===id?' active':''));b.setAttribute('aria-pressed',String(journalFilter===id));b.dataset.journalFilter=id;
  }
  const rows=profile.history.map((t,i)=>({t,index:profile.history.length-i})).filter(({t})=>journalFilter==='all'||qualifyingTrip(t)===(journalFilter==='qualified'));
  if(!rows.length){add('p','Пока нет поездок с таким результатом.',panel,'journal-empty');return}
  const gallery=add('div','',panel,'journal-list');
  const artByRegion={island:'assets/scenes/beach.webp',city:'assets/backgrounds/lost_city.webp',caves:'assets/backgrounds/crystal_caves.webp',temple:'assets/backgrounds/star_temple.webp'};
  for(const {t,index} of rows.slice(0,journalLimit)){
   const qualified=qualifyingTrip(t),reward=t.reward||{},loot=Array.isArray(t.loot)?t.loot.filter(id=>C.get(id)?.loot):[],log=Array.isArray(t.log)?t.log:[];
   const card=add('details','',gallery,'journal-trip');card.dataset.tripStatus=qualified?'qualified':t.ending==='Экспедиция провалена'?'failed':'other';
   const summary=add('summary','',card,'journal-trip-summary');
   const scene=add('img','',summary,'journal-trip-art');bg(scene,artByRegion[t.region]||'assets/ui/journal.png',true);scene.alt='';scene.loading='lazy';scene.decoding='async';
   const copy=add('div','',summary,'journal-trip-copy');add('small','Поездка №'+index+' · '+(Balance.story.regions[t.region]?.name||'Регион не указан')+(t.specialDay?' · Особая экспедиция':''),copy,'journal-trip-region');
   add('strong',t.ending||'Завершённая поездка',copy,'journal-trip-result');
   const chips=add('div','',copy,'journal-trip-chips');
   const money=add('span','',chips,'journal-chip');icon('coins',money);add('b',String(tripCoins(t)),money);
   const xp=add('span','',chips,'journal-chip');icon('trophy',xp);add('b',String(Number.isFinite(reward.xp)?reward.xp:0),xp);
   const carried=add('span','',chips,'journal-chip');icon('bag',carried);add('b',String(loot.length),carried);
   const label=add('span',qualified?'Засчитана':'Без зачёта',copy,'journal-trip-label');
   const body=add('div','',card,'journal-trip-body');
   if(loot.length){add('h3','Привезённые находки',body);const artifacts=add('div','',body,'journal-loot');for(const id of loot){const tile=add('div','',artifacts,'journal-loot-card');tile.dataset.rarity=LootCatalog.tier(id);const img=add('img','',tile);img.src=itemSrc(id);img.alt='';img.loading='lazy';add('small',C.get(id).name,tile)}}else add('p','Нет привезённых находок.',body,'journal-note');
   const breakdown=[['Маршрут',reward.base],['Исследование',reward.exploration],['Находки',reward.finds],['Новые экспонаты',reward.discovery],['Бонус за видео',t.adBonus]].filter(([,n])=>Number.isFinite(n)&&n>0);
   if(breakdown.length){add('h3','Награда',body);const list=add('div','',body,'journal-reward');for(const [name,n] of breakdown){const row=add('div','',list);add('span',name,row);add('strong','+'+n,row)}}
   if(log.length){add('h3','Ход экспедиции',body);const list=add('ol','',body,'journal-timeline');for(const entry of log)add('li',String(entry),list)}
  }
  if(rows.length>journalLimit)button('Показать ещё '+Math.min(12,rows.length-journalLimit)+' поездок',()=>{journalLimit+=12;drawHome('journal')},panel,false,'journal-more');
  return;
 }
}
