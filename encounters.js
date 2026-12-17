(function(root){
'use strict';
// Optional encounters are separate from the existing automatic weather/hazard rolls.
const scenes='assets/scenes/',events='assets/events/',backgrounds='assets/backgrounds/';
const definitions=[
 {id:'island_shelter',region:'island',title:'Ливень на тропе',description:'Под кроной есть сухой уголок. С зонтом можно устроиться удобнее.',art:events+'rain.webp',options:[
  {label:'Переждать под кроной',energy:5,hp:3},{label:'Раскрыть зонт',tool:'umbrella',energy:10,hp:5}]},
 {id:'island_vines',region:'island',title:'Заросший тайник',description:'Между корнями виднеется обсидиановый наконечник.',art:scenes+'jungle.webp',options:[
  {label:'Разгрести корни руками',energy:-9,hp:-4,loot:'obsidian_point'},{label:'Расчистить ножом',tool:'knife',energy:-4,loot:'obsidian_point'}]},
 {id:'island_boulder',region:'island',title:'Камень с меткой',description:'Под осыпью заметна старая монета.',art:events+'rockfall.webp',options:[
  {label:'Разобрать осыпь',energy:-10,hp:-3,loot:'coin'},{label:'Подкопать лопатой',tool:'shovel',energy:-4,loot:'coin'}]},
 {id:'island_shade',region:'island',title:'Тихая поляна',description:'В тени можно восстановить силы. На соседних камнях видны необычные узоры.',art:events+'rest.webp',options:[
  {label:'Отдохнуть в тени',energy:10},{label:'Разглядеть окаменелость',tool:'binoculars',energy:-4,loot:'ammonite'}]},
 {id:'city_workshop',region:'city',title:'Заброшенная мастерская',description:'В груде глины блестит бронзовый медальон.',art:scenes+'market.webp',options:[
  {label:'Перебрать обломки',energy:-10,hp:-3,loot:'bronze_medal'},{label:'Расчистить в перчатках',tool:'gloves',energy:-5,loot:'bronze_medal'}]},
 {id:'city_niche',region:'city',title:'Ниша за кирпичной стеной',description:'За расшатанной кладкой скрыта хрустальная призма.',art:backgrounds+'lost_city.webp',options:[
  {label:'Осторожно снять кирпичи',energy:-13,hp:-5,loot:'crystal_prism'},{label:'Вскрыть нишу киркой',tool:'pickaxe',energy:-5,loot:'crystal_prism'}]},
 {id:'city_garden',region:'city',title:'Двор с фонтаном',description:'Здесь прохладно и безопасно. Можно отдохнуть или перевязать царапины.',art:backgrounds+'lost_city.webp',options:[
  {label:'Передохнуть',energy:12},{label:'Промыть ссадины',hp:9,energy:-3}]},
 {id:'city_balcony',region:'city',title:'Обвалившийся балкон',description:'На карнизе лежит маленький латунный реликварий.',art:backgrounds+'lost_city.webp',options:[
  {label:'Подняться по обломкам',energy:-13,hp:-6,loot:'reliquary'},{label:'Достать с крюком',tool:'grappling_hook',energy:-5,loot:'reliquary'}]},
 {id:'cave_spring',region:'caves',title:'Подземный источник',description:'Вода течёт по гладкому камню. Здесь можно немного восстановиться.',art:backgrounds+'crystal_caves.webp',options:[
  {label:'Передохнуть у источника',energy:11},{label:'Освежиться',energy:4,hp:8}]},
 {id:'cave_vein',region:'caves',title:'Кристальная жила',description:'Лунный камень почти отделился от породы.',art:backgrounds+'crystal_caves.webp',options:[
  {label:'Аккуратно вынуть руками',energy:-12,hp:-4,loot:'moonstone'},{label:'Отделить киркой',tool:'pickaxe',energy:-5,loot:'moonstone'}]},
 {id:'cave_dark',region:'caves',title:'Блеск в боковом тоннеле',description:'Среди камней виднеется аметистовая жеода.',art:scenes+'cave.webp',options:[
  {label:'Ощупать стену',energy:-13,hp:-5,loot:'amethyst_geode'},{label:'Посветить фонариком',tool:'torch',energy:-6,loot:'amethyst_geode'}]},
 {id:'cave_dusty',region:'caves',title:'Каменная осыпь',description:'Среди пыльных камней виден безопасный уступ.',art:events+'rockfall.webp',options:[
  {label:'Отдохнуть в укрытии',energy:7,hp:4},{label:'Подняться с верёвкой',tool:'rope',energy:12}]},
 {id:'temple_constellation',region:'temple',title:'Небесный указатель',description:'На каменной площадке оставлен звёздный жетон.',art:backgrounds+'star_temple.webp',options:[
  {label:'Осмотреть площадку',energy:-9,loot:'star_coin'},{label:'Рассмотреть в бинокль',tool:'binoculars',energy:-4,loot:'star_coin'}]},
 {id:'temple_lens',region:'temple',title:'Сломанный звёздный прибор',description:'Между деталями механизма видна небесная линза.',art:scenes+'shrine.webp',options:[
  {label:'Разобрать механизм',energy:-14,hp:-4,loot:'celestial_lens'},{label:'Подсветить фонариком',tool:'torch',energy:-6,loot:'celestial_lens'}]},
 {id:'temple_warmth',region:'temple',title:'Укрытие от холодного ветра',description:'За колоннами сохранилась ниша, защищённая от ветра.',art:backgrounds+'star_temple.webp',options:[
  {label:'Согреться в нише',energy:10,hp:3},{label:'Отдохнуть под зонтом',tool:'umbrella',energy:14,hp:4}]},
 {id:'temple_steps',region:'temple',title:'Смотровая площадка',description:'Над ступенями разбит каменный жёлоб. Можно отыскать упавший жетон.',art:backgrounds+'star_temple.webp',options:[
  {label:'Осмотреть ступени',energy:-11,hp:-5,loot:'star_coin'},{label:'Спуститься с верёвкой',tool:'rope',energy:-4,loot:'star_coin'}]}
];
const byId=Object.fromEntries(definitions.map(d=>[d.id,d]));
const excluded=new Set(['I01','I03','I09','I10','C01','C06','V01','V07','T01','T07']);
function hash(seed,node,salt=0){
 let h=(seed^salt)>>>0;
 for(const c of node)h=Math.imul(h^c.charCodeAt(0),0x45d9f3b)>>>0;
 h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;return (h^(h>>>16))>>>0;
}
function offer(s){
 if(s.encounterVersion!==1||s.encounterSeen||s.ending||excluded.has(s.node)||s.energy<12||s.hp<12||(s.explored?.length||0)<2)return null;
 const odds=s.explored.length>=3?75:55;
 if(hash(s.seed,s.node,0x236f21)%100>=odds)return null;
 const pool=definitions.filter(d=>d.region===s.region);if(!pool.length)return null;
 const def=pool[hash(s.seed,s.node,0x62a19f)%pool.length];
 s.encounterSeen=true;s.encounter={id:def.id,node:s.node,status:'offered'};return s.encounter;
}
function current(s){const e=s.encounter;return !s.ending&&e?.node===s.node?byId[e.id]||null:null}
function choices(s,api){
 const d=current(s);if(!d||s.encounter.status!=='offered'||s.pending||s.puzzle)return [];
 return d.options.map((o,index)=>{
  const energy=Math.max(0,Math.min(100,s.energy+(o.energy||0)))-s.energy,hp=Math.max(1,Math.min(100,s.hp+(o.hp||0)))-s.hp;
  const tool=o.tool&&s.bag.find(p=>p.id===o.tool);
  const reason=o.tool&&!api.has(s,o.tool)?'Нет предмета или заряда':
   o.loot&&s.bag.some(p=>p.id===o.loot)?'Уже есть в чемодане':
   (o.energy||0)<0&&s.energy+(o.energy||0)<5?'Недостаточно энергии':
   (o.hp||0)<0&&s.hp+(o.hp||0)<5?'Слишком мало здоровья':
   !o.loot&&energy<=0&&hp<=0?'Нет пользы сейчас':'';
  return {...o,index,energy,hp,reason,consumes:!!tool&&tool.charges!==null,lootName:o.loot?api.name(o.loot):null,toolName:o.tool?api.name(o.tool):null};
 });
}
function resolve(s,index,api){
 const d=current(s);
 if(!d||s.encounter.status!=='offered'||s.pending||s.puzzle)return false;
 if(index===-1){s.encounter={...s.encounter,status:'skipped'};s.log.push('Событие пропущено: '+d.title);return true}
 const o=choices(s,api).find(z=>z.index===index);
 if(!o||o.reason)return false;
 if(o.tool)api.spend(s,o.tool);
 s.energy+=o.energy;s.hp+=o.hp;
 s.encounter={...s.encounter,status:'resolved',label:o.label,energy:o.energy,hp:o.hp,tool:o.tool||null,consumed:o.consumes,loot:o.loot||null};
 s.log.push(d.title+': '+o.label+(o.energy?' · '+(o.energy>0?'+':'')+o.energy+' энергии':'')+(o.hp?' · '+(o.hp>0?'+':'')+o.hp+' здоровья':''));
 if(o.loot){s.pending=o.lootName;api.recordFind(s,s.pending);s.log.push('Найдено: '+s.pending)}
 return true;
}
function leave(s){if(s.encounter?.status==='offered')s.log.push('Событие пропущено: '+(byId[s.encounter.id]?.title||'неизвестное'));s.encounter=null}
const EncounterCore={definitions,byId,offer,current,choices,resolve,leave};
if(typeof module==='object')module.exports={EncounterCore};else root.EncounterCore=EncounterCore;
})(typeof globalThis!=='undefined'?globalThis:this);
