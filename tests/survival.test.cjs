const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,R=require('../rewarded.js').RewardAds;
const place=(id,x=0,y=0)=>({id,x,y,r:0,charges:C.get(id).charges});
const start=(bag=[],seed=7)=>Exp.start(bag,C,seed);
const quiet=s=>{s.events=['old1','old2'];return s};
let s=quiet(start([place('water'),place('med',2,0)]));
assert(Exp.modern(s));assert.equal(Exp.choiceCost(s,0),10);assert.equal(Exp.choiceDamage(s,0),4);
assert(Exp.choose(s,0));assert.equal(s.energy,90);assert.equal(s.hp,96);s.pending=null;
assert.equal(Exp.choiceDamage(s,1),10);assert(Exp.choose(s,1));assert.equal(s.hp,86);
assert(Exp.use(s,'med'));assert.equal(s.hp,100);
assert(Exp.use(s,'water'));assert.equal(s.energy,96);
let legacy=quiet(start());delete legacy.survivalVersion;assert.equal(Exp.choiceCost(legacy,0),5);assert.equal(Exp.choiceDamage(legacy,0),0);
s=quiet(start([place('water')]));s.node='I07';s.energy=0;
assert(Exp.exhausted(s));assert(!Exp.choose(s,2));assert(Exp.use(s,'water'));assert.equal(s.energy,30);assert(Exp.choose(s,2));
s=quiet(start());s.node='I07';s.energy=0;s.bag=[place('ring')];assert(!Exp.choose(s,2));let assisted=R.grantSupport(s,'energy');assert.equal(assisted.energy,20);assert(!Exp.exhausted(assisted));assert(Exp.choose(assisted,2));assert(!R.grantSupport(assisted,'energy'));assert.equal(s.energy,0);
Exp.finish(s,true);assert.equal(s.ending,'Эвакуация');assert(s.bag.some(p=>p.id==='ring'));assert.equal(Exp.reward(s).coins,0);assert(!Exp.reward(s).qualified);
s=quiet(start());s.node='I09';s.energy=Exp.choiceCost(s,0);assert(Exp.choose(s,0));assert.equal(s.ending,'Успешное возвращение');assert.equal(s.energy,0);
const doomed=quiet(start());doomed.id='failed';doomed.node='I04';doomed.hp=10;
doomed.bag=[place('rope'),place('ring',0,1),place('coin',1,1),place('map',2,1),place('seal_sun',3,1)];
assert(Exp.choose(doomed,1));assert.equal(doomed.ending,'Экспедиция провалена');assert.equal(doomed.hp,0);assert.equal(doomed.lostLoot.length,1);assert(doomed.bag.some(p=>p.id==='rope'));assert(doomed.bag.some(p=>p.id==='map'));assert(doomed.bag.some(p=>p.id==='seal_sun'));assert(!doomed.bag.some(p=>p.id===doomed.lostLoot[0]));assert.equal(Exp.reward(doomed).coins,0);assert(!Exp.reward(doomed).qualified);assert(!Exp.use(doomed,'med'));Exp.finish(doomed,true);assert.equal(doomed.ending,'Экспедиция провалена');
let saved=JSON.stringify({coins:100,history:[],supplies:{water:2,med:2}});const ctx=vm.createContext({C,Balance,Exp,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);ctx.s=doomed;
const run=t=>vm.runInContext(t,ctx);assert.equal(run('settle(s)').coins,0);assert.equal(run('completedTrips()'),0);assert.equal(run('profile.coins'),100);assert.equal(run('profile.owned.seal_sun'),1);assert(!run('profile.owned[s.lostLoot[0]]'));run('settle(s)');assert.equal(run('profile.history.length'),1);assert.equal(R.bonusAmount(JSON.parse(saved),doomed,'failed'),0);
let survivors=0,spent=0;
for(let seed=0;seed<200;seed++){
 const t=start([place('shovel'),place('water',1,0)],seed);
 for(const i of [1,0,2,0]){assert(Exp.choose(t,i));t.pending=null}assert(t.ending==='Успешное возвращение');survivors++;
 const u=start([place('binoculars'),place('telescope',3,0),place('water',2,0)],seed);
 for(const i of [3,0,3,1,0]){while(u.energy<Exp.choiceCost(u,i)||Exp.exhausted(u)){assert(Exp.use(u,'water'));spent++}assert(Exp.choose(u,i));if(u.pending==='Ключ хранителя')u.bag=C.put(u.bag,place('ancient_key',0,3),u.size);u.pending=null}
 while(u.energy<Exp.choiceCost(u,0)||Exp.exhausted(u)){assert(Exp.use(u,'water'));spent++}assert(Exp.choose(u,0));assert(u.ending);
}
console.log('PASS: survival rules, old save, recovery, evacuation, failure/settlement, one-time video, '+survivors+' safe novice routes and '+spent+' water uses in longer trips');
