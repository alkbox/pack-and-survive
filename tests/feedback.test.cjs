const assert=require('node:assert/strict'),fs=require('node:fs');
const {FeedbackCore:F}=require('../feedback.js');
const {Exp}=require('../expedition.js'),{Core}=require('../inventory.js');
const before={hp:97,energy:92,bag:[{id:'water',charges:1},{id:'torch',charges:2},{id:'repair_kit',charges:1}]};
const snapshot=F.capture(before);before.energy=100;before.bag[1].charges=4;before.bag=before.bag.filter(p=>p.id!=='water');
assert.deepEqual(F.changes(snapshot,F.capture(before)),[{kind:'energy',id:'energy',delta:8},{kind:'charge',id:'water',delta:-1},{kind:'charge',id:'torch',delta:2}]);
assert.deepEqual(F.changes(F.capture(before),F.capture(before)),[]);
assert.deepEqual(F.changes(F.capture(before),F.capture({...before,bag:[...before.bag,{id:'knife',charges:3}]})),[]);
const s=Exp.start([{id:'water',x:0,y:0,r:0}],Core,12345);
s.energy=95;const a=F.capture(s);assert(Exp.use(s,'water'));assert.deepEqual(F.changes(a,F.capture(s)),[{kind:'energy',id:'energy',delta:5},{kind:'charge',id:'water',delta:-1}]);
assert.equal(F.signed(-4),'−4');assert.equal(F.signed(4),'+4');
for(const [id,sound] of [['water','drink'],['thermos','drink'],['battery','repair'],['repair_kit','repair'],['provisions','eat'],['med','heal']])assert.equal(F.supplySound(id),sound);
class El{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.removed=false;this.className='';this.classList={add:c=>this.className=c,remove:()=>this.className=''}}
 append(e){this.children.push(e)}setAttribute(k,v){this.attrs[k]=v}remove(){this.removed=true}
}
const body=new El('body'),timers=new Map();let seq=0;
const api=F.create({document:{body,createElement:t=>new El(t)},setTimeout:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},clearTimeout:id=>timers.delete(id),itemSrc:id=>'items/'+id,nameOf:id=>id});
let toast=api.report(a,s,{title:'Вода',icon:'water.png'});assert.equal(toast.attrs.role,'status');assert(toast.className.includes('positive'));assert.equal(toast.children[1].children[1].children.length,2);
assert.equal(api.report(F.capture(s),s,{title:'No change'}),null);
let next=api.show({title:'Находка в чемодане'});assert(toast.removed);assert(!next.removed);assert.equal(timers.size,1);
timers.values().next().value.fn();assert(next.removed);assert.equal(timers.size,0);
const board=new El('div');api.reject(board);api.reject(board);assert.equal(timers.size,1);timers.values().next().value.fn();assert.equal(board.className,'');
const css=fs.readFileSync(require.resolve('../feedback.css'),'utf8'),js=fs.readFileSync(require.resolve('../journey.js'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8'),audio=fs.readFileSync(require.resolve('../audio.js'),'utf8');
assert(css.includes('prefers-reduced-motion'));assert(css.includes('pointer-events:none'));assert(html.indexOf('feedback.js')<html.indexOf('app.js'));assert(js.includes('GameFeedback.report(before,s'));assert(js.includes("GameAudio.play(old?'place':'packed')"));
for(const name of ['drink','eat','repair','packed','discard'])assert(audio.includes(name+':[['));
console.log('PASS: actual resource and tool deltas, capped restoration, no fake recharge on new gear, distinct effects, nonblocking feedback, timer cleanup, accessible status');
