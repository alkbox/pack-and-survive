const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const X=require('../extras.js').Extras,C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp;
const initial={coins:200000,xp:0,history:[],owned:{}};
let p=X.purchase(initial,'bag_olive');assert.equal(p.coins,197000);assert.equal(X.style(p,'bag'),'olive');assert.equal(initial.coins,200000);assert(!X.purchase(p,'bag_olive'));assert(!X.select(p,'bag','bag_ocean'));assert.equal(X.style(X.select(p,'bag',null),'bag'),'');
assert(!X.purchase(p,'chart_city',()=>false));p=X.purchase(p,'chart_island',r=>r==='island');assert.deepEqual(X.charts(p),['island']);
assert(!X.purchase({...p,coins:0},'home_fern'));p=X.purchase(p,'curio_crown');assert.equal(p.owned.gem_crown,undefined);assert(X.read(p).owned.curio_crown);
const gear=[{id:'torch',x:0,y:0,r:0},{id:'water',x:1,y:0,r:0}];
for(const [from,node,region,title,pool,exit] of Exp.chartRoutes){
 const s=Exp.start(gear,C,23,{},C.defaultSize,region,B.story.unique);assert.equal(s.node,from);
 const i=Exp.nodes[from][2].findIndex(x=>x[1]===node);assert(i>=0);assert(!Exp.routeVisible(s,i));assert(!Exp.choose(s,i));
 s.extraCharts=[region];assert(Exp.routeVisible(s,i));assert(Exp.choose(s,i));assert.equal(s.node,node);assert(Exp.choose(s,0));assert.equal(s.node,exit);assert(s.pending);s.pending=null;
 if(s.energy<Exp.choiceCost(s,0))assert(Exp.use(s,'water'));assert(Exp.choose(s,0));assert(s.ending);
}
p=X.purchase(p,'boost_energy');assert.equal(X.read(p).boost,'boost_energy');assert(!X.purchase(p,'boost_health'));
const s=Exp.start([],C,7);s.extraBoost='boost_energy';assert(!X.activate(s));s.energy=89;assert(X.activate(s));assert.equal(s.energy,100);s.energy=30;assert(!X.activate(s));X.consume(p,s);assert.equal(X.read(p).boost,null);assert(X.purchase(p,'boost_health'));
const d='2026-12-18';p.history=[{completedDay:d,reward:{qualified:true},loot:['ring'],exploredCount:3},{completedDay:d,reward:{qualified:true},loot:['shell'],exploredCount:4}];
assert(X.mission(p,d).ready);let q=X.claim(p,d);assert.equal(q.coins,p.coins+45);assert(!X.claim(q,d));assert(!X.claim(q,'2026-12-17'));
class El{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.disabled=false}append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(){}scrollIntoView(){}all(){return [this,...this.children.flatMap(x=>x.all())]}}
let saved=JSON.stringify(initial);const home=new El('section');
const ctx=vm.createContext({C,Balance:B,Exp,Extras:X,document:{createElement:t=>new El(t)},localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},$:()=>home,alert(){},placed:[],itemSrc:id=>'assets/items/'+id+'.webp',save(){},render(){},drawTrip(){}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=code=>vm.runInContext(code,ctx);
run('drawHome("club")');const buy=home.all().find(e=>e.tag==='button'&&e.textContent==='Купить · 3000');assert(buy&&!buy.disabled);buy.onclick();assert.equal(JSON.parse(saved).coins,197000);assert.equal(run('Extras.style(profile,"bag")'),'olive');
// Preview is non-mutating and exposes the exact art bought by the player.
run('extrasTab="home";drawHome("club")');
const card=home.all().find(e=>e.dataset.product==='home_fern');
assert(card.all().some(e=>e.src===X.cosmeticArt('home','fern')));
const beforePreview=saved;
card.all().find(e=>e.textContent==='Предпросмотр').onclick();
assert.equal(home.dataset.view,'style-preview');assert.equal(saved,beforePreview);
assert(home.all().some(e=>e.src===X.cosmeticArt('home','fern')));
home.all().find(e=>e.textContent==='Купить · 3500').onclick();
assert.equal(JSON.parse(saved).coins,193500);assert.equal(run('Extras.style(profile,"home")'),'fern');
assert(home.all().find(e=>e.textContent==='Используется').disabled);
home.all().find(e=>e.textContent==='← Назад').onclick();assert.equal(home.dataset.view,'club');
home.all().find(e=>e.textContent==='Стандартное оформление').onclick();
assert.equal(run('Extras.style(profile,"home")'),'');assert.equal(JSON.parse(saved).coins,193500);
home.all().find(e=>e.dataset.product==='home_fern').all().find(e=>e.textContent==='Применить').onclick();
assert.equal(run('Extras.style(profile,"home")'),'fern');assert.equal(JSON.parse(saved).coins,193500);
for(const d of X.catalog.filter(d=>['home','museum','bag'].includes(d.kind))){
 assert(X.cosmeticArt(d.kind,d.value));assert(fs.existsSync(require('node:path').join(__dirname,'..',X.cosmeticArt(d.kind,d.value))));
}
assert.equal(X.cosmeticArt('home','unknown'),null);
run('extrasTab="chart";drawHome("club")');assert.equal(home.all().filter(e=>e.textContent==='Сначала открой регион'&&e.disabled).length,3);
run('extrasTab="boost";drawHome("club")');home.all().find(e=>e.textContent==='Купить · 90').onclick();assert.equal(JSON.parse(saved).extras.boost,'boost_energy');
const trip=Exp.start([],C,7);trip.id='boost-test';trip.extraBoost='boost_energy';trip.energy=30;X.activate(trip);Exp.finish(trip,true);ctx.s=trip;run('settle(s)');assert.equal(JSON.parse(saved).extras.boost,null);assert.equal(JSON.parse(saved).history[0].completedDay,X.day());
run('settle(s)');assert.equal(JSON.parse(saved).history.length,1);
console.log('PASS: cosmetic purchase/equip/revert, actual coin debit, region-gated extra routes, no story bypass, reserve spent at settlement, daily mission duplicate and clock rollback, club UI and old profile');
