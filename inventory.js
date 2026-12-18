(function(root){const LC=typeof module==="object"?require("./loot-catalog.js").LootCatalog:root.LootCatalog;const items=[['rope','Верёвка',1,3,3,'#80623e'],['torch','Фонарик',1,2,5,'#536c83'],['med','Аптечка',2,2,2,'#a24e50'],['water','Вода',1,2,2,'#327e9c'],['camera','Фотоаппарат',2,2,5,'#68607e'],['compass','Компас',1,1,null,'#8a7135'],['shovel','Лопата',1,4,4,'#56724b'],['knife','Нож',1,2,8,'#626b75'],['umbrella','Зонт',1,3,null,'#855a8c'],['battery','Батарейки',1,1,1,'#587444'],['binoculars','Бинокль',2,2,null,'#826537'],['telescope','Подзорная труба',1,3,null,'#826537'],['pickaxe','Кирка',2,3,3,'#826537'],['provisions','Консервы',1,1,1,'#826537'],['thermos','Термос',1,2,1,'#526e58'],['bandage','Бинт',1,1,1,'#b09f82'],['repair_kit','Ремкомплект',2,1,1,'#725339'],['gloves','Перчатки',1,1,null,'#725339'],['helmet','Защитный шлем',2,1,null,'#7c7151'],['grappling_hook','Крюк-кошка',1,2,3,'#826537']].map(([id,name,w,h,charges,color])=>({id,name,w,h,charges,color}));const loot=[["odd_compass","Странный компас",2,2],["coin","Старинная монета",1,1],["ring","Старинное кольцо",1,1],["crystal","Кристалл",2,3],["shell","Редкая раковина",2,1],["map","Фрагмент карты",1,2],["idol","Каменный идол",2,3],["vase","Ритуальный сосуд",2,2],["ancient_key","Ключ хранителя",1,2],["astrolabe","Звёздная астролябия",2,2],["seal_sun","Осколок печати: Солнце",1,1],["seal_moon","Осколок печати: Луна",1,1],["seal_star","Осколок печати: Звезда",1,1]].map(([id,name,w,h])=>({id,name,w,h,charges:null,color:"#9b773b",loot:true}));loot.push(...[...LC.entries,...LC.storyItems].map(({id,name,w,h})=>({id,name,w,h,charges:null,color:"#9b773b",loot:true})));const byId=new Map([...items,...loot].map(i=>[i.id,i]));const get=id=>byId.get(id);function dims(id,r){const i=get(id);return r%2?[i.h,i.w]:[i.w,i.h]}const defaultSize={w:4,h:5};function valid(list,p,size=defaultSize){if(!get(p.id)||![p.x,p.y,p.r].every(Number.isInteger)||p.r<0||p.r>3)return false;const [w,h]=dims(p.id,p.r);return p.x>=0&&p.y>=0&&p.x+w<=size.w&&p.y+h<=size.h&&!list.some(q=>{if(q.id===p.id)return false;const [a,b]=dims(q.id,q.r);return p.x<q.x+a&&p.x+w>q.x&&p.y<q.y+b&&p.y+h>q.y})}// A tap identifies any occupied cell of the desired item, not an obligatory top-left anchor.
function snap(list,id,r,x,y,size=defaultSize,preferred=null){
 if(!get(id)||![r,x,y].every(Number.isInteger)||r<0||r>3||x<0||y<0||x>=size.w||y>=size.h)return null;
 const [w,h]=dims(id,r);
 const target=preferred||{x:x-(w-1)/2,y:y-(h-1)/2};
 let best=null,score=Infinity,tie=Infinity;
 for(let ay=Math.max(0,y-h+1);ay<=Math.min(y,size.h-h);ay++)
 for(let ax=Math.max(0,x-w+1);ax<=Math.min(x,size.w-w);ax++){
  const p={id,x:ax,y:ay,r};if(!valid(list,p,size))continue;
  const distance=(ax-target.x)**2+(ay-target.y)**2;
  const anchor=(ax-x)**2+(ay-y)**2;
  if(distance<score||(distance===score&&anchor<tie)){best=p;score=distance;tie=anchor}
 }
 return best;
}
// Batch hover targets: validate each anchor once, preserving the exact snap tie order.
function snapMap(list,id,r,size=defaultSize){
 const out=Array(size.w*size.h).fill(null),scores=Array(out.length).fill(Infinity),ties=Array(out.length).fill(Infinity);
 if(!get(id)||!Number.isInteger(r)||r<0||r>3)return out;
 const [w,h]=dims(id,r);
 for(let ay=0;ay<=size.h-h;ay++)for(let ax=0;ax<=size.w-w;ax++){
  const p={id,x:ax,y:ay,r};if(!valid(list,p,size))continue;
  for(let y=ay;y<ay+h;y++)for(let x=ax;x<ax+w;x++){
   const k=y*size.w+x,distance=(ax-x+(w-1)/2)**2+(ay-y+(h-1)/2)**2,anchor=(ax-x)**2+(ay-y)**2;
   if(distance<scores[k]||(distance===scores[k]&&anchor<ties[k])){out[k]=p;scores[k]=distance;ties[k]=anchor}
  }
 }
 return out;
}
// Rotate near the current footprint; do not jump to a remote empty corner.
function rotateNear(list,p,r,size=defaultSize){
 if(!p||!get(p.id)||!Number.isInteger(r)||r<0||r>3)return null;
 const [w,h]=dims(p.id,r),[ow,oh]=dims(p.id,p.r);
 if(valid(list,{...p,r},size))return {...p,r};
 const cx=p.x+(ow-1)/2,cy=p.y+(oh-1)/2;
 let best=null,score=Infinity;
 for(let y=Math.max(0,p.y-h+1);y<=Math.min(size.h-h,p.y+oh-1);y++)
 for(let x=Math.max(0,p.x-w+1);x<=Math.min(size.w-w,p.x+ow-1);x++){
  const candidate={...p,x,y,r};if(!valid(list,candidate,size))continue;
  const distance=(x+(w-1)/2-cx)**2+(y+(h-1)/2-cy)**2;
  if(distance<score){best=candidate;score=distance}
 }
 return best;
}
function put(list,p,size=defaultSize){return valid(list,p,size)?[...list.filter(q=>q.id!==p.id),p]:list}function restore(raw,size=defaultSize){const s=JSON.parse(raw);if(s.version!==1||!Array.isArray(s.placed))throw Error('schema');let out=[];for(const p of s.placed){if(out.some(q=>q.id===p.id)||!valid(out,p,size))throw Error('invalid');out=put(out,p,size)}return out}root.Core={items,loot,get,dims,valid,snap,snapMap,rotateNear,put,restore,defaultSize};})(typeof module==='object'?module.exports:window);
