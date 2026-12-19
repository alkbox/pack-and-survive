const ek='alkor.pack.expedition.v2';let trip=null, pick=null, angle=0, lastHud=null, presented=new Set(), placedPulse=null;function validateTrip(raw){return SaveCore.expedition(raw,Core,Balance,Exp,Puzzles)}
try{if(typeof SaveManager!=='undefined'){const saved=SaveManager.read(ek,validateTrip);if(saved?.trip)trip=Exp.init(saved.trip)}else{const raw=localStorage.getItem(ek);if(raw){const t=JSON.parse(raw);if(t.version===2&&Exp.nodes[t.trip.node]&&Array.isArray(t.trip.bag))trip=Exp.init(t.trip)}}}catch(e){}
function persistTrip(next=trip){try{if(typeof SaveManager!=='undefined')return SaveManager.write(ek,{version:2,trip:next},validateTrip);localStorage.setItem(ek,JSON.stringify({version:2,trip:next}));return true}catch(e){return false}}
function tripSaveNotice(){GameUI.notice(typeof SaveManager!=='undefined'&&SaveManager.status(ek)==='conflict'?'Экспедиция изменилась в другой вкладке. Перезагрузи игру.':'Не удалось сохранить экспедицию. Проверь доступ к хранилищу браузера и попробуй снова.',{title:'Ошибка сохранения',danger:true})}
function returnHome(s){if(!settle(s))return false;if(!persistTrip(null)){tripSaveNotice();return false}GuideUI.mark('returned');trip=null;lastHud=null;presented.clear();placedPulse=null;pick=null;preparing=false;drawTrip();return true}
function renderSpecialPrep(){
 const prep=$('prep');let card=$('special-prep');
 if(!plannedSpecial){card?.remove();return}
 if(!card){card=document.createElement('section');card.id='special-prep';card.className='special-prep';$('prep-title').after(card)}
 const config=SpecialExpedition.conditions[plannedSpecial.condition],region=SpecialExpedition.regions[plannedSpecial.region];card.replaceChildren();
 const img=document.createElement('img');img.src=itemSrc(region.loot);img.alt='';card.append(img);
 const info=document.createElement('div'),title=document.createElement('strong'),risk=document.createElement('p'),note=document.createElement('small');
 title.textContent='Особая экспедиция';risk.textContent=config.text;note.textContent='Одна попытка в день · две точки до тайника';info.append(title,risk,note);card.append(info);
}
function drawTrip(){ $('home').hidden=!!trip||preparing;$('prep').hidden=!!trip||!preparing;if(!trip){SceneMotion.clear();GameFeedback.clear();if(!preparing)drawHome();}if(preparing&&!trip){renderSpecialPrep();GameAudio.scene('home');GameAudio.ambient?.('room');GameFeel.screen($('prep'),'prep');$('prep-title').textContent='Сборы · '+Balance.story.regions[plannedRegion].name;$('depart').textContent='Отправиться →';$('region-tip').hidden=false;$('region-tip').textContent=typeof PrepGuide!=='undefined'?PrepGuide.plans[plannedRegion].tip:'';if(typeof refreshPrepGuide==='function')refreshPrepGuide();}$('journey').hidden=!trip;if(!trip){if(preparing)GuideUI.prep($('prep'),placed,selected,C.items.filter(i=>profile.supplies[i.id]!==0&&gearOwned(i.id)).map(i=>i.id));return;}const s=trip,size=s.size||C.defaultSize,j=$('journey'),sceneKey=SceneMotion.key(s),retainedHero=SceneMotion.prepare(j,sceneKey);GameAudio.scene(s.ending?'home':s.region==='temple'?'temple':s.region||'island');GameAudio.ambient?.(JourneyView.ambience(s.node,s.region,s.ending));function add(tag,t,parent=j){const e=document.createElement(tag);e.textContent=t;parent.append(e);return e}function btn(t,fn,parent=j,disabled=false){const b=add('button',t,parent);b.disabled=disabled;b.onclick=fn;return b}function update(onCommit){const ok=persistTrip();if(!ok&&typeof SaveManager!=='undefined'){const saved=SaveManager.last(ek);if(saved){trip=saved.trip;pick=null;placedPulse=null}}if(ok&&typeof onCommit==='function')onCommit();drawTrip();if(!ok)tripSaveNotice();return ok}function select(id){pick=id;angle=s.bag.find(p=>p.id===id)?.r||0;drawTrip()}let placementNotice;function place(x,y,exact=null){if(s.ending||!pick)return;const old=s.bag.find(p=>p.id===pick);const pending=C.loot.find(i=>i.name===s.pending);if(!old&&pending?.id!==pick)return;const target=exact||C.snap(s.bag,pick,angle,x,y,size);const p=target&&{...target,charges:old?old.charges:null};const next=p?C.put(s.bag,p,size):s.bag;if(next===s.bag){GameAudio.play('error');GameFeedback.reject(j.querySelector('.exp-bag .board'));placementNotice.textContent='Не помещается. Нажми подсвеченную клетку или поверни предмет.';placementNotice.dataset.tone='error';return}s.bag=next;placedPulse=p.id;if(!old){s.log.push('Упаковано: '+pending.name);s.pending=null;}pick=null;if(!update(()=>{GameAudio.play(old?'place':'packed');if(!old)GuideUI.mark('packed')}))return;if(!old)GameFeedback.show({title:'Находка в чемодане',icon:itemSrc(p.id),detail:C.get(p.id).name,tone:'positive'})}
const region=Balance.story.regions[s.region||'island']||Balance.story.regions.island;
function picture(parent,src,alt,cls){const img=add('img','',parent);img.decoding='async';if(cls==='exp-route-art'||parent.className.startsWith('exp-artifact '))img.loading='lazy';if(typeof photoSrc==='function')photoSrc(img,src,cls==='exp-route-art'&&!parent.closest?.('.exp-single-route'));else img.src=src;img.alt=alt;img.className=cls;return img}
const situation=JourneyView.situation(s);
const hero=retainedHero||add('header','',j);if(!retainedHero){hero.dataset.sceneKey=sceneKey;hero.className='exp-hero'+(situation?' exp-hero-situation':'')+(s.ending?' exp-hero-result':'');
const sceneArt=picture(hero,JourneyView.scene(s.node,s.region,s.ending)+'?v=020a27events','','exp-hero-art');SceneMotion.reveal(sceneArt);
if(!situation&&typeof sceneAtmosphere==='function')sceneAtmosphere(hero,JourneyView.atmosphere(s.node,s.region,s.ending));
if(situation){const weather=add('div','',hero);weather.className='weather-layer weather-'+situation.effect;weather.setAttribute('aria-hidden','true');const key=(s.id||s.seed)+':situation:'+s.node;if(!presented.has(key)){presented.add(key);GameAudio.play('weather')}}
const title=add('div','',hero);title.className='exp-title';add('small',region.name,title);add('h1',s.ending||(s.puzzle?'Древний тайник':situation?.title||Exp.nodes[s.node][0]),title);
if(situation){const caption=add('p',situation.description,title);caption.className='exp-situation-caption'}
}
SceneMotion.watch(hero);GameFeel.screen(hero,'trip:'+sceneKey);
if(!s.ending){const meters=add('div','');meters.className='exp-meters';
const hudKey=s.id||s.seed, previousHud=lastHud?.key===hudKey?lastHud:null;
lastHud={key:hudKey,hp:s.hp,energy:s.energy};
for(const [label,v,type,icon] of [['Здоровье',s.hp,'hp','heart'],['Энергия',s.energy,'energy','energy']]){
 const meter=add('div','',meters);meter.className='exp-meter '+type+(!s.ending&&v<=Balance.survival.warning?' exp-meter-critical':'');
 const bead=picture(meter,'assets/ui/hud/'+icon+'.webp','','hud-meter-icon');bead.draggable=false;
 const body=add('div','',meter);body.className='hud-meter-body';
 const line=add('div','',body);line.className='exp-meter-line';add('span',label,line);add('strong',v+'/100',line);
 const bar=add('div','',body);bar.className='hud-meter-track';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',label);bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(v));
 const fill=add('span','',bar);fill.className='hud-meter-fill';fill.style.setProperty('--hud-value',String(Math.max(0,Math.min(100,v))/100)); 
 const prev=previousHud?.[type];
 if(Number.isFinite(prev)&&prev!==v){
  fill.style.setProperty('--hud-from',String(Math.max(0,Math.min(100,prev))/100));
  GameFeel.pulse(fill,'hud-meter-changing');GameFeel.pulse(bead,v<prev?'hud-meter-loss':'hud-meter-gain');if(typeof GameCelebration!=='undefined')GameCelebration.meter(meter,v-prev);
 }
}
}
const layout=add('div','',j);layout.className=s.ending?'exp-layout exp-ended':'exp-layout';
const main=add('div','',layout);main.className='exp-main';
const side=add('aside','',layout);side.className='exp-side';
if(!s.ending&&typeof SpecialExpedition!=='undefined'&&SpecialExpedition.active(s)){
 const config=SpecialExpedition.conditions[s.special.condition],card=add('section','',main);card.className='special-status';
 picture(card,config.art,'','special-status-art');const copy=add('div','',card);add('strong',config.title,copy);
 add('p',config.text,copy);add('small',s.encounterSeen?'Тайник обнаружен':'Путь к тайнику: '+SpecialExpedition.progress(s)+'/2',copy);
}

if(!s.ending&&Exp.modern(s)&&(s.hp<=Balance.survival.warning||s.energy<=Balance.survival.warning)){
 const warning=add('section','',main);warning.className='exp-survival-warning';warning.setAttribute('role','status');
 add('strong',Exp.exhausted(s)?'Энергия исчерпана':s.hp<=Balance.survival.warning?'Здоровье на исходе':'Мало энергии',warning);
 add('p',Exp.exhausted(s)?'Переходы заблокированы. Восстанови энергию расходниками или доступной видеопомощью. Если не получается — эвакуируйся с упакованными находками.':s.hp<=Balance.survival.warning?'Если здоровье упадёт до нуля, экспедиция завершится и часть обычных находок будет потеряна.':'Проверь воду, термос или консервы, прежде чем выбрать следующий путь.',warning);
 if(JourneyView.supplies(s,Exp).some(([id,,disabled])=>!disabled))btn('К расходникам',()=>document.querySelector('.exp-supplies')?.scrollIntoView({block:'start'}),warning);
}
if(!s.ending){const shortcut=btn('Чемодан · '+JourneyView.used(s,C)+'/'+(size.w*size.h),()=>side.scrollIntoView({block:'start',behavior:'smooth'}),main);shortcut.className='exp-bag-shortcut'}
if(!s.ending&&s.adSupport)add('p','Помощь уже получена: '+RewardAds.support[s.adSupport.resource]?.label+' +'+s.adSupport.amount,main);
if(!s.puzzle&&!s.ending&&!situation){const desc=add('p',Exp.description(s),main);desc.className='exp-desc'}
const event=JourneyView.eventCard(s,Balance);
if(event){
 const card=add('section','',main);card.className='exp-incident incident-'+event.tone;card.setAttribute('aria-label','Событие экспедиции: '+event.title);
 const visual=add('div','',card);visual.className='incident-visual art-'+event.effect;
 picture(visual,event.art+'?v=020a27events','','incident-art');
 const effect=add('div','',visual);effect.className='incident-effect effect-'+event.effect;effect.setAttribute('aria-hidden','true');
 const copy=add('div','',card);copy.className='incident-copy';
 add('h2',event.title,copy);add('p',event.description,copy);
 const deltas=add('div','',copy);deltas.className='incident-deltas';
 for(const [type,value] of event.deltas){
  const chip=add('span','',deltas);chip.className='incident-chip '+(value>0?'gain':'loss');
  picture(chip,'assets/ui/hud/'+(type==='hp'?'heart':'energy')+'.webp','','incident-icon');
  add('strong',(value>0?'+':'−')+Math.abs(value),chip);add('span',type==='hp'?'здоровья':'энергии',chip);
 }
 if(!event.deltas.length)add('span',event.legacy?'Последствия уже учтены':'Без изменения ресурсов',deltas).className='incident-neutral-note';
 if(!presented.has(event.key)){presented.add(event.key);GameFeel.pulse(card,'incident-reveal');GameFeel.pulse(effect,'incident-effect-live');if(event.tone!=='neutral')GameAudio.play(event.tone==='danger'?'hazard':'heal')}
}
const opportunity=EncounterCore.current(s);
if(opportunity&&s.encounter.status!=='skipped'&&(s.encounter.status==='resolved'||(!s.pending&&!s.puzzle))){
 const record=s.encounter,card=add('section','',main);card.className='exp-opportunity '+(record.status==='resolved'?'opportunity-resolved':'')+(opportunity.rare?' opportunity-rare':'');
 const visual=add('div','',card);visual.className='opportunity-art';picture(visual,opportunity.art,'','opportunity-picture');
 if(opportunity.emblem){visual.classList.add('meeting-visual');const emblem=add('span','',visual);emblem.className='meeting-emblem';picture(emblem,itemSrc(opportunity.emblem),'','meeting-emblem-art');}
 const copy=add('div','',card);copy.className='opportunity-copy';
 add('small',record.status==='resolved'?'Решение принято':opportunity.rare?'Редкая возможность':opportunity.emblem?'Особая встреча':'Необязательное событие',copy).className='opportunity-kicker';
 add('h2',opportunity.title,copy);
 add('p',record.status==='resolved'?record.label:opportunity.description,copy);
 function chips(parent,o){
  const line=add('span','',parent);line.className='opportunity-chips';
  for(const [type,value] of [['energy',o.energy],['hp',o.hp]])if(value){const chip=add('span','',line);chip.className='incident-chip '+(value>0?'gain':'loss');picture(chip,'assets/ui/hud/'+(type==='hp'?'heart':'energy')+'.webp','','incident-icon');add('strong',(value>0?'+':'−')+Math.abs(value),chip);add('span',type==='hp'?'здоровья':'энергии',chip)}
  if(o.tool){const chip=add('span','',line);chip.className='opportunity-tool';picture(chip,itemSrc(o.tool),'','opportunity-icon');add('span',C.get(o.tool).name+((o.consumes||o.consumed)?' · −1 заряд':''),chip)}
  if(o.scout){const chip=add('span','',line);chip.className='opportunity-tool';picture(chip,'assets/ui/hud/energy.webp','','opportunity-icon');add('span','Следующий путь: −5 энергии',chip)}
  if(o.ward){const chip=add('span','',line);chip.className='opportunity-tool';picture(chip,'assets/ui/hud/heart.webp','','opportunity-icon');add('span','Следующий путь: до −8 урона',chip)}
  if(o.repairId){const chip=add('span','',line);chip.className='opportunity-tool';picture(chip,itemSrc(o.repairId),'','opportunity-icon');add('span',C.get(o.repairId).name+' · +1 заряд',chip)}
  if(o.loot){const chip=add('span','',line);chip.className='opportunity-loot';picture(chip,itemSrc(o.loot),'','opportunity-icon');add('span',C.get(o.loot).name,chip)}
 }
 if(opportunity.rare&&record.status==='offered'){
  const rareKey=(s.id||s.seed)+':rare-offer:'+record.id+':'+record.node;
  if(!presented.has(rareKey)){presented.add(rareKey);GameFeel.pulse?.(card,'release-rare-reveal')}
 }
 if(record.status==='resolved')chips(copy,record);
 else{
  const actions=add('div','',copy);actions.className='opportunity-actions';
  const resolve=index=>{const before=GameFeedback.capture(s);if(Exp.resolveEncounter(s,index)){if(index!==-1&&!s.encounter.loot)GameAudio.play('heal');pick=null;if(!update())return;if(index!==-1)GameFeedback.report(before,s,{title:'Решение принято',icon:opportunity.art})}};
  for(const opt of Exp.encounterOptions(s)){
   const button=btn('',()=>resolve(opt.index),actions,!!opt.reason);button.className='opportunity-choice';
   add('strong',opt.label,button);chips(button,opt);if(opt.reason)add('small',opt.reason,button).className='opportunity-reason';
  }
  btn('Пройти мимо',()=>resolve(-1),actions).className='opportunity-skip';
 }
}
if(!s.ending){const choices=add('div','',main);choices.className='choices exp-choices';if(s.puzzle){choices.dataset.guide='puzzle';drawPuzzle(s,choices,update)}else if(s.pending){const item=C.loot.find(i=>i.name===s.pending);choices.classList.add('exp-find','rarity-'+LootCatalog.tier(item.id));add('h2',item.name,choices);const reveal=add('div','',choices);reveal.className='celebration-find-stage';const found=add('img','',reveal);found.src=itemSrc(item.id);found.alt=item.name;found.className='found-art';const findKey=(s.id||s.seed)+':find:'+s.pending+':'+s.log.length,tier=LootCatalog.tier(item.id);if(!presented.has(findKey)){GameAudio.play(['legendary','story'].includes(tier)?'unlock':['rare','epic'].includes(tier)?'rare':'find');if(typeof GameCelebration!=='undefined')GameCelebration.find(reveal,findKey,tier,presented);else presented.add(findKey)}const rarity=add('p',LootCatalog.info(item.id)[1]+' · '+(Balance.prices[item.id]?'Цена продажи: '+Balance.prices[item.id]+' монет':'Не продаётся'),choices);rarity.className='loot-rarity rarity-'+LootCatalog.tier(item.id);const bonus=discoveryPreview(s,item.id);if(bonus)add('p','Первый экземпляр · +'+bonus+' монет за успешную доставку',choices).className='discovery-preview';add('p',`${item.w}×${item.h} клетки. Освободи место или оставь находку.`,choices);btn('Упаковать находку',()=>{select(item.id);if(matchMedia('(max-width: 700px)').matches)document.querySelector('.exp-side')?.scrollIntoView({block:'start'})},choices).dataset.guide='pack';btn('Оставить находку',()=>{const name=s.pending,leave=()=>{if(trip!==s||s.pending!==name||s.ending)return;s.log.push('Оставлено: '+name);s.pending=null;pick=null;update()};GameUI.ask('«'+name+'» останется здесь и не попадёт в музей.',leave,{title:'Оставить находку?',accept:'Оставить',danger:true})},choices).classList.add('exp-discard') }else {
 const routes=Exp.nodes[s.node][2].map((_,i)=>i).filter(i=>Exp.routeVisible(s,i)).map(i=>JourneyView.route(s,i,Exp));
 choices.classList.add('exp-route-picker');
 const ready=routes.filter(r=>!r.reason),locked=routes.filter(r=>r.reason);
 if(ready.length){
  const grid=add('div','',choices);grid.className='exp-route-grid';
  if(ready.length===1)grid.classList.add('exp-single-route');
  for(const route of ready)drawRoute(route,grid);
  const routeRevealKey=(s.id||s.seed)+':routes:'+sceneKey;
  if(!presented.has(routeRevealKey)){presented.add(routeRevealKey);GameFeel.pulse?.(grid,'release-route-reveal')}
 }
 if(locked.length){
  const group=add('details','',choices);group.className='exp-locked-routes';group.open=!ready.length;
  const summary=add('summary','',group);picture(summary,'assets/ui/hud/lock.webp','','exp-route-lock');
  add('span','Недоступно · '+locked.length,summary);
  const list=add('div','',group);list.className='exp-locked-list';
  for(const route of locked)drawRoute(route,list);
 }
 function drawRoute({index:i,label,tool:id,charges,energy:e,damage:h,reason,art,position,returning,secret,variation,ward},parent){
  const button=btn('',()=>{const before=GameFeedback.capture(s);if(Exp.choose(s,i)){pick=null;if(!update(()=>GameAudio.play('travel')))return;if(MobileUI.narrow())MobileUI.jump(j);GameFeedback.report(before,s,{title:label,icon:id?itemSrc(id):'assets/ui/journal.png'})}},parent,!!reason);
  button.className='exp-choice '+(reason?'exp-route-locked':'exp-route-card')+(secret?' exp-route-secret':'');button.dataset.guide='choice:'+i;button.dataset.routeKind=secret?'secret':returning?'return':'normal';button.dataset.routeRisk=h>0?'damage':'safe';
  if(!reason){
   const media=add('span','',button);media.className='exp-route-media';
   const image=picture(media,art+'?v=020a24ux','','exp-route-art');image.style.objectPosition=position;image.draggable=false;
   if(id){const token=add('span','',media);token.className='exp-route-token';picture(token,itemSrc(id),'','exp-route-tool-art');if(charges!==null){const badge=add('span',String(charges),token);badge.className='exp-route-charge';badge.setAttribute('aria-hidden','true')}}
   const arrow=add('span',returning?'↩':'→',media);arrow.className='exp-route-arrow';arrow.setAttribute('aria-hidden','true');
  }else picture(button,id?itemSrc(id):'assets/ui/hud/lock.webp','','exp-locked-art');
  const copy=add('span','',button);copy.className='exp-choice-copy';if(secret)add('small','Секретный путь',copy).className='secret-route-label';if(variation)add('small',variation.label,copy).className='route-variation-label';if(ward)add('small','Безопасный проход',copy).className='route-variation-label';add('strong',label,copy);
  if(id||reason){const req=add('small',[id?C.get(id).name:'',reason||(!reason&&charges!==null?'−1 заряд':'')].filter(Boolean).join(' · '),copy);req.className='exp-route-requirement'}
  const costs=add('span','',button);costs.className='exp-costs';
  const ec=add('span','',costs);ec.className='exp-energy-cost';ec.title='Энергия';picture(ec,'assets/ui/hud/energy.webp','','hud-cost-icon');ec.append(document.createTextNode(e?'−'+e:'0'));
  if(h){const hc=add('span','',costs);hc.className='exp-hp-cost';hc.title='Здоровье';picture(hc,'assets/ui/hud/heart.webp','','hud-cost-icon');hc.append(document.createTextNode('−'+h))}
  button.setAttribute('aria-label',label+', энергия '+e+(h?', здоровье '+h:'')+(id?', '+C.get(id).name:'')+(!reason&&charges!==null?', −1 заряд':'')+(reason?', '+reason:''));
 }
 }
 const controls=add('section','',side);controls.className='exp-supplies';
 const available=JourneyView.supplies(s,Exp);
 if(available.length||Exp.has(s,'repair_kit')||(typeof Extras!=='undefined'&&s.extraBoost&&!s.extraBoostUsed))add('h3','Расходники',controls);
 for(const [id,label,disabled] of available){
  const button=btn('',()=>{const before=GameFeedback.capture(s);if(Exp.use(s,id)){pick=null;if(!update(()=>GameAudio.play(GameFeedback.supplySound(id))))return;GameFeedback.report(before,s,{title:C.get(id).name+' · использовано',icon:itemSrc(id)})}},controls,disabled);button.className='exp-supply';button.dataset.guide='use:'+id;
  picture(button,itemSrc(id),'','exp-supply-art');const copy=add('span','',button);add('strong',C.get(id).name,copy);add('small',label,copy);const charge=s.bag.find(p=>p.id===id)?.charges;if(charge!=null)add('b','×'+charge,button);
 }
 if(Exp.has(s,'repair_kit'))for(const id of Exp.repairTargets(s))btn('Ремонт: '+C.get(id).name+' (до +2)',()=>{const before=GameFeedback.capture(s);if(Exp.use(s,'repair_kit',id)){pick=null;if(!update(()=>GameAudio.play('repair')))return;GameFeedback.report(before,s,{title:'Снаряжение восстановлено',icon:itemSrc(id),detail:C.get(id).name})}},controls).className='exp-repair';
 if(typeof Extras!=='undefined'&&s.extraBoost&&!s.extraBoostUsed){
  const d=Extras.byId[s.extraBoost];if(d?.kind==='boost')btn(d.name+' · +20 '+(d.value==='energy'?'энергии':'здоровья'),()=>{const before=GameFeedback.capture(s);if(Extras.activate(s)){if(!update())return;GameFeedback.report(before,s,{title:d.name,icon:'assets/ui/'+d.art})}},controls,!Extras.boost(s)).className='exp-repair';
 }
 const retreat=btn(Exp.exhausted(s)?'Эвакуироваться':'Досрочно вернуться',()=>{const exhausted=Exp.exhausted(s);GameUI.ask(exhausted?'Упакованные находки сохранятся. Награда за маршрут не начислится.':'Неупакованная находка останется здесь. Награда за маршрут не начислится.',()=>{if(trip!==s||s.ending)return;Exp.finish(s,true);pick=null;update()},{title:exhausted?'Эвакуация':'Завершить экспедицию?',accept:exhausted?'Эвакуироваться':'Вернуться',danger:true})},main);retreat.className='exp-retreat';
}
if(!s.ending&&(!s.puzzle||Exp.exhausted(s))&&RewardAds.available()&&Object.keys(RewardAds.support).some(id=>RewardAds.canSupport(s,id))){
 const box=add('section','',main);box.className='reward-card';
 add('h3',RewardAds.isTest()?'Тест видео: помощь экспедиции':'Помощь экспедиции',box);
 add('p','Одна необязательная помощь за поездку.',box);
 const status=add('p','',box);status.className='reward-status';status.setAttribute('role','status');
 for(const [id,t] of Object.entries(RewardAds.support))if(RewardAds.canSupport(s,id)){
  const b=btn(t.label+' +'+t.amount,async()=>{
   if(b.disabled)return;b.disabled=true;const result=await RewardAds.request('trip_support:'+id,()=>{
    if(trip!==s)return false;const n=RewardAds.grantSupport(s,id);if(!n||!persistTrip(n))return false;trip=n;return true
   });
   if(result==='granted')drawTrip()
   else{b.disabled=false;status.textContent=RewardAds.messages[result]}
  },box);b.className='reward-button'
 }
}
if(!s.ending){
 const bagPanel=add('section','',side);bagPanel.className='exp-bag';side.prepend(bagPanel);
 add('h2','Чемодан · '+JourneyView.used(s,C)+'/'+(size.w*size.h),bagPanel);
 const toolbar=add('div','',bagPanel);toolbar.className='packing-toolbar'+(pick?' has-selection':'');
 const thumb=add('span','',toolbar);thumb.className='packing-thumb';thumb.setAttribute('aria-hidden','true');packingThumb(thumb,pick,angle);
 const notice=add('p',pick?C.get(pick).name+' · '+C.dims(pick,angle).join('×'):'Выбери предмет',toolbar);notice.className='packing-selection exp-bag-notice';notice.setAttribute('role','status');
 const turn=btn('↻ 90°',()=>{
  if(!pick)return;const old=s.bag.find(p=>p.id===pick),r=(angle+1)%4;angle=r;
  if(old){const target=C.rotateNear(s.bag,old,r,size);if(target){s.bag=C.put(s.bag,target,size);placedPulse=pick;GameAudio.play('rotate');update();return}}
  GameAudio.play('rotate');drawTrip();
 },toolbar,!pick);turn.className='packing-rotate';turn.dataset.tripRotate='true';turn.setAttribute('aria-label','Повернуть выбранный предмет на 90 градусов');
 const hint=add('p',pick?'Нажми любую подсвеченную клетку.':'Выбери предмет, чтобы переместить или повернуть.',bagPanel);hint.className='packing-hint';hint.setAttribute('role','status');
 const board=add('div','',bagPanel);board.className='board';frameBoard(board,size);if(s.bagSkin)board.parentElement.dataset.skin=s.bagSkin;
 const targets=pick?C.snapMap(s.bag,pick,angle,size):null;
 for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){const b=btn('',()=>place(x,y),board);b.className='cell';b.setAttribute('aria-label',`Клетка ${x+1}, ${y+1}`);if(packingCell(board,b,s.bag,pick,angle,x,y,size,targets?.[y*size.w+x])&&!board.querySelector('[data-guide-cell]'))b.dataset.guideCell='true'}
 if(pick&&!board.querySelector('.packing-target'))hint.textContent='Нет места в этой ориентации. Поверни предмет или освободи клетки.';
 for(const p of s.bag){
  const item=C.get(p.id),e=add('div',item.name+(p.charges===null?'':' · '+p.charges),board);e.className='piece'+(pick===p.id?' selected':'');e.style.background=item.color;decoratePiece(e,p,item);position(e,p.x,p.y,...C.dims(p.id,p.r),size);
  if(placedPulse===p.id){GameFeel.pulse(e,'piece-settle');placedPulse=null}
  // A tap selects; a drag keeps the grab offset and snaps to a legal cell just like at home.
  let dragState=null,suppressClick=false;
  e.onpointerdown=ev=>{if(ev.button!==0)return;const cell=packingPointer(board,ev,size);dragState={pointer:ev.pointerId,startX:ev.clientX,startY:ev.clientY,ox:cell.x-p.x,oy:cell.y-p.y,moved:false};suppressClick=false;try{e.setPointerCapture(ev.pointerId)}catch(_){}};
  function draggedTarget(ev){const cell=packingPointer(board,ev,size);return cell.inside?C.snap(s.bag,p.id,p.r,cell.x,cell.y,size,{x:cell.x-dragState.ox,y:cell.y-dragState.oy}):null}
  const movePreview=frameGate(ev=>{if(dragState&&ev.pointerId===dragState.pointer&&board.isConnected)paintPackingPreview(board,draggedTarget(ev),size)});
  e.onpointermove=ev=>{if(!dragState||dragState.pointer!==ev.pointerId)return;if(Math.hypot(ev.clientX-dragState.startX,ev.clientY-dragState.startY)>6)dragState.moved=true;if(dragState.moved)movePreview.push(ev)};
  e.onpointerup=ev=>{if(!dragState||dragState.pointer!==ev.pointerId)return;movePreview.clear();const moved=dragState.moved,target=moved?draggedTarget(ev):null;dragState=null;clearPackingPreview(board);if(!moved)return;suppressClick=true;pick=p.id;angle=p.r;if(target)place(target.x,target.y,target);else{drawTrip();GameAudio.play('error');GameFeedback.reject(j.querySelector('.exp-bag .board'));const feedback=document.querySelector('.exp-bag .packing-hint');if(feedback){feedback.textContent='Не помещается. Выбери подсвеченную клетку.';feedback.dataset.tone='error'}}};
  e.onpointercancel=()=>{movePreview.clear();dragState=null;clearPackingPreview(board)};
  e.onclick=()=>{if(suppressClick){suppressClick=false;return}select(p.id)};e.tabIndex=0;e.setAttribute('role','button');e.setAttribute('aria-label',item.name);e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();select(p.id)}}
 }
 const controls=add('div','',bagPanel);controls.className='exp-bag-actions';
 btn('Оставить выбранное',()=>{const id=pick;if(!id)return;GameUI.ask('«'+C.get(id).name+'» больше не будет в чемодане этой экспедиции.',()=>{if(trip!==s||s.ending||!s.bag.some(p=>p.id===id))return;s.log.push('Оставлено: '+C.get(id).name);s.bag=s.bag.filter(p=>p.id!==id);pick=null;if(!update())return;GameAudio.play('discard');GameFeedback.show({title:'Предмет оставлен',icon:itemSrc(id),detail:C.get(id).name})},{title:'Оставить предмет?',accept:'Оставить',danger:true})},controls,!s.bag.some(p=>p.id===pick)).classList.add('exp-discard');
 // The placement callback uses this notice after the board is rendered.
 placementNotice=hint;
}
if(!s.ending){
const artifacts=s.bag.filter(p=>C.get(p.id).loot);
const gallery=add('section','',side);gallery.className='exp-artifacts';const galleryTitle=add('h2','',gallery);galleryTitle.className='hud-gallery-title';picture(galleryTitle,'assets/ui/hud/chest.webp','','hud-gallery-icon');galleryTitle.append(document.createTextNode(s.ending?'Привезённые находки':'Упакованные находки'));
if(artifacts.length){const slots=add('div','',gallery);slots.className='exp-artifact-grid';for(const p of artifacts){const tile=add('div','',slots);tile.className='exp-artifact rarity-'+LootCatalog.tier(p.id);picture(tile,itemSrc(p.id),C.get(p.id).name,'');add('small',C.get(p.id).name,tile)}}else add('p','Пока нет находок',gallery);
}
if(s.ending){
 const firstSettlement=!profile.paid[tripKey(s)],reward=settle(s),vm=ReceiptView.model(s,reward);
 const receipt=add('section','',main);receipt.className='exp-receipt receipt-polished';receipt.dataset.tone=vm.tone;
 if(s.special){const tag=add('p','Особая экспедиция · '+SpecialExpedition.conditions[s.special.condition].title,receipt);tag.className='special-kicker'}
 const rewardLine=ReceiptView.render(receipt,vm,{add,picture});
 const gallery=add('section','',side);gallery.className='exp-artifacts receipt-gallery';ReceiptView.renderFinds(gallery,vm,{add,picture,itemSrc});
 if(reward&&typeof GameCelebration!=='undefined')GameCelebration.receipt(receipt,rewardLine,reward,{fresh:firstSettlement,tone:vm.tone,itemSrc,nameOf:id=>C.get(id)?.name||id});
 if(reward?.mystery?.length&&typeof StoryArc!=='undefined'){
  const clue=StoryArc.byId[reward.mystery.at(-1)];
  if(clue){const card=add('section','',receipt);card.className='mystery-clue mystery-found receipt-mystery';
   const art=add('div','',card);art.className='mystery-art';picture(art,itemSrc(clue.art),'','mystery-receipt-art');
   const copy=add('div','',card);copy.className='mystery-copy';add('small','Новая улика в досье',copy).className='mystery-state';add('h2',clue.title,copy);add('p',clue.reveal,copy);}
 }
 if(reward?.storyFinale&&typeof StoryArc!=='undefined'){
  const card=add('section','',receipt);card.className='story-finale-receipt';
  picture(card,'assets/backgrounds/star_temple.webp','','story-finale-scene');
  const copy=add('div','',card);add('h2','История завершена!',copy);add('p',StoryArc.finale,copy);add('p','Открыто Большое путешествие.',copy);if(firstSettlement)GameFeel.pulse?.(card,'release-finale-reveal');
 }
 if(reward?.achievements?.length&&typeof Achievements!=='undefined'){
  const ready=reward.achievements.map(id=>Achievements.byId[id]).filter(Boolean);
  if(ready.length){const card=add('section','',receipt);card.className='achievement-receipt';picture(card,'assets/ui/hud/trophy.webp','','achievement-receipt-icon');
   const copy=add('div','',card);add('strong','Новое достижение',copy);for(const d of ready)add('p',d.title,copy);}
 }
 if(reward&&Collections.summary(profile).ready){const note=add('p','В музее доступно наград за коллекции: '+Collections.summary(profile).ready+'.',gallery);note.className='receipt-collection-notice'}
 if(reward?.unlocked==='caves'&&!reward.storyProgress?.some(x=>x.id==='caves'))add('h2','Древняя карта восстановлена! Открыты Кристальные пещеры.',receipt);
 if(reward?.astralCore&&!reward.storyProgress?.some(x=>x.id==='temple'))add('h2','Астральное ядро привезено! Открыт Храм звёзд.',receipt);
 if(reward?.starNavigator&&!reward.storyProgress?.some(x=>x.id==='navigator'))add('h2','Звёздный навигатор привезён! Компас открыл неизвестное созвездие.',receipt);
 if(reward?.unlocked==='city'&&!reward.storyProgress?.some(x=>x.id==='city'))add('h2','Древняя печать восстановлена! Открыт Затерянный город.',receipt);
 const actions=add('section','',j);actions.className='receipt-actions';
 const id=tripKey(s),amount=reward?RewardAds.bonusAmount(profile,s,id):0;
 if(amount&&(RewardAds.bonusClaimed(profile,id)||RewardAds.available())){
  const box=add('section','',actions);box.className='reward-card';
  add('h3',RewardAds.isTest()?'Тест видео: бонус за маршрут':'Бонус за маршрут',box);
  if(RewardAds.bonusClaimed(profile,id))add('p','Бонус получен: +'+amount+' монет. Всего '+(reward.coins+amount)+' монет.',box);
  else{
   add('p','Дополнительно +'+amount+' монет. '+(reward.adCoins!==undefined?'Удваивается награда за маршрут, без премии за открытие.':'Опыт и находки не удваиваются.')+' '+ 'Удвоений сегодня: '+RewardAds.tripBonusCount(profile)+'/'+RewardAds.dailyTripLimit+'.',box);
   const status=add('p','',box);status.className='reward-status';status.setAttribute('role','status');
   const b=btn('Получить +'+amount+' монет',async()=>{
    if(b.disabled)return;b.disabled=true;const result=await RewardAds.request('trip_coins',()=>{
     if(trip!==s)return false;const n=RewardAds.grantBonus(profile,s,id);return !!n&&store(n)
    });
    if(result==='granted')drawTrip();else{b.disabled=false;status.textContent=RewardAds.messages[result]}
   },box);b.className='reward-button'
  }
 }
 if(!amount&&reward?.qualified!==false&&RewardAds.available()&&reward?.coins>0&&RewardAds.dayBlocked(profile,RewardAds.dayKey(),'tripDays'))add('p','Проверь дату устройства',actions);
 else if(!amount&&reward?.qualified!==false&&RewardAds.available()&&RewardAds.tripBonusCount(profile)>=RewardAds.dailyTripLimit&&reward?.coins>0)add('p','Сегодня использованы все три удвоения награды за экспедицию.',actions);
 if(reward){const back=btn('Вернуться домой',()=>returnHome(s),actions);back.className='home-start receipt-return';back.dataset.guide='return'}else{const retry=btn('Повторить сохранение',()=>drawTrip(),actions);retry.className='home-start receipt-return'}
}
const journal=add('details','',j);journal.className='exp-journal';add('summary','Журнал решений · '+s.log.length,journal);for(const l of s.log)add('p',l,journal);
MobileUI.trip(j,!!s.ending,JourneyView.used(s,C)+'/'+(size.w*size.h));GuideUI.trip(j,s,pick,C,Exp)}
function departTrip(){
 if(trip)return false;
 if(typeof SaveManager!=='undefined'&&SaveManager.blocked(pk)){GameUI.notice(saveProblem(pk),{title:'Сохранения',danger:true});return false}
 if(plannedSpecial){
  profile=currentDailyProfile();
  if(!SpecialExpedition.same(plannedSpecial,specialOffer())||GuideUI.get?.()?.status==='active'){plannedSpecial=null;preparing=false;drawHome('regions');$('prep').hidden=true;$('home').hidden=false;GameUI.notice('Особая экспедиция больше недоступна.',{title:'Экспедиции'});return false}
 }
 if(typeof commitPacking==='function'&&!save()){GameUI.notice(saveProblem(key),{title:'Ошибка сохранения',danger:true});return false}
 const next=Exp.start(placed,C,undefined,Object.fromEntries(Object.keys(Balance.upgrades).map(id=>[id,gearCapacity(profile,id)])),activeBag(),plannedRegion,Exp.storyKnown(profile),[...deliveredIds(profile)]);
 if(GuideUI.get?.()?.status==='active'){next.encounterVersion=0;next.eventVersion=0;}
 else{next.puzzleVersion=61;const trips=completedTrips();if(plannedSpecial)SpecialExpedition.enable(next,plannedSpecial);else{Exp.enableVariety(next,trips);if(trips>=2){next.storyMeetings=1;next.rareEncounters=70;}}}
 if(typeof Extras!=='undefined'){next.extraCharts=Extras.charts(profile);next.extraBoost=Extras.read(profile).boost;next.bagSkin=Extras.style(profile,'bag')}
 next.id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 next.bag=next.bag.map(p=>({...p,charges:gearCharge(profile,p.id)})).filter(p=>p.charges!==0);
 next.departureSupplies=next.bag.filter(p=>Object.hasOwn(costs,p.id)).map(p=>p.id);
 if(!persistTrip(next)){tripSaveNotice();return false}
 plannedSpecial=null;GuideUI.mark('departed');trip=next;pick=null;drawTrip();return true
}
$('depart').onclick=departTrip;window.addEventListener('keydown',e=>{if(!trip||trip.ending||e.repeat||e.target?.closest?.('input,textarea,select,dialog')||document.querySelector('dialog[open]'))return;if(e.key.toLowerCase()==='r'||e.key.toLowerCase()==='к'){const button=document.querySelector('[data-trip-rotate]');if(button&&!button.disabled){e.preventDefault();button.click()}}});if(typeof SaveManager!=='undefined'&&trip&&!trip.ending&&Object.hasOwn(profile.paid,tripKey(trip))){if(persistTrip(null))trip=null;}
GuideUI.init(profile,trip);drawTrip();
if(typeof SaveManager!=='undefined'&&SaveManager.issues().length){const issues=SaveManager.issues();const text=issues.some(x=>['corrupt','future','unavailable'].includes(x.status))?'Часть сохранений недоступна. Повреждённые или более новые файлы защищены от перезаписи.':issues.some(x=>x.status==='recovered')?'Восстановлена резервная копия прогресса. Проверь чемодан и текущую экспедицию.':'Основной прогресс доступен, но резервная копия не записалась. Освободи место в браузере.';GameUI.notice(text,{title:'Сохранения',danger:issues.some(x=>x.status!=='recovered')});}
