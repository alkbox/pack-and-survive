const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../mastery.js').Mastery,LC=require('../loot-catalog.js').LootCatalog,C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,X=require('../extras.js').Extras;
const date='2026-12-18',period=M.week(date);
assert.equal(period.start,'2026-12-14');assert.equal(period.end,'2026-12-20');
assert.equal(M.week('2027-01-01').start,'2026-12-28');assert.equal(M.week('2026-02-30'),null);assert.notEqual(M.week('2026-12-21').region,period.region);
const p={coins:100,xp:50,owned:{},history:[],delivered:{}};
assert(!M.unlocked(p));assert(!M.claim(p,date));assert.equal(M.atlas(p).count,0);
const regionLoot=r=>LC.entries.filter(e=>e.region===r);
let serial=0;
function receipt(region,ids,extra={}){return {tripId:'t'+serial++,region,ending:'Успешное возвращение',reward:{qualified:true,coins:100,xp:20},completedDay:date,loot:ids,finalHp:80,finalEnergy:20,...extra}}
for(const r of M.regions){
 const items=regionLoot(r),ids=items.slice(0,4).map(e=>e.id).concat(items.filter(e=>e.pool===r+'_secret').map(e=>e.id));assert.equal(new Set(ids).size,6);
 for(let i=0;i<3;i++)p.history.push(receipt(r,ids.slice(i*2,i*2+2)));
}
assert.equal(M.atlas(p).count,4);assert(!M.weekly(p,date).ready);assert(!M.claim(p,date));
p.owned.star_navigator=1;assert(M.weekly(p,date).ready);
const q=M.claim(p,date);assert.equal(q.coins,280);assert.equal(q.xp,200);assert(!M.claim(q,date));assert(!M.claim(q,'2026-12-17'));assert(M.weekly(q,'2026-12-11').blocked);
assert(!M.weekly(q,'2026-12-21').ready);assert.equal(M.atlas(q).count,4);
const next='2026-12-25';q.history.push(...p.history.map((r,i)=>({...r,tripId:'next'+i,completedDay:next})));assert(M.claim(q,next));assert(!M.claim(M.claim(q,next),date));
const dup={...p,history:[p.history[0],p.history[0],p.history[0]]};assert(!M.weekly(dup,date).ready);assert.equal(M.atlas(dup).cards[0].goals[2].count,1);
const old={...p,history:p.history.map(({finalHp,finalEnergy,...t})=>t)};assert.equal(M.atlas(old).count,0);assert.equal(M.atlas(old).cards[0].goals[0].count,6);assert.equal(M.atlas(old).cards[0].goals[2].count,0);
for(const ending of ['Досрочное возвращение','Экспедиция провалена','Эвакуация']){const failed={...p,history:p.history.map(t=>({...t,ending}))};assert(!M.weekly(failed,date).ready);assert.equal(M.atlas(failed).count,0)}
assert(!M.strong(receipt('island',['ring'],{finalHp:74})));assert(!M.strong(receipt('island',['ring'],{finalEnergy:9})));assert(!M.strong(receipt('island',[])));
const sold={...p,owned:{star_navigator:1}};assert.equal(M.atlas(sold).count,4);
// UI render and persisted reward, with a legacy save lacking mastery.
class El{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.disabled=false}append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(){}scrollIntoView(){}all(){return [this,...this.children.flatMap(x=>x.all())]}}
let saved=JSON.stringify({...p,history:p.history.map(t=>({...t,completedDay:X.day()}))});const home=new El('section');
const ctx=vm.createContext({C,Balance:B,Exp,Extras:X,Mastery:M,document:{createElement:t=>new El(t)},localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},$:()=>home,alert(){},placed:[],itemSrc:id=>'assets/items/'+id+'.webp',save(){},render(){},drawTrip(){}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=code=>vm.runInContext(code,ctx);
run('drawHome("mastery")');assert.equal(home.all().filter(x=>x.dataset.medal==='earned').length,4);assert(home.all().some(x=>x.textContent==='Мастер всех регионов'));
for(const im of home.all().filter(x=>x.tag==='img'))assert(fs.existsSync(require('node:path').resolve(__dirname,'..',im.src)),im.src);
const claim=home.all().find(x=>x.tag==='button'&&x.textContent==='Забрать награду');assert(claim&&!claim.disabled);claim.onclick();assert.equal(JSON.parse(saved).coins,280);claim.onclick();assert.equal(JSON.parse(saved).coins,280);
const s=Exp.start([],C,7);s.id='settlement';s.hp=79;s.energy=12;Exp.finish(s,true);ctx.s=s;run('settle(s)');assert.equal(JSON.parse(saved).history[0].finalHp,79);assert.equal(JSON.parse(saved).history[0].finalEnergy,12);
const I=require('../localization.js').I18n;for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+f);
for(const [lang] of I.languages.slice(1))for(const t of ['Атлас исследователя','Медали: 0/4','✓ Безопасные возвращения с находкой','Медали регионов · 4/4','180 монет и 150 опыта','Недельная экспедиция','Реликвии регионального каталога','Уникальные находки из тайников','Результативные поездки в выбранный регион','Безопасное возвращение: находка, не менее 75 здоровья и 10 энергии.','Медаль получена','В экспедицию →','Мастер всех регионов'])assert(!/[А-Яа-яЁё]/.test(I.translate(t,lang)),lang+' '+t);
console.log('PASS: retroactive atlas, strict survival receipts, all four medals, weekly rotation, date boundaries, no repeat/rollback, no payout before finale, UI and 8 locales');
const size=C.defaultSize,water={id:'water',x:3,y:0,r:0},torch={id:'torch',x:0,y:0,r:0},rope={id:'rope',x:1,y:0,r:0},shovel={id:'shovel',x:2,y:0,r:0};
function pack(s){
 const item=C.loot.find(i=>i.name===s.pending);assert(item);
 for(let r=0;r<2;r++)for(let y=0;y<s.size.h;y++)for(let x=0;x<s.size.w;x++){const piece={id:item.id,x,y,r,charges:null};if(C.valid(s.bag,piece,s.size)){s.bag=C.put(s.bag,piece,s.size);s.pending=null;return true}}return false
}
for(const [region,gear,route] of [['island',[shovel,water],[1,0,2,0]],['city',[rope,water],[1,0,1,0]],['caves',[torch,rope,water],[2,0,2,0]],['temple',[torch,rope,water],[0,0,2,0]]]){
 let safe=0;
 for(let i=0;i<100;i++){
  const t=Exp.start(gear,C,Math.imul(i+1,2654435761)>>>0,{},size,region,B.story.unique);
  for(const [j,choice] of route.entries()){
   while(t.energy<Exp.choiceCost(t,choice))assert(Exp.use(t,'water'));
   if(j===route.length-1&&t.energy<Exp.choiceCost(t,choice)+10)Exp.use(t,'water');
   assert(Exp.choose(t,choice));if(t.pending)assert(pack(t));
  }
  assert(t.ending);assert(Exp.reward(t).qualified);
  if(M.strong({region,finalHp:t.hp,finalEnergy:t.energy,loot:t.bag.filter(v=>C.get(v.id).loot).map(v=>v.id)}))safe++;
 }
 assert(safe>=30,region+' safe '+safe);console.log(region,safe+'/100 strong runs without ads');
}
