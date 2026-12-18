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
// New events are tied to the scene and never replace a saved encounter.
definitions.push(
 {id:'island_fishing',region:'island',nodes:['I06','I15','I17'],title:'Рыбацкий ящик',description:'В ящике остался зуб акулы. Верёвка поможет подтянуть крышку.',art:scenes+'shore.webp',options:[
  {label:'Поднять крышку',energy:-9,hp:-2,loot:'shark_tooth'},{label:'Подтянуть верёвкой',tool:'rope',energy:-4,loot:'shark_tooth'}]},
 {id:'island_coral',region:'island',nodes:['I02','I04','I08','I12','I13'],title:'Следы древнего моря',description:'В мягкой породе виден аммонит.',art:scenes+'cave.webp',options:[
  {label:'Освободить находку',energy:-11,hp:-3,loot:'ammonite'},{label:'Аккуратно извлечь киркой',tool:'pickaxe',energy:-5,loot:'ammonite'}]},
 {id:'city_courtyard',region:'city',nodes:['C02','C05','C07'],title:'Крытый двор',description:'Старая арка защищает от солнца. Здесь можно отдохнуть.',art:backgrounds+'lost_city.webp',options:[
  {label:'Передохнуть',energy:9},{label:'Промыть ссадины',hp:7,energy:-2}]},
 {id:'city_glaze',region:'city',nodes:['C03','C04','C08'],title:'Ящик архивариуса',description:'Между табличками сохранилась костяная флейта.',art:scenes+'shrine.webp',options:[
  {label:'Разобрать содержимое',energy:-9,hp:-2,loot:'bone_flute'},{label:'Подсветить фонариком',tool:'torch',energy:-4,loot:'bone_flute'}]},
 {id:'cave_ledge',region:'caves',nodes:['V03','V05','V09'],title:'Выступ над рекой',description:'На сухом выступе лежит лунный камень.',art:scenes+'cave.webp',options:[
  {label:'Дотянуться до камня',energy:-10,hp:-4,loot:'moonstone'},{label:'Достать с крюком',tool:'grappling_hook',energy:-4,loot:'moonstone'}]},
 {id:'cave_breath',region:'caves',nodes:['V02','V04','V06','V08'],title:'Сухая камера',description:'В боковой камере теплее, чем в тоннеле.',art:backgrounds+'crystal_caves.webp',options:[
  {label:'Передохнуть',energy:9},{label:'Отдохнуть в укрытии',energy:5,hp:5}]},
 {id:'temple_mosaic',region:'temple',nodes:['T02','T04','T08'],title:'Мозаика паломников',description:'В трещине мозаики лежит звёздный жетон.',art:backgrounds+'star_temple.webp',options:[
  {label:'Осмотреть трещину',energy:-9,hp:-2,loot:'star_coin'},{label:'Расчистить ножом',tool:'knife',energy:-4,loot:'star_coin'}]},
 {id:'temple_niche',region:'temple',nodes:['T03','T05','T06','T09'],title:'Зал тишины',description:'Внутренние стены защищают от горного ветра.',art:scenes+'shrine.webp',options:[
  {label:'Передохнуть',energy:10},{label:'Отдохнуть в укрытии',energy:5,hp:5}]}
);
const preferred={
 island_shelter:['I02','I04'],island_vines:['I02','I04','I11'],island_boulder:['I04','I08','I13'],island_shade:['I02','I07'],
 city_workshop:['C02','C07'],city_niche:['C04','C05','C08'],city_garden:['C02','C05'],city_balcony:['C03','C05'],
 cave_spring:['V03','V05','V09'],cave_vein:['V02','V04','V08'],cave_dark:['V04','V06'],cave_dusty:['V02','V05'],
 temple_constellation:['T02','T04'],temple_lens:['T03','T05','T06'],temple_warmth:['T02','T04'],temple_steps:['T04','T05']
};
const byId=Object.fromEntries(definitions.map(d=>[d.id,d]));
const excluded=new Set(['I01','I03','I09','I10','C01','C06','V01','V07','T01','T07']);
function hash(seed,node,salt=0){
 let h=(seed^salt)>>>0;
 for(const c of node)h=Math.imul(h^c.charCodeAt(0),0x45d9f3b)>>>0;
 h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;return (h^(h>>>16))>>>0;
}
function offer(s){
 if(![1,2].includes(s.encounterVersion)||s.encounterSeen||s.ending||excluded.has(s.node)||s.energy<12||s.hp<12||(s.explored?.length||0)<2)return null;
 const odds=s.explored.length>=3?75:55;
 if(hash(s.seed,s.node,0x236f21)%100>=odds)return null;
 const eligible=definitions.filter(d=>d.region===s.region&&(!d.nodes||(s.encounterVersion===2&&d.nodes.includes(s.node))));
 const pool=s.encounterVersion===2?eligible.flatMap(d=>(d.nodes||preferred[d.id]||[]).includes(s.node)?[d,d,d]:[d]):eligible;
 if(!pool.length)return null;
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
