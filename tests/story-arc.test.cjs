const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {StoryArc:S}=require('../story-arc'),{Exp}=require('../expedition'),{Core:C}=require('../inventory'),{Balance:B}=require('../balance'),{I18n}=require('../localization');
require('../locale-story');
const blank={owned:{},delivered:{},history:[]};
assert.equal(S.state(blank).count,0);assert.equal(S.state(blank).next.id,'compass');
assert.equal(S.state({...blank,seen:{odd_compass:true}}).count,0);
const p={owned:{odd_compass:1},delivered:{},history:[]};assert.equal(S.state(p).count,1);
p.owned.odd_compass=0;p.delivered.odd_compass=true;assert.equal(S.state(p).count,1);
p.history.push({loot:['seal_sun','seal_moon']});assert.equal(S.state(p).next.count,2);assert.equal(S.state(p).count,1);
p.delivered.seal_star=true;assert.equal(S.state(p).count,2);assert.equal(S.state(p).next.id,'map');
assert.deepEqual(S.gained(blank,p),['compass','seal']);
assert.deepEqual(S.gained(p,p),[]);
const all=S.stages.flatMap(x=>x.need);
const complete={owned:Object.fromEntries(all.map(id=>[id,1]))};assert(S.state(complete).complete);assert.equal(S.state(complete).next,null);assert.equal(S.state(complete).count,5);
const noCompass={owned:Object.fromEntries(all.filter(x=>x!=='odd_compass').map(id=>[id,1]))};assert.equal(S.state(noCompass).next.id,'compass');assert(Exp.canTravel('temple',Exp.storyKnown(noCompass)));
for(const d of S.stages){
 for(const id of d.need)assert(C.get(id)?.loot);
 assert(fs.existsSync(path.resolve(__dirname,'../assets/items',d.art+'.webp')));
 for(const lang of I18n.languages.slice(1).map(x=>x[0]))for(const t of [d.title,d.hint,d.reveal])assert.doesNotMatch(I18n.translate(t,lang),/[А-Яа-яЁё]/,lang+': '+t);
}
const item=id=>({id,x:0,y:0,r:0,charges:null});
let saved=JSON.stringify({coins:0,xp:0,owned:{},history:[],delivered:{}});
class El{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.className='';this.textContent=''}append(e){this.children.push(e)}replaceChildren(){this.children=[]}setAttribute(){}scrollIntoView(){}all(){return [this,...this.children.flatMap(e=>e.all())]}}
const root=new El('main'),prep=new El('section');
const ctx=vm.createContext({C,Balance:B,Exp,StoryArc:S,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert(){},placed:[],save(){},document:{createElement:t=>new El(t)},$:id=>id==='home'?root:prep,itemSrc:id=>'assets/items/'+id+'.webp'});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
function settle(id,loot,ending='Успешное возвращение',seen=[]){
 const s=Exp.start([],C,7);s.id=id;s.ending=ending;s.bag=loot.map(item);s.explored=['I02','I04'];s.discovered=seen;ctx.s=s;
 return vm.runInContext('settle(s)',ctx)
}
assert(!settle('left',[],'Досрочное возвращение',['odd_compass']).mystery);assert.equal(S.state(JSON.parse(saved)).count,0);
const receipt=settle('found',['odd_compass'],'Досрочное возвращение');assert.deepEqual([...receipt.mystery],['compass']);assert.equal(receipt.coins,0);
const before=saved;assert.deepEqual([...settle('found',['odd_compass']).mystery],['compass']);assert.equal(saved,before);
assert(!settle('again',['odd_compass']).mystery);
assert(!settle('partial',['seal_sun','seal_moon']).mystery);
assert.deepEqual([...settle('seal',['seal_star']).mystery],['seal']);
assert.deepEqual([...settle('map',['map_west','map_east','map_north','map_south']).mystery],['map']);
assert.deepEqual([...settle('core',['astral_core']).mystery],['core']);
vm.runInContext("drawHome('mystery')",ctx);
const articles=root.all().filter(x=>x.tag==='article');assert.equal(articles.length,5);assert.equal(articles.filter(x=>x.className.includes('mystery-found')).length,4);assert.equal(articles.filter(x=>x.className.includes('mystery-active')).length,1);
assert(articles[4].all().some(x=>x.textContent==='Отправиться за уликой'));
assert.deepEqual([...settle('finish',['star_navigator']).mystery],['navigator']);
vm.runInContext("drawHome('mystery')",ctx);assert(root.all().some(x=>x.textContent==='Тайна раскрыта'));assert(!root.all().some(x=>x.textContent==='Отправиться за уликой'));
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');assert(html.indexOf('story-arc.js')<html.indexOf('progress.js'));
console.log('PASS: five delivered-evidence chapters, old/sold/discarded evidence, no gate or economy changes, first-delivery receipts, idempotent settlement, actual dossier rendering, asset and eight-language coverage');
