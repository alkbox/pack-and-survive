const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp;
const known=[...B.story.unique],size=C.defaultSize,water={id:'water',x:3,y:0,r:0},torch={id:'torch',x:0,y:0,r:0},rope={id:'rope',x:1,y:0,r:0},shovel={id:'shovel',x:2,y:0,r:0};
function pack(s){
 const item=C.loot.find(i=>i.name===s.pending);assert(item);
 for(let r=0;r<2;r++)for(let y=0;y<s.size.h;y++)for(let x=0;x<s.size.w;x++){
 const p={id:item.id,x,y,r,charges:null};if(C.valid(s.bag,p,s.size)){s.bag=C.put(s.bag,p,s.size);s.pending=null;return true}}
 return false;
}
function simulate(region,gear,route,seed){
 const s=Exp.start(gear,C,seed,{},size,region,known);assert.equal(s.region,region);
 let spent=0;
 for(const i of route){
  while(s.energy<Exp.choiceCost(s,i)){assert(Exp.use(s,'water'),'water for '+region);spent+=B.costs.water}
  assert(Exp.choose(s,i),s.node+' '+i);if(s.pending)assert(pack(s),'fit '+s.pending);
 }
 assert(s.ending);assert(s.hp>0);const r=Exp.reward(s);
 const sale=s.bag.filter(p=>C.get(p.id).loot).reduce((a,p)=>a+(B.prices[p.id]||0),0);
 return {s,r,net:r.coins+sale-spent,spent}
}
const routes=[['island',[shovel,water],[1,0,2,0]],['city',[rope,water],[1,0,1,0]],['caves',[torch,rope,water],[2,0,2,0]],['temple',[torch,rope,water],[0,0,2,0]]];
const stats=[];
for(const [region,gear,route] of routes){
 let net=0,base=0,spend=0;
 for(let i=0;i<500;i++){const t=simulate(region,gear,route,Math.imul(i+1,2654435761)>>>0);assert(t.r.qualified);assert(t.net>0);net+=t.net;base+=t.r.coins-t.spent;spend+=t.spent}
 stats.push({region,net:net/500,base:base/500,spend:spend/500})
}
// More demanding regions pay more before sale, and the simplest empty route never counts as progress.
for(let i=1;i<stats.length;i++){assert(stats[i].base>stats[i-1].base);assert(stats[i].net>stats[i-1].net)}
const longGear=[{id:'torch',x:0,y:0,r:0},{id:'telescope',x:1,y:0,r:0},{id:'water',x:2,y:0,r:0},{id:'rope',x:3,y:0,r:0}];
let longSpent=0;for(let i=0;i<100;i++){const trip=simulate('city',longGear,[1,1,0,1,0],i);assert(trip.r.qualified);longSpent+=trip.spent}assert(longSpent>0);
const empty=simulate('island',[],[2,2,0],9);assert.equal(empty.r.coins,5);assert(!empty.r.qualified);
const t=simulate('island',[shovel,water],[1,0,2,0],9);const old={...t.s,economyRevision:34};
assert.equal(Exp.reward(old).coins,135);assert.equal(t.r.coins,131);assert.equal(Exp.reward({...empty.s,economyRevision:34}).coins,15);
assert.equal(Exp.discoveryRules(old).firstDelivery.island,30);assert.equal(Exp.discoveryRules(t.s).firstDelivery.island,55);assert.equal(Exp.discoveryRules({...t.s,economyRevision:undefined}),null);
let persisted=null;
const ctx=vm.createContext({C,Balance:B,Exp,localStorage:{getItem:()=>persisted,setItem:(k,v)=>persisted=v},alert(){},placed:[],save(){}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=code=>vm.runInContext(code,ctx);
ctx.s=old;old.id='prev';const o=run('settle(s)');assert.equal(o.discovery,30);assert.equal(o.coins,165);
ctx.s=t.s;t.s.id='new';const n=run('settle(s)');assert.equal(n.discovery,undefined);assert.equal(n.coins,t.r.coins);
assert.equal(run('settle(s)').coins,n.coins);assert.equal(JSON.parse(persisted).history.length,2);
assert.equal(B.bags[1].price,6000);assert.equal(B.bags[1].trips,12);assert.equal(B.bags[5].price,65000);assert.equal(B.bags[5].trips,120);
console.log('PASS: 2100 completed no-ad expeditions, resource costs, increasing region rewards, old active trip reward, no duplicate first delivery');
console.log(JSON.stringify(stats));
