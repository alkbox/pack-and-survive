(function(root){
'use strict';
const defaults={music:true,sound:true,musicVolume:35,soundVolume:65,motion:true};
const key='alkor.pack.settings.v1',tracks=['home','island','city','caves','temple'];
function normalize(raw){const o=raw&&typeof raw==='object'?raw:{};return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,typeof v==='boolean'?(typeof o[k]==='boolean'?o[k]:v):Number.isFinite(o[k])?Math.round(Math.max(0,Math.min(100,o[k]))):v]))}
function read(storage){try{return normalize(JSON.parse(storage.getItem(key)))}catch(_){return normalize(null)}}
function createEngine(env){
 let prefs=read(env.storage),ctx=null,musicGain=null,sfxGain=null,source=null,scene='home',activeScene=null,epoch=0,unlocked=false,paused=new Set(),cache=new Map();
 function stop(){epoch++;if(source){try{source.stop();source.disconnect()}catch(_){}source=null}activeScene=null}
 function levels(){if(!ctx)return;musicGain.gain.value=prefs.music?prefs.musicVolume/100:0;sfxGain.gain.value=prefs.sound?prefs.soundVolume/100:0}
 function allowed(){return unlocked&&!paused.size&&prefs.music&&prefs.musicVolume>0&&ctx?.state==='running'}
 async function sync(){
  if(!allowed()){stop();return}
  if(activeScene===scene)return;
  stop();const token=epoch,target=scene;activeScene=scene;
  try{
   if(!cache.has(target))cache.set(target,env.load(target,ctx).catch(e=>{cache.delete(target);throw e}));
   const buffer=await cache.get(target);
   if(token!==epoch||!allowed()||scene!==target)return;
   source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(musicGain);source.start();
  }catch(_){if(token===epoch)activeScene=null}
 }
 async function unlock(){
  if(paused.size)return false;
  try{
   if(!ctx){ctx=env.context();musicGain=ctx.createGain();sfxGain=ctx.createGain();musicGain.connect(ctx.destination);sfxGain.connect(ctx.destination);levels()}
   if(ctx.state!=='running')await ctx.resume();
   unlocked=ctx.state==='running';if(unlocked)void sync();return unlocked;
  }catch(_){return false}
 }
 function set(patch){prefs=normalize({...prefs,...patch});try{env.storage.setItem(key,JSON.stringify(prefs))}catch(_){}levels();void sync();return {...prefs}}
 function setScene(id){if(!tracks.includes(id)||id===scene)return;scene=id;void sync()}
 function suspend(reason){paused.add(reason);stop();if(ctx?.state==='running')try{Promise.resolve(ctx.suspend()).catch(()=>{})}catch(_){}}
 function resume(reason){paused.delete(reason);if(!paused.size&&unlocked)void unlock()}
 const fx={
  click:[[420,.045,.045,'sine',0]],
  select:[[330,.07,.07,'triangle',0]],
  place:[[170,.08,.19,'triangle',0],[390,.05,.06,'sine',.018]],
  rotate:[[290,.045,.10,'triangle',0],[430,.065,.09,'triangle',.04]],
  error:[[150,.11,.14,'triangle',0],[115,.13,.09,'sine',.05]],
  find:[[523,.24,.14,'sine',0],[659,.28,.12,'triangle',.095],[784,.36,.15,'sine',.19]],
  rare:[[392,.27,.11,'triangle',0],[587,.3,.11,'sine',.1],[784,.38,.14,'triangle',.2],[1047,.48,.12,'sine',.33]],
  reward:[[523,.17,.13,'triangle',0],[659,.2,.11,'sine',.11],[784,.24,.13,'sine',.21],[1047,.4,.10,'triangle',.32]],
  purchase:[[900,.07,.12,'sine',0],[1200,.12,.08,'sine',.07]],
  heal:[[330,.17,.10,'sine',0],[494,.22,.11,'sine',.08]],
  travel:[[196,.13,.06,'triangle',0],[294,.19,.08,'sine',.08]],
  puzzle:[[480,.08,.08,'triangle',0]],
  hazard:[[140,.16,.12,'triangle',0],[90,.25,.075,'sine',.04]],
  weather:[[190,.24,.055,'sine',0],[128,.35,.04,'triangle',.10]],
 };
 function play(name){if(!unlocked||paused.size||!prefs.sound||!prefs.soundVolume||ctx?.state!=='running'||!fx[name])return false;
  try{for(const [f,d,a,type,delay] of fx[name]){const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay+.007;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(sfxGain);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+d+.02)}return true}catch(_){return false}
 }
 return {settings:()=>({...prefs}),set,unlock,scene:setScene,suspend,resume,play,active:()=>activeScene}
}
root.AudioCore={defaults,normalize,read,createEngine,tracks};
if(typeof window==='undefined'||typeof document==='undefined')return;
let storage;try{storage=window.localStorage}catch(_){storage={getItem:()=>null,setItem:()=>{}}}
const audio=createEngine({storage,context:()=>new (window.AudioContext||window.webkitAudioContext)(),load:async(name,ctx)=>{const res=await fetch('assets/audio/'+name+'.mp3?v=020a17feel');if(!res.ok)throw Error('audio');return ctx.decodeAudioData(await res.arrayBuffer())}});
root.GameAudio=audio;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let lastScreen='',lastEvent='';
function motion(){return audio.settings().motion&&!reduced.matches}
function applyMotion(){document.documentElement.classList.toggle('reduce-game-motion',!motion())}
root.GameFeel={
 screen(el,id){if(lastScreen===id)return;lastScreen=id;if(motion()&&el?.animate)el.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'});},
 event(id,sound,el,style){if(lastEvent===id)return;lastEvent=id;audio.play(sound);if(motion()&&el&&style)el.classList.add(style)},
 money(delta){audio.play(delta>0?'reward':'purchase');if(motion())requestAnimationFrame(()=>{const el=document.querySelector('#home:not([hidden]) .home-stats');if(el?.animate)el.animate([{filter:'brightness(1)'},{filter:'brightness(1.45)'},{filter:'brightness(1)'}],{duration:480,easing:'ease-out'});if(delta>0&&el){const target=el.querySelector('.home-stat');if(target){const burst=document.createElement('span');burst.className='coin-burst';burst.setAttribute('aria-hidden','true');for(let i=0;i<5;i++){const coin=document.createElement('img');coin.src='assets/ui/hud/coins.webp';coin.alt='';coin.style.setProperty('--coin-x',((i-2)*18)+'px');coin.style.setProperty('--coin-delay',(i*40)+'ms');burst.append(coin)}target.append(burst);setTimeout(()=>burst.remove(),850)}}})},
 pulse(el,style){if(motion()&&el)el.classList.add(style)}
};
applyMotion();reduced.addEventListener?.('change',applyMotion);
document.addEventListener('pointerdown',()=>{void audio.unlock()},{capture:true,passive:true});
document.addEventListener('keydown',()=>{void audio.unlock()},{capture:true});
document.addEventListener('click',e=>{void audio.unlock();const b=e.target.closest?.('button');if(b&&!b.disabled&&!b.classList.contains('cell'))audio.play('click')},true);
document.addEventListener('visibilitychange',()=>document.hidden?audio.suspend('hidden'):audio.resume('hidden'));
window.addEventListener('pagehide',()=>audio.suspend('page'));window.addEventListener('pageshow',()=>audio.resume('page'));
const dialog=document.getElementById('game-settings'),open=document.getElementById('settings-open');
function paint(){const p=audio.settings();for(const id of ['music','sound','motion'])document.getElementById('setting-'+id).checked=p[id];for(const id of ['musicVolume','soundVolume']){document.getElementById('setting-'+id).value=p[id];document.getElementById('value-'+id).textContent=p[id]+'%'}applyMotion()}
if(dialog&&open){open.onclick=()=>{paint();dialog.showModal()};document.getElementById('settings-close').onclick=()=>dialog.close();
 for(const id of ['music','sound','motion'])document.getElementById('setting-'+id).onchange=e=>{audio.set({[id]:e.target.checked});paint()};
 for(const id of ['musicVolume','soundVolume'])document.getElementById('setting-'+id).oninput=e=>{audio.set({[id]:Number(e.target.value)});document.getElementById('value-'+id).textContent=e.target.value+'%'};
 document.getElementById('settings-reset').onclick=()=>{audio.set(defaults);paint()};
 document.getElementById('settings-guide').onclick=()=>{dialog.close();GuideUI.restart()};
 document.getElementById('settings-preview').onclick=()=>{void audio.unlock().then(()=>audio.play('reward'))};paint()
}
})(typeof module==='object'?module.exports:window);
