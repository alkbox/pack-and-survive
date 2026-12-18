const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html'),app=read('app.js'),mobile=read('mobile.css'),responsive=read('responsive.css');
const {MobileUI}=require('../mobile.js');
assert(!html.includes('Самопроверка'));assert(!html.includes('id="test"'));assert(!html.includes('id="results"'));assert(!app.includes("$('test')"));assert(!app.includes("$('results')"));
assert(!html.match(/<header class="game-topbar">[^]*?<\/header>/)[0].includes('alpha.'));
assert(html.match(/<dialog id="game-settings"[^]*?<\/dialog>/)[0].includes('0.2.0-alpha.63'));
assert.equal((html.match(/id="saveinfo"/g)||[]).length,1);assert(html.includes('role="alert" hidden'));
assert(html.indexOf('diary-polish.css')<html.indexOf('responsive.css'));
assert(mobile.includes('@media '+MobileUI.compactQuery));assert(responsive.includes('@media '+MobileUI.compactQuery));
assert(responsive.includes('@media (min-width: 700px) and (max-height: 500px)'));
assert(app.includes("MobileUI.narrow())MobileUI.jump("));
assert(app.includes("$('reset').disabled=placed.length===0"));
assert(responsive.includes('env(safe-area-inset-bottom'));
assert(responsive.includes('max-height:calc(100dvh - 24px)'));
// Evaluate actual browser-facing storage helpers without rendering the entire inventory.
let fail=false,stored;const warning={textContent:'',hidden:true};const context=vm.createContext({
 Core:{restore:()=>[]},document:{getElementById:id=>{assert.equal(id,'saveinfo');return warning}},
 localStorage:{getItem(){return null},setItem(key,value){if(fail)throw Error('quota');stored=JSON.parse(value)}},activeBag(){return{}}
});
vm.runInContext(app.slice(0,app.indexOf('function msg(t)')),context);
assert.equal(vm.runInContext("placed=[{id:'rope',x:0,y:0,r:0}];save()",context),true);assert.equal(warning.hidden,true);assert.equal(warning.textContent,'');assert.equal(stored.placed[0].id,'rope');
fail=true;assert.equal(vm.runInContext('save()',context),false);assert.equal(warning.hidden,false);assert(warning.textContent.includes('Не удалось сохранить'));
fail=false;assert.equal(vm.runInContext('save()',context),true);assert.equal(warning.hidden,true);
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
for(const m of html.matchAll(/(?:href|src)="([^"?#]+)(?:\?[^"]*)?"/g))assert(fs.existsSync(path.join(root,m[1])),m[1]);
console.log('PASS: player-facing controls, version in settings, real storage warnings, unified responsive media rules, safe areas, unique HTML IDs, and local dependencies');
