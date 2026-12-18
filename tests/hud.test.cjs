const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../journey.js'),'utf8');
const block=source.slice(source.indexOf("if(!s.ending){const meters=add('div','')"),source.indexOf('const layout='));
assert(block.includes('hud-meter-fill'));
const nodes=[];
function node(tag,text,parent){const n={tag,textContent:text,className:'',children:[],attrs:{},style:{values:{},setProperty(k,v){this.values[k]=v}},setAttribute(k,v){this.attrs[k]=v}};parent?.children.push(n);nodes.push(n);return n}
const pulse=[],deltas=[];
const ctx=vm.createContext({lastHud:null,s:null,add:node,picture:(p,src,alt,cls)=>{const n=node('img','',p);n.src=src;n.alt=alt;n.className=cls;return n},Balance:{survival:{warning:20}},GameFeel:{pulse:(e,c)=>pulse.push(c)},GameCelebration:{meter:(e,d)=>deltas.push(d)}});
function render(s){nodes.length=0;pulse.length=0;deltas.length=0;ctx.s=s;vm.runInContext('{'+block+'}',ctx);return nodes.filter(n=>n.attrs.role==='progressbar')}
let bars=render({id:'a',hp:100,energy:100});assert.equal(bars.length,2);assert.equal(bars[0].attrs['aria-valuenow'],'100');assert.equal(pulse.length,0);
bars=render({id:'a',hp:96,energy:90});assert.equal(bars[0].attrs['aria-valuenow'],'96');assert.equal(bars[1].attrs['aria-valuenow'],'90');assert.equal(bars[0].children[0].style.values['--hud-value'],'0.96');assert.equal(bars[0].children[0].style.values['--hud-from'],'1');assert.deepEqual(pulse,['hud-meter-changing','hud-meter-loss','hud-meter-changing','hud-meter-loss']);assert.deepEqual(deltas,[-4,-10]);
render({id:'a',hp:100,energy:90});assert.deepEqual(pulse,['hud-meter-changing','hud-meter-gain']);assert.deepEqual(deltas,[4]);
render({id:'a',hp:100,energy:90});assert.equal(pulse.length,0);assert.deepEqual(deltas,[]);
render({id:'b',hp:15,energy:0});assert.equal(pulse.length,0);assert.equal(nodes.filter(n=>n.className.includes('exp-meter-critical')).length,2);
for(const id of ['heart','energy','coins','chest','lock','trophy']){
 const b=fs.readFileSync(path.join(__dirname,'../assets/ui/hud',id+'.webp'));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert(b.length<100000);
}
assert(fs.readFileSync(require.resolve('../index.html'),'utf8').includes('hud.css?v=020a25hud'));
console.log('PASS: true resource values, cost icons, damage/recovery animation, unchanged redraws, new trips, critical warning, all six WebP sprites');
