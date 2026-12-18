(function(root){
'use strict';
const C=typeof module==='object'?require('./inventory.js').Core:root.Core;
const energy={id:'energy',label:'Запас энергии',items:['water','thermos','provisions']};
const health={id:'health',label:'Восстановление здоровья',items:['med','bandage']};
const light={id:'light',label:'Освещение',items:['torch']};
const climb={id:'climb',label:'Преодоление препятствий',items:['rope','grappling_hook']};
const plans={
 island:{tip:'Длинные тропы и переменчивая погода.',reserve:4,groups:[energy,health,{id:'tools',label:'Полевые инструменты',items:['knife','shovel','rope']}]},
 city:{tip:'Переходы требуют на 20% больше энергии.',reserve:6,groups:[energy,health,{id:'tools',label:'Инструменты для руин',items:['rope','pickaxe','torch']}]},
 caves:{tip:'Переходы требуют на 35% больше энергии.',reserve:6,groups:[energy,health,light,climb]},
 temple:{tip:'Переходы требуют на 50% больше энергии.',reserve:6,groups:[energy,health,light,climb]}
};
function grid(placed,size){
 const blocked=new Set();
 for(const p of placed){
  if(!C.get(p.id))continue;
  const [w,h]=C.dims(p.id,p.r);
  for(let y=p.y;y<p.y+h;y++)for(let x=p.x;x<p.x+w;x++)if(x>=0&&y>=0&&x<size.w&&y<size.h)blocked.add(y*size.w+x);
 }
 return blocked;
}
function hasRoom(blocked,size,w,h){
 for(let y=0;y+h<=size.h;y++)for(let x=0;x+w<=size.w;x++){
  let valid=true;for(let j=y;j<y+h&&valid;j++)for(let i=x;i<x+w;i++)if(blocked.has(j*size.w+i)){valid=false;break}
  if(valid)return true;
 }
 return false;
}
function review(region,placed,size,api){
 const plan=plans[region]||plans.island,blocked=grid(placed,size),free=size.w*size.h-blocked.size;
 const groups=plan.groups.map(g=>{
  const choices=g.items.map(id=>{
   const owned=!!api.owned(id),charge=api.charge(id),available=owned&&(charge===null||Number.isFinite(charge)&&charge>0);
   const item=C.get(id),packed=available&&placed.some(p=>p.id===id);
   return {id,name:item.name,available,packed,charge,fit:available&&(packed||hasRoom(blocked,size,item.w,item.h)||hasRoom(blocked,size,item.h,item.w))};
  });
  const packed=choices.find(c=>c.packed),stock=choices.find(c=>c.available&&c.fit)||choices.find(c=>c.available);
  return {...g,choices,selected:packed||stock||null,state:packed?'packed':stock?stock.fit?'stock':'tight':'unavailable'};
 });
 return {tip:plan.tip,groups,free,total:size.w*size.h,reserve:plan.reserve,largeFit:hasRoom(blocked,size,2,2),ready:groups.filter(g=>g.state==='packed').length};
}
const rendered=new WeakMap();
function render(panel,state,api){
 if(!panel)return;
 const signature=JSON.stringify(state);if(rendered.get(panel)===signature)return;rendered.set(panel,signature);
 const doc=panel.ownerDocument,add=(tag,text,parent,cls)=>{const e=doc.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e};
 const summary=panel.querySelector('summary'),body=panel.querySelector('.prep-guide-body');
 summary.replaceChildren();body.replaceChildren();
 const title=add('span','Памятка экспедиции',summary,'prep-guide-title');
 const badge=add('span','В чемодане: '+state.ready+'/'+state.groups.length,summary,'prep-guide-count');
 const free=add('span','Свободно: '+state.free+'/'+state.total,summary,'prep-guide-free');
 const reserve=state.free<state.reserve?'Оставь место для находок.':!state.largeFit?'Нет свободного блока 2×2.':'Есть место для находок.';
 panel.dataset.reserve=state.free<state.reserve||!state.largeFit?'tight':'room';
 add('p',reserve,body,'prep-guide-reserve');
 const grid=add('div','',body,'prep-guide-grid');
 for(const g of state.groups){
  const card=add('article','',grid,'prep-guide-card');card.dataset.state=g.state;
  const picture=add('img','',card,'prep-guide-icon');picture.src=api.image((g.selected||g.choices[0]).id);picture.alt='';picture.draggable=false;
  const copy=add('div','',card,'prep-guide-copy');add('strong',g.label,copy);
  add('small',g.choices.map(c=>c.name).join(' / '),copy);
  const stateText={packed:'В чемодане',stock:'На складе',tight:'Нужно освободить место',unavailable:'Нет доступного снаряжения'}[g.state];
  add('span',(g.state==='packed'?'✓ ':'')+stateText+(g.state==='packed'?' · '+g.selected.name:''),copy,'prep-guide-status');
  if(g.selected&&g.state!=='packed'){
   const button=add('button','Выбрать: '+g.selected.name,card,'prep-guide-select');button.type='button';
   button.onclick=()=>api.select(g.selected.id);
  }
 }
 add('small','Советы необязательны. Выбирай снаряжение под свой маршрут.',body,'prep-guide-note');
}
root.PrepGuide={plans,review,render,hasRoom};
})(typeof module==='object'?module.exports:window);
