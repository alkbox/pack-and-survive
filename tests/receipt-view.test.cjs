const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,R=require('../rewarded.js').RewardAds,V=require('../receipt-view.js').ReceiptView,A=require('../celebration.js');
const item=id=>({id,x:0,y:0,r:0,charges:null});
let saved=JSON.stringify({coins:0,xp:0,owned:{ring:1},history:[],delivered:{ring:true}});
const ctx=vm.createContext({C,Balance:B,Exp,GameCelebration:A,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert(){},placed:[],save(){}});vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
function settle(s){ctx.s=s;return vm.runInContext('settle(s)',ctx)}
function end(id,loot,ending='Успешное возвращение'){
 const s=Exp.start([],C,7);s.id=id;s.ending=ending;s.bag=loot.map(item);s.explored=['I02','I04'];s.hp=75;s.energy=20;return s;
}
let s=end('first',['coin','ring','seal_sun']);const raw=Exp.reward(s),r=settle(s);
assert.equal(r.coins,raw.coins+r.discovery);assert.equal(r.xp,raw.xp);assert.deepEqual([...r.firstDelivered],['coin','seal_sun']);
let m=V.model(s,r);assert.equal(m.newCount,2);assert.deepEqual(m.finds.map(x=>x.id),['seal_sun','coin','ring']);assert.equal(m.finds[2].status,'repeat');assert.equal(m.breakdown.reduce((n,x)=>n+x[1],0),r.coins);
assert.equal(m.stats[0].value,2);assert.equal(m.stats[1].value,'75/100');assert.equal(m.stats[2].value,'20/100');assert.equal(m.tone,'success');
const before=saved;settle(s);assert.equal(saved,before);assert.equal(V.model(s,JSON.parse(saved).paid.first).newCount,2);
const paid=JSON.parse(saved),bonus=R.grantBonus(paid,s,s.id,'2026-12-18');assert(bonus);assert.equal(bonus.coins-paid.coins,raw.coins);assert.equal(V.model(s,bonus.paid.first).coins,r.coins);assert(!R.grantBonus(bonus,s,s.id,'2026-12-18'));
const repeat=end('repeat',['coin']);m=V.model(repeat,settle(repeat));assert.equal(m.newCount,0);assert.equal(m.finds[0].status,'repeat');
for(const [id,ending] of [['early','Досрочное возвращение'],['evac','Эвакуация'],['fail','Экспедиция провалена']]){
 const s=end(id,[id==='early'?'shell':id==='evac'?'vase':'map'],ending);if(id==='fail')s.lostLoot=['crystal','map','bogus'];
 const reward=settle(s);assert.equal(reward.coins,0);const m=V.model(s,reward);assert.equal(m.newCount,1);assert.equal(m.breakdown.length,0);assert.equal(m.tone,id==='fail'?'failed':'retreat');assert.deepEqual(m.lost.map(x=>x.id),id==='fail'?['crystal']:[]);
}
s=end('short',[]);s.explored=[];m=V.model(s,settle(s));assert.equal(m.text,'Короткий маршрут');assert.equal(m.finds.length,0);assert.equal(m.coins,5);
const legacy=V.model(end('legacy',['coin','ring']),{coins:150,xp:20});assert.equal(legacy.newCount,null);assert(legacy.finds.every(x=>x.status==='unknown'));assert(!legacy.breakdown.length);
const prior=V.model(end('prior',['coin','ring']),{coins:150,xp:20,newExhibits:['ring']});assert.equal(prior.newCount,1);assert.equal(prior.finds[0].id,'ring');
const unsaved=V.model(end('unsaved',['ring']),null);assert.equal(unsaved.saved,false);assert.equal(unsaved.tone,'warning');assert.equal(unsaved.finds[0].status,'unknown');
class El{constructor(tag,text){this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.className=''}append(e){this.children.push(e)}all(){return [this,...this.children.flatMap(e=>e.all())]}}
const add=(tag,t,parent)=>{const e=new El(tag,t);parent?.append(e);return e},picture=(parent,src,alt,cls)=>{const e=add('img','',parent);e.src=src;e.className=cls;return e},api={add,picture,itemSrc:id=>'assets/items/'+id+'.webp'};
const receipt=new El('section',''),gallery=new El('section','');const original=JSON.stringify(m);
const row=V.render(receipt,m,api);assert.equal(row.children.length,2);assert.equal(JSON.stringify(m),original);
const show=V.model(end('display',['coin','ring']),{coins:150,xp:20,qualified:true,firstDelivered:['coin'],base:100,exploration:50});
V.renderFinds(gallery,show,api);assert.equal(gallery.all().filter(e=>e.dataset.discovery==='new').length,1);assert.equal(gallery.all().filter(e=>e.dataset.discovery==='repeat').length,1);assert(gallery.all().some(e=>e.textContent==='Впервые доставлено: 1'));
for(const im of [...receipt.all(),...gallery.all()].filter(e=>e.tag==='img'))assert(fs.existsSync(path.resolve(__dirname,'..',im.src)),im.src);
const notSaved=new El('section','');assert(V.render(notSaved,unsaved,api).hidden);assert(!notSaved.all().some(e=>e.textContent==='+undefined'));
const {I18n}=require('../localization.js');for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+f);
for(const [lang] of I18n.languages.slice(1))for(const t of ['Результативная поездка','Поездка засчитана для улучшения чемодана.','Поездка не засчитана для улучшения чемодана.','Короткий маршрут','Спасательная эвакуация','Награда за маршрут не начисляется. Постоянное снаряжение и сюжетные находки сохранены.','Монеты за маршрут не начислены, упакованные находки сохранены.','Награда не сохранена','Повтори сохранение, чтобы завершить экспедицию.','Повторить сохранение','Состав награды','Исследовано мест','Маршрут','Исследование','Находки','Новые экспонаты','Привезённые находки · 2','Упакованные находки · 1','Впервые доставлено: 2','Новая находка','Повторная находка','Потерянные находки · 1','В музее доступно наград за коллекции: 1.'])assert(!/[А-Яа-яЁё]/.test(I18n.translate(t,lang)),lang+' '+t);
const js=fs.readFileSync(path.resolve(__dirname,'../journey.js'),'utf8');assert(js.includes('ReceiptView.model(s,reward)'));assert(js.includes('RewardAds.bonusClaimed(profile,id)||RewardAds.available()'));assert(js.includes("if(reward){const back=btn('Вернуться домой'"));assert(js.includes("btn('Повторить сохранение',()=>drawTrip()"));
console.log('PASS: all outcomes, true first deliveries, legacy metadata, actual immutable receipt, no duplicate reward/ad, breakdown, failure recovery, gallery and 8 locales');
// Exercise the complete ending render, not just its individual view helpers.
const tree={home:new El('section',''),prep:new El('section',''),journey:new El('section',''),depart:new El('button','')};
tree.journey.replaceChildren=function(){this.children=[]};
const db={};let failSave=false,played=[];
const fullCtx=vm.createContext({C,Balance:B,Exp,RewardAds:R,Collections:require('../collections.js').Collections,ReceiptView:V,JourneyView:require('../journey-view.js').JourneyView,EncounterCore:require('../encounters.js').EncounterCore,LootCatalog:require('../loot-catalog.js').LootCatalog,
 GameCelebration:{storyChanges:A.storyChanges,receipt:(parent,row,reward,opts)=>played.push(opts.fresh)},SceneMotion:{key:()=>'',prepare:j=>{j.replaceChildren();return null},reveal(){},watch(){},clear(){}},GameAudio:{scene(){},ambient(){}},GameFeel:{screen(){}},GameFeedback:{clear(){}},MobileUI:{trip(){}},GuideUI:{init(){},trip(){},mark(){}},
 document:{createElement:t=>new El(t,'')},window:{addEventListener(){}},$:id=>tree[id],localStorage:{getItem:k=>db[k]??null,setItem:(k,v)=>{if(failSave)throw Error('quota');db[k]=v}},alert(){},placed:[],itemSrc:id=>'assets/items/'+id+'.webp',save(){},render(){}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),fullCtx);
