const assert=require('node:assert/strict'),fs=require('node:fs');
const {Puzzles:P}=require('../puzzles'),{Core:C}=require('../inventory'),{Exp}=require('../expedition'),{Balance:B}=require('../balance'),{SaveCore:S}=require('../saves'),{I18n}=require('../localization');
require('../locale-puzzles');require('../locale-data');
const clone=v=>JSON.parse(JSON.stringify(v));
const specs=[['map_west','pipes','lock'],['map_north','slide','mosaic']];
for(const [id,type,original] of specs){
 assert.equal(P.create(id,10).type,original);
 const boards=new Set();
 for(let seed=0;seed<500;seed++){
  let p=P.create(id,seed,61);boards.add(p.initial.join(','));assert.equal(p.type,type);assert.deepEqual(p,P.create(id,seed,61));assert(P.validVariant(p));assert(!P.match(p));assert(!p.solved);
  assert.equal(P.act(p,'invalid',0),null);assert.equal(P.act(p,type==='pipes'?'rotate':'tap',99),null);
  if(type==='slide'){const illegal=p.board.findIndex((v,i)=>!P.slideNeighbors(p.board.indexOf(0)).includes(i));assert(!P.act(p,'tap',illegal))}
  const snapshot=clone(p),one=P.assist(p,0);assert(one&&!one.solved);assert(P.validVariant(one));assert.equal(P.adStage(one),1);assert(!P.assist(one,0));assert(P.assist(one,1).solved);assert.deepEqual(p,snapshot);
  if(one.checkpoint)assert.deepEqual(P.act(one,'reset').board,one.checkpoint);
  let n=0;
  while(!p.solved){assert(++n<40);const i=type==='pipes'?P.nextPipeMove(p):P.nextSlideMove(p);assert(i>=0);p=P.act(clone(p),type==='pipes'?'rotate':'tap',i);assert(P.validVariant(p))}
  assert(P.match(p));assert(!P.act(p,'reset'));
 }
 assert(boards.size>20,id+': only '+boards.size+' boards');
 for(const lang of I18n.languages.slice(1).map(x=>x[0]))for(const t of [P.variants[id].title,P.variants[id].description,P.coinHint(P.create(id,23,61))])assert.doesNotMatch(I18n.translate(t,lang),/[А-Яа-яЁё]/,lang+': '+t);
}
// The actual city travel branches deliver the same plot items, with no added reward.
for(const [id,type,first,branch] of [['map_west','pipes',0,4],['map_north','slide',2,4]]){
 let s=Exp.start([{id:'torch',x:0,y:0,r:0}],C,31,{},undefined,'city',B.story.shards);
 s.puzzleVersion=61;assert(Exp.choose(s,first));assert(Exp.choose(s,branch));assert.equal(s.puzzle.id,id);assert.equal(s.puzzle.type,type);assert(!s.pending);
 const restored=S.expedition({version:2,trip:clone(s)},C,B,Exp,P).trip;assert.deepEqual(restored.puzzle,s.puzzle);s=restored;
 const bad=clone(s);bad.puzzle.board[0]=99;assert.throws(()=>S.expedition({version:2,trip:bad},C,B,Exp,P));
 const energy=s.energy,hp=s.hp;
 while(s.puzzle){const p=s.puzzle;assert(Exp.puzzleMove(s,type==='pipes'?'rotate':'tap',type==='pipes'?P.nextPipeMove(p):P.nextSlideMove(p)))}
 assert.equal(s.pending,C.get(id).name);assert.equal(s.energy,energy);assert.equal(s.hp,hp);assert.deepEqual(s.puzzlesSolved,[id]);assert(!Exp.puzzleMove(s,'tap',0));assert(!s.bag.some(p=>p.id===id));
}
class El{constructor(){this.children=[];this.dataset={};this.style={};this.attrs={};this.className='';this.disabled=false;this.classList={add:c=>{this.className+=' '+c}}}append(e){this.children.push(e)}setAttribute(k,v){this.attrs[k]=String(v)}all(){return [this,...this.children.flatMap(e=>e.all())]}}
const src=fs.readFileSync(require.resolve('../puzzle-ui.js'),'utf8');
for(const [id,type] of specs){
 let s={puzzle:P.create(id,13,61)},hinted=false,root;
 const draw=new Function('Puzzles','document','hasPuzzleHint','Exp','GameAudio','RewardAds','profile','itemSrc','purchasePuzzleHint','confirm',src+'\nreturn drawPuzzle;')(P,{createElement:()=>new El()},()=>hinted,{puzzleMove:(s,a,i)=>{const n=P.act(s.puzzle,a,i);if(!n)return false;s.puzzle=n;return true}},{play(){}},{available:()=>false},{coins:200},id=>'assets/items/'+id+'.webp',()=>{hinted=true;return true},()=>true);
 const render=()=>{root=new El();draw(s,root,()=>{})};render();
 const buy=root.all().find(e=>e.className.includes('puzzle-hint-button'));assert(buy);buy.onclick();render();assert(root.all().some(e=>e.className.includes('puzzle-hint-target')));
 let steps=0;while(!s.puzzle.solved){assert(++steps<40);const idx=type==='pipes'?P.nextPipeMove(s.puzzle):P.nextSlideMove(s.puzzle),key=(type==='pipes'?'pipe-':'slide-')+idx;const b=root.all().find(e=>e.dataset.puzzleControl===key);assert(b&&!b.disabled);b.onclick();if(!s.puzzle.solved)render()}
}
console.log('PASS: 1000 deterministic solvable new puzzles, hints and ads, old variants, real travel rewards, save validation, touch controls and eight languages');
