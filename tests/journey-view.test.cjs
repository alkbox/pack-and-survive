const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const {JourneyView:V}=require('../journey-view.js');
const {Core:C}=require('../inventory.js');
const {Exp:E}=require('../expedition.js');
for(const [id] of Object.entries(E.nodes)){const region=id.startsWith('C')?'city':id.startsWith('V')?'caves':id.startsWith('T')?'temple':'island';const p=V.scene(id,region,false);assert(p.endsWith('.webp'));if(region==='island')assert(fs.existsSync(path.join(__dirname,'..',p)),p)}
const s={bag:[{id:'rope',x:0,y:0,r:0,charges:null},{id:'water',x:0,y:1,r:0,charges:1}],energy:80,hp:100};
assert.equal(V.used(s,C),s.bag.reduce((n,p)=>n+C.dims(p.id,p.r).reduce((a,b)=>a*b),0));
assert.deepEqual(V.supplies(s,E).map(x=>x[0]),['water']);
assert.equal(V.supplies({...s,energy:100},E)[0][2],true);
assert.equal(V.scene('I10','temple',true),'assets/scenes/camp.webp');
console.log('Journey view: all scenes, supply filtering and bag capacity OK');
let count=0;
for(const [node,[,,choices]] of Object.entries(E.nodes)){
 const region=node.startsWith('C')?'city':node.startsWith('V')?'caves':node.startsWith('T')?'temple':'island';
 const trip=E.start([],C,7);trip.region=region;trip.node=node;
 for(let i=0;i<choices.length;i++){
  if(!E.routeVisible(trip,i)){assert(E.choiceBlocked(trip,i));continue}
  const before=JSON.stringify(trip),r=V.route(trip,i,E);
  assert.equal(JSON.stringify(trip),before,'UI cannot mutate expedition');
  assert.equal(r.label,choices[i][0]);assert.equal(r.index,i);
  assert.equal(r.energy,E.choiceCost(trip,i));assert.equal(r.damage,E.choiceDamage(trip,i));
  assert(fs.existsSync(path.join(__dirname,'..',r.art)),r.art);
  assert.equal(r.reason,choices[i][4]?'Нет предмета':'');
  if(choices[i][4]){
   const id=choices[i][4];const equipped={...trip,bag:[{id,charges:C.get(id).charges}]};
   assert.equal(V.route(equipped,i,E).reason,'');
  }
  count++;
 }
}
const beach=E.start([],C,7);
assert.equal(V.route(beach,0,E).art,'assets/scenes/jungle.webp');
assert.equal(V.route(beach,1,E).art,'assets/scenes/shore.webp');
assert.equal(V.route(beach,2,E).art,'assets/scenes/market.webp');
assert.equal(V.route(beach,0,E).damage,4);
assert.equal(V.route({...beach,energy:0},0,E).reason,'Энергия исчерпана');
assert.equal(V.route({...beach,energy:1},0,E).reason,'Недостаточно энергии');
assert.equal(V.route({...beach,node:'I09'},0,E).art,'assets/scenes/camp.webp');
assert.equal(V.route({...beach,node:'I06',knownShards:['seal_sun']},4,E).reason,'Уже собрано');
console.log('PASS: '+count+' route cards, correct cost, damage, requirements, art, home return and blockers');
