/* Alpha 35: touch-friendly navigation; never modifies inventory or expedition state. */
const MobileUI=(()=>{
 const isTouch=type=>type==='touch'||type==='pen';
 const compactQuery='(max-width: 820px) and (min-height: 501px), (max-width: 699px)';
 const narrow=()=>window.matchMedia(compactQuery).matches;
 const measurements=new WeakMap();
 function syncBar(root,nav){
  if(!root.style||!nav?.getBoundingClientRect)return;
  const height=Math.ceil(nav.getBoundingClientRect().height||0);
  const hud=root.querySelector?.('.exp-meters');
  root.style.setProperty('--mobile-hud-height',Math.max(0,Math.ceil(hud?.getBoundingClientRect?.().height||0))+'px');
  root.style.setProperty('--quickbar-height',Math.max(0,height)+'px');
  // The feedback toast is outside the active screen; share only the visible bar height.
  const active=document.querySelector?.('.has-mobile-quickbar:not([hidden]) .mobile-quickbar');
  const current=Math.ceil(active?.getBoundingClientRect?.().height||0);
  document.documentElement?.style?.setProperty('--quickbar-height',Math.max(0,current)+'px');
 }
 function measureBar(root,nav){
  syncBar(root,nav);
  if(typeof ResizeObserver==='function'){
   const observer=new ResizeObserver(()=>syncBar(root,nav));
   observer.observe(nav);const hud=root.querySelector?.('.exp-meters');if(hud)observer.observe(hud);measurements.set(root,observer);
  }
 }
 function jump(target){if(target)target.scrollIntoView({block:'start',behavior:'auto'})}
 function bar(root,items){
  measurements.get(root)?.disconnect();measurements.delete(root);
  root.querySelector('.mobile-quickbar')?.remove();
  root.classList.toggle('has-mobile-quickbar',items.length>0);
  if(!items.length){root.style?.removeProperty('--quickbar-height');root.style?.removeProperty('--mobile-hud-height');const active=document.querySelector?.('.has-mobile-quickbar:not([hidden]) .mobile-quickbar');document.documentElement?.style?.setProperty('--quickbar-height',Math.max(0,Math.ceil(active?.getBoundingClientRect?.().height||0))+'px');return;}
  const nav=document.createElement('nav');nav.className='mobile-quickbar';nav.setAttribute('aria-label','Быстрые действия');
  for(const {text,icon,action,primary=false} of items){
   const b=document.createElement('button');b.type='button';b.className=primary?'mobile-action mobile-primary':'mobile-action';
   const image=document.createElement('img');image.src='assets/ui/'+icon;image.alt='';image.draggable=false;
   const label=document.createElement('span');label.textContent=text;b.append(image,label);b.onclick=action;nav.append(b);
  }
  root.append(nav);measureBar(root,nav);
 }
 function prep(root){
  if(root.querySelector('.mobile-quickbar'))return;
  bar(root,[
   {text:'Чемодан',icon:'bag.png',action:()=>jump(root.querySelector('#prep-packing-toolbar'))},
   {text:'Склад',icon:'shop.png',action:()=>jump(root.querySelector('#stock'))},
   {text:'В путь',icon:'journal.png',primary:true,action:()=>root.querySelector('#depart')?.click()}
  ]);
 }
 function trip(root,ending,used){
  if(ending){bar(root,[]);return}
  const items=[
   {text:'Маршрут',icon:'journal.png',action:()=>jump(root.querySelector('.exp-main')||root)},
   {text:'Чемодан '+used,icon:'bag.png',action:()=>jump(root.querySelector('.exp-bag'))}
  ];
  if(root.querySelector('.exp-supplies button'))items.push({text:'Расходники',icon:'hud/energy.webp',action:()=>jump(root.querySelector('.exp-supplies'))});
  bar(root,items);
 }
 return {isTouch,narrow,jump,prep,trip,compactQuery,syncBar};
})();
if(typeof module!=='undefined')module.exports={MobileUI};