vm.runInContext(fs.readFileSync(require.resolve('../journey.js'),'utf8').replace('GuideUI.init(profile,trip);drawTrip();','GuideUI.init(profile,trip);'),fullCtx);
const run=code=>vm.runInContext(code,fullCtx);
fullCtx.fixture=end('real-ui',['ring']);run('trip=fixture;drawTrip()');assert(tree.journey.all().some(e=>e.className==='exp-receipt receipt-polished'));assert(!tree.journey.all().some(e=>e.className==='exp-meters'));assert(tree.journey.all().some(e=>e.textContent==='Вернуться домой'));assert(tree.journey.all().some(e=>e.dataset.discovery==='new'));assert.deepEqual(played,[true]);const money=run('profile.coins');run('drawTrip()');assert.equal(run('profile.coins'),money);assert.deepEqual(played,[true,false]);
fullCtx.fixture=end('blocked',['coin']);failSave=true;run('trip=fixture;drawTrip()');const retry=tree.journey.all().find(e=>e.textContent==='Повторить сохранение');assert(retry);assert(!tree.journey.all().some(e=>e.textContent==='Вернуться домой'));assert.equal(run('profile.coins'),money);failSave=false;retry.onclick();assert(tree.journey.all().some(e=>e.textContent==='Вернуться домой'));assert(run('profile.coins')>money);
console.log('PASS: full result screen, redraw without payment or animation replay, failed-save retry and successful recovery');
