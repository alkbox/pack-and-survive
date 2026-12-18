const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../saves.js').SaveCore,C=require('../inventory.js').Core,B=require('../balance.js').Balance,Exp=require('../expedition.js').Exp,Puzzles=require('../puzzles.js').Puzzles;
const pk='alkor.pack.home.v1',ek='alkor.pack.expedition.v2',ik='alkor.pack.inventory.v1';
let data={},failKey=null;const storage={getItem:k=>data[k]??null,setItem(k,v){if(failKey===k)throw Error('quota');data[k]=v}};
const raw={coins:200,xp:5,owned:{ring:1},history:[],bags:[0]};
const defaults={coins:0,xp:0,owned:{},seen:{},delivered:{},collections:{},paid:{},supplies:{water:2},upgrades:{},gear:{},puzzleHints:{},daily:{reserve:{}},adClaims:{tripCoins:{},shopDays:{}},history:[],bags:[0],activeBag:0};
const validate=x=>S.profile(x,defaults,B,C),tripValidate=x=>S.expedition(x,C,B,Exp,Puzzles),invValidate=x=>S.inventory(x,C,C.defaultSize);
let a=S.create(storage);data[pk]=JSON.stringify(raw);assert.equal(a.read(pk,validate).coins,200);assert.equal(a.status(pk),'ok');assert.equal(data[a.backupKey(pk)],data[pk]);
assert(a.write(pk,{...a.last(pk),coins:250},validate));assert.equal(JSON.parse(data[pk])._saveSchema,1);assert.equal(JSON.parse(data[a.backupKey(pk)]).coins,250);
data[pk]='{bad json';a=S.create(storage);assert.equal(a.read(pk,validate).coins,250);assert.equal(a.status(pk),'recovered');assert(a.write(pk,{...a.last(pk),coins:260},validate));assert.equal(a.status(pk),'ok');
data[pk]=JSON.stringify({_saveSchema:9,coins:9000});a=S.create(storage);assert.equal(a.read(pk,validate),undefined);assert.equal(a.status(pk),'future');assert(!a.write(pk,raw,validate));assert.equal(JSON.parse(data[pk]).coins,9000);
data[pk]='bad';data[a.backupKey(pk)]='bad too';a=S.create(storage);assert.equal(a.read(pk,validate),undefined);assert(a.blocked(pk));assert(!a.write(pk,raw,validate));assert.equal(data[pk],'bad');
// Race protection: a second tab cannot overwrite the first tab's committed progress.
data={};const first=S.create(storage),second=S.create(storage);first.read(pk,validate);second.read(pk,validate);
assert(first.write(pk,raw,validate));assert(!second.write(pk,{...raw,coins:999},validate));assert.equal(second.status(pk),'conflict');assert.equal(JSON.parse(data[pk]).coins,200);
assert.equal(second.read(pk,validate).coins,200);assert(second.write(pk,{...raw,coins:230},validate));
// Main write is authoritative even when backup quota is full; reject actual write failure.
failKey=first.backupKey(pk);first.read(pk,validate);assert(first.write(pk,{...raw,coins:300},validate));assert.equal(first.status(pk),'backupError');
failKey=pk;assert(!first.write(pk,{...raw,coins:400},validate));assert.equal(first.last(pk).coins,300);assert.equal(JSON.parse(data[pk]).coins,300);failKey=null;
// Restore a real active expedition, including an in-progress puzzle.
const t=Exp.start([{id:'shovel',x:0,y:0,r:0}],C,31);assert(Exp.choose(t,1));assert(Exp.choose(t,4));assert(t.puzzle);Exp.puzzleMove(t,'rotate',0);
const before=JSON.stringify(t);assert(first.write(ek,{version:2,trip:t},tripValidate));data[ek]='broken';a=S.create(storage);assert.deepEqual(a.read(ek,tripValidate).trip.puzzle,JSON.parse(before).puzzle);assert.equal(a.status(ek),'recovered');
assert(a.write(ek,{version:2,trip:null},tripValidate));data[ek]='broken';assert.equal(S.create(storage).read(ek,tripValidate).trip,null);
assert.throws(()=>tripValidate({version:2,trip:{...t,hp:500}}));assert.throws(()=>tripValidate({version:2,trip:{...t,bag:[t.bag[0],t.bag[0]]}}));
assert(first.write(ik,{version:1,placed:[{id:'rope',x:0,y:0,r:0}]},invValidate));data[ik]='broken';assert.equal(S.create(storage).read(ik,invValidate).placed[0].id,'rope');
const receipt={coins:100,xp:60,qualified:true};assert.deepEqual(validate({...raw,history:[{tripId:'paid-1',reward:receipt}]}).paid['paid-1'],receipt);
// Real settlement in two browser-like contexts shares a single persistent ledger.
data={};data[pk]=JSON.stringify({coins:200,xp:0,owned:{},history:[],supplies:{water:2}});
function context(){const ctx=vm.createContext({C,Core:C,Balance:B,Exp,Puzzles,SaveCore:S,SaveManager:S.create(storage),localStorage:storage,alert(){},placed:[],save(){}});vm.runInContext(fs.readFileSync(require.resolve('../progress.js'),'utf8'),ctx);return ctx}
const x=context(),y=context(),trip=Exp.start([{id:'water',x:0,y:0,r:0}],C,3);trip.id='settlement';trip.departureSupplies=['water'];trip.bag[0].charges=1;Exp.finish(trip,true);
x.s=trip;y.s=trip;vm.runInContext('settle(s)',x);vm.runInContext('settle(s)',y);const final=JSON.parse(data[pk]);assert.equal(final.history.length,1);assert.equal(final.supplies.water,1);assert(final.paid.settlement);
console.log('PASS: migration, backups, damaged/future save protection, stale tab rejection, quota handling, active puzzle and bag recovery, no revived completed trip, shared receipt ledger, supply snapshot');
