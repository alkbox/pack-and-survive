(function(root){
'use strict';
const definitions={
 seal_sun:{type:'lock',title:'Замок Солнца',description:'На крышке сундука три диска с символами. Восстанови порядок по записке.'},
 seal_moon:{type:'mosaic',title:'Лунная мозаика',description:'Древняя печать разбита на четыре плиты. Нажми на две плиты, чтобы поменять их местами.'},
 seal_star:{type:'rings',title:'Звёздный механизм',description:'Совмести все три звезды с верхней отметкой. Внешнее кольцо вращает также среднее, а среднее — внутреннее.'},
 map_west:{type:'lock',title:'Шифр картографа',description:'Три диска скрывают часть карты. Восстанови порядок по записке.'},
 map_east:{type:'rings',title:'Кольца картографа',description:'Совмести три звезды с верхней отметкой. Внешнее кольцо вращает среднее, среднее — внутреннее.'},
 map_north:{type:'mosaic',art:'map_complete',title:'Разбитая карта',description:'Поменяй местами плиты, чтобы восстановить рисунок карты.'},
 map_south:{type:'lights',title:'Световые знаки',description:'Зажги все девять кристаллов. Нажатие переключает выбранный и его соседей сверху, снизу, слева и справа.'},
 astral_core:{type:'lights',title:'Астральный механизм',description:'Восстанови свет девяти кристаллов. Каждый переключает себя и соседей по вертикали и горизонтали.'},
 star_navigator:{type:'sequence',title:'Небесный порядок',description:'На каменной плите шесть созвездий. Выбери пять в нужном порядке по надписи. Лишнее созвездие оставь нетронутым.'}
};
// New city puzzles are enabled only for new expeditions; existing saved challenges retain their original rules.
const variants={
 map_west:{type:'pipes',title:'Каналы картографа',description:'Поворачивай плиты, чтобы соединить вход и выход через все девять каналов.'},
 map_north:{type:'slide',art:'map_complete',title:'Сдвижная карта',description:'Передвигай соседние плиты в пустую клетку. Собери рисунок и порядок от 1 до 5.'}
};
function definition(p){if(!p)return null;const original=definitions[p.id],variant=variants[p.id];return variant?.type===p.type?variant:original?.type===p.type?original:null}
const slideTarget=[1,2,3,4,5,0];
const slideNeighbors=i=>Array.from({length:6},(_,j)=>j).filter(j=>Math.abs(j%3-i%3)+Math.abs(Math.floor(j/3)-Math.floor(i/3))===1);
function swap(a,i,j){const n=a.slice();[n[i],n[j]]=[n[j],n[i]];return n}
function nextSlideMove(p){
 const key=a=>a.join(''),target=key(p.target),start=key(p.board);if(start===target)return -1;
 const queue=[{board:p.board,first:-1}],seen=new Set([start]);
 for(let q=0;q<queue.length;q++){const {board,first}=queue[q],empty=board.indexOf(0);
  for(const i of slideNeighbors(empty)){const b=swap(board,empty,i),k=key(b),step=first<0?i:first;if(k===target)return step;if(!seen.has(k)){seen.add(k);queue.push({board:b,first:step})}}
 }return -1
}
// Four bits represent north/east/south/west. Two serpentine layouts use all nine tiles.
const pipePaths=[[0,1,2,5,4,3,6,7,8],[0,3,6,7,4,1,2,5,8]];
const pipeDirs=[[-1,0,1,4],[0,1,2,8],[1,0,4,1],[0,-1,8,2]];
const turnPipe=v=>((v<<1)&15)|(v>>3);
function pipeTarget(path){
 const a=Array(9).fill(0);a[0]=8;a[8]=2;
 for(let j=1;j<path.length;j++){const i=path[j-1],k=path[j],dr=Math.floor(k/3)-Math.floor(i/3),dc=k%3-i%3;const d=pipeDirs.find(x=>x[0]===dr&&x[1]===dc);a[i]|=d[2];a[k]|=d[3]}return a
}
function pipeReach(board){
 const seen=new Set(),queue=[];if(board[0]&8){queue.push(0);seen.add(0)}
 for(let q=0;q<queue.length;q++){const i=queue[q];for(const [dr,dc,bit,op] of pipeDirs){
  const r=Math.floor(i/3)+dr,c=i%3+dc,j=r*3+c;
  if(r>=0&&r<3&&c>=0&&c<3&&(board[i]&bit)&&(board[j]&op)&&!seen.has(j)){seen.add(j);queue.push(j)}
 }}
 return {indices:[...seen],complete:seen.size===9&&!!(board[8]&2)}
}
function nextPipeMove(p){return p.board.findIndex((v,i)=>v!==p.target[i])}
function validVariant(p){
 if(!definition(p)||!variants[p.id]||variants[p.id].type!==p.type)return false;
 const arrays=[p.board,p.initial,p.target,...(p.checkpoint!==undefined?[p.checkpoint]:[])];if(!arrays.every(Array.isArray))return false;
 if(p.type==='slide')return p.target.join(',')===slideTarget.join(',')&&arrays.every(a=>a.length===6&&a.every(Number.isInteger)&&a.slice().sort((x,y)=>x-y).join(',')==='0,1,2,3,4,5'&&(a.join(',')===slideTarget.join(',')||nextSlideMove({board:a,target:slideTarget})>=0));
 if(p.type==='pipes'){const targets=pipePaths.map(pipeTarget);if(!targets.some(t=>t.join(',')===p.target.join(',')))return false;return arrays.every(a=>a.length===9&&a.every((v,i)=>Number.isInteger(v)&&[p.target[i],turnPipe(p.target[i]),turnPipe(turnPipe(p.target[i])),turnPipe(turnPipe(turnPipe(p.target[i])))].includes(v)))}
 return false
}
const glyphs=['☀','☾','✦','◆'],names=['Солнце','Луна','Звезда','Ромб'];
const starGlyphs=['☀','☾','✦','◆','✶','✧'],starNames=['Солнце','Луна','Звезда','Ромб','Корона','Комета'];
const validIndex=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
function random(seed){let n=(Number(seed)||0)>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n}}
function shuffle(n,next){let a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=next()%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function toggled(board,index){const n=board.slice(),x=index%3,y=Math.floor(index/3);for(let i=0;i<9;i++)if(Math.abs(i%3-x)+Math.abs(Math.floor(i/3)-y)<=1)n[i]=1-n[i];return n}
function nextLightMove(p){
 const key=a=>a.join(''),target=key(p.target),start=key(p.board);if(start===target)return -1;
 const queue=[{board:p.board,first:-1}],seen=new Set([start]);
 for(let q=0;q<queue.length;q++)for(let i=0;i<9;i++){const b=toggled(queue[q].board,i),k=key(b),first=queue[q].first<0?i:queue[q].first;if(k===target)return first;if(!seen.has(k)){seen.add(k);queue.push({board:b,first})}}
 return -1
}
function create(id,seed=1,version=0){const d=version===61&&variants[id]?variants[id]:definitions[id];if(!d)return null;const rng=random(seed);const p={id,type:d.type,initial:[],board:[],moves:0,attempts:0,selected:null,feedback:'',solved:false};
 if(d.type==='lock'){p.target=shuffle(4,rng).slice(0,3);p.initial=[0,0,0]}
 if(d.type==='mosaic'){p.initial=shuffle(4,rng);if(p.initial.every((v,i)=>v===i))[p.initial[0],p.initial[1]]=[p.initial[1],p.initial[0]];p.target=[0,1,2,3]}
 if(d.type==='rings'){p.initial=[1+rng()%3,1+rng()%3,1+rng()%3];p.target=[0,0,0]}
 if(d.type==='lights'){p.target=Array(9).fill(1);p.initial=p.target.slice();for(const i of shuffle(9,rng).slice(0,3+rng()%4))p.initial=toggled(p.initial,i);if(p.initial.every(v=>v===1))p.initial=toggled(p.initial,4)}
 if(d.type==='sequence'){p.target=shuffle(6,rng).slice(0,5);p.initial=[]}
 if(d.type==='slide'){p.target=slideTarget.slice();p.initial=p.target.slice();let prev=-1;for(let i=0,n=7+(rng()>>>16)%4;i<n;i++){const blank=p.initial.indexOf(0),opts=slideNeighbors(blank).filter(x=>x!==prev),j=opts[(rng()>>>16)%opts.length];p.initial=swap(p.initial,blank,j);prev=blank}if(p.initial.join(',')===p.target.join(','))p.initial=swap(p.initial,5,4)}
 if(d.type==='pipes'){p.target=pipeTarget(pipePaths[(rng()>>>16)%pipePaths.length]);p.initial=p.target.map(v=>{for(let n=(rng()>>>16)%4;n>0;n--)v=turnPipe(v);return v});if(pipeReach(p.initial).complete)p.initial[0]=turnPipe(p.initial[0])}
 p.board=p.initial.slice();return p
}
function match(p){if(p.type==='pipes')return pipeReach(p.board).complete;return p.board.length===p.target.length&&p.board.every((v,i)=>v===p.target[i])}
function act(p,action,index){
 if(!p||p.solved||!definition(p))return null;
 const n=JSON.parse(JSON.stringify(p));n.feedback='';
 if(action==='reset'){n.board=(n.checkpoint||n.initial).slice();n.selected=null;return n}
 if(p.type==='sequence'){
  if(action==='tap'&&validIndex(index,6)&&n.board.length<5&&!n.board.includes(index)){n.board.push(index);n.moves++}
  else if(action==='undo'&&n.board.length){n.board.pop();n.moves++}
  else if(action==='submit'&&n.board.length===5){n.attempts++;n.solved=match(n);n.feedback=n.solved?'Навигатор пробуждён.':'Порядок не совпадает. Проверь надпись.'}
  else return null;
 }else if(p.type==='slide'&&action==='tap'&&validIndex(index,6)){
  const empty=n.board.indexOf(0);if(!slideNeighbors(empty).includes(index))return null;
  n.board=swap(n.board,empty,index);n.moves++;n.solved=match(n);
 }else if(p.type==='pipes'&&action==='rotate'&&validIndex(index,9)){
  n.board[index]=turnPipe(n.board[index]);n.moves++;n.solved=match(n);
 }else if(p.type==='lock'){
  if(action==='rotate'&&validIndex(index,3)){n.board[index]=(n.board[index]+1)%4;n.moves++}
  else if(action==='submit'){n.attempts++;n.solved=match(n);n.feedback=n.solved?'Замок открыт.':'Не совпало. Проверь записку.'}
  else return null;
 }else if(p.type==='mosaic'&&action==='tap'&&validIndex(index,4)){
  if(n.selected===null)n.selected=index;
  else if(n.selected===index)n.selected=null;
  else{[n.board[n.selected],n.board[index]]=[n.board[index],n.board[n.selected]];n.selected=null;n.moves++;n.solved=match(n)}
 }else if(p.type==='rings'&&action==='rotate'&&validIndex(index,3)){
  n.board[index]=(n.board[index]+1)%4;
  if(index<2)n.board[index+1]=(n.board[index+1]+1)%4;
  n.moves++;n.solved=match(n)
 }else if(p.type==='lights'&&action==='tap'&&validIndex(index,9)){n.board=toggled(n.board,index);n.moves++;n.solved=match(n)}else return null;
 return n
}
function clue(p){
 if(p.type==='sequence'){const [a,b,c,d,e]=p.target;const missing=[0,1,2,3,4,5].find(i=>!p.target.includes(i));return starNames[a]+' открывает путь. '+starNames[e]+' завершает его. '+starNames[c]+' сразу после символа «'+starNames[b]+'». '+starNames[d]+' следует за символом «'+starNames[c]+'». '+starNames[missing]+' не входит в порядок.'}
 if(p.type==='lock'){const missing=[0,1,2,3].find(i=>!p.target.includes(i));return names[p.target[0]]+' открывает путь. '+names[p.target[2]]+' замыкает путь. '+names[missing]+' не должно быть на дисках.'}
 return definition(p).description
}
const hintPrice=50;
function coinHint(p){
 if(!p||!definition(p))return '';
 if(p.type==='sequence')return 'Второе созвездие: '+starNames[p.target[1]]+'.';
 if(p.type==='lock')return 'Средний диск: '+names[p.target[1]]+'.';
 if(p.type==='slide')return 'Следующая плита: '+p.board[nextSlideMove(p)]+'.';
 if(p.type==='pipes')return 'Поверни канал: '+(nextPipeMove(p)+1)+'.';
 if(p.id==='map_north')return 'Плита со входом и красной начальной точкой находится слева сверху.';
 if(p.type==='mosaic')return 'Плита с золотой меткой должна находиться в левом верхнем углу.';
 if(p.type==='lights')return 'Следующий правильный ход: кристалл '+(nextLightMove(p)+1)+' (слева направо, сверху вниз).';
 return 'Начни с внешнего кольца, затем выровняй среднее и только потом внутреннее.';
}
function adStage(p){return p?.adStage===1?1:0}
function assist(p,expectedStage){
 if(!p||p.solved||!definition(p)||expectedStage!==adStage(p))return null;
 const n=JSON.parse(JSON.stringify(p));n.selected=null;n.feedback='';
 if(expectedStage===1){n.board=n.target.slice();n.solved=true;n.adStage=2;return n}
 n.adStage=1;
 if(n.type==='sequence'){let i=0;while(i<n.board.length&&n.board[i]===n.target[i])i++;if(i===5){n.adMessage='Порядок уже выставлен. Нажми «Проверить порядок».'}else if(i===4){n.adMessage='Последний символ: '+starNames[n.target[4]]+'.';n.board=n.target.slice(0,4)}else{n.board=n.target.slice(0,i+1);n.adMessage='Начало порядка выставлено правильно. Продолжи по надписи.'}n.checkpoint=n.board.slice();return n}
 if(n.type==='slide'||n.type==='pipes'){
  const i=n.type==='slide'?nextSlideMove(n):nextPipeMove(n);
  if(i<0){n.adMessage='Все элементы уже совпадают. Проверь замок.';return n}
  const board=n.type==='slide'?swap(n.board,n.board.indexOf(0),i):n.board.map((v,j)=>j===i?turnPipe(v):v);
  if(match({...n,board}))n.adMessage=n.type==='slide'?'Последняя плита: '+n.board[i]+'.':'Последний поворот: канал '+(i+1)+'.';
  else{n.board=board;n.adMessage='Один правильный ход выполнен.'}
  n.checkpoint=n.board.slice();return n
 }
 if(n.type==='lights'){
  const i=nextLightMove(n);if(i<0){n.adMessage='Все кристаллы уже зажжены.';return n}
  const board=toggled(n.board,i);
  if(board.every((v,j)=>v===n.target[j]))n.adMessage='Последний ход: нажми кристалл '+(i+1)+'.';
  else{n.board=board;n.adMessage='Один правильный ход выполнен.'}
  n.checkpoint=n.board.slice();return n
 }
 const i=n.board.findIndex((v,j)=>v!==n.target[j]);
 if(i===-1)n.adMessage='Все элементы уже совпадают. Проверь замок.';
 else{
  const before=n.board.slice();
  if(n.type==='lock')n.board[i]=n.target[i];
  else if(n.type==='mosaic'){const j=n.board.indexOf(n.target[i]);[n.board[i],n.board[j]]=[n.board[j],n.board[i]]}
  else {const turns=(4-n.board[i])%4;n.board[i]=0;if(i<2)n.board[i+1]=(n.board[i+1]+turns)%4}
  if(match(n)){
   n.board=before;
   if(n.type==='mosaic')n.adMessage='Последний ход: поменяй плиты '+(i+1)+' и '+(before.indexOf(n.target[i])+1)+'.';
   else if(n.type==='rings')n.adMessage='Последний шаг: поверни '+['внешнее','среднее','внутреннее'][i]+' кольцо '+((4-before[i])%4)+' раз(а).';
   else {n.board[i]=n.target[i];n.adMessage='Все диски выставлены. Нажми «Проверить замок».'}
  }else n.adMessage='Один элемент выставлен правильно. Продолжи решение.';
 }
 n.checkpoint=n.board.slice();
 return n
}
root.Puzzles={definitions,variants,definition,validVariant,slideNeighbors,nextSlideMove,pipeReach,nextPipeMove,glyphs,names,starGlyphs,starNames,create,act,clue,match,coinHint,hintPrice,adStage,assist,nextLightMove};
})(typeof module==='object'?module.exports:window);
