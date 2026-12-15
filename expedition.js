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
function start(placed,core){return {node:'I01',hp:100,energy:100,bag:placed.map(p=>({...p,charges:core.get(p.id).charges})),loot:[],pending:null,log:[],ending:null}}
function has(s,id){return s.bag.some(p=>p.id===id&&(p.charges===null||p.charges>0))}
function spend(s,id){const p=s.bag.find(p=>p.id===id);if(p.charges!==null){p.charges--;if(p.charges===0&&['water','med','battery'].includes(id))s.bag=s.bag.filter(q=>q.id!==id)}}
function finish(s,early){s.pending=null;s.node='I10';s.ending=early?'Досрочное возвращение':s.bag.some(p=>p.id==='odd_compass')?'Секретное возвращение':'Успешное возвращение'}
function choose(s,i){if(s.ending||s.pending)return false;const a=nodes[s.node][2][i];if(!a)return false;const [label,next,e,h=0,id,loot]=a;if(s.energy<e||(id&&!has(s,id)))return false;if(id)spend(s,id);s.energy-=e;s.hp=Math.max(0,s.hp-h);s.log.push(label);if(s.hp===0){finish(s,true);return true}if(loot)s.pending=loot;s.node=next;if(next==='I10')finish(s,false);return true}
function use(s,id){if(s.ending||!has(s,id))return false;if(id==='water'&&s.energy<100)s.energy=Math.min(100,s.energy+30);else if(id==='med'&&s.hp<100)s.hp=Math.min(100,s.hp+35);else if(id==='battery'&&s.bag.some(p=>p.id==='torch'&&p.charges<5))s.bag.find(p=>p.id==='torch').charges=5;else return false;spend(s,id);return true}
root.Exp={nodes,start,has,choose,use,finish};})(typeof module==='object'?module.exports:window);
