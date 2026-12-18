const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../inventory').Core,B=require('../balance').Balance,{I18n}=require('../localization');
const base=path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(base,n),'utf8');
let count=0;
for(const size of B.bags){
 const fixtures=[[],[{id:'compass',x:0,y:0,r:0},{id:'battery',x:size.w-1,y:size.h-1,r:0}],[{id:'rope',x:0,y:0,r:0},{id:'med',x:1,y:0,r:0},{id:'water',x:size.w-1,y:size.h-2,r:0}]];
 for(const bag of fixtures)for(const item of [...C.items,...C.loot])for(let r=0;r<4;r++){
  const map=C.snapMap(bag,item.id,r,size);assert.equal(map.length,size.w*size.h);
  for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){assert.deepEqual(map[y*size.w+x],C.snap(bag,item.id,r,x,y,size));count++}
 }
}
assert(C.snapMap([],'invalid',0).every(p=>p===null));
const visual=vm.createContext({window:{},img:{}});vm.runInContext(read('visual.js'),visual);
let original=0,small=0,medium=0;
for(const f of fs.readdirSync(path.join(base,'assets/scenes')).filter(f=>f.endsWith('.webp'))){
 const src='assets/scenes/'+f;visual.src=src;
 const set=vm.runInContext("backgroundSet(src+'?v=old')",visual);
 assert(set.includes(src+' 900w'));assert(!set.includes('?v=old'));
 const candidates=set.split(', ');assert.equal(candidates.length,3);
 const bytes=candidates.map(x=>fs.statSync(path.join(base,x.split(' ')[0])).size);
 assert(bytes[0]<bytes[2]);assert(bytes[1]<bytes[2]);small+=bytes[0];medium+=bytes[1];original+=bytes[2];
 vm.runInContext("photoSrc(img,src+'?v=route',true)",visual);assert.equal(visual.img.src,src);assert(visual.img.sizes.includes('45vw'));
}
assert(small<original*.6);assert(medium<original*.95);
I18n.add('Тест кэша|Cache test|Cache DE');
assert.equal(I18n.translate('Тест кэша','en'),'Cache test');assert.equal(I18n.translate('Тест кэша','de'),'Cache DE');
I18n.add('Тест кэша|New test|Neu');assert.equal(I18n.translate('Тест кэша','en'),'New test');
for(let i=0;i<1500;i++)I18n.translate('Тест кэша '+i,'en');
assert.equal(I18n.cacheSize(),1024);assert.equal(I18n.translate('Тест кэша 1499','en'),'New test 1499');assert.equal(I18n.translate('Тест кэша 1499','ru'),'Тест кэша 1499');
assert(read('app.js').includes('C.snapMap(placed,selected,rot,size)'));assert(read('journey.js').includes('C.snapMap(s.bag,pick,angle,size)'));
console.log('PASS: '+count+' exact snap-map equivalences, scene bytes '+original+' → '+small+' / '+medium+', shared URLs, language cache isolation/invalidation and bound');
