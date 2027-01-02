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
const freeStreakDate=(d,weekendFree)=>weekendFree&&[5,6].includes(new Date(d+'T12:00:00').getDay());
const spanDays=(start,end)=>Math.round((Date.parse(end)-Date.parse(start))/86400000)+1;
function streaks(completed,today,weekendFree=false){
 const dates=new Set(Object.values(completed||{}).filter(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=today));
 const free=d=>freeStreakDate(d,weekendFree);
 // A streak starts only on a completed training day. Planned rest days maintain
 // its calendar length, whether or not the user opened the app on those days.
 const training=new Set([...dates].filter(d=>!free(d)));
 let best=0,start='',previous='';
 for(const date of [...training].sort()){
  let prior=dateOffset(date,-1);
  while(free(prior))prior=dateOffset(prior,-1);
  if(previous!==prior)start=date;
  let tail=date;
  while(dateOffset(tail,1)<=today&&free(dateOffset(tail,1)))tail=dateOffset(tail,1);
  best=Math.max(best,spanDays(start,tail));previous=date;
 }
 let end=training.has(today)||free(today)?today:dateOffset(today,-1);
 let required=end;while(free(required))required=dateOffset(required,-1);
 const current=previous&&previous===required?spanDays(start,end):0;
 return {current,best,dates,lastSuccess:previous,runStart:current?start:''};
}
