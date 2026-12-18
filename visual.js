const assetVersion='020a46perf';
function itemSrc(id){return 'assets/items/'+id+'.webp?v='+assetVersion}
// Keep original high resolution art; select smaller variants only for compact displays.
const backgroundWidths={home_landscape:1672,home_portrait:1086,museum_landscape:1672,museum_portrait:941,shop_landscape:1672,shop_portrait:941,lost_city:1671,crystal_caves:959,star_temple:1200};
function backgroundSet(src,compact=false){
 const scene=src.match(/^assets\/scenes\/(beach|camp|cave|jungle|market|ruins|shore|shrine)\.webp(?:\?.*)?$/);
 if(scene){const base='assets/scenes/optimized/'+scene[1];return base+'-480.webp 480w, '+base+'-640.webp 640w, assets/scenes/'+scene[1]+'.webp 900w'}

 const cosmetic=src.match(/^assets\/cosmetics\/((?:home|museum)_[a-z]+)\.webp$/);
 if(cosmetic)return 'assets/cosmetics/'+cosmetic[1]+'-800.webp 800w, '+src+' 1672w';
 const match=src.match(/^assets\/backgrounds\/([a-z_]+)\.webp(?:\?.*)?$/);if(!match||!backgroundWidths[match[1]])return null;
 const id=match[1],base='assets/backgrounds/optimized/'+id;
 if(id==='crystal_caves')return base+'-480.webp 480w, '+src+' '+backgroundWidths[id]+'w';
 return base+'-480.webp 480w, '+base+'-800.webp 800w'+(compact?'':', '+src+' '+backgroundWidths[id]+'w');
}
function photoSrc(img,src,thumb=false){
 const compact=thumb||(typeof matchMedia==='function'&&matchMedia('(max-width: 700px)').matches);
 const set=backgroundSet(src,compact);
 if(set){img.sizes=thumb?'(max-width: 350px) 100vw, (max-width: 820px) 45vw, 280px':'(max-width: 700px) 100vw, 1100px';img.srcset=set}
 img.src=/^assets\/scenes\/[a-z_]+\.webp\?/.test(src)?src.split('?')[0]:src;img.decoding='async';
}
// Coalesce high-frequency pointer moves; the final drop is still computed synchronously.
function frameGate(run,request=requestAnimationFrame,cancel=cancelAnimationFrame){
 let id=null,last=null;
 return {push(value){last=value;if(id===null)id=request(()=>{id=null;const v=last;last=null;run(v)})},clear(){if(id!==null)cancel(id);id=null;last=null}};
}
function decoratePiece(e,p,i,preview=false){
 e.replaceChildren();
 const img=document.createElement('img');img.decoding='async';img.src=itemSrc(i.id);img.alt='';img.draggable=false;img.className='item-art';
 const odd=p.r%2;img.style.width=odd?(i.w/i.h*100)+'%':'100%';img.style.height=odd?(i.h/i.w*100)+'%':'100%';
 img.style.transform='translate(-50%,-50%) rotate('+p.r*90+'deg)';
 e.append(img);
 if(!preview&&p.charges!=null){const badge=document.createElement('span');badge.className='item-charge';badge.textContent=p.charges;e.append(badge)}
 const name=i.name+(p.charges!=null?' · '+p.charges+' зарядов':'');e.setAttribute('aria-label',name);e.title=name;
}
function decorateStock(e,i){const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.src=itemSrc(i.id);img.alt='';img.draggable=false;e.prepend(img)}
function frameBoard(board,size={w:4,h:5}){
 let frame=board.parentElement;
 if(!frame?.classList.contains('suitcase-frame')){
  frame=document.createElement('div');frame.className='suitcase-frame';board.parentNode.insertBefore(frame,board);frame.append(board);
 }
 if(typeof Extras!=='undefined'&&typeof profile!=='undefined')frame.dataset.skin=Extras.style(profile,'bag');
 frame.classList.toggle('expanded-bag',size.w!==4||size.h!==5);
 board.style.gridTemplateColumns='repeat('+size.w+',1fr)';board.style.gridTemplateRows='repeat('+size.h+',1fr)';
 board.style.aspectRatio=size.w+'/'+size.h;board.setAttribute('aria-label','Чемодан '+size.w+' на '+size.h);
}

// Shared placement UI, used for both preparation and expedition. No inventory mutations here.
function clearPackingPreview(board){board.querySelector('.smart-placement-preview')?.remove()}
function paintPackingPreview(board,p,size,bad=false){
 if(!p){clearPackingPreview(board);return;}
 const key=[p.id,p.x,p.y,p.r,size.w,size.h,bad].join(':');
 if(board.querySelector('.smart-placement-preview')?.dataset.previewKey===key)return;
 clearPackingPreview(board);
 const e=document.createElement('div');e.className='preview smart-placement-preview'+(bad?' bad':'');e.setAttribute('aria-hidden','true');e.dataset.previewKey=key;
 decoratePiece(e,p,Core.get(p.id),true);e.removeAttribute('aria-label');e.removeAttribute('title');
 position(e,p.x,p.y,...Core.dims(p.id,p.r),size);board.append(e);
}
function packingCell(board,cell,list,id,r,x,y,size,precomputed){
 if(!id)return null;
 const p=precomputed===undefined?Core.snap(list,id,r,x,y,size):precomputed;
 cell.classList.toggle('packing-target',!!p);
 if(p){
  cell.setAttribute('aria-label','Разместить '+Core.get(id).name+' · клетка '+(x+1)+', '+(y+1));
  const preview=()=>paintPackingPreview(board,p,size);
  cell.onpointerenter=ev=>{if(!MobileUI.isTouch(ev.pointerType))preview()};cell.onfocus=preview;cell.onpointerleave=()=>clearPackingPreview(board);cell.onblur=()=>clearPackingPreview(board);
 }
 return p;
}
function packingPointer(board,event,size){
 const rect=board.getBoundingClientRect();
 if(!board.clientWidth||!board.clientHeight)return {x:-1,y:-1,inside:false};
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

// Decorative only: one light layer and a handful of particles, never a click target.
function sceneAtmosphere(hero,kind){
 if(!kind)return;
 const layer=document.createElement('div');layer.className='scene-atmosphere';layer.dataset.kind=kind;layer.setAttribute('aria-hidden','true');
 const points=[[16,32,3,8,-2],[34,63,2,11,-7],[48,24,3,9,-4],[65,48,2,12,-8],[82,31,3,7,-1],[88,70,2,10,-5]];
 for(const [x,y,size,duration,delay] of points){
  const speck=document.createElement('span');
  for(const [k,v] of Object.entries({x:x+'%',y:y+'%',size:size+'px',duration:duration+'s',delay:delay+'s'}))speck.style.setProperty('--'+k,v);
  layer.append(speck);
 }
 hero.append(layer);
}
