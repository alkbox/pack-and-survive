const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const Collections=require('../collections.js').Collections,C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,LootCatalog=require('../loot-catalog.js').LootCatalog;
const P=Balance.prices,all=Collections.definitions.flatMap(d=>d.items);
assert.equal(Collections.definitions.length,14);assert.equal(new Set(all).size,52);
assert.deepEqual([...all].sort(),C.loot.filter(i=>!Balance.story.unique.includes(i.id)).map(i=>i.id).sort());
const base=()=>({coins:100,xp:20,owned:{},seen:{},history:[],paid:{}});
let profile=base();assert.deepEqual(Collections.summary(profile),{total:14,claimed:0,ready:0});
assert.equal(Collections.claim(profile,'unknown'),null);
for(const d of Collections.definitions){
 const partial=base();for(const id of d.items){partial.seen[id]=true;partial.owned[id]=1}
 const missing=d.items[0];partial.owned[missing]=0;assert.equal(Collections.status(partial,d.id).owned.length,d.items.length-1);assert(!Collections.claim(partial,d.id));
 const complete=JSON.parse(JSON.stringify(partial));complete.owned[missing]=1;
 const before=JSON.stringify(complete);assert(Collections.status(complete,d.id).ready);
 const n=Collections.claim(complete,d.id);assert.equal(JSON.stringify(complete),before);assert.equal(n.coins,100+d.coins);assert.equal(n.xp,20+d.xp);assert.deepEqual(n.owned,complete.owned);assert(Collections.status(n,d.id).claimed);
 assert(!Collections.claim(JSON.parse(JSON.stringify(n)),d.id));assert.equal(Collections.summary(n).claimed,1);
 for(const id of d.items){assert.equal(Collections.reserve(n,id),1);assert(!Collections.sell(n,id,P,true));}
 const sellable=d.items.find(id=>P[id]);assert(sellable);
 assert(!Collections.sell(complete,sellable,P));const sold=Collections.sell(complete,sellable,P,true);assert.equal(sold.owned[sellable],0);assert(!Collections.claim(sold,d.id));assert(sold.seen[sellable]);
 n.owned[sellable]=2;const dup=Collections.sell(n,sellable,P);assert.equal(dup.owned[sellable],1);assert.equal(dup.coins,n.coins+P[sellable]);assert(!Collections.sell(dup,sellable,P,true));assert(Collections.status(dup,d.id).complete);
}
for(const id of all)profile.owned[id]=1;
assert.equal(Collections.summary(profile).ready,14);
for(const d of Collections.definitions)profile=Collections.claim(profile,d.id);
assert.deepEqual(Collections.summary(profile),{total:14,claimed:14,ready:0});assert.equal(profile.coins-100,20250);assert.equal(profile.xp-20,4450);assert(!Collections.sell({...base(),owned:{seal_sun:1}},'seal_sun',P,true));
// Actual museum UI events against browser-like DOM and localStorage (legacy save with no collection state).
class E{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={setProperty(){}};this.textContent='';this.disabled=false}append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(k,v){this[k]=v}scrollIntoView(){}querySelector(s){return this.querySelectorAll().find(e=>'.'+e.className===s)}querySelectorAll(){return this.children.flatMap(x=>[x,...x.querySelectorAll()])}}
const home=new E('section'),d=Collections.definitions[1],initial=base();
for(const id of d.items){initial.owned[id]=1;initial.seen[id]=true}
initial.owned.coin=1;initial.seen.coin=true;initial.owned.shark_tooth=2;
let stored=JSON.stringify(initial),confirmAnswer=false,confirmCalls=0,fail=false;
const ctx=vm.createContext({C,Balance,Exp,LootCatalog,Collections,Daily:require('../daily.js').Daily,RewardAds:require('../rewarded.js').RewardAds,document:{createElement:t=>new E(t)},localStorage:{getItem:()=>stored,setItem:(k,v)=>{if(fail)throw Error('disk');stored=v}},$:()=>home,alert:()=>{},confirm:()=>{confirmCalls++;return confirmAnswer},placed:[],itemSrc:id=>'assets/items/'+id+'.webp',save:()=>{},render:()=>{},drawTrip:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);const nodes=()=>home.querySelectorAll();const bytext=(tag,t)=>nodes().find(e=>e.tag===tag&&e.textContent===t);const click=t=>{const b=bytext('button',t);assert(b&&!b.disabled,t);b.onclick()};
run('drawHome("museum")');click('Коллекции · 0/14 · 1 нагр.');assert.equal(nodes().filter(e=>e.tag==='article').length,14);
assert.equal(nodes().find(e=>e.dataset.collection).dataset.collection,'captain','ready sets appear first');
assert.equal(nodes().filter(e=>e.dataset.museumTab).length,3);
assert(bytext('button','Забрать награду'));assert.equal(nodes().filter(e=>e.tag==='button'&&e.textContent==='Забрать награду').length,1);
fail=true;assert(!run('claimCollection("captain")'));assert(!JSON.parse(stored).collections);fail=false;
click('Забрать награду');assert.equal(JSON.parse(stored).coins,850);assert.equal(JSON.parse(stored).xp,170);
assert(bytext('button','✓ Награда получена').disabled);assert(bytext('p','Награда получена: +750 монет и 150 опыта.'));
assert(!run('claimCollection("captain")'));click('Экспонаты');
const card=id=>nodes().find(e=>e.tag==='article'&&e.querySelectorAll().some(x=>x.tag==='h3'&&x.textContent===C.get(id).name));
const sale=id=>card(id).querySelectorAll().find(e=>e.tag==='button'&&e.className==='museum-sell');
assert.equal(sale('shark_tooth').textContent,'Продать за 50');sale('shark_tooth').onclick();assert.equal(JSON.parse(stored).owned.shark_tooth,1);assert(sale('shark_tooth').disabled);assert.equal(confirmCalls,0);
assert(sale('ship_bell').disabled);assert.equal(JSON.parse(stored).coins,900);
sale('coin').onclick();assert.equal(confirmCalls,1);assert.equal(JSON.parse(stored).owned.coin,1);confirmAnswer=true;sale('coin').onclick();assert.equal(JSON.parse(stored).owned.coin,0);assert.equal(JSON.parse(stored).coins,950);
// Museum 40: real counts, mutually exclusive tabs, display-state filter, inspection and chapter links.
assert.equal(nodes().filter(e=>e.dataset.exhibit).length,52);
assert.equal(nodes().filter(e=>e.dataset.story).length,0);
click('Нет в витрине');assert(nodes().filter(e=>e.dataset.exhibit).every(e=>e.className.includes('is-archived')));
assert(nodes().some(e=>e.dataset.exhibit==='coin'));
click('Сбросить');assert.equal(nodes().filter(e=>e.dataset.exhibit).length,52);
click('В витрине');assert(nodes().filter(e=>e.dataset.exhibit).every(e=>e.className.includes('is-owned')));
click('Сбросить');
const storyTab=nodes().find(e=>e.dataset.museumTab==='story');storyTab.onclick();
assert(nodes().some(e=>e.dataset.story==='seal'));assert(nodes().some(e=>e.dataset.story==='map'));assert(nodes().some(e=>e.dataset.story==='core'));assert.equal(nodes().filter(e=>e.dataset.exhibit).length,0);
run('drawHome("hub")');click('Посмотреть карту');assert.equal(run('museumTab'),'story');assert(nodes().some(e=>e.dataset.story==='map'));
click('Экспонаты');
let inspected;ctx.GameUI={notice:(message,options)=>{inspected={message,options}}};run('drawHome("museum")');
const archived=nodes().find(e=>e.dataset.exhibit==='coin');const inspect=archived.querySelectorAll().find(e=>e.className==='museum-case museum-inspect');assert(inspect);inspect.onclick();assert.equal(inspected.options.title,C.get('coin').name);assert(inspected.options.art.includes('coin'));assert(inspected.message.includes('отсутствует в витрине'));
assert(!nodes().find(e=>e.className?.includes('is-locked')).querySelectorAll().some(e=>e.className==='museum-case museum-inspect'));
console.log('PASS: 14 disjoint sets cover 52 exhibits, 20250 coins/4450 XP total, incomplete/seen vs owned, claim once, no item loss, reservation, duplicate sale, last item confirmation, old save, actual UI and failed save');
