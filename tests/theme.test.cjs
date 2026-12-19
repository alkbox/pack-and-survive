const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp;
const Daily=require('../daily.js').Daily,RewardAds=require('../rewarded.js').RewardAds,Collections=require('../collections.js').Collections,LootCatalog=require('../loot-catalog.js').LootCatalog;
class El{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.className=''}
 append(e){this.children.push(e)} replaceChildren(){this.children=[]} setAttribute(k,v){this[k]=v} scrollIntoView(){this.scrolled=true} querySelector(selector){const m=selector.match(/data-story="([^"]+)"/);return m?this.all().find(n=>n.dataset.story===m[1]):null}
 all(){return [this,...this.children.flatMap(n=>n.all())]}
}
const home=new El('section');
const ctx=vm.createContext({C,Balance,Exp,Daily,RewardAds,Collections,LootCatalog,document:{createElement:t=>new El(t)},localStorage:{getItem:()=>null,setItem:()=>{}},$:()=>home,alert:()=>{},placed:[],itemSrc:id=>'assets/items/'+id+'.png',save:()=>{},render:()=>{},drawTrip:()=>{}});
vm.runInContext(fs.readFileSync(path.join(root,'progress.js'),'utf8'),ctx);
const render=()=>{vm.runInContext('drawHome()',ctx);return home.all().filter(n=>n.className.split(' ').includes('region-card'))};
const locked=cards=>cards.map(n=>n.className.split(' ').includes('region-locked'));
assert.deepEqual(locked(render()),[false,true,true,true]);
vm.runInContext('for(const id of Balance.story.shards)profile.owned[id]=1',ctx);
assert.deepEqual(locked(render()),[false,false,true,true]);
vm.runInContext('for(const id of Balance.story.mapFragments)profile.owned[id]=1',ctx);
assert.deepEqual(locked(render()),[false,false,false,true]);
vm.runInContext('profile.owned.astral_core=1',ctx);
assert.deepEqual(locked(render()),[false,false,false,false]);
const get=n=>home.all().find(e=>e.dataset.guide===n);
const ids=()=>home.all().filter(n=>n.dataset.region).map(n=>n.dataset.region);
vm.runInContext('profile=fresh();drawHome()',ctx);
assert.deepEqual(ids(),['island','city','caves','temple']);
get('start').onclick();assert.equal(home.dataset.view,'regions');
assert.equal(vm.runInContext('preparing',ctx),false);
assert.deepEqual(ids(),['island','city','caves','temple']);
get('region:city').onclick();assert.equal(home.dataset.view,'museum');
assert.equal(vm.runInContext('museumTab',ctx),'story');
assert.equal(vm.runInContext('preparing',ctx),false);
assert(home.querySelector('[data-story="seal"]').scrolled);
vm.runInContext('drawHome("regions")',ctx);get('back').onclick();assert.equal(home.dataset.view,'hub');
get('start').onclick();get('region:island').onclick();
assert.equal(vm.runInContext('plannedRegion',ctx),'island');assert.equal(vm.runInContext('preparing',ctx),true);
vm.runInContext('preparing=false;for(const id of Balance.story.shards)profile.owned[id]=1;drawHome()',ctx);
get('start').onclick();get('region:city').onclick();assert.equal(vm.runInContext('plannedRegion',ctx),'city');
vm.runInContext('preparing=false;for(const id of Balance.story.mapFragments)profile.owned[id]=1;profile.owned.astral_core=1;drawHome()',ctx);
get('region:temple').onclick();assert.equal(vm.runInContext('plannedRegion',ctx),'temple');
vm.runInContext('preparing=false;drawHome("regions")',ctx);
get('region:caves').onclick();assert.equal(vm.runInContext('plannedRegion',ctx),'caves');
assert.equal(vm.runInContext('profile.coins',ctx),0);
const {Extras}=require('../extras.js');ctx.Extras=Extras;
vm.runInContext('profile.coins=25000;profile=Extras.purchase(profile,"home_fern");profile=Extras.purchase(profile,"museum_jade");drawHome()',ctx);
assert(home.all().some(e=>e.src==='assets/cosmetics/home_fern.webp'));
assert(home.all().some(e=>e.srcset==='assets/cosmetics/home_fern.webp'));
vm.runInContext('drawHome("museum")',ctx);
assert(home.all().some(e=>e.src==='assets/cosmetics/museum_jade.webp'));
assert(home.all().some(e=>e.srcset==='assets/cosmetics/museum_jade.webp'));
vm.runInContext('profile=Extras.select(profile,"home",null);drawHome()',ctx);
assert(home.all().some(e=>e.src==='assets/backgrounds/home_portrait.webp'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'theme.css'),'utf8');
assert(html.includes('0.2.0-alpha.73'));assert(html.indexOf('hud.css')<html.indexOf('theme.css'));assert(html.indexOf('theme.css')<html.indexOf('<main>'));
for(const reference of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g))assert(fs.existsSync(path.join(root,reference[1])),reference[1]);
assert.equal([...css.matchAll(/\{/g)].length,[...css.matchAll(/\}/g)].length);
console.log('PASS: chapter-lock visuals reflect real progression, stylesheet order, asset references and balanced rules');

const brand=fs.readFileSync(path.join(root,'brand-polish.css'),'utf8');
assert(html.includes('assets/ui/pack_survive_logo.webp'));
assert(fs.existsSync(path.join(root,'assets/ui/pack_survive_logo.webp')));
assert(!html.includes('class="studio-mark"'));assert(html.includes('data-home-return="true"'));assert(brand.includes('home_return.webp'));assert(fs.existsSync(path.join(root,'home_return.webp')));
assert.equal((html.match(/class="setting-card"/g)||[]).length,3);
assert(brand.includes('grid-template-columns:38px minmax(0,1fr)'));
assert(brand.includes('max-width:calc(100% - 24px)'));
assert(brand.includes('.settings-toggle input[type="checkbox"]:checked'));
assert.equal([...brand.matchAll(/\{/g)].length,[...brand.matchAll(/\}/g)].length);

const mystic=fs.readFileSync(path.join(root,'mystic.css'),'utf8');
assert(mystic.includes('#journey{\n background:#0b2637e8;'));
assert(mystic.includes('#journey{padding-inline:7px;padding-top:7px}'));
assert(html.includes('mystic.css?v=020a63titles'));
