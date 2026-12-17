const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,V=require('../journey-view.js').JourneyView;
const defs=[...B.events,...B.survival.events];
const artExists=p=>assert(fs.existsSync(path.resolve(__dirname,'..',p)),p);
const known=B.story.unique;
const cases=[['island','I01',0],['city','C01',0],['caves','V01',0],['temple','T01',0]];
const seen=new Set();
for(const [region,node,index] of cases){
 for(let seed=0;seed<1500;seed++){
  const s=Exp.start([],C,seed,{},undefined,region,known);
  // Ranges include full/low resource values. The test deliberately includes capped positive gains.
  s.energy=50+(seed%51);s.hp=60+(seed%41);
  const oldEnergy=s.energy-Exp.choiceCost(s,index),oldHp=s.hp-Exp.choiceDamage(s,index);
  assert(Exp.choose(s,index));
  const rec=s.lastEvent;assert(rec,'successful arrival must record the event');seen.add(rec.id);
  const def=defs.find(e=>e.id===rec.id);
  assert.equal(s.energy,Math.max(0,Math.min(100,oldEnergy+(def.energy||0))));
  assert.equal(s.hp,Math.max(1,Math.min(100,oldHp+(def.hp||0))));
  assert.equal(rec.energy,s.energy-oldEnergy);assert.equal(rec.hp,s.hp-oldHp);
  assert.equal(rec.seq,s.events.length);assert.equal(rec.node,s.node);
  const before=JSON.stringify(s),card=V.eventCard(s,B);assert.equal(JSON.stringify(s),before);
  artExists(card.art);assert.deepEqual(card.deltas,[['energy',rec.energy],['hp',rec.hp]].filter(([,n])=>n!==0));
  assert.deepEqual(V.eventCard(JSON.parse(JSON.stringify(s)),B),card);
  assert(!Exp.choose(s,999));assert.deepEqual(V.eventCard(s,B),card);
  // Simulate arriving elsewhere or ending: don't repeat the earlier event.
  assert.equal(V.eventCard({...s,node:'I03'},B),null);
  assert.equal(V.eventCard({...s,ending:'Эвакуация'},B),null);
 }
}
for(const def of defs){
 const s={id:'a',node:'I02',events:[def.id],lastEvent:{id:def.id,node:'I02',seq:1,energy:def.energy||0,hp:def.hp||0}};
 assert(V.eventCard(s,B));artExists(V.eventCard(s,B).art);
}
const old={seed:1,node:'I02',events:['heat'],log:['Жара: −5 энергии']};
assert(V.eventCard(old,B).legacy);assert.deepEqual(V.eventCard(old,B).deltas,[]);
assert.equal(V.eventCard({...old,log:[...old.log,'Перешёл дальше']},B),null);
assert.equal(V.eventCard({...old,lastEvent:null},B),null);
let s=Exp.start([{id:'knife',x:0,y:0,r:0}],C,1);
assert(Exp.choose(s,0));s.pending=null;assert(Exp.choose(s,0));assert.equal(s.node,'I03');assert.equal(s.lastEvent,null);assert.equal(V.eventCard(s,B),null);
assert(V.situation(s));assert.equal(V.situation(s).art,V.scene('I03','island',false));artExists(V.situation(s).art);assert(!('deltas' in V.situation(s)));assert.equal(V.situation({...s,ending:'Эвакуация'}),null);
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),js=fs.readFileSync(path.resolve(__dirname,'../journey.js'),'utf8'),css=fs.readFileSync(path.resolve(__dirname,'../events.css'),'utf8');
assert(html.includes('events.css?v=020a27events'));assert(html.indexOf('theme.css')<html.indexOf('events.css'));
assert(js.includes('JourneyView.eventCard(s,Balance)'));assert(js.includes('presented.has(event.key)'));assert(!js.includes("event.className='exp-event'"));assert(css.includes('prefers-reduced-motion'));
console.log('PASS: 6000 deterministic events across all chapters, actual capped deltas, old saves, no stale event, rain without automatic penalty, '+defs.length+' illustrated event definitions');
