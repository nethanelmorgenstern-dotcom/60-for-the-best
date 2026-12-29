// 60-day challenge planner. Targets are optional totals, not one continuous set.
const challengeSpecs={
 plank:{name:'פלאנק',unit:'sec',levels:{easy:[30,60,5],medium:[60,90,5],hard:[90,120,5]},limit:135},
 pushup:{name:'שכיבות סמיכה',unit:'rep',levels:{easy:[5,15,2],medium:[15,30,2],hard:[30,50,3]},limit:55},
 pullup:{name:'מתח',unit:'rep',levels:{easy:[1,1,0],medium:[3,3,0],hard:[5,5,0]},limit:10},
 hang:{name:'תלייה על המתח (Dead Hang)',unit:'sec',levels:{easy:[15,30,5],medium:[30,60,5],hard:[60,90,5]},limit:100}
};
const challengeMoves=p=>!p||p.age<8||p.difficulty==='veryHard'?[]:p.challenge==='pullup'?['pullup','hang']:['plank','pushup'].includes(p.challenge)?[p.challenge]:[];
const moveText=(id,n)=>challengeSpecs[id].name+' · '+n+' '+(challengeSpecs[id].unit==='sec'?'שניות':'חזרות');
const moveDelta=id=>challengeSpecs[id].unit==='sec'?5:1;
function moveBounds(p,id,w=8){
 const s=challengeSpecs[id],level=s.levels[p.difficulty],history=p.challengeFeedback||{};
 if(!level)return null;
 let [start,finish,inc]=level,adj=0;
 for(const [week,answers] of Object.entries(history))if(Number(week)<w){const f=answers[id];adj+=f==='easy'?moveDelta(id):f==='hard'?-moveDelta(id):0}
 // A goal is always optional; no automatic escalation beyond a conservative ceiling.
 const min=s.unit==='sec'?5:1,limit=p.age<16&&id==='hang'?Math.min(s.limit,60):s.limit;
 const goal=Math.max(min,Math.min(limit,finish+adj));
 const target=Math.max(min,Math.min(goal,start+inc*w+adj,limit));
 return {goal,target};
}
const exerciseGuides={
 plank:{how:'הניחו אמות על מזרן, מרפקים מתחת לכתפיים. מתחו את הרגליים לאחור ושמרו על קו ישר מהראש עד העקבים. נשמו כרגיל.',tip:'אפשר לבצע מול קיר או על הברכיים. חלקו את הזמן למקטעים קצרים ונוחו ביניהם. עצרו אם הגב כואב.',alt:'פלאנק על האמות — גוף ישר ומרפקים מתחת לכתפיים'},
 pushup:{how:'הניחו ידיים מעט מעבר לרוחב הכתפיים. שמרו על גוף ישר, כופפו מרפקים בנוחות ודחפו בחזרה בשליטה.',tip:'אפשר לבצע מול קיר, על משטח יציב מוגבה או על הברכיים. חלקו את החזרות לסטים עם מנוחה; עצרו לפני כשל.',alt:'שכיבת סמיכה — תנוחת התחלה ותנוחה נמוכה'},
 pullup:{how:'אחזו במוט יציב ברוחב הכתפיים, נעזרו בהגבהה יציבה או בסיוע מאמן לפי הצורך. משכו את הגוף כלפי מעלה בשליטה והורידו לאט, בלי תנופה.',tip:'אם מתח מלא קשה, נסו מתח מסייע או עד 5 חזרות חלקיות עם תמיכה, לפי היכולת בלבד. אל תקפצו למוט גבוה ואל תמשיכו בכאב.',alt:'מתח בסיוע — אחיזה במוט ותנועה מבוקרת כלפי מעלה'},
 hang:{how:'אחזו במוט יציב בשתי ידיים, עם רגליים קרובות לרצפה או לתמיכה. תלו את הגוף בעדינות, בלי להתנדנד, ונשמו באופן רגיל.',tip:'אפשר לתמוך חלק מהמשקל ברגליים. חלקו את הזמן למספר מקטעים, נוחו ביניהם ועצרו אם האחיזה נחלשת או יש כאב.',alt:'תלייה על מתח — שתי ידיים על מוט, גוף אנכי'}
};
function waterValid(v){return Number.isFinite(Number(v))&&Number(v)>=0.25&&Number(v)<=3}
function normalizedChallenge(p){return {...p,challengeVersion:1,planVersion:4,lifestyle:['water','reading','none'].includes(p.lifestyle)?p.lifestyle:'none',waterGoal:p.lifestyle==='water'&&waterValid(p.waterGoal)?Number(p.waterGoal):null,challengeFeedback:p.challengeFeedback||{}}}
function challengeEntry(p,i,date){
 const ids=challengeMoves(p),week=Math.floor(i/7),pending=!ids.length,weekend=[5,6].includes(new Date(date+'T12:00:00').getDay());
 const moves=ids.map(id=>({id,...moveBounds(p,id,week),unit:challengeSpecs[id].unit}));
 const tasks=moves.map(m=>moveText(m.id,m.target));
 if(p.lifestyle==='water')tasks.push(waterValid(p.waterGoal)?'שתייה · '+Number(p.waterGoal).toLocaleString('he-IL')+' ליטר (יעד אישי)':'שתייה לפי הצורך');
 const training={tasks,moves,rest:false,pending,walk:0,minutes:0,exercises:[]};
 if(pending)return {...training,tasks:[],moves:[]};
 return {...(weekend?{...training,tasks:[],moves:[],rest:true}:training),training};
}
function makeChallengePlan(p,old=null,reset=false){
 const start=reset?localDate():dateOffset(state.date,1-state.active);
 return Array.from({length:60},(_,i)=>{
  const previous=old?.[i];
  if(!reset&&previous&&(Object.hasOwn(state.completed,i+1)||(i+1===state.active&&state.checks.length)))return previous;
  return challengeEntry(p,i,dateOffset(start,i));
 });
}
// Keep weekends on real Friday/Saturday even after a missed training day.
function alignChallengeCalendar(s){
 if(s.profile?.planVersion!==4||!Array.isArray(s.plan))return;
 for(let i=s.active-1;i<60;i++){
  if(Object.hasOwn(s.completed,i+1)||(i+1===s.active&&s.checks.length))continue;
  const e=s.plan[i],training=e?.training;if(!training)continue;
  const off=[5,6].includes(new Date(dateOffset(s.date,i+1-s.active)+'T12:00:00').getDay());
  s.plan[i]={...(off?{...training,tasks:[],moves:[],rest:true}:training),training};
 }
}
function changeChallengeProfile(p,schedule){
 if(nativeTracker)state=JSON.parse(nativeTracker.saveProfile(activeId,JSON.stringify(p),JSON.stringify(schedule),false));
 else{state.profile=p;state.plan=schedule;persist()}
}
function migrateChallenge(){
 if(!challengeReady(state.profile)||state.profile.planVersion===4)return false;
 const p=normalizedChallenge(state.profile);p.lifestyleAsked=false;
 changeChallengeProfile(p,makeChallengePlan(p,state.plan));return true;
}
function lifestyleFields(a){
 for(const [id,title,desc] of [['none','ללא אתגר נוסף','רק האתגר הגופני שלי'],['water','אתגר שתייה','יעד אישי באותו גובה לאורך המסלול'],['reading','אתגר קריאה','Coming Soon']])choiceCard(a,'lifestyle',id,title,desc);
 const box=document.createElement('div');box.className='habitOptions';box.id='habitOptions';a.append(box);
 function paint(){
  box.replaceChildren();if(draft.lifestyle==='reading'){note(box,'Coming Soon · אתגר הקריאה בתכנון ויהיה זמין בקרוב.');return}
  if(draft.lifestyle!=='water')return;
  const h=document.createElement('h3');h.textContent='כמה תרצה לשתות ביום?';box.append(h);
  const choices=[['regular','שתייה לפי הצורך (מומלץ)','ללא כמות מחייבת'],['1','1 ליטר','יעד אישי'],['1.5','1.5 ליטר','יעד אישי'],['2','2 ליטר','יעד אישי'],['custom','כמות מותאמת','בחרו את הכמות שמתאימה לכם']];
  for(const [id,label,desc] of choices)choiceCard(box,'waterChoice',id,label,desc);
  if(draft.waterChoice==='custom'){const input=document.createElement('input');input.type='number';input.min='.25';input.max='3';input.step='.25';input.inputMode='decimal';input.className='field';input.placeholder='ליטרים';input.value=draft.waterGoal??'';input.setAttribute('aria-label','כמות שתייה בליטרים');input.oninput=()=>draft.waterGoal=input.value;box.append(input)}
  note(box,'אל תשתו בכוח כדי להגיע ליעד. הצורך משתנה לפי גיל, מזג אוויר, פעילות ומצב בריאותי. אם יש הנחיית הגבלת נוזלים, פעלו לפיה.');
  box.querySelectorAll('input[type=radio]').forEach(r=>r.addEventListener('change',()=>{if(r.value!=='custom')draft.waterGoal=r.value==='regular'?null:Number(r.value);paint()}));
 }
 a.querySelectorAll('input[name=lifestyle]').forEach(r=>r.addEventListener('change',paint));paint();
}
function challengeFeedbackWeek(){
 const p=state.profile;if(!challengeMoves(p).length||p.planVersion!==4)return null;
 const week=Math.floor((state.active-1)/7),todayDone=Object.hasOwn(state.completed,state.active);
 const lastTraining=!(state.plan||[]).slice(state.active,(week+1)*7).some(e=>!e.rest&&!e.pending&&e.moves?.length);
 if(todayDone&&lastTraining&&state.plan.slice(week*7,Math.min(60,(week+1)*7)).some((e,i)=>e.moves?.length&&Object.hasOwn(state.completed,week*7+i+1)))return week;
 return week>0&&state.plan.slice((week-1)*7,week*7).some((e,i)=>e.moves?.length&&Object.hasOwn(state.completed,(week-1)*7+i+1))?week-1:null;
}
function renderChallengeFeedback(){
 const box=el('weeklyChallengeFeedback');box.replaceChildren();
 const week=challengeFeedbackWeek(),p=state.profile,ids=challengeMoves(p);if(week===null||!ids.length){box.hidden=true;return}
 const answered=p.challengeFeedback?.[week]||{},left=ids.filter(id=>!answered[id]);box.hidden=!left.length;if(!left.length)return;
 const h=document.createElement('h3');h.textContent='משוב שבועי';box.append(h);
 const t=document.createElement('p');t.className='note';t.textContent='איך הרגיש שבוע '+(week+1)+'? המשוב מתאים את ההמשך ואת היעד האישי שלך.';box.append(t);
 for(const id of left){const line=document.createElement('div');line.className='feedbackMove';const title=document.createElement('strong');title.textContent=challengeSpecs[id].name;line.append(title);const buttons=document.createElement('div');buttons.className='feedbackButtons';
 for(const [v,label] of [['easy','קל מדי'],['ok','בדיוק מתאים'],['hard','קשה מדי']]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>applyChallengeFeedback(week,id,v);buttons.append(b)}line.append(buttons);box.append(line)}
}
function applyChallengeFeedback(week,id,value){
 if(!challengeMoves(state.profile).includes(id)||week!==challengeFeedbackWeek()||state.profile.challengeFeedback?.[week]?.[id])return;
 const p={...state.profile,challengeFeedback:{...state.profile.challengeFeedback,[week]:{...state.profile.challengeFeedback?.[week],[id]:value}}};
 const schedule=makeChallengePlan(p,state.plan);
 changeChallengeProfile(p,schedule);render(false);
}
let challengeSession=null,challengeTick=0;
function stopChallengeClock(){clearInterval(challengeTick);challengeTick=0;if(challengeSession?.started){challengeSession.left=Math.max(0,challengeSession.left-(Date.now()-challengeSession.started)/1000);challengeSession.started=0}}
function openChallengeMove(index){
 const m=entryFor(day)?.moves?.[index];if(!m)return;
 stopChallengeClock();challengeSession={owner:activeId,date:state.date,day,index,move:m,left:m.target,started:0};
 const guide=exerciseGuides[m.id];el('moveTitle').textContent=challengeSpecs[m.id].name;el('moveGoal').textContent=moveText(m.id,m.target);el('moveHow').textContent=guide.how;el('moveTip').textContent=guide.tip;el('moveArt').src='exercise-'+m.id+'.svg';el('moveArt').alt=guide.alt;
 el('challengeMoveDialog').showModal();paintChallengeClock();
}
function paintChallengeClock(){
 const s=challengeSession;if(!s)return;const timed=s.move.unit==='sec',left=Math.ceil(Math.max(0,s.left-(s.started?(Date.now()-s.started)/1000:0)));
 const valid=s.owner===activeId&&s.day===state.active&&s.date===localDate();
 el('challengeTimer').hidden=!timed||!settings().timer;el('challengeTimerToggle').hidden=!timed||!settings().timer||!valid;
 el('challengeClock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 el('challengeTimer').style.setProperty('--pct',100*(1-left/s.move.target)+'%');
 el('challengeTimerToggle').textContent=s.started?'השהיה / מנוחה':left?'הפעלת טיימר':'הזמן הסתיים';el('challengeTimerToggle').disabled=!left;
 el('challengeMoveDone').disabled=!valid||(timed&&settings().timer&&settings().strict&&left>0);
 el('challengeMoveDone').hidden=!valid;
 if(!left&&s.started){stopChallengeClock();playSound('win');el('challengeTimerToggle').textContent='הזמן הסתיים';}
}
function initChallengeUI(){
 el('challengeTimerToggle').onclick=()=>{if(!challengeSession)return;if(challengeSession.started)stopChallengeClock();else if(challengeSession.left>0){challengeSession.started=Date.now();challengeTick=setInterval(paintChallengeClock,100)}paintChallengeClock()};
 el('challengeMoveClose').onclick=()=>el('challengeMoveDialog').close();
 el('challengeMoveDialog').addEventListener('close',()=>{stopChallengeClock();challengeSession=null});
 el('challengeMoveDone').onclick=()=>{const s=challengeSession;if(!s||s.owner!==activeId||s.day!==state.active||s.date!==localDate())return;stopChallengeClock();day=s.day;saveTask(s.index,true,true);el('challengeMoveDialog').close()};
 el('pendingEdit').onclick=()=>openWizard('edit');
}
function showChallengeLifestylePrompt(){if(challengeReady(state.profile)&&state.profile.lifestyleAsked===false){openWizard('lifestyle');step=4;showStep()}}
