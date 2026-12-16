const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const Daily=require('../daily.js').Daily,RewardAds=require('../rewarded.js').RewardAds,C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp;
const caps={water:2,med:2,battery:1,provisions:1},fresh=()=>({coins:0,supplies:{water:2,med:2,battery:1,provisions:0}});
let p=fresh(),initial=JSON.stringify(p);
assert.equal(Daily.status(p,'2026-12-17').base,50);
assert(Daily.status(p,'2026-12-17').available);
for(const [i,day] of ['17','18','20','22','23','24','25'].entries()){
 const date='2026-12-'+day,old=p;p=Daily.claim(p,date,false,caps,()=>0);assert(p);assert.equal(p.daily.count,i+1);assert.equal(p.coins-old.coins,Daily.rewards[i]);assert(!Daily.claim(p,date,false,caps));assert.equal(Daily.status(p,date).completed,i+1)
}
assert.equal(p.coins,1000);assert.equal(p.daily.last.supply,'water');assert.equal(p.daily.reserve.water,1);assert(!Daily.redeem(p,'water',2));
p.supplies.water=1;p=Daily.redeem(p,'water',2);assert.equal(p.supplies.water,2);assert.equal(p.daily.reserve.water,0);assert(!Daily.redeem(p,'water',2));
assert(!Daily.status(p,'2026-12-24').available);assert(Daily.status(p,'2026-12-24').back);assert(!Daily.claim(p,'2026-12-24',false,caps));
assert.equal(Daily.status(p,'2026-12-26').base,50);assert.equal(Daily.status(p,'2026-12-26').completed,0);
p=Daily.claim(p,'2026-12-26',false,caps);assert.equal(p.coins,1050);assert.equal(p.daily.count,8);
let q=fresh();for(let i=1;i<=7;i++){const day='2026-12-0'+i;q=Daily.double(q,day,caps,()=>.99);assert(q);assert(!Daily.double(q,day,caps));}
assert.equal(q.coins,2000);assert.equal(q.supplies.provisions,1);assert.equal(q.daily.last.supply,'provisions');assert(!q.daily.last.reserved);
let r=Daily.claim(fresh(),'2026-12-17',false,caps);r=Daily.double(r,'2026-12-17',caps);assert.equal(r.coins,100);assert.equal(r.daily.count,1);assert(!Daily.double(r,'2026-12-17',caps));assert.equal(JSON.stringify(fresh()),initial);
let saved=JSON.stringify({coins:125,xp:0,history:[],owned:{},paid:{},supplies:{water:2,med:2,battery:1}});const ctx=vm.createContext({C,Balance,Exp,Daily,RewardAds,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=s=>vm.runInContext(s,ctx);
assert(run('claimDaily("2026-12-17")'));assert.equal(run('profile.coins'),175);assert(!run('claimDaily("2026-12-17")'));
assert(run('claimDaily("2026-12-17",true)'));assert.equal(run('profile.coins'),225);assert(!run('claimDaily("2026-12-17",true)'));
(async()=>{
 let p=fresh();const adapter=RewardAds.createAdapter(async()=> 'cancelled');
 const grant=()=>{const n=Daily.double(p,'2026-12-17',caps);if(!n)return false;p=n;return true};
 assert.equal(await adapter.request('daily_coins',grant),'cancelled');assert.equal(p.coins,0);assert(!p.daily);
 adapter.configure(async()=> 'error');assert.equal(await adapter.request('daily_coins',grant),'error');assert.equal(p.coins,0);
 adapter.configure(async()=> 'completed');assert.equal(await adapter.request('daily_coins',grant),'granted');assert.equal(p.coins,100);assert.equal(await adapter.request('daily_coins',grant),'ineligible');
 console.log('PASS: 7 days, 1000/2000 coins, missed days, repeat protection, backwards clock, cycle restart, day-7 supply/reserve, claim then bonus, profile migration, cancelled/failed video');
})().catch(e=>{console.error(e);process.exitCode=1});
