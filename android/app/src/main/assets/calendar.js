const localDate=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map((n,i)=>String(n).padStart(i?2:4,'0')).join('-');
function dateOffset(key,delta){
 const [y,m,d]=key.split('-').map(Number);
 return localDate(new Date(y,m-1,d+delta,12));
}
const nextUnfinished=completed=>Array.from({length:60},(_,i)=>i+1).find(n=>!Object.hasOwn(completed,n))||60;
function rollDay(state,today){
 if(today<=state.date)return false;
 const missed=!Object.hasOwn(state.completed,state.active);
 state.restarted=missed&&state.checks.length>0;
 state.active=nextUnfinished(state.completed);
 state.date=today;
 state.checks=[];
 return true;
}
function streaks(completed,today,weekendFree=false){
 const dates=new Set(Object.values(completed).filter(d=>d&&d<=today));
 const free=d=>weekendFree&&[5,6].includes(new Date(d+'T12:00:00').getDay());
 let current=0,best=0,run=0,previous='';
 for(const date of [...dates].sort()){
  let prior=dateOffset(date,-1);
  while(free(prior)&&!dates.has(prior))prior=dateOffset(prior,-1);
  run=previous===prior?run+1:1;
  best=Math.max(best,run);previous=date;
 }
 let cursor=dates.has(today)?today:dateOffset(today,-1);
 while(dates.has(cursor)||free(cursor)){if(dates.has(cursor))current++;cursor=dateOffset(cursor,-1)}
 return {current,best,dates};
}
