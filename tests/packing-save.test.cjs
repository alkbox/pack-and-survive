const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Core=require('../inventory.js').Core,SaveCore=require('../saves.js').SaveCore;
const key='alkor.pack.inventory.v1',data={},warning={textContent:'',hidden:true};
let fail=false;
const storage={getItem:k=>data[k]??null,setItem(k,v){if(fail&&k===key)throw Error('quota');data[k]=v}};
const context=vm.createContext({Core,SaveCore,SaveManager:SaveCore.create(storage),localStorage:storage,activeBag:()=>Core.defaultSize,document:{getElementById:id=>{assert.equal(id,'saveinfo');return warning}}});
const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
vm.runInContext(app.slice(0,app.indexOf('function msg(t)')),context);
const run=code=>vm.runInContext(code,context),snapshot=()=>run('JSON.stringify(placed)');
assert(run("commitPacking([{id:'rope',x:0,y:0,r:0}])"));
const original=snapshot();assert.equal(JSON.stringify(JSON.parse(data[key]).placed),original);
fail=true;
for(const action of ["commitPacking([])","commitPacking([{id:'rope',x:0,y:1,r:0}])","commitPacking([...placed,{id:'compass',x:3,y:3,r:0}])"]){
 assert.equal(run(action),false);assert.equal(snapshot(),original);assert.equal(warning.hidden,false);assert.equal(JSON.stringify(JSON.parse(data[key]).placed),original);
}
fail=false;assert(run("commitPacking([...placed,{id:'compass',x:3,y:3,r:0}])"));assert.equal(warning.hidden,true);
const latest=snapshot(),other=SaveCore.create(storage),validate=x=>SaveCore.inventory(x,Core,Core.defaultSize);
other.read(key,validate);assert(other.write(key,{version:1,placed:[]},validate));
assert.equal(run('commitPacking([])'),false);assert.equal(snapshot(),latest);assert.equal(JSON.parse(data[key]).placed.length,0);assert.equal(run('SaveManager.status(key)'), 'conflict');
assert.equal(run('save()'),false);
console.log('PASS: packing placement/removal/rotation failure rollback, successful retry, cross-tab protection, and no overwrite of external storage');
