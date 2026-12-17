const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp;
let saved=JSON.stringify({coins:30000,xp:0,history:[],supplies:{water:2,med:2,battery:1}});
const ctx=vm.createContext({C,Balance,Exp,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const r=s=>vm.runInContext(s,ctx);
for(const [id,price] of [['thermos',110],['bandage',45],['repair_kit',125]]){
 assert.equal(r('profile.supplies.'+id),0);let before=r('profile.coins');assert(r('purchaseSupply("'+id+'")'));assert.equal(r('profile.coins'),before-price);assert.equal(r('profile.supplies.'+id),1);assert(!r('purchaseSupply("'+id+'")'));
}
for(const id of ['gloves','helmet','grappling_hook'])assert(!r('purchaseGear("'+id+'")'));
r('profile.history=Array.from({length:3},()=>({ending:"Успешное возвращение",reward:{qualified:true}}))');
assert(r('purchaseGear("gloves")'));assert(!r('purchaseGear("gloves")'));assert(!r('purchaseGear("helmet")'));
r('for(const id of Balance.story.shards)profile.owned[id]=1');assert(r('purchaseGear("helmet")'));assert(!r('purchaseGear("grappling_hook")'));
r('for(const id of Balance.story.mapFragments)profile.owned[id]=1');assert(r('purchaseGear("grappling_hook")'));
assert(!r('purchaseUpgrade("pickaxe")'));assert(r('purchaseGear("pickaxe")'));
for(const [id,caps] of [['rope',[4,5,6]],['shovel',[5,6,7]],['pickaxe',[4,5,6]]]){for(const cap of caps){assert(r('purchaseUpgrade("'+id+'")'));assert.equal(r('gearCapacity(profile,"'+id+'")'),cap)}assert(!r('purchaseUpgrade("'+id+'")'))}
const placed=[{id:'thermos',x:0,y:0,r:0},{id:'bandage',x:1,y:0,r:0},{id:'repair_kit',x:1,y:1,r:0},{id:'rope',x:3,y:0,r:0},{id:'gloves',x:0,y:2,r:0},{id:'helmet',x:1,y:2,r:0}];
let valid=[];for(const p of placed){assert(C.valid(valid,p));valid.push(p)}
const s=Exp.start(placed,C,1,{rope:6});assert(!Exp.use(s,'thermos'));assert(!Exp.use(s,'bandage'));assert(!Exp.use(s,'repair_kit','rope'));
s.energy=70;s.hp=90;assert(Exp.use(s,'thermos'));assert.equal(s.energy,100);assert(!Exp.has(s,'thermos'));assert(Exp.use(s,'bandage'));assert.equal(s.hp,100);assert(!Exp.has(s,'bandage'));
s.bag.find(p=>p.id==='rope').charges=0;assert(Exp.repairTargets(s).includes('rope'));assert(!Exp.use(s,'repair_kit','med'));assert(Exp.use(s,'repair_kit','rope'));assert.equal(s.bag.find(p=>p.id==='rope').charges,2);assert(!Exp.has(s,'repair_kit'));
s.node='I04';s.events=['old1','old2'];assert.equal(Exp.choiceDamage(s,1),15);assert(Exp.choose(s,1));assert.equal(s.hp,85);
let g=Exp.start([{id:'gloves',x:0,y:0,r:0}],C,1);g.node='I04';assert.equal(Exp.choiceDamage(g,1),20);g.bag=[];assert.equal(Exp.choiceDamage(g,1),25);assert(!Exp.choose(g,4));
g.bag=[{id:'grappling_hook',x:0,y:0,r:0,charges:3}];assert(Exp.choose(g,4));assert.equal(g.node,'I05');assert.equal(g.energy,71);assert.equal(g.bag[0].charges,2);
ctx.placed=placed;ctx.s=s;r('settle({...s,id:"shop-expansion-trip",ending:"Успешное возвращение"})');for(const id of ['thermos','bandage','repair_kit'])assert.equal(r('profile.supplies.'+id),0);
for(const id of ['thermos','bandage','repair_kit','gloves','helmet','grappling_hook'])assert(fs.statSync(require.resolve('../assets/items/'+id+'.webp')).size>1000);
console.log('PASS: new supplies, gear gates, duplicate purchases, 9 upgrades, repair, protection without stacking, hook route, settlement, new art');
