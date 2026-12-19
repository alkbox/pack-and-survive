(function(root){
'use strict';
const get=(file,key)=>typeof module==='object'?require(file)[key]:root[key];
const B=get('./balance.js','Balance'),Exp=get('./expedition.js','Exp'),Arc=get('./story-arc.js','StoryArc'),Collections=get('./collections.js','Collections'),Mastery=get('./mastery.js','Mastery');
const chapters=[
 ['seal','city','Открыть Затерянный город'],
 ['map','caves','Открыть Кристальные пещеры'],
 ['core','temple','Открыть Храм звёзд'],
 ['navigator',null,'Завершить звёздное путешествие']
];
const make=(stage,known,title)=>({id:stage.id,art:stage.art,title,hint:stage.hint,count:stage.need.filter(id=>known.has(id)).length,total:stage.need.length,region:stage.region,action:'trip'});
// Read-only recommendation. Chapter gates use the same evidence as expedition entry.
function next(p){
 const known=new Set(Exp.storyKnown(p)),arc=Arc.state(p);
 const completed=(p.history||[]).some(t=>['Успешное возвращение','Секретное возвращение'].includes(t.ending)&&t.reward?.qualified!==false);
 if(!completed&&!known.size&&!arc.count&&!Object.keys(p.delivered||{}).some(id=>p.delivered[id]))return {id:'first',art:'bag',title:'Первая экспедиция впереди',hint:'Собери чемодан и вернись с находкой.',region:'island',action:'regions'};
 for(const [id,dest,title] of chapters){
  const stage=Arc.byId[id];
  if(dest?!Exp.canTravel(dest,[...known]):!known.has('star_navigator'))return make(stage,known,title);
 }
 if(!arc.rows[0].done)return make(Arc.byId.compass,Arc.evidence(p),'Раскрыть тайну компаса');
 const sets=Collections.definitions.map(d=>({d,s:Collections.status(p,d.id)}));
 const ready=sets.find(x=>x.s.ready);
 if(ready)return {id:'collection-ready',art:'museum',title:ready.d.name,hint:'Коллекция собрана. Забери награду в музее.',count:ready.s.total,total:ready.s.total,action:'museum'};
 const tour=Arc.grandTour(p);
 if(tour.unlocked&&!tour.complete)return {id:'grand-tour',art:'star_navigator',title:'Большое путешествие',hint:B.story.regions[tour.next.region].name+' · '+Arc.tourRule,count:tour.count,total:tour.total,region:tour.next.region,action:'trip'};
 if(tour.complete&&!p.achievements?.claimed?.guardian)return {id:'guardian',art:'star_navigator',title:'Хранитель четырёх земель',hint:'Все испытания пройдены. Получи титул.',count:4,total:4,action:'achievements'};
 const atlas=Mastery.atlas(p);
 if(atlas.count<atlas.total){
  const card=atlas.cards.find(c=>!c.done),g=card.goals.find(g=>!g.done);
  return {id:'medal',art:'trophy',title:card.name,hint:g.label,count:g.count,total:g.target,action:'mastery'};
 }
 const unfinished=sets.filter(x=>!x.s.claimed).sort((a,b)=>a.s.missing.length-b.s.missing.length)[0];
 if(unfinished)return {id:'collection',art:'museum',title:unfinished.d.name,hint:unfinished.d.hint,count:unfinished.s.owned.length,total:unfinished.s.total,action:'museum'};
 return null;
}
const Goals={next};
if(typeof module==='object')module.exports={Goals};else root.Goals=Goals;
})(typeof globalThis!=='undefined'?globalThis:this);
