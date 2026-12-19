(function(root){
'use strict';
// Provider results must be confirmed by an SDK. Test mode is explicitly opt-in.
function createAdapter(initialProvider=null,initialTest=false){
 let provider=initialProvider,test=initialTest,busy=false;
 return {
  available:()=>typeof provider==='function',isTest:()=>test,busy:()=>busy,
  configure(fn,{testMode=false}={}){if(busy)return false;provider=typeof fn==='function'?fn:null;test=!!testMode;return true},
  async request(placement,grant){
   if(busy)return 'busy';
   if(!provider)return 'unavailable';
   busy=true;try{root.GameAudio?.suspend('ad')}catch(_){}
   try{
    let result=await provider(placement);
    if(result!=='completed')return result==='cancelled'?'cancelled':result==='unavailable'?'unavailable':'error';
    return grant()?'granted':'ineligible';
   }catch(_){return 'error'}finally{busy=false;try{root.GameAudio?.resume('ad')}catch(_){}}
  }
 }
}
const clone=x=>JSON.parse(JSON.stringify(x));
const dayKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
function claims(p){p.adClaims??={};p.adClaims.tripCoins??={};p.adClaims.shopDays??={};return p.adClaims}
const dailyTripLimit=3;
// Claims follow the latest recorded local day within each reward category.
function validDay(day){return typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day}
function dayBlocked(p,day,kind){return !validDay(day)||Object.keys(p.adClaims?.[kind]||{}).some(key=>validDay(key)&&key>day)}
function tripBonusCount(p,day=dayKey()){return p.adClaims?.tripDays?.[day]||0}
function bonusAmount(p,s,id,day=dayKey()){
 if(!s||!['Успешное возвращение','Секретное возвращение'].includes(s.ending)||!p.history.some(t=>t.tripId===id))return 0;
 if(p.paid[id]?.qualified===false)return 0;
 if(!bonusClaimed(p,id)&&(dayBlocked(p,day,'tripDays')||tripBonusCount(p,day)>=dailyTripLimit))return 0;
 const v=p.adClaims?.tripCoins?.[id]??p.paid[id]?.adCoins??p.paid[id]?.coins;return Number.isSafeInteger(v)&&v>0?v:0
}
function bonusClaimed(p,id){return !!p.adClaims?.tripCoins?.[id]}
function grantBonus(p,s,id,day=dayKey()){
 const amount=bonusAmount(p,s,id,day);if(!amount||bonusClaimed(p,id))return null;
 const n=clone(p);claims(n).tripCoins[id]=amount;n.adClaims.tripDays??={};n.adClaims.tripDays[day]=tripBonusCount(n,day)+1;n.coins+=amount;
 n.history.find(t=>t.tripId===id).adBonus=amount;return n
}
function shopClaimed(p,day){return !!p.adClaims?.shopDays?.[day]}
function grantSupply(p,id,max,day){
 if(!['water','med','battery'].includes(id)||dayBlocked(p,day,'shopDays')||shopClaimed(p,day)||!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(p.supplies[id])||p.supplies[id]<0||p.supplies[id]>=max)return null;
 const n=clone(p);n.supplies[id]=max;claims(n).shopDays[day]=id;return n
}
const support={energy:{threshold:45,amount:20,label:'Энергия'},hp:{threshold:65,amount:15,label:'Здоровье'}};
function canSupport(s,id){const t=support[id];return !!(s&&t&&!s.ending&&!s.adSupport&&Number.isFinite(s[id])&&s[id]<=t.threshold)}
function grantSupport(s,id){
 if(!canSupport(s,id))return null;const t=support[id],n=clone(s),delta=Math.min(100,n[id]+t.amount)-n[id];
 n[id]+=delta;n.adSupport={resource:id,amount:delta};n.log.push('Помощь экспедиции: '+t.label+' +'+delta);return n
}
const messages={granted:'Награда получена.',cancelled:'Просмотр отменён. Награда не начислена.',error:'Просмотр не подтверждён. Награда не начислена.',unavailable:'Видео сейчас недоступно. Можно продолжить без него.',busy:'Дождись завершения текущего просмотра.',ineligible:'Награда уже получена, недоступна или её не удалось сохранить.'};
function testProvider(placement){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');d.className='reward-dialog';
  const h=document.createElement('h2');h.textContent='Тест рекламной награды';d.append(h);
  const p=document.createElement('p');p.textContent='Реальное видео не воспроизводится. Выбери результат симуляции для проверки начисления.';d.append(p);
  const actions=document.createElement('div');actions.className='reward-dialog-actions';d.append(actions);
  let done=false;function finish(result){if(done)return;done=true;d.close();d.remove();resolve(result)}
  for(const [label,result] of [['Подтвердить просмотр (тест)','completed'],['Отменить просмотр','cancelled'],['Симулировать ошибку','error']]){
   const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>finish(result);actions.append(b)
  }
  d.addEventListener('cancel',e=>{e.preventDefault();finish('cancelled')});
  d.addEventListener('close',()=>{if(!done)finish('cancelled')});
  document.body.append(d);
  try{d.showModal()}catch(_){d.remove();resolve('error')}
 })
}
const adapter=createAdapter();
if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('rewardTest')==='1'&&typeof HTMLDialogElement!=='undefined')adapter.configure(testProvider,{testMode:true});
root.RewardAds=Object.assign(adapter,{createAdapter,dayKey,dayBlocked,dailyTripLimit,tripBonusCount,bonusAmount,bonusClaimed,grantBonus,shopClaimed,grantSupply,support,canSupport,grantSupport,messages});
})(typeof module==='object'?module.exports:window);
