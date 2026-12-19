const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,Daily=require('../daily.js').Daily,Collections=require('../collections.js').Collections,LootCatalog=require('../loot-catalog.js').LootCatalog;
class El{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.disabled=false;this.attrs={}}
 append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}scrollIntoView(){}
 all(){return [this,...this.children.flatMap(e=>e.all())]}
 querySelector(sel){return this.all().find(e=>e.className===sel.slice(1))}
}
let day='2026-12-17',saved=JSON.stringify({coins:100,xp:4,history:[
 {region:'city',ending:'Успешное возвращение',reward:{coins:150,xp:50,qualified:true,base:100,finds:50},adBonus:150,loot:['coin','ring'],log:['В город','Найдено кольцо']},
 {region:'island',ending:'Досрочное возвращение',reward:{coins:0,xp:0,qualified:false},loot:[],log:['Вернуться']},
 {ending:'Успешное возвращение',reward:{coins:20,xp:5},log:['Старая запись']}
],supplies:{water:2,med:2,battery:1},owned:{},seen:{},paid:{}}),delayed=null;
const home=new El('section'),feedback=[];
const adapter={dayBlocked:require('../rewarded.js').RewardAds.dayBlocked,shopClaimed:()=>false,dayKey:()=>day,available:()=>true,isTest:()=>false,busy:()=>false,messages:{granted:'Получено'},request:async(id,fn)=>{if(delayed)await delayed;return fn()?'granted':'ineligible'}};
const ctx=vm.createContext({C,Balance,Exp,Daily,Collections,LootCatalog,RewardAds:adapter,GameFeedback:{show:o=>feedback.push(o)},document:{createElement:t=>new El(t)},localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},$:()=>home,alert:()=>{},placed:[],itemSrc:id=>'assets/items/'+id+'.png',save:()=>{},render:()=>{},drawTrip:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx),nodes=()=>home.all(),find=(cls)=>nodes().find(e=>e.className===cls);
const button=text=>{const b=nodes().find(e=>e.tag==='button'&&e.textContent===text);assert(b&&!b.disabled,text);return b};
(async()=>{
 run('drawHome("journal")');const cards=()=>nodes().filter(e=>e.className==='journal-trip');
 assert.equal(cards().length,3);assert.equal(cards()[0].dataset.tripStatus,'qualified');assert.equal(cards()[1].dataset.tripStatus,'other');
 assert(nodes().some(e=>e.tag==='strong'&&e.textContent==='320'));
 assert(nodes().filter(e=>e.className==='journal-loot-card').length===2);
 assert(nodes().some(e=>e.tag==='li'&&e.textContent==='Найдено кольцо'));
 assert(nodes().some(e=>e.textContent.includes('Регион не указан')));
 button('Без зачёта').onclick();assert.equal(cards().length,1);button('Результативные').onclick();assert.equal(cards().length,2);
 run('journalFilter="all";profile.history=Array.from({length:15},()=>profile.history[0]);drawHome("journal")');assert.equal(cards().length,12);button('Показать ещё 3 поездок').onclick();assert.equal(cards().length,15);
 run('drawHome("daily")');assert.equal(nodes().filter(e=>e.dataset.dailyIndex!==undefined).length,7);assert(find('daily-day daily-active'));
 button('Получить 50 монет').onclick();assert.equal(JSON.parse(saved).coins,150);assert.equal(feedback.at(-1).detail,'+50 монет');
 await button('Удвоить: +50 монет').onclick();assert.equal(JSON.parse(saved).coins,200);assert.equal(feedback.at(-1).detail,'+50 монет');assert(nodes().some(e=>e.textContent==='✓ Получено ×2'));assert(!nodes().some(e=>e.tag==='button'&&e.textContent.startsWith('Удвоить')));
 // A normal claim while video is pending must only report the remaining 75 coins.
 day='2026-12-18';run('drawHome("daily")');let release;delayed=new Promise(r=>release=r);
 const pending=button('Получить 150 монет за видео').onclick();button('Получить 75 монет').onclick();release();await pending;delayed=null;
 assert.equal(JSON.parse(saved).coins,350);assert.equal(feedback.at(-1).detail,'+75 монет');
 day='2026-12-16';run('drawHome("daily")');assert.equal(find('daily-claim').dataset.claimState,'blocked');
 const p=JSON.parse(saved);p.daily={count:7,lastDay:'2026-12-18',last:{day:'2026-12-18',index:6,base:300,coins:300,supply:'water',reserved:true,doubled:false},reserve:{water:1}};saved=JSON.stringify(p);
 day='2026-12-18';run('drawHome("daily")');assert(nodes().some(e=>e.textContent==='В резерве: 1 расходников'));assert(nodes().some(e=>e.textContent==='Вода ×1'));
 assert(find('daily-cycle').all().some(e=>e.textContent==='7/7 получено'));
 button('Забрать в магазине →').onclick();assert.equal(run('shopTab'),'supplies');
 console.log('PASS: diary actual totals, legacy region, loot/route history, filters, pagination; daily claim, double, ad race, cycle and reserve navigation');
})().catch(err=>{console.error(err);process.exitCode=1});
