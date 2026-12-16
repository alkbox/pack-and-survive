const assert=require('node:assert/strict');
const R=require('../rewarded.js').RewardAds;
const C=require('../inventory.js').Core;
const Exp=require('../expedition.js').Exp;
(async()=>{
 assert.equal(R.available(),false);
 let grants=0;assert.equal(await R.request('x',()=>++grants),'unavailable');assert.equal(grants,0);
 for(const result of ['cancelled','error','unavailable',undefined,'closed']){
  const a=R.createAdapter(async()=>result);
  assert.notEqual(await a.request('x',()=>++grants),'granted');
 }
 assert.equal(grants,0);
 let resolve;const a=R.createAdapter(()=>new Promise(r=>resolve=r),true);
 const pending=a.request('trip_coins',()=>++grants);
 assert.equal(await a.request('trip_coins',()=>++grants),'busy');assert.equal(a.configure(()=>Promise.resolve('completed')),false);
 resolve('completed');assert.equal(await pending,'granted');assert.equal(grants,1);
 const good=R.createAdapter(async()=> 'completed');
 assert.equal(await good.request('x',()=>false),'ineligible');
 assert.equal(await good.request('x',()=>{throw Error('save failed')}),'error');
 const p={coins:200,xp:100,owned:{coin:1},paid:{t:{coins:200,xp:100}},history:[{tripId:'t',reward:{coins:200,xp:100}}],supplies:{water:1,med:0,battery:0}};
 const trip={ending:'Успешное возвращение'},n=R.grantBonus(p,trip,'t');
 assert.equal(n.coins,400);assert.equal(n.xp,100);assert.equal(n.owned.coin,1);assert.equal(p.coins,200);assert.equal(n.history[0].adBonus,200);
 assert.equal(R.grantBonus(n,trip,'t'),null);assert.equal(R.grantBonus(p,{ending:'Досрочное возвращение'},'t'),null);assert.equal(R.grantBonus(p,trip,'missing'),null);
 const s=R.grantSupply(n,'water',3,'2026-12-16');assert.equal(s.supplies.water,3);assert.equal(s.coins,400);assert.equal(R.grantSupply(s,'med',2,'2026-12-16'),null);assert.equal(R.grantSupply(s,'water',3,'2026-12-17'),null);assert.equal(R.grantSupply(s,'med',2,'2026-12-17').supplies.med,2);
 const exp=Exp.start([],C,1);assert(!R.canSupport(exp,'energy'));exp.energy=40;exp.hp=60;const assisted=R.grantSupport(exp,'energy');assert.equal(assisted.energy,60);assert.equal(exp.energy,40);assert.equal(R.grantSupport(assisted,'hp'),null);assert.equal(R.grantSupport({...exp,ending:'Досрочное возвращение'},'hp'),null);assert.equal(R.grantSupport(exp,'hp').hp,75);
 const reload=JSON.parse(JSON.stringify(assisted));assert(!R.canSupport(reload,'hp'));assert(R.bonusClaimed(JSON.parse(JSON.stringify(n)),'t'));assert(R.shopClaimed(JSON.parse(JSON.stringify(s)),'2026-12-16'));
 console.log('PASS: no provider, cancellation, failure, unconfirmed closure, concurrency, grant failure, exact bonus, no repeat, no early-exit bonus, daily refill, full stock, support limits, save reload');
})().catch(err=>{console.error(err);process.exit(1)});
