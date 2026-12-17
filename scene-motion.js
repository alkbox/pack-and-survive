/* Alpha 37: scenery lifecycle, independent of game state. */
(function(root){
'use strict';
function key(s){return JSON.stringify([s.id??s.seed??null,s.region||'island',s.node,!!s.puzzle,s.ending||''])}
function prepare(container,sceneKey){
 const hero=container.querySelector('.exp-hero');
 if(hero?.dataset.sceneKey===sceneKey){
  // Keep the hero connected: selecting/rotating equipment must not restart weather.
  for(const node of Array.from(container.children))if(node!==hero)node.remove();
  return hero;
 }
 container.replaceChildren();return null;
}
function create(env){
 let current=null,observer=null,visible=true;
 const apply=()=>{if(current)current.dataset.scenePaused=String(!visible||!!env.document.hidden)};
 function clear(){observer?.disconnect();observer=null;current=null;visible=true}
 function watch(hero){
  if(current===hero){apply();return}
  clear();current=hero;visible=true;
  if(env.IntersectionObserver){
   const target=hero;
   observer=new env.IntersectionObserver(entries=>{
    if(current!==target)return;
    const entry=entries.find(e=>e.target===target);if(entry){visible=entry.isIntersecting;apply()}
   },{threshold:0});
   observer.observe(hero);
  }
  apply();
 }
 function reveal(image){
  const show=()=>{if(image.naturalWidth>0)image.classList.add('scene-art-ready')};
  if(image.complete)show();else image.addEventListener('load',show,{once:true});
 }
 env.document.addEventListener('visibilitychange',apply);
 return {watch,clear,reveal,key,prepare};
}
root.SceneMotionCore={key,prepare,create};
if(typeof document!=='undefined'&&typeof window!=='undefined')root.SceneMotion=create({document,IntersectionObserver:window.IntersectionObserver});
})(typeof module==='object'?module.exports:window);
