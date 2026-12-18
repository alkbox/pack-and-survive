(function(root){
'use strict';
const regions={
 island:{loot:'red_coral',tool:'knife',art:'assets/scenes/jungle.webp'},
 city:{loot:'sundial',tool:'gloves',art:'assets/backgrounds/lost_city.webp'},
 caves:{loot:'fern_fossil',tool:'pickaxe',art:'assets/backgrounds/crystal_caves.webp'},
 temple:{loot:'star_ruler',tool:'torch',art:'assets/backgrounds/star_temple.webp'}
};
const conditions={
 fatigue:{title:'Тяжёлый маршрут',text:'Исследовательские переходы: +3 к расходу энергии',energy:3,hp:0,art:'assets/events/heat.webp'},
 hazard:{title:'Опасный маршрут',text:'Исследовательские переходы: −3 здоровья',energy:0,hp:3,art:'assets/events/rockfall.webp'}
};
const exits=new Set(['I09','I10','C06','V07','T07']);
const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
function offer(profile,day,unlocked,completed){
 if(completed<3||!validDay(day))return null;
 const eligible=Object.keys(regions).filter(r=>unlocked.includes(r));if(!eligible.length)return null;
 const h=hash(day+'-alkor62'),region=eligible[h%eligible.length],condition=(h>>>12)%2?'hazard':'fatigue';
 const used=(profile.history||[]).some(t=>validDay(t.specialDay)&&t.specialDay>=day);
 return {day,region,condition,used};
}
function valid(spec){return !!spec&&validDay(spec.day)&&Object.hasOwn(regions,spec.region)&&Object.hasOwn(conditions,spec.condition)}
function same(a,b){return valid(a)&&valid(b)&&a.day===b.day&&a.region===b.region&&a.condition===b.condition&&!a.used&&!b.used}
function enable(s,spec){if(!valid(spec)||spec.used||s.region!==spec.region||s.ending||s.special||s.explored?.length)return false;s.special={day:spec.day,region:spec.region,condition:spec.condition};return true}
function active(s){return valid(s?.special)&&s.region===s.special.region?s.special:null}
function extra(s,route){const spec=active(s);return spec&&route&&route[2]>0&&!exits.has(route[1])?conditions[spec.condition]:null}
function progress(s){return Math.min(2,new Set((s.explored||[]).filter(n=>!exits.has(n))).size)}
function cacheReady(s){return !!active(s)&&!s.ending&&!s.encounterSeen&&progress(s)>=2&&!exits.has(s.node)&&s.energy>=12&&s.hp>=12}
const SpecialExpedition={regions,conditions,offer,same,valid,enable,active,extra,progress,cacheReady};
if(typeof module==='object')module.exports={SpecialExpedition};else root.SpecialExpedition=SpecialExpedition;
})(typeof globalThis!=='undefined'?globalThis:this);
