(function(root){
'use strict';
const LC=typeof module==='object'?require('./loot-catalog.js').LootCatalog:root.LootCatalog;
const pool=id=>LC.pools[id].map(e=>e.id);
const definitions=[
 {id:'island_treasures',name:'Сокровища острова',region:'Остров',hint:'Пляж, корабль, пещера и храм',items:['coin','ring','shell','crystal','vase'],coins:1000,xp:200},
 {id:'captain',name:'Наследие капитана',region:'Остров',hint:'Каюта капитана на затонувшем корабле',items:pool('wreck'),coins:750,xp:150},
 {id:'jungle',name:'Тайны джунглей',region:'Остров',hint:'Заброшенный лагерь на тропе',items:pool('jungle'),coins:950,xp:200},
 {id:'shrine',name:'Сокровища храма',region:'Остров',hint:'Храмовая сокровищница · фонарик',items:pool('shrine'),coins:1400,xp:300},
 {id:'compass',name:'Загадка компаса',region:'Остров и город',hint:'Тайник хранителя, ущелье, храм и обсерватория',items:['odd_compass','map','idol','ancient_key','astrolabe'],coins:2200,xp:500},
 {id:'market',name:'Мастера древнего города',region:'Город',hint:'Кладовая ремесленника',items:pool('market'),coins:1200,xp:250},
 {id:'archive',name:'Хранители звёзд',region:'Город',hint:'Запечатанный подземный архив · фонарик',items:pool('archive'),coins:1550,xp:350},
 {id:'palace',name:'Царская сокровищница',region:'Город',hint:'Дворец · верёвка',items:pool('palace'),coins:1750,xp:400},
 {id:'cavern',name:'Свет подземелий',region:'Пещеры',hint:'Кристальные ниши и залежи · фонарик или кирка',items:pool('cavern'),coins:2000,xp:450},
 {id:'temple',name:'Наследие звездочётов',region:'Храм звёзд',hint:'Зал колонн, небесная библиотека и сокровищница · фонарик, кирка или бинокль',items:pool('temple'),coins:2800,xp:650},
 {id:'island_secrets',name:'Тайники первопроходцев',region:'Остров',hint:'Компас на тропе и бинокль у корабля',items:pool('island_secret'),coins:700,xp:140},
 {id:'city_secrets',name:'Забытые ремесленники',region:'Город',hint:'Бинокль в квартале ремесленников и нож в архиве',items:pool('city_secret'),coins:950,xp:210},
 {id:'caves_secrets',name:'Глубины подземной реки',region:'Пещеры',hint:'Фонарик в галерее и крюк-кошка у реки',items:pool('caves_secret'),coins:1200,xp:270},
 {id:'temple_secrets',name:'Небесные реликвии',region:'Храм звёзд',hint:'Бинокль у колонн и подзорная труба в библиотеке',items:pool('temple_secret'),coins:1800,xp:380}
];
const byId=Object.fromEntries(definitions.map(d=>[d.id,d]));
const byItem=Object.fromEntries(definitions.flatMap(d=>d.items.map(id=>[id,d.id])));
const clone=p=>JSON.parse(JSON.stringify(p));
const count=(p,id)=>Number.isSafeInteger(p.owned?.[id])&&p.owned[id]>0?p.owned[id]:0;
function claimed(p,id){return !!(byId[id]&&p.collections?.[id]?.claimed===true)}
function status(p,id){
 const d=byId[id];if(!d)return null;
 const owned=d.items.filter(i=>count(p,i)>0),missing=d.items.filter(i=>count(p,i)===0),done=claimed(p,id);
 return {id,owned,missing,total:d.items.length,complete:missing.length===0,claimed:done,ready:!done&&missing.length===0};
}
function summary(p){const states=definitions.map(d=>status(p,d.id));return {total:states.length,claimed:states.filter(s=>s.claimed).length,ready:states.filter(s=>s.ready).length}}
function reserve(p,id){return byItem[id]&&claimed(p,byItem[id])?1:0}
function claim(p,id){
 const d=byId[id],st=status(p,id);if(!d||!st.ready)return null;
 const n=clone(p);n.collections??={};n.collections[id]={claimed:true,coins:d.coins,xp:d.xp};n.coins+=d.coins;n.xp+=d.xp;return n;
}
function saleInfo(p,id,prices){
 const amount=prices[id],owned=count(p,id),reserved=reserve(p,id),setId=byItem[id];
 return {owned,reserved,amount,allowed:Number.isSafeInteger(amount)&&amount>0&&owned>reserved,last:owned===1&&!reserved&&!!setId,setId};
}
function sell(p,id,prices,allowLast=false){
 const r=saleInfo(p,id,prices);if(!r.allowed||(r.last&&!allowLast))return null;
 const n=clone(p);n.owned[id]--;n.seen??={};n.seen[id]=true;n.coins+=r.amount;return n;
}
root.Collections={definitions,byId,byItem,status,summary,reserve,claim,saleInfo,sell};
})(typeof module==='object'?module.exports:window);
