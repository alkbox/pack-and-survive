const assert=require('node:assert/strict'),fs=require('node:fs');
const {SceneMotionCore:S}=require('../scene-motion.js');
const base={id:'a',region:'island',node:'I03',hp:100,energy:80,puzzle:null};
const key=S.key(base);
assert.equal(S.key({...base,hp:65,energy:50,bag:[{id:'water'}],pending:'loot'}),key);
for(const diff of [{node:'I01'},{id:'b'},{region:'city'},{puzzle:{}},{ending:'Возвращение'}])assert.notEqual(S.key({...base,...diff}),key);
const root={children:[],querySelector(sel){return this.children.find(x=>x.className===sel.slice(1))},replaceChildren(){this.children=[]}};
function el(className){return {className,dataset:{},remove(){root.children=root.children.filter(x=>x!==this)}}}
const hero=el('exp-hero');hero.dataset.sceneKey=key;root.children=[el('guide'),hero,el('controls')];
assert.equal(S.prepare(root,key),hero);assert.deepEqual(root.children,[hero]);
assert.equal(S.prepare(root,S.key({...base,node:'I02'})),null);assert.equal(root.children.length,0);
const doc={hidden:false,addEventListener(e,fn){this[e]=fn}};
const observers=[];class Observer{constructor(cb,opts){this.cb=cb;this.opts=opts;observers.push(this)}observe(e){this.target=e}disconnect(){this.closed=true}}
const api=S.create({document:doc,IntersectionObserver:Observer});
api.watch(hero);assert.equal(hero.dataset.scenePaused,'false');api.watch(hero);assert.equal(observers.length,1);
observers[0].cb([{target:hero,isIntersecting:false}]);assert.equal(hero.dataset.scenePaused,'true');
observers[0].cb([{target:hero,isIntersecting:true}]);assert.equal(hero.dataset.scenePaused,'false');
doc.hidden=true;doc.visibilitychange();assert.equal(hero.dataset.scenePaused,'true');
doc.hidden=false;doc.visibilitychange();assert.equal(hero.dataset.scenePaused,'false');
const other=el('exp-hero');api.watch(other);assert(observers[0].closed);observers[0].cb([{target:hero,isIntersecting:false}]);assert.equal(other.dataset.scenePaused,'false');
api.clear();assert(observers[1].closed);
const fallback=S.create({document:doc});fallback.watch(other);assert.equal(other.dataset.scenePaused,'false');fallback.clear();
const image={complete:false,naturalWidth:0,classList:{add(c){image.ready=c}},addEventListener(event,fn,opts){this[event]=fn;assert(opts.once)}};
api.reveal(image);assert(!image.ready);image.naturalWidth=100;image.load();assert.equal(image.ready,'scene-art-ready');
const css=fs.readFileSync(require.resolve('../atmosphere.css'),'utf8'),js=fs.readFileSync(require.resolve('../journey.js'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
for(const kind of ['dust','camp','coast','jungle','stars','crystal'])assert(css.includes('data-kind="'+kind+'"'));
for(const token of ['rain-near','rain-far','scenePaused','scene-art-ready'])assert((css+fs.readFileSync(require.resolve('../scene-motion.js'),'utf8')).includes(token));
assert(css.includes('animation-play-state:paused'));assert(css.includes('prefers-reduced-motion:reduce'));assert(js.includes('SceneMotion.prepare(j,sceneKey)'));assert(js.includes('SceneMotion.watch(hero)'));assert(html.indexOf('scene-motion.js')<html.indexOf('journey.js'));
console.log('PASS: scenery reuse on inventory changes, distinct route/chapter/puzzle/ending transitions, off-screen/hidden pause, stale observer protection, fallback, loaded-image reveal and motion preferences');
