const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {MobileUI}=require('../mobile');
let observations=[],disconnections=0,hudHeight=49.1,barHeight=62.3;
const style=()=>({values:{},setProperty(k,v){this.values[k]=v},removeProperty(k){delete this.values[k]}});
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.targets={};this.style=style();this.classList={toggle:(k,v)=>this[k]=v}}
 append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
 setAttribute(){}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
 querySelector(s){return s==='.mobile-quickbar'?this.children.find(e=>e.className==='mobile-quickbar'):this.targets[s]}
 getBoundingClientRect(){return{height:this.className==='mobile-quickbar'?barHeight:hudHeight}}
 scrollIntoView(options){this.scroll=options}
}
const trip=new Element('section');
for(const selector of ['.exp-main','.exp-meters','.exp-bag','.exp-supplies','.exp-supplies button'])trip.targets[selector]=new Element('div');
global.document={createElement:t=>new Element(t),querySelector:()=>trip.querySelector('.mobile-quickbar'),documentElement:{style:style()}};
global.window={matchMedia:()=>({matches:true})};
global.ResizeObserver=class{constructor(cb){this.cb=cb}observe(e){observations.push(e)}disconnect(){disconnections++}};
MobileUI.trip(trip,false,'12/20');let nav=trip.querySelector('.mobile-quickbar');
assert.equal(trip.style.values['--mobile-hud-height'],'50px');assert.equal(trip.style.values['--quickbar-height'],'63px');
assert(observations.includes(nav));assert(observations.includes(trip.targets['.exp-meters']));
nav.children[0].onclick();assert.equal(trip.targets['.exp-main'].scroll.block,'start');assert(!trip.scroll);
nav.children[1].onclick();nav.children[2].onclick();assert(trip.targets['.exp-bag'].scroll);assert(trip.targets['.exp-supplies'].scroll);
hudHeight=76;barHeight=83;MobileUI.syncBar(trip,nav);assert.equal(trip.style.values['--mobile-hud-height'],'76px');assert.equal(document.documentElement.style.values['--quickbar-height'],'83px');
MobileUI.trip(trip,true,'12/20');assert.equal(disconnections,1);assert(!trip.querySelector('.mobile-quickbar'));assert.equal(trip.style.values['--mobile-hud-height'],undefined);assert.equal(document.documentElement.style.values['--quickbar-height'],'0px');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),css=read('mobile-polish.css'),html=read('index.html');
assert(css.includes(MobileUI.compactQuery));assert(css.includes('position:sticky;top:env(safe-area-inset-top,0px)'));assert(css.includes('var(--mobile-hud-height,0px)'));assert(css.includes('var(--quickbar-height,0px)'));assert(css.includes('min-height:48px'));assert(css.includes('(max-width: 820px) and (min-height: 501px)'));assert(html.indexOf('mobile-polish.css')>html.indexOf('localization.css'));
assert(!/\.board\s*\{|\.suitcase-frame|\.piece\s*\{/.test(css));
console.log('PASS: direct route jumps, HUD resizing, bottom-bar sizing, ending cleanup, safe-area offsets, mobile-only styling and unchanged bag geometry');
