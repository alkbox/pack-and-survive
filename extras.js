(function(root){
'use strict';
const catalog=[
 ['bag_olive','bag','Оливковый кофр',3000,'bag.png','Прочная ткань, кожаные углы и бронзовая фурнитура','olive'],
 ['bag_ocean','bag','Морской кофр',6500,'bag.png','Морской кофр с металлическими рёбрами и никелевыми замками','ocean'],
 ['bag_royal','bag','Королевский багаж',15000,'bag.png','Бордовая кожа, золотое тиснение и резные застёжки','royal'],
 ['museum_jade','museum','Нефритовый зал',4500,'museum.png','Нефритовые колонны, мозаика и бронзовые витрины','jade'],
 ['museum_amber','museum','Янтарная экспозиция',11000,'museum.png','Мраморный зал, позолоченные витрины и люстра','amber'],
 ['museum_night','museum','Ночной музей',20000,'museum.png','Звёздный купол, сапфировые стены и мраморные постаменты','night'],
 ['home_fern','home','Зелёный кабинет',3500,'journal.png','Оранжерея, папоротники, кресло и стол исследователя','fern'],
 ['home_brass','home','Латунный кабинет',9500,'journal.png','Ореховые панели, богатая мебель и латунный глобус','brass'],
 ['home_stars','home','Звёздный кабинет',25000,'journal.png','Личная обсерватория, телескоп и звёздные карты','stars'],
 ['chart_island','chart','Карта старой гавани',500,'journal.png','Открывает необязательную тропу к тайнику на острове','island'],
 ['chart_city','chart','Карта ремесленного квартала',750,'journal.png','Открывает дополнительный тайник в городе','city'],
 ['chart_caves','chart','Карта минерального тоннеля',1000,'journal.png','Открывает дополнительный тайник в пещерах','caves'],
 ['chart_temple','chart','Карта небесного архива',1500,'journal.png','Открывает дополнительный тайник Храма звёзд','temple'],
 ['boost_energy','boost','Дорожный резерв',90,'hud/energy.webp','Однократно +20 энергии в экспедиции','energy'],
 ['boost_health','boost','Полевой резерв',110,'hud/heart.webp','Однократно +20 здоровья в экспедиции','hp'],
 ['curio_compass','curio','Настольный компас',5000,'','Декоративная копия для кабинета, не сюжетный предмет','compass'],
 ['curio_lens','curio','Небесный визир',12000,'','Декоративная копия для частной коллекции','celestial_sight'],
 ['curio_crown','curio','Корона звёзд',30000,'','Декоративная копия для частной коллекции','gem_crown']
].map(([id,kind,name,price,art,description,value])=>({id,kind,name,price,art,description,value}));
const byId=Object.fromEntries(catalog.map(x=>[x.id,x]));
const clone=x=>JSON.parse(JSON.stringify(x));
function read(p){const e=p.extras||{};return {owned:{...e.owned},active:{...e.active},boost:e.boost&&byId[e.boost]?.kind==='boost'?e.boost:null,lastMissionDay:e.lastMissionDay||null}}
function purchase(p,id,travel=()=>false){const d=byId[id],e=read(p);if(!d||p.coins<d.price||e.owned[id]||(d.kind==='boost'&&e.boost)||(d.kind==='chart'&&!travel(d.value)))return null;const n=clone(p);n.coins-=d.price;if(d.kind==='boost')e.boost=id;else {e.owned[id]=true;if(['bag','home','museum'].includes(d.kind))e.active[d.kind]=id}n.extras=e;return n}
function select(p,kind,id){if(!['bag','home','museum'].includes(kind))return null;const e=read(p);if(id&&(!e.owned[id]||byId[id]?.kind!==kind))return null;const n=clone(p);e.active[kind]=id||null;n.extras=e;return n}
function style(p,kind){const e=read(p),id=e.active[kind];return e.owned[id]&&byId[id]?.kind===kind?byId[id].value:''}
function cosmeticArt(kind,value){const d=catalog.find(x=>x.kind===kind&&x.value===value);return d&&['bag','home','museum'].includes(kind)?'assets/cosmetics/'+d.id+'.webp':null}
function charts(p){const e=read(p);return catalog.filter(d=>d.kind==='chart'&&e.owned[d.id]).map(d=>d.value)}
function boost(s){const d=byId[s.extraBoost];return !s.ending&&!s.extraBoostUsed&&d?.kind==='boost'&&s[d.value]<100?d:null}
function activate(s){const d=boost(s);if(!d)return false;s[d.value]=Math.min(100,s[d.value]+20);s.extraBoostUsed=true;s.log.push(d.name+' использован');return true}
function consume(p,s){const e=read(p);if(s.extraBoostUsed&&e.boost===s.extraBoost){e.boost=null;p.extras=e}}
function day(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function mission(p,today=day()){
 const index=Number(today.slice(-2))%3,rows=(p.history||[]).filter(t=>t.completedDay===today&&t.reward?.qualified===true);
 const count=index===0?rows.length:index===1?new Set(rows.flatMap(t=>t.loot||[])).size:rows.filter(t=>t.exploredCount>=4).length;
 const [name,target,reward]=[['Заверши две результативные экспедиции',2,45],['Доставь два разных артефакта',2,50],['Исследуй 4 места за одну успешную экспедицию',1,40]][index];
 return {name,target,count:Math.min(count,target),reward,ready:count>=target&&!((read(p).lastMissionDay||'')>=today),claimed:read(p).lastMissionDay===today}
}
function claim(p,today=day()){const m=mission(p,today);if(!m.ready)return null;const n=clone(p),e=read(p);n.coins+=m.reward;n.xp+=60;e.lastMissionDay=today;n.extras=e;return n}
root.Extras={catalog,byId,read,purchase,select,style,cosmeticArt,charts,boost,activate,consume,day,mission,claim};
})(typeof module==='object'?module.exports:window);
