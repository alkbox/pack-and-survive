(function(root){
'use strict';
const LC=typeof module==='object'?require('./loot-catalog.js').LootCatalog:root.LootCatalog;
const C=typeof module==='object'?require('./inventory.js').Core:root.Core;
const Arc=typeof module==='object'?require('./story-arc.js').StoryArc:root.StoryArc;
const Collections=typeof module==='object'?require('./collections.js').Collections:root.Collections;
// Career rewards are cosmetics, never another source of coin inflation.
const definitions=[
 ['rookie','Первооткрыватель','Результативные экспедиции',3,'trips','compass','bronze'],
 ['veteran','Бывалый странник','Результативные экспедиции',20,'trips','sextant','silver'],
 ['legend','Легенда экспедиций','Результативные экспедиции',60,'trips','star_wand','gold'],
 ['archaeologist','Археолог','Разные несюжетные находки',15,'relics','ammonite','bronze'],
 ['rarities','Собиратель редкостей','Разные редкие и более ценные находки',8,'rare','jade_scarab','silver'],
 ['myth','Охотник за легендами','Разные легендарные находки',4,'legendary','night_reliquary','gold'],
 ['storm','Покоритель стихии','Результативные особые экспедиции',5,'special','star_ruler','gold'],
 ['curator','Куратор музея','Награды за разные коллекции',5,'collections','gold_bird','silver'],
 ['worlds','Путешественник четырёх земель','Разные регионы с результативной поездкой',4,'regions','odd_compass','gold'],
 ['tracker','Следопыт','Результативные поездки с четырьмя исследованными точками и находкой',10,'long','ship_bell','silver'],
 ['guardian','Хранитель четырёх земель','Испытания Большого путешествия',4,'tour','star_navigator','gold']
].map(([id,title,goal,target,metric,art,grade])=>({id,title,goal,target,metric,art,grade}));
const byId=Object.fromEntries(definitions.map(d=>[d.id,d])),success=new Set(['Успешное возвращение','Секретное возвращение']),regions=['island','city','caves','temple'];
const clone=p=>JSON.parse(JSON.stringify(p));
function read(p){
 const raw=p.achievements||{},claimed=Object.fromEntries(definitions.filter(d=>raw.claimed?.[d.id]===true).map(d=>[d.id,true]));
 return {claimed,active:Object.hasOwn(claimed,raw.active)?raw.active:null};
}
function rows(p){
 const seen=new Set();return (p.history||[]).filter(t=>{
  if(!success.has(t.ending)||t.reward?.qualified===false)return false;
  if(typeof t.tripId==='string'&&t.tripId){if(seen.has(t.tripId))return false;seen.add(t.tripId)}return true;
 });
}
function delivered(p){
 const ids=new Set([...Object.keys(p.delivered||{}).filter(id=>p.delivered[id]),...Object.keys(p.owned||{}).filter(id=>Number(p.owned[id])>0),...(p.history||[]).flatMap(t=>Array.isArray(t.loot)?t.loot:[])]);
 return [...ids].filter(id=>C.get(id)?.loot&&LC.tier(id)!=='story');
}
function metrics(p){
 const trips=rows(p),finds=delivered(p);
 return {tour:Arc.grandTour(p).count,trips:trips.length,relics:finds.length,rare:finds.filter(id=>['rare','epic','legendary'].includes(LC.tier(id))).length,
 legendary:finds.filter(id=>LC.tier(id)==='legendary').length,special:new Set(trips.filter(t=>/^\d{4}-\d{2}-\d{2}$/.test(t.specialDay||'')).map(t=>t.specialDay)).size,
 collections:Collections.definitions.filter(d=>p.collections?.[d.id]?.claimed===true).length,regions:new Set(trips.map(t=>t.region).filter(r=>regions.includes(r))).size,
 long:trips.filter(t=>Number.isSafeInteger(t.exploredCount)&&t.exploredCount>=4&&Array.isArray(t.loot)&&t.loot.some(id=>C.get(id)?.loot)).length};
}
function summary(p){
 const m=metrics(p),state=read(p),list=definitions.map(d=>({...d,count:Math.min(d.target,m[d.metric]),claimed:!!state.claimed[d.id],ready:!state.claimed[d.id]&&m[d.metric]>=d.target,active:d.id===state.active}));
 return {list,total:list.length,claimed:list.filter(d=>d.claimed).length,ready:list.filter(d=>d.ready).length,active:state.active?byId[state.active]:null};
}
function claim(p,id){
 const d=summary(p).list.find(x=>x.id===id);if(!d?.ready)return null;
 const n=clone(p),a=read(n);a.claimed[id]=true;if(!a.active)a.active=id;n.achievements=a;return n;
}
function equip(p,id){
 const a=read(p);if(id!==null&&!Object.hasOwn(a.claimed,id)||a.active===id)return null;
 const n=clone(p);n.achievements={...a,active:id};return n;
}
function newlyReady(before,after){
 const ready=new Set(summary(before).list.filter(d=>d.ready||d.claimed).map(d=>d.id));
 return summary(after).list.filter(d=>d.ready&&!ready.has(d.id)).map(d=>d.id);
}
const Achievements={definitions,byId,read,metrics,summary,claim,equip,newlyReady};
if(typeof module==='object')module.exports={Achievements};else root.Achievements=Achievements;
})(typeof globalThis!=='undefined'?globalThis:this);
