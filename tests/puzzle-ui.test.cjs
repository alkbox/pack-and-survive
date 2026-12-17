/* Rendering contract: exercises real puzzle-ui.js buttons against the unchanged puzzle model. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {Puzzles}=require('../puzzles.js');
const src=fs.readFileSync(require('node:path').join(__dirname,'..','puzzle-ui.js'),'utf8');
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.className='';this.disabled=false;this.textContent='';this.classList={add:(c)=>{this.className+=' '+c}}}
 append(...nodes){this.children.push(...nodes)}
 setAttribute(k,v){this.attrs[k]=String(v)}
}
const all=(e,cls)=>[...(e.className.split(/\s+/).includes(cls)?[e]:[]),...e.children.flatMap(n=>all(n,cls))];
const findText=(e,t)=>e.textContent===t?e:e.children.map(n=>findText(n,t)).find(Boolean);
function session(id,seed=1,adAvailable=false){
 const s={puzzle:Puzzles.create(id,seed)};let parent,draws=0,hinted=false,abandoned=false;
 const profile={coins:200};
 const draw=new Function('Puzzles','document','hasPuzzleHint','Exp','GameAudio','RewardAds','profile','itemSrc','purchasePuzzleHint','confirm',src+'\nreturn drawPuzzle;')(
  Puzzles,{createElement:t=>new Element(t)},()=>hinted,
  {puzzleMove:(s,a,i)=>{const n=Puzzles.act(s.puzzle,a,i);if(!n)return false;s.puzzle=n;return true},abandonPuzzle:()=>{abandoned=true}},
  {play:()=>{}},{available:()=>adAvailable,isTest:()=>false,busy:()=>false},profile,id=>'assets/items/'+id+'.webp',()=>{hinted=true;return true},()=>true);
 function render(){parent=new Element('div');draw(s,parent,()=>{draws++})}
 function click(c,i=0){const el=all(parent,c)[i];assert(el&&!el.disabled&&el.onclick,c+' '+i);el.onclick();render()}
 function press(t){const el=findText(parent,t);assert(el&&!el.disabled&&el.onclick,t);el.onclick();render()}
 render();
 return {s,click,press,get root(){return parent},get draws(){return draws},get abandoned(){return abandoned}};
}
const expected={lock:['lock-dial',3],mosaic:['mosaic-tile',4],rings:['ring-star',3],lights:['crystal-switch',9],sequence:['star-key',6]};
let solved=0;
for(const id of Object.keys(Puzzles.definitions))for(let seed=1;seed<=20;seed++){
 const u=session(id,seed);const t=u.s.puzzle.type;const [cls,n]=expected[t];assert.equal(all(u.root,cls).length,n);assert.equal(all(u.root,'puzzle-stage').length,1);assert.equal(all(u.root,'puzzle-prize').length,1);
 const get=()=>u.s.puzzle;
 if(t==='lock'){for(let i=0;i<3;i++)while(get().board[i]!==get().target[i])u.click('lock-dial',i);u.click('puzzle-primary')}
 if(t==='sequence'){for(const i of get().target)u.click('star-key',i);u.click('puzzle-primary')}
 if(t==='mosaic'){for(let i=0;i<4&&!get().solved;i++){const j=get().board.indexOf(i);if(i!==j){u.click('mosaic-tile',i);u.click('mosaic-tile',j)}}}
 if(t==='rings'){
  for(let i=0;i<3&&!get().solved;i++)while(get().board[i]!==0&&!get().solved)u.press(['Внешнее ↻','Среднее ↻','Внутреннее ↻'][i]);
 }
 if(t==='lights'){let turns=0;while(!get().solved&&turns++<12)u.click('crystal-switch',Puzzles.nextLightMove(get()))}
 assert(get().solved,id+' seed '+seed);solved++;
}
for(const id of Object.keys(Puzzles.definitions)){
 const u=session(id);u.click('puzzle-hint-button');assert.equal(all(u.root,'puzzle-hint').length,1);
 u.press('Сначала');assert.equal(JSON.stringify(u.s.puzzle.board),JSON.stringify(u.s.puzzle.initial));
 u.press('Оставить загадку');assert(u.abandoned);
 const a=session(id,1,true);assert.equal(all(a.root,'puzzle-ad-button').length,1);assert(!all(a.root,'puzzle-ad-button')[0].disabled);
}
const lock=session('seal_sun');assert.equal(all(lock.root,'puzzle-hint-target').length,0);lock.click('lock-dial',0);assert.equal(all(lock.root,'puzzle-moved').length,1);lock.click('puzzle-hint-button');assert.equal(all(lock.root,'puzzle-hint-target').length,1);assert.equal(all(lock.root,'puzzle-moved').length,0);
const bad=session('seal_sun');bad.click('puzzle-primary');assert.equal(all(bad.root,'puzzle-incorrect').length,1);assert.equal(all(bad.root,'puzzle-response-enter').length,1);
const crystal=session('map_south');assert.equal(all(crystal.root,'puzzle-hint-target').length,0);const expectedMove=Puzzles.nextLightMove(crystal.s.puzzle);crystal.click('puzzle-hint-button');assert.equal(all(crystal.root,'puzzle-hint-target').length,1);assert.equal(all(crystal.root,'crystal-switch')[expectedMove].dataset.puzzleControl,'crystal-'+expectedMove);
const ring=session('seal_star');ring.press('Внешнее ↻');assert.equal(all(ring.root,'ring-moving').length,2);
const seq=session('star_navigator');seq.click('star-key',0);assert.equal(all(seq.root,'puzzle-moved').length,1);assert.equal(all(seq.root,'star-slot')[0].dataset.order,'1');
const mosaic=session('seal_moon');mosaic.click('mosaic-tile',0);assert.equal(all(mosaic.root,'puzzle-step')[0].textContent,'Теперь нажми плиту для обмена');
console.log('PASS: '+solved+' interactive puzzle render/solve cases; hints, reset, abandon, video controls and all five mechanisms');

