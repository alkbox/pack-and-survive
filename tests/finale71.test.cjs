const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {StoryArc:A}=require('../story-arc'),{Achievements:H}=require('../achievements'),{Goals:G}=require('../goals'),{Core:C}=require('../inventory'),{Balance:B}=require('../balance'),{Exp}=require('../expedition'),{I18n}=require('../localization');
for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+f);
const owned=Object.fromEntries(A.stages.flatMap(s=>s.need).map(id=>[id,1]));
const trip=(region,loot,extra={})=>({tripId:region,region,loot:[loot],ending:'Успешное возвращение',reward:{qualified:true,coins:20,xp:10},finalHp:60,finalEnergy:10,...extra});
const rows=[trip('island','scroll'),trip('city','emerald'),trip('caves','fern_fossil'),trip('temple','star_ruler')];
let p={owned:{...owned},history:rows.slice(0,2),coins:200,xp:100,collections:{}};
const before=JSON.stringify(p);
assert.equal(A.grandTour(p).count,2);assert.equal(A.grandTour(p).next.region,'caves');assert.equal(G.next(p).id,'grand-tour');assert.equal(G.next(p).region,'caves');assert.equal(JSON.stringify(p),before);assert(!H.claim(p,'guardian'));
assert(!A.grandTour({...p,owned:{...owned,odd_compass:0}}).unlocked);
for(const invalid of [
 trip('caves','fern_fossil',{finalHp:59}),
 trip('caves','fern_fossil',{finalEnergy:9}),
 trip('caves','fern_fossil',{finalHp:101}),
 trip('caves','fern_fossil',{ending:'Досрочное возвращение'}),
 trip('caves','fern_fossil',{reward:{qualified:false}}),
 trip('caves','astral_core'),
 trip('caves','scroll'),
 trip('caves','moonstone'),
 trip('caves','fern_fossil',{tripId:'island'}),
 trip('caves','fern_fossil',{finalEnergy:undefined})
])assert.equal(A.grandTour({...p,history:[...p.history,invalid]}).count,2);
p.history.push(...rows.slice(2));assert(A.grandTour(p).complete);assert.equal(G.next(p).id,'guardian');
const claimed=H.claim(p,'guardian');assert(claimed);assert.equal(claimed.coins,200);assert.equal(claimed.xp,100);assert.equal(claimed.achievements.active,'guardian');assert(!H.claim(claimed,'guardian'));assert(G.next(claimed).id!=='guardian');
// Real profile settlement: previously saved history counts, last delivered clue triggers final scene once.
const seed={...p,owned:{...owned,star_navigator:0},history:rows.slice(0,3)};
let saved=JSON.stringify(seed),dest=null;
class El{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.className=''}append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(){}scrollIntoView(){}all(){return [this,...this.children.flatMap(e=>e.all())]}}
const root=new El('main'),ctx=vm.createContext({C,Balance:B,Exp,StoryArc:A,Achievements:H,Goals:G,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert(){},placed:[],save(){},document:{createElement:t=>new El(t)},$:()=>root,itemSrc:id=>'assets/items/'+id+'.webp',route:r=>dest=r});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
const s=Exp.start([],C,7,{},undefined,'temple',B.story.unique);s.id='final';s.ending='Успешное возвращение';s.bag=[{id:'star_navigator',x:0,y:0,r:0,charges:null}];s.explored=['T02','T05','T06'];ctx.s=s;
const receipt=run('settle(s)');assert(receipt.storyFinale);assert(A.state(JSON.parse(saved)).complete);
const once=saved;assert(run('settle(s)').storyFinale);assert.equal(saved,once);
const again=JSON.parse(JSON.stringify(s));again.id='repeat';ctx.s=again;assert(!run('settle(s)').storyFinale);
run("beginPrep=region=>{route(region);return true};drawHome('mystery')");
assert(root.all().some(e=>e.textContent===A.finale));assert.equal(root.all().filter(e=>e.dataset.tourRegion).length,4);
const temple=root.all().find(e=>e.dataset.tourRegion==='temple');assert.equal(temple.dataset.done,'false');temple.all().find(e=>e.tag==='button').onclick();assert.equal(dest,'temple');
const challenge=Exp.start([],C,8,{},undefined,'temple',B.story.unique);challenge.id='challenge';challenge.ending='Успешное возвращение';challenge.explored=['T02','T05','T06'];challenge.energy=15;challenge.hp=80;challenge.bag=[{id:'star_ruler',x:0,y:0,r:0,charges:null}];ctx.s=challenge;
assert(run('settle(s)').achievements.includes('guardian'));assert(A.grandTour(JSON.parse(saved)).complete);
for(const [lang] of I18n.languages.slice(1))for(const t of [A.finale,A.tourRule,'Большое путешествие','История завершена!','Открыто Большое путешествие.','Хранитель четырёх земель',B.story.regions.caves.name+' · '+A.tourRule,'✓ Испытание пройдено','Все испытания пройдены. Получи титул.'])assert.doesNotMatch(I18n.translate(t,lang),/[А-Яа-яЁё]/,lang+': '+t);
console.log('PASS: epilogue once, old saves, four real regional trials, validation, duplicate receipts, cosmetic title claim, actual dossier navigation, eight locales');
