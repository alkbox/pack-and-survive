const ek='alkor.pack.expedition.v2';let trip=null, pick=null, angle=0;try{const raw=localStorage.getItem(ek);if(raw){const t=JSON.parse(raw);if(t.version===2&&Exp.nodes[t.trip.node]&&Array.isArray(t.trip.bag))trip=Exp.init(t.trip)}}catch(e){}
function persistTrip(next=trip){try{localStorage.setItem(ek,JSON.stringify({version:2,trip:next}));return true}catch(e){return false}}
function drawTrip(){ $('home').hidden=!!trip||preparing;$('prep').hidden=!!trip||!preparing;if(!trip&&!preparing)drawHome();$('journey').hidden=!trip;if(!trip)return;const s=trip,size=s.size||C.defaultSize,j=$('journey');j.replaceChildren();function add(tag,t,parent=j){const e=document.createElement(tag);e.textContent=t;parent.append(e);return e}function btn(t,fn,parent=j,disabled=false){const b=add('button',t,parent);b.disabled=disabled;b.onclick=fn;return b}function update(){const ok=persistTrip();drawTrip();if(!ok)add('p','Сохранение недоступно.')}function select(id){pick=id;angle=s.bag.find(p=>p.id===id)?.r||0;drawTrip()}function place(x,y){if(s.ending||!pick)return;const old=s.bag.find(p=>p.id===pick);const pending=C.loot.find(i=>i.name===s.pending);if(!old&&pending?.id!==pick)return;const p={id:pick,x,y,r:angle,charges:old?old.charges:null};const next=C.put(s.bag,p,size);if(next===s.bag){notice.textContent='Не помещается. Прежнее положение сохранено.';return}s.bag=next;if(!old){s.log.push('Упаковано: '+pending.name);s.pending=null}pick=null;update()}
add('h1',s.ending||Exp.nodes[s.node][0]);const meters=add('div','');meters.className='meters';for(const [label,v] of [['Здоровье',s.hp],['Энергия',s.energy]]){const d=add('div',label+' '+v+'/100',meters);const p=add('progress','',d);p.max=100;p.value=v}if(s.adSupport)add('p','Помощь уже получена: '+RewardAds.support[s.adSupport.resource]?.label+' +'+s.adSupport.amount);add('p',Exp.nodes[s.node][1]);if(s.events?.length){const last=Balance.events.find(e=>e.id===s.events[s.events.length-1]);if(last)add('p','Последнее случайное событие: '+last.text)}const choices=add('div','');choices.className='choices';if(!s.ending){if(s.pending){const item=C.loot.find(i=>i.name===s.pending);add('h2','Находка: '+item.name,choices);const found=add('img','',choices);found.src=itemSrc(item.id);found.alt=item.name;found.style.cssText='max-width:100%;height:100px;object-fit:contain;margin:auto';add('p',`${item.w}×${item.h} клетки. Освободи место или оставь находку.`,choices);btn('Упаковать находку',()=>select(item.id),choices);btn('Оставить находку',()=>{if(confirm('Оставить '+s.pending+'?')){s.log.push('Оставлено: '+s.pending);s.pending=null;pick=null;update()}},choices)}else Exp.nodes[s.node][2].forEach(([label,next,e,h=0,id],i)=>{const unavailable=id&&!Exp.has(s,id);btn(label+' · −'+e+' энергии'+(h?' · −'+h+' здоровья':'')+(id?' · '+C.get(id).name:'')+(unavailable?' (нет предмета)':''),()=>{if(Exp.choose(s,i)){pick=null;update()}},choices,!!unavailable||s.energy<e)});const controls=add('div','');controls.className='controls';for(const [id,label,disabled] of [['provisions','Консервы (+20 энергии, +10 здоровья)',s.energy===100&&s.hp===100],['water','Вода (+30)',s.energy===100],['med','Аптечка (+35)',s.hp===100],['battery','Батарейки',!s.bag.some(p=>p.id==='torch'&&p.charges<Exp.torchLimit(s))]])btn(label,()=>{if(Exp.use(s,id)){pick=null;update()}},controls,disabled||!Exp.has(s,id));btn('Досрочно вернуться',()=>{if(confirm('Завершить экспедицию? Неупакованная находка останется здесь.')){Exp.finish(s,true);pick=null;update()}},controls)}
if(!s.ending&&RewardAds.available()&&Object.keys(RewardAds.support).some(id=>RewardAds.canSupport(s,id))){
 const box=add('section','',j);box.className='reward-card';
 add('h3',RewardAds.isTest()?'Тест видео: помощь экспедиции':'Помощь экспедиции',box);
 add('p','Одна необязательная помощь за поездку.',box);
 const status=add('p','',box);status.className='reward-status';status.setAttribute('role','status');
 for(const [id,t] of Object.entries(RewardAds.support))if(RewardAds.canSupport(s,id)){
  const b=btn(t.label+' +'+t.amount,async()=>{
   if(b.disabled)return;b.disabled=true;const result=await RewardAds.request('trip_support:'+id,()=>{
    if(trip!==s)return false;const n=RewardAds.grantSupport(s,id);if(!n||!persistTrip(n))return false;trip=n;return true
   });
   if(result==='granted')drawTrip()
   else{b.disabled=false;status.textContent=RewardAds.messages[result]}
  },box);b.className='reward-button'
 }
}
add('h2','Чемодан · '+s.bag.reduce((n,p)=>{const [w,h]=C.dims(p.id,p.r);return n+w*h},0)+'/'+(size.w*size.h));const board=add('div','');board.className='board';frameBoard(board,size);for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){const b=btn('',()=>place(x,y),board,!!s.ending);b.className='cell';b.setAttribute('aria-label',`Клетка ${x+1}, ${y+1}`)}for(const p of s.bag){const item=C.get(p.id),e=add('div',item.name+(p.charges===null?'':' · '+p.charges),board);e.className='piece'+(pick===p.id?' selected':'');e.style.background=item.color;decoratePiece(e,p,item);position(e,p.x,p.y,...C.dims(p.id,p.r),size);if(!s.ending)e.onclick=()=>select(p.id)}const notice=add('p',pick?'Выбрано: '+C.get(pick).name+' · '+C.dims(pick,angle).join('×')+'. Нажми свободную клетку.':'Выбери предмет для перемещения.');if(!s.ending){const c=add('div','');c.className='controls';btn('Повернуть 90°',()=>{angle=(angle+1)%4;drawTrip()},c,!pick);btn('Оставить выбранное',()=>{if(confirm('Оставить '+C.get(pick).name+'?')){s.log.push('Оставлено: '+C.get(pick).name);s.bag=s.bag.filter(p=>p.id!==pick);pick=null;update()}},c,!s.bag.some(p=>p.id===pick))}add('h2',s.ending?'Привезённые находки':'Упакованные находки');add('p',s.bag.filter(p=>C.get(p.id).loot).map(p=>C.get(p.id).name).join(', ')||'Нет');add('h2','Журнал решений');for(const l of s.log)add('p',l);if(s.ending){const reward=settle(s);add('p',reward?'Награда: '+reward.coins+' монет, '+reward.xp+' опыта.':'Не удалось сохранить награду.');
 const id=tripKey(s),amount=RewardAds.bonusAmount(profile,s,id);
 if(amount&&RewardAds.available()){
  const box=add('section','',j);box.className='reward-card';
  add('h3',RewardAds.isTest()?'Тест видео: двойная награда':'Двойная награда',box);
  if(RewardAds.bonusClaimed(profile,id))add('p','Бонус получен: +'+amount+' монет. Всего '+(reward.coins+amount)+' монет.',box);
  else{
   add('p','Дополнительно +'+amount+' монет. Опыт и находки не удваиваются.',box);
   const status=add('p','',box);status.className='reward-status';status.setAttribute('role','status');
   const b=btn('Получить +'+amount+' монет',async()=>{
    if(b.disabled)return;b.disabled=true;const result=await RewardAds.request('trip_coins',()=>{
     if(trip!==s)return false;const n=RewardAds.grantBonus(profile,s,id);return !!n&&store(n)
    });
    if(result==='granted')drawTrip();else{b.disabled=false;status.textContent=RewardAds.messages[result]}
   },box);b.className='reward-button'
  }
 }
 btn('Вернуться домой',()=>{if(!settle(s))return;trip=null;pick=null;preparing=false;persistTrip();drawTrip()})};}
$('depart').onclick=()=>{trip=Exp.start(placed,C,undefined,Object.fromEntries(Object.keys(Balance.upgrades).map(id=>[id,gearCapacity(profile,id)])),activeBag());trip.id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);trip.bag=trip.bag.map(p=>({...p,charges:gearCharge(profile,p.id)})).filter(p=>p.charges!==0);pick=null;persistTrip();drawTrip()};drawTrip();
