const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {Exp}=require('../expedition'),{Core:C}=require('../inventory'),{Balance:B}=require('../balance'),{EncounterCore:E}=require('../encounters'),{JourneyView:J}=require('../journey-view'),{LootCatalog:L}=require('../loot-catalog'),{I18n}=require('../localization');
require('../locale-events');
const clone=s=>JSON.parse(JSON.stringify(s)),start=(r,seed,bag=[])=>Exp.start(bag,C,seed,{},undefined,r,B.story.unique);
assert.equal(E.meetingDefinitions.length,4);
const counts={};
for(const def of E.meetingDefinitions){
 const {region:r}=def;let offered=0;
 const first=def.nodes[0];
 for(let seed=0;seed<2000;seed++){
  const legacy=start(r,seed);legacy.node=first;legacy.explored=[first];
  const s=clone(legacy);s.storyMeetings=1;const snapshot=clone(s),rng=s.rng;
  const offer=E.offer(s);assert.deepEqual(E.offer(snapshot),offer);assert.equal(s.rng,rng);assert.equal(E.offer(legacy),null);
  if(!offer)continue;offered++;assert.equal(offer.id,def.id);assert.equal(E.offer(s),null);assert(s.encounterSeen);
 }
 assert(offered>350&&offered<650,r+': '+offered);counts[r]=offered;
 assert(fs.existsSync(path.resolve(__dirname,'..',def.art)));
 assert(C.get(def.emblem));assert(C.get(def.options[1].loot).loot);assert.notEqual(L.tier(def.options[1].loot),'story');
 const s=start(r,55,[{id:'rope',x:0,y:0,r:0}]);s.node=first;s.energy=70;s.hp=80;s.encounterSeen=true;s.encounter={id:def.id,node:first,status:'offered'};
 const opt=Exp.encounterOptions(s)[1],manual=clone(s);assert(!opt.reason);assert(Exp.resolveEncounter(manual,1));assert.equal(manual.energy,70+opt.energy);assert.equal(manual.hp,80+opt.hp);assert.equal(manual.pending,C.get(opt.loot).name);assert.equal(Exp.reward(manual).coins,Exp.reward(s).coins);assert(!Exp.resolveEncounter(manual,1));
 const skip=clone(s);assert(Exp.resolveEncounter(skip,-1));assert.equal(skip.energy,s.energy);assert.equal(skip.pending,null);
 if(def.options[0].repair){
  assert(Exp.encounterOptions(s)[0].reason);
  s.bag[0].charges=1;const before=clone(s);const opt=Exp.encounterOptions(s)[0];assert.equal(opt.repairId,'rope');assert(!opt.reason);assert.deepEqual(s,before);
  assert(Exp.resolveEncounter(s,0));assert.equal(s.bag[0].charges,2);assert.equal(s.energy,62);assert(!Exp.resolveEncounter(s,0));
 }else{
  const before=clone(s),opts=Exp.encounterOptions(s);assert(!opts[0].reason,def.id);
  assert(Exp.resolveEncounter(s,0));assert.equal(s.energy,65);assert.equal(s.pending,null);assert.equal(s.meetingWard.amount,8);
  assert(!Exp.resolveEncounter(s,0));
  const saved=clone(s);
  for(const [i] of Exp.nodes[first][2].entries()){const raw=Exp.choiceDamage(before,i),ward=Math.min(8,raw);assert.equal(Exp.choiceDamage(saved,i),raw-ward);assert.equal(J.route(saved,i,Exp).ward,ward)}
  const i=Exp.nodes[first][2].findIndex((a,k)=>Exp.choiceDamage(before,k)>0&&!a[4]&&!Exp.choiceBlocked(saved,k));
  assert(i>=0);assert(Exp.choose(saved,i));assert(!saved.meetingWard);
 }
}
// Real entry integration: special meetings after first step are possible, and cache takes priority.
for(const [r,index] of [['caves',1],['temple',2],['island',1],['city',0]]){
 let found=0;
 for(let seed=0;seed<300;seed++){
  const s=start(r,seed);s.storyMeetings=1;
  assert(Exp.choose(s,index));if(s.encounter?.id==='meeting_'+r)found++;
 }
 assert(found>35,r+': '+found);
}
let cache=start('caves',12);cache.storyMeetings=1;cache.node='V03';cache.explored=['V03'];cache.variety={state:'followed'};assert.equal(E.offer(cache).id,'trail_cache_caves');
for(const lang of I18n.languages.slice(1).map(x=>x[0]))for(const label of ['Особая встреча','Нет повреждённого снаряжения','Нет опасного доступного пути','Следующий путь: до −8 урона','Безопасный проход','+1 заряд'])assert.doesNotMatch(I18n.translate(label,lang),/[А-Яа-яЁё]/);
console.log('PASS: 8000 deterministic encounter offers',JSON.stringify(counts),', first-step integration, cache priority, exact costs, repair cap, ward consumption, no free loot, skip/reload and localization');
