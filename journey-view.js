(function(root){
 const sceneNames={I01:'beach',I02:'jungle',I03:'jungle',I04:'ruins',I05:'shrine',I06:'shore',I07:'market',I08:'cave',I09:'camp',I10:'camp',I11:'jungle',I12:'shrine',I13:'cave',I14:'ruins'};
 const regionNames={city:'lost_city',caves:'crystal_caves',temple:'star_temple'};
 function scene(node,region,ending){
  if(ending)return 'assets/scenes/camp.webp';
  if(regionNames[region])return 'assets/backgrounds/'+regionNames[region]+'.webp';
  return 'assets/scenes/'+(sceneNames[node]||'beach')+'.webp';
 }
 function route(s,i,Exp){
  const [label,next,,,tool,loot]=Exp.nodes[s.node][2][i];
  const energy=Exp.choiceCost(s,i),damage=Exp.choiceDamage(s,i);
  const reason=Exp.choiceBlocked(s,i)?'Уже собрано':tool&&!Exp.has(s,tool)?'Нет предмета':Exp.exhausted(s)?'Энергия исчерпана':s.energy<energy?'Недостаточно энергии':'';
  const returning=next==='I10'||['I09','C06','V07','T07'].includes(next)&&!loot&&!tool;
  // A local action is illustrated by its current scene, not by the reward or a future discovery.
  const island=!s.region||s.region==='island';
  const location=returning?'I09':s.node==='I01'?next:island&&(tool||loot)?s.node:next;
  const art=returning?'assets/scenes/camp.webp':scene(location,s.region,false);
  const position=['50% 50%','76% 48%','24% 54%','62% 72%','38% 30%','90% 50%'][i%6];
  return {index:i,label,tool,energy,damage,reason,art,position,returning};
 }
 function used(s,C){return s.bag.reduce((n,p)=>{const [w,h]=C.dims(p.id,p.r);return n+w*h},0)}
 function supplies(s,Exp){return [
  ['provisions','+20 энергии · +10 здоровья',s.energy===100&&s.hp===100],
  ['water','+30 энергии',s.energy===100],['med','+35 здоровья',s.hp===100],
  ['thermos','+45 энергии',s.energy===100],['bandage','+20 здоровья',s.hp===100],
  ['battery','Зарядить фонарик',!s.bag.some(p=>p.id==='torch'&&p.charges<Exp.torchLimit(s))]
 ].filter(([id])=>Exp.has(s,id))}
 const JourneyView={scene,route,used,supplies};
 if(typeof module==='object')module.exports={JourneyView};else root.JourneyView=JourneyView;
})(typeof globalThis!=='undefined'?globalThis:this);
