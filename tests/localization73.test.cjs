const assert=require('node:assert/strict'),fs=require('node:fs');
const {I18n:I}=require('../localization');
for(const f of ['locale-data','locale-content','locale-story','locale-loot','locale-events','locale-puzzles','locale-collections','locale-guide','locale-interface','locale-release'])require('../'+f);
const labels=[
 'Потратить 300 монет на «Странный компас»?','Выполнено 3 из 5','2/7 получено','День 3 · 100 монет ждут тебя','В резерве: 3 расходников','Схема чемодана 4 на 5',
 'Тест · Получить 150 монет за видео','Бонус дня 7: Вода +1 · в запасе, забери в магазине','Сегодня получено: 150 монет','Тест · Удвоить: +50 монет','Фонарик: запас пополнен.',
 'Ремонт: Фонарик (до +2)','Нож · в чемодане.','Помощь уже получена: Энергия +20','Первый экземпляр · +100 монет за успешную доставку','Коллекции · 3/14 · 1 нагр.',
 'Диск 1. Нажми для поворота','Закреплён в коллекции «Сокровища острова»','Не удалось сохранить прогресс. Проверь доступ к хранилищу браузера.',
 'Прогресс изменился в другой вкладке. Перезагрузи игру, чтобы продолжить.','Просмотр отменён. Награда не начислена.','Видео сейчас недоступно. Можно продолжить без него.',
 'Не помещается. Выбери подсвеченную клетку.','Чемодан выбран. Не поместившиеся вещи возвращены на склад.','Полный запас одного расходника за подтверждённый просмотр, один раз в день.',
 'Переходы заблокированы. Восстанови энергию расходниками или доступной видеопомощью. Если не получается — эвакуируйся с упакованными находками.',
 'Часть сохранений недоступна. Повреждённые или более новые файлы защищены от перезаписи.','«Фонарик» больше не будет в чемодане этой экспедиции.',
 '«Странный компас» останется здесь и не попадёт в музей.','Открой регион: Кристальные пещеры','Звёздный навигатор привезён! Компас открыл неизвестное созвездие.'
];
labels.push('Настройки звука и анимаций','Сборы на Таинственный остров','Поворот R','Чемодан 4 на 5','Отправиться на остров →');
const rows=fs.readFileSync(require.resolve('../locale-release.js'),'utf8').split('\n').filter(l=>l.includes('|'));
for(const row of rows){
 const [ru,...translated]=row.split('|');assert.equal(translated.length,7,row);assert(translated.every(x=>x.trim()&&!/[А-Яа-яЁё]/.test(x)),ru);
 const placeholders=s=>[...s.matchAll(/\{\d+\}/g)].map(x=>x[0]).sort();
 for(const x of translated)assert.deepEqual(placeholders(x),placeholders(ru),ru);
 if(!ru.includes('{'))labels.push(ru);
}
for(const text of labels)for(const [lang] of I.languages){
 const out=I.translate(text,lang);
 if(lang==='ru')assert.equal(out,text);else assert.doesNotMatch(out,/[А-Яа-яЁё]/,lang+': '+text);
 const nums=s=>(s.match(/\d+/g)||[]).sort();assert.deepEqual(nums(out),nums(text),lang+': '+text);
}
assert.equal(I.translate('Схема чемодана 4 на 5','en'),'Suitcase layout 4 by 5');
assert.equal(I.translate('Выполнено 3 из 5','tr'),'5 görevden 3 tamamlandı');
assert.equal(I.translate('Тест · Получить 150 монет за видео','en'),'Test · Get 150 coins for a video');
assert.equal(I.translate('Потратить 300 монет на «Странный компас»?','en'),'Spend 300 coins on “'+I.translate('Странный компас','en')+'”?');
// Reusing text/attributes after a locale switch must not resurrect stale translated text.
const text={nodeType:3,nodeValue:'Монеты'};
const attrs={'aria-label':'Энергия'};
const el={nodeType:1,tagName:'BUTTON',childNodes:[text],getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>attrs[k]=v};
const select={value:''},document={body:{nodeType:1,tagName:'BODY',childNodes:[el],getAttribute:()=>null},documentElement:{},getElementById:()=>select};
let notify;const ui=I.create({document,navigator:{languages:['en']},MutationObserver:class{constructor(cb){notify=cb}observe(){}}});ui.init();assert.equal(text.nodeValue,'Coins');
text.nodeValue='42';notify([{type:'characterData',target:text}]);delete attrs['aria-label'];notify([{type:'attributes',target:el}]);
text.nodeValue='Coins';attrs['aria-label']='Energy';notify([{type:'characterData',target:text},{type:'attributes',target:el}]);
ui.set('ru');assert.equal(text.nodeValue,'Coins');assert.equal(attrs['aria-label'],'Energy');assert.equal(select.value,'ru');
text.nodeValue='Потратить 300 монет на «Странный компас»?';notify([{type:'characterData',target:text}]);ui.set('de');assert.equal(select.value,'de');assert(!/[А-Яа-яЁё]/.test(text.nodeValue));ui.set('ru');assert.equal(text.nodeValue,'Потратить 300 монет на «Странный компас»?');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),css=fs.readFileSync(require.resolve('../localization.css'),'utf8');
assert(html.indexOf('locale-release.js')<html.indexOf('locale-init.js'));assert(html.includes('localization.js?v=020a73locale'));
assert(css.includes('grid-template-columns:34px minmax(0,1fr)')&&css.includes('grid-template-rows:auto auto'));
assert(css.includes('.language-setting select{flex:1 1 100%;width:100%;min-height:44px}'));
console.log('PASS: '+rows.length+' release rows, '+labels.length+' labels × 8 languages, dynamic grammar, numeric preservation, locale switching, stale content, responsive styles');
