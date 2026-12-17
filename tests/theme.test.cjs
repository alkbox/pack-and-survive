const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp;
const Daily=require('../daily.js').Daily,RewardAds=require('../rewarded.js').RewardAds,Collections=require('../collections.js').Collections,LootCatalog=require('../loot-catalog.js').LootCatalog;
class El{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.className=''}
 append(e){this.children.push(e)} replaceChildren(){this.children=[]} setAttribute(k,v){this[k]=v} scrollIntoView(){}
 all(){return [this,...this.children.flatMap(n=>n.all())]}
}
const home=new El('section');
const ctx=vm.createContext({C,Balance,Exp,Daily,RewardAds,Collections,LootCatalog,document:{createElement:t=>new El(t)},localStorage:{getItem:()=>null,setItem:()=>{}},$:()=>home,alert:()=>{},placed:[],itemSrc:id=>'assets/items/'+id+'.png',save:()=>{},render:()=>{},drawTrip:()=>{}});
vm.runInContext(fs.readFileSync(path.join(root,'progress.js'),'utf8'),ctx);
const render=()=>{vm.runInContext('drawHome()',ctx);return home.all().filter(n=>n.className.split(' ').includes('region-card'))};
const locked=cards=>cards.map(n=>n.className.split(' ').includes('region-locked'));
assert.deepEqual(locked(render()),[true,true,true]);
vm.runInContext('for(const id of Balance.story.shards)profile.owned[id]=1',ctx);
assert.deepEqual(locked(render()),[false,true,true]);
vm.runInContext('for(const id of Balance.story.mapFragments)profile.owned[id]=1',ctx);
assert.deepEqual(locked(render()),[false,false,true]);
vm.runInContext('profile.owned.astral_core=1',ctx);
assert.deepEqual(locked(render()),[false,false,false]);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'theme.css'),'utf8');
assert(html.includes('0.2.0-alpha.36'));assert(html.indexOf('hud.css')<html.indexOf('theme.css'));assert(html.indexOf('theme.css')<html.indexOf('<main>'));
for(const reference of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g))assert(fs.existsSync(path.join(root,reference[1])),reference[1]);
assert.equal([...css.matchAll(/\{/g)].length,[...css.matchAll(/\}/g)].length);
console.log('PASS: chapter-lock visuals reflect real progression, stylesheet order, asset references and balanced rules');
