function nativeHealth(){try{return nativeTracker?.healthSteps?JSON.parse(nativeTracker.healthSteps()):null}catch{return null}}
function stepGoalKey(){return 'sixty.stepGoal.'+activeId}
function stepsValue(h=nativeHealth()){return h?.connected&&Number.isInteger(h.count)&&h.count>=0?h.count:null}
function refreshSteps(){
 const h=nativeHealth(),n=stepsValue(h),supported=!!h?.supported,connected=!!h?.connected;
 el('stepsTotal').textContent=n===null?'—':n.toLocaleString('he-IL');
 el('healthControls').hidden=!supported;el('connectHealth').hidden=connected;el('refreshHealth').hidden=!connected;el('disconnectHealth').hidden=!connected;
 el('stepsStatus').textContent=connected?'Health Connect · נתוני היום':supported?'לא מחובר ל־Health Connect':nativeTracker?'Health Connect אינו זמין במכשיר זה':'צעדים זמינים באפליקציית Android';
 el('healthStatus').textContent=h?.otherProfile?'מחובר לפרופיל אחר במכשיר':connected?(n!==null?'עודכן ב־'+new Date(h.updated).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}):'מחובר · עדיין אין נתוני צעדים זמינים'):supported?'אפשר להתחבר כדי לקבל את ספירת הצעדים אוטומטית.':nativeTracker?'החיבור נתמך ב־Android 14 ומעלה.':'כדי לראות צעדים, פתח את האפליקציה המותקנת והתחבר ל־Health Connect.';
 el('stepGoalControls').hidden=!connected;
 const goal=read(stepGoalKey(),null);if(document.activeElement!==el('stepGoal'))el('stepGoal').value=goal||'';
 el('goalStatus').textContent=goal?(n!==null&&n>=goal?'✓ היעד האישי הושג':(n===null?'—':n)+' / '+goal+' צעדים · רשות'):'ללא יעד — אפשר להוסיף או להסיר בכל זמן.';
 el('optionalStepTask').hidden=!(supported&&day===state.active&&walkFor(day)>0);
 el('stepTaskStatus').textContent=!connected?'אפשר להתחבר ל־Health Connect. לא חובה.':goal&&n!==null&&n>=goal?'✓ יעד הצעדים האישי הושג (רשות)':n===null?'עדיין אין נתוני צעדים זמינים.':goal?n+' / '+goal+' צעדים (רשות)':n.toLocaleString('he-IL')+' צעדים היום';
 el('openStepEntry').textContent=connected?'לצעדים שלי':'לחיבור Health Connect';
}
function initSteps(){
 el('connectHealth').onclick=()=>nativeTracker?.connectHealth?.();
 el('refreshHealth').onclick=()=>nativeTracker?.refreshHealth?.();
 el('disconnectHealth').onclick=()=>nativeTracker?.disconnectHealth?.();
 el('saveStepGoal').onclick=()=>{const v=el('stepGoal').value.trim(),n=Number(v);if(!v){localStorage.removeItem(stepGoalKey());nativeTracker?.setStepGoal?.(0);refreshSteps();return}if(!Number.isInteger(n)||n<1||n>200000){el('goalStatus').textContent='יש להזין מספר שלם וחיובי';return}localStorage.setItem(stepGoalKey(),JSON.stringify(n));nativeTracker?.setStepGoal?.(n);refreshSteps()};
 el('openStepEntry').onclick=()=>{selectTab('home');el('stepsTitle').scrollIntoView({block:'center'})};
 el('friendsAccount').onclick=()=>openSettings('about');
}
