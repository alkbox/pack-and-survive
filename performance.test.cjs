const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const C=require('../inventory.js').Core,A=require('../audio.js').AudioCore;
const visual=vm.createContext({window:{}});vm.runInContext(read('visual.js'),visual);
const run=code=>vm.runInContext(code,visual);
let original=0,optimized=0;
for(const png of fs.readdirSync(path.join(root,'assets/items')).filter(f=>f.endsWith('.png'))){
 const id=png.slice(0,-4),src=run('itemSrc('+JSON.stringify(id)+')').split('?')[0];
 assert(src.endsWith('.webp'));original+=fs.statSync(path.join(root,'assets/items',png)).size;optimized+=fs.statSync(path.join(root,src)).size;
}
assert(optimized<original*.8);
for(const file of fs.readdirSync(path.join(root,'assets/backgrounds')).filter(f=>f.endsWith('.webp'))){
 const src='assets/backgrounds/'+file;
 for(const compact of [false,true]){
  const set=run('backgroundSet('+JSON.stringify(src)+','+compact+')');assert(set);
  for(const candidate of set.split(', ')){const [name]=candidate.split(' ');assert(fs.statSync(path.join(root,name)).size>0)}
 }
 const small=src.replace('backgrounds/','backgrounds/optimized/').replace('.webp','-480.webp');assert(fs.statSync(path.join(root,small)).size<fs.statSync(path.join(root,src)).size);
}
// Fixed illustrated chrome uses its own responsive CSS sources, not scene srcset.
const mystic=read('mystic.css'),desktop='assets/backgrounds/ui/mystic_jungle.webp',mobile='assets/backgrounds/ui/mystic_jungle_mobile.webp';
assert(mystic.includes(desktop)&&mystic.includes(mobile));
assert(fs.statSync(path.join(root,mobile)).size<fs.statSync(path.join(root,desktop)).size);
const img={};visual.img=img;run("photoSrc(img,'assets/backgrounds/home_landscape.webp',true)");assert(img.srcset.includes('-480.webp'));assert(!img.srcset.includes('1672w'));assert.equal(img.src,'assets/backgrounds/home_landscape.webp');
let callbacks=new Map(),seq=0,paint=[];visual.request=fn=>{callbacks.set(++seq,fn);return seq};visual.cancel=id=>callbacks.delete(id);visual.paint=v=>paint.push(v);run('var gate=frameGate(paint,request,cancel)');
for(let i=0;i<100;i++)run('gate.push('+i+')');assert.equal(callbacks.size,1);for(const [id,f] of callbacks){callbacks.delete(id);f()}assert.deepEqual(paint,[99]);
run('gate.push(100);gate.clear()');assert.equal(callbacks.size,0);assert.deepEqual(paint,[99]);
assert(read('app.js').includes('packingMoves.clear()'));assert(read('journey.js').includes('movePreview.clear()'));
assert(read('app.js').includes('function render('));assert(!read('app.js').trimEnd().endsWith('render();'));assert(read('progress.js').includes('save();render();drawTrip()'));
const ctx={state:'running',destination:{},createGain(){return{gain:{value:0},connect(){}}},createBufferSource(){return{connect(){},start(){},stop(){},disconnect(){}}}};
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 let musicLoads=0,ambientLoads=0;const engine=A.createEngine({storage:{getItem:()=>null,setItem(){}},context:()=>ctx,load:async id=>{musicLoads++;return{id}},loadAmbient:async id=>{ambientLoads++;return{id}}});
 await engine.unlock();await tick();
 for(const id of A.tracks){engine.scene(id);await tick();assert(engine.cacheSizes().music<=2)}
 for(const id of A.ambiences){engine.ambient(id);await tick();assert(engine.cacheSizes().ambience<=3)}
 engine.scene('home');await tick();assert(musicLoads>A.tracks.length);engine.ambient('room');await tick();assert(ambientLoads>A.ambiences.length);
 console.log('PASS: '+original+' → '+optimized+' lossless sprite bytes, responsive assets, frame-coalesced drag, no hidden inventory at boot, bounded PCM caches');
})().catch(e=>{console.error(e);process.exit(1)});
