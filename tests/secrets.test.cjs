const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,LC=require('../loot-catalog.js').LootCatalog,V=require('../journey-view.js').JourneyView,Collections=require('../collections.js').Collections;
const GameCelebration=require('../celebration.js'),all=B.story.unique;
const cases={
 I16:{region:'island',path:[0],tools:['compass']},
 I15:{region:'island',path:[1],tools:['binoculars']},
 C07:{region:'city',path:[0],tools:['binoculars']},
 C08:{region:'city',path:[2],tools:['torch','knife']},
 V08:{region:'caves',path:[0],tools:['torch']},
 V09:{region:'caves',path:[1],tools:['grappling_hook']},
 T08:{region:'temple',path:[0],tools:['binoculars']},
 T09:{region:'temple',path:[1],tools:['torch','telescope']}
};
function put(bag,id,size){for(let r=0;r<2;r++)for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){const p={id,x,y,r,charges:C.get(id).charges};if(C.valid(bag,p,size))return C.put(bag,p,size)}throw Error('cannot pack '+id)}
let saved=JSON.stringify({coins:0,xp:0,owned:{},seen:{},paid:{},history:[]});const ctx=vm.createContext({C,Balance:B,Exp,LootCatalog:LC,GameCelebration,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=code=>vm.runInContext(code,ctx);
assert.equal(Exp.secretRoutes.length,8);assert.equal(Exp.secretNodes.size,8);
const newItems=LC.entries.filter(e=>e.pool.endsWith('_secret'));assert.equal(newItems.length,8);
const received=new Set();
for(const [from,id,label,cost,tool,title,description,loot,exit,exitCost] of Exp.secretRoutes){
 const spec=cases[id];assert(spec);const entry=LC.entries.find(e=>e.name===loot);assert(entry);assert.equal(entry.region,spec.region);
 assert(C.items.some(p=>p.id===tool));assert(spec.tools.includes(tool));
 assert.equal(Exp.nodes[id][0],title);assert(!B.story.unique.includes(entry.id));assert(B.prices[entry.id]>0);
 assert(fs.existsSync(path.resolve(__dirname,'..',V.scene(id,spec.region,false))));
 assert(Collections.definitions.some(d=>d.items.includes(entry.id)));
 const size=C.defaultSize,bag=[...spec.tools,'water'].reduce((b,k)=>put(b,k,size),[]);
 for(let seed=0;seed<30;seed++){
  const s=Exp.start(bag,C,seed,{},size,spec.region,all);s.id=id+'-'+seed;
  for(const i of spec.path){assert(Exp.choose(s,i));s.pending=null}
  assert.equal(s.node,from);
  const index=Exp.nodes[from][2].findIndex(x=>x[1]===id);assert(index>=0);
  const card=V.route(s,index,Exp);assert(card.secret);assert(!card.reason);
  const blocked=JSON.parse(JSON.stringify(s));blocked.bag=blocked.bag.filter(p=>p.id!==tool);assert.equal(V.route(blocked,index,Exp).reason,'Нет предмета');assert(!Exp.choose(blocked,index));
  const before=s.bag.find(p=>p.id===tool).charges;assert(Exp.choose(s,index));assert.equal(s.node,id);assert(!s.pending);
  assert.equal(s.bag.find(p=>p.id===tool).charges,before===null?null:before-1);
  assert(s.explored.includes(id));
  // Save/reload at the secret location, then pack the find, not just discover it.
  const copy=JSON.parse(JSON.stringify(s));assert(Exp.choose(copy,0));assert.equal(copy.pending,loot);assert.equal(copy.node,exit);
  assert(copy.discovered.includes(entry.id));assert(!copy.bag.some(p=>p.id===entry.id));
  const discarded=JSON.parse(JSON.stringify(copy));discarded.pending=null;while(discarded.energy<Exp.choiceCost(discarded,0))assert(Exp.use(discarded,'water'));assert(Exp.choose(discarded,0));assert.equal(Exp.reward(discarded).finds,0);
  copy.bag=put(copy.bag,entry.id,copy.size);copy.pending=null;
  while(copy.energy<Exp.choiceCost(copy,0))assert(Exp.use(copy,'water'));
  assert(Exp.choose(copy,0));assert(copy.ending);assert(Exp.reward(copy).qualified);assert(Exp.reward(copy).finds>0);
  if(seed===0){ctx.s=copy;const coins=JSON.parse(saved).coins;assert(run('settle(s)'));assert.equal(JSON.parse(saved).owned[entry.id],1);assert(JSON.parse(saved).coins>coins);const once=saved;run('settle(s)');assert.equal(saved,once);received.add(entry.id)}
  const skipped=JSON.parse(JSON.stringify(s));assert(Exp.choose(skipped,1));assert(!skipped.pending);assert(!skipped.discovered.includes(entry.id));
 }
}
assert.equal(received.size,8);
const profile=JSON.parse(saved);assert.equal(Collections.summary(profile).ready,4);
for(const d of Collections.definitions.filter(d=>d.id.endsWith('_secrets'))){assert(Collections.status(profile,d.id).ready);const next=Collections.claim(profile,d.id);assert(next);assert(!Collections.claim(next,d.id))}
console.log('PASS: 8 secret branches, 240 real routes, each obtainable with real gear and starter board, exact tool use, pack-or-discard, safe return, one-time settlement and 4 new collections');
