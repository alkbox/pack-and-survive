const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {Core:C}=require('../inventory'),{Balance:B}=require('../balance'),{Exp}=require('../expedition'),{EncounterCore:E}=require('../encounters'),{LootCatalog:L}=require('../loot-catalog'),{SaveCore:S}=require('../saves'),{Puzzles:P}=require('../puzzles');
const known=B.story.unique,item=id=>({id,x:0,y:0,r:0,charges:C.get(id).charges});
const start=(region,seed,bag=[])=>Exp.start(bag,C,seed,{},undefined,region,known);
const copy=s=>JSON.parse(JSON.stringify(s));
assert.equal(E.rareDefinitions.length,8);assert.equal(new Set(E.rareDefinitions.map(d=>d.id)).size,8);
const counts={},seen=new Set();let trials=0,offers=0,rare=0,delta=0;
for(const d of E.rareDefinitions){
 assert(fs.existsSync(path.resolve(__dirname,'..',d.art)));assert(fs.existsSync(path.resolve(__dirname,'../assets/items',d.emblem+'.webp')));
 assert(['rare','epic'].includes(L.tier(d.emblem)));
 for(const node of d.nodes)assert(Exp.nodes[node]);
 for(const o of d.options){
  assert(C.get(o.loot)?.loot);assert.equal(L.region(o.loot),d.region);assert.notEqual(L.tier(o.loot),'story');
  assert(!L.byId[o.loot].pool.endsWith('_secret'));if(o.tool)assert(C.get(o.tool)&&!C.get(o.tool).loot);
 }
 const node=d.nodes[0];
 for(let seed=0;seed<1500;seed++){
  const old=start(d.region,seed);old.node=node;old.explored=['first',node];old.energy=80;old.hp=80;
  const s=copy(old);s.rareEncounters=70;const before=copy(s),rng=s.rng;
  const a=E.offer(old),b=E.offer(s);trials++;assert.equal(!!a,!!b,'no increased encounter frequency');assert.equal(s.rng,rng);assert.deepEqual(E.offer(before),b);
  if(!b)continue;offers++;assert.equal(E.offer(s),null);
  const x=E.byId[b.id];if(!x.rare){assert.deepEqual(a,b);continue}
  rare++;seen.add(x.id);counts[x.id]=(counts[x.id]||0)+1;
  assert.equal(x.region,d.region);assert(x.nodes.includes(node));assert(!E.byId[a.id].rare);
  const maxPrice=def=>Math.max(0,...def.options.map(o=>B.prices[o.loot]||0));
  delta+=maxPrice(x)-maxPrice(E.byId[a.id]);
 }
 // Actual option resolution: an item is pending until manually fitted, not directly awarded.
 for(const [index,o] of d.options.entries()){
  const s=start(d.region,7,o.tool?[item(o.tool)]:[]);s.rareEncounters=70;s.node=node;s.explored=['first',node];s.energy=80;s.hp=80;s.encounterSeen=true;s.encounter={id:d.id,node,status:'offered'};
  const loaded=S.expedition({version:2,trip:copy(s)},C,B,Exp,P).trip;
  assert.deepEqual(Exp.encounterOptions(loaded),Exp.encounterOptions(s));assert(Exp.resolveEncounter(loaded,index));
  assert.equal(loaded.pending,C.get(o.loot).name);assert.equal(loaded.energy,80+o.energy);assert.equal(loaded.hp,80+(o.hp||0));
  assert(!loaded.bag.some(p=>p.id===o.loot));assert.equal(Exp.reward(loaded).finds,0);
  assert(!Exp.resolveEncounter(loaded,index));assert(loaded.discovered.includes(o.loot));
  if(o.tool){assert.equal(loaded.bag[0].charges,C.get(o.tool).charges===null?null:C.get(o.tool).charges-1);const noTool=copy(s);noTool.bag=[];assert(Exp.encounterOptions(noTool)[index].reason);assert(!Exp.resolveEncounter(noTool,index))}
  const weak=copy(s);weak.energy=5;assert(!Exp.resolveEncounter(weak,index));assert(Exp.resolveEncounter(weak,-1));
  assert.equal(weak.pending,null);assert.equal(weak.energy,5);
 }
}
assert.equal(seen.size,8);assert(rare/offers>.10&&rare/offers<.18);assert(delta/trials<45);
const routeCounts={};
for(const [region,gear,route] of [['island',['shovel'],[1,0,2,0]],['city',['rope'],[1,0,1,0]],['caves',['torch','rope'],[2,0,2,0]],['temple',['torch','rope'],[0,0,2,0]]]){
 let found=0;
 for(let seed=0;seed<1200;seed++){
  const bag=gear.map((id,x)=>({...item(id),x}));const s=start(region,seed,bag),old=copy(s);s.rareEncounters=70;
  let seen=false;
  for(const i of route){
   assert(Exp.choose(s,i));assert(Exp.choose(old,i));assert.equal(s.hp,old.hp);assert.equal(s.energy,old.energy);assert.equal(s.rng,old.rng);assert.equal(s.pending,old.pending);s.pending=old.pending=null;
   if(s.encounter&&E.current(s)?.rare){seen=true;assert(E.current(s).nodes.includes(s.node));assert(Exp.resolveEncounter(s,-1))}
  }
  assert(s.ending);assert(old.ending);assert.equal(Exp.reward(s).coins,Exp.reward(old).coins);if(seen)found++;
 }
 assert(found>20&&found<250,region+' '+found);routeCounts[region]=found;
}
console.log(JSON.stringify({trials,offers,rare,rareRate:rare/offers,potentialExtraSalePerEligibleStop:delta/trials,counts,routeCounts}));
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),js=fs.readFileSync(path.resolve(__dirname,'../journey.js'),'utf8');
assert(html.includes('encounters.js?v=020a70rare'));assert(js.includes('next.rareEncounters=70'));assert(js.includes("opportunity.rare?'Редкая возможность'"));
console.log('PASS: rare offers, eight scenes, one-slot cap, preservation of old routes/rng, save/restore, tool costs, no direct rewards, ordinary loot only');
