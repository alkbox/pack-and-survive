const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,R=require('../rewarded.js').RewardAds;
const base=()=>({coins:0,xp:0,owned:{},seen:{},history:[],paid:{},supplies:{water:0,med:0,battery:0}});
let saved=JSON.stringify(base());
const ctx=vm.createContext({C,Balance:B,Exp,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=code=>vm.runInContext(code,ctx);
const item=id=>({id,x:0,y:0,r:0,charges:null});
function end(id,loot,region='island',legacy=false){const s=Exp.start([],C,7,{},undefined,region,B.story.unique);if(legacy){delete s.economyRevision;delete s.economyPolicy;}s.id=id;s.ending='Успешное возвращение';s.explored=['a','b'];s.bag=loot.map(item);s.discovered=loot.slice();return s}
function settle(s){ctx.s=s;return run('settle(s)')}
let s=end('first',['ring']);const original=Exp.reward(s).coins;assert.equal(run('profile.coins'),0);
let r=settle(s);assert.equal(r.discovery,55);assert.equal(r.coins,original+55);assert.equal(JSON.parse(saved).delivered.ring,true);assert.equal(JSON.parse(saved).owned.ring,1);
const once=saved;settle(s);assert.equal(saved,once);assert.equal(R.bonusAmount(JSON.parse(saved),s,s.id),original);assert.equal(r.adCoins,original);
run('profile.owned.ring=0');r=settle(end('repeat',['ring']));assert.equal(r.discovery,undefined);assert.equal(r.coins,original);
s=end('seen-only',[]);s.discovered=['shell'];settle(s);assert.equal(JSON.parse(saved).owned.shell,undefined);assert.equal(JSON.parse(saved).delivered.shell,undefined);r=settle(end('shell-first',['shell']));assert.equal(r.discovery,55);
s=end('old-active',['vase'],'island',true);r=settle(s);assert.equal(r.discovery,undefined);
s=end('four',['coin','crystal','idol','astrolabe'],'city');r=settle(s);assert.equal(r.discovery,3*75);assert.equal(r.newExhibits.length,4);assert(JSON.parse(saved).delivered.astrolabe);
s=end('early',['captain_chart']);s.ending='Досрочное возвращение';r=settle(s);assert.equal(r.coins,0);assert(JSON.parse(saved).delivered.captain_chart);assert.equal(settle(end('early-repeat',['captain_chart'])).discovery,undefined);
run('profile.delivered={};profile.owned.ring=0');assert.equal(settle(end('old-sold',['ring'])).discovery,undefined); // recovered from history
const short=end('short',[]),legacy=end('legacy',[],'island',true);assert.equal(Exp.reward(short).coins,5);assert.equal(Exp.reward(short).xp,3);assert.equal(Exp.reward(legacy).coins,35);assert.equal(Exp.reward(legacy).xp,20);
run('profile.coins=20;profile.supplies.water=0');assert(!run('emergencyWater()'));assert(!run('purchaseSupply("water")'));assert(run('purchaseSupply("water",1)'));assert.equal(run('profile.coins'),5);assert.equal(run('profile.supplies.water'),1);
for(const units of [0,-1,1.5,NaN]){ctx.units=units;assert(!run('purchaseSupply("water",units)'))}
run('profile.supplies.water=0');assert(run('emergencyWater()'));assert(!run('emergencyWater()'));
run('profile.coins=200000;profile.history=Array.from({length:11},()=>({ending:"Успешное возвращение",reward:{qualified:true}}));profile.bags=[0]');assert(!run('purchaseBag(1)'));
run('profile.history.push({ending:"Успешное возвращение",reward:{qualified:true}})');assert(run('purchaseBag(1)'));assert.equal(run('profile.coins'),194000);
run('profile.history=Array.from({length:25},()=>({ending:"Успешное возвращение",reward:{qualified:true}}));profile.owned={};');assert(!run('purchaseBag(2)'));assert(run('bagRequirement(2)').includes('Затерянный город'));
run('for(const id of Balance.story.shards)profile.owned[id]=1');assert(run('purchaseBag(2)'));assert(!run('purchaseBag(2)'));assert(run('selectBag(2)'));
assert.equal(B.bags[1].w*B.bags[1].h,24);assert.equal(B.bags[1].price,6000);
console.log('PASS: new discovery once even after sale/reload, legacy rewards, capped bonus, actual packing, partial refill and free fallback, bag price/trip/chapter gates, no revocation');
