const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,R=require('../rewarded.js').RewardAds,Daily=require('../daily.js').Daily;
function take(s){const item=C.loot.find(v=>v.name===s.pending);if(!item)return false;for(let r=0;r<2;r++)for(let y=0;y<s.size.h;y++)for(let x=0;x<s.size.w;x++){const p={id:item.id,x,y,r,charges:null};if(C.valid(s.bag,p,s.size)){s.bag=C.put(s.bag,p,s.size);s.pending=null;return true}}return false}
function trip(region,gear,route,seed){
 const s=Exp.start(gear,C,seed,{},C.defaultSize,region,Balance.story.shards);
 for(const i of route){const cost=Exp.choiceCost(s,i);if(s.energy<cost)assert(Exp.use(s,'water'),'no-ad route needs water');assert(Exp.choose(s,i),s.node+' '+i);if(s.pending)assert(take(s),'loot should fit')}
 assert(s.ending);return s
}
const shovel=[{id:'shovel',x:0,y:0,r:0}],rope=[{id:'rope',x:0,y:0,r:0},{id:'water',x:1,y:0,r:0}],empty=trip('island',[],[2,2,0],7);
assert.equal(Exp.reward(empty).coins,15);assert(!Exp.reward(empty).qualified);
const abort=Exp.start([],C,7);Exp.finish(abort,true);assert.equal(Exp.reward(abort).coins,0);assert(!Exp.reward(abort).qualified);
const city=Exp.start(rope,C,6,{},C.defaultSize,'city',Balance.story.shards);
assert.equal(Exp.choiceCost(city,1),22);
assert(Exp.choose(city,1));assert.equal(city.energy,78+(Balance.events.find(e=>e.id===city.events[0])?.energy||0));
delete city.balanceVersion;assert.equal(Exp.choiceCost(city,0),15);
const cityRoute=[1,0,1,0],islandRoute=[1,0,2,0];let cityGross=0,islandGross=0;
for(let seed=0;seed<100;seed++){
 const a=trip('island',shovel,islandRoute,seed),b=trip('city',rope,cityRoute,seed);
 for(const s of [a,b]){const r=Exp.reward(s);assert(r.qualified);assert.equal(r.coins,r.base+r.exploration+r.finds);assert(s.hp>0)}
 islandGross+=Exp.reward(a).coins+Balance.prices.ring;
 cityGross+=Exp.reward(b).coins+Balance.prices.idol;
}
const p={coins:0,history:[],paid:{},adClaims:{tripCoins:{},shopDays:{}}};
for(let i=0;i<5;i++){p.history.push({tripId:'t'+i});p.paid['t'+i]={coins:100,qualified:i!==4}}
let n=p;for(let i=0;i<3;i++){n=R.grantBonus(n,{ending:'Успешное возвращение'},'t'+i,'2026-12-17');assert(n)}
assert.equal(n.coins,300);assert(!R.grantBonus(n,{ending:'Успешное возвращение'},'t3','2026-12-17'));
assert.equal(R.bonusAmount(n,{ending:'Успешное возвращение'},'t0','2026-12-17'),100);
assert(!R.grantBonus(n,{ending:'Успешное возвращение'},'t0','2026-12-18'));
assert(!R.grantBonus(n,{ending:'Успешное возвращение'},'t4','2026-12-18'));
assert(R.grantBonus(n,{ending:'Успешное возвращение'},'t3','2026-12-18'));
let saved=JSON.stringify({coins:20,history:[],supplies:{water:0}});const ctx=vm.createContext({C,Balance,Exp,Daily,RewardAds:R,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=s=>vm.runInContext(s,ctx);
assert.equal(run('refillPrice(profile,"water")'),30);assert(!run('purchaseSupply("water")'));assert(!run('emergencyWater()'));assert(run('purchaseSupply("water",1)'));assert.equal(run('refillPrice(profile,"water")'),15);assert.equal(run('profile.coins'),5);
run('profile.history=[{ending:"Успешное возвращение",reward:{qualified:false}},{ending:"Успешное возвращение",reward:{qualified:true}},{ending:"Успешное возвращение"}]');assert.equal(run('completedTrips()'),2);
const avgIsland=islandGross/100,avgCity=cityGross/100;console.log('PASS: 200 no-ad routes, actual city energy, short/early farming, refill fallback, legacy trips, ad cap; gross after selling loot: island',avgIsland,'city',avgCity);
for(const days of [7,30]){const calendar=Array.from({length:days},(_,i)=>Daily.rewards[i%7]).reduce((a,b)=>a+b,0);const runs=days*2;const gross=calendar+runs*avgIsland;console.log(days+' days: 2 island runs/day, sell ring, no ads; gross='+gross+', illustrative spending 40/trip gives net='+ (gross-runs*40))}
// An extended city route with optional equipment is deliberately longer than a full energy bar.
const long=[{id:'torch',x:0,y:0,r:0},{id:'telescope',x:1,y:0,r:0},{id:'water',x:2,y:0,r:0},{id:'rope',x:3,y:0,r:0}];
for(let seed=0;seed<100;seed++){const s=Exp.start(long,C,seed,{},C.defaultSize,'city',Balance.story.shards);for(const i of [1,1,0,1,0]){if(s.energy<Exp.choiceCost(s,i))assert(Exp.use(s,'water'));assert(Exp.choose(s,i));if(s.pending)assert(take(s))}assert(s.ending);assert(Exp.reward(s).qualified)}
console.log('PASS: 100 extended city expeditions with supplies and no ads');
