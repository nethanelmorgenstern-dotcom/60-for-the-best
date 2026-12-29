const goalOptions=[['core','חיזוק שרירי הבטן והליבה'],['strength','כוח'],['walking','הליכות וסיבולת'],['general','כושר כללי'],['weight','ניהול משקל (18+)']];
const dayNames=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const questions=['איך קוראים לך?','מה תאריך הלידה שלך?','במה תרצה להתמקד?','מה רמת הניסיון שלך?','כמה זמן נוח לך להתאמן?','איפה נוח לך להתאמן?','איזה ציוד יש לך?','באילו ימים נוח לך להתאמן?','מה רמת הקושי המועדפת?','מתי תרצה תזכורת?','תרצה להוסיף כיף לאימונים?','מהו יעד הצעדים היומי שנוח לך?','גובה ומשקל (רשות, למבוגרים)'];
function defaultProfile(){return {name:'',birth:'',goals:['general'],level:'beginner',duration:15,place:'home',equipment:[],days:[0,1,2,3,4],difficulty:'easy',reminder:'',fun:false,height:'',weight:'',stepGoal:0,planVersion:2}}
function normalizeProfile(p){const v={...defaultProfile(),...p};v.goals=(v.goals||[]).filter(g=>goalOptions.some(a=>a[0]===g)&&(g!=='weight'||ageYears(v.birth)>=18));if(!v.goals.length)v.goals=['general'];delete v.food;delete v.habits;if(ageYears(v.birth)<18){delete v.height;delete v.weight}v.planVersion=2;return v}
function parseBirth(value){const text=String(value||'').trim();let iso=text;const m=text.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);if(m)iso=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');return /^\d{4}-\d{2}-\d{2}$/.test(iso)&&ageYears(iso)>=0&&ageYears(iso)<=120?iso:null;}
function displayBirth(value){return /^\d{4}-\d{2}-\d{2}$/.test(value||'')?value.split('-').reverse().join('.'):value||'';}
function ageYears(b){if(!/^\d{4}-\d{2}-\d{2}$/.test(b))return -1;const d=new Date(b+'T12:00:00');if(!Number.isFinite(+d)||localDate(d)!==b||b>localDate())return -1;const now=new Date();return now.getFullYear()-d.getFullYear()-((now.getMonth()<d.getMonth()||(now.getMonth()===d.getMonth()&&now.getDate()<d.getDate()))?1:0)}
function legacyTasks(p){return p.walk?['הליכה של '+p.walk+' דקות']:p.strength?['החלקת עקב · '+p.reps+' לכל צד','יד ורגל נגדיות · '+p.reps+' לכל צד','קימה מכיסא יציב · '+p.reps+' חזרות','דחיפה מול קיר · '+p.reps+' חזרות',...(p.w>=2?['פלאנק מול קיר · '+p.hold+' שניות']:[])]:['לקחתי יום מנוחה']}
const placeNames={home:'בבית',outdoor:'בחוץ',gym:'בחדר כושר'};
const equipmentOptions={home:[['chair','כיסא יציב'],['mat','מזרן'],['bands','גומיות'],['light','משקולות קלות']],outdoor:[['chair','ספסל יציב'],['mat','מזרן'],['bands','גומיות']],gym:[['chair','ספסל יציב'],['mat','מזרן'],['bands','גומיות'],['light','משקולות קלות'],['treadmill','הליכון'],['bike','אופני כושר']]};
function exercise(id,name,seconds,how,tip){return {id,name,seconds,how,tip}}
function buildWorkout(profile,index,minutes,kind){
 const g=new Set(profile.goals),core=g.has('core')||g.has('general'),strength=g.has('strength')||g.has('general'),equip=new Set(profile.equipment),age=ageYears(profile.birth),hard=profile.difficulty==='medium'&&profile.level!=='beginner'&&age>=18;
 const warm=Math.min(120,Math.round(minutes*60*.18)),cool=warm;
 const e=[exercise('warm','חימום קל',warm,'לכו במקום או בקצב איטי. גלגלו כתפיים בעדינות.','התחילו לאט ונשמו כרגיל.')];
 const cardio=equip.has('treadmill')&&profile.place==='gym'?['הליכה על הליכון','לכו בקצב נוח. החזיקו במעקה רק בעת הצורך.']:equip.has('bike')&&profile.place==='gym'?['אופני כושר','כוונו התנגדות קלה ודיווש נוח.']:['הליכה בקצב נוח','לכו במסלול בטוח, או במקום.'];
 const moves=[];
 if(kind==='walk'||g.has('walking')||g.has('weight')||g.has('general'))moves.push(exercise('walk',cardio[0],0,cardio[1],'קצב המאפשר לדבר במשפטים שלמים.'));
 if(kind!=='walk'){
  if(core||g.has('core')){moves.push(equip.has('mat')?exercise('heel','החלקת עקב',0,'שכבו על הגב עם ברכיים כפופות. החליקו עקב אחד קדימה והחזירו. החליפו צד.','שמרו על הגב נינוח; אין צורך להרים את הראש.'):exercise('knee','הרמת ברך בעמידה',0,'עמדו ליד קיר, הרימו ברך אחת מעט והחזירו. החליפו צד.','תנועה איטית ויציבה.'));moves.push(exercise('wallplank','פלאנק מול קיר',0,'הניחו אמות על הקיר, התרחקו מעט ושמרו על גוף ישר. נוחו לפי הצורך.','לא לעצור נשימה.'));}
  if(strength||g.has('strength')){moves.push(exercise('squat',equip.has('chair')?'קימה מכיסא':'כפיפת ברכיים קטנה',0,equip.has('chair')?'שבו על כיסא יציב, קומו באיטיות וחזרו לשבת.':'עמדו ברוחב האגן, כופפו מעט ברכיים והתרוממו.','ברכיים בכיוון אצבעות הרגליים.'));moves.push(exercise('push','דחיפה מול קיר',0,'עמדו מול קיר, ידיים ברוחב הכתפיים. כופפו מרפקים והתרחקו מהקיר.','שמרו על תנועה נשלטת.'));if(equip.has('bands')&&index>=14)moves.push(exercise('band','משיכה עם גומייה',0,'אחזו בגומייה מול החזה והרחיבו מעט את הידיים. החזירו לאט.','התנגדות קלה בלבד.'));}
 }
 if(!moves.length)moves.push(exercise('walk',cardio[0],0,cardio[1],'אפשר לעצור בכל רגע.'));
 const remaining=minutes*60-warm-cool,block=hard?50:40;
 if(moves.length===1&&moves[0].id==='walk'){e.push({...moves[0],seconds:remaining})}
 else {let left=remaining,k=0;while(left>0){const m=moves[k++%moves.length];const move=Math.min(left,block);e.push({...m,seconds:move});left-=move;if(left>0){const rest=Math.min(left,30);e.push(exercise('rest','הפסקה ומים',rest,'הירגעו, נשמו ושתו לפי הצורך.','אפשר להאריך את המנוחה.'));left-=rest}}}
 e.push(exercise('cool','סיום רגוע',cool,'האטו את הקצב ושחררו את הכתפיים והידיים.','אם יש כאב או סחרחורת, עצרו.'));return e;
}
function makePlan(input,base){const p=normalizeProfile(input),goal=new Set(p.goals),start=p.startDate||localDate(),first=new Date(start+'T12:00:00').getDay(),max=Math.min(30,Math.max(10,Number(p.duration)||15));let active=0;
 return base.map((_,i)=>{const scheduled=p.days.includes((first+i)%7);if(!scheduled)return {tasks:[],walk:0,rest:true,minutes:0,exercises:[]};
 const week=Math.floor(i/7),startFactor=p.level==='regular'?.65:p.level==='some'?.55:.40,minutes=Math.min(max,Math.max(5,Math.round(max*(startFactor+(1-startFactor)*Math.min(1,week/7)))));active++;
 const kind=goal.has('walking')&&!goal.has('strength')&&!goal.has('core')||active%3===1?'walk':'mixed';
 const exercises=buildWorkout(p,i,minutes,kind);return {tasks:['אימון '+minutes+' דקות '+placeNames[p.place]],walk:kind==='walk'?minutes:0,rest:false,minutes,exercises,kind};});
}
function choice(container,label,checked,change,disabled=false){const l=document.createElement('label');l.className='choice'+(disabled?' locked':'');const c=document.createElement('input');c.type='checkbox';c.checked=checked;c.disabled=disabled;c.onchange=()=>change(c.checked);l.append(c,document.createTextNode(label));container.append(l)}
function radioChoices(container,key,opts){for(const [value,label] of opts){const l=document.createElement('label');l.className='choice';const c=document.createElement('input');c.type='radio';c.name=key;c.checked=draft[key]===value;c.onchange=()=>{draft[key]=value;if(key==='place')draft.equipment=[]};l.append(c,document.createTextNode(label));container.append(l)}}
function multi(container,key,opts,lock=()=>false){for(const [value,label] of opts){const disabled=lock(value);choice(container,label,(draft[key]||[]).includes(value)&&!disabled,c=>{draft[key]=c?[...new Set([...(draft[key]||[]),value])]:draft[key].filter(x=>x!==value)},disabled)}}
function note(container,txt){const p=document.createElement('p');p.className='note';p.textContent=txt;container.append(p)}
function field(container,key,type,placeholder=''){const i=document.createElement('input');i.className='field';i.type=type;i.value=draft[key]??'';i.setAttribute('aria-label',placeholder||questions[step]);if(key==='birth'){i.type='text';i.value=displayBirth(draft.birth);i.dir='ltr';i.inputMode='text';i.maxLength=10;i.placeholder='DD.MM.YYYY';i.autocomplete='bday';}else if(type==='text'){i.maxLength=40;i.placeholder='השם שלך';i.autocomplete='given-name'}else if(type==='number'){i.inputMode='decimal';i.placeholder=placeholder;i.min='1';i.step='any'}i.oninput=()=>draft[key]=i.value;container.append(i)}
const challengeOptions=[['plank','אתגר פלאנק','יציבות וחיזוק הליבה'],['pullup','אתגר מתח','חיזוק הגב והידיים'],['core','אתגר בטן','חיזוק שרירי הליבה במגוון תרגילים'],['legs','אתגר רגליים','כוח ויציבות'],['squat','אתגר סקוואטים','תרגול תנועה וחיזוק הרגליים'],['pushup','אתגר שכיבות סמיכה','חיזוק פלג הגוף העליון']];
const difficultyOptions=[['easy','קל'],['medium','בינוני'],['hard','קשה'],['veryHard','ממש קשה']];
const challengeQuestions=['איך קוראים לך?','בן כמה אתה?','איזה אתגר תרצה לבחור?','מה רמת הקושי שלך?','להוסיף אתגר הרגלי חיים?'];
function challengeReady(p){return p?.challengeVersion===1&&challengeOptions.some(x=>x[0]===p.challenge)}
function challengeName(p=state.profile){return challengeOptions.find(x=>x[0]===p?.challenge)?.[1]||'האתגר שלי'}
function challengeAgeValid(v){return /^\d{1,3}$/.test(String(v))&&Number(v)>=1&&Number(v)<=120}
function challengeDifficultyAllowed(age,value){return difficultyOptions.some(x=>x[0]===value)&&(value!=='veryHard'||(challengeAgeValid(age)&&Number(age)>=16))}
function pendingChallengePlan(){return Array.from({length:60},()=>({tasks:[],walk:0,rest:false,minutes:0,exercises:[],pending:true}))}
function challengePending(n){return !!state.plan?.[n-1]?.pending}
function choiceCard(container,key,value,label,description='',disabled=false){
 const l=document.createElement('label');l.className='choice challengeChoice'+(disabled?' locked':'');const c=document.createElement('input');c.type='radio';c.name=key;c.value=value;c.checked=draft[key]===value&&!disabled;c.disabled=disabled;c.onchange=()=>{draft[key]=value};const t=document.createElement('span');const b=document.createElement('strong');b.textContent=label;t.append(b);if(description){const p=document.createElement('small');p.textContent=description;t.append(p)}l.append(c,t);container.append(l);
}
function showStep(){const a=el('answers');a.replaceChildren();el('question').textContent=challengeQuestions[step];el('stepLabel').textContent=mode==='lifestyle'?'שאלה קצרה על העדכון · 1 מתוך 1':'שלב '+(step+1)+' מתוך 5';el('stepFill').style.width=((step+1)*20)+'%';el('back').disabled=step===0||mode==='lifestyle';el('next').textContent=step===4?'שמירה והתחלה':'המשך';el('wizardError').textContent='';
 if(step===0){if(mode==='reset')note(a,'התחלה חדשה חד־פעמית: האתגר וההתקדמות מתחילים מחדש.');field(a,'name','text')}
 if(step===1){const i=document.createElement('input');i.className='field';i.type='text';i.inputMode='numeric';i.maxLength=3;i.placeholder='הגיל שלך בשנים';i.setAttribute('aria-label','גיל');i.value=draft.age??'';i.oninput=()=>draft.age=i.value;a.append(i)}
 if(step===2){for(const [id,name,desc] of challengeOptions)choiceCard(a,'challenge',id,name,desc);note(a,'אפשר להתחיל אתגר חדש לאחר סיום 60 הימים, או לשנות את האתגר בכל עת בהגדרות. שינוי אתגר מתחיל מסלול חדש.')}
 if(step===3){for(const [id,name] of difficultyOptions)choiceCard(a,'difficulty',id,name,id==='veryHard'&&!challengeDifficultyAllowed(draft.age,id)?'🔒 זמין מגיל 16':id==='veryHard'?'רמה מתקדמת — בהדרגה ובהתאם ליכולת':'',!challengeDifficultyAllowed(draft.age,id));note(a,'אפשר לשנות את רמת הקושי בהגדרות בכל עת. מנוחה והפסקות תמיד מותרות.')}
 if(step===4)lifestyleFields(a);
}
function validateStep(){let msg='';if(step===0){draft.name=String(draft.name||'').trim();if(!draft.name)msg='יש להזין שם'}if(step===1){if(!challengeAgeValid(draft.age))msg='יש להזין גיל תקין בשנים';else {draft.age=Number(draft.age);if(!challengeDifficultyAllowed(draft.age,draft.difficulty))draft.difficulty='easy'}}if(step===2&&!challengeOptions.some(x=>x[0]===draft.challenge))msg='יש לבחור אתגר אחד';if(step===3&&!challengeDifficultyAllowed(draft.age,draft.difficulty))msg='יש לבחור רמת קושי זמינה';if(step===4&&draft.lifestyle==='water'&&draft.waterChoice==='custom'&&!waterValid(draft.waterGoal))msg='יש להזין כמות אישית בין 0.25 ל־3 ליטר, או לבחור שתייה לפי הצורך.';el('wizardError').textContent=msg;return !msg}
