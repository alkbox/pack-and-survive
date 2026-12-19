const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,R=require('../rewarded.js').RewardAds,Daily=require('../daily.js').Daily,Collections=require('../collections.js').Collections;
const p={coins:0,paid:{a:{coins:100},b:{coins:100}},history:[{tripId:'a'},{tripId:'b'}],supplies:{water:0,med:0,battery:0}};
const trip={ending:'Успешное возвращение'};
const a=R.grantBonus(p,trip,'a','2026-03-05');
assert.equal(R.grantBonus(a,trip,'b','2026-03-04'),null);
assert.equal(R.grantBonus(a,trip,'b','2026-02-31'),null);
assert.equal(R.bonusAmount(a,trip,'a','2026-03-04'),100);
assert.equal(R.grantBonus(a,trip,'b','2026-03-06').coins,200);
const b=R.grantSupply(a,'water',2,'2026-03-05');
assert.equal(R.grantSupply(b,'med',2,'2026-03-04'),null);
assert.equal(R.grantSupply(b,'med',2,'2026-03-06').supplies.med,2);

function put(bag,id,size){
 for(let r=0;r<2;r++)for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){
 const p={id,x,y,r,charges:C.get(id).charges};if(C.valid(bag,p,size))return C.put(bag,p,size)}
 return null;
}
const routes=[['island',['shovel','water'],[1,0,2,0]],['city',['torch','telescope','rope','water'],[1,1,0,1,0]],['caves',['torch','rope','water'],[2,0,2,0]],['temple',['torch','rope','water'],[0,0,2,0]]];
// Deliberately seed all story unlocks and the telescope: isolate economy after unlocking the chapters.
// Two completed safe routes per active day, no paid currency, sell duplicates only.
function campaign(ads){
 let saved=JSON.stringify({owned:Object.fromEntries(B.story.unique.map(id=>[id,1])),gear:{telescope:true}});
 const ctx=vm.createContext({C,Balance:B,Exp,Collections,Daily,RewardAds:R,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert(){},placed:[],save(){}});
 vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
 const run=code=>vm.runInContext(code,ctx);
 const purchaseDays={},snapshots={},regions=new Set();let suppliesSpent=0;
 for(let day=1;day<=90;day++){
  ctx.date=new Date(Date.UTC(2026,0,day)).toISOString().slice(0,10);ctx.ads=ads;
  assert(run('store(Daily.claim(profile,date,ads,dailyRates(profile),()=>0))'));
  for(let k=0;k<2;k++){
   const j=(day*2+k)%4;
   const [region,gear,route]=routes[j];regions.add(region);
   const size=run('activeBag()');
   if(run("gearCharge(profile,'water')<gearCapacity(profile,'water')")){
    const before=run('profile.coins');
    if(run("purchaseSupply('water')"))suppliesSpent+=before-run('profile.coins');
   }
   const bag=gear.reduce((bag,id)=>put(bag,id,size),[]);
   const charges=run("gearCharge(profile,'water')");
   const s=Exp.start(bag,C,Math.imul(day*2+k,2654435761)>>>0,{water:charges},size,region,run('Exp.storyKnown(profile)'),run('[...deliveredIds(profile)]'));
   assert.equal(s.region,region);s.id='campaign-'+day+'-'+k;s.departureSupplies=['water'];
   for(const choice of route){
    while(s.energy<Exp.choiceCost(s,choice))assert(Exp.use(s,'water'),'water for '+region);
    assert(Exp.choose(s,choice),region+' '+choice);
    if(s.pending){const id=C.loot.find(e=>e.name===s.pending).id;s.bag=put(s.bag,id,size)||s.bag;s.pending=null}
   }
   ctx.s=s;const receipt=run('settle(s)');assert(receipt.qualified);
   assert.equal(run("gearCharge(profile,'water')"),s.bag.find(p=>p.id==='water')?.charges||0);
   const before=run('profile.coins');run('settle(s)');assert.equal(run('profile.coins'),before);
   if(ads&&receipt.adCoins>0){assert(run('store(RewardAds.grantBonus(profile,s,s.id,date))'));assert(!run('RewardAds.grantBonus(profile,s,s.id,date)'))}
   for(const item of s.bag.filter(p=>C.get(p.id).loot)){ctx.item=item.id;if(!B.story.unique.includes(item.id)&&run('profile.owned[item]>1'))assert(run('store(Collections.sell(profile,item,Balance.prices,false))'))}
   for(let i=1;i<B.bags.length;i++){
    ctx.i=i;if(run('!profile.bags.includes(i)&&!bagRequirement(i)&&profile.coins>=Balance.bags[i].price')){
     assert(run('purchaseBag(i)'));assert(run('selectBag(i)'));purchaseDays[i]=day;
    }
   }
   assert(run('Number.isSafeInteger(profile.coins)&&profile.coins>=0'));
  }
  if(day%30===0)snapshots[day]={coins:run('profile.coins'),bag:run('profile.activeBag')};
 }
 assert.equal(regions.size,4);assert.equal(run('completedTrips()'),180);
 assert(purchaseDays[1]>=6);assert(suppliesSpent>0);
 return {ads,purchaseDays,snapshots,suppliesSpent};
}
const results=[campaign(false),campaign(true)];console.log(JSON.stringify(results));assert(results[1].purchaseDays[1]<=results[0].purchaseDays[1]);
