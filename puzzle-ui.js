// Render feedback is transient; it never enters a saved puzzle or changes its rules.
const puzzleReactions=new WeakMap();
function drawPuzzle(s,parent,update){
 const p=s.puzzle,d=Puzzles.definition(p),hinted=hasPuzzleHint(s);
 const reaction=puzzleReactions.get(s);puzzleReactions.delete(s);
 const changed=i=>reaction?.id===p.id&&reaction.board[i]!==p.board[i];
 const animate=(el,i)=>{if(changed(i))el.classList.add('puzzle-moved')};
 const hintLight=hinted&&p.type==='lights'?Puzzles.nextLightMove(p):-1;
 const add=(tag,t,where=parent,cls='')=>{const el=document.createElement(tag);el.textContent=t;el.className=cls;where.append(el);return el};
 const button=(t,fn,where=parent,cls='')=>{const b=add('button',t,where,cls);b.type='button';b.onclick=fn;return b};
 const move=(action,i,ev)=>{
  const keyboard=ev?.detail===0,control=ev?.currentTarget?.dataset?.puzzleControl;
  const before=p.board.slice();
  if(!Exp.puzzleMove(s,action,i))return;
  const solved=!s.puzzle||s.puzzle.solved;
  if(!solved)puzzleReactions.set(s,{id:p.id,board:before,action,index:i});
  if(!solved)GameAudio.play(action==='submit'?'error':action==='rotate'?'rotate':'puzzle');
  if(update()===false)return;
  if(solved&&typeof GameFeedback!=='undefined')GameFeedback.show({title:'Тайник открыт',icon:itemSrc(p.id),detail:'Упакуй находку, чтобы забрать её с собой.',tone:'positive'});
  if(!solved&&keyboard&&control){const next=document.querySelector?.('[data-puzzle-control="'+control+'"]');if(next&&!next.disabled)next.focus?.({preventScroll:true})}
 };
 const panel=add('section','',parent,'puzzle-panel puzzle-'+p.type);panel.dataset.puzzleType=p.type;
 const head=add('header','',panel,'puzzle-head');
 const title=add('div','',head,'puzzle-heading');add('h2',d.title,title);add('p',d.description,title,'puzzle-intro');
 const prize=add('div','',head,'puzzle-prize');const prizeArt=add('img','',prize);prizeArt.src=itemSrc(p.id);prizeArt.alt='';add('small','Находка',prize);
 const stage=add('section','',panel,'puzzle-stage');stage.setAttribute('aria-label','Игровое поле: '+d.title);
 if(p.type==='sequence'){
  add('blockquote',Puzzles.clue(p),stage,'puzzle-clue');
  const sequence=add('div','',stage,'star-sequence');
  for(let i=0;i<5;i++){const slot=add('div',i<p.board.length?Puzzles.starGlyphs[p.board[i]]:'·',sequence,'star-slot'+(i<p.board.length?' filled':''));slot.dataset.order=String(i+1);animate(slot,i);slot.setAttribute('aria-label',(i+1)+': '+(i<p.board.length?Puzzles.starNames[p.board[i]]:'пусто'))}
  const keys=add('div','',stage,'star-keys');
  Puzzles.starGlyphs.forEach((g,i)=>{const b=button('',ev=>move('tap',i,ev),keys,'star-key');b.dataset.puzzleControl='symbol-'+i;add('span',g,b);add('small',Puzzles.starNames[i],b);b.disabled=p.board.length===5||p.board.includes(i);b.setAttribute('aria-label',Puzzles.starNames[i])});
  const actions=add('div','',stage,'star-actions');const undo=button('Убрать последний',ev=>move('undo',undefined,ev),actions);undo.dataset.puzzleControl='undo';undo.disabled=!p.board.length;const verify=button('Проверить порядок',ev=>move('submit',undefined,ev),actions,'puzzle-primary');verify.dataset.puzzleControl='verify';verify.disabled=p.board.length!==5;
  if(p.feedback){const response=add('p',p.feedback,stage,'puzzle-feedback puzzle-response'+(!p.solved?' puzzle-incorrect':''));if(reaction?.action==='submit')response.classList.add('puzzle-response-enter');response.setAttribute('role','status')}
 }else if(p.type==='slide'){
  const board=add('div','',stage,'slide-board'),blank=p.board.indexOf(0),allowed=Puzzles.slideNeighbors(blank),hint=hinted?Puzzles.nextSlideMove(p):-1;
  p.board.forEach((v,i)=>{const b=button('',ev=>move('tap',i,ev),board,'slide-tile'+(!v?' slide-blank':allowed.includes(i)?' slide-ready':''));b.dataset.puzzleControl='slide-'+i;b.disabled=!v||!allowed.includes(i);
   if(v){b.style.backgroundImage='url('+itemSrc(d.art)+')';b.style.backgroundPosition=((v-1)%3*50)+'% '+(Math.floor((v-1)/3)*100)+'%';add('span',String(v),b,'slide-number');animate(b,i)}
   else add('span','·',b,'slide-gap');
   if(i===hint)b.classList.add('puzzle-hint-target');b.setAttribute('aria-label',v?'Плита '+v:'Пустая клетка');
  });
  const guide=add('div','',stage,'mosaic-guide');const img=add('img','',guide);img.src=itemSrc(d.art);img.alt='Образец целого рисунка';add('small','Образец рисунка',guide);
 }else if(p.type==='pipes'){
  const connected=Puzzles.pipeReach(p.board),hint=hinted?Puzzles.nextPipeMove(p):-1;
  const legend=add('div','',stage,'pipe-legend');add('span','Вход →',legend);add('span','→ Выход',legend);
  const board=add('div','',stage,'pipe-board');
  const directions=[[1,'north'],[2,'east'],[4,'south'],[8,'west']];
  p.board.forEach((v,i)=>{const lit=connected.indices.includes(i),b=button('',ev=>move('rotate',i,ev),board,'pipe-tile'+(lit?' pipe-lit':'')+(i===0?' pipe-start':i===8?' pipe-end':''));b.dataset.puzzleControl='pipe-'+i;
   const channel=add('span','',b,'pipe-channel');channel.setAttribute('aria-hidden','true');
   for(const [bit,dir] of directions)if(v&bit)add('span','',channel,'pipe-arm pipe-'+dir);
   add('span','',channel,'pipe-joint');add('span',String(i+1),b,'pipe-number');animate(channel,i);
   if(i===hint)b.classList.add('puzzle-hint-target');b.setAttribute('aria-label','Канал '+(i+1)+': '+directions.filter(([bit])=>v&bit).map(([,dir])=>({north:'Вверх',east:'Вправо',south:'Вниз',west:'Влево'})[dir]).join(' · '));
  });
  const progress=add('div','',stage,'puzzle-light-status');add('span','Соединено: '+connected.indices.length+'/9',progress);
  const meter=add('progress','',progress);meter.max=9;meter.value=connected.indices.length;meter.setAttribute('aria-label','Соединённые каналы');
 }else if(p.type==='lock'){
  add('blockquote',Puzzles.clue(p),stage,'puzzle-clue');
  const board=add('div','',stage,'lock-board');
  p.board.forEach((v,i)=>{const b=button('',ev=>move('rotate',i,ev),board,'lock-dial');b.dataset.puzzleControl='dial-'+i;const glyph=add('span',Puzzles.glyphs[v],b,'lock-glyph');animate(glyph,i);if(hinted&&i===1)b.classList.add('puzzle-hint-target');add('small',Puzzles.names[v],b);add('span','↻',b,'lock-turn').setAttribute('aria-hidden','true');b.setAttribute('aria-label','Диск '+(i+1)+': '+Puzzles.names[v]+'. Нажми для поворота')});
  button('Проверить замок',ev=>move('submit',undefined,ev),stage,'puzzle-primary').dataset.puzzleControl='verify';
  if(p.feedback){const response=add('p',p.feedback,stage,'puzzle-feedback puzzle-response'+(!p.solved?' puzzle-incorrect':''));if(reaction?.action==='submit')response.classList.add('puzzle-response-enter');response.setAttribute('role','status')}
 }else if(p.type==='mosaic'){
  const board=add('div','',stage,'mosaic-board');
  p.board.forEach((v,i)=>{const b=button('',ev=>move('tap',i,ev),board,'mosaic-tile'+(p.selected===i?' tile-selected':''));
   b.dataset.puzzleControl='tile-'+i;animate(b,i);if(hinted&&v===0){b.classList.add('hint-tile');const mark=add('span','✦',b,'puzzle-tile-mark');mark.setAttribute('aria-hidden','true')}if(d.art)b.style.backgroundImage='url('+itemSrc(d.art)+')';b.style.backgroundPosition=(v%2*100)+'% '+(Math.floor(v/2)*100)+'%';b.setAttribute('aria-label','Плита '+(i+1));b.setAttribute('aria-pressed',String(p.selected===i));
  });
  const guide=add('div','',stage,'mosaic-guide');
  const img=add('img','',guide);img.src=itemSrc(d.art||'seal_complete');img.alt='Образец целого рисунка';add('small','Образец рисунка',guide);const selection=add('p',p.selected===null?'Нажми первую плиту':'Теперь нажми плиту для обмена',stage,'puzzle-step');selection.setAttribute('role','status');
 }else if(p.type==='lights'){
  const board=add('div','',stage,'crystal-board');
  p.board.forEach((v,i)=>{const b=button('',ev=>move('tap',i,ev),board,'crystal-switch'+(v?' lit':''));b.dataset.puzzleControl='crystal-'+i;animate(b,i);if(i===hintLight)b.classList.add('puzzle-hint-target');const gem=add('img','',b,'crystal-art');gem.src=itemSrc('crystal');gem.alt='';add('small',String(i+1),b);b.setAttribute('aria-label','Кристалл '+(i+1)+': '+(v?'горит':'погашен'));b.setAttribute('aria-pressed',String(!!v));
   const preview=active=>Array.from(board.children).forEach((el,j)=>{if(Math.abs(j%3-i%3)+Math.abs(Math.floor(j/3)-Math.floor(i/3))<=1){if(active)el.classList.add('crystal-neighbor');else el.classList.remove?.('crystal-neighbor')}});
   b.onpointerenter=ev=>{if(ev.pointerType==='mouse')preview(true)};b.onpointerleave=()=>preview(false);b.onfocus=()=>preview(true);b.onblur=()=>preview(false)
  });
  const count=p.board.filter(Boolean).length;const progress=add('div','',stage,'puzzle-light-status');add('span','Горит: '+count+'/9',progress);const meter=add('progress','',progress);meter.max=9;meter.value=count;meter.setAttribute('aria-label','Зажжённые кристаллы');
 }else{
  const face=add('div','',stage,'rings-face');
  add('span','▼',face,'rings-pointer').setAttribute('aria-hidden','true');
  p.board.forEach((v,i)=>{
   const ring=add('div','',face,'puzzle-ring ring-'+i+(v===0?' ring-ready':''));
   const dial=add('div','',ring,'ring-rotor');dial.style.transform='rotate('+v*90+'deg)';
   if(changed(i)&&reaction.action==='rotate'){dial.style.setProperty?.('--ring-from',(v===0?-90:(v-1)*90)+'deg');dial.style.setProperty?.('--ring-to',v*90+'deg');dial.classList.add('ring-moving')}
   add('span','✦',dial,'ring-star');
  });
  const medallion=add('span','✧',face,'rings-medallion');medallion.setAttribute('aria-hidden','true');
  const options=add('div','',stage,'ring-controls');
  ['Внешнее','Среднее','Внутреннее'].forEach((name,i)=>{const b=button(name+' ↻',ev=>move('rotate',i,ev),options);b.dataset.puzzleControl='ring-'+i;b.setAttribute('aria-label','Повернуть '+name.toLowerCase()+' кольцо');if(p.board[i]===0)b.classList.add('ring-aligned');if(p.board[i]===0)b.setAttribute('aria-label','Повернуть '+name.toLowerCase()+' кольцо (совпало)')});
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
   if(result==='granted'){drawTrip();if(trip&&!trip.puzzle&&trip.pending&&typeof GameFeedback!=='undefined')GameFeedback.show({title:'Тайник открыт',icon:itemSrc(p.id),detail:'Упакуй находку, чтобы забрать её с собой.',tone:'positive'})}else{ad.disabled=false;feedback.textContent=RewardAds.messages[result]}
  },help,'reward-button puzzle-ad-button');ad.disabled=RewardAds.busy();
 }else add('small','Видео пока недоступно. Загадку можно решить самостоятельно.',help);
 const controls=add('div','',panel,'puzzle-controls');
 button('Сначала',ev=>move('reset',undefined,ev),controls).dataset.puzzleControl='reset';
 button('Оставить загадку',()=>{const leave=()=>{if(s.ending||s.puzzle!==p)return;Exp.abandonPuzzle(s);update()};const message='Находка останется здесь. Её можно будет найти в следующей экспедиции.';if(typeof GameUI!=='undefined')GameUI.ask(message,leave,{title:'Оставить загадку?',accept:'Оставить',danger:true});else if(confirm(message))leave()},controls,'exp-discard');
}

