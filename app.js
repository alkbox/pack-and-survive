const C=Core,$=id=>document.getElementById(id),key='alkor.pack.inventory.v1';let placed=[],selected=null,rot=0,drag=null,ghost=null;function packingSaveWarning(message=''){const el=$('saveinfo');el.textContent=message;el.hidden=!message}
function validatePacking(raw){return SaveCore.inventory(raw,C,activeBag())}
try{if(typeof SaveManager!=='undefined'){const saved=SaveManager.read(key,validatePacking);if(saved)placed=saved.placed}else{const raw=localStorage.getItem(key);if(raw)placed=C.restore(raw,activeBag())}}catch(e){packingSaveWarning('Не удалось восстановить содержимое чемодана.')}
function save(){try{if(typeof SaveManager!=='undefined'){if(!SaveManager.write(key,{version:1,placed},validatePacking))throw Error('save')}else localStorage.setItem(key,JSON.stringify({version:1,placed}));packingSaveWarning();return true}catch(e){packingSaveWarning('Не удалось сохранить чемодан. Проверь доступ к хранилищу браузера.');return false}}
function commitPacking(next){const previous=placed;placed=next;if(save())return true;placed=previous;return false}
function msg(t){$('status').textContent=t;$('status').dataset.tone=t.startsWith('Не помещается')?'error':'success'}function choose(id){selected=id;rot=placed.find(p=>p.id===id)?.r||0;render()}function position(el,x,y,w,h,size=activeBag()){Object.assign(el.style,{left:x/size.w*100+'%',top:y/size.h*100+'%',width:w/size.w*100+'%',height:h/size.h*100+'%'})}function commit(x,y,exact=null){if(!selected)return;const size=activeBag();const p=exact||C.snap(placed,selected,rot,x,y,size);const next=p?C.put(placed,p,size):placed;if(next===placed){GameAudio.play('error');GameFeedback.reject($('board'));msg('Не помещается. Нажми подсвеченную клетку или поверни предмет.');return}if(!commitPacking(next)){render();return}rot=p.r;render(selected);GameAudio.play('place');msg(C.get(p.id).name+' · в чемодане.')}function render(animateId=null){const b=$('board');const size=activeBag();frameBoard(b,size);b.replaceChildren();const targets=selected?C.snapMap(placed,selected,rot,size):null;for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){let e=document.createElement('button');e.className='cell';e.setAttribute('aria-label',`Клетка ${x+1}, ${y+1}`);if(packingCell(b,e,placed,selected,rot,x,y,size,targets?.[y*size.w+x])&&!b.querySelector('[data-guide-cell]'))e.dataset.guideCell='true';e.onclick=()=>commit(x,y);b.append(e)}let area=0;for(const p of placed){const i=C.get(p.id),[w,h]=C.dims(p.id,p.r);area+=w*h;const e=document.createElement('div');e.className='piece'+(selected===p.id?' selected':'');e.style.background=i.color;decoratePiece(e,p,i);position(e,p.x,p.y,w,h);if(animateId===p.id)GameFeel.pulse(e,'piece-settle');e.onpointerdown=ev=>start(ev,p.id,p);e.tabIndex=0;e.setAttribute("role","button");e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();choose(p.id)}};b.append(e)}$('count').textContent=area+'/'+(size.w*size.h);$('stock').replaceChildren();for(const i of C.items.filter(i=>(typeof profile==='undefined'||profile.supplies[i.id]!==0)&&gearOwned(i.id)&&!placed.some(p=>p.id===i.id))){let e=document.createElement('button');e.className=selected===i.id?'selected':'';e.textContent=i.name;e.dataset.item=i.id;let s=document.createElement('small');s.textContent=`${i.w}×${i.h} · заряды: ${gearCharge(profile,i.id)??'∞'}`;e.append(s);decorateStock(e,i);let nativeTap=false;e.onpointerdown=ev=>{nativeTap=MobileUI.isTouch(ev.pointerType);if(!nativeTap)start(ev,i.id)};e.onclick=ev=>{if(nativeTap||ev.detail===0){const touch=nativeTap;nativeTap=false;choose(i.id);GameAudio.play('select');msg('Нажми любую подсвеченную клетку.');if(touch&&MobileUI.narrow())MobileUI.jump($('prep-packing-toolbar'))}};$('stock').append(e)}packingThumb($('prep-packing-thumb'),selected,rot);$('prep-packing-toolbar').classList.toggle('has-selection',!!selected);$('detail').textContent=selected?`${C.get(selected).name} · ${C.dims(selected,rot).join('×')} · заряды: ${gearCharge(profile,selected)??'∞'}`:'Выбери предмет';$('rotate').disabled=!selected;$('remove').disabled=!placed.some(p=>p.id===selected);$('reset').disabled=placed.length===0;MobileUI.prep($('prep'));refreshPrepGuide();if(typeof GuideUI!=='undefined'&&!$('prep').hidden)GuideUI.prep($('prep'),placed,selected,C.items.filter(i=>profile.supplies[i.id]!==0&&gearOwned(i.id)).map(i=>i.id))}function start(e,id,p){
 if(e.button!==0)return;e.preventDefault();
 const previous=selected;selected=id;rot=p?.r??(previous===id?rot:0);
 const board=$('board'),size=activeBag(),cell=packingPointer(board,e,size);
 try{board.setPointerCapture(e.pointerId)}catch(_){}
 const [w,h]=C.dims(id,rot);
 drag={id,x:e.clientX,y:e.clientY,moved:false,pointer:e.pointerId,fromStock:!p,ox:p?cell.x-p.x:(w-1)/2,oy:p?cell.y-p.y:(h-1)/2};
 render();
}
function target(e){
 const size=activeBag(),cell=packingPointer($('board'),e,size);
 if(!cell.inside)return null;
 return C.snap(placed,selected,rot,cell.x,cell.y,size,{x:cell.x-drag.ox,y:cell.y-drag.oy});
}
function clearGhost(){ghost?.remove();ghost=null;clearPackingPreview($('board'))}
const packingMoves=frameGate(e=>{if(!drag||e.pointerId!==drag.pointer)return;const p=target(e);if(p)paintPackingPreview($('board'),p,activeBag());else clearGhost()});
window.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true;if(drag.moved)packingMoves.push(e)});
window.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.pointer)return;const moving=drag;packingMoves.clear();clearGhost();
 if(moving.moved){
  const p=target(e);
  if(document.elementFromPoint(e.clientX,e.clientY)?.closest('#stock')&&placed.some(q=>q.id===selected)){if(commitPacking(placed.filter(q=>q.id!==selected))){render();msg('Возвращено на склад.')}else render()}
  else if(p)commit(p.x,p.y,p);
  else{GameAudio.play('error');GameFeedback.reject($('board'));msg('Не помещается. Выбери подсвеченную клетку.')}
 }else{GameAudio.play('select');msg('Нажми любую подсвеченную клетку.');if(moving.fromStock&&MobileUI.narrow())MobileUI.jump($('prep-packing-toolbar'))}
 drag=null
});
window.addEventListener('pointercancel',()=>{packingMoves.clear();drag=null;clearGhost()});
function rotate(){
 if(!selected)return;
 const p=placed.find(p=>p.id===selected),next=(rot+1)%4;rot=next;
 let moved=false;
 if(p){const candidate=C.rotateNear(placed,p,next,activeBag());if(candidate){if(!commitPacking(C.put(placed,candidate,activeBag()))){rot=p.r;render();return}moved=true}}
 GuideUI.mark('rotated');render(moved?selected:null);GameAudio.play('rotate');
 msg(p&&!moved?'Поворот выбран. Нажми подсвеченную клетку — старое положение пока сохранено.':'Поворот на 90°');
} $('rotate').onclick=rotate;window.addEventListener('keydown',e=>{if($('prep').hidden||e.repeat||e.target?.closest?.('input,textarea,select,dialog')||document.querySelector('dialog[open]'))return;if(e.key.toLowerCase()==='r'||e.key.toLowerCase()==='к')rotate()});$('remove').onclick=()=>{if(commitPacking(placed.filter(p=>p.id!==selected))){render();msg('Возвращено на склад.')}else render()};$('reset').onclick=()=>{const clear=()=>{if(!commitPacking([])){render();return}selected=null;render();msg('Все вещи возвращены на склад.')};if(typeof GameUI!=='undefined')GameUI.ask('Все вещи будут возвращены на склад. Ты сможешь собрать чемодан заново.',clear,{title:'Очистить чемодан?',accept:'Вернуть вещи'});else if(confirm('Вернуть все вещи на склад?'))clear()};
function refreshPrepGuide(){
 if(typeof PrepGuide==='undefined'||typeof preparing==='undefined'||!preparing)return;
 const panel=$('prep-guide');if(!panel)return;
 const state=PrepGuide.review(plannedRegion,placed,activeBag(),{owned:gearOwned,charge:id=>gearCharge(profile,id)});
 PrepGuide.render(panel,state,{image:itemSrc,select:id=>{
  if(!gearOwned(id)||gearCharge(profile,id)===0||placed.some(p=>p.id===id))return;
  choose(id);GameAudio.play('select');msg('Нажми любую подсвеченную клетку.');MobileUI.jump($('prep-packing-toolbar'));
 }});
}
