(function(root){
'use strict';
const LC=typeof module==='object'?require('./loot-catalog.js').LootCatalog:root.LootCatalog;
const C=typeof module==='object'?require('./inventory.js').Core:root.Core;
const regions=['island','city','caves','temple'];
const names={island:'Таинственный остров',city:'Затерянный город',caves:'Кристальные пещеры',temple:'Храм звёзд'};
const success=new Set(['Успешное возвращение','Секретное возвращение']);
const entries=new Map(LC.entries.map(e=>[e.id,e]));
const reward=180,xp=150;
const unlocked=p=>Number(p.owned?.star_navigator)>0;
function trips(p){
 const seen=new Set();
 return (p.history||[]).filter(t=>{
  if(!success.has(t.ending)||t.reward?.qualified!==true||!regions.includes(t.region))return false;
  if(t.tripId){if(seen.has(t.tripId))return false;seen.add(t.tripId)}
  return true;
 });
}
function loot(rows,region){return new Set(rows.flatMap(t=>Array.isArray(t.loot)?t.loot:[]).filter(id=>C.get(id)?.loot&&(!region||entries.get(id)?.region===region)))}
function delivered(p){return new Set([...Object.keys(p.delivered||{}).filter(id=>p.delivered[id]===true),...Object.keys(p.owned||{}).filter(id=>p.owned[id]>0),...(p.history||[]).flatMap(t=>Array.isArray(t.loot)?t.loot:[])])}
function strong(t){return Number.isSafeInteger(t.finalHp)&&t.finalHp>=75&&t.finalHp<=100&&Number.isSafeInteger(t.finalEnergy)&&t.finalEnergy>=10&&t.finalEnergy<=100&&loot([t]).size>0}
const goal=(label,count,target)=>({label,count:Math.min(count,target),target,done:count>=target});
function atlas(p){
 const finds=delivered(p),rows=trips(p);
 const cards=regions.map(region=>{
  const catalog=LC.entries.filter(e=>e.region===region),secrets=catalog.filter(e=>e.pool===region+'_secret'),regional=rows.filter(t=>t.region===region);
  const goals=[goal('Реликвии регионального каталога',catalog.filter(e=>finds.has(e.id)).length,6),goal('Уникальные находки из тайников',secrets.filter(e=>finds.has(e.id)).length,secrets.length),goal('Безопасные возвращения с находкой',regional.filter(strong).length,3)];
  return {region,name:names[region],goals,done:goals.every(g=>g.done)};
 });
 return {cards,count:cards.filter(c=>c.done).length,total:cards.length};
}
function dateNumber(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return NaN;const n=Date.parse(value+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:NaN}
function week(today){
 const n=dateNumber(today);if(!Number.isFinite(n))return null;
 const monday=n-((new Date(n).getUTCDay()+6)%7)*86400000;
 return {start:new Date(monday).toISOString().slice(0,10),end:new Date(monday+6*86400000).toISOString().slice(0,10),region:regions[((Math.floor(monday/604800000)%4)+4)%4]};
}
function weekly(p,today){
 const period=week(today);if(!period)return null;
 const rows=trips(p).filter(t=>Number.isFinite(dateNumber(t.completedDay))&&t.completedDay>=period.start&&t.completedDay<=today);
 const goals=[goal('Результативные поездки в выбранный регион',rows.filter(t=>t.region===period.region).length,2),goal('Разные регионы',new Set(rows.map(t=>t.region)).size,3),goal('Разные реликвии за неделю',loot(rows).size,4)];
 const last=p.mastery?.lastWeek||'',claimed=last===period.start,blocked=last>period.start;
 return {...period,name:names[period.region],goals,reward,xp,claimed,blocked,ready:unlocked(p)&&!claimed&&!blocked&&goals.every(g=>g.done)};
}
function claim(p,today){const w=weekly(p,today);if(!w?.ready)return null;const n=JSON.parse(JSON.stringify(p));n.mastery={...n.mastery,lastWeek:w.start};n.coins+=reward;n.xp+=xp;return n}
root.Mastery={unlocked,atlas,weekly,claim,week,regions,strong};
})(typeof module==='object'?module.exports:window);
