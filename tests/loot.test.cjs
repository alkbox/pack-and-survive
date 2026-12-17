const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const LC=require('../loot-catalog.js').LootCatalog,C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp;
assert.equal(C.loot.length,61);assert.equal(new Set(C.loot.map(x=>x.id)).size,61);
assert.equal(LC.entries.length,42);
for(const [pool,items] of Object.entries(LC.pools)){
 assert.equal(items.length,pool.endsWith("_secret")?2:["cavern","temple"].includes(pool)?5:4);let start=0,total=items.reduce((s,e)=>s+e.weight,0);
 for(const e of items){
  assert.equal(LC.draw(pool,(start+e.weight/2)/total).id,e.id);start+=e.weight;
  assert.equal(C.get(e.id).w,e.w);assert.equal(C.get(e.id).h,e.h);
  assert(C.valid([],{id:e.id,x:0,y:0,r:0}));assert.deepEqual(C.dims(e.id,1),[e.h,e.w]);
  assert.equal(Balance.prices[e.id],e.price);assert.equal(Balance.lootInfo[e.id][0],LC.rarity[e.tier].frame);
  assert(fs.existsSync(require('path').join(__dirname,'../assets/items',e.id+'.webp')));
 }
 assert.equal(LC.draw(pool,0,items.map(e=>({id:e.id}))),null);
}
const gear=[{id:'torch',x:0,y:0,r:0},{id:'rope',x:1,y:0,r:0}];
const routes=[
 ['island','wreck',[1,5],[2,0]],['island','jungle',[0,2],[2,2,0]],['island','shrine',[2,0,5],[0]],
 ['city','market',[0,3],[1,0]],['city','palace',[1,3],[1,0]],['city','archive',[2,3],[1,0]]
];
function pack(s,e){for(let r=0;r<2;r++)for(let y=0;y<s.size.h;y++)for(let x=0;x<s.size.w;x++){const p={id:e.id,x,y,r,charges:null};if(C.valid(s.bag,p,s.size)){s.bag=C.put(s.bag,p,s.size);s.pending=null;return true}}return false}
let sample;
for(const [region,pool,path,exit] of routes){
 const found=new Set();
 for(let i=0;i<1200;i++){
  const seed=Math.imul(i+1,2654435761)>>>0,s=Exp.start(gear,C,seed,{},C.defaultSize,region,Balance.story.shards);
  for(const idx of path){assert(Exp.choose(s,idx));if(s.pending&&s.node==='I02')s.pending=null}
  const e=LC.entries.find(e=>e.name===s.pending);assert(e&&e.pool===pool);
  found.add(e.id);assert(s.discovered.includes(e.id));
  const copy=JSON.parse(JSON.stringify(s));assert.equal(copy.pending,s.pending);assert.equal(copy.rng,s.rng);
  if(i===0){assert(pack(s,e));for(const idx of exit){assert(Exp.choose(s,idx),pool+' exit '+s.node+' '+idx);if(s.pending)s.pending=null}assert(s.ending);assert(Exp.reward(s).qualified);sample=s}
 }
 assert.equal(found.size,4,pool+' all finds reachable');
}
let saved=JSON.stringify({coins:0,owned:{},seen:{},paid:{},history:[]});const ctx=vm.createContext({C,Balance,Exp,LootCatalog:LC,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{},s:sample});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=s=>vm.runInContext(s,ctx);
const item=sample.bag.find(p=>LC.byId[p.id]);assert(item);sample.id='loot-test';run('settle(s)');assert.equal(JSON.parse(saved).owned[item.id],1);assert(JSON.parse(saved).seen[item.id]);run('settle(s)');assert.equal(JSON.parse(saved).owned[item.id],1);
const abandoned=Exp.start(gear,C,123,{},C.defaultSize,'island',[]);assert(Exp.choose(abandoned,1));assert(Exp.choose(abandoned,5));const seen=abandoned.discovered[0];assert(seen);abandoned.pending=null;Exp.finish(abandoned,true);abandoned.id='leave-test';ctx.s=abandoned;run('settle(s)');assert(JSON.parse(saved).seen[seen]);assert.equal(JSON.parse(saved).owned[seen]||0,0);
console.log('PASS: 61 unique items, 42 regular asset files, dimensions, rarity/price, six actual seeded caches (7200 runs), all obtainable, reload, packing, archive vs ownership, no duplicate settlement');
