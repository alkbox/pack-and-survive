const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {MobileUI}=require('../mobile.js');
class El{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.targets={};this.className='';this.classList={toggle:(key,flag)=>{this[key]=flag}}}
 append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
 setAttribute(k,v){this.attrs[k]=v}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
 querySelector(selector){return selector==='.mobile-quickbar'?this.children.find(e=>e.className===selector.slice(1)):this.targets[selector]}
 scrollIntoView(options){this.scroll=options}
 click(){this.clicked=true;this.onclick?.()}
}
global.document={createElement:tag=>new El(tag)};
global.window={matchMedia:()=>({matches:true})};
const prep=new El('div');
for(const selector of ['#prep-packing-toolbar','#stock','#depart'])prep.targets[selector]=new El('div');
assert.equal(MobileUI.isTouch('touch'),true);assert.equal(MobileUI.isTouch('pen'),true);assert.equal(MobileUI.isTouch('mouse'),false);
MobileUI.prep(prep);MobileUI.prep(prep);
assert.equal(prep.children.length,1);const actions=prep.children[0].children;
assert.equal(actions.length,3);actions[0].click();actions[1].click();actions[2].click();
assert.equal(prep.targets['#prep-packing-toolbar'].scroll.block,'start');
assert.equal(prep.targets['#stock'].scroll.block,'start');assert(prep.targets['#depart'].clicked);
const trip=new El('section');
for(const selector of ['.exp-bag','.exp-supplies','.exp-supplies button'])trip.targets[selector]=new El('div');
MobileUI.trip(trip,false,'12/20');let nav=trip.children[0];assert.equal(nav.children.length,3);assert.equal(nav.children[1].children[1].textContent,'Чемодан 12/20');nav.children[1].click();nav.children[2].click();assert(trip.targets['.exp-bag'].scroll);assert(trip.targets['.exp-supplies'].scroll);
delete trip.targets['.exp-supplies button'];MobileUI.trip(trip,false,'13/20');assert.equal(trip.children.length,1);assert.equal(trip.children[0].children.length,2);
MobileUI.trip(trip,true,'13/20');assert.equal(trip.children.length,0);assert.equal(trip['has-mobile-quickbar'],false);
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
assert(read('index.html').indexOf('mobile.js')<read('index.html').indexOf('app.js'));
assert(read('index.html').includes('viewport-fit=cover'));
assert(read('app.js').includes('if(!nativeTap)start(ev,i.id)'));
assert(read('mobile.css').includes('touch-action:pan-y'));
assert(read('visual.js').includes('dataset.previewKey===key'));
for(const icon of ['bag.png','shop.png','journal.png','hud/energy.webp'])assert(fs.existsSync(path.resolve(__dirname,'../assets/ui',icon)));
console.log('PASS: touch selection, quick actions, conditional supplies, ending cleanup, safe-area styles, shared preview cache and icons');
