const assert=require('node:assert/strict');
const {Exp}=require('../expedition'),{Core:C}=require('../inventory'),{Balance:B}=require('../balance'),{EncounterCore:E}=require('../encounters'),{JourneyView:J}=require('../journey-view'),{I18n}=require('../localization');
require('../locale-events');
const clone=s=>JSON.parse(JSON.stringify(s)),regions=['island','city','caves','temple'];
const start=(r,n,bag=[])=>Exp.start(bag,C,n,{},undefined,r,B.story.unique);
const counts={};
for(const region of regions){
 const count={normal:0,shortcut:0,cache:0},targets=new Set();
 for(let seed=0;seed<2000;seed++){
  const legacy=start(region,seed),s=clone(legacy),another=clone(s),newbie=clone(s);
  assert(!Exp.enableVariety(newbie,1));assert.deepEqual(newbie,legacy);
  const enabled=Exp.enableVariety(s,2);assert.equal(Exp.enableVariety(another,2),enabled);assert.deepEqual(s,another);assert.equal(s.rng,legacy.rng);
  if(!enabled){count.normal++;continue}
  const {kind,index}=s.variety;count[kind]++;targets.add(index);const marker=Exp.routeVariation(s,index);
  assert(marker);assert.equal(marker.discount,kind==='shortcut'?3:0);
  for(const [i] of Exp.nodes[s.node][2].entries())assert.equal(Exp.choiceCost(s,i),Exp.choiceCost(legacy,i)-(i===index?marker.discount:0));
  assert.deepEqual(J.route(s,index,Exp).variation,marker);
  const alt=clone(s),other=Exp.nodes[s.node][2].findIndex((a,i)=>i!==index&&!a[4]&&!a[5]&&!a[6]);
  if(other>=0){assert(Exp.choose(alt,other));assert.equal(alt.variety.state,'missed');assert(!alt.encounter?.id.startsWith('trail_cache_'))}
  const cost=Exp.choiceCost(s,index);assert(Exp.choose(s,index));assert(Exp.choose(legacy,index));
  assert.equal(s.rng,legacy.rng);assert.equal(s.energy,Math.min(100,legacy.energy+marker.discount));assert.equal(s.hp,legacy.hp);assert.equal(s.pending,legacy.pending);assert.equal(Exp.reward(s).coins,Exp.reward(legacy).coins);
  if(kind==='shortcut'){assert.equal(s.variety.state,'used');continue}
  assert.equal(s.variety.state,'arrived');assert.equal(s.encounter.id,'trail_cache_'+region);assert(s.encounterSeen);
  assert.equal(E.offer(s),null);
  const def=E.current(s),opts=Exp.encounterOptions(s);
  assert.equal(opts.length,3);assert(opts[1].reason);assert(!opts[0].reason);assert(!opts[2].reason);
  const manual=clone(s),skip=clone(s),scout=clone(s);
  assert(Exp.resolveEncounter(manual,0));assert.equal(manual.energy,s.energy+opts[0].energy);assert.equal(manual.pending,C.get(def.options[0].loot).name);assert.equal(Exp.reward(manual).coins,Exp.reward(s).coins);assert(!Exp.resolveEncounter(manual,0));
  assert(Exp.resolveEncounter(skip,-1));assert.equal(skip.energy,s.energy);assert.equal(skip.pending,null);
  assert(Exp.resolveEncounter(scout,2));assert.equal(scout.energy,s.energy-2);assert.equal(scout.pending,null);assert.equal(scout.variety.state,'scouted');assert(!Exp.resolveEncounter(scout,2));
  const saved=clone(scout);assert.deepEqual(saved,scout);
  for(const [i,a] of Exp.nodes[s.node][2].entries()){
   const marker=Exp.routeVariation(saved,i),base=Exp.choiceCost(s,i);
   assert.equal(Exp.choiceCost(saved,i),marker?Math.max(1,base-5):base);
   if(['I09','I10','C06','V07','T07'].includes(a[1]))assert.equal(marker,null);
  }
  const route=Exp.nodes[s.node][2].findIndex((a,i)=>!a[4]&&!Exp.choiceBlocked(saved,i)&&Exp.routeVariation(saved,i));
  if(route!==-1){assert(Exp.choose(saved,route));assert.equal(saved.variety.state,'used');assert(!Exp.routeVariation(saved,route))}
 }
 assert(targets.size>=2);for(const n of Object.values(count))assert(n>550&&n<800,region+JSON.stringify(count));counts[region]=count;
}
for(const def of E.trailDefinitions){
 const tool=def.options[1].tool;
 const s=start(def.region,42,[{id:tool,x:0,y:0,r:0}]);s.node=Exp.nodes[s.node][2][0][1];s.variety={state:'arrived'};s.encounter={id:def.id,node:s.node,status:'offered'};s.energy=70;s.hp=80;
 const before=s.bag[0].charges;assert(Exp.resolveEncounter(s,1));assert.equal(s.energy,64);assert.equal(s.hp,80);assert.equal(s.bag[0].charges,before===null?null:before-1);assert.equal(s.pending,C.get(def.options[1].loot).name);assert(!Exp.resolveEncounter(s,1));
}
for(const lang of I18n.languages.slice(1).map(x=>x[0]))for(const label of ['Следы тайника','Короткая тропа','Разведанный путь','Следующий путь: −5 энергии'])assert.doesNotMatch(I18n.translate(label,lang),/[А-Яа-яЁё]/);
console.log('PASS: 8000 repeat expedition seeds, distribution',JSON.stringify(counts),', exact route cost, deterministic save, tutorial protected, optional single cache, gear, scout and return economics');
