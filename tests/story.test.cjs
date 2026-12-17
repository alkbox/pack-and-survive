const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp;
let saved=JSON.stringify({coins:200,xp:100,owned:{coin:1},history:[],paid:{}});
const ctx=vm.createContext({C,Balance,Exp,GameCelebration:require('../celebration.js'),localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},alert:()=>{},placed:[],save:()=>{}});
const run=s=>vm.runInContext(s,ctx);vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);
assert(!Exp.canTravel('city',[]));assert.equal(Exp.start([],C,1,{},C.defaultSize,'city',[]).node,'I01');
const shards=Balance.story.shards;
function solve(s){while(s.puzzle){const p=s.puzzle;if(p.type==='lock'){for(let i=0;i<3;i++)while(s.puzzle.board[i]!==p.target[i])assert(Exp.puzzleMove(s,'rotate',i));assert(Exp.puzzleMove(s,'submit'))}else if(p.type==='mosaic'){const i=p.board.findIndex((v,i)=>v!==i);const j=p.board.indexOf(i);assert(Exp.puzzleMove(s,'tap',i));assert(Exp.puzzleMove(s,'tap',j))}else{const i=p.board.findIndex(v=>v!==0);assert(Exp.puzzleMove(s,'rotate',i))}}}

const gear=[{id:'shovel',x:0,y:0,r:0},{id:'torch',x:1,y:0,r:0},{id:'rope',x:2,y:0,r:0}];
const routes=[[1,4],[2,0,4],[0,1,3]];
for(const [i,route] of routes.entries()){
 const before=JSON.parse(saved);const s=Exp.start(gear,C,1,{},C.defaultSize,'island',Exp.storyKnown(before));s.id='story-'+i;
 for(const j of route){if(s.pending)s.pending=null;assert(Exp.choose(s,j),s.node+' '+j)}
 assert.equal(s.pending,null);assert.equal(s.puzzle.id,shards[i]);assert(!Exp.choose(s,0));solve(s);assert.equal(s.pending,C.get(shards[i]).name);
 assert(!Exp.canTravel('city',Exp.storyKnown(before)));
 const p={id:shards[i],x:3,y:0,r:0,charges:null};s.bag=C.put(s.bag,p,s.size);s.pending=null;
 assert(Exp.choose(s,0));assert.equal(s.ending,'Успешное возвращение');
 ctx.s=s;const reward=run('settle(s)');assert.equal(reward.coins,[145,165,165][i]);assert(reward.qualified);assert.equal(reward.storyProgress.length,1);assert.equal(reward.storyProgress[0].id,'city');assert.deepEqual(Array.from(reward.storyProgress[0].added),[shards[i]]);assert.equal(reward.storyProgress[0].owned.length,i+1);
 assert.equal(JSON.parse(saved).owned[shards[i]],1);
 assert.equal(JSON.parse(saved).history.length,i+1);
 const savedOnce=saved;run('settle(s)');assert.equal(saved,savedOnce);assert.equal(JSON.parse(saved).history.length,i+1);
 assert.equal(Exp.canTravel('city',Exp.storyKnown(JSON.parse(saved))),i===2);
 assert.equal(reward.unlocked,i===2?'city':undefined);
}
const known=Exp.storyKnown(JSON.parse(saved));
const dup=Exp.start(gear,C,2,{},C.defaultSize,'island',known);assert(Exp.choose(dup,1));assert(Exp.choiceBlocked(dup,4));assert(!Exp.choose(dup,4));
const city=Exp.start(gear,C,3,{},C.defaultSize,'city',known);assert.equal(city.node,'C01');assert(Exp.choose(city,1));assert(Exp.choose(city,0));assert.equal(city.pending,'Каменный идол');city.pending=null;assert(Exp.choose(city,1));assert(Exp.choose(city,0));ctx.s={...city,id:'city-trip'};assert.equal(run('settle(s)').coins,35); // empty short city return;
assert.equal(JSON.parse(saved).history[0].region,'city');
const drop=Exp.start(gear,C,2,{},C.defaultSize,'island',[]);assert(Exp.choose(drop,1));assert(Exp.choose(drop,4));assert(drop.puzzle);Exp.finish(drop,true);assert(!drop.bag.some(p=>shards.includes(p.id)));
assert(shards.every(id=>!Balance.prices[id]));
assert.equal(Exp.storyKnown(JSON.parse(saved)).length,3);
console.log('PASS: all three real routes, packed-only settlement, no repeat award, gated city, city route and rewards, legacy profile migration');
