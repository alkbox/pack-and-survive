(function(root){
const nodes={
I01:['Пляж','Перед тобой три пути.',[['В джунгли','I02',5,0,null,'Редкая раковина'],['К кораблю','I06',5],['В деревню','I07',5]]],
I02:['Тропическая тропа','Лианы перекрывают тропу.',[['Прорубить путь','I03',5,0,'knife'],['Обойти заросли','I04',15]]],
I03:['Ливень','Начался сильный дождь.',[['Раскрыть зонт','I04',2,0,'umbrella'],['Переждать под деревом','I04',8],['Идти под дождём','I04',12,10]]],
I04:['Ущелье','На другой стороне видны руины.',[['Спуститься с верёвкой','I05',15,0,'rope'],['Рискнуть без верёвки','I08',20,25],['Обойти ущелье','I07',20,0,null,'Фрагмент карты']]],
I05:['Храм','В глубине храма мерцает странный предмет.',[['Осветить скрытый проход','I09',10,0,'torch','Странный компас'],['Осмотреть вход','I09',5,0,null,'Старинная монета']]],
I06:['Обломки корабля','В песке застрял сундук.',[['Откопать сундук','I07',5,0,'shovel','Старинное кольцо'],['Вытащить руками','I07',20,5,null,'Старинное кольцо'],['Вернуться к берегу','I09',5]]],
I07:['Торговец','Местный житель рассказывает о руинах.',[['К храму','I05',10],['К пещере','I08',10],['Возвращаться','I09',0]]],
I08:['Горная пещера','В темноте виден слабый блеск.',[['Осветить пещеру','I09',10,0,'torch','Кристалл'],['Выйти безопасно','I09',5]]],
I09:['Обратный путь','Пора возвращаться домой.',[['Вернуться домой','I10',5]]],I10:['Дом','Экспедиция завершена.',[]]};
const B=typeof module==='object'?require('./balance.js').Balance:root.Balance;
function init(s,seed){if(!Number.isInteger(s.seed)){s.seed=(seed??Math.floor(Math.random()*4294967296))>>>0;s.rng=s.seed;s.events=[];s.negative=0;}return s}
function roll(s){init(s);s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function event(s){init(s);if(s.events.length>=2)return;const pool=B.events.filter(e=>!s.events.includes(e.id)&&(!(e.energy<0||e.hp<0)||(!s.negative&&s.energy>=15&&s.hp>=15)));if(!pool.length)return;let r=roll(s)*pool.reduce((n,e)=>n+e.weight,0);const e=pool.find(e=>(r-=e.weight)<0)||pool[pool.length-1];s.events.push(e.id);if(e.energy<0||e.hp<0)s.negative++;s.energy=Math.max(0,Math.min(100,s.energy+(e.energy||0)));s.hp=Math.max(1,Math.min(100,s.hp+(e.hp||0)));s.log.push(e.text)}
function start(placed,core,seed,capacities={}){return init({node:'I01',hp:100,energy:100,capacities:{...capacities},bag:placed.map(p=>({...p,charges:capacities[p.id]??core.get(p.id).charges})),loot:[],pending:null,log:[],ending:null},seed)}
function has(s,id){return s.bag.some(p=>p.id===id&&(p.charges===null||p.charges>0))}
function spend(s,id){const p=s.bag.find(p=>p.id===id);if(p.charges!==null){p.charges--;if(p.charges===0&&['water','med','battery'].includes(id))s.bag=s.bag.filter(q=>q.id!==id)}}
function finish(s,early){s.pending=null;s.node='I10';s.ending=early?'Досрочное возвращение':s.bag.some(p=>p.id==='odd_compass')?'Секретное возвращение':'Успешное возвращение'}
function choose(s,i){if(s.ending||s.pending)return false;const a=nodes[s.node][2][i];if(!a)return false;const [label,next,e,h=0,id,loot]=a;if(s.energy<e||(id&&!has(s,id)))return false;if(id)spend(s,id);s.energy-=e;s.hp=Math.max(0,s.hp-h);s.log.push(label);if(s.hp===0){finish(s,true);return true}if(loot)s.pending=loot;s.node=next;if(['I02','I04','I07','I08'].includes(next))event(s);if(next==='I10')finish(s,false);return true}
function torchLimit(s){return s.capacities?.torch??5}
function use(s,id){if(s.ending||!has(s,id))return false;if(id==='water'&&s.energy<100)s.energy=Math.min(100,s.energy+30);else if(id==='med'&&s.hp<100)s.hp=Math.min(100,s.hp+35);else if(id==='battery'&&s.bag.some(p=>p.id==='torch'&&p.charges<torchLimit(s)))s.bag.find(p=>p.id==='torch').charges=torchLimit(s);else return false;spend(s,id);return true}
root.Exp={nodes,start,has,choose,use,finish,init,torchLimit};})(typeof module==='object'?module.exports:window);
