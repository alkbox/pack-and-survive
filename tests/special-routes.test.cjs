const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {SpecialExpedition:S}=require('../special-routes'),{Exp}=require('../expedition'),{Core:C}=require('../inventory'),{Balance:B}=require('../balance'),{EncounterCore:E}=require('../encounters'),{LootCatalog:L}=require('../loot-catalog'),{SaveCore:Save}=require('../saves'),{Puzzles:P}=require('../puzzles'),{JourneyView:J}=require('../journey-view'),{I18n}=require('../localization');
require('../locale-events');
const day='2026-12-18',all=Object.keys(S.regions),clone=x=>JSON.parse(JSON.stringify(x));
assert(!S.offer({history:[]},day,all,2));
assert.equal(S.offer({history:[]},day,['island'],3).region,'island');
const offers=new Set(),conditions=new Set();
for(let i=0;i<365;i++){const d=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),o=S.offer({history:[]},d,all,3);assert.deepEqual(o,S.offer({history:[]},d,all,99));offers.add(o.region);conditions.add(o.condition);assert(!o.used)}
assert.equal(offers.size,4);assert.equal(conditions.size,2);
assert(S.offer({history:[{specialDay:day}]},day,all,3).used);assert(S.offer({history:[{specialDay:'2026-12-19'}]},day,all,3).used);assert(!S.offer({history:[{specialDay:'2026-12-17'}]},day,all,3).used);
function start(r,seed,bag=[]){return Exp.start(bag,C,seed,{},undefined,r,B.story.unique)}
const exits=['I09','I10','C06','V07','T07'];
for(const [r,route] of [['island',[1,0]],['city',[0,1]],['caves',[0,0]],['temple',[0,2]]]){
 const cfg=S.regions[r];assert.equal(L.tier(cfg.loot),'rare');assert(C.get(cfg.tool));assert(fs.existsSync(cfg.art));
 for(const condition of Object.keys(S.conditions)){
  for(let seed=0;seed<100;seed++){
   const bag=[{id:'shovel',x:0,y:0,r:0}],n=start(r,seed,bag),s=clone(n);
   assert(S.enable(s,{day,region:r,condition,used:false}));assert(!S.enable(s,{day,region:r,condition}));assert(!S.enable(n,{day,region:r,condition,used:true}));
   for(const node of Object.keys(Exp.nodes)){
    const a=clone(s),b=clone(n);a.node=b.node=node;
    for(const [i,t] of Exp.nodes[node][2].entries()){
     const extra=t[2]>0&&!exits.includes(t[1])?S.conditions[condition]:{energy:0,hp:0};
     assert.equal(Exp.choiceCost(a,i),Exp.choiceCost(b,i)+extra.energy);
     assert.equal(Exp.choiceDamage(a,i),Exp.choiceDamage(b,i)+extra.hp);
     assert.equal(J.route(a,i,Exp).energy,Exp.choiceCost(a,i));
    }
   }
   for(const [k,i] of route.entries()){
    assert(Exp.choose(s,i),r+' '+seed+' '+k);assert(Exp.choose(n,i));
    s.pending=null;n.pending=null;
    if(k===0)assert(!s.encounter);
   }
   assert.equal(S.progress(s),2);assert.equal(s.encounter?.id,'special_cache_'+r);assert(!E.offer(s));
   const opt=Exp.encounterOptions(s)[0];assert(!opt.reason);const reward=Exp.reward(s);
   assert(Exp.resolveEncounter(s,0));assert.equal(s.pending,C.get(cfg.loot).name);assert(!s.bag.some(p=>p.id===cfg.loot));assert.deepEqual(Exp.reward(s),reward);assert(!Exp.resolveEncounter(s,0));assert(!E.offer(s));
   const copy=Save.expedition({version:2,trip:clone(s)},C,B,Exp,P).trip;assert.deepEqual(copy.special,s.special);assert.equal(copy.pending,s.pending);
   const broken=clone(s);broken.special.condition='cheat';assert.throws(()=>Save.expedition({version:2,trip:broken},C,B,Exp,P));
  }
 }
 const d=E.specialDefinitions.find(x=>x.region===r),s=start(r,1,[{id:cfg.tool,x:0,y:0,r:0}]);S.enable(s,{day,region:r,condition:'fatigue'});s.node=d.region==='city'?'C05':'I07';s.encounterSeen=true;s.encounter={id:d.id,node:s.node,status:'offered'};s.energy=65;s.hp=80;
 const before=s.bag[0].charges;assert(Exp.resolveEncounter(s,1));assert.equal(s.energy,57);assert.equal(s.hp,80);assert.equal(s.bag[0].charges,before===null?null:before-1);
}
// An early retreat consumes the attempt, without awarding any bonus coins.
let saved=JSON.stringify({coins:0,xp:0,owned:{},history:[],delivered:{}});
const ctx=vm.createContext({C,Balance:B,Exp,SpecialExpedition:S,RewardAds:{dayKey:()=>day},localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert(){},placed:[],save(){}});vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
const n=start('island',7);S.enable(n,{day,region:'island',condition:'fatigue'});n.id='special-first';Exp.finish(n,true);ctx.s=n;const reward=vm.runInContext('settle(s)',ctx);assert.equal(reward.coins,0);
const p=JSON.parse(saved);assert.equal(p.history[0].specialDay,day);assert(S.offer(p,day,all,3).used);assert(!S.offer(p,'2026-12-19',all,3).used);const before=saved;vm.runInContext('settle(s)',ctx);assert.equal(saved,before);
for(const lang of I18n.languages.slice(1).map(x=>x[0]))for(const t of ['Особая экспедиция','Принять вызов','Путь к тайнику: 1/2',...Object.values(S.conditions).flatMap(c=>[c.title,c.text])])assert.doesNotMatch(I18n.translate(t,lang),/[А-Яа-яЁё]/);
console.log('PASS: 365 daily offers, 800 real expeditions, both risk types, 4 rare caches, exact cost preview, no extra coins or duplicated loot, day limit and rollback, early return, tool use, save validation and localization');
