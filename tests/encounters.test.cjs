const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,E=require('../encounters.js').EncounterCore,LC=require('../loot-catalog.js').LootCatalog;
const regions=['island','city','caves','temple'],nodes=['I07','C03','V03','T03'],known=B.story.unique;
const item=id=>({id,x:0,y:0,r:0,charges:C.get(id).charges});
const start=(r,seed=5,bag=[])=>Exp.start(bag,C,seed,{},undefined,r,known);
function at(d,bag=[]){const s=start(d.region,5,bag);s.node=nodes[regions.indexOf(d.region)];s.explored=['first',s.node];s.hp=60;s.energy=60;s.encounterSeen=true;s.encounter={id:d.id,node:s.node,status:'offered'};return s}
assert.equal(E.definitions.length,24);assert.equal(new Set(E.definitions.map(d=>d.id)).size,24);
const seen=new Set(),counts={};
for(const [i,region] of regions.entries()){
 const defs=E.definitions.filter(d=>d.region===region);assert.equal(defs.length,6);let offers=0;
 for(let seed=0;seed<2000;seed++){
  const s=start(region,seed);s.encounterVersion=1;s.node=nodes[i];s.explored=['first',s.node];s.energy=80;s.hp=80;
  const snapshot=JSON.parse(JSON.stringify(s)),rng=s.rng,r=E.offer(s);
  assert.deepEqual(E.offer(snapshot),r,'save/reload must not reroll');assert.equal(s.rng,rng);
  if(r){offers++;seen.add(r.id);assert.equal(E.byId[r.id].region,region);assert.equal(E.offer(s),null);assert(E.current(s))}
 }
 assert(offers>850&&offers<1350,region+' '+offers);counts[region]=offers;
}
assert.equal(seen.size,16);
for(const def of E.definitions){
 assert(fs.existsSync(path.resolve(__dirname,'..',def.art)),def.art);
 for(const [i,opt] of def.options.entries()){
  if(opt.tool)assert(C.get(opt.tool)&&!C.get(opt.tool).loot);
  if(opt.loot){assert(C.get(opt.loot).loot);assert.notEqual(LC.tier(opt.loot),'story');assert(fs.existsSync(path.resolve(__dirname,'..','assets/items',opt.loot+(opt.loot==='coin'?'.png':'.webp'))))}
  const s=at(def,opt.tool?[item(opt.tool)]:[]);
  const before=JSON.parse(JSON.stringify(s));const options=Exp.encounterOptions(s);assert.deepEqual(s,before);
  const choice=options[i];assert.equal(choice.reason,'');assert.equal(choice.energy,opt.energy||0);assert.equal(choice.hp,opt.hp||0);
  assert(Exp.resolveEncounter(s,i));assert.equal(s.energy,before.energy+choice.energy);assert.equal(s.hp,before.hp+choice.hp);
  assert.equal(s.encounter.status,'resolved');assert.equal(s.encounter.energy,choice.energy);assert.equal(s.encounter.hp,choice.hp);
  if(opt.tool){const p=s.bag.find(p=>p.id===opt.tool),old=before.bag[0].charges;assert.equal(p.charges,old===null?null:old-1)}
  if(opt.loot){assert.equal(s.pending,C.get(opt.loot).name);assert(s.discovered.includes(opt.loot));assert(!s.bag.some(p=>p.id===opt.loot));assert.equal(Exp.reward(s).finds,0)}
  const saved=JSON.parse(JSON.stringify(s));assert(!Exp.resolveEncounter(saved,i));assert.deepEqual(saved,s);
  if(opt.tool){const noTool=at(def);const snap=JSON.stringify(noTool);assert(Exp.encounterOptions(noTool)[i].reason);assert(!Exp.resolveEncounter(noTool,i));assert.equal(JSON.stringify(noTool),snap)}
  if(opt.loot){const duplicate=at(def,[item(opt.loot),...(opt.tool?[item(opt.tool)]:[])]);assert(Exp.encounterOptions(duplicate)[i].reason)}
 }
}
let s=at(E.byId.island_boulder);s.energy=5;assert(Exp.encounterOptions(s)[0].reason);assert(!Exp.resolveEncounter(s,0));assert(Exp.resolveEncounter(s,-1));assert.equal(s.energy,5);assert(!Exp.resolveEncounter(s,-1));
s=at(E.byId.island_shade);s.energy=96;assert.equal(Exp.encounterOptions(s)[0].energy,4);assert(Exp.resolveEncounter(s,0));assert.equal(s.energy,100);
s=at(E.byId.island_boulder);s.pending='Старинное кольцо';assert.deepEqual(Exp.encounterOptions(s),[]);assert(!Exp.resolveEncounter(s,0));s.pending=null;s.puzzle={};assert(!Exp.resolveEncounter(s,0));
s=at(E.byId.island_boulder);assert(!Exp.choose(s,999));assert(E.current(s));assert(Exp.choose(s,2));assert.equal(s.encounter,null);assert(s.encounterSeen);assert(s.log.some(x=>x.startsWith('Событие пропущено')));
s=at(E.byId.city_workshop);delete s.encounterVersion;s.encounterSeen=false;s.encounter=null;assert.equal(E.offer(s),null);
s=start('island');s.node='I07';s.explored=['I07'];assert.equal(E.offer(s),null);
s=at(E.byId.city_workshop);s.encounterSeen=false;s.encounter=null;s.hp=10;assert.equal(E.offer(s),null);
s=at(E.byId.city_workshop);s.encounterSeen=false;s.encounter=null;s.node='C06';assert.equal(E.offer(s),null);
// Actual route integration: compare RNG and resources with encounters disabled, then resolve one optional find.
let offered=0;
for(let seed=0;seed<300;seed++){
 const x=start('island',seed,[item('shovel')]),y=JSON.parse(JSON.stringify(x));y.encounterVersion=0;
 for(const index of [1,0]){
  assert(Exp.choose(x,index));assert(Exp.choose(y,index));
  assert.equal(x.energy,y.energy);assert.equal(x.hp,y.hp);assert.equal(x.rng,y.rng);assert.equal(x.pending,y.pending);
  x.pending=null;y.pending=null;
 }
 if(x.encounter){offered++;assert.equal(x.node,'I07');assert.equal(x.encounter.status,'offered');assert(Exp.choose(x,2));assert.equal(x.encounter,null)}
}
assert(offered>100&&offered<220,offered);
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),js=fs.readFileSync(path.resolve(__dirname,'../journey.js'),'utf8');
assert(html.indexOf('encounters.js')<html.indexOf('expedition.js'));assert(js.includes("next.encounterVersion=0"));
console.log('PASS: 24 encounters, 8000 deterministic offers '+JSON.stringify(counts)+', exact costs and charges, skip/reload, no duplicate, low resources, tutorial, legacy, existing RNG, '+offered+' real-route offers');
