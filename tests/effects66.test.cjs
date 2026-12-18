const assert=require('node:assert/strict'),fs=require('node:fs');
const {create}=require('../celebration');
class El{
 constructor(tag){this.tag=tag;this.children=[];this.className='';this.attrs={};this.isConnected=true;this.style={values:{},setProperty:(k,v)=>this.style.values[k]=v};this.classList={add:(...c)=>this.className+=' '+c.join(' '),remove:c=>this.className=this.className.split(' ').filter(x=>x!==c).join(' ')}}
 append(e){e.parent=this;this.children.push(e)}setAttribute(k,v){this.attrs[k]=v}remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)}
 querySelectorAll(t){return this.children.flatMap(e=>[...(e.tag===t?[e]:[]),...e.querySelectorAll(t)])}
}
const timers=new Map();let seq=0,motion=true;const api=create({document:{createElement:t=>new El(t),body:new El('body')},motion:()=>motion,requestFrame:()=>++seq,cancelFrame(){},setTimeout:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},clearTimeout:id=>timers.delete(id)});
const seen=new Set(),counts={common:0,uncommon:4,rare:6,epic:8,legendary:12,story:12};
for(const [tier,count] of Object.entries(counts)){
 const stage=new El('div');assert(api.find(stage,tier,tier,seen));const burst=stage.children[0];
 assert.equal(burst?.children.length||0,count);if(burst){assert.equal(burst.attrs['aria-hidden'],'true');assert(burst.children.every(e=>e.style.values['--spark-x'].endsWith('px')))}
 assert.equal(api.find(stage,tier,tier,seen),false);assert.equal(stage.children.length,count?1:0);
}
for(const {fn,ms} of timers.values())if(ms===1400)fn();
const meter=new El('div');assert.equal(api.meter(meter,0),null);assert.equal(api.meter(meter,NaN),null);
const loss=api.meter(meter,-4),gain=api.meter(meter,7);assert.equal(loss.textContent,'−4');assert.equal(gain.textContent,'+7');assert.equal(gain.attrs['aria-hidden'],'true');
for(const {fn,ms} of timers.values())if(ms===1000)fn();assert.equal(meter.children.length,0);
function receipt(tone,qualified,fresh){
 const parent=new El('section'),row=new El('div');parent.append(row);row.append(new El('strong'));row.append(new El('strong'));
 api.receipt(parent,row,{coins:100,xp:20,qualified},{fresh,tone,itemSrc:id=>id,nameOf:id=>id});
 return {parent,row,burst:row.children.find(e=>e.className.includes('burst-receipt')),skip:parent.children.find(e=>e.className==='celebration-skip')};
}
let success=receipt('success',true,true);assert.equal(success.burst.children.length,10);success.skip.onclick();assert.equal(success.burst.isConnected,false);assert.equal(success.row.children[0].textContent,'+100');
assert(!receipt('retreat',false,true).burst);assert(!receipt('failed',false,true).burst);assert(!receipt('warning',true,true).burst);assert(!receipt('success',true,false).burst);
motion=false;const disabled=new El('div');assert.equal(api.find(disabled,'disabled','story',seen),false);assert.equal(disabled.children.length,0);assert.equal(api.meter(disabled,10),null);assert(!receipt('success',true,true).burst);
const css=fs.readFileSync(require.resolve('../celebration.css'),'utf8'),js=fs.readFileSync(require.resolve('../journey.js'),'utf8');
assert(css.includes('prefers-reduced-motion:reduce'));assert(css.includes('pointer-events:none'));assert(!css.includes('reward-spark-flight infinite'));assert(js.includes('tone:vm.tone'));assert(js.includes("update(()=>{GameAudio.play(old?'place':'packed')"));
console.log('PASS: bounded rarity effects, once-only playback, signed resource deltas, successful receipts only, skip cleanup, reduced-motion and committed action sounds');
