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
