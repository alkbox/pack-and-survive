const assert=require('node:assert/strict');
const fs=require('node:fs');
const {GameUICore:{createUI}}=require('../game-ui.js');
const ids=['game-modal','game-modal-title','game-modal-message','game-modal-accept','game-modal-cancel','game-modal-icon'];
function fixture(fallback=false){
 const el=Object.fromEntries(ids.map(id=>[id,{dataset:{},hidden:false,textContent:'',focus(){this.focused=(this.focused||0)+1}}]));
 const events={};const dialog=el['game-modal'];dialog.open=false;dialog.addEventListener=(name,fn)=>events[name]=fn;
 dialog.close=()=>{dialog.open=false;events.close?.()};if(!fallback)dialog.showModal=()=>{dialog.open=true};
 let confirms=0,alerts=0,allow=false;const opener={isConnected:true,focus(){this.focused=true}};
 const ui=createUI({document:{getElementById:id=>el[id],activeElement:opener},confirm:()=>{confirms++;return allow},alert:()=>alerts++});
 return {el,dialog,events,ui,opener,allow(){allow=true},get confirms(){return confirms},get alerts(){return alerts}};
}
const f=fixture();let calls=0;
assert(f.ui.ask('Оставить находку?',()=>calls++,{title:'Оставить?',accept:'Оставить',danger:true}));
assert(f.dialog.open);assert.equal(calls,0);assert.equal(f.dialog.dataset.tone,'danger');assert.equal(f.el['game-modal-cancel'].focused,1);
assert(!f.ui.ask('Повтор',()=>calls++));f.el['game-modal-cancel'].onclick();assert(!f.dialog.open);assert.equal(calls,0);assert(f.opener.focused);
f.ui.ask('Оставить?',()=>calls++);f.el['game-modal-accept'].onclick();f.el['game-modal-accept'].onclick();assert.equal(calls,1);
f.ui.ask('Оставить?',()=>calls++);let prevented=false;f.events.cancel({preventDefault:()=>{prevented=true}});assert(prevented);assert.equal(calls,1);assert(!f.dialog.open);
f.ui.notice('Не сохранено',{danger:true});assert(f.el['game-modal-cancel'].hidden);assert.equal(f.el['game-modal-accept'].textContent,'Понятно');f.el['game-modal-accept'].onclick();
f.ui.ask('Оставить?',()=>{calls++;f.ui.notice('Сохранено')});f.el['game-modal-accept'].onclick();assert.equal(calls,2);assert(f.dialog.open);assert.equal(f.el['game-modal-message'].textContent,'Сохранено');f.el['game-modal-accept'].onclick();assert(!f.dialog.open);
f.ui.notice('Детали экспоната',{title:'Монета',art:'assets/items/coin.png'});assert.equal(f.dialog.dataset.presentation,'exhibit');assert.equal(f.el['game-modal-icon'].src,'assets/items/coin.png');f.el['game-modal-accept'].onclick();f.ui.ask('Продать?',()=>{}, {danger:true});assert.equal(f.dialog.dataset.presentation,'default');assert.equal(f.el['game-modal-icon'].src,'assets/ui/hud/lock.webp');f.el['game-modal-cancel'].onclick();
const g=fixture(true);assert(!g.ui.ask('Нет',()=>calls++));g.allow();assert(g.ui.ask('Да',()=>calls++));assert.equal(calls,3);g.ui.notice('Сообщение');assert.equal(g.confirms,2);assert.equal(g.alerts,1);
const index=fs.readFileSync(require.resolve('../index.html'),'utf8');for(const id of ids)assert(index.includes('id="'+id+'"'));assert(index.indexOf('game-ui.js')<index.indexOf('journey.js'));assert(index.includes('controls.css?v=020a23ui'));
console.log('PASS: modal consent, cancel, Escape, duplicate clicks, focus restoration, notice, chained notice and legacy fallback');
