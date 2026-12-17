/* Alpha 36: report actual state changes, never predicted rewards or costs. */
(function(root){
'use strict';
const capture=s=>({hp:s.hp,energy:s.energy,charges:Object.fromEntries((s.bag||[]).filter(p=>Number.isFinite(p.charges)).map(p=>[p.id,p.charges]))});
function changes(before,after){
 const result=[];
 for(const id of ['hp','energy']){
  const delta=after[id]-before[id];
  if(Number.isFinite(delta)&&delta!==0)result.push({kind:id,id,delta});
 }
 for(const id of new Set([...Object.keys(before.charges),...Object.keys(after.charges)])){
  const a=before.charges[id],b=after.charges[id];
  // Newly packed gear is not a recharge. Missing spent consumables have zero charges.
  if(!Number.isFinite(a))continue;
  const delta=(b??0)-a;
  if(delta)result.push({kind:'charge',id,delta});
 }
 return result;
}
const signed=n=>(n>0?'+':'−')+Math.abs(n);
function supplySound(id){return ['water','thermos'].includes(id)?'drink':id==='battery'||id==='repair_kit'?'repair':id==='provisions'?'eat':'heal'}
function create(env){
 let current=null,timer=null;const rejected=new WeakMap();
 function clear(){if(timer!==null)env.clearTimeout(timer);timer=null;current?.remove();current=null}
 function show({title,icon='assets/ui/bag.png',detail='',deltas=[],tone='neutral'}){
  clear();
  const box=env.document.createElement('div');box.className='action-feedback action-'+tone;box.setAttribute('role','status');box.setAttribute('aria-live','polite');box.setAttribute('aria-atomic','true');
  function add(tag,cls,text,parent=box){const node=env.document.createElement(tag);node.className=cls;node.textContent=text;parent.append(node);return node}
  const pic=add('img','action-feedback-art','');pic.src=icon;pic.alt='';
  const body=add('div','action-feedback-body','');add('strong','action-feedback-title',title,body);
  if(detail)add('span','action-feedback-detail',detail,body);
  if(deltas.length){
   const chips=add('div','action-feedback-chips','',body);
   for(const d of deltas){
    const chip=add('span','action-chip '+(d.delta>0?'gain':'loss'),'',chips);
    const img=add('img','action-chip-art','',chip);img.src=d.kind==='charge'?env.itemSrc(d.id):'assets/ui/hud/'+(d.kind==='hp'?'heart':'energy')+'.webp';img.alt='';
    const name=d.kind==='hp'?'здоровье':d.kind==='energy'?'энергия':env.nameOf(d.id)+' · заряды';
    add('span','action-chip-value',signed(d.delta),chip);
    chip.setAttribute('aria-label',name+' '+signed(d.delta));chip.title=name+' '+signed(d.delta);
   }
  }
  env.document.body.append(box);current=box;
  timer=env.setTimeout(()=>{if(current===box)clear()},deltas.length>2?5200:3600);
  return box;
 }
 function report(before,state,opts){
  const deltas=changes(before,capture(state));
  if(!deltas.length&&!opts.detail)return null;
  return show({...opts,deltas,tone:deltas.some(d=>d.kind==='hp'&&d.delta<0)?'danger':deltas.some(d=>d.delta>0)?'positive':'neutral'});
 }
 function reject(board){if(!board)return;const previous=rejected.get(board);if(previous!==undefined)env.clearTimeout(previous);board.classList.remove('packing-reject');void board.offsetWidth;board.classList.add('packing-reject');rejected.set(board,env.setTimeout(()=>{board.classList.remove('packing-reject');rejected.delete(board)},420))}
 return {show,report,clear,reject,capture,supplySound};
}
root.FeedbackCore={capture,changes,signed,supplySound,create};
if(typeof document!=='undefined'&&typeof window!=='undefined')root.GameFeedback=create({document,setTimeout:(fn,ms)=>setTimeout(fn,ms),clearTimeout:id=>clearTimeout(id),itemSrc:id=>itemSrc(id),nameOf:id=>Core.get(id)?.name||id});
})(typeof module==='object'?module.exports:window);
