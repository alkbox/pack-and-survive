const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../inventory.js').Core,G=require('../prep-guide.js').PrepGuide,B=require('../balance.js').Balance;
const size=C.defaultSize,p=(id,x,y,r=0)=>({id,x,y,r}),api={owned:id=>!B.gear[id],charge:id=>C.get(id).charges};
function review(region,bag=[],s=size,a=api){const before=JSON.stringify(bag);const result=G.review(region,bag,s,a);assert.equal(JSON.stringify(bag),before);return result}
for(const r of ['island','city','caves','temple']){
 const a=review(r);assert.equal(a.total,20);assert.equal(a.free,20);assert.equal(a.ready,0);assert(a.largeFit);assert.equal(a.groups[0].state,'stock');assert.equal(a.groups[0].selected.id,'water');
 assert.equal(a.groups[1].state,'stock');assert(a.groups.every(g=>g.choices.every(c=>C.get(c.id)&&!C.get(c.id).loot)));
}
const fullApi={owned:()=>true,charge:id=>C.get(id).charges};
const bag=[p('water',0,0),p('bandage',1,0),p('torch',2,0),p('grappling_hook',3,0)];
const a=review('temple',bag,size,fullApi);assert.equal(a.ready,4);assert.equal(a.free,13);assert(a.groups.every(g=>g.state==='packed'));
const b=review('temple',bag,size,{...fullApi,charge:id=>id==='water'?0:C.get(id).charges});assert.equal(b.ready,3);assert.equal(b.groups[0].selected.id,'thermos');assert.equal(b.groups[0].state,'stock');
const c=review('temple',bag,size,{owned:id=>id!=='grappling_hook'&&id!=='rope',charge:id=>C.get(id).charges});assert.equal(c.groups[3].state,'unavailable');
const d=review('island',[],size,{owned:()=>false,charge:()=>0});assert(d.groups.every(g=>g.state==='unavailable'));
const full=[p('med',0,0),p('camera',2,0),p('shovel',0,2,1),p('rope',0,3,1),p('umbrella',0,4,1),p('compass',3,3),p('battery',3,4)];
let placed=[];for(const item of full){assert(C.valid(placed,item,size));placed=C.put(placed,item,size)}const filled=review('caves',placed,size,fullApi);assert.equal(filled.free,0);assert.equal(filled.largeFit,false);assert.equal(filled.groups[0].state,'tight');assert.equal(filled.groups[1].state,'packed');
const fragmented=[p('shovel',1,0),p('compass',1,4),p('rope',3,0),p('battery',3,3),p('bandage',3,4)];
assert.equal(review('caves',fragmented,size,fullApi).largeFit,false);assert.equal(review('caves',fragmented,size,fullApi).free,10);
// Area reserve and 2x2 geometry are evaluated independently across all bag sizes.
for(const s of B.bags){
 const r=review('city',[p('water',0,0,1)],s,fullApi);assert.equal(r.free,s.w*s.h-2);assert(r.largeFit);
}
class El{constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.dataset={};this.textContent='';this.className=''}append(e){this.children.push(e)}replaceChildren(){this.children=[]}all(){return [this,...this.children.flatMap(e=>e.all())]}querySelector(q){return this.all().find(e=>q==='summary'?e.tagName==='summary':e.className===q.slice(1))}}
const doc={createElement:t=>new El(t,doc)},panel=new El('details',doc);panel.open=true;panel.append(new El('summary',doc));const body=new El('div',doc);body.className='prep-guide-body';panel.append(body);
let chosen=null;G.render(panel,review('temple'),{image:id=>'assets/items/'+id+'.webp',select:id=>chosen=id});
assert(panel.open);assert.equal(panel.all().filter(e=>e.tagName==='article').length,4);const action=panel.all().find(e=>e.textContent==='Выбрать: Вода');assert(action);action.onclick();assert.equal(chosen,'water');
for(const image of panel.all().filter(e=>e.tagName==='img'))assert(fs.existsSync(path.resolve(__dirname,'..',image.src)),image.src);
G.render(panel,a,{image:id=>'assets/items/'+id+'.webp',select:id=>chosen=id});assert(panel.open);assert.equal(panel.all().filter(e=>e.tagName==='button').length,0);
const {I18n}=require('../localization.js');for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+f);
for(const [lang] of I18n.languages.slice(1))for(const t of ['Памятка экспедиции','В чемодане: 3/4','Свободно: 6/20','✓ В чемодане · Фонарик','Выбрать: Вода','Нет свободного блока 2×2.','Оставь место для находок.','Есть место для находок.','Нужно освободить место','Нет доступного снаряжения','Советы необязательны. Выбирай снаряжение под свой маршрут.',...Object.values(G.plans).flatMap(p=>[p.tip,...p.groups.map(g=>g.label)])])assert(!/[А-Яа-яЁё]/.test(I18n.translate(t,lang)),lang+' '+t);
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');assert(html.indexOf('prep-guide.js')<html.indexOf('app.js'));assert(html.includes('<details id="prep-guide"'));
console.log('PASS: all regions and bag sizes, real charges, alternatives, unavailable items, fragmented/full bag, no mutation or automatic placement, UI and 8 locales');
