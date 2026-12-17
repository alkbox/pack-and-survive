(function(root){
'use strict';
const rarity={
 common:{frame:'common',label:'Обычная',weight:48},
 uncommon:{frame:'green',label:'Необычная',weight:30},
 rare:{frame:'blue',label:'Редкая',weight:18},
 epic:{frame:'purple',label:'Эпическая',weight:7},
 legendary:{frame:'gold',label:'Легендарная',weight:2},
 story:{frame:'gold',label:'Сюжетная',weight:0}
};
// ID, title, inventory cells W/H, rarity, sale value, cache, exhibit description.
const rows=[
 ['shark_tooth','Акулий зуб',1,1,'common',50,'wreck','Оберег моряка, переживший кораблекрушение.'],
 ['ammonite','Аммонит',2,2,'uncommon',150,'jungle','Окаменевшая спираль из древнего моря.'],
 ['lens_cap','Крышка объектива',1,1,'common',60,'wreck','Латунная деталь старого оптического прибора.'],
 ['scroll','Свиток капитана',2,1,'rare',260,'wreck','Список координат, написанный выцветшими чернилами.'],
 ['jade_scarab','Нефритовый скарабей',1,1,'rare',280,'shrine','На спине вырезано созвездие.'],
 ['obsidian_point','Обсидиановый наконечник',1,2,'uncommon',140,'jungle','Тёмное вулканическое стекло с искусной обработкой.'],
 ['blue_vial','Синий флакон',1,2,'common',65,'shrine','Внутри остался след ароматической смолы.'],
 ['copper_bracelet','Медный браслет',2,1,'uncommon',150,'shrine','Два переплетённых узора напоминают волны.'],
 ['red_coral','Красный коралл',2,2,'rare',290,'jungle','Ветвь, отполированная солёной водой.'],
 ['ship_bell','Корабельный колокол',2,2,'epic',470,'wreck','На ободе читается имя потерянного судна.'],
 ['sextant','Старый секстант',2,2,'legendary',850,'shrine','Точная шкала указывает на неизвестные небесные ориентиры.'],
 ['wood_mask','Деревянная маска',2,3,'epic',430,'jungle','Ритуальная маска с глазами из светлого камня.'],
 ['bronze_medal','Бронзовый медальон',1,1,'common',85,'market','Знак мастеров Затерянного города.'],
 ['glyph_tablet','Табличка с глифами',2,2,'uncommon',190,'archive','На камне записаны неизвестные даты.'],
 ['amphora','Терракотовая амфора',2,3,'rare',330,'market','Высокий сосуд с печатью дворцовых мастерских.'],
 ['emerald','Изумруд',1,1,'rare',350,'palace','Камень огранён необычным способом.'],
 ['bone_flute','Костяная флейта',1,3,'common',95,'archive','Три отверстия складываются в простой музыкальный мотив.'],
 ['gem_crown','Корона с аметистами',2,2,'epic',610,'palace','Знаки власти исчезнувшей династии.'],
 ['reliquary','Латунный реликварий',2,1,'uncommon',200,'market','Маленький ларец с хитрым замком.'],
 ['scepter','Церемониальный жезл',1,3,'legendary',950,'palace','Жезл с вырезанным солнцем на навершии.'],
 ['sundial','Каменные солнечные часы',2,2,'rare',360,'archive','Шкала не совпадает с известными календарями.'],
 ['lapis_orb','Лазуритовая сфера',2,2,'legendary',1000,'archive','Внутри камня видны тонкие золотые прожилки.'],
 ['gold_bird','Золотая птица',2,3,'epic',580,'market','Статуэтка с крыльями, сложенными над грудью.'],
 ['crystal_prism','Хрустальная призма',1,2,'uncommon',220,'palace','Грани преломляют свет в необычные оттенки.'],
 ['moonstone','Лунный камень',1,1,'common',120,'cavern','Мягкое голубое сияние сохраняется даже в темноте.'],
 ['amethyst_geode','Аметистовая жеода',2,2,'uncommon',280,'cavern','Кристаллы выросли внутри полости древней породы.'],
 ['fern_fossil','Окаменевший папоротник',2,2,'rare',390,'cavern','Отпечаток растения, существовавшего до появления города.'],
 ['amber_insect','Янтарь с насекомым',1,1,'epic',650,'cavern','В золотистой смоле застыло древнее насекомое.'],
 ['crystal_lantern','Кристальный светильник',2,3,'legendary',1150,'cavern','Вместо пламени он хранит свет кристалла.'],
 ['star_coin','Звёздный жетон',1,1,'common',175,'temple','Бронзовый знак паломников Храма звёзд.'],
 ['celestial_lens','Небесная линза',1,1,'uncommon',350,'temple','Кварцевая линза с синеватым отблеском далёких звёзд.'],
 ['star_ruler','Линейка звездочёта',2,1,'rare',540,'temple','На шкале отмечены восемь направлений небесного свода.'],
 ['star_wand','Жезл созвездий',1,3,'epic',850,'temple','Восьмиконечная звезда венчает церемониальный жезл.'],
 ['night_reliquary','Реликварий ночи',2,2,'legendary',1500,'temple','Ларец хранителей небесной карты, украшенный золотыми созвездиями.'],
 ['pocket_sundial','Карманные солнечные часы',1,1,'rare',320,'island_secret','Складные латунные часы из укрытия первых исследователей.'],
 ['captain_chart','Морская карта капитана',2,1,'epic',520,'island_secret','Личная карта капитана, спрятанная под обшивкой судна.'],
 ['jade_crocodile','Нефритовый талисман',1,1,'rare',390,'city_secret','Зелёный оберег мастеров древнего города в виде крокодила.'],
 ['bronze_gate_key','Бронзовый ключ врат',1,2,'epic',680,'city_secret','Церемониальный ключ, которым когда-то открывали ворота архива.'],
 ['blue_calcite','Лазурный кальцит',2,2,'rare',480,'caves_secret','Скопление прозрачных голубых кристаллов из дальнего грота.'],
 ['trilobite_slab','Окаменевший трилобит',2,1,'epic',760,'caves_secret','Отпечаток древнего существа, скрытый в камне подземной реки.'],
 ['star_brooch','Звёздная брошь',1,1,'epic',920,'temple_secret','Золотая эмалевая брошь хранителей небесной библиотеки.'],
 ['celestial_sight','Серебряный визир',1,2,'legendary',1350,'temple_secret','Точный оптический прибор с кольцом для наблюдения небесных светил.']
];
const entries=rows.map(([id,name,w,h,tier,price,pool,description])=>({id,name,w,h,tier,price,pool,description,region:pool.endsWith('_secret')?pool.replace('_secret',''):['wreck','jungle','shrine'].includes(pool)?'island':pool==='cavern'?'caves':pool==='temple'?'temple':'city',weight:rarity[tier].weight}));
const byId=Object.fromEntries(entries.map(e=>[e.id,e]));
const pools=Object.fromEntries(['wreck','jungle','shrine','market','archive','palace','cavern','temple','island_secret','city_secret','caves_secret','temple_secret'].map(k=>[k,entries.filter(e=>e.pool===k)]));
const storyItems=[
 {id:'map_west',name:'Часть карты: Запад',w:1,h:1,region:'city',description:'Западная часть карты подземелий.'},
 {id:'map_east',name:'Часть карты: Восток',w:1,h:1,region:'city',description:'Восточная часть карты подземелий.'},
 {id:'map_north',name:'Часть карты: Север',w:1,h:1,region:'city',description:'Северная часть карты подземелий.'},
 {id:'map_south',name:'Часть карты: Юг',w:1,h:1,region:'city',description:'Южная часть карты подземелий.'},
 {id:'astral_core',name:'Астральное ядро',w:2,h:2,region:'caves',description:'Сердце механизма, чей свет напоминает стрелку странного компаса.'},
 {id:'star_navigator',name:'Звёздный навигатор',w:2,h:2,region:'temple',description:'Древний прибор показывает созвездие, которого нет на привычных картах. Странный компас отзывается на его свет.'}
];
const storyById=Object.fromEntries(storyItems.map(e=>[e.id,e]));
const oldTiers={coin:'common',ring:'uncommon',shell:'uncommon',crystal:'epic',idol:'epic',vase:'uncommon',astrolabe:'legendary',odd_compass:'story',map:'story',ancient_key:'story',seal_sun:'story',seal_moon:'story',seal_star:'story'};
function tier(id){return byId[id]?.tier||(storyById[id]?'story':oldTiers[id])||'common'}
function region(id){return byId[id]?.region||storyById[id]?.region||(['coin','ring','crystal','idol','vase','astrolabe'].includes(id)?'both':'island')}
function info(id){const e=byId[id]||storyById[id],r=rarity[tier(id)];return [r.frame,r.label+' находка',e?.description||'']}
function available(pool,bag=[]){return (pools[pool]||[]).filter(e=>!bag.some(p=>p.id===e.id))}
function draw(pool,value,bag=[]){const a=available(pool,bag);if(!a.length)return null;let n=Math.max(0,Math.min(.999999999,value))*a.reduce((s,e)=>s+e.weight,0);return a.find(e=>(n-=e.weight)<0)||a.at(-1)}
root.LootCatalog={rarity,entries,byId,storyItems,storyById,pools,tier,region,info,available,draw};
})(typeof module==='object'?module.exports:window);
