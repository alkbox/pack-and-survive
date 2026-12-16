(function(root){
'use strict';
const rewards=[50,75,100,125,150,200,300],supplies=['water','med','battery','provisions'];
const clone=x=>JSON.parse(JSON.stringify(x));
const validDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day);
function read(p){const d=p.daily||{};return {count:Number.isSafeInteger(d.count)&&d.count>=0?d.count:0,lastDay:validDay(d.lastDay)?d.lastDay:null,last:d.last||null,reserve:{...d.reserve}}}
function status(p,day){
 const d=read(p),today=d.lastDay===day,back=!!d.lastDay&&d.lastDay>day,available=validDay(day)&&!today&&!back;
 const index=today&&d.last?d.last.index:d.count%7,base=rewards[index]||rewards[0];
 const completed=today?(index+1):(d.count%7);
 return {index,base,completed,available,today,back,canDouble:today&&!!d.last&&!d.last.doubled,receipt:today?d.last:null,reserve:d.reserve,count:d.count}
}
// One base claim per calendar day; ad can be a direct 2x claim or a same-day upgrade.
function claim(p,day,double,maxCaps={},random=Math.random){
 const st=status(p,day);if(!st.available)return null;
 const n=clone(p),d=read(n),receipt={day,index:st.index,base:st.base,doubled:!!double,coins:st.base*(double?2:1),supply:null,reserved:false};
 n.coins+=receipt.coins;
 if(st.index===6){
  const idx=Math.min(supplies.length-1,Math.max(0,Math.floor(random()*supplies.length))),id=supplies[idx];receipt.supply=id;
  n.supplies??={};const value=Number(n.supplies[id])||0,max=Number(maxCaps[id])||0;
  if(value<max)n.supplies[id]=value+1;
  else{d.reserve[id]=(d.reserve[id]||0)+1;receipt.reserved=true}
 }
 d.lastDay=day;d.count++;d.last=receipt;n.daily=d;return n;
}
function double(p,day,maxCaps,random){const st=status(p,day);if(st.available)return claim(p,day,true,maxCaps,random);if(!st.canDouble)return null;
 const n=clone(p),d=read(n);n.coins+=d.last.base;d.last.doubled=true;d.last.coins=d.last.base*2;n.daily=d;return n
}
function redeem(p,id,max){
 const d=read(p),count=d.reserve[id]||0;if(!supplies.includes(id)||count<1||!Number.isSafeInteger(max)||max<1||(p.supplies[id]||0)>=max)return null;
 const n=clone(p);n.supplies[id]=(n.supplies[id]||0)+1;d.reserve[id]=count-1;n.daily=d;return n
}
root.Daily={rewards,supplies,read,status,claim,double,redeem};
})(typeof module==='object'?module.exports:window);
