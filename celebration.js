(function(root){
'use strict';
const themes={
 city:{title:'Затерянный город',heading:'Древняя печать восстановлена',art:'seal_complete',cover:'lost_city'},
 caves:{title:'Кристальные пещеры',heading:'Древняя карта восстановлена',art:'map_complete',cover:'crystal_caves'},
 temple:{title:'Храм звёзд',heading:'Астральное ядро найдено',art:'astral_core',cover:'star_temple'},
 navigator:{title:'Загадка компаса',heading:'Звёздный навигатор доставлен',art:'star_navigator'}
};
function storyChanges(before,after,story){
 const a=new Set(before),b=new Set(after);
 const groups=[['city',story.shards],['caves',story.mapFragments],['temple',['astral_core']],['navigator',['star_navigator']]];
 return groups.flatMap(([id,parts])=>{
  const added=parts.filter(p=>b.has(p)&&!a.has(p));if(!added.length)return [];
  return [{id,parts:parts.slice(),added,owned:parts.filter(p=>b.has(p))}];
 });
}
function create(env){
 let lastToast=null,toastTimer=null;
 const motion=()=>env.motion();
 function el(tag,cls,parent,text){const e=env.document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;parent?.append(e);return e}
 function image(parent,src,cls,alt=''){const e=el('img',cls,parent);e.alt=alt;e.draggable=false;if(src.includes('assets/items/'))e.onerror=()=>{e.onerror=null;e.src='assets/ui/hud/chest.webp'};e.src=src;return e}
 // Small, finite, decorative bursts. No random numbers or game state are involved.
 function burst(parent,kind,count){
  if(!parent||!count||!motion())return null;
  const layer=el('span','celebration-burst burst-'+kind,parent);layer.setAttribute('aria-hidden','true');
  for(let i=0;i<count;i++){
   const angle=(i/count)*Math.PI*2-Math.PI/2,dist=kind==='receipt'?45+(i%3)*15:48+(i%3)*18;
   const spark=el('span','celebration-particle',layer);
   spark.style.setProperty('--spark-x',Math.round(Math.cos(angle)*dist)+'px');spark.style.setProperty('--spark-y',Math.round(Math.sin(angle)*dist)+'px');
   spark.style.setProperty('--spark-delay',i*25+'ms');spark.style.setProperty('--spark-size',(5+(i%3)*2)+'px');
  }
  env.setTimeout(()=>layer.remove(),1400);
  return layer;
 }
 function meter(parent,delta){
  if(!Number.isFinite(delta)||delta===0||!motion())return null;
  const chip=el('span','hud-delta '+(delta>0?'hud-delta-gain':'hud-delta-loss'),parent,(delta>0?'+':'−')+Math.abs(delta));
  chip.setAttribute('aria-hidden','true');env.setTimeout(()=>chip.remove(),1000);return chip;
 }
 function find(stage,key,tier,seen){
  if(seen.has(key))return false;
  seen.add(key);if(!motion())return false;
  stage.classList.add('celebration-find-live');
  if(['rare','epic','legendary','story'].includes(tier))stage.classList.add('celebration-sparkles');
  burst(stage,'find',({common:0,uncommon:4,rare:6,epic:8,legendary:12,story:12})[tier]||0);
  return true;
 }
 function storyCard(parent,change,unlocked,itemSrc,nameOf){
  const theme=themes[change.id];if(!theme)return;
  const complete=change.parts.every(id=>change.owned.includes(id));
  const open=unlocked===change.id&&complete;
  const card=el('article','celebration-story'+(complete?' complete':''),parent);
  el('h3','celebration-story-title',card,open?theme.heading:change.id==='navigator'?'Звёздный навигатор':change.id==='city'?'Древняя печать':change.id==='caves'?'Древняя карта':'Астральное ядро');
  const grid=el('div','celebration-fragments'+(change.parts.length===1?' single-part':''),card);grid.style.setProperty('--parts',String(change.parts.length));
  change.parts.forEach((id,i)=>{
   const got=change.owned.includes(id),fresh=change.added.includes(id),slot=el('div','celebration-fragment'+(got?' has-part':'')+(fresh?' fresh-part':''),grid);
   slot.style.setProperty('--part-delay',i*100+'ms');
   image(slot,got?itemSrc(id):'assets/ui/hud/lock.webp','celebration-fragment-art',got?nameOf(id):'Не найдено');
   el('strong','celebration-fragment-name',slot,nameOf(id).split(': ').at(-1));
   el('small','',slot,fresh?'Новая часть':got?'Привезено':'Не найдено');
  });
  el('p','celebration-progress',card,change.owned.length+'/'+change.parts.length+' доставлено');
  if(complete&&change.parts.length>1){
   const finish=el('div','celebration-complete-art',card);
   image(finish,itemSrc(theme.art),'celebration-assembled',theme.heading);
  }
  if(open){
   const chapter=el('div','celebration-chapter',card);
   image(chapter,'assets/backgrounds/'+theme.cover+'.webp','celebration-cover',theme.title);
   const desc=el('div','celebration-chapter-copy',chapter);
   el('small','',desc,'Новая локация открыта');
   el('strong','',desc,theme.title);
  }
  if(complete&&change.id==='navigator')el('p','celebration-progress',card,'Компас открыл неизвестное созвездие.');
  return card;
 }
 function receipt(parent,row,reward,opts){
  if(!reward)return;
  const fresh=!!opts.fresh&&motion();
  // Saved metadata is display-only, never used to award anything.
  for(const change of reward.storyProgress||[])storyCard(parent,change,reward.unlocked,opts.itemSrc,opts.nameOf);
  if(!fresh)return;
  parent.classList.add('celebration-receipt-live');
  const rewardBurst=opts.tone==='success'&&reward.qualified===true&&(reward.coins>0||reward.xp>0)?burst(row,'receipt',10):null;
  const values=Array.from(row.querySelectorAll('strong'));
  const caps=[reward.coins,reward.xp];
  let done=false,frame=null,timer=null;
  const skip=el('button','celebration-skip',parent,'Пропустить анимацию');skip.type='button';
  function finish(){if(done)return;done=true;if(frame!==null)env.cancelFrame(frame);if(timer!==null)env.clearTimeout(timer);parent.classList.remove('celebration-receipt-live');rewardBurst?.remove();values.forEach((value,i)=>value.textContent='+'+caps[i]);skip.hidden=true}
  skip.onclick=finish;
  let start=null;
  function step(now){
   if(done)return;
   if(!parent.isConnected||!motion()){finish();return}
   if(start===null)start=now;
   const elapsed=now-start;
   values.forEach((node,i)=>{
    const progress=Math.max(0,Math.min(1,(elapsed-i*200)/650));
    node.textContent='+'+Math.round(caps[i]*(1-Math.pow(1-progress,3)));
   });
   if(elapsed<1250)frame=env.requestFrame(step);else finish();
  }
  // Numbers are available to assistive technology even during the visual count.
  values.forEach((v,i)=>{v.setAttribute('aria-label','+'+caps[i]);v.textContent='+0'});
  frame=env.requestFrame(step);timer=env.setTimeout(finish,1500);
 }
 function purchase(message){
  if(lastToast){lastToast.remove();env.clearTimeout(toastTimer)}
  const toast=el('div','celebration-toast',env.document.body);
  toast.setAttribute('role','status');
  image(toast,'assets/ui/hud/chest.webp','celebration-toast-icon');
  const copy=el('div','',toast);el('strong','',copy,'Покупка успешна');el('span','',copy,message);
  if(motion())toast.classList.add('celebration-toast-live');
  lastToast=toast;toastTimer=env.setTimeout(()=>{toast.remove();if(lastToast===toast)lastToast=null},2500);
 }
 return {find,receipt,purchase,meter};
}
const api={storyChanges,create,themes};
if(typeof module==='object')module.exports=api;
else root.GameCelebration=Object.assign(api,create({document:root.document,motion:()=>root.GameAudio.settings().motion&&!root.matchMedia('(prefers-reduced-motion: reduce)').matches,requestFrame:fn=>root.requestAnimationFrame(fn),cancelFrame:id=>root.cancelAnimationFrame(id),setTimeout:(fn,ms)=>root.setTimeout(fn,ms),clearTimeout:id=>root.clearTimeout(id)}));
})(typeof module==='object'?module.exports:window);
