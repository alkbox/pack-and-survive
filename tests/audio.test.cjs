const assert=require('node:assert/strict'),fs=require('fs');
const {AudioCore:A}=require('../audio.js');
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 assert.deepEqual(A.normalize({music:false,sound:'bad',musicVolume:200,soundVolume:-15,motion:false}),{music:false,sound:true,musicVolume:100,soundVolume:0,ambient:true,ambientVolume:55,motion:false});
 let raw=null,loads=[],sources=[],osc=[],gains=[],pending;
 const storage={getItem:()=>raw,setItem:(k,v)=>raw=v};
 const ctx={state:'suspended',currentTime:0,destination:{},resume:async()=>{ctx.state='running'},suspend:async()=>{ctx.state='suspended'},createGain(){const g={gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};gains.push(g);return g},createBufferSource(){let s={loop:false,started:false,stopped:false,connect(){},disconnect(){},start(){s.started=true},stop(){s.stopped=true}};sources.push(s);return s},createOscillator(){let o={frequency:{},connect(){},disconnect(){},start(){},stop(){}};osc.push(o);return o}};
 const engine=A.createEngine({storage,context:()=>ctx,load:async id=>{loads.push(id);if(id==='city')return new Promise(r=>pending=r);return {id}}});
 engine.scene('island');assert.equal(loads.length,0);assert(!engine.play('click'));assert(await engine.unlock());await tick();assert.equal(sources[0].buffer.id,'island');assert(sources[0].loop&&sources[0].started);assert.equal(gains[0].gain.value,.35);
 engine.set({musicVolume:55,soundVolume:20});assert.equal(gains[0].gain.value,.55);assert.equal(gains[1].gain.value,.2);assert.equal(sources.length,1);assert(engine.play('find'));assert.equal(osc.length,3);
 engine.set({sound:false});assert(!engine.play('find'));assert.equal(gains[1].gain.value,0);
 engine.scene('city');await tick();assert(sources[0].stopped);engine.scene('caves');await tick();assert.equal(sources.at(-1).buffer.id,'caves');pending({id:'city'});await tick();assert.equal(sources.at(-1).buffer.id,'caves');
 engine.suspend('ad');engine.suspend('hidden');assert(sources.at(-1).stopped);engine.resume('ad');await tick();assert.equal(ctx.state,'suspended');engine.resume('hidden');await tick();assert.equal(ctx.state,'running');assert.equal(sources.at(-1).buffer.id,'caves');assert.equal(loads.filter(x=>x==='caves').length,1);
 engine.set({music:false});assert(sources.at(-1).stopped);engine.set({music:true,musicVolume:0});await tick();assert(sources.at(-1).stopped);engine.set({musicVolume:35});await tick();assert(!sources.at(-1).stopped);
 assert.equal(A.read(storage).sound,false);assert.equal(A.read(storage).musicVolume,35);
 for(const id of A.tracks)assert(fs.statSync(require.resolve('../assets/audio/'+id+'.mp3')).size>50000);
 console.log('PASS: preferences migration/limits, autoplay lock, scene transitions, racing track loads, loop, live volume, sound mute, nested ad/visibility pause, resume, saved settings and assets');
})().catch(e=>{console.error(e);process.exit(1)});
