const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {I18n}=require('../localization.js');
require('../locale-data.js');require('../locale-content.js');
test('eight locales and translated gameplay labels',()=>{
 assert.equal(I18n.languages.length,8);
 for(const [lang] of I18n.languages.slice(1)){
  for(const s of ['Чемодан','Монеты','В джунгли','Вода','Верёвка','Начался сильный дождь.','Чемодан · 12/20']){
   assert.notEqual(I18n.translate(s,lang),s,lang+': '+s);
   assert.doesNotMatch(I18n.translate(s,lang),/[А-Яа-яЁё]/);
  }
 }
 assert.equal(I18n.translate('Верёвка · 3×1 · заряды: 5','tr'),'Halat · 3×1 · hak: 5');
 assert.equal(I18n.translate('Чемодан · 12/20','ru'),'Чемодан · 12/20');
 assert.equal(I18n.translate('Неизвестный текст','de'),'Неизвестный текст');
});
test('locale preference independent from progress',()=>{
 assert.equal(I18n.selectLanguage(null,['pt-BR','en-US']),'pt');
 assert.equal(I18n.selectLanguage(null,['tr-TR']),'tr');
 assert.equal(I18n.selectLanguage(null,['ja']),'en');
 assert.equal(I18n.selectLanguage({getItem:()=> 'ru'},['en']),'ru');
});
test('language switch restores original text and translates new nodes',()=>{
 const text={nodeType:3,nodeValue:'Вода'},body={nodeType:1,tagName:'BODY',childNodes:[text],getAttribute:()=>null};
 const select={value:''},document={body,documentElement:{},getElementById:()=>select};
 let notify;const data={};
 const ui=I18n.create({document,navigator:{languages:['tr-TR']},storage:{getItem:k=>data[k],setItem:(k,v)=>data[k]=v},MutationObserver:class{constructor(cb){notify=cb}observe(){}}});
 ui.init();assert.equal(text.nodeValue,'Su');assert.equal(select.value,'tr');
 select.value='de';select.onchange();assert.equal(text.nodeValue,'Wasser');assert.equal(document.documentElement.lang,'de');
 const newNode={nodeType:3,nodeValue:'Верёвка'};body.childNodes.push(newNode);notify([{type:'childList',addedNodes:[newNode]}]);assert.equal(newNode.nodeValue,'Seil');
 ui.set('ru');assert.equal(text.nodeValue,'Вода');assert.equal(newNode.nodeValue,'Верёвка');assert.equal(data[I18n.key],'ru');
});
test('settings contain all locale options and load dictionaries before init',()=>{
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 for(const [lang] of I18n.languages)assert(html.includes('<option value="'+lang+'">'));
 assert(html.includes('0.2.0-alpha.57'));
 assert(html.indexOf('locale-content.js')<html.indexOf('locale-init.js'));
});

require('../locale-interface.js');
test('region directory and tutorial translated in all supported languages',()=>{for(const [lang] of I18n.languages.slice(1))for(const label of ['Глава I · Таинственный остров','Путь открыт · первая экспедиция','Выбери локацию','Выбери Таинственный остров','Начни с первой локации.'])assert.doesNotMatch(I18n.translate(label,lang),/[А-Яа-яЁё]/);});

require('../locale-collections.js');
test('all cosmetic names, descriptions and preview text translated',()=>{const {Extras}=require('../extras.js');for(const [lang] of I18n.languages.slice(1))for(const s of [...Extras.catalog.filter(d=>['home','museum','bag'].includes(d.kind)).flatMap(d=>[d.name,d.description]),'Предпросмотр','← Назад','Только внешний вид · без влияния на характеристики'])assert.doesNotMatch(I18n.translate(s,lang),/[А-Яа-яЁё]/,lang+': '+s);});
