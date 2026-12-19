const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {Exp}=require('../expedition'),{Core:C}=require('../inventory'),{JourneyView:V}=require('../journey-view'),{I18n}=require('../localization');
for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+f);
const src=fs.readFileSync(require.resolve('../journey.js'),'utf8'),css=fs.readFileSync(require.resolve('../release-polish.css'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
assert(html.includes('release-polish.css?v=020a72polish'));assert(html.indexOf('release-polish.css')<html.indexOf('mobile-polish.css'));
assert.equal([...css.matchAll(/\{/g)].length,[...css.matchAll(/\}/g)].length);
assert(css.includes('prefers-reduced-motion:reduce')&&css.includes('.reduce-game-motion'));
assert(css.includes('last-child:nth-child(odd)')&&css.includes('grid-column:1/-1'));
assert(!/animation:[^;{}]*infinite/.test(css));
assert(css.includes('focus-visible'));
let n=0;
for(const [node,[,,choices]] of Object.entries(Exp.nodes)){
 const s=Exp.start([],C,7);s.node=node;s.region=node.startsWith('C')?'city':node.startsWith('V')?'caves':node.startsWith('T')?'temple':'island';
 for(let i=0;i<choices.length;i++){
  if(!Exp.routeVisible(s,i))continue;
  const tool=choices[i][4];if(!tool)continue;
  const def=C.get(tool);s.bag=[{id:tool,charges:def.charges===null?null:2,x:0,y:0,r:0}];const before=JSON.stringify(s),r=V.route(s,i,Exp);
  assert.equal(JSON.stringify(s),before);assert.equal(r.charges,def.charges===null?null:2);
  assert.equal(r.energy,Exp.choiceCost(s,i));assert.equal(r.damage,Exp.choiceDamage(s,i));n++;
 }
}
assert(n>15);
class El{constructor(tag,t){this.tag=tag;this.textContent=t;this.children=[];this.style={};this.dataset={};this.attrs={};this.className=''}append(e){this.children.push(e)}setAttribute(k,v){this.attrs[k]=v}all(){return [this,...this.children.flatMap(e=>e.all())]}}
const root=new El('div',''),s=Exp.start([{id:'knife',x:0,y:0,r:0}],C,1);s.node='I02';s.bag[0].charges=3;
const add=(tag,t,parent)=>{const e=new El(tag,t);parent?.append(e);return e},ctx=vm.createContext({C,s,add,root,btn:(t,fn,parent,disabled)=>{const el=add('button',t,parent);el.disabled=disabled;el.onclick=fn;return el},picture:(parent,src,alt,cls)=>{const el=add('img','',parent);el.className=cls;el.src=src;return el},itemSrc:id=>'assets/items/'+id+'.webp',document:{createTextNode:t=>new El('#text',t)}});
const start=src.indexOf(' function drawRoute('),end=src.indexOf('\n }\n }\n const controls',start);
assert(start>0&&end>start);
vm.runInContext(src.slice(start,end)+'\n }',ctx);
ctx.route=V.route(s,0,Exp);vm.runInContext('drawRoute(route,root)',ctx);
let button=root.children[0];assert.equal(button.dataset.routeKind,'normal');assert.equal(button.dataset.routeRisk,ctx.route.damage>0?'damage':'safe');assert(button.all().some(e=>e.className==='exp-route-charge'&&e.textContent==='3'));assert(button.all().some(e=>e.className==='exp-route-requirement'&&e.textContent.includes('−1 заряд')));
assert(button.attrs['aria-label'].includes('−1 заряд'));
s.bag[0].charges=0;ctx.route=V.route(s,0,Exp);vm.runInContext('drawRoute(route,root)',ctx);
button=root.children[1];assert(button.disabled);assert(!button.all().some(e=>e.className==='exp-route-charge'));assert(!button.attrs['aria-label'].includes('−1 заряд'));
for(const [lang] of I18n.languages.slice(1))assert.doesNotMatch(I18n.translate('Нож · −1 заряд',lang),/[А-Яа-яЁё]/,lang);
// The same scene's route reveal is not repeated on a redraw.
const a=src.indexOf('  for(const route of ready)drawRoute(route,grid);'),b=src.indexOf('\n }\n if(locked.length)',a);let pulses=0;
const anim=vm.createContext({s:{id:'trip-72'},sceneKey:'A',ready:[],grid:{},drawRoute(){},presented:new Set(),GameFeel:{pulse(){pulses++}}});
vm.runInContext('{'+src.slice(a,b)+'}',anim);vm.runInContext('{'+src.slice(a,b)+'}',anim);assert.equal(pulses,1);
anim.sceneKey='B';vm.runInContext('{'+src.slice(a,b)+'}',anim);assert.equal(pulses,2);
assert(src.includes('if(firstSettlement)GameFeel.pulse?.(card,\'release-finale-reveal\')'));
console.log('PASS: '+n+' route tool cases, actual card charge badges/blocked actions, reduced motion, odd grid, single reveal on same scene and new scene');
