const assert=require('node:assert/strict'),fs=require('node:fs');
const {Goals:G}=require('../goals'),{Exp}=require('../expedition'),{StoryArc:A}=require('../story-arc'),{Collections:C}=require('../collections'),{I18n}=require('../localization');
for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+f);
const p={owned:{},history:[],delivered:{},coins:0};
const blank=JSON.stringify(p);
assert.equal(G.next(p).id,'first');assert.equal(JSON.stringify(p),blank);
p.history.push({ending:'Досрочное возвращение',reward:{qualified:false}});
assert.equal(G.next(p).id,'first');
p.history.push({ending:'Успешное возвращение',reward:{qualified:true}});
const verify=(id,region,count,total)=>{
 const g=G.next(p);assert.equal(g.id,id);assert.equal(g.region,region);assert.equal(g.count,count);assert.equal(g.total,total);assert(Exp.canTravel(region,Exp.storyKnown(p)));
 for(const [lang] of I18n.languages.slice(1))for(const t of [g.title,g.hint])assert.doesNotMatch(I18n.translate(t,lang),/[А-Яа-яЁё]/,lang+': '+t);
 if(g.art!=='bag')assert(fs.existsSync(require('node:path').join(__dirname,'../assets/items',g.art+'.webp')));
};
verify('seal','island',0,3);
p.seen={seal_sun:true};verify('seal','island',0,3);
p.owned.seal_sun=1;verify('seal','island',1,3);
for(const id of A.byId.seal.need)p.owned[id]=1;
verify('map','city',0,4);
for(const id of A.byId.map.need)p.owned[id]=1;
verify('core','caves',0,1);
p.owned.astral_core=1;verify('navigator','temple',0,1);
p.owned.star_navigator=1;verify('compass','island',0,1);
p.delivered.odd_compass=true;assert.equal(G.next(p).id,'grand-tour');
for(const id of C.definitions[0].items)p.owned[id]=1;
assert.equal(G.next(p).id,'collection-ready');
p.collections={[C.definitions[0].id]:{claimed:true}};
assert.equal(G.next(p).id,'grand-tour');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
assert(html.includes('goals.css?v=020a71finale'));assert(html.indexOf('goals.js')<html.indexOf('progress.js'));
for(const [lang] of I18n.languages.slice(1))for(const t of ['Следующая цель','Первая экспедиция впереди','Собери чемодан и вернись с находкой.','Коллекция собрана. Забери награду в музее.','Завтра: 75 монет'])assert.doesNotMatch(I18n.translate(t,lang),/[А-Яа-яЁё]/,lang+': '+t);
console.log('PASS: read-only goals, first trip, actual unlock gates, delivered vs seen, optional compass, collection and mastery, eight languages');
const vm=require('node:vm'),{Core}=require('../inventory'),{Balance}=require('../balance'),{Daily}=require('../daily'),{RewardAds}=require('../rewarded');
class El{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.className=''}
 append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(){}scrollIntoView(){}
 all(){return [this,...this.children.flatMap(e=>e.all())]}
}
const home=new El('section'),prep=new El('section');
const seed={owned:{seal_sun:1},history:[{ending:'Успешное возвращение',reward:{qualified:true}}],daily:{count:1,lastDay:'2026-03-05',last:{day:'2026-03-05',index:0,coins:50,base:50,doubled:false}}};
let saved=JSON.stringify(seed),dest=null;
const ctx=vm.createContext({C:Core,Balance,Exp,Goals:G,Collections:C,Daily,RewardAds:{...RewardAds,dayKey:()=>'2026-03-05'},localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},document:{createElement:t=>new El(t)},$:id=>id==='home'?home:prep,itemSrc:id=>'assets/items/'+id+'.webp',alert(){},placed:[],save(){},route:r=>dest=r});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
vm.runInContext("beginPrep=region=>{route(region);return true};drawHome()",ctx);
const card=home.all().find(e=>e.className==='next-goal');assert.equal(card.dataset.goal,'seal');
assert(card.all().some(e=>e.tag==='progress'&&e.max===3&&e.value===1));
assert(home.all().some(e=>e.className==='daily-tomorrow'&&e.textContent==='Завтра: 75 монет'));
card.all().find(e=>e.dataset.goalAction==='trip').onclick();assert.equal(dest,'island');
assert.equal(saved,JSON.stringify(seed),'render and recommendation do not change saved progress');
