const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.resolve(__dirname,'..');
const C=require(root+'/inventory.js').Core,Balance=require(root+'/balance.js').Balance,Exp=require(root+'/expedition.js').Exp;
class E{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.disabled=false} append(e){this.children.push(e)} replaceChildren(){this.children=[]} setAttribute(k,v){this[k]=v} scrollIntoView(){} querySelector(s){return [this,...this.children.flatMap(x=>[x,...(x.querySelectorAll?.()||[])])].find(e=>'.'+e.className===s)} querySelectorAll(){return this.children.flatMap(x=>[x,...x.querySelectorAll()])}}
const home=new E('section'), saved={'alkor.pack.home.v1':JSON.stringify({coins:1000,xp:50,owned:{coin:1},seen:{coin:true},history:[],paid:{},supplies:{water:1,med:2,battery:1}})};
const ctx=vm.createContext({C,Balance,Exp,LootCatalog:require(root+"/loot-catalog.js").LootCatalog,Collections:require(root+"/collections.js").Collections,document:{createElement:t=>new E(t)},localStorage:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v},$:()=>home,alert:()=>{},placed:[],itemSrc:id=>'assets/items/'+id+'.png',save:()=>{},render:()=>{},drawTrip:()=>{}});
vm.runInContext(fs.readFileSync(path.join(root,'progress.js'),'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);const nodes=()=>[home,...home.querySelectorAll()];const bytext=(tag,t)=>nodes().find(e=>e.tag===tag&&e.textContent===t);const click=t=>{let b=nodes().find(e=>e.tag==='button'&&(e.textContent===t||e.children.some(x=>x.textContent===t)));assert(b&&!b.disabled,t);b.onclick()};
assert.equal(run('profile.coins'),1000);assert.equal(run('profile.owned.coin'),1);assert.equal(run('gearCapacity(profile,"water")'),2);
run('drawHome("shop")');assert.equal(nodes().filter(e=>e.tag==='article').length,25);
const product=(id,kind)=>nodes().find(e=>e.dataset.product===id&&e.dataset.kind===kind);
const descendants=e=>e.querySelectorAll();
assert.equal(nodes().filter(e=>e.dataset.shopCategory).length,5);
for(const tab of nodes().filter(e=>e.dataset.shopCategory))assert(descendants(tab).some(e=>e.className==='shop-tab-art'));
const full=product('med','supply');assert.equal(full.dataset.state,'owned');assert(descendants(full).some(e=>e.textContent==='Запас полон'));assert(!descendants(full).some(e=>e.textContent==='Пополнить за 0'));
assert.equal(product('water','supply').dataset.state,'available');
assert.equal(product('helmet','gear').dataset.state,'locked');
assert.equal(product('pickaxe','upgrade').dataset.state,'locked');
for(const [i,b] of Balance.bags.entries()){
 const card=product('bag-'+i,'bag');assert(card);
 assert.equal(descendants(card).filter(e=>e.className==='shop-bag-cell').length,b.w*b.h);
 if(i)assert(descendants(card).some(e=>e.className==='shop-shortfall'&&e.textContent==='Не хватает '+(b.price-1000)+' монет'));
}
assert.equal(product('bag-0','bag').dataset.state,'active');assert.equal(product('bag-1','bag').dataset.state,'locked');
assert(descendants(product('water','upgrade')).some(e=>e.className==='shop-level reached'));
click('Снаряжение');assert.equal(nodes().filter(e=>e.className==='shop-section'&&!e.hidden).length,1);assert.equal(run('shopTab'),'gear');click('Все');assert.equal(nodes().filter(e=>e.className==='shop-section'&&!e.hidden).length,4);assert(bytext('p','Запас: 1/2'));click('Пополнить за 15');assert.equal(run('profile.coins'),985);assert.equal(run('gearCharge(profile,"water")'),2);assert.equal(run('purchaseSupply("water")'),false);
click('Купить за 350');assert.equal(run('profile.coins'),635);assert.equal(run('gearCharge(profile,"water")'),3);assert.equal(run('gearCapacity(profile,"water")'),3);click('Купить за 500');assert.equal(run('profile.coins'),135);assert.equal(run('gearCharge(profile,"med")'),3);assert.equal(run('purchaseUpgrade("torch")'),false);assert.equal(run('profile.coins'),135);
run('profile.coins=700;drawHome("shop")');click('Купить за 650');assert.equal(run('profile.coins'),50);assert.equal(run('gearCapacity(profile,"torch")'),7);assert.equal(run('purchaseUpgrade("torch")'),false);
run('profile.supplies.water=0;profile.coins=0;drawHome("shop")');click('Бесплатный базовый запас воды');assert.equal(run('gearCharge(profile,"water")'),1);assert.equal(run('emergencyWater()'),false);
run('profile.coins=100;profile.supplies.water=1;purchaseSupply("water")');assert.equal(run('gearCharge(profile,"water")'),3);assert.equal(run('profile.coins'),70);
const snapshot=JSON.parse(saved['alkor.pack.home.v1']);assert(snapshot.upgrades.water&&snapshot.upgrades.med&&snapshot.upgrades.torch);
const placed=[{id:'torch',x:0,y:0,r:0},{id:'battery',x:1,y:0,r:0},{id:'water',x:2,y:0,r:0},{id:'med',x:0,y:2,r:0}];const s=Exp.start(placed,C,1,{water:3,med:3,torch:7});assert.equal(s.bag.find(p=>p.id==='torch').charges,7);assert.equal(s.bag.find(p=>p.id==='water').charges,3);
s.bag.find(p=>p.id==='torch').charges=2;assert(Exp.use(s,'battery'));assert.equal(s.bag.find(p=>p.id==='torch').charges,7);assert(!Exp.has(s,'battery'));s.energy=50;assert(Exp.use(s,'water'));assert.equal(s.energy,80);assert.equal(s.bag.find(p=>p.id==='water').charges,2);s.hp=40;assert(Exp.use(s,'med'));assert.equal(s.bag.find(p=>p.id==='med').charges,2);
const old=Exp.start(placed,C,1);delete old.capacities;old.bag.find(p=>p.id==='torch').charges=1;assert(Exp.use(old,'battery'));assert.equal(old.bag.find(p=>p.id==='torch').charges,5);
ctx.placed=placed;ctx.s=s;run('settle({...s,balanceVersion:undefined,id:"shop-trip",ending:"Успешное возвращение"})');assert.equal(run('profile.supplies.water'),2);assert.equal(run('profile.supplies.med'),2);assert.equal(run('profile.coins'),270);
run('drawHome("museum")');assert(bytext('h3','Старинная монета'));run('drawHome("journal")');assert(bytext('strong','Успешное возвращение'));assert(bytext('b','200'));
console.log('PASS: old profile migration, shop UI, refill, insufficient funds, 3 permanent upgrades, duplicate purchase, emergency water, actual upgraded expedition charges, battery recharge, legacy active trip, settlement, museum/journal');
