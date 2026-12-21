// 2.1: one goal prompt, non-blocking weekly step bonus, and daily celebration.
let goalFromSettings=false;
function maybeAskStepGoal(){
 if(!state.profile||read(goalAskedKey(),false))return;
 if(dailyStepGoal()){applyStepGoal(dailyStepGoal());return;}
 goalFromSettings=false;showStepGoalQuestion();
}
function showStepGoalQuestion(){el('newStepGoal').value=dailyStepGoal()||'';el('goalQuestionError').textContent='';el('dashboard').hidden=true;el('wizard').hidden=true;el('updateQuestion').hidden=true;el('goalQuestion').hidden=false;window.scrollTo?.(0,0)}
function answerStepGoal(skip=false){const v=skip?'':el('newStepGoal').value.trim();if(v&&!validStepGoal(v)){el('goalQuestionError').textContent='בחרו מספר שלם בין 1 ל־10,000, או המשיכו ללא יעד.';return;}applyStepGoal(v||0);el('goalQuestion').hidden=true;el('dashboard').hidden=false;selectTab('home');refreshSteps();if(goalFromSettings){goalFromSettings=false;openSettings('account')}}
function celebrateSteps(){const overlay=document.createElement('div');overlay.className='stepCelebration';overlay.setAttribute('role','status');const card=document.createElement('div');card.className='stepCelebrationCard';card.innerHTML='<span class="celebrationCheck">✓</span><strong>כל הכבוד!</strong><p>עמדת ביעד הצעדים האישי שלך 🎉</p>';const b=document.createElement('button');b.textContent='המשך';b.className='primary';b.onclick=()=>overlay.remove();card.append(b);overlay.append(card);if(settings().motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){for(let i=0;i<38;i++){const bit=document.createElement('i');bit.className='confettiBit';bit.style.setProperty('--x',(Math.random()*100)+'vw');bit.style.setProperty('--delay',(Math.random()*.8)+'s');bit.style.setProperty('--rot',Math.round(Math.random()*720-360)+'deg');bit.style.background=['#ffb640','#e84348','#ffe28c','#39a976','#5ca6f0'][i%5];overlay.append(bit)}}document.body.append(overlay);setTimeout(()=>overlay.remove(),5000)}
function initV21(){
 el('saveGoalQuestion').onclick=()=>answerStepGoal(false);el('skipGoalQuestion').onclick=()=>answerStepGoal(true);el('settingsGoal').onclick=()=>{el('settingsDialog').close();goalFromSettings=true;showStepGoalQuestion()};
 el('surpriseOpen').onclick=()=>el('surpriseDialog').showModal();el('surpriseClose').onclick=()=>el('surpriseDialog').close();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSteps()});window.addEventListener('focus',()=>refreshSteps());
}
