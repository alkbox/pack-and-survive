(function(root){
 const sceneNames={I01:'beach',I02:'jungle',I03:'jungle',I04:'ruins',I05:'shrine',I06:'shore',I07:'market',I08:'cave',I09:'camp',I10:'camp',I11:'jungle',I12:'shrine',I13:'cave',I14:'ruins',I17:'shore'};
 const regionNames={city:'lost_city',caves:'crystal_caves',temple:'star_temple'};
 const secretScenes={I15:'assets/scenes/shore.webp',I16:'assets/scenes/ruins.webp',C07:'assets/scenes/market.webp',C08:'assets/scenes/shrine.webp',V08:'assets/backgrounds/crystal_caves.webp',V09:'assets/scenes/cave.webp',T08:'assets/scenes/shrine.webp',T09:'assets/backgrounds/star_temple.webp'};
 function scene(node,region,ending){
  if(ending)return 'assets/scenes/camp.webp';
  if(node==='I03')return 'assets/events/rain.webp';
  if(secretScenes[node])return secretScenes[node];
  if(regionNames[region])return 'assets/backgrounds/'+regionNames[region]+'.webp';
  return 'assets/scenes/'+(sceneNames[node]||'beach')+'.webp';
 }
 function atmosphere(node,region,ending){
  if(ending)return 'camp';
  if(node==='I03')return null; // Existing dedicated rain effect.
  if(region==='city')return 'dust';
  if(region==='caves')return 'crystal';
  if(region==='temple')return 'stars';
  if(['I01','I06','I15'].includes(node))return 'coast';
  if(['I02','I11'].includes(node))return 'jungle';
  if(['I08','I13'].includes(node))return 'crystal';
  if(['I09','I10'].includes(node))return 'camp';
  return 'dust';
 }
 function ambience(node,region,ending){
  if(ending)return 'room';
  if(node==='I03')return 'rain';
  if(region==='city')return 'ruins';
  if(region==='caves')return 'cave';
  if(region==='temple')return 'temple';
  if(['I01','I06','I15'].includes(node))return 'coast';
  if(['I02','I11'].includes(node))return 'jungle';
  if(['I08','I13'].includes(node))return 'cave';
  if(['I09','I10'].includes(node))return 'camp';
  return 'ruins';
 }
 // The presentation catalog contains no balancing values; the effect is read from the actual saved transition.
 const eventArt={
  island_heat:['Палящий зной','Жаркий воздух и солнце отнимают силы.','heat','heat'],
  heat:['Жара','Обжигающее солнце замедлило путь.','heat','heat'],
  island_thorns:['Колючие заросли','Острые ветви задели тебя на тропе.','thorns','impact'],
  scratch:['Колючие кусты','Ты задел острые колючки.','thorns','impact'],
  island_stones:['Сыпучие камни','Камни осыпались под ногами.','rockfall','impact'],
  rest:['Тенистая поляна','Удалось передохнуть в прохладной тени.','rest','glow'],
  breeze:['Попутный ветер','Прохладный ветер помог продолжить путь.','breeze','glow'],
  calm:['Спокойный переход','На этом участке ничего не помешало движению.','rest','none'],
  cave_glow:['Сияние кристаллов','Свет кристаллов придал сил.','assets/backgrounds/crystal_caves.webp','glow'],
  cave_dust:['Пыль в тоннеле','Густая пыль затруднила переход.','assets/scenes/cave.webp','dust'],
  cave_water:['Прохладный источник','Удалось освежиться у подземного источника.','assets/backgrounds/crystal_caves.webp','glow'],
  cave_slip:['Скользкие камни','На влажном камне ты поскользнулся.','assets/scenes/cave.webp','impact'],
  cave_echo:['Эхо подземелья','Путь свободен.','assets/scenes/cave.webp','none'],
  temple_lantern:['Тёплый свет ламп','Тёплый свет помог восстановить силы.','assets/scenes/shrine.webp','glow'],
  temple_wind:['Холодный ветер','Холодный ветер пронизывает храм.','assets/backgrounds/star_temple.webp','wind'],
  temple_rest:['Укрытие под колоннами','Удалось немного отдохнуть под колоннами.','assets/backgrounds/star_temple.webp','glow'],
  temple_steps:['Осыпавшиеся ступени','Каменные ступени осыпались под ногами.','assets/backgrounds/star_temple.webp','impact'],
  temple_stars:['Мерцание созвездий','Над храмом мерцают звёзды.','assets/backgrounds/star_temple.webp','none']
 };
 function situation(s){return !s.ending&&s.node==='I03'?{title:'Тропический ливень',description:'Начался сильный дождь. Выбери, как продолжить путь.',art:'assets/events/rain.webp',effect:'rain'}:null}
 function eventCard(s,B){
  if(s.ending)return null;
  const list=[...B.events,...B.survival.events],lastId=s.events?.at(-1);
  let record=s.lastEvent;
  // Old saves had only an event ID and a log. Only show it if it is the latest recorded action; do not guess actual deltas.
  if(record===undefined&&lastId){const old=list.find(e=>e.id===lastId);if(old&&s.log?.at(-1)===old.text)record={id:lastId,node:s.node,seq:s.events.length,legacy:true}}
  if(!record||record.node!==s.node||record.id!==lastId)return null;
  const definition=list.find(e=>e.id===record.id);if(!definition)return null;
  const [title,description,art,effect]=eventArt[record.id]||(definition.title?[definition.title,definition.description,definition.art,definition.effect]:null)||[definition.text,'Последствия отражены в шкалах.',scene(s.node,s.region,false),'none'];
  const deltas=record.legacy?[]:[['energy',record.energy],['hp',record.hp]].filter(([,n])=>Number.isFinite(n)&&n!==0);
  const tone=deltas.some(([,n])=>n<0)?'danger':deltas.some(([,n])=>n>0)?'gain':'neutral';
  return {key:(s.id||s.seed)+':'+record.seq+':'+record.id,title,description,art:art.startsWith('assets/')?art:'assets/events/'+art+'.webp',effect,deltas,tone,legacy:!!record.legacy};
 }
 function route(s,i,Exp){
  const [label,next,,,tool,loot,kind]=Exp.nodes[s.node][2][i];
  const energy=Exp.choiceCost(s,i),damage=Exp.choiceDamage(s,i);
  const reason=Exp.choiceBlocked(s,i)?'Уже собрано':tool&&!Exp.has(s,tool)?'Нет предмета':Exp.exhausted(s)?'Энергия исчерпана':s.energy<energy?'Недостаточно энергии':'';
  const returning=next==='I10'||['I09','C06','V07','T07'].includes(next)&&!loot&&!tool;
  // A local action is illustrated by its current scene, not by the reward or a future discovery.
  const island=!s.region||s.region==='island';
  const location=returning?'I09':(kind==='secret'||kind?.startsWith('chart:'))?next:s.node==='I01'?next:island&&(tool||loot)?s.node:next;
  const art=returning?'assets/scenes/camp.webp':scene(location,s.region,false);
  const position=['50% 50%','76% 48%','24% 54%','62% 72%','38% 30%','90% 50%'][i%6];
  const piece=tool?s.bag.find(p=>p.id===tool):null;
  const charges=Number.isSafeInteger(piece?.charges)&&piece.charges>=0?piece.charges:null;
  return {index:i,label,tool,charges,energy,damage,reason,art,position,returning,variation:Exp.routeVariation?.(s,i)||null,ward:Exp.wardDiscount?.(s,i)||0,secret:kind==='secret'||!!kind?.startsWith('chart:')};
 }
 function used(s,C){return s.bag.reduce((n,p)=>{const [w,h]=C.dims(p.id,p.r);return n+w*h},0)}
 function supplies(s,Exp){return [
  ['provisions','+20 энергии · +10 здоровья',s.energy===100&&s.hp===100],
  ['water','+30 энергии',s.energy===100],['med','+35 здоровья',s.hp===100],
  ['thermos','+45 энергии',s.energy===100],['bandage','+20 здоровья',s.hp===100],
  ['battery','Зарядить фонарик',!s.bag.some(p=>p.id==='torch'&&p.charges<Exp.torchLimit(s))]
 ].filter(([id])=>Exp.has(s,id))}
 const JourneyView={scene,atmosphere,ambience,route,used,supplies,situation,eventCard};
 if(typeof module==='object')module.exports={JourneyView};else root.JourneyView=JourneyView;
})(typeof globalThis!=='undefined'?globalThis:this);
