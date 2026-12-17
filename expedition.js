(function(root){
const nodes={
I01:['Пляж','Перед тобой три пути.',[['В джунгли','I02',5,0,null,'Редкая раковина'],['К кораблю','I06',5],['В деревню','I07',5],['Осмотреть скалы в бинокль','I11',8,0,'binoculars','Ключ хранителя'],['Изучить горизонт','I14',12,0,'telescope']]],
I02:['Тропическая тропа','Лианы перекрывают тропу.',[['Прорубить путь','I03',5,0,'knife'],['Обойти заросли','I04',15],['Обыскать заброшенный лагерь','I04',13,0,null,'@jungle']]],
I03:['Ливень','Начался сильный дождь.',[['Раскрыть зонт','I04',2,0,'umbrella'],['Переждать под деревом','I04',8],['Идти под дождём','I04',12,10]]],
I04:['Ущелье','На другой стороне видны руины.',[['Спуститься с верёвкой','I05',15,0,'rope'],['Рискнуть без верёвки','I08',20,25],['Обойти ущелье','I07',20,0,null,'Фрагмент карты'],['Спуститься к резному камню','I09',18,0,'rope','Осколок печати: Звезда']]],
I05:['Храм','В глубине храма мерцает странный предмет.',[['Осветить скрытый проход','I09',10,0,'torch','Странный компас'],['Осмотреть вход','I09',5,0,null,'Старинная монета'],['Расчистить каменную нишу','I12',16,0,'pickaxe','Каменный идол'],['Открыть дверь хранителя','I13',12,0,'ancient_key','Ритуальный сосуд'],['Осветить алтарь Луны','I09',15,0,'torch','Осколок печати: Луна'],['Исследовать храмовую сокровищницу','I09',18,0,'torch','@shrine']]],
I06:['Обломки корабля','В песке застрял сундук.',[['Откопать сундук','I07',5,0,'shovel','Старинное кольцо'],['Вытащить руками','I07',20,5,null,'Старинное кольцо'],['Вернуться к берегу','I09',5],['Разобрать груз в трюме','I12',18,5,null,'Ритуальный сосуд'],['Откопать солнечную печать в песке','I09',12,0,'shovel','Осколок печати: Солнце'],['Обыскать каюту капитана','I07',14,5,null,'@wreck']]],
I07:['Торговец','Местный житель рассказывает о руинах.',[['К храму','I05',10],['К пещере','I08',10],['Возвращаться','I09',0]]],
I08:['Горная пещера','В темноте виден слабый блеск.',[['Осветить пещеру','I09',10,0,'torch','Кристалл'],['Выйти безопасно','I09',5],['Вскрыть древний барельеф','I12',15,0,'pickaxe','Каменный идол']]],
I11:['Тайник хранителя','На ключе выбит знак, знакомый по странному компасу.',[['К храму','I05',15],['К пещере','I08',10],['Возвращаться','I09',5]]],
I12:['Затерянное святилище','Следы древних обрядов. Унести всё не получится.',[['Вернуться','I09',10],['Исследовать каменный проход','I13',15,5,'torch','Старинная монета']]],
I13:['Подземная галерея','Стены усыпаны изображениями звёзд.',[['Продолжить к выходу','I09',10],['Изучить звёздный чертёж','I14',12,0,'telescope']]],
I14:['Обсерватория','На вершине стоит загадочный механизм. Чтобы добраться до него, придётся карабкаться по камням.',[['Забрать астролябию','I09',25,10,null,'Звёздная астролябия'],['Подняться с верёвкой','I09',12,0,'rope','Звёздная астролябия'],['Отступить','I09',8]]],
C01:['Врата Затерянного города','Печать указала дорогу к древним стенам. Внутри слышно эхо.',[['В квартал ремесленников','C02',12],['В дворец','C03',18],['В подземный архив','C04',20,0,'torch']]],
C02:['Квартал ремесленников','Под обвалившейся стеной видны остатки ритуального сосуда.',[['Расчистить завал','C03',12,0,'pickaxe','Ритуальный сосуд'],['Обойти завал','C05',22,8,null,'Старинное кольцо'],['Вернуться к воротам','C06',10],['Изучить кладовую ремесленника','C05',18,0,null,'@market'],['Открыть тайник картографа','C05',16,0,null,'Часть карты: Запад']]],
C03:['Дворец','Каменный идол стоит на высокой площадке, а балка над проходом треснула.',[['Подняться с верёвкой','C05',15,0,'rope','Каменный идол'],['Пройти через боковые залы','C04',20,8],['Возвращаться','C06',12],['Обследовать царскую сокровищницу','C05',20,0,'rope','@palace'],['Подняться к механизму картографа','C05',18,0,'rope','Часть карты: Восток']]],
C04:['Подземный архив','На стенах карты звёзд и древние чертежи. В глубине лежит астролябия.',[['Изучить механизм через трубу','C05',20,0,'telescope','Звёздная астролябия'],['Осветить нишу','C05',15,0,'torch','Кристалл'],['Выйти на площадь','C06',16],['Осмотреть запечатанный архив','C05',19,0,'torch','@archive'],['Восстановить карту на каменном столе','C05',18,0,'torch','Часть карты: Север']]],
C05:['Руины площади','Часть колонн рухнула, под ними видны монеты.',[['Обследовать площадку','C06',12,0,'binoculars','Старинная монета'],['Покинуть город','C06',10],['Изучить световые знаки на колоннах','C06',15,0,'binoculars','Часть карты: Юг']]],
C06:['Возвращение из города','Солнце садится. Нужно добраться до лагеря.',[['Вернуться домой','I10',12]]],
V01:['Вход в Кристальные пещеры','Древняя карта привела под гору. Голубое сияние пробивается из разломов.',[['В галерею кристаллов','V02',10],['К подземной реке','V03',16],['Осветить проход в грот','V04',18,0,'torch']]],
V02:['Кристальная галерея','Хрустящие под ногами осколки скрывают боковые ниши.',[['Пройти к гроту','V04',15],['Расчистить минеральную залежь','V05',18,0,'pickaxe','@cavern'],['Вернуться к выходу','V07',8]]],
V03:['Подземная река','Через тёмную воду ведёт разрушенный мост.',[['Переправиться с верёвкой','V05',15,0,'rope'],['Перейти вброд','V04',22,18],['Отступить','V07',12]]],
V04:['Сияющий грот','В стенах мерцают аметистовые жилы. За ними слышен низкий гул.',[['Осветить кристальную нишу','V05',16,0,'torch','@cavern'],['Найти источник гула','V06',18,0,'torch'],['Уйти к выходу','V07',12]]],
V05:['Каменная обсерватория','На древней платформе высечены незнакомые созвездия.',[['Подняться к звёздному механизму','V06',15,0,'rope'],['Извлечь редкую породу','V07',18,0,'pickaxe','@cavern'],['Спуститься к выходу','V07',10]]],
V06:['Зал астрального механизма','В центре зала — устройство с девятью кристаллами. Компас оживает.',[['Зажечь кристаллы механизма','V07',18,0,'torch','Астральное ядро'],['Вернуть светильник из соседней ниши','V07',16,0,null,'@cavern'],['Отступить','V07',10]]],
V07:['Выход из пещер','Впереди виден дневной свет. Пора вернуться с находками.',[['Вернуться домой','I10',12]]],
I09:['Обратный путь','Пора возвращаться домой.',[['Вернуться домой','I10',5]]],I10:['Дом','Экспедиция завершена.',[]]};
const B=typeof module==='object'?require('./balance.js').Balance:root.Balance;
const Core=typeof module==="object"?require("./inventory.js").Core:root.Core;
const coreLootName=id=>Core.get(id)?.loot?Core.get(id).name:null;
const LC=typeof module==="object"?require("./loot-catalog.js").LootCatalog:root.LootCatalog;
const P=typeof module==='object'?require('./puzzles.js').Puzzles:root.Puzzles;
const shardId=loot=>({...Object.fromEntries(LC.storyItems.map(e=>[e.name,e.id])),'Осколок печати: Солнце':'seal_sun','Осколок печати: Луна':'seal_moon','Осколок печати: Звезда':'seal_star'})[loot];
const shardName=id=>({...Object.fromEntries(LC.storyItems.map(e=>[e.id,e.name])),'seal_sun':'Осколок печати: Солнце','seal_moon':'Осколок печати: Луна','seal_star':'Осколок печати: Звезда'})[id];
function init(s,seed){if(!Number.isInteger(s.seed)){s.seed=(seed??Math.floor(Math.random()*4294967296))>>>0;s.rng=s.seed;s.events=[];s.negative=0;}return s}
function roll(s){init(s);s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function event(s){init(s);if(s.events.length>=2)return;const pool=B.events.filter(e=>(s.region==='caves'?e.region==='caves':!e.region)&&!s.events.includes(e.id)&&(!(e.energy<0||e.hp<0)||(!s.negative&&s.energy>=15&&s.hp>=15)));if(!pool.length)return;let r=roll(s)*pool.reduce((n,e)=>n+e.weight,0);const e=pool.find(e=>(r-=e.weight)<0)||pool[pool.length-1];s.events.push(e.id);if(e.energy<0||e.hp<0)s.negative++;s.energy=Math.max(0,Math.min(100,s.energy+(e.energy||0)));s.hp=Math.max(1,Math.min(100,s.hp+(e.hp||0)));s.log.push(e.text)}
function storyKnown(data){return B.story.unique.filter(id=>Number(data?.owned?.[id])>0)}
function canTravel(region,known=[]){const city=B.story.shards.every(id=>known.includes(id));return region==='island'||(region==='city'&&city)||(region==='caves'&&city&&B.story.mapFragments.every(id=>known.includes(id)))}
function choiceBlocked(s,i){const loot=nodes[s.node]?.[2]?.[i]?.[5];const id=shardId(loot);if(loot?.startsWith("@"))return LC.available(loot.slice(1),s.bag).length===0;return !!id&&((s.knownShards||[]).includes(id)||s.bag.some(p=>p.id===id))}
function choiceCost(s,i){const a=nodes[s.node]?.[2]?.[i];return a?Math.ceil(a[2]*(s.balanceVersion===B.economy.version&&s.region==="city"?B.economy.cityEnergyMultiplier:s.balanceVersion===B.economy.version&&s.region==="caves"?B.economy.caveEnergyMultiplier:1)):Infinity}
function start(placed,core,seed,capacities={},size={w:4,h:5},region='island',known=[]){if(!canTravel(region,known))region='island';return init({region,balanceVersion:B.economy.version,explored:[],discovered:[],knownShards:known.filter(id=>B.story.unique.includes(id)),size:{w:size.w,h:size.h},node:B.story.regions[region].start,hp:100,energy:100,capacities:{...capacities},bag:placed.map(p=>({...p,charges:capacities[p.id]??core.get(p.id).charges})),loot:[],pending:null,log:[],ending:null},seed)}
function has(s,id){return s.bag.some(p=>p.id===id&&(p.charges===null||p.charges>0))}
function spend(s,id){const p=s.bag.find(p=>p.id===id);if(p.charges!==null){p.charges--;if(p.charges===0&&['water','med','battery','provisions'].includes(id))s.bag=s.bag.filter(q=>q.id!==id)}}
function finish(s,early){s.pending=null;s.puzzle=null;s.node='I10';s.ending=early?'Досрочное возвращение':s.bag.some(p=>p.id==='odd_compass')?'Секретное возвращение':'Успешное возвращение'}
function choose(s,i){if(s.ending||s.pending||s.puzzle)return false;const a=nodes[s.node][2][i];if(!a||choiceBlocked(s,i))return false;const [label,next,,h=0,id,loot]=a,e=choiceCost(s,i);if(s.energy<e||(id&&!has(s,id)))return false;if(id)spend(s,id);s.energy-=e;s.hp=Math.max(0,s.hp-h);s.log.push(label);if(s.balanceVersion===B.economy.version&&next!=="I10"){s.explored??=[];if(!s.explored.includes(next))s.explored.push(next)}if(s.hp===0){finish(s,true);return true}if(shardId(loot)){s.puzzle=P.create(shardId(loot),s.rng);s.log.push('Обнаружена загадка: '+P.definitions[s.puzzle.id].title)}else if(loot?.startsWith("@")){const found=LC.draw(loot.slice(1),roll(s),s.bag);if(found){s.pending=found.name;recordFind(s,found.name);s.log.push("Найдено: "+found.name)}}else if(loot){if(!s.bag.some(p=>coreLootName(p.id)===loot)){s.pending=loot;recordFind(s,loot)}else s.log.push("Такой предмет уже в чемодане")};s.node=next;if(['I02','I04','I07','I08','C02','C03','C04','C05','V02','V03','V04','V05','V06'].includes(next))event(s);if(next==='I10')finish(s,false);return true}
function recordFind(s,name){const id=Core.loot.find(i=>i.name===name)?.id;if(id){s.discovered??=[];if(!s.discovered.includes(id))s.discovered.push(id)}}
function applyPuzzle(s,p){if(!p)return false;if(p.solved){s.pending=shardName(p.id);recordFind(s,s.pending);s.log.push('Решена загадка: '+P.definitions[p.id].title);s.puzzlesSolved??=[];s.puzzlesSolved.push(p.id);s.puzzle=null}else s.puzzle=p;return true}
function puzzleMove(s,action,index){if(s.ending||!s.puzzle)return false;return applyPuzzle(s,P.act(s.puzzle,action,index))}
function puzzleAd(s,stage){if(s.ending||!s.puzzle)return false;const p=P.assist(s.puzzle,stage);if(!p)return false;s.log.push(stage===0?'Помощь видео: часть загадки решена':'Помощь видео: загадка решена полностью');return applyPuzzle(s,p)}
function abandonPuzzle(s){if(s.ending||!s.puzzle)return false;s.log.push('Загадка оставлена: '+P.definitions[s.puzzle.id].title);s.puzzle=null;return true}
function torchLimit(s){return s.capacities?.torch??5}
function use(s,id){if(s.ending||!has(s,id))return false;if(id==='provisions'&&(s.hp<100||s.energy<100)){s.energy=Math.min(100,s.energy+20);s.hp=Math.min(100,s.hp+10)}else if(id==='water'&&s.energy<100)s.energy=Math.min(100,s.energy+30);else if(id==='med'&&s.hp<100)s.hp=Math.min(100,s.hp+35);else if(id==='battery'&&s.bag.some(p=>p.id==='torch'&&p.charges<torchLimit(s)))s.bag.find(p=>p.id==='torch').charges=torchLimit(s);else return false;spend(s,id);return true}
function reward(s){
 const region=B.story.regions[s.region]?s.region:"island",early=s.ending==="Досрочное возвращение";
 if(s.balanceVersion!==B.economy.version)return {...B.story.regions[region][early?"early":"normal"]};
 const loot=new Set(s.bag.filter(p=>Core.get(p.id)?.loot).map(p=>p.id)).size;
 const steps=s.explored?.length||0,c=B.economy.regions[region],qualified=!early&&(loot>0||steps>=B.economy.qualifyingSteps);
 if(early)return {coins:0,xp:0,qualified:false,base:0,exploration:0,finds:0};
 if(!qualified)return {coins:c.base,xp:c.xp,qualified:false,base:c.base,exploration:0,finds:0};
 const base=c.base,exploration=Math.min(steps,B.economy.maxSteps)*c.step,finds=Math.min(loot,B.economy.maxLoot)*c.loot;
 return {coins:base+exploration+finds,xp:c.xp*(1+Math.min(steps,B.economy.maxSteps)+Math.min(loot,B.economy.maxLoot)),qualified,base,exploration,finds};
}
root.Exp={nodes,start,choiceCost,reward,has,choose,use,finish,init,torchLimit,storyKnown,canTravel,choiceBlocked,puzzleMove,abandonPuzzle,puzzleAd};})(typeof module==='object'?module.exports:window);
