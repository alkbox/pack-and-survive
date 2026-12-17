(function(root){
 const sceneNames={I01:'beach',I02:'jungle',I03:'jungle',I04:'ruins',I05:'shrine',I06:'shore',I07:'market',I08:'cave',I09:'camp',I10:'camp',I11:'jungle',I12:'shrine',I13:'cave',I14:'ruins'};
 const regionNames={city:'lost_city',caves:'crystal_caves',temple:'star_temple'};
 function scene(node,region,ending){
  if(ending)return 'assets/scenes/camp.webp';
  if(regionNames[region])return 'assets/backgrounds/'+regionNames[region]+'.webp';
  return 'assets/scenes/'+(sceneNames[node]||'beach')+'.webp';
 }
 function used(s,C){return s.bag.reduce((n,p)=>{const [w,h]=C.dims(p.id,p.r);return n+w*h},0)}
 function supplies(s,Exp){return [
  ['provisions','+20 энергии · +10 здоровья',s.energy===100&&s.hp===100],
  ['water','+30 энергии',s.energy===100],['med','+35 здоровья',s.hp===100],
  ['thermos','+45 энергии',s.energy===100],['bandage','+20 здоровья',s.hp===100],
  ['battery','Зарядить фонарик',!s.bag.some(p=>p.id==='torch'&&p.charges<Exp.torchLimit(s))]
 ].filter(([id])=>Exp.has(s,id))}
 const JourneyView={scene,used,supplies};
 if(typeof module==='object')module.exports={JourneyView};else root.JourneyView=JourneyView;
})(typeof globalThis!=='undefined'?globalThis:this);
