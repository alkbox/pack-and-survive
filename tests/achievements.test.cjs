const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {Achievements:A}=require('../achievements'),{LootCatalog:L}=require('../loot-catalog'),{Core:C}=require('../inventory'),{Collections:K}=require('../collections'),{Exp}=require('../expedition'),{Balance:B}=require('../balance'),{SaveCore:S}=require('../saves'),{I18n}=require('../localization');
require('../locale-collections');
const blank={coins:33,xp:50,history:[],owned:{},delivered:{},collections:{}};
const clone=x=>JSON.parse(JSON.stringify(x));
assert.equal(A.summary(blank).total,11);assert.equal(A.summary(blank).claimed,0);assert(!A.summary(blank).active);assert(!A.claim(blank,'rookie'));assert(!A.equip(blank,'legend'));assert(!A.equip(blank,'constructor'));assert.equal(A.read({achievements:{active:'constructor'}}).active,null);
const tr=(i,region='island',extra={})=>({tripId:'t'+i,ending:'Успешное возвращение',reward:{qualified:true,coins:20,xp:10},region,exploredCount:4,loot:['coin'],...extra});
const p=clone(blank);
p.history=[tr(0),tr(1),tr(1),tr(2,'city',{ending:'Досрочное возвращение'}),tr(3,'island',{reward:{qualified:false}})];
assert.equal(A.metrics(p).trips,2);assert.equal(A.metrics(p).long,2);assert(!A.claim(p,'rookie'));
p.history.push(tr(4));assert.deepEqual(A.newlyReady(blank,p),['rookie']);
let n=A.claim(p,'rookie');assert(n);assert.equal(n.coins,p.coins);assert.equal(n.xp,p.xp);assert.deepEqual(n.owned,p.owned);assert.equal(A.summary(n).active.id,'rookie');assert(!A.claim(n,'rookie'));assert.deepEqual(A.newlyReady(p,n),[]);
assert.equal(A.equip(n,null).achievements.active,null);assert(!A.equip(n,'legend'));
const rare=L.entries.filter(e=>['rare','epic','legendary'].includes(e.tier)).map(e=>e.id),legend=L.entries.filter(e=>e.tier==='legendary').map(e=>e.id);
assert(rare.length>=8&&legend.length>=4);
const full={...clone(blank),history:Array.from({length:60},(_,i)=>tr(i,['island','city','caves','temple'][i%4],i<5?{specialDay:'2026-12-0'+(i+1)}:{})),delivered:Object.fromEntries(C.loot.filter(x=>L.tier(x.id)!=='story').map(x=>[x.id,true])),collections:Object.fromEntries(K.definitions.slice(0,5).map(d=>[d.id,{claimed:true}]))};
assert.equal(A.summary(full).ready,10);assert.equal(A.metrics(full).special,5);
const duplicate=clone(full);duplicate.history.push(tr(100,'temple',{specialDay:'2026-12-01'}));assert.equal(A.metrics(duplicate).special,5);
const sold={...blank,delivered:Object.fromEntries([...rare.slice(0,8),...legend.slice(0,4)].map(id=>[id,true])),owned:{},seen:{seal_sun:true}};
assert(A.summary(sold).list.find(d=>d.id==='rarities').ready);assert(A.summary(sold).list.find(d=>d.id==='myth').ready);assert(!A.summary({...blank,seen:sold.delivered}).list.find(d=>d.id==='rarities').ready);
let all=full;for(const d of A.definitions.filter(d=>d.id!=='guardian')){all=A.claim(all,d.id);assert(all);assert(!A.claim(all,d.id))}
assert.equal(A.summary(all).claimed,10);assert.equal(A.summary(all).active.id,'rookie');assert.equal(A.equip(all,'myth').achievements.active,'myth');assert.equal(all.coins,full.coins);assert.equal(all.xp,full.xp);
for(const d of A.definitions){
 assert(C.get(d.art));assert(fs.existsSync(path.resolve(__dirname,'../assets/items',d.art+'.webp')),d.art);
 for(const lang of I18n.languages.slice(1).map(x=>x[0]))for(const t of [d.title,d.goal,'Титул доступен','Получить титул','Титулы: 2/10','Доступно титулов: 1'])assert.doesNotMatch(I18n.translate(t,lang),/[А-Яа-яЁё]/,lang+': '+t);
}
// Real settlement and real menu actions, persisted through the same profile store.
let saved=JSON.stringify({...blank,history:[tr(0),tr(1)]});
class El{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.className='';this.textContent=''}append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(){}scrollIntoView(){}all(){return [this,...this.children.flatMap(e=>e.all())]}}
const root=new El('main'),ctx=vm.createContext({C,Balance:B,Exp,Achievements:A,window:{scrollY:0,scrollTo(){}},localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert(){},placed:[],save(){},document:{createElement:t=>new El(t)},$:()=>root,itemSrc:id=>'assets/items/'+id+'.webp'});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
const s=Exp.start([],C,7);s.id='third';s.ending='Успешное возвращение';s.bag=[{id:'coin',x:0,y:0,r:0,charges:null}];s.explored=['I02','I04'];ctx.s=s;
const r=vm.runInContext('settle(s)',ctx);assert.deepEqual([...r.achievements],['rookie']);assert.equal(JSON.parse(saved).history.length,3);
const once=saved;vm.runInContext('settle(s)',ctx);assert.equal(saved,once);
vm.runInContext("drawHome('achievements')",ctx);
assert.equal(root.all().filter(e=>e.tag==='article').length,11);
const btn=root.all().find(e=>e.textContent==='Получить титул');assert(btn?.onclick);const coins=JSON.parse(saved).coins;btn.onclick();assert.equal(JSON.parse(saved).achievements.active,'rookie');assert.equal(JSON.parse(saved).coins,coins);assert(root.all().some(e=>e.textContent==='Титул выбран'));
root.all().find(e=>e.textContent==='Снять титул').onclick();assert.equal(JSON.parse(saved).achievements.active,null);
root.all().find(e=>e.textContent==='Выбрать титул').onclick();assert.equal(JSON.parse(saved).achievements.active,'rookie');
assert(root.all().some(e=>e.textContent==='Титулы: 1/11'));
const defaults=vm.runInContext('fresh()',ctx),validated=S.profile(JSON.parse(saved),defaults,B,C);assert.equal(validated.achievements.active,'rookie');
assert.throws(()=>S.profile({...JSON.parse(saved),achievements:{claimed:{rookie:10}}},defaults,B,C));
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');assert(html.indexOf('collections.js')<html.indexOf('achievements.js')&&html.indexOf('achievements.js')<html.indexOf('progress.js'));
console.log('PASS: legacy career titles, actual historic progress, sold finds, qualified trips, duplicate rejection, unique special days, no currency injection, real settlement and menu claims/equip, save validation and eight languages');
