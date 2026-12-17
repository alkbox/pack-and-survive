const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,P=require('../puzzles.js').Puzzles,LC=require('../loot-catalog.js').LootCatalog;
const caveKeys=[...B.story.shards,...B.story.mapFragments],allKeys=[...caveKeys,'astral_core'];
assert(!Exp.canTravel('temple',caveKeys));assert(!Exp.canTravel('temple',['astral_core']));assert(Exp.canTravel('temple',allKeys));assert.equal(Exp.start([],C,1,{},C.defaultSize,'temple',caveKeys).region,'island');
let saved=JSON.stringify({coins:0,xp:0,owned:Object.fromEntries(caveKeys.map(id=>[id,1])),seen:{},history:[],paid:{}});
const ctx=vm.createContext({C,Balance:B,Exp,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=s=>vm.runInContext(s,ctx);
const gear=[{id:'torch',x:0,y:0,r:0},{id:'rope',x:1,y:0,r:0},{id:'water',x:2,y:0,r:0}];
const known=()=>Exp.storyKnown(JSON.parse(saved));
const move=(s,i)=>{while(s.energy<Exp.choiceCost(s,i)){assert(Exp.use(s,'water'),'cannot recover: '+s.node)}assert(Exp.choose(s,i),s.node+' '+i)};
function pack(s){const item=C.loot.find(e=>e.name===s.pending);assert(item);for(let r=0;r<2;r++)for(let y=0;y<s.size.h;y++)for(let x=0;x<s.size.w;x++){const p={id:item.id,x,y,r,charges:null};if(C.valid(s.bag,p,s.size)){s.bag=C.put(s.bag,p,s.size);s.pending=null;return item.id}}throw Error('no room')}
let cave=Exp.start(gear,C,17,{},C.defaultSize,'caves',known());cave.id='temple-gate';for(const i of [2,1,0])move(cave,i);while(cave.puzzle)assert(Exp.puzzleMove(cave,'tap',P.nextLightMove(cave.puzzle)));assert(cave.pending);assert(!Exp.canTravel('temple',known()));assert.equal(pack(cave),'astral_core');assert(!Exp.canTravel('temple',known()));move(cave,0);ctx.s=cave;assert.equal(run('settle(s)').unlocked,'temple');assert(Exp.canTravel('temple',known()));
// Complete the new storyline using a real route and an interactive sequence.
const temple=Exp.start(gear,C,26,{},C.defaultSize,'temple',known());temple.id='temple-story';assert.equal(temple.node,'T01');assert.equal(Exp.choiceCost(temple,1),24);
for(const i of [1,1,0])move(temple,i);assert(temple.puzzle);assert.equal(temple.puzzle.id,'star_navigator');
const target=temple.puzzle.target.slice();assert.equal(new Set(target).size,5);assert(!Exp.puzzleMove(temple,'submit'));assert(Exp.puzzleMove(temple,'tap',target[0]));assert(!Exp.puzzleMove(temple,'tap',target[0]));assert(Exp.puzzleMove(temple,'undo'));
for(const i of target.slice().reverse())assert(Exp.puzzleMove(temple,'tap',i));assert(Exp.puzzleMove(temple,'submit'));assert(temple.puzzle&&!temple.pending);
assert(Exp.puzzleMove(temple,'reset'));for(const i of target)assert(Exp.puzzleMove(temple,'tap',i));assert(Exp.puzzleMove(temple,'submit'));
assert.equal(temple.pending,'Звёздный навигатор');assert(!known().includes('star_navigator'));assert.equal(pack(temple),'star_navigator');move(temple,0);ctx.s=temple;const reward=run('settle(s)');assert(reward.starNavigator);assert(reward.qualified);assert.equal(JSON.parse(saved).owned.star_navigator,1);run('settle(s)');assert.equal(JSON.parse(saved).owned.star_navigator,1);assert(!B.prices.star_navigator);assert(temple.events.every(e=>e.startsWith('temple_')));
const next=Exp.start(gear,C,26,{},C.defaultSize,'temple',known());move(next,1);move(next,1);assert(Exp.choiceBlocked(next,0));assert(!Exp.choose(next,0));
// Every treasure available via real gameplay and no ad, using base bag.
const discovered=new Set();for(let i=0;i<1800;i++){const s=Exp.start(gear,C,Math.imul(i+1,2654435761)>>>0,{},C.defaultSize,'temple',allKeys);move(s,0);move(s,0);const e=LC.entries.find(v=>v.name===s.pending);assert(e&&e.pool==='temple');discovered.add(e.id);pack(s);move(s,2);move(s,0);assert(Exp.reward(s).qualified)}
assert.equal(discovered.size,5);
for(const e of [...LC.pools.temple,LC.storyById.star_navigator])assert(fs.statSync(require.resolve('../assets/items/'+e.id+'.webp')).size>1000);
assert(fs.statSync(require.resolve('../assets/backgrounds/star_temple.webp')).size>10000);
for(const seed of Array.from({length:100},(_,i)=>i)){const p=P.create('star_navigator',seed);let q=p;for(const x of p.target)q=P.act(q,'tap',x);const a=P.assist(q,0);assert.deepEqual(a.board,q.board);assert(!a.solved);assert(P.act(a,'submit').solved)}
console.log('PASS: core physically delivered unlock, temple energy/events, 1800 no-ad runs, complete puzzle/order/error/undo, packed-only unique reward, all 6 sprites, scene and replay protection');
