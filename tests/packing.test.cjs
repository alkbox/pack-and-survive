const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../inventory.js').Core;
const d=C.defaultSize,p=(id,x,y,r=0,charges=null)=>({id,x,y,r,charges});
const snap=(list,id,r,x,y,size=d,preferred=null)=>C.snap(list,id,r,x,y,size,preferred);
assert.deepEqual(snap([],'torch',0,1,4),{id:'torch',x:1,y:3,r:0},'bottom tap snaps above');
assert.deepEqual(snap([],'shell',0,3,3),{id:'shell',x:2,y:3,r:0},'right tap snaps left');
assert.deepEqual(snap([],'shovel',0,0,4),{id:'shovel',x:0,y:1,r:0},'large item can be placed by last cell');
assert.deepEqual(snap([],'med',0,3,4),{id:'med',x:2,y:3,r:0},'bottom-right tap');
assert.deepEqual(snap([p('compass',1,3)],'torch',0,1,2),{id:'torch',x:1,y:1,r:0},'try other side of a collision');
assert.equal(snap([p('compass',1,2)],'torch',0,1,2),null,'no displacement of another item');
assert.equal(snap([],'torch',0,-1,0),null);assert.equal(snap([],'torch',0,4,0),null);
const charges=p('torch',3,2,0,3),rotated=C.rotateNear([charges],charges,1);
assert.deepEqual(rotated,p('torch',2,2,1,3),'rotate near wall, preserve charges');
const blocked=[charges,p('compass',2,2),p('battery',2,3)];
assert.equal(C.rotateNear(blocked,charges,1),null,'do not teleport or overlap when rotating');
assert.deepEqual(snap([charges],'torch',0,3,3),{id:'torch',x:3,y:3,r:0},'existing item can occupy own area');
assert.equal(C.put([charges],{...charges,x:4},d)[0],charges);
assert.deepEqual(snap([],'med',0,2,2,d,{x:1,y:1}),{id:'med',x:1,y:1,r:0},'drag respects grab offset');
let checked=0;
for(const size of [d,{w:4,h:6},{w:5,h:6},{w:6,h:8}]){
 for(const i of [...C.items,...C.loot]){
  for(let r=0;r<4;r++)for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){
   const list=[p('battery',0,0),p('compass',size.w-1,size.h-1)];
   const result=snap(list,i.id,r,x,y,size);
   let exists=false;const [w,h]=C.dims(i.id,r);
   for(let ay=y-h+1;ay<=y;ay++)for(let ax=x-w+1;ax<=x;ax++)if(C.valid(list,{id:i.id,r,x:ax,y:ay},size))exists=true;
   assert.equal(!!result,exists,`${i.id} ${r} ${x} ${y}`);
   if(result){assert(C.valid(list,result,size));assert(x>=result.x&&x<result.x+w&&y>=result.y&&y<result.y+h);assert.equal(result.r,r)}
   checked++;
  }
 }
}
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
assert(read('index.html').includes('packing.css?v=020a54prep'));
assert(read('app.js').includes('C.snap(placed,selected,rot,x,y,size)'));
assert(read('journey.js').includes('C.snap(s.bag,pick,angle,x,y,size)'));
assert(read('journey.js').includes('C.rotateNear(s.bag,old,r,size)'));
assert(read('visual.js').includes("cell.classList.toggle('packing-target',!!p)"));
console.log('PASS: '+checked+' tap placements across all item sizes/orientations and suitcase sizes, exact pointer snapping, local rotation, preservation of existing items and charges, both screens');
