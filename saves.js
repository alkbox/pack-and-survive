(function(root){
'use strict';
const SCHEMA=1,record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),integer=v=>Number.isSafeInteger(v)&&v>=0;
const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
function invalid(message='invalid save'){throw Error(message)}
function future(){const e=Error('newer save version');e.future=true;throw e}
function profile(raw,defaults,B,C){
 if(!record(raw))invalid();if(raw._saveSchema>SCHEMA)future();
 const d=copy(defaults),out={...d,...raw,_saveSchema:SCHEMA};
 for(const k of ['coins','xp'])if(!integer(out[k]))invalid(k);
 for(const k of ['owned','seen','delivered','collections','paid','supplies','upgrades','gear','puzzleHints','daily','adClaims'])if(!record(out[k]))invalid(k);
 if(!Array.isArray(out.history)||!out.history.every(record)||!Array.isArray(out.bags))invalid('history/bags');
 out.supplies={...d.supplies,...out.supplies};out.upgrades={...out.upgrades};
 for(const [id,n] of Object.entries(out.owned))if(!integer(n))invalid('owned '+id);
 for(const [id,n] of Object.entries(out.supplies))if(!integer(n))invalid('supply '+id);
 for(const [id,n] of Object.entries(out.upgrades))if(!integer(n)||!(B.upgrades[id])||n>1+(B.levels[id]?.length||0))invalid('upgrade '+id);
 if(!out.bags.every(i=>integer(i)&&!!B.bags[i]))invalid('bag');
 out.bags=[...new Set([0,...out.bags])];if(!out.bags.includes(out.activeBag))out.activeBag=0;
 if(out.daily.reserve!==undefined&&!record(out.daily.reserve))invalid('daily reserve');
 out.daily={...d.daily,...out.daily,reserve:{...d.daily.reserve,...out.daily.reserve}};
 out.adClaims={...d.adClaims,...out.adClaims};for(const k of ['tripCoins','shopDays','tripDays']){if(k in out.adClaims&&!record(out.adClaims[k]))invalid('ad '+k)}
 if(out.extras!==undefined){if(!record(out.extras))invalid('extras');for(const k of ['owned','active'])if(out.extras[k]!==undefined&&!record(out.extras[k]))invalid('extras '+k)}
 if(out.mastery!==undefined&&(!record(out.mastery)||(out.mastery.lastWeek!==undefined&&(typeof out.mastery.lastWeek!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(out.mastery.lastWeek)))))invalid('mastery');
 if(out.achievements!==undefined){
  const a=out.achievements;if(!record(a)||a.claimed!==undefined&&(!record(a.claimed)||Object.values(a.claimed).some(v=>typeof v!=='boolean'))||a.active!==undefined&&a.active!==null&&typeof a.active!=='string')invalid('achievements');
 }
 // A journal receipt is an independent proof of settlement, even in old saves.
 for(const t of out.history)if(typeof t.tripId==='string'&&record(t.reward)&&integer(t.reward.coins)&&integer(t.reward.xp)&&!Object.hasOwn(out.paid,t.tripId))out.paid[t.tripId]=t.reward;
 for(const r of Object.values(out.paid))if(!record(r)||!integer(r.coins)||!integer(r.xp))invalid('paid receipt');
 return out
}
function inventory(raw,C,size){
 if(!record(raw))invalid();if(raw.version>1)future();if(raw.version!==1)invalid();
 return {version:1,placed:C.restore(JSON.stringify(raw),size)}
}
function expedition(raw,C,B,Exp,Puzzles){
 if(!record(raw))invalid();if(raw.version>2)future();if(raw.version!==2)invalid();
 if(raw.trip===null)return {version:2,trip:null};
 const s=raw.trip;if(!record(s)||!Object.hasOwn(Exp.nodes,s.node)||!Array.isArray(s.bag))invalid('expedition');
 if(!integer(s.hp)||s.hp>100||!integer(s.energy)||s.energy>100||!Array.isArray(s.log))invalid('meters/log');
 const size=s.size||C.defaultSize;if(!record(size)||!B.bags.some(b=>b.w===size.w&&b.h===size.h))invalid('size');
 const bag=[];
 for(const rawPiece of s.bag){if(!record(rawPiece)||!C.get(rawPiece.id)||bag.some(p=>p.id===rawPiece.id)||!C.valid(bag,rawPiece,size))invalid('piece');
  const p={...rawPiece,charges:rawPiece.charges===undefined?C.get(rawPiece.id).charges:rawPiece.charges};if(p.charges!==null&&!integer(p.charges))invalid('charges');bag.push(p)}
 if(s.region!==undefined&&!Object.hasOwn(B.story.regions,s.region))invalid('region');
 if(s.pending!=null&&!C.loot.some(i=>i.name===s.pending))invalid('pending');
 if(s.ending!=null&&!['Успешное возвращение','Секретное возвращение','Досрочное возвращение','Эвакуация','Экспедиция провалена'].includes(s.ending))invalid('ending');
 for(const k of ['events','explored','discovered','knownShards','deliveredFinds','extraCharts','puzzlesSolved'])if(s[k]!==undefined&&!Array.isArray(s[k]))invalid(k);
 if(s.special!=null){const special=typeof module==='object'?require('./special-routes').SpecialExpedition:window.SpecialExpedition;if(!special.valid(s.special)||s.special.region!==s.region)invalid('special expedition')}
 if(s.puzzle!=null){
  const q=s.puzzle,d=Puzzles?.definition(q);if(!record(q)||!d||d.type!==q.type||!Array.isArray(q.board)||!Array.isArray(q.initial)||!Array.isArray(q.target))invalid('puzzle');
  if(q.type==='slide'||q.type==='pipes'){if(!Puzzles.validVariant(q))invalid('puzzle variant')}else{
  const [length,max]=({lock:[3,3],rings:[3,3],mosaic:[4,3],lights:[9,1],sequence:[5,5]})[q.type];
  for(const a of [q.board,q.initial,q.target])if(!a.every(v=>integer(v)&&v<=max)||a.length>length||(q.type!=='sequence'&&a.length!==length))invalid('puzzle board');
  if(q.target.length!==length)invalid('puzzle target');
  }
 }
 return {version:2,trip:{...s,size,bag,region:s.region||'island'}}
}
function create(storage){
 const states=new Map(),backupKey=k=>k+'.backup';
 function parse(raw,validate){return validate(JSON.parse(raw))}
 function read(key,validate){
  let raw,backup;
  try{raw=storage.getItem(key);backup=storage.getItem(backupKey(key))}catch(e){states.set(key,{status:'unavailable',blocked:true});return undefined}
  if(raw!=null){try{const value=parse(raw,validate);const next={status:'ok',raw,value,blocked:false};states.set(key,next);if(backup!==raw){try{storage.setItem(backupKey(key),raw)}catch(e){next.status='backupError'}}return copy(value)}catch(e){if(e.future){states.set(key,{status:'future',raw,blocked:true});return undefined}}}
  if(backup!=null){try{const value=parse(backup,validate);states.set(key,{status:'recovered',raw,value,blocked:false});return copy(value)}catch(e){if(e.future){states.set(key,{status:'future',raw,blocked:true});return undefined}}}
  const bad=raw!=null||backup!=null;states.set(key,{status:bad?'corrupt':'empty',raw,blocked:bad});return undefined
 }
 function write(key,value,validate){
  if(!states.has(key))read(key,validate);const previous=states.get(key);
  if(previous.blocked)return false;
  let normalized,encoded;try{normalized=validate(copy(value));encoded=JSON.stringify(normalized)}catch(e){return false}
  try{
   if(storage.getItem(key)!==previous.raw){previous.status='conflict';previous.blocked=true;return false}
   storage.setItem(key,encoded);
  }catch(e){previous.status='writeError';return false}
  const next={status:'ok',raw:encoded,value:normalized,blocked:false};states.set(key,next);
  // Commit primary first. A quota error in the redundant copy cannot undo a successful save.
  try{storage.setItem(backupKey(key),encoded)}catch(e){next.status='backupError'}
  return true
 }
 const status=k=>states.get(k)?.status||'empty';
 const issues=()=>[...states.entries()].filter(([,v])=>!['ok','empty'].includes(v.status)).map(([key,v])=>({key,status:v.status}));
 return {read,write,status,issues,blocked:key=>!!states.get(key)?.blocked,last:key=>copy(states.get(key)?.value),backupKey}
}
root.SaveCore={create,profile,inventory,expedition,SCHEMA};
if(typeof window!=='undefined'){let storage;try{storage=window.localStorage}catch(e){storage={getItem(){throw e},setItem(){throw e}}}root.SaveManager=create(storage)}
})(typeof module==='object'?module.exports:window);
