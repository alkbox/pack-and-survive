/* Single modal for game confirmations and messages. The callback commits only after confirmation. */
(function(root){
 'use strict';
 function createUI(env){
  const dialog=env.document.getElementById('game-modal'),title=env.document.getElementById('game-modal-title'),
   message=env.document.getElementById('game-modal-message'),accept=env.document.getElementById('game-modal-accept'),cancel=env.document.getElementById('game-modal-cancel'),icon=env.document.getElementById('game-modal-icon');
  let active=null,previous=null;
  function finish(ok){
   if(!active)return false;
   const action=active;active=null;
   if(dialog.open)dialog.close();
   if(previous?.isConnected)previous.focus({preventScroll:true});
   previous=null;
   if(ok)action.run?.();
   return true;
  }
  if(dialog&&accept&&cancel){
   accept.onclick=()=>finish(true);cancel.onclick=()=>finish(false);
   dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
   dialog.addEventListener('close',()=>{if(!dialog.open&&active)finish(false)});
  }
  function show(options){
   if(active)return false;
   const isNotice=options.type==='notice';
   if(!dialog||typeof dialog.showModal!=='function'||!title||!message||!accept||!cancel||!icon){
    if(isNotice){env.alert(options.message);return true}
    if(env.confirm(options.message)){options.run?.();return true}return false;
   }
   previous=env.document.activeElement;
   title.textContent=options.title||'Подтверди действие';
   message.textContent=options.message;
   accept.textContent=options.accept||'Подтвердить';
   cancel.hidden=isNotice;
   cancel.textContent='Отмена';
   icon.src=options.art||'assets/ui/'+(options.danger?'hud/lock.webp':'journal.png');
   dialog.dataset.presentation=options.art?'exhibit':'default';
   dialog.dataset.tone=options.danger?'danger':'normal';
   active=options;
   try{dialog.showModal()}catch(_){active=null;previous=null;if(isNotice){env.alert(options.message);return true}if(env.confirm(options.message)){options.run?.();return true}return false}
   (isNotice?accept:cancel).focus();
   return true;
  }
  return {ask:(message,run,options={})=>show({...options,message,run}),notice:(message,options={})=>show({...options,message,type:'notice',title:options.title||'Внимание',accept:'Понятно'})};
 }
 root.GameUICore={createUI};
 if(typeof window!=='undefined'&&typeof document!=='undefined')root.GameUI=createUI({document,confirm:m=>window.confirm(m),alert:m=>window.alert(m)});
})(typeof module==='object'?module.exports:window);
