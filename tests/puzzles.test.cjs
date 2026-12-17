const assert=require('node:assert/strict');
const P=require('../puzzles.js').Puzzles,C=require('../inventory.js').Core,Exp=require('../expedition.js').Exp;
for(let seed=0;seed<100;seed++)for(const id of Object.keys(P.definitions)){
 let p=P.create(id,seed);assert(!p.solved);assert(!P.match(p));assert.equal(P.act(p,'invalid',0),null);
 let steps=0;const operate=(action,index)=>{p=P.act(JSON.parse(JSON.stringify(p)),action,index);assert(p);assert(++steps<40)};
 if(p.type==='lock'){
  operate('submit');assert.equal(p.attempts,1);assert(!p.solved);
  for(let i=0;i<3;i++)while(p.board[i]!==p.target[i])operate('rotate',i);
  assert(!p.solved);operate('submit');assert.equal(p.attempts,2)
 }else if(p.type==='mosaic'){
  operate('tap',0);assert.equal(p.selected,0);operate('reset');assert.equal(p.selected,null);
  while(!p.solved){const i=p.board.findIndex((v,j)=>v!==j),j=p.board.indexOf(i);operate('tap',i);operate('tap',j)}
 }else if(p.type==='sequence'){
  for(const i of p.target)operate('tap',i);assert(!p.solved);operate('submit');
 }else if(p.type==='lights'){while(!p.solved)operate('tap',P.nextLightMove(p));
 }else{
  while(!p.solved){const i=p.board.findIndex(v=>v!==0);operate('rotate',i)}
 }
 assert(p.solved);assert(P.match(p));assert.equal(P.act(p,'reset'),null);
}
const createTrip=()=>Exp.start([{id:'shovel',x:0,y:0,r:0}],C,7);
let s=createTrip();assert(Exp.choose(s,1));assert(Exp.choose(s,4));assert(s.puzzle&&!s.pending);assert(!Exp.choose(s,0));assert(Exp.puzzleMove(s,'rotate',1));
s=Exp.init(JSON.parse(JSON.stringify(s)));assert.equal(s.puzzle.moves,1);assert(Exp.abandonPuzzle(s));assert(!s.puzzle&&!s.pending);assert(Exp.choose(s,0));assert(s.ending);assert(!Exp.puzzleMove(s,'submit'));
s=createTrip();assert(Exp.choose(s,1));assert(Exp.choose(s,4));let target=s.puzzle.target.slice();for(let i=0;i<3;i++)while(s.puzzle.board[i]!==target[i])assert(Exp.puzzleMove(s,'rotate',i));assert(Exp.puzzleMove(s,'submit'));assert.equal(s.pending,'Осколок печати: Солнце');assert(!s.puzzle);assert(!Exp.puzzleMove(s,'submit'));assert.deepEqual(s.puzzlesSolved,['seal_sun']);
Exp.finish(s,true);assert(!s.pending&&!s.bag.some(p=>p.id==='seal_sun'));
const legacy=Exp.init({...createTrip(),node:'I09',pending:'Осколок печати: Солнце'});assert.equal(legacy.pending,'Осколок печати: Солнце');
console.log('PASS: all 9 puzzles across 100 seeds, solvability, unlimited retries, wrong code, reset, reload, abandon, no duplicate reward, legacy save');
