const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../celebration.js'),Balance=require('../balance.js').Balance;
const story=Balance.story;
const [a,b,c]=story.shards;
assert.deepEqual(A.storyChanges([],[],story),[]);
assert.deepEqual(A.storyChanges([a],[a,b],story),[{id:'city',parts:story.shards,added:[b],owned:[a,b]}]);
assert.deepEqual(A.storyChanges([a,b],[a,b,c],story)[0].owned,story.shards);
assert.equal(A.storyChanges([],['astral_core','star_navigator'],story).length,2);
assert.equal(A.storyChanges([],story.mapFragments,story)[0].id,'caves');
class El{
 constructor(tag){this.tag=tag;this.children=[];this.className='';this.textContent='';this.isConnected=true;this.style={setProperty:()=>{}};this.classList={add:(...c)=>this.className+=' '+c.join(' '),remove:c=>this.className=this.className.split(' ').filter(x=>x!==c).join(' ')}}
 append(e){this.children.push(e)}setAttribute(k,v){this[k]=v}remove(){this.isConnected=false}querySelectorAll(t){return this.children.flatMap(e=>[...(e.tag===t?[e]:[]),...e.querySelectorAll(t)])}
}
const body=new El('body');let enabled=true,raf,timer,frameId=0;const api=A.create({document:{createElement:t=>new El(t),body},motion:()=>enabled,requestFrame:fn=>{raf=fn;return ++frameId},cancelFrame:()=>{},setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{}});
let seen=new Set(),stage=new El('div');assert(api.find(stage,'find','legendary',seen));assert(stage.className.includes('celebration-sparkles'));assert(!api.find(stage,'find','legendary',seen));enabled=false;assert(!api.find(stage,'new','epic',seen));assert(seen.has('new'));
const parent=new El('div'),row=new El('div');parent.append(row);const coins=new El('strong'),xp=new El('strong');row.append(coins);row.append(xp);
const reward={coins:135,xp:40,unlocked:'city',storyProgress:A.storyChanges([a,b],[a,b,c],story)};
const opts={fresh:true,itemSrc:id=>'assets/items/'+id+'.webp',nameOf:id=>id};
enabled=true;api.receipt(parent,row,reward,opts);assert.equal(coins.textContent,'+0');assert.equal(coins['aria-label'],'+135');assert(parent.className.includes('celebration-receipt-live'));
raf(0);raf(400);assert(Number(coins.textContent)>0);assert(Number(coins.textContent)<135);
const skip=parent.children.find(e=>e.className==='celebration-skip');assert(skip);skip.onclick();assert.equal(coins.textContent,'+135');assert.equal(xp.textContent,'+40');assert(skip.hidden);assert(!parent.className.includes('celebration-receipt-live'));
const staticParent=new El('section'),r=new El('div');coins.textContent='+135';r.append(coins);api.receipt(staticParent,r,reward,{...opts,fresh:false});assert(!staticParent.className.includes('celebration-receipt-live'));assert.equal(coins.textContent,'+135');
assert(staticParent.querySelectorAll('img').some(e=>e.src.includes('lost_city.webp')));
enabled=false;api.receipt(new El('section'),r,reward,opts);assert.equal(coins.textContent,'+135');
api.purchase('Улучшение куплено');assert.equal(body.children[0].role,'status');api.purchase('Чемодан куплен');assert(!body.children[0].isConnected);timer();assert(!body.children[1].isConnected);
for(const f of ['celebration.css','celebration.js'])assert(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').includes(f));
console.log('PASS: story fragment changes, new/old settlement visuals, once-only find, live counters, skip, reduced motion and purchase confirmations');
