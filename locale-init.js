(function(){
'use strict';
let storage;
try{storage=window.localStorage}catch(_){}
const ui=window.I18n.create({document:window.document,navigator:window.navigator,storage,MutationObserver:window.MutationObserver});
ui.init();
})();
