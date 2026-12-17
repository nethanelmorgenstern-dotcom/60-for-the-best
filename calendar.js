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
function streaks(completed,today){
 const dates=new Set(Object.values(completed).filter(d=>d&&d<=today));
 let current=0,best=0,run=0,previous='';
 for(const date of [...dates].sort()){
  run=previous===dateOffset(date,-1)?run+1:1;
  best=Math.max(best,run);previous=date;
 }
 let cursor=dates.has(today)?today:dateOffset(today,-1);
 while(dates.has(cursor)){current++;cursor=dateOffset(cursor,-1)}
 return {current,best,dates};
}
