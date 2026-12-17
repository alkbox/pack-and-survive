const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {AudioCore:A}=require('../audio.js'),{JourneyView:J}=require('../journey-view.js');
const root=path.resolve(__dirname,'..'),tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 const loads=[],sources=[],gains=[];let raw=null,finishRain;
 const storage={getItem:()=>raw,setItem:(k,v)=>raw=v};
 const ctx={state:'suspended',currentTime:0,destination:{},resume:async()=>{ctx.state='running'},suspend:async()=>{ctx.state='suspended'},
 createGain(){const g={gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};gains.push(g);return g},
 createBufferSource(){let s={loop:false,connect(g){this.target=g},disconnect(){},start(){this.started=true},stop(){this.stopped=true}};sources.push(s);return s},
 createOscillator(){return {frequency:{},connect(){},disconnect(){},start(){},stop(){}}}};
 const audio=A.createEngine({storage,context:()=>ctx,load:async id=>({id:'music:'+id}),loadAmbient:async id=>{loads.push(id);if(id==='rain')return new Promise(r=>finishRain=r);return {id}}});
 audio.ambient('coast');assert.equal(loads.length,0);await audio.unlock();await tick();
 const active=()=>sources.filter(s=>s.started&&!s.stopped);
 assert.deepEqual(active().map(s=>s.buffer.id),['music:home','coast']);
 assert.equal(gains[2].gain.value,.55);
 audio.ambient('coast');await tick();assert.equal(loads.length,1);
 audio.ambient('rain');await tick();audio.ambient('cave');await tick();finishRain({id:'rain'});await tick();
 assert.deepEqual(active().map(s=>s.buffer.id),['music:home','cave']);
 audio.set({ambientVolume:15,music:false,sound:false});await tick();assert.equal(gains[2].gain.value,.15);assert.deepEqual(active().map(s=>s.buffer.id),['cave']);
 audio.suspend('ad');audio.suspend('hidden');assert.equal(active().length,0);audio.resume('ad');await tick();assert.equal(active().length,0);audio.resume('hidden');await tick();assert.deepEqual(active().map(s=>s.buffer.id),['cave']);
 assert.equal(loads.filter(id=>id==='cave').length,1);
 audio.set({ambient:false});await tick();assert.equal(active().length,0);audio.set({ambient:true,ambientVolume:0});await tick();assert.equal(active().length,0);audio.set({ambientVolume:25});await tick();assert.equal(active().length,1);
 assert.equal(A.read(storage).ambientVolume,25);assert.equal(A.read(storage).sound,false);
 const expected=['coast','jungle','rain','ruins','ruins','coast','ruins','cave','camp','camp','jungle','ruins','cave','ruins'];
 expected.forEach((v,i)=>assert.equal(J.ambience('I'+String(i+1).padStart(2,'0'),'island',false),v));
 for(const [region,kind] of [['city','ruins'],['caves','cave'],['temple','temple']])assert.equal(J.ambience('A01',region,false),kind);
 assert.equal(J.ambience('A01','temple',true),'room');
 for(const id of A.ambiences)assert(fs.statSync(path.join(root,'assets/audio/ambience',id+'.mp3')).size>50000);
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');for(const id of ['setting-ambient','setting-ambientVolume','value-ambientVolume'])assert(html.includes('id="'+id+'"'));
 console.log('PASS: independent ambience channel, all node mappings, loops, stale loads, cache, nested pauses, zero volume, persistence and files');
})().catch(e=>{console.error(e);process.exit(1)});
