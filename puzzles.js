(function(root){
'use strict';
const definitions={
 seal_sun:{type:'lock',title:'Замок Солнца',description:'На крышке сундука три диска с символами. Восстанови порядок по записке.'},
 seal_moon:{type:'mosaic',title:'Лунная мозаика',description:'Древняя печать разбита на четыре плиты. Нажми на две плиты, чтобы поменять их местами.'},
 seal_star:{type:'rings',title:'Звёздный механизм',description:'Совмести все три звезды с верхней отметкой. Внешнее кольцо вращает также среднее, а среднее — внутреннее.'}
};
const glyphs=['☀','☾','✦','◆'],names=['Солнце','Луна','Звезда','Ромб'];
const validIndex=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
function random(seed){let n=(Number(seed)||0)>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n}}
function shuffle(n,next){let a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=next()%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function create(id,seed=1){const d=definitions[id];if(!d)return null;const rng=random(seed);const p={id,type:d.type,initial:[],board:[],moves:0,attempts:0,selected:null,feedback:'',solved:false};
 if(d.type==='lock'){p.target=shuffle(4,rng).slice(0,3);p.initial=[0,0,0]}
 if(d.type==='mosaic'){p.initial=shuffle(4,rng);if(p.initial.every((v,i)=>v===i))[p.initial[0],p.initial[1]]=[p.initial[1],p.initial[0]];p.target=[0,1,2,3]}
 if(d.type==='rings'){p.initial=[1+rng()%3,1+rng()%3,1+rng()%3];p.target=[0,0,0]}
 p.board=p.initial.slice();return p
}
function match(p){return p.board.length===p.target.length&&p.board.every((v,i)=>v===p.target[i])}
function act(p,action,index){
 if(!p||p.solved||!definitions[p.id])return null;
 const n=JSON.parse(JSON.stringify(p));n.feedback='';
 if(action==='reset'){n.board=n.initial.slice();n.selected=null;return n}
 if(p.type==='lock'){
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
 }else return null;
 return n
}
function clue(p){
 if(p.type==='lock'){const missing=[0,1,2,3].find(i=>!p.target.includes(i));return names[p.target[0]]+' открывает путь. '+names[p.target[2]]+' замыкает путь. '+names[missing]+' не должно быть на дисках.'}
 return definitions[p.id].description
}
root.Puzzles={definitions,glyphs,names,create,act,clue,match};
})(typeof module==='object'?module.exports:window);
