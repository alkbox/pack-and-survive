(function(root){
'use strict';
// The dossier is reconstructed from delivered evidence, not from discoveries left behind.
// No new currencies, reward claims, save keys or chapter gates.
const stages=[
 {id:'compass',art:'odd_compass',region:'island',need:['odd_compass'],title:'Стрелка не на север',hint:'Храм острова · фонарик',reveal:'Стрелка указывает на неизвестный знак. Такой же знак высечен на стене храма.'},
 {id:'seal',art:'seal_complete',region:'island',need:['seal_sun','seal_moon','seal_star'],title:'Три знака печати',hint:'Собери осколки древней печати.',reveal:'Солнце, Луна и Звезда образуют один символ. Печать открыла путь к городу.',museum:'seal'},
 {id:'map',art:'map_complete',region:'city',need:['map_west','map_east','map_north','map_south'],title:'Карта скрытого пути',hint:'Собери четыре части карты города.',reveal:'Линии карты сходятся под горой. Древние картографы отмечали источник сигнала.',museum:'map'},
 {id:'core',art:'astral_core',region:'caves',need:['astral_core'],title:'Сердце механизма',hint:'Зал астрального механизма · фонарик',reveal:'Ядро откликается на стрелку компаса. Это источник энергии древнего устройства.',museum:'core'},
 {id:'navigator',art:'star_navigator',region:'temple',need:['star_navigator'],title:'Координаты звёзд',hint:'Святилище небесного свода · загадка созвездий',reveal:'Навигатор переводит звёздные символы в координаты за пределами известной карты.',museum:'navigator'}
];
const byId=Object.fromEntries(stages.map(x=>[x.id,x]));
function evidence(p={}){
 return new Set([...Object.keys(p.delivered||{}).filter(id=>p.delivered[id]),...Object.keys(p.owned||{}).filter(id=>Number(p.owned[id])>0),...(Array.isArray(p.history)?p.history:[]).flatMap(t=>Array.isArray(t?.loot)?t.loot:[])]);
}
function state(p={}){
 const known=evidence(p),rows=stages.map(d=>{const count=d.need.filter(id=>known.has(id)).length;return {...d,count,total:d.need.length,done:count===d.need.length}});
 const count=rows.filter(d=>d.done).length;
 return {rows,count,total:rows.length,next:rows.find(d=>!d.done)||null,complete:count===rows.length};
}
function gained(before,after){
 const was=new Set(state(before).rows.filter(d=>d.done).map(d=>d.id));
 return state(after).rows.filter(d=>d.done&&!was.has(d.id)).map(d=>d.id);
}
// Epilogue and mastery trials are derived from real receipts, including legacy history.
const LC=typeof module==='object'?require('./loot-catalog.js').LootCatalog:root.LootCatalog;
const tourRegions=['island','city','caves','temple'];
const tourRule='Вернись с редкой или более ценной находкой региона, сохранив не менее 60 здоровья и 10 энергии.';
const finale='Компас оказался указателем звёздной сети. Печать открыла город, карта привела к ядру, а навигатор восстановил координаты. Тайна четырёх земель раскрыта.';
function grandTour(p={}){
 const unlocked=state(p).complete,done=new Set(),seen=new Set();
 if(unlocked)for(const t of p.history||[]){
  if(t?.tripId){if(seen.has(t.tripId))continue;seen.add(t.tripId)}
  if(!['Успешное возвращение','Секретное возвращение'].includes(t?.ending)||t.reward?.qualified!==true||!tourRegions.includes(t.region))continue;
  if(!Number.isSafeInteger(t.finalHp)||t.finalHp<60||t.finalHp>100||!Number.isSafeInteger(t.finalEnergy)||t.finalEnergy<10||t.finalEnergy>100)continue;
  if(Array.isArray(t.loot)&&t.loot.some(id=>LC.byId[id]?.region===t.region&&['rare','epic','legendary'].includes(LC.tier(id))))done.add(t.region);
 }
 const rows=tourRegions.map(region=>({region,done:done.has(region)}));
 return {unlocked,rows,count:done.size,total:rows.length,complete:unlocked&&done.size===rows.length,next:rows.find(x=>!x.done)||null};
}
const StoryArc={stages,byId,evidence,state,gained,grandTour,tourRule,finale};
if(typeof module==='object')module.exports={StoryArc};else root.StoryArc=StoryArc;
})(typeof globalThis!=='undefined'?globalThis:this);
