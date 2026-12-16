function drawPuzzle(s,parent,update){
 const p=s.puzzle,d=Puzzles.definitions[p.id];
 const add=(tag,t,where=parent,cls='')=>{const el=document.createElement(tag);el.textContent=t;el.className=cls;where.append(el);return el};
 const button=(t,fn,where=parent,cls='')=>{const b=add('button',t,where,cls);b.type='button';b.onclick=fn;return b};
 const move=(action,i)=>{if(Exp.puzzleMove(s,action,i))update()};
 const panel=add('section','',parent,'puzzle-panel');
 add('h2',d.title,panel);add('p',d.description,panel,'puzzle-intro');
 if(p.type==='lock'){
  const clue=add('blockquote',Puzzles.clue(p),panel,'puzzle-clue');
  const board=add('div','',panel,'lock-board');
  p.board.forEach((v,i)=>{const b=button('',()=>move('rotate',i),board,'lock-dial');add('span',Puzzles.glyphs[v],b,'lock-glyph');add('small',Puzzles.names[v],b);b.setAttribute('aria-label','Диск '+(i+1)+': '+Puzzles.names[v]+'. Нажми для поворота')});
  button('Проверить замок',()=>move('submit'),panel,'puzzle-primary');
  if(p.feedback)add('p',p.feedback,panel,'puzzle-feedback').setAttribute('role','status');
 }else if(p.type==='mosaic'){
  const board=add('div','',panel,'mosaic-board');
  p.board.forEach((v,i)=>{const b=button('',()=>move('tap',i),board,'mosaic-tile'+(p.selected===i?' tile-selected':''));
   b.style.backgroundPosition=(v%2*100)+'% '+(Math.floor(v/2)*100)+'%';b.setAttribute('aria-label','Плита '+(i+1));b.setAttribute('aria-pressed',String(p.selected===i));
  });
  const guide=add('div','',panel,'mosaic-guide');
  const img=add('img','',guide);img.src=itemSrc('seal_complete');img.alt='Образец целой печати';add('small','Образец рисунка',guide);
 }else{
  const face=add('div','',panel,'rings-face');
  add('span','▼',face,'rings-pointer').setAttribute('aria-hidden','true');
  p.board.forEach((v,i)=>{
   const ring=add('div','',face,'puzzle-ring ring-'+i);
   const dial=add('div','',ring,'ring-rotor');dial.style.transform='rotate('+v*90+'deg)';
   add('span','✦',dial,'ring-star');
  });
  const options=add('div','',panel,'ring-controls');
  ['Внешнее','Среднее','Внутреннее'].forEach((name,i)=>{const b=button(name+' ↻',()=>move('rotate',i),options);b.setAttribute('aria-label','Повернуть '+name.toLowerCase()+' кольцо');if(p.board[i]===0)b.classList.add('ring-aligned')});
  add('p','Совпало: '+p.board.filter(v=>v===0).length+'/3',panel,'puzzle-feedback');
 }
 const status=add('p','Ходы: '+p.moves+(p.type==='lock'?' · Попытки: '+p.attempts:''),panel,'puzzle-status');status.setAttribute('role','status');
 const controls=add('div','',panel,'puzzle-controls');
 button('Сначала',()=>move('reset'),controls);
 button('Оставить загадку',()=>{if(confirm('Оставить загадку? Осколок останется здесь, но его можно будет найти в следующей экспедиции.')){Exp.abandonPuzzle(s);update()}},controls);
}
