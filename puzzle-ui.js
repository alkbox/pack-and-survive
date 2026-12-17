function drawPuzzle(s,parent,update){
 const p=s.puzzle,d=Puzzles.definitions[p.id],hinted=hasPuzzleHint(s);
 const add=(tag,t,where=parent,cls='')=>{const el=document.createElement(tag);el.textContent=t;el.className=cls;where.append(el);return el};
 const button=(t,fn,where=parent,cls='')=>{const b=add('button',t,where,cls);b.type='button';b.onclick=fn;return b};
 const move=(action,i)=>{if(Exp.puzzleMove(s,action,i)){GameAudio.play('puzzle');update()}};
 const panel=add('section','',parent,'puzzle-panel puzzle-'+p.type);panel.dataset.puzzleType=p.type;
 const head=add('header','',panel,'puzzle-head');
 const title=add('div','',head,'puzzle-heading');add('h2',d.title,title);add('p',d.description,title,'puzzle-intro');
 const prize=add('div','',head,'puzzle-prize');const prizeArt=add('img','',prize);prizeArt.src=itemSrc(p.id);prizeArt.alt='';add('small','За решение',prize);
 const stage=add('section','',panel,'puzzle-stage');stage.setAttribute('aria-label','Игровое поле: '+d.title);
 if(p.type==='sequence'){
  add('blockquote',Puzzles.clue(p),stage,'puzzle-clue');
  const sequence=add('div','',stage,'star-sequence');
  for(let i=0;i<5;i++){const slot=add('div',i<p.board.length?Puzzles.starGlyphs[p.board[i]]:'·',sequence,'star-slot'+(i<p.board.length?' filled':''));slot.setAttribute('aria-label',(i+1)+': '+(i<p.board.length?Puzzles.starNames[p.board[i]]:'пусто'))}
  const keys=add('div','',stage,'star-keys');
  Puzzles.starGlyphs.forEach((g,i)=>{const b=button('',()=>move('tap',i),keys,'star-key');add('span',g,b);add('small',Puzzles.starNames[i],b);b.disabled=p.board.length===5||p.board.includes(i);b.setAttribute('aria-label',Puzzles.starNames[i])});
  const actions=add('div','',stage,'star-actions');button('Убрать последний',()=>move('undo'),actions).disabled=!p.board.length;button('Проверить порядок',()=>move('submit'),actions,'puzzle-primary').disabled=p.board.length!==5;
  if(p.feedback)add('p',p.feedback,stage,'puzzle-feedback puzzle-response').setAttribute('role','status');
 }else if(p.type==='lock'){
  add('blockquote',Puzzles.clue(p),stage,'puzzle-clue');
  const board=add('div','',stage,'lock-board');
  p.board.forEach((v,i)=>{const b=button('',()=>move('rotate',i),board,'lock-dial');add('span',Puzzles.glyphs[v],b,'lock-glyph');add('small',Puzzles.names[v],b);add('span','↻',b,'lock-turn').setAttribute('aria-hidden','true');b.setAttribute('aria-label','Диск '+(i+1)+': '+Puzzles.names[v]+'. Нажми для поворота')});
  button('Проверить замок',()=>move('submit'),stage,'puzzle-primary');
  if(p.feedback)add('p',p.feedback,stage,'puzzle-feedback puzzle-response').setAttribute('role','status');
 }else if(p.type==='mosaic'){
  const board=add('div','',stage,'mosaic-board');
  p.board.forEach((v,i)=>{const b=button('',()=>move('tap',i),board,'mosaic-tile'+(p.selected===i?' tile-selected':''));
   if(hinted&&v===0){b.classList.add('hint-tile');const mark=add('span','✦',b,'puzzle-tile-mark');mark.setAttribute('aria-hidden','true')}if(d.art)b.style.backgroundImage='url('+itemSrc(d.art)+')';b.style.backgroundPosition=(v%2*100)+'% '+(Math.floor(v/2)*100)+'%';b.setAttribute('aria-label','Плита '+(i+1));b.setAttribute('aria-pressed',String(p.selected===i));
  });
  const guide=add('div','',stage,'mosaic-guide');
  const img=add('img','',guide);img.src=itemSrc(d.art||'seal_complete');img.alt='Образец целого рисунка';add('small','Образец рисунка',guide);
 }else if(p.type==='lights'){
  const board=add('div','',stage,'crystal-board');
  p.board.forEach((v,i)=>{const b=button('',()=>move('tap',i),board,'crystal-switch'+(v?' lit':''));const gem=add('img','',b,'crystal-art');gem.src=itemSrc('crystal');gem.alt='';add('small',String(i+1),b);b.setAttribute('aria-label','Кристалл '+(i+1)+': '+(v?'горит':'погашен'));b.setAttribute('aria-pressed',String(!!v))});
  const count=p.board.filter(Boolean).length;const progress=add('div','',stage,'puzzle-light-status');add('span','Горит: '+count+'/9',progress);const meter=add('progress','',progress);meter.max=9;meter.value=count;meter.setAttribute('aria-label','Зажжённые кристаллы');
 }else{
  const face=add('div','',stage,'rings-face');
  add('span','▼',face,'rings-pointer').setAttribute('aria-hidden','true');
  p.board.forEach((v,i)=>{
   const ring=add('div','',face,'puzzle-ring ring-'+i);
   const dial=add('div','',ring,'ring-rotor');dial.style.transform='rotate('+v*90+'deg)';
   add('span','✦',dial,'ring-star');
  });
  const medallion=add('span','✧',face,'rings-medallion');medallion.setAttribute('aria-hidden','true');
  const options=add('div','',stage,'ring-controls');
  ['Внешнее','Среднее','Внутреннее'].forEach((name,i)=>{const b=button(name+' ↻',()=>move('rotate',i),options);b.setAttribute('aria-label','Повернуть '+name.toLowerCase()+' кольцо');if(p.board[i]===0)b.classList.add('ring-aligned')});
  add('p','Совпало: '+p.board.filter(v=>v===0).length+'/3',stage,'puzzle-feedback');
 }
 const status=add('p','Ходы: '+p.moves+(['lock','sequence'].includes(p.type)?' · Попытки: '+p.attempts:''),panel,'puzzle-status');status.setAttribute('role','status');
 const help=add('section','',panel,'puzzle-help');
 const helpHead=add('div','',help,'puzzle-help-head');add('h3','Помощь',helpHead);const wallet=add('span','',helpHead,'puzzle-wallet');const coin=add('img','',wallet);coin.src='assets/ui/hud/coins.webp';coin.alt='';add('span',String(profile.coins),wallet);wallet.setAttribute('aria-label','Монеты: '+profile.coins);
 if(hinted)add('p',Puzzles.coinHint(p),help,'puzzle-hint');
 else{const buy=button('Подсказка · '+Puzzles.hintPrice+' монет',()=>{if(purchasePuzzleHint(s))update()},help);buy.classList.add('puzzle-hint-button');buy.disabled=profile.coins<Puzzles.hintPrice}
 if(p.adMessage)add('p',p.adMessage,help,'puzzle-hint');
 if(RewardAds.available()){
  const stage=Puzzles.adStage(p),label=stage===0?'Решить часть за видео (1/2)':'Решить полностью за видео (2/2)';
  const feedback=add('p','',help,'puzzle-status');feedback.setAttribute('role','status');
  const ad=button((RewardAds.isTest()?'Тест · ':'')+label,async()=>{
   if(ad.disabled)return;ad.disabled=true;
   const result=await RewardAds.request('puzzle:'+p.id+':'+stage,()=>{
    if(trip!==s||s.puzzle!==p)return false;
    const next=JSON.parse(JSON.stringify(s));
    if(!Exp.puzzleAd(next,stage)||!persistTrip(next))return false;
    trip=next;return true
   });
   if(result==='granted')drawTrip();else{ad.disabled=false;feedback.textContent=RewardAds.messages[result]}
  },help,'reward-button puzzle-ad-button');ad.disabled=RewardAds.busy();
 }else add('small','Видео пока недоступно. Загадку можно решить самостоятельно.',help);
 const controls=add('div','',panel,'puzzle-controls');
 button('Сначала',()=>move('reset'),controls);
 button('Оставить загадку',()=>{const leave=()=>{if(s.ending||s.puzzle!==p)return;Exp.abandonPuzzle(s);update()};const message='Находка останется здесь. Её можно будет найти в следующей экспедиции.';if(typeof GameUI!=='undefined')GameUI.ask(message,leave,{title:'Оставить загадку?',accept:'Оставить',danger:true});else if(confirm(message))leave()},controls,'exp-discard');
}

