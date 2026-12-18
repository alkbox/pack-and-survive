const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,LC=require('../loot-catalog.js').LootCatalog,R=require('../rewarded.js').RewardAds,Daily=require('../daily.js').Daily,Collections=require('../collections.js').Collections;
const cases={I16:[0,['compass'],'island'],I15:[1,['binoculars'],'island'],C07:[0,['binoculars'],'city'],C08:[2,['torch','knife'],'city'],V08:[0,['torch'],'caves'],V09:[1,['grappling_hook'],'caves'],T08:[0,['binoculars'],'temple'],T09:[1,['torch','telescope'],'temple']};
function put(bag,id,size){for(let r=0;r<2;r++)for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){const p={id,x,y,r,charges:C.get(id).charges};if(C.valid(bag,p,size))return C.put(bag,p,size)}throw Error('cannot pack '+id)}
function pending(s){const id=C.loot.find(e=>e.name===s.pending).id;s.bag=put(s.bag,id,s.size);s.pending=null;return id}
const size=C.defaultSize;
for(const [from,id,label,cost,tool,title,description,loot] of Exp.secretRoutes){
 const [step,gear,region]=cases[id],entry=LC.entries.find(e=>e.name===loot),bag=[...gear,'water'].reduce((b,k)=>put(b,k,size),[]);
 let repeats=0,sale=0;
 for(let i=0;i<500;i++){
  const s=Exp.start(bag,C,Math.imul(i+1,2654435761)>>>0,{},size,region,B.story.unique,[entry.id]);assert(Exp.choose(s,step));s.pending=null;assert(Exp.choose(s,Exp.nodes[from][2].findIndex(x=>x[1]===id)));assert(Exp.repeatSecret(s));assert.notEqual(Exp.description(s),description);
  const old=JSON.parse(JSON.stringify(s));delete old.economyPolicy;assert(Exp.choose(old,0));assert.equal(old.pending,loot);
  const fresh=JSON.parse(JSON.stringify(s));fresh.deliveredFinds=[];assert(Exp.choose(fresh,0));assert.equal(fresh.pending,loot);
  const copy=JSON.parse(JSON.stringify(s));assert(Exp.choose(copy,0));assert(copy.pending);const found=LC.entries.find(e=>e.name===copy.pending);assert.equal(found.region,region);repeats+=found.id===entry.id;sale+=B.prices[found.id];
 }
 assert(repeats>65&&repeats<135,id+' '+repeats);assert(sale/500<entry.price,id+' mean '+sale/500);console.log(id,entry.price,'→',Math.round(sale/500),'repeat sale; signature',repeats+'/500');
}
function campaign(days,ads){
 let saved=null;const ctx=vm.createContext({C,Balance:B,Exp,Collections,Daily,RewardAds:R,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert(){},placed:[],save(){}});vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=code=>vm.runInContext(code,ctx);
 const initial=run('profile.coins');let firstBagDay=0;
 for(let day=1;day<=days;day++){
  const date=new Date(Date.UTC(2026,0,day)).toISOString().slice(0,10);ctx.date=date;ctx.ads=ads;
  assert(run('store(Daily.claim(profile,date,ads,Balance.supplyCaps||{},()=>0))'));
  for(let k=0;k<2;k++){
   const bag=['shovel','water'].reduce((b,id)=>put(b,id,size),[]);const s=Exp.start(bag,C,Math.imul(2*day+k,2654435761)>>>0,{},size,'island',[],run('[...deliveredIds(profile)]'));
   s.id='d'+day+'-'+k;let spent=0;for(const choice of [1,0,2,0]){while(s.energy<Exp.choiceCost(s,choice)){assert(Exp.use(s,'water'));spent+=B.costs.water}assert(Exp.choose(s,choice));if(s.pending)pending(s)}
   ctx.s=s;ctx.spent=spent;const r=run('settle(s)');assert(r.qualified);assert.equal(r.adCoins,r.coins-(r.discovery||0));
   if(ads){assert.equal(run('RewardAds.bonusAmount(profile,s,s.id,date)'),r.adCoins);assert(run('store(RewardAds.grantBonus(profile,s,s.id,date))'));assert(!run('RewardAds.grantBonus(profile,s,s.id,date)'))}
   run('store({...profile,coins:profile.coins-spent})');
   for(const item of s.bag.filter(p=>C.get(p.id).loot)){ctx.item=item.id;if(run('profile.owned[item]>1'))assert(run('store(Collections.sell(profile,item,Balance.prices,false))'))}
   if(!firstBagDay&&run('profile.coins>=6000&&completedTrips()>=12'))firstBagDay=day;
  }
 }
 return {days,ads,initial,coins:run('profile.coins'),firstBagDay};
}
const results=[campaign(7,false),campaign(7,true),campaign(30,false),campaign(30,true)];console.log(results);
assert(results[0].coins<6000);assert(results[2].firstBagDay>=6);assert(results[3].firstBagDay>=6);
const I18n=require('../localization.js').I18n;for(const file of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+file+'.js');
for(const [lang] of I18n.languages.slice(1))for(const t of ['Ты уже привозил реликвию из этого тайника. При повторном поиске находки меняются, но реликвию можно найти снова.','Дополнительно +120 монет. Удваивается награда за маршрут, без премии за открытие. Удвоений сегодня: 0/3.','Бонус получен: +120 монет. Всего 300 монет.','Получить +120 монет','Тест видео: бонус за маршрут','Сегодня использованы все три удвоения награды за экспедицию.'])assert(!/[А-Яа-яЁё]/.test(I18n.translate(t,lang)),lang+' '+t);
console.log('PASS: 4000 repeated secret routes, first and legacy guarantees, seven translations, actual daily/route/sale settlements, capped ad reward');
