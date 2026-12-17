const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const {JourneyView}=require('../journey-view.js');
const expected=['coast','jungle',null,'dust','dust','coast','dust','crystal','camp','camp','jungle','dust','crystal','dust'];
expected.forEach((value,i)=>assert.equal(JourneyView.atmosphere('I'+String(i+1).padStart(2,'0'),'island',false),value));
for(const [region,kind] of [['city','dust'],['caves','crystal'],['temple','stars']])assert.equal(JourneyView.atmosphere('A01',region,false),kind);
assert.equal(JourneyView.atmosphere('A01','temple',true),'camp');
const css=fs.readFileSync(path.join(root,'button-skins.css'),'utf8'),motion=fs.readFileSync(path.join(root,'atmosphere.css'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const color of ['green','amber','teal','red']){
 const file='assets/ui/buttons/'+color+'.webp';assert(css.includes(file));const bytes=fs.readFileSync(path.join(root,file));assert.equal(bytes.subarray(8,12).toString(),'WEBP');
}
assert(css.includes('border-image-slice:26% 10% fill'));assert(css.includes(':not(:disabled)'));
assert(motion.includes('pointer-events:none'));assert(motion.includes('prefers-reduced-motion:reduce'));assert(motion.includes('.reduce-game-motion .scene-atmosphere{display:none}'));
for(const style of [css,motion])assert.equal((style.match(/{/g)||[]).length,(style.match(/}/g)||[]).length);
assert(html.indexOf('packing.css')<html.indexOf('button-skins.css'));assert(html.indexOf('atmosphere.css')<html.indexOf('<main>'));
class El{constructor(){this.children=[];this.dataset={};this.style={setProperty:()=>{}}}append(e){this.children.push(e)}setAttribute(k,v){this[k]=v}}
const ctx=vm.createContext({document:{createElement:()=>new El()}});
vm.runInContext(fs.readFileSync(path.join(root,'visual.js'),'utf8'),ctx);
const hero=new El();ctx.hero=hero;
vm.runInContext("sceneAtmosphere(hero,null);sceneAtmosphere(hero,'coast')",ctx);
assert.equal(hero.children.length,1);assert.equal(hero.children[0]['aria-hidden'],'true');assert.equal(hero.children[0].children.length,6);
console.log('PASS: all atmosphere mappings, rain exclusion, decorative layer, reduced motion, four button plates and style order');
