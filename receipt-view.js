(function(root){
'use strict';
const C=typeof module==='object'?require('./inventory.js').Core:root.Core;
const LC=typeof module==='object'?require('./loot-catalog.js').LootCatalog:root.LootCatalog;
const outcomes={
 'Успешное возвращение':{tone:'success',text:'Результативная поездка'},
 'Секретное возвращение':{tone:'success',text:'Результативная поездка'},
 'Досрочное возвращение':{tone:'retreat',text:'Досрочное возвращение'},
 'Эвакуация':{tone:'retreat',text:'Эвакуация'},
 'Экспедиция провалена':{tone:'failed',text:'Спасательная эвакуация'}
};
const integer=v=>Number.isSafeInteger(v)&&v>=0;
function model(s,reward){
 const outcome=outcomes[s.ending]||{tone:'retreat',text:'Экспедиция завершена'};
 const saved=!!reward,modern=Array.isArray(reward?.firstDelivered)||Array.isArray(reward?.newExhibits);
 const fresh=new Set(Array.isArray(reward?.firstDelivered)?reward.firstDelivered:Array.isArray(reward?.newExhibits)?reward.newExhibits:[]);
 const ids=[...new Set((s.bag||[]).filter(p=>C.get(p.id)?.loot).map(p=>p.id))];
 const finds=ids.map(id=>({id,name:C.get(id).name,tier:LC.tier(id),status:!saved||!modern?'unknown':fresh.has(id)?'new':'repeat'}));
 const order={new:0,unknown:1,repeat:2},tiers={story:0,legendary:1,epic:2,rare:3,uncommon:4,common:5};
 finds.sort((a,b)=>order[a.status]-order[b.status]||tiers[a.tier]-tiers[b.tier]);
 const stats=[];
 if(Array.isArray(s.explored))stats.push({label:'Исследовано мест',value:new Set(s.explored).size,icon:'journal'});
 if(integer(s.hp))stats.push({label:'Здоровье',value:s.hp+'/100',icon:'heart'});
 if(integer(s.energy))stats.push({label:'Энергия',value:s.energy+'/100',icon:'energy'});
 const lines=[['Маршрут',reward?.base],['Исследование',reward?.exploration],['Находки',reward?.finds],['Новые экспонаты',reward?.discovery]].filter(([,n])=>integer(n)&&n>0);
 const breakdown=saved&&lines.length>0&&lines.reduce((sum,[,n])=>sum+n,0)===reward.coins?lines:[];
 const lost=[...new Set(Array.isArray(s.lostLoot)?s.lostLoot:[])].filter(id=>C.get(id)?.loot&&!ids.includes(id)).map(id=>({id,name:C.get(id).name,tier:LC.tier(id)}));
 let text=outcome.text,tone=outcome.tone,description='';
 if(!saved){tone='warning';text='Награда не сохранена';description='Повтори сохранение, чтобы завершить экспедицию.'}
 else if(outcome.tone==='failed')description='Награда за маршрут не начисляется. Постоянное снаряжение и сюжетные находки сохранены.';
 else if(outcome.tone==='retreat')description='Монеты за маршрут не начислены, упакованные находки сохранены.';
 else if(reward.qualified===false){tone='retreat';text='Короткий маршрут';description='Поездка не засчитана для улучшения чемодана.'}
 else if(reward.qualified===true)description='Поездка засчитана для улучшения чемодана.';
 else{text='Экспедиция завершена';description=''}
 return {saved,tone,text,description,coins:reward?.coins,xp:reward?.xp,finds,newCount:modern?finds.filter(x=>x.status==='new').length:null,lost,stats,breakdown};
}
function render(parent,vm,api){
 const {add,picture}=api;
 const status=add('div','',parent);status.className='receipt-status';status.dataset.tone=vm.tone;
 add('strong',vm.text,status);if(vm.description)add('p',vm.description,status);
 const row=add('div','',parent);row.className='trip-reward-line';
 if(vm.saved){
  for(const [value,label,icon] of [[vm.coins,'Монеты','coins'],[vm.xp,'Опыт','trophy']]){
   const stat=add('div','',row);picture(stat,'assets/ui/hud/'+icon+'.webp','','exp-reward-icon');add('strong','+'+value,stat);add('small',label,stat);
  }
  if(vm.breakdown.length){
   const details=add('details','',parent);details.className='receipt-breakdown';add('summary','Состав награды',details);
   for(const [label,value] of vm.breakdown){const line=add('div','',details);add('span',label,line);add('strong','+'+value,line)}
  }
 }else row.hidden=true;
 if(vm.stats.length){
  const grid=add('div','',parent);grid.className='receipt-stats';
  for(const stat of vm.stats){const tile=add('div','',grid);picture(tile,stat.icon==='journal'?'assets/ui/journal.png':'assets/ui/hud/'+stat.icon+'.webp','','receipt-stat-icon');add('strong',String(stat.value),tile);add('small',stat.label,tile)}
 }
 return row;
}
function renderFinds(parent,vm,api){
 const {add,picture,itemSrc}=api;
 const header=add('h2','',parent);header.className='hud-gallery-title';picture(header,'assets/ui/hud/chest.webp','','hud-gallery-icon');add('span',(vm.saved?'Привезённые находки':'Упакованные находки')+' · '+vm.finds.length,header);
 if(vm.newCount>0){const count=add('p','Впервые доставлено: '+vm.newCount,parent);count.className='receipt-new-count'}
 if(vm.finds.length){
  const slots=add('div','',parent);slots.className='receipt-loot-grid';
  for(const item of vm.finds){const tile=add('article','',slots);tile.className='receipt-loot rarity-'+item.tier;tile.dataset.discovery=item.status;picture(tile,itemSrc(item.id),'','receipt-loot-art');add('strong',item.name,tile);add('small',LC.rarity[item.tier].label,tile);
   if(item.status!=='unknown'){const badge=add('span',item.status==='new'?'Новая находка':'Повторная находка',tile);badge.className='receipt-loot-badge'}
  }
 }else add('p','Пока нет находок',parent);
 if(vm.lost.length){
  const loss=add('section','',parent);loss.className='receipt-lost';add('h3','Потерянные находки · '+vm.lost.length,loss);
  const items=add('div','',loss);items.className='receipt-loss-grid';
  for(const item of vm.lost){const tile=add('div','',items);picture(tile,itemSrc(item.id),'','receipt-loss-art');add('small',item.name,tile)}
 }
}
root.ReceiptView={model,render,renderFinds};
})(typeof module==='object'?module.exports:window);
