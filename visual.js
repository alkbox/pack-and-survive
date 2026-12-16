const assetVersion='020a2inv';
function itemSrc(id){return 'assets/items/'+id+'.png?v='+assetVersion}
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
function frameBoard(board){
 if(board.parentElement?.classList.contains('suitcase-frame'))return;
 const frame=document.createElement('div');frame.className='suitcase-frame';board.parentNode.insertBefore(frame,board);frame.append(board);
}
