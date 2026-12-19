(function(root){
'use strict';
const languages=[['ru','Русский'],['en','English'],['de','Deutsch'],['fr','Français'],['es','Español'],['pt','Português (Brasil)'],['it','Italiano'],['tr','Türkçe']];
const key='alkor.pack.language.v1',codes=languages.map(x=>x[0]),cyr=/[А-Яа-яЁё]/;
const table=new Map();let keys=[];const patterns=new Map(),translationCache=new Map(),cacheLimit=1024;
function add(rows){translationCache.clear();for(const line of rows.trim().split('\n')){if(!line.trim()||line.startsWith('#'))continue;const [ru,...values]=line.split('|');if(ru&&values[0])table.set(ru,values)}keys=[...table.keys()].sort((a,b)=>b.length-a.length)}
// Full-sentence dynamic templates preserve grammar and allow languages to reorder arguments.
const templates=[];
function addTemplates(rows){
 translationCache.clear();
 for(const line of rows.trim().split('\n')){
  if(!line.trim()||line.startsWith('#'))continue;
  const [source,...values]=line.split('|');if(!source||values.length!==7)continue;
  const args=[],escape=v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  let pattern='',pos=0;
  for(const m of source.matchAll(/\{(\d+)\}/g)){pattern+=escape(source.slice(pos,m.index))+'(.+?)';args.push(Number(m[1]));pos=m.index+m[0].length}
  if(!args.length)continue;
  pattern+=escape(source.slice(pos));templates.push({re:new RegExp('^'+pattern+'$','s'),args,values});
 }
}
function language(value){const code=String(value||'').toLowerCase().split(/[-_]/)[0];return codes.includes(code)?code:null}
function selectLanguage(storage,prefs=[]){try{const saved=language(storage?.getItem(key));if(saved)return saved}catch(_){}return prefs.map(language).find(Boolean)||'en'}
function translate(text,lang){
 if(typeof text!=='string'||lang==='ru'||!cyr.test(text)||text.length>512)return translateUncached(text,lang);
 const cacheKey=lang+'\0'+text;
 if(translationCache.has(cacheKey)){const hit=translationCache.get(cacheKey);translationCache.delete(cacheKey);translationCache.set(cacheKey,hit);return hit}
 const value=translateUncached(text,lang);translationCache.set(cacheKey,value);
 if(translationCache.size>cacheLimit)translationCache.delete(translationCache.keys().next().value);
 return value
}
function translateUncached(text,lang){
 if(typeof text!=='string'||lang==='ru'||!cyr.test(text))return text;
 const index=codes.indexOf(lang)-1;if(index<0)return text;
 const value=row=>row?.[index]||row?.[0];
 const direct=value(table.get(text.trim()));if(direct)return text.replace(text.trim(),()=>direct);
 for(const t of templates){
  const found=t.re.exec(text.trim());if(!found)continue;
  const args={};t.args.forEach((id,i)=>args[id]=translate(found[i+1],lang));
  const result=t.values[index].replace(/\{(\d+)\}/g,(m,id)=>args[id]??m);
  if(!cyr.test(result))return text.replace(text.trim(),()=>result);
 }
 // Turkish places the referenced symbol before the postposition, not after it.
 if(lang==='tr'&&text.includes('открывает путь.')){
  const sequence=text.replace(/([А-Яа-яЁё]+) сразу после символа «([А-Яа-яЁё]+)»\./g,(_,a,b)=>'«'+translate(b,lang)+'» sembolünden hemen sonra '+translate(a,lang)+' gelir.')
    .replace(/([А-Яа-яЁё]+) следует за символом «([А-Яа-яЁё]+)»\./g,(_,a,b)=>'«'+translate(b,lang)+'» sembolünden sonra '+translate(a,lang)+' gelir.');
  if(sequence!==text)return translate(sequence,lang);
 }
 // Dynamic labels retain their numbers and punctuation. Longer complete phrases precede single words.
 let output=text;

 for(const k of keys){
  if(!output.includes(k))continue;
  let re=patterns.get(k);if(!re){const escaped=k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');re=new RegExp('(?<![А-Яа-яЁё])'+escaped+'(?![А-Яа-яЁё])','g');patterns.set(k,re)}
  const v=value(table.get(k));if(v)output=output.replace(re,()=>v)
 }
 return cyr.test(output)?text:output
}
function create(env){
 let lang=selectLanguage(env.storage,env.navigator?.languages||[env.navigator?.language]),originals=new WeakMap(),attrs=new WeakMap(),observer;
 const attrNames=['title','aria-label','alt','placeholder'];
 function visit(node,force=false){
  if(node.nodeType===3){if(node.parentElement?.closest?.('[data-no-i18n]'))return;const raw=node.nodeValue||'',old=originals.get(node);if(old&&raw===old.last&&!force)return;const source=old&&raw===old.last?old.source:raw;if(!cyr.test(source)){originals.delete(node);return}const next=translate(source,lang);originals.set(node,{source,last:next});if(raw!==next)node.nodeValue=next;return}
  if(node.nodeType!==1&&node.nodeType!==9&&node.nodeType!==11)return;
  if(['SCRIPT','STYLE','TEXTAREA'].includes(node.tagName)||node.hasAttribute?.('data-no-i18n'))return;
  if(node.nodeType===1){const map=attrs.get(node)||new Map();for(const name of attrNames){const raw=node.getAttribute(name);if(raw===null){map.delete(name);continue}const old=map.get(name);if(old&&raw===old.last&&!force)continue;const source=old&&raw===old.last?old.source:raw;if(!cyr.test(source)){map.delete(name);continue}const next=translate(source,lang);map.set(name,{source,last:next});if(raw!==next)node.setAttribute(name,next)}attrs.set(node,map)}
  for(const child of Array.from(node.childNodes||[]))visit(child,force)
 }
 function set(next){next=language(next);if(!next)return false;lang=next;try{env.storage?.setItem(key,lang)}catch(_){}env.document.documentElement.lang=lang==='pt'?'pt-BR':lang;const select=env.document.getElementById('game-language');if(select)select.value=lang;visit(env.document.body,true);return true}
 function init(){const doc=env.document,select=doc.getElementById('game-language');if(select){select.value=lang;select.onchange=()=>set(select.value)}doc.documentElement.lang=lang==='pt'?'pt-BR':lang;visit(doc.body,true);
  observer=new env.MutationObserver(records=>{for(const r of records){if(r.type==='childList')for(const node of r.addedNodes)visit(node);else visit(r.target)}});observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrNames})}
 return {init,set,language:()=>lang,visit}
}
root.I18n={languages,add,addTemplates,translate,create,selectLanguage,language,key,coverage:()=>table.size,cacheSize:()=>translationCache.size};
})(typeof module==='object'?module.exports:window);
