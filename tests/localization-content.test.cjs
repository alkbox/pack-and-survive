const test=require('node:test'),assert=require('node:assert/strict');
const {I18n}=require('../localization');
for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide'])require('../'+f);
const {Exp}=require('../expedition'),{LootCatalog:L}=require('../loot-catalog'),{EncounterCore:E}=require('../encounters'),{Puzzles:P}=require('../puzzles'),{Collections:C}=require('../collections'),{Extras:X}=require('../extras');
const langs=I18n.languages.slice(1).map(x=>x[0]);
function covered(texts){for(const lang of langs)for(const s of texts){if(!s)continue;const translated=I18n.translate(s,lang);assert.doesNotMatch(translated,/[А-Яа-яЁё]/,lang+': '+s);assert.equal(I18n.translate(s,'ru'),s)}}
test('all route titles, descriptions, choices and secret nodes in every supported language',()=>{
 covered(Object.values(Exp.nodes).flatMap(n=>[n[0],n[1],...n[2].map(x=>x[0])]));
});
test('all catalog and story finds, collections, extras and encounters',()=>{
 covered([...L.entries,...L.storyItems].flatMap(x=>[x.name,x.description]));
 covered(C.definitions.flatMap(x=>[x.name,x.region,x.hint]));
 covered(X.catalog.flatMap(x=>[x.name,x.description]));
 covered([...E.definitions,...E.trailDefinitions,...E.meetingDefinitions,...E.specialDefinitions,...E.rareDefinitions].flatMap(x=>[x.title,x.description,...x.options.map(o=>o.label)]));
});
test('puzzle definitions, generated clues and hints preserve game state',()=>{
 covered(Object.values(P.definitions).flatMap(x=>[x.title,x.description]));
 for(const id of Object.keys(P.definitions))for(let seed=0;seed<12;seed++){
  const p=P.create(id,seed),before=JSON.stringify(p);
  covered([P.clue(p),P.coinHint(p),P.assist(p,0)?.adMessage]);
  assert.equal(JSON.stringify(p),before);
 }
});
test('Turkish sequence clues identify the same predecessor and successor',()=>{
 const p=P.create('star_navigator',12),[a,b,c,d,e]=p.target;const clue=I18n.translate(P.clue(p),'tr');
 assert(clue.includes('«'+I18n.translate(P.starNames[b],'tr')+'» sembolünden hemen sonra '+I18n.translate(P.starNames[c],'tr')+' gelir.'));
 assert(clue.includes('«'+I18n.translate(P.starNames[c],'tr')+'» sembolünden sonra '+I18n.translate(P.starNames[d],'tr')+' gelir.'));
});
