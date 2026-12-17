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
