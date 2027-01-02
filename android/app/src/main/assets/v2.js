// Version 2 settings, session player and progress-safe migration.
const settingsKey=()=> 'sixty.settings.2.'+activeId;
const settings=()=>({timer:true,strict:false,sound:true,motion:true,...read(settingsKey(),{})});
function setSettings(p){localStorage.setItem(settingsKey(),JSON.stringify({...settings(),...p}));if(nativeTracker?.setStrictTimer)nativeTracker.setStrictTimer(!!(settings().timer&&settings().strict));applySettings()}
function applySettings(){const s=settings();document.body.classList.toggle('noMotion',!s.motion);for(const [id,key] of [['timerEnabled','timer'],['strictTimer','strict'],['soundEnabled','sound'],['motionEnabled','motion']])el(id).checked=s[key];el('strictTimer').disabled=!s.timer;el('settingsAdventure').checked=gameData().fun;el('settingsName').textContent=state.profile?.name||'הפרופיל שלי';if(nativeTracker?.setStrictTimer&&state.strictTimer!==!!(s.timer&&s.strict))nativeTracker.setStrictTimer(!!(s.timer&&s.strict))}
function playSound(type='step'){if(!settings().sound)return;try{const AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();const notes=type==='win'?[523,659,784]:[660,880];notes.forEach((hz,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.13;osc.type='sine';osc.frequency.value=hz;gain.gain.setValueAtTime(.1,t);gain.gain.exponentialRampToValueAtTime(.001,t+.18);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.2)});setTimeout(()=>ctx.close(),800)}catch{}}
const entryFor=n=>state.plan?.[n-1]||null;
function restFor(n){return !!entryFor(n)?.rest}
function workoutFor(n){const entry=entryFor(n);if(entry?.exercises?.length)return entry.exercises;const p=normalizeProfile(state.profile||defaultProfile());return buildWorkout(p,n-1,Math.max(5,walkFor(n)||Math.min(15,p.duration)),walkFor(n)?'walk':'mixed')}
function migrateV2(){
 if(!state.profile||state.profile.planVersion===2)return false;
 const p=normalizeProfile(state.profile);p.fun=gameData().fun;p.startDate=dateOffset(state.date,1-state.active);const next=makePlan(p,plan);
 for(let n=1;n<=60;n++){if(Object.hasOwn(state.completed,n)||(n===state.active&&state.checks.length))next[n-1]=state.plan?.[n-1]||{tasks:legacyTasks(plan[n-1]),walk:plan[n-1].walk}}
 if(nativeTracker)state=JSON.parse(nativeTracker.saveProfile(activeId,JSON.stringify(p),JSON.stringify(next),false));else{state.profile=p;state.plan=next;persist()}
 return state.profile?.planVersion===2;
}
function markRest(){if(!restFor(state.active)||Object.hasOwn(state.completed,state.active))return;if(nativeTracker&&nativeTracker.finishRest)state=JSON.parse(nativeTracker.finishRest());else if(!nativeTracker){state.completed[state.active]=state.date;state.checks=[];persist()}}
function openSettings(page='main'){el('settingsDialog').showModal();settingsPage(page)}
function settingsPage(page){for(const n of ['main','account','training','appearance','reminders','about'])el('settings-'+n).hidden=n!==page;el('settingsBack').hidden=page==='main';applySettings()}
function deleteLocalProfile(){
 const name=state.profile?.name||'הפרופיל שלי';if(!confirm('למחוק את הפרופיל של '+name+' ואת כל ההתקדמות שלו? הפעולה בלתי הפיכה.'))return;
 const id=activeId,group=readGroup();if(group?.members.some(m=>m.id===id))localStorage.removeItem('sixty.localGroup');
 const streakKeys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k?.startsWith('sixty.streak.seen.3.'+id+'.'));
 const keys=[...streakKeys,storageKey(id),'sixty.game.1.'+id,'sixty.game.celebrated.'+id,'sixty.settings.2.'+id,'sixty.widgetStyle.'+id,'sixty.stepGoal.'+id,'sixty.reminder.sent.'+id,'sixty.feedback.2.'+id,'sixty.chests.2.'+id,'sixty.stepGoal.asked.21.'+id,'sixty.steps.celebrated.'+id,'sixty.previousChallenge.'+id];
 if(nativeTracker){state=JSON.parse(nativeTracker.deleteProfile(id));activeId=state.id||'legacy'}
 else{let list=profiles().filter(p=>p.id!==id);keys.forEach(k=>localStorage.removeItem(k));if(id==='legacy')localStorage.removeItem('bitnua60');if(!list.length)list=[{id:'legacy',name:'הפרופיל שלי'}];activeId=list[0].id;localStorage.setItem('sixty.profiles',JSON.stringify(list));localStorage.setItem('sixty.active',JSON.stringify(activeId));state=read(storageKey(activeId),null)||fresh();rollDay(state,localDate());persist()}
 keys.filter(k=>k!==storageKey(id)).forEach(k=>localStorage.removeItem(k));el('settingsDialog').close();refreshProfiles();go(state.active);refreshReminder(true);if(challengeReady(state.profile))selectTab('home');else openWizard('edit');
}
let session=null,sessionTick=0;
function stopSessionTimer(){clearInterval(sessionTick);sessionTick=0;if(session?.deadline){session.left=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));session.deadline=0}}
function openWorkout(){if(challengePending(day)||!challengeReady(state.profile))return;const ex=workoutFor(day);if(!ex.length)return;stopSessionTimer();session={owner:activeId,day,date:state.date,items:ex,index:0,left:ex[0].seconds,deadline:0,finished:[],skipped:[],done:false};el('workoutDialog').showModal();paintSession()}
function paintSession(){if(!session)return;const s=session,m=s.items[s.index],opts=settings(),finished=s.done;
 el('sessionRunner').hidden=finished;el('sessionFeedback').hidden=!finished;
 if(finished){el('sessionResult').textContent=s.skipped.length?'סיימת את מה שהתאים לך. אפשר תמיד להתקדם בקצב נוח.':'כל הכבוד! סיימת את האימון.';return}
 el('exerciseNumber').textContent='תרגיל '+(s.index+1)+' מתוך '+s.items.length;el('exerciseName').textContent=m.name;el('exerciseHow').textContent=m.how;el('exerciseTip').textContent=m.tip;el('sessionProgress').value=s.index;el('sessionProgress').max=s.items.length;el('sessionClock').textContent=Math.floor(s.left/60)+':'+String(s.left%60).padStart(2,'0');el('timerRing').style.setProperty('--pct',Math.max(0,100*(1-s.left/m.seconds))+'%');el('timerRing').hidden=!opts.timer;el('sessionPlay').hidden=!opts.timer;el('sessionPlay').textContent=s.deadline?'השהיה':s.left===0?'הזמן הסתיים':'הפעלת טיימר';el('sessionPlay').disabled=s.left===0;el('nextExercise').disabled=opts.timer&&opts.strict&&s.left>0;el('nextExercise').textContent=s.index===s.items.length-1?'סיום אימון':'התרגיל הבא';el('nextExerciseName').textContent=s.items[s.index+1]?.name||'סיום האימון';
}
function advanceExercise(skipped=false){if(!session||session.done)return;const s=session,opts=settings();if(!skipped&&opts.timer&&opts.strict&&s.left>0)return;stopSessionTimer();(skipped?s.skipped:s.finished).push(s.index);if(s.index+1===s.items.length){s.done=true;playSound('win')}else{s.index++;s.left=s.items[s.index].seconds;if(!skipped)playSound()}paintSession()}
function toggleSession(){if(!session)return;if(session.deadline){stopSessionTimer();paintSession();return}if(!session.left)return;session.deadline=Date.now()+session.left*1000;paintSession();sessionTick=setInterval(()=>{session.left=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));if(!session.left){stopSessionTimer();playSound()}paintSession()},150)}
function finishSession(feedback){if(!session)return;const s=session,opts=settings(),valid=s.done&&s.owner===activeId&&s.day===state.active&&s.date===localDate();if(valid){const key='sixty.feedback.2.'+activeId,history=read(key,{});history[s.day]=feedback;localStorage.setItem(key,JSON.stringify(history));if(feedback==='hard'&&state.profile?.planVersion===2){const updated=state.plan.map((e,i)=>{if(i+1<=s.day||!e.exercises?.length||e.minutes<=5)return e;const minutes=Math.max(5,e.minutes-2);return {...e,minutes,walk:e.kind==='walk'?minutes:0,tasks:['אימון '+minutes+' דקות '+placeNames[state.profile.place]],exercises:buildWorkout(state.profile,i,minutes,e.kind)}});if(nativeTracker)state=JSON.parse(nativeTracker.saveProfile(activeId,JSON.stringify(state.profile),JSON.stringify(updated),false));else{state.plan=updated;persist()}}const entry=entryFor(s.day);if(entry?.exercises?.length&&s.finished.length>0&&(!opts.strict||!s.skipped.length)){day=s.day;saveTask(0,true,true)}}
 stopSessionTimer();session=null;el('workoutDialog').close();render(false);
}
function renderTraining(){
 const e=entryFor(day),active=entryFor(state.active),pending=challengePending(day),rest=restFor(day),moves=e?.moves||[];
 el('comingSoonCard').hidden=!pending;el('comingSoonCard').querySelector('p').textContent=state.profile?.age<8?'המסלול המובנה מיועד מגיל 8. לילדים צעירים יותר מומלץ לשחק ולנוע עם מבוגר.':'האתגר הזה בתכנון ויהיה זמין בקרוב.';el('readingSoon').hidden=state.profile?.lifestyle!=='reading';el('openWorkout').hidden=true;el('openWorkout').disabled=false;el('openWorkout').textContent='הוראות ואימון';el('openWorkout').onclick=()=>moves.length?openChallengeMove(0):openWorkout();
 el('restNote').hidden=!rest;el('timerBox').hidden=true;
 el('work').textContent=pending?'הבחירה שלך נשמרה.':rest?'היום מוקדש להתאוששות. שישי ושבת הם ימי מנוחה.':'בצעו רק מה שמתאים לכם. חלקו את הזמן או החזרות למקטעים; מותר לנוח או לעצור.';
 el('homeTodayTitle').textContent=challengePending(state.active)?'Coming Soon':restFor(state.active)?'יום התאוששות':active?.tasks?.[0]||'המשימות שלך';
 const goals=challengeMoves(state.profile).map(id=>moveText(id,moveBounds(state.profile,id,8).goal)).join(' · ');
 el('homeTodayDetail').textContent=challengePending(state.active)?'האתגר בתכנון ויהיה זמין בקרוב':restFor(state.active)?'זמן למנוחה · אין משימת חובה':goals?'היעד האישי לסוף המסלול: '+goals:'בקצב שלך';
}
function renderChests(){const n=Object.keys(state.completed).length,key='sixty.chests.2.'+activeId,claimed=read(key,[]),container=el('treasureList');container.replaceChildren();for(const threshold of [5,10,20,30,40,50,60]){const b=document.createElement('button');b.className='treasure'+(claimed.includes(threshold)?' claimed':'');const unlocked=n>=threshold;b.disabled=!unlocked||claimed.includes(threshold);b.innerHTML='<span class="chestArt" aria-hidden="true"></span><strong>יום '+threshold+'</strong><small>'+ (claimed.includes(threshold)?'נפתחה':unlocked?'פתיחה':'נעולה')+'</small>';b.onclick=()=>{localStorage.setItem(key,JSON.stringify([...claimed,threshold]));playSound('win');el('chestMessage').textContent='פתחת תיבה חדשה! כל הכבוד על הדרך שלך.';renderChests()};container.append(b)}}
function initV2(){
 el('settingsOpen').onclick=()=>openSettings();el('homeSettings').onclick=()=>openSettings();el('settingsClose').onclick=()=>el('settingsDialog').close();el('settingsBack').onclick=()=>settingsPage('main');document.querySelectorAll('[data-settings]').forEach(b=>b.onclick=()=>settingsPage(b.dataset.settings));
 for(const [id,k] of [['timerEnabled','timer'],['strictTimer','strict'],['soundEnabled','sound'],['motionEnabled','motion']])el(id).onchange=e=>setSettings({[k]:e.target.checked,...(k==='timer'&&!e.target.checked?{strict:false}:{})});
 el('settingsAdventure').onchange=e=>{changeGame({fun:e.target.checked});applySettings()};el('settingsEdit').onclick=()=>{el('settingsDialog').close();openWizard('edit')};el('settingsAdd').onclick=()=>{el('settingsDialog').close();openWizard('new')};el('settingsDelete').onclick=deleteLocalProfile;
 el('settingsReminder').append(el('reminderPanel'));el('reminderPanel').hidden=false;el('settingsAbout').append(...el('profileExtras').children);
 el('settingsSelect').onchange=e=>{el('settingsDialog').close();switchProfile(e.target.value)};el('openWorkout').onclick=openWorkout;el('sessionPlay').onclick=toggleSession;el('nextExercise').onclick=()=>advanceExercise(false);el('skipExercise').onclick=()=>advanceExercise(true);
 el('closeWorkout').onclick=()=>{stopSessionTimer();session=null;el('workoutDialog').close()};el('workoutDialog').addEventListener('cancel',()=>{stopSessionTimer();session=null});document.querySelectorAll('[data-feedback]').forEach(b=>b.onclick=()=>finishSession(b.dataset.feedback));
 el('achievementsOpen').onclick=()=>{renderChests();el('achievementsDialog').showModal()};el('achievementsClose').onclick=()=>el('achievementsDialog').close();el('homeAchievements').onclick=()=>{renderChests();el('achievementsDialog').showModal()};
 el('achievementsMedals').append(el('medals'));el('achievementsShop').append(el('gamePoints'),el('themeShop'),el('gameNotice'));applySettings();
}
