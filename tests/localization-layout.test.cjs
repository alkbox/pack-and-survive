const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {I18n}=require('../localization');
for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface'])require('../'+f);
const {MobileUI}=require('../mobile');
test('new interface labels in all eight locales without changing Russian source',()=>{
 const labels=['Подготовиться к экспедиции','Собери древнюю печать: 0/3','Награда удвоена. Следующая доступна завтра.','Пополнить +1 за 80','Бесплатный базовый запас воды','Рассмотреть экспонат','Продать один экземпляр','Не помещается. Нажми подсвеченную клетку или поверни предмет.','Быстрые действия'];
 for(const [lang] of I18n.languages)for(const text of labels){
  const out=I18n.translate(text,lang);
  if(lang==='ru')assert.equal(out,text);else assert.doesNotMatch(out,/[А-Яа-яЁё]/,lang+': '+text);
  for(const number of text.match(/\d+/g)||[])assert(out.includes(number));
 }
});
test('resize-dependent bar height, safe areas and feedback clearance',()=>{
 const measured={},globalMeasured={};let h=82;
 const nav={getBoundingClientRect:()=>({height:h})};
 const root={style:{setProperty:(key,value)=>measured[key]=value}};
 const original=global.document;
 try{
  global.document={querySelector:()=>nav,documentElement:{style:{setProperty:(key,value)=>globalMeasured[key]=value}}};
  MobileUI.syncBar(root,nav);assert.equal(measured['--quickbar-height'],'82px');
  h=118.2;MobileUI.syncBar(root,nav);assert.equal(measured['--quickbar-height'],'119px');assert.equal(globalMeasured['--quickbar-height'],'119px');
  h=0;MobileUI.syncBar(root,nav);assert.equal(measured['--quickbar-height'],'0px');
 }finally{global.document=original}
 const css=read('localization.css');
 assert(css.includes('calc(var(--quickbar-height,0px) + 16px)'));
 assert(css.includes('calc(var(--quickbar-height,0px) + 12px)'));
 assert(css.includes('env(safe-area-inset-bottom,0px)'));
});
test('wrapping overrides loaded last and inventory geometry untouched',()=>{
 const html=read('index.html'),css=read('localization.css');
 assert.equal([...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].at(-1)[1],'mobile-polish.css?v=020a65mobile');assert(html.indexOf('localization.css')<html.indexOf('mobile-polish.css'));
 assert(html.indexOf('locale-interface.js')<html.indexOf('locale-init.js'));
 assert(css.includes('overflow-wrap:anywhere'));assert(css.includes('repeat(2,minmax(0,1fr))'));assert(css.includes('white-space:nowrap'));
 assert(css.includes('not(.cell,.piece,.packing-rotate,.mosaic-tile,.crystal-switch,.star-slot)'));
 assert(!/\.suitcase-frame|\.board\s*\{|\.piece\s*\{/.test(css));
 assert(css.includes('@media(max-width:350px)'));assert(css.includes('@media(min-width:700px) and (max-height:500px)'));
});
