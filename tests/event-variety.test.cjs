const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,E=require('../encounters.js').EncounterCore,V=require('../journey-view.js').JourneyView;
const regions=['island','city','caves','temple'],known=B.story.unique;
const newer=B.events.filter(e=>e.routeNodes),newChoices=E.definitions.filter(e=>e.nodes);
assert.equal(newer.length,8);assert.equal(newChoices.length,8);
const newSeen=new Set(),choiceSeen=new Set();let offers=0;
for(const d of newChoices){
 for(const node of d.nodes){
  assert(Exp.nodes[node],node);let found=0;
  for(let seed=0;seed<500;seed++){
   const s=Exp.start([],C,seed,{},undefined,d.region,known);s.node=node;s.explored=['first',node];const old=JSON.parse(JSON.stringify(s));old.encounterVersion=1;
   const before=JSON.parse(JSON.stringify(s)),rng=s.rng,r=E.offer(s);assert.deepEqual(E.offer(before),r);assert.equal(s.rng,rng);
   if(r){offers++;const def=E.byId[r.id];assert.equal(def.region,d.region);assert(!def.nodes||def.nodes.includes(node));if(r.id===d.id){found++;choiceSeen.add(d.id)}assert.equal(E.offer(s),null)}
   const legacy=E.offer(old);assert(!legacy||!E.byId[legacy.id].nodes);
  }
  assert(found>15,d.id+' '+node+' '+found);
 }
}
assert.equal(choiceSeen.size,8);
const size=C.defaultSize,water={id:'water',x:3,y:0,r:0},torch={id:'torch',x:0,y:0,r:0},rope={id:'rope',x:1,y:0,r:0},shovel={id:'shovel',x:2,y:0,r:0},knife={id:'knife',x:0,y:0,r:0};
function pack(s){
 const item=C.loot.find(i=>i.name===s.pending);assert(item);
 for(let r=0;r<2;r++)for(let y=0;y<s.size.h;y++)for(let x=0;x<s.size.w;x++){const piece={id:item.id,x,y,r,charges:null};if(C.valid(s.bag,piece,s.size)){s.bag=C.put(s.bag,piece,s.size);s.pending=null;return true}}return false
}
const routes=[['island',[shovel,water],[1,0,2,0]],['island',[knife,water],[0,0,1,2,2,0]],['city',[rope,water],[1,0,1,0]],['city',[torch,water],[2,1,1,0]],['caves',[torch,rope,water],[2,0,2,0]],['caves',[torch,rope,water],[0,0,0,2,0]],['temple',[torch,rope,water],[0,0,2,0]],['temple',[torch,rope,water],[1,0,2,0]]];
// Island jungle route reaches I04 then I07 then home.
routes[1][2]=[0,0,1,2,2,0];
let trips=0,automatic=0;
for(const [region,gear,route] of routes){
 for(let seed=0;seed<200;seed++){
  const s=Exp.start(gear,C,Math.imul(seed+1,2654435761)>>>0,{},size,region,known);
  for(const i of route){
   while(s.energy<Exp.choiceCost(s,i))assert(Exp.use(s,'water'));
   assert(Exp.choose(s,i),region+' '+s.node+' '+i);
   if(s.pending){if(!pack(s))s.pending=null}
   if(s.lastEvent){automatic++;const d=B.events.find(e=>e.id===s.lastEvent.id);if(d?.routeNodes){newSeen.add(d.id);assert.equal(d.region,region);assert(d.routeNodes.includes(s.node));const card=V.eventCard(s,B);assert(card);assert.equal(card.title,d.title);assert(fs.existsSync(path.resolve(__dirname,'..',card.art)));assert.deepEqual(V.eventCard(JSON.parse(JSON.stringify(s)),B),card)}}
   if(s.encounter?.status==='offered'&&!s.pending&&!s.puzzle)assert(Exp.resolveEncounter(s,-1));
  }
  assert(s.ending);assert(s.hp>0);assert(Exp.reward(s).qualified);assert(s.events.length<=2);assert.equal(new Set(s.events).size,s.events.length);assert(s.negative<=(region==='island'?2:1));trips++;
 }
}
assert.equal(newSeen.size,8,[...newSeen]);
const I=require('../localization.js').I18n;for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+f);
for(const [lang] of I.languages.slice(1)){
 for(const d of newer)for(const text of [d.title,d.description,d.text])assert(!/[А-Яа-яЁё]/.test(I.translate(text,lang)),lang+' '+text);
 for(const d of newChoices)for(const text of [d.title,d.description,...d.options.map(x=>x.label)])assert(!/[А-Яа-яЁё]/.test(I.translate(text,lang)),lang+' '+text)
}
// Legacy active expeditions still draw the original pool, despite the larger catalog.
for(const region of regions)for(let seed=0;seed<200;seed++){
 const s=Exp.start([],C,seed,{},size,region,known);delete s.eventVersion;s.encounterVersion=1;assert(Exp.choose(s,0));assert(!newer.some(d=>d.id===s.lastEvent?.id))
}
console.log('PASS: '+trips+' real no-ad routes, '+automatic+' automatic moments, '+offers+' deterministic interactive offers, scene restrictions, caps, old saves, all 8+8 new events and translations');
