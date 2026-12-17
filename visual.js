const assetVersion='020a20journey';
function itemSrc(id){return 'assets/items/'+id+((window.LootCatalog?.byId[id]||window.LootCatalog?.storyById[id]||id==="map_complete"||['thermos','bandage','repair_kit','gloves','helmet','grappling_hook','seal_complete','seal_sun','seal_moon','seal_star','binoculars','telescope','pickaxe','provisions','idol','vase','ancient_key','astrolabe'].includes(id))?'.webp':'.png')+'?v='+assetVersion}
function decoratePiece(e,p,i,preview=false){
 e.replaceChildren();
 const img=document.createElement('img');img.src=itemSrc(i.id);img.alt='';img.draggable=false;img.className='item-art';
 const odd=p.r%2;img.style.width=odd?(i.w/i.h*100)+'%':'100%';img.style.height=odd?(i.h/i.w*100)+'%':'100%';
 img.style.transform='translate(-50%,-50%) rotate('+p.r*90+'deg)';
 e.append(img);
 if(!preview&&p.charges!=null){const badge=document.createElement('span');badge.className='item-charge';badge.textContent=p.charges;e.append(badge)}
 const name=i.name+(p.charges!=null?' · '+p.charges+' зарядов':'');e.setAttribute('aria-label',name);e.title=name;
}
function decorateStock(e,i){const img=document.createElement('img');img.src=itemSrc(i.id);img.alt='';img.draggable=false;e.prepend(img)}
function frameBoard(board,size={w:4,h:5}){
 let frame=board.parentElement;
 if(!frame?.classList.contains('suitcase-frame')){
  frame=document.createElement('div');frame.className='suitcase-frame';board.parentNode.insertBefore(frame,board);frame.append(board);
 }
 frame.classList.toggle('expanded-bag',size.w!==4||size.h!==5);
 board.style.gridTemplateColumns='repeat('+size.w+',1fr)';board.style.gridTemplateRows='repeat('+size.h+',1fr)';
 board.style.aspectRatio=size.w+'/'+size.h;board.setAttribute('aria-label','Чемодан '+size.w+' на '+size.h);
}

// Shared placement UI, used for both preparation and expedition. No inventory mutations here.
function clearPackingPreview(board){board.querySelector('.smart-placement-preview')?.remove()}
function paintPackingPreview(board,p,size,bad=false){
 clearPackingPreview(board);if(!p)return;
 const e=document.createElement('div');e.className='preview smart-placement-preview'+(bad?' bad':'');e.setAttribute('aria-hidden','true');
 decoratePiece(e,p,Core.get(p.id),true);e.removeAttribute('aria-label');e.removeAttribute('title');
 position(e,p.x,p.y,...Core.dims(p.id,p.r),size);board.append(e);
}
function packingCell(board,cell,list,id,r,x,y,size){
 if(!id)return null;
 const p=Core.snap(list,id,r,x,y,size);
 cell.classList.toggle('packing-target',!!p);
 if(p){
  cell.setAttribute('aria-label','Разместить '+Core.get(id).name+' · клетка '+(x+1)+', '+(y+1));
  const preview=()=>paintPackingPreview(board,p,size);
  cell.onpointerenter=preview;cell.onfocus=preview;cell.onpointerleave=()=>clearPackingPreview(board);cell.onblur=()=>clearPackingPreview(board);
 }
 return p;
}
function packingPointer(board,event,size){
 const rect=board.getBoundingClientRect();
 const x=Math.floor((event.clientX-rect.left-board.clientLeft)/(board.clientWidth/size.w));
 const y=Math.floor((event.clientY-rect.top-board.clientTop)/(board.clientHeight/size.h));
 return {x,y,inside:x>=0&&y>=0&&x<size.w&&y<size.h};
}
function packingThumb(parent,id,r){
 parent.replaceChildren();if(!id)return;
 const [w,h]=Core.dims(id,r),i=Core.get(id);
 const wrap=document.createElement('span');wrap.className='packing-thumb-shape';wrap.style.aspectRatio=w+'/'+h;wrap.style.width=(w/Math.max(w,h)*80)+'%';wrap.style.height=(h/Math.max(w,h)*80)+'%';
 decoratePiece(wrap,{id,r},i,true);wrap.removeAttribute('aria-label');wrap.removeAttribute('title');parent.append(wrap);
}
