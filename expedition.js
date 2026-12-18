(function(root){
const nodes={
I01:['Пляж','Перед тобой три пути.',[['В джунгли','I02',5,0,null,'Редкая раковина'],['К кораблю','I06',5],['В деревню','I07',5],['Осмотреть скалы в бинокль','I11',8,0,'binoculars','Ключ хранителя'],['Изучить горизонт','I14',12,0,'telescope']]],
I02:['Тропическая тропа','Лианы перекрывают тропу.',[['Прорубить путь','I03',5,0,'knife'],['Обойти заросли','I04',15],['Обыскать заброшенный лагерь','I04',13,0,null,'@jungle']]],
I03:['Ливень','Начался сильный дождь.',[['Раскрыть зонт','I04',2,0,'umbrella'],['Переждать под деревом','I04',8],['Идти под дождём','I04',12,10]]],
I04:['Ущелье','На другой стороне видны руины.',[['Спуститься с верёвкой','I05',15,0,'rope'],['Рискнуть без верёвки','I08',20,25],['Обойти ущелье','I07',20,0,null,'Фрагмент карты'],['Спуститься к резному камню','I09',18,0,'rope','Осколок печати: Звезда'],['Перебраться с крюком','I05',18,0,'grappling_hook']]],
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
C03:['Дворец','Каменный идол стоит на высокой площадке, а балка над проходом треснула.',[['Подняться с верёвкой','C05',15,0,'rope','Каменный идол'],['Пройти через боковые залы','C04',20,8],['Возвращаться','C06',12],['Обследовать царскую сокровищницу','C05',20,0,'rope','@palace'],['Подняться к механизму картографа','C05',18,0,'rope','Часть карты: Восток'],['Забраться на площадку с крюком','C05',18,0,'grappling_hook','Каменный идол']]],
C04:['Подземный архив','На стенах карты звёзд и древние чертежи. В глубине лежит астролябия.',[['Изучить механизм через трубу','C05',20,0,'telescope','Звёздная астролябия'],['Осветить нишу','C05',15,0,'torch','Кристалл'],['Выйти на площадь','C06',16],['Осмотреть запечатанный архив','C05',19,0,'torch','@archive'],['Восстановить карту на каменном столе','C05',18,0,'torch','Часть карты: Север']]],
C05:['Руины площади','Часть колонн рухнула, под ними видны монеты.',[['Обследовать площадку','C06',12,0,'binoculars','Старинная монета'],['Покинуть город','C06',10],['Изучить световые знаки на колоннах','C06',15,0,'binoculars','Часть карты: Юг']]],
C06:['Возвращение из города','Солнце садится. Нужно добраться до лагеря.',[['Вернуться домой','I10',12]]],
V01:['Вход в Кристальные пещеры','Древняя карта привела под гору. Голубое сияние пробивается из разломов.',[['В галерею кристаллов','V02',10],['К подземной реке','V03',16],['Осветить проход в грот','V04',18,0,'torch']]],
V02:['Кристальная галерея','Хрустящие под ногами осколки скрывают боковые ниши.',[['Пройти к гроту','V04',15],['Расчистить минеральную залежь','V05',18,0,'pickaxe','@cavern'],['Вернуться к выходу','V07',8]]],
V03:['Подземная река','Через тёмную воду ведёт разрушенный мост.',[['Переправиться с верёвкой','V05',15,0,'rope'],['Перейти вброд','V04',22,18],['Отступить','V07',12],['Закрепить крюк и переправиться','V05',18,0,'grappling_hook']]],
V04:['Сияющий грот','В стенах мерцают аметистовые жилы. За ними слышен низкий гул.',[['Осветить кристальную нишу','V05',16,0,'torch','@cavern'],['Найти источник гула','V06',18,0,'torch'],['Уйти к выходу','V07',12]]],
V05:['Каменная обсерватория','На древней платформе высечены незнакомые созвездия.',[['Подняться к звёздному механизму','V06',15,0,'rope'],['Извлечь редкую породу','V07',18,0,'pickaxe','@cavern'],['Спуститься к выходу','V07',10],['Подняться с помощью крюка','V06',18,0,'grappling_hook']]],
V06:['Зал астрального механизма','В центре зала — устройство с девятью кристаллами. Компас оживает.',[['Зажечь кристаллы механизма','V07',18,0,'torch','Астральное ядро'],['Вернуть светильник из соседней ниши','V07',16,0,null,'@cavern'],['Отступить','V07',10]]],
V07:['Выход из пещер','Впереди виден дневной свет. Пора вернуться с находками.',[['Вернуться домой','I10',12]]],
T01:['Врата Храма звёзд','Астральное ядро пробудило скрытый вход. Компас тянет к центральному святилищу.',[['К залу колонн','T02',11],['В небесную библиотеку','T03',16,0,'torch'],['К верхней террасе','T04',19]]],
T02:['Зал колонн','Среди разбитых плит видны остатки подношений.',[['Осмотреть ниши с фонариком','T05',14,0,'torch','@temple'],['Расчистить древний тайник','T05',18,0,'pickaxe','@temple'],['Пройти к верхней террасе','T04',12],['Вернуться к выходу','T07',10]]],
T03:['Небесная библиотека','Каменные таблицы описывают странные движения созвездий.',[['Изучить шкаф с реликвиями','T05',15,0,'torch','@temple'],['Пройти к святилищу','T06',14],['Вернуться к выходу','T07',12]]],
T04:['Верхняя терраса','Каменный мост разрушен, но со стены виден скрытый проход.',[['Перебраться с верёвкой','T06',12,0,'rope'],['Закрепить крюк-кошку','T06',15,0,'grappling_hook'],['Обход по обломкам','T06',22,15],['Осмотреть карниз в бинокль','T05',14,0,'binoculars','@temple']]],
T05:['Сокровищница звездочётов','Ларцы под слоем пыли хранят древние приборы.',[['Исследовать светящиеся полки','T06',16,0,'torch','@temple'],['Пройти в святилище','T06',10],['Забрать находки и уйти','T07',8]]],
T06:['Святилище небесного свода','В центре стоит прибор со звёздными символами. Астральное ядро откликается на его свет.',[['Восстановить порядок созвездий','T07',16,0,null,'Звёздный навигатор'],['Осмотреть боковой алтарь','T07',14,0,'torch','@temple'],['Отступить','T07',9]]],
T07:['Спуск с горы','Теперь нужно донести находки до дома.',[['Вернуться домой','I10',10]]],
I09:['Обратный путь','Пора возвращаться домой.',[['Вернуться домой','I10',5]]],I10:['Дом','Экспедиция завершена.',[]]};
// New optional branches are appended, preserving route indexes in existing journeys.
const secretRoutes=[
 ['I02','I16','Свернуть к солнечной плите',7,'compass','Тайник первопроходцев','Каменная плита скрывает небольшую нишу с личными вещами прежних путешественников.','Карманные солнечные часы','I09',8],
 ['I06','I15','Отыскать выступ над трюмом',8,'binoculars','Капитанский балкон','Уцелевшая часть корабля возвышается над водой. За досками виден свёрток.','Морская карта капитана','I09',9],
 ['C02','C07','Найти потайной двор резчиков',9,'binoculars','Двор резчиков по нефриту','Между мозаичными стенами сохранились инструменты мастеров и нефритовый талисман.','Нефритовый талисман','C06',10],
 ['C04','C08','Вскрыть защёлку ножом',8,'knife','Закрытая палата архивариуса','За каменным шкафом скрыта дверь с хрупкой защёлкой. Внутри — церемониальный ключ.','Бронзовый ключ врат','C06',11],
 ['V02','V08','Осветить скрытую трещину',8,'torch','Лазурная камера','За трещиной в породе открывается маленький грот с голубыми кристаллами.','Лазурный кальцит','V07',10],
 ['V03','V09','Закрепить крюк у боковой ниши',9,'grappling_hook','Палеонтологический уступ','Над подземной рекой лежит пласт камня с окаменелостями древнего моря.','Окаменевший трилобит','V07',11],
 ['T02','T08','Осмотреть высокую нишу в бинокль',9,'binoculars','Зал небесных подношений','В узкой галерее над колоннами спрятана золотая брошь.','Звёздная брошь','T07',10],
 ['T03','T09','Прочитать указатели через трубу',9,'telescope','Обсерватория библиотекарей','На стенах выгравированы карты небес. Под стеклом сохранился серебряный визир.','Серебряный визир','T07',11]
];
for(const [from,id,label,cost,tool,title,description,loot,exit,exitCost] of secretRoutes){
 nodes[from][2].push([label,id,cost,0,tool,null,'secret']);
 nodes[id]=[title,description,[['Забрать находку',exit,exitCost,0,null,loot],['Уйти без находки',exit,Math.max(3,exitCost-4)]]];
}
// Paid charts open a side route, never a shortcut to a story gate.
const chartRoutes=[
 ['I01','I17','island','Старая гавань','wreck','I09',16,18],
 ['C01','C09','city','Двор ремесленника','market','C06',18,20],
 ['V01','V10','caves','Минеральный тоннель','cavern','V07',20,18],
 ['T01','T10','temple','Небесный архив','temple','T07',20,20]
];
for(const [from,node,region,title,pool,exit,cost,search] of chartRoutes){
 nodes[from][2].push(['По карте: '+title,node,cost,0,null,null,'chart:'+region]);
 nodes[node]=[title,'Старая карта привела тебя к скрытому тайнику.',[['Исследовать тайник',exit,search,0,'torch','@'+pool],['Уйти без находки',exit,10]]];
}
function routeVisible(s,i){const kind=nodes[s.node]?.[2]?.[i]?.[6];return !kind?.startsWith('chart:')||!!s.extraCharts?.includes(kind.slice(6))}
const secretNodes=new Set(secretRoutes.map(r=>r[1]));
const repeatPools={I16:'jungle',I15:'wreck',C07:'market',C08:'archive',V08:'cavern',V09:'cavern',T08:'temple',T09:'temple'};
const B=typeof module==='object'?require('./balance.js').Balance:root.Balance;
const Core=typeof module==="object"?require("./inventory.js").Core:root.Core;
const coreLootName=id=>Core.get(id)?.loot?Core.get(id).name:null;
const LC=typeof module==="object"?require("./loot-catalog.js").LootCatalog:root.LootCatalog;
const P=typeof module==='object'?require('./puzzles.js').Puzzles:root.Puzzles;
const E=typeof module==='object'?require('./encounters.js').EncounterCore:root.EncounterCore;
const Special=typeof module==='object'?require('./special-routes').SpecialExpedition:root.SpecialExpedition;
const shardId=loot=>({...Object.fromEntries(LC.storyItems.map(e=>[e.name,e.id])),'Осколок печати: Солнце':'seal_sun','Осколок печати: Луна':'seal_moon','Осколок печати: Звезда':'seal_star'})[loot];
const shardName=id=>({...Object.fromEntries(LC.storyItems.map(e=>[e.id,e.name])),'seal_sun':'Осколок печати: Солнце','seal_moon':'Осколок печати: Луна','seal_star':'Осколок печати: Звезда'})[id];
function init(s,seed){if(!Number.isInteger(s.seed)){s.seed=(seed??Math.floor(Math.random()*4294967296))>>>0;s.rng=s.seed;s.events=[];s.negative=0;}return s}
function roll(s){init(s);s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function event(s){init(s);if(s.events.length>=2)return;const newIsland=modern(s)&&s.region==='island';const pool=(newIsland?[...B.events,...B.survival.events]:B.events).filter(e=>(e.routeNodes?(s.eventVersion===53&&e.region===s.region&&e.routeNodes.includes(s.node)):(['caves','temple'].includes(s.region)?e.region===s.region:!e.region))&&!s.events.includes(e.id)&&(!(e.energy<0||e.hp<0)||(s.negative<(newIsland?2:1)&&s.energy>=15&&s.hp>=15)));if(!pool.length)return;let r=roll(s)*pool.reduce((n,e)=>n+e.weight,0);const e=pool.find(e=>(r-=e.weight)<0)||pool[pool.length-1];s.events.push(e.id);if(e.energy<0||e.hp<0)s.negative++;const previousEnergy=s.energy,previousHp=s.hp;s.energy=Math.max(0,Math.min(100,s.energy+(e.energy||0)));s.hp=Math.max(1,Math.min(100,s.hp+(e.hp||0)));s.lastEvent={id:e.id,node:s.node,seq:s.events.length,energy:s.energy-previousEnergy,hp:s.hp-previousHp};s.log.push(e.text)}
function storyKnown(data){return B.story.unique.filter(id=>Number(data?.owned?.[id])>0)}
function canTravel(region,known=[]){const city=B.story.shards.every(id=>known.includes(id));const caves=city&&B.story.mapFragments.every(id=>known.includes(id));return region==='island'||(region==='city'&&city)||(region==='caves'&&caves)||(region==='temple'&&caves&&known.includes('astral_core'))}
// Only delivered artifacts count: finding or leaving a secret behind does not change it.
function repeatSecret(s,i=0){const name=nodes[s.node]?.[2]?.[i]?.[5];const entry=name&&LC.entries.find(e=>e.name===name);return !!(i===0&&s.economyPolicy===B.economy.policy&&repeatPools[s.node]&&entry&&s.deliveredFinds?.includes(entry.id))}
function description(s){return repeatSecret(s)?'Ты уже привозил реликвию из этого тайника. При повторном поиске находки меняются, но реликвию можно найти снова.':nodes[s.node]?.[1]||''}
function secretFind(s,loot){
 if(!repeatSecret(s))return loot;
 const signature=LC.entries.find(e=>e.name===loot),pool=repeatPools[s.node];
 const available=!s.bag.some(p=>p.id===signature.id);
 if(available&&roll(s)<B.economy.repeatSecretChance)return loot;
 const found=LC.draw(pool,roll(s),s.bag);
 return found?.name||(available?loot:null);
}
function choiceBlocked(s,i){if(!routeVisible(s,i))return true;const route=nodes[s.node]?.[2]?.[i],loot=route?.[5];if(route?.[6]==='secret'&&s.explored?.includes(route[1]))return true;if(secretNodes.has(s.node)&&loot&&s.bag.some(p=>coreLootName(p.id)===loot)&&(!repeatSecret(s,i)||!LC.available(repeatPools[s.node],s.bag).length))return true;const id=shardId(loot);if(loot?.startsWith("@"))return LC.available(loot.slice(1),s.bag).length===0;return !!id&&((s.knownShards||[]).includes(id)||s.bag.some(p=>p.id===id))}
function modern(s){return s.survivalVersion===B.survival.version}
function exhausted(s){return modern(s)&&s.energy<=0&&!s.ending}
function baseChoiceCost(s,i){const a=nodes[s.node]?.[2]?.[i];if(a&&modern(s)&&s.region==='island'&&a[2]>0)return Math.ceil(a[2]*B.survival.islandMultiplier)+B.survival.islandOverhead;return a?Math.ceil(a[2]*(s.balanceVersion===B.economy.version&&s.region==="city"?B.economy.cityEnergyMultiplier:s.balanceVersion===B.economy.version&&s.region==="caves"?B.economy.caveEnergyMultiplier:s.balanceVersion===B.economy.version&&s.region==="temple"?B.economy.templeEnergyMultiplier:1)):Infinity}
// Only new repeat expeditions get a deterministic route variation; no extra RNG rolls.
function enableVariety(s,trips){
 if(trips<2||s.variety||s.ending||s.node!==B.story.regions[s.region].start)return false;
 const candidates=nodes[s.node][2].map((a,i)=>({a,i})).filter(({a})=>a[2]>0&&!a[4]&&!a[5]&&!a[6]);
 if(!candidates.length)return false;
 let h=Math.imul(s.seed^0x57b8d31,0x45d9f3b)>>>0;h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;
 const kind=['normal','shortcut','cache'][h%3];
 if(kind==='normal')return false;
 const {i}=candidates[(h>>>8)%candidates.length];
 s.variety={kind,node:s.node,index:i,state:'offered'};
 return true;
}
function routeVariation(s,i){
 const v=s.variety,a=nodes[s.node]?.[2]?.[i];
 if(!v||!a||s.ending)return null;
 if(v.state==='offered'&&v.node===s.node&&v.index===i)return v.kind==='cache'?{label:'Следы тайника',discount:0}:{label:'Короткая тропа',discount:3};
 if(v.state==='scouted'&&v.shortcutNode===s.node&&a[2]>0&&!['I09','I10','C06','V07','T07'].includes(a[1]))return {label:'Разведанный путь',discount:5};
 return null;
}
function choiceCost(s,i){
 const base=baseChoiceCost(s,i)+(Special.extra(s,nodes[s.node]?.[2]?.[i])?.energy||0),discount=routeVariation(s,i)?.discount||0;
 return base>0?Math.max(1,base-discount):base;
}
function followVariation(s,i){
 const v=s.variety;
 if(v?.state==='offered'&&v.node===s.node)v.state=v.index===i?(v.kind==='cache'?'followed':'used'):'missed';
 else if(v?.state==='scouted'&&v.shortcutNode===s.node)v.state='used';
}
function baseChoiceDamage(s,i){const h=(nodes[s.node]?.[2]?.[i]?.[3]||0)+(modern(s)&&s.region==='island'?(B.survival.islandDamage[s.node]?.[i]||0):0);const protection=Math.max(0,...Object.entries(B.protection).map(([id,v])=>has(s,id)?v:0));return Math.max(0,h-protection)}
function wardDiscount(s,i){
 const w=s.meetingWard;
 return w?.node===s.node&&!s.ending?Math.min(baseChoiceDamage(s,i),w.amount):0;
}
function choiceDamage(s,i){return Math.max(0,baseChoiceDamage(s,i)-wardDiscount(s,i))+(Special.extra(s,nodes[s.node]?.[2]?.[i])?.hp||0)}
function wardUseful(s,energyDelta=0){
 return nodes[s.node][2].some((a,i)=>!choiceBlocked(s,i)&&(!a[4]||has(s,a[4]))&&choiceCost(s,i)<=s.energy+energyDelta&&baseChoiceDamage(s,i)>0);
}
function encounterRepair(s,id){
 const p=s.bag.find(p=>p.id===id);
 if(!p||!repairTargets(s).includes(id))return false;
 p.charges=Math.min(toolLimit(s,id),p.charges+1);return true;
}
function start(placed,core,seed,capacities={},size={w:4,h:5},region='island',known=[],delivered=[]){if(!canTravel(region,known))region='island';return init({region,economyPolicy:B.economy.policy,deliveredFinds:[...new Set(delivered)].filter(id=>Core.get(id)?.loot),economyRevision:B.economy.revision,eventVersion:53,encounterVersion:2,encounterSeen:false,encounter:null,survivalVersion:B.survival.version,balanceVersion:B.economy.version,explored:[],discovered:[],knownShards:known.filter(id=>B.story.unique.includes(id)),size:{w:size.w,h:size.h},node:B.story.regions[region].start,hp:100,energy:100,capacities:{...capacities},bag:placed.map(p=>({...p,charges:capacities[p.id]??core.get(p.id).charges})),loot:[],pending:null,log:[],ending:null},seed)}
function has(s,id){return s.bag.some(p=>p.id===id&&(p.charges===null||p.charges>0))}
function spend(s,id){const p=s.bag.find(p=>p.id===id);if(p.charges!==null){p.charges--;if(p.charges===0&&Object.hasOwn(B.costs,id))s.bag=s.bag.filter(q=>q.id!==id)}}
function fail(s){if(s.ending)return;const ordinary=s.bag.filter(p=>Core.get(p.id)?.loot&&!B.story.unique.includes(p.id)&&LC.tier(p.id)!=='story');s.lostLoot=ordinary.slice(-Math.ceil(ordinary.length/2)).map(p=>p.id);s.bag=s.bag.filter(p=>!s.lostLoot.includes(p.id));s.pending=null;s.puzzle=null;s.node='I10';s.ending='Экспедиция провалена';s.log.push('Здоровье исчерпано. Спасатели вернули снаряжение и сохранили сюжетные находки.');if(s.lostLoot.length)s.log.push('Потеряно: '+s.lostLoot.map(id=>Core.get(id).name).join(', '))}
function finish(s,early){if(s.ending)return;const evacuation=early&&exhausted(s);s.pending=null;s.puzzle=null;s.node='I10';s.ending=evacuation?'Эвакуация':early?'Досрочное возвращение':s.bag.some(p=>p.id==='odd_compass')?'Секретное возвращение':'Успешное возвращение'}
function choose(s,i){if(s.ending||s.pending||s.puzzle||exhausted(s))return false;const a=nodes[s.node][2][i];if(!a||choiceBlocked(s,i))return false;const [label,next,,,id,originalLoot]=a,e=choiceCost(s,i),h=choiceDamage(s,i);if(s.energy<e||(id&&!has(s,id)))return false;const loot=repeatSecret(s,i)?secretFind(s,originalLoot):originalLoot;s.lastEvent=null;followVariation(s,i);delete s.meetingWard;E.leave(s);if(id)spend(s,id);s.energy-=e;s.hp=Math.max(0,s.hp-h);s.log.push(label);if(s.balanceVersion===B.economy.version&&next!=="I10"){s.explored??=[];if(!s.explored.includes(next))s.explored.push(next)}if(s.hp===0){if(modern(s))fail(s);else finish(s,true);return true}if(shardId(loot)){s.puzzle=P.create(shardId(loot),s.rng,s.puzzleVersion);s.log.push('Обнаружена загадка: '+P.definition(s.puzzle).title)}else if(loot?.startsWith("@")){const found=LC.draw(loot.slice(1),roll(s),s.bag);if(found){s.pending=found.name;recordFind(s,found.name);s.log.push("Найдено: "+found.name)}}else if(loot){if(!s.bag.some(p=>coreLootName(p.id)===loot)){s.pending=loot;recordFind(s,loot)}else s.log.push("Такой предмет уже в чемодане")};s.node=next;if(['I02','I04','I07','I08','C02','C03','C04','C05','V02','V03','V04','V05','V06','T02','T03','T04','T05','T06'].includes(next))event(s);if(next==='I10')finish(s,false);else E.offer(s);return true}
function encounterOptions(s){return E.choices(s,{has,repairTargets,wardUseful,name:id=>Core.get(id)?.name||id})}
function resolveEncounter(s,index){return E.resolve(s,index,{has,spend,recordFind,repairTargets,wardUseful,repair:encounterRepair,name:id=>Core.get(id)?.name||id})}
function recordFind(s,name){const id=Core.loot.find(i=>i.name===name)?.id;if(id){s.discovered??=[];if(!s.discovered.includes(id))s.discovered.push(id)}}
function applyPuzzle(s,p){if(!p)return false;if(p.solved){s.pending=shardName(p.id);recordFind(s,s.pending);s.log.push('Решена загадка: '+P.definition(p).title);s.puzzlesSolved??=[];s.puzzlesSolved.push(p.id);s.puzzle=null}else s.puzzle=p;return true}
function puzzleMove(s,action,index){if(s.ending||!s.puzzle)return false;return applyPuzzle(s,P.act(s.puzzle,action,index))}
function puzzleAd(s,stage){if(s.ending||!s.puzzle)return false;const p=P.assist(s.puzzle,stage);if(!p)return false;s.log.push(stage===0?'Помощь видео: часть загадки решена':'Помощь видео: загадка решена полностью');return applyPuzzle(s,p)}
function abandonPuzzle(s){if(s.ending||!s.puzzle)return false;s.log.push('Загадка оставлена: '+P.definition(s.puzzle).title);s.puzzle=null;return true}
function torchLimit(s){return s.capacities?.torch??5}
const repairable=["rope","shovel","knife","pickaxe","grappling_hook"];
function toolLimit(s,id){return s.capacities?.[id]??Core.get(id)?.charges}
function repairTargets(s){return s.bag.filter(p=>repairable.includes(p.id)&&p.charges!==null&&p.charges<toolLimit(s,p.id)).map(p=>p.id)}
function use(s,id,target){if(s.ending||!has(s,id))return false;if(id==='thermos'&&s.energy<100)s.energy=Math.min(100,s.energy+45);else if(id==='bandage'&&s.hp<100)s.hp=Math.min(100,s.hp+20);else if(id==='repair_kit'&&repairTargets(s).includes(target)){const p=s.bag.find(p=>p.id===target);p.charges=Math.min(toolLimit(s,target),p.charges+2);s.log.push('Ремонт: '+Core.get(target).name)}else if(id==='provisions'&&(s.hp<100||s.energy<100)){s.energy=Math.min(100,s.energy+20);s.hp=Math.min(100,s.hp+10)}else if(id==='water'&&s.energy<100)s.energy=Math.min(100,s.energy+30);else if(id==='med'&&s.hp<100)s.hp=Math.min(100,s.hp+35);else if(id==='battery'&&s.bag.some(p=>p.id==='torch'&&p.charges<torchLimit(s)))s.bag.find(p=>p.id==='torch').charges=torchLimit(s);else return false;spend(s,id);return true}
// Preserve the reward promised to expeditions already started before Alpha 44.
function economyFor(s){return s.economyRevision===B.economy.revision?B.economy:{...B.economy,...B.economy.previous}}
function discoveryRules(s){return [B.economy.revision,B.economy.previous.revision].includes(s.economyRevision)?economyFor(s):null}
function reward(s){
 const region=B.story.regions[s.region]?s.region:"island",early=['Досрочное возвращение','Эвакуация','Экспедиция провалена'].includes(s.ending);
 if(s.balanceVersion!==B.economy.version)return {...B.story.regions[region][early?"early":"normal"]};
 const loot=new Set(s.bag.filter(p=>Core.get(p.id)?.loot).map(p=>p.id)).size;
 const e=economyFor(s),steps=s.explored?.length||0,c=e.regions[region],qualified=!early&&(loot>0||steps>=e.qualifyingSteps);
 if(early)return {coins:0,xp:0,qualified:false,base:0,exploration:0,finds:0};
 if(!qualified){const revised=!!discoveryRules(s),base=revised?e.shortReturn[region]:c.base;return {coins:base,xp:revised?e.shortXP[region]:c.xp,qualified:false,base,exploration:0,finds:0}}
 const base=c.base,exploration=Math.min(steps,e.maxSteps)*c.step,finds=Math.min(loot,e.maxLoot)*c.loot;
 return {coins:base+exploration+finds,xp:c.xp*(1+Math.min(steps,e.maxSteps)+Math.min(loot,e.maxLoot)),qualified,base,exploration,finds};
}
root.Exp={nodes,secretRoutes,secretNodes,chartRoutes,routeVisible,repeatSecret,description,start,enableVariety,routeVariation,encounterOptions,resolveEncounter,modern,exhausted,choiceCost,choiceDamage,wardDiscount,repairTargets,toolLimit,reward,discoveryRules,has,choose,use,finish,init,torchLimit,storyKnown,canTravel,choiceBlocked,puzzleMove,abandonPuzzle,puzzleAd};})(typeof module==='object'?module.exports:window);
