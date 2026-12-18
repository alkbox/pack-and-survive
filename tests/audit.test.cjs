const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const C=require('../inventory.js').Core,Balance=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,LootCatalog=require('../loot-catalog.js').LootCatalog;
// All explicitly referenced graphics/audio and dynamically resolved inventory art.
for(const f of fs.readdirSync(root).filter(f=>/\.(js|css|html)$/.test(f))) {
 for(const m of read(f).matchAll(/assets\/[\w./-]+\.(?:png|webp|jpg|jpeg|mp3|ogg|wav|svg)/g)) assert(fs.existsSync(path.join(root,m[0])),f+': '+m[0]);
}
const v=vm.createContext({window:{LootCatalog}});vm.runInContext(read('visual.js'),v);
for(const id of [...C.items,...C.loot,{id:'seal_complete'},{id:'map_complete'}].map(i=>i.id)) {
 const src=vm.runInContext('itemSrc('+JSON.stringify(id)+')',v).split('?')[0];assert(fs.existsSync(path.join(root,src)),id+': '+src);
}
// Write failures do not publish progress and visual failures cannot undo a committed write.
let fail=false,notices=0,draws=0;const data={},marks=[],depart={};
const ctx=vm.createContext({C,Balance,Exp,console:{warn(){}},localStorage:{getItem:k=>data[k]??null,setItem(k,v){if(fail)throw Error('quota');data[k]=v}},GameUI:{notice(){notices++}},GameAudio:{},GameFeel:{money(){throw Error('visual failure')}},GuideUI:{mark:e=>marks.push(e),get:()=>({status:'active'})},$:()=>depart,window:{addEventListener(){}},placed:[],save(){},render(){}});
vm.runInContext(read('progress.js'),ctx);const run=code=>vm.runInContext(code,ctx);
assert.equal(run('store({...profile,coins:profile.coins+15})'),true);
const coins=run('profile.coins');assert.equal(JSON.parse(data['alkor.pack.profile.v1']??Object.values(data)[0]).coins,coins);
fail=true;assert.equal(run('store({...profile,coins:profile.coins+25})'),false);assert.equal(run('profile.coins'),coins);assert.equal(notices,1);
ctx.drawSpy=()=>draws++;
vm.runInContext(read('journey.js').replace(/GuideUI\.init\(profile,trip\);drawTrip\(\);/,'drawTrip=drawSpy;'),ctx);
run("plannedRegion='island';preparing=true");
assert.equal(run('departTrip()'),false);assert.equal(run('trip'),null);assert.deepEqual(marks,[]);assert.equal(draws,0);
fail=false;run("const key='alkor.pack.inventory.v1';function commitPacking(){};save=()=>false");
assert.equal(run('departTrip()'),false);assert.equal(run('trip'),null);assert.deepEqual(marks,[]);
run('save=()=>true');assert.equal(run('departTrip()'),true);assert.equal(run('trip.encounterVersion'),0);assert.equal(run('departTrip()'),false);assert.deepEqual(marks,['departed']);
run('Exp.finish(trip,true);persistTrip()');
let writes=0;ctx.settleSpy=()=>{writes++;return true};run('settle=settleSpy');
fail=true;assert.equal(run('returnHome(trip)'),false);assert(run('trip.ending'));assert.deepEqual(marks,['departed']);
fail=false;assert.equal(run('returnHome(trip)'),true);assert.equal(run('trip'),null);assert.equal(JSON.parse(data['alkor.pack.expedition.v2']).trip,null);assert.deepEqual(marks,['departed','returned']);
(async()=>{
 const a=vm.createContext({URLSearchParams,location:{search:""},window:{GameAudio:{suspend(){throw Error('audio')},resume(){throw Error('audio')}}}});vm.runInContext(read('rewarded.js'),a);
 const ads=a.window.RewardAds.createAdapter(async()=> 'completed');let grants=0;assert.equal(await ads.request('test',()=>++grants),'granted');assert.equal(ads.busy(),false);assert.equal(await ads.request('test',()=>++grants),'granted');assert.equal(grants,2);
 console.log('PASS: all referenced/dynamic artwork, transactional saves, blocked departure, retry return, duplicate departure, and audio failure isolation');
})().catch(err=>{console.error(err);process.exit(1)});
