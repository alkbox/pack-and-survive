const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,P=require('../puzzles.js').Puzzles,LC=require('../loot-catalog.js').LootCatalog;
const crew=[{id:'torch',x:0,y:0,r:0},{id:'rope',x:1,y:0,r:0},{id:'water',x:2,y:0,r:0},{id:'binoculars',x:2,y:2,r:0}];
const initial={coins:0,xp:0,owned:Object.fromEntries(B.story.shards.map(id=>[id,1])),seen:{},history:[],paid:{}};
let saved=JSON.stringify(initial);const ctx=vm.createContext({C,Balance:B,Exp,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);const run=s=>vm.runInContext(s,ctx);
const known=()=>Exp.storyKnown(JSON.parse(saved));
assert(!Exp.canTravel('caves',known()));assert(!Exp.canTravel('caves',B.story.mapFragments));assert.equal(Exp.start([],C,1,{},C.defaultSize,'caves',known()).region,'island');
function solve(s){let k=0;while(s.puzzle){assert(++k<40);const p=s.puzzle;if(p.type==='lock'){const i=p.board.findIndex((v,i)=>v!==p.target[i]);assert(i<0?Exp.puzzleMove(s,'submit'):Exp.puzzleMove(s,'rotate',i))}
 else if(p.type==='mosaic'){const i=p.board.findIndex((v,i)=>v!==i);assert(Exp.puzzleMove(s,'tap',i));assert(Exp.puzzleMove(s,'tap',p.board.indexOf(i)))}
 else if(p.type==='lights')assert(Exp.puzzleMove(s,'tap',P.nextLightMove(p)));else assert(Exp.puzzleMove(s,'rotate',p.board.findIndex(v=>v!==0)))}}
function take(s){const item=C.loot.find(e=>e.name===s.pending);assert(item);for(let r=0;r<2;r++)for(let y=0;y<s.size.h;y++)for(let x=0;x<s.size.w;x++){const p={id:item.id,x,y,r,charges:null};if(C.valid(s.bag,p,s.size)){s.bag=C.put(s.bag,p,s.size);s.pending=null;return item.id}}throw Error('no room')}
function move(s,i){if(s.energy<Exp.choiceCost(s,i))assert(Exp.use(s,'water'));assert(Exp.choose(s,i),s.node+' '+i)}
const routes=[[0,4],[1,4],[2,4]];
const paths=[routes[0],routes[1],routes[2],[0,1,2]];
for(let i=0;i<4;i++){
 let s=Exp.start(crew,C,123+i,{},C.defaultSize,'city',known());s.id='map-'+i;
 for(const j of paths[i]){if(s.pending)s.pending=null;move(s,j)}
 assert(s.puzzle);assert.equal(s.puzzle.id,B.story.mapFragments[i]);assert(!Exp.canTravel('caves',known()));
 solve(s);const id=take(s);assert.equal(id,B.story.mapFragments[i]);
 if(s.node==='C05')move(s,1);move(s,0);assert(s.ending);ctx.s=s;
 const r=run('settle(s)');assert.equal(r.unlocked,i===3?'caves':undefined);assert.equal(JSON.parse(saved).owned[id],1);
 run('settle(s)');assert.equal(JSON.parse(saved).owned[id],1);assert.equal(Exp.canTravel('caves',known()),i===3);
}
const retry=Exp.start(crew,C,9,{},C.defaultSize,'city',known());move(retry,0);assert(Exp.choiceBlocked(retry,4));assert(!Exp.choose(retry,4));
const discarded=Exp.start(crew,C,3,{},C.defaultSize,'city',B.story.shards);move(discarded,0);move(discarded,4);solve(discarded);assert(discarded.pending);Exp.finish(discarded,true);assert(!discarded.bag.some(p=>p.id==='map_west'));
const caveGear=[{id:'torch',x:0,y:0,r:0},{id:'rope',x:1,y:0,r:0},{id:'water',x:2,y:0,r:0}];
const cave=Exp.start(caveGear,C,345,{},C.defaultSize,'caves',known());cave.id='core-trip';assert.equal(cave.node,'V01');assert.equal(Exp.choiceCost(cave,2),25);
for(const i of [2,1,0])move(cave,i);assert(cave.puzzle);assert.equal(cave.puzzle.id,'astral_core');solve(cave);assert.equal(take(cave),'astral_core');move(cave,0);ctx.s=cave;assert(run('settle(s)').astralCore);assert.equal(JSON.parse(saved).owned.astral_core,1);assert(!B.prices.astral_core);
assert(cave.events.every(e=>e.startsWith('cave_')));
const next=Exp.start(caveGear,C,345,{},C.defaultSize,'caves',known());move(next,2);move(next,1);assert(Exp.choiceBlocked(next,0));
const discovered=new Set();for(let i=0;i<1800;i++){const s=Exp.start(caveGear,C,Math.imul(i+1,2654435761)>>>0,{},C.defaultSize,'caves',known());move(s,2);move(s,0);const e=LC.entries.find(v=>v.name===s.pending);assert(e&&e.pool==='cavern');discovered.add(e.id);take(s);move(s,2);move(s,0);assert(Exp.reward(s).qualified)}
assert.equal(discovered.size,5);
for(const e of LC.storyItems)assert(fs.existsSync(require('path').join(__dirname,'../assets/items',e.id+'.webp')),e.id);
console.log('PASS: sequential gate, four actual map routes/puzzles/packing, unique settlement, no bypass, cave core, region events, 1800 no-ad cave loot trips, all new story assets');
