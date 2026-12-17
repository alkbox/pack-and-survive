const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const Puzzles=require('../puzzles.js').Puzzles,C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,RewardAds=require('../rewarded.js').RewardAds;
for(let seed=0;seed<100;seed++)for(const id of Object.keys(Puzzles.definitions)){
 const p=Puzzles.create(id,seed);assert(Puzzles.coinHint(p));
 const prior=JSON.stringify(p),n=Puzzles.assist(p,0);assert.equal(JSON.stringify(p),prior);assert(!n.solved);assert.equal(Puzzles.adStage(n),1);assert(n.adMessage);assert(!Puzzles.assist(n,0));assert(!Puzzles.assist(p,1));
 const reset=Puzzles.act(n,'reset');assert.deepEqual(reset.board,n.board);assert.equal(reset.adStage,1);
 const full=Puzzles.assist(JSON.parse(JSON.stringify(reset)),1);assert(full.solved);assert(Puzzles.match(full));assert(!Puzzles.assist(full,1))
}
// Single move remaining must not grant artifact on first ad.
for(const [id,board] of [['seal_sun',[0,0,0]],['seal_moon',[1,0,2,3]],['seal_star',[0,0,3]]]){
 const p=Puzzles.create(id,0);p.board=board;if(id==='seal_sun')p.board=p.target.map((x,i)=>i===1?(x+1)%4:x);
 const n=Puzzles.assist(p,0);assert(!n.solved);assert(n.adMessage);assert(Puzzles.assist(n,1).solved)
}
const s=Exp.start([{id:'shovel',x:0,y:0,r:0}],C,1);s.id='hint-trip';assert(Exp.choose(s,1));assert(Exp.choose(s,4));
let saved=JSON.stringify({coins:75,xp:0,history:[],owned:{},paid:{}});
const ctx=vm.createContext({C,Balance,Exp,Puzzles,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{},s});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
const r=x=>vm.runInContext(x,ctx);
assert(!r('hasPuzzleHint(s)'));assert(r('purchasePuzzleHint(s)'));assert.equal(r('profile.coins'),25);assert(r('hasPuzzleHint(s)'));assert(!r('purchasePuzzleHint(s)'));assert.equal(r('profile.coins'),25);
const other={...s,id:'other-trip'};ctx.other=other;assert(!r('purchasePuzzleHint(other)'));assert(!r('hasPuzzleHint(other)'));
assert(JSON.parse(saved).puzzleHints['hint-trip|seal_sun']);
(async()=>{
 const adapter=RewardAds.createAdapter(async()=> 'cancelled');
 const before=JSON.stringify(s);assert.equal(await adapter.request('puzzle',()=>Exp.puzzleAd(s,0)),'cancelled');assert.equal(JSON.stringify(s),before);
 adapter.configure(async()=> 'error');assert.equal(await adapter.request('puzzle',()=>Exp.puzzleAd(s,0)),'error');assert.equal(JSON.stringify(s),before);
 adapter.configure(async()=> 'completed');assert.equal(await adapter.request('puzzle',()=>Exp.puzzleAd(s,0)),'granted');assert(!s.pending&&s.puzzle);assert.equal(s.puzzle.adStage,1);
 assert.equal(await adapter.request('puzzle',()=>Exp.puzzleAd(s,0)),'ineligible');
 assert.equal(await adapter.request('puzzle',()=>Exp.puzzleAd(s,1)),'granted');assert(!s.puzzle);assert.equal(s.pending,'Осколок печати: Солнце');assert(!s.bag.some(p=>p.id==='seal_sun'));assert(!Exp.puzzleAd(s,1));
 assert.equal(r('profile.owned.seal_sun'),undefined);
 console.log('PASS: 900 variants, partial vs complete, near-solved edge cases, reset checkpoint, coin spending once, cancellation/error, stages and packing');
})().catch(e=>{console.error(e);process.exitCode=1});
