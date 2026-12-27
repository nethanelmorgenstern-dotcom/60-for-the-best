function nativeHealth(){try{return nativeTracker?.healthSteps?JSON.parse(nativeTracker.healthSteps()):null}catch{return null}}
function stepGoalKey(){return 'sixty.stepGoal.'+activeId}
function stepsValue(h=nativeHealth()){return h?.connected&&Number.isInteger(h.count)&&h.count>=0?h.count:null}
function validStepGoal(v){const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=10000}
function dailyStepGoal(){const v=read(stepGoalKey(),state.stepGoal??state.profile?.stepGoal??0);return validStepGoal(v)?Number(v):0}
function goalAskedKey(){return 'sixty.stepGoal.asked.21.'+activeId}
function applyStepGoal(value){const v=validStepGoal(value)?Number(value):0;localStorage.setItem(stepGoalKey(),JSON.stringify(v));localStorage.setItem(goalAskedKey(),'true');if(nativeTracker?.setStepGoal)nativeTracker.setStepGoal(v);else {state.stepGoal=v;persist()}refreshSteps()}
function weeklyMissionDay(n){const first=Math.floor((n-1)/7)*7+1,last=Math.min(60,first+6),candidates=[];for(let i=first;i<=last;i++)if(!restFor(i))candidates.push(i);if(!candidates.length)return -1;let hash=0;for(const c of activeId+'|'+first)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;return candidates[hash%candidates.length]}
function refreshSteps(){
 const h=nativeHealth(),n=stepsValue(h),supported=!!h?.supported,connected=!!h?.connected,goal=dailyStepGoal(),hit=goal>0&&n!==null&&n>=goal;
 el('stepsTotal').textContent=n===null?'—':n.toLocaleString('he-IL');
 el('stepsDial').style.setProperty('--fill',goal&&n!==null?Math.min(100,n/goal*100)+'%':'0%');
 el('stepsCaption').textContent=hit?'היעד הושג ✓':'צעדים';
 el('healthControls').hidden=!supported;el('connectHealth').hidden=connected;el('refreshHealth').hidden=!connected;el('disconnectHealth').hidden=!connected;
 el('stepsStatus').textContent=connected?'Health Connect':supported?'לא מחובר ל־Health Connect':nativeTracker?'Health Connect אינו זמין':'צעדים זמינים באפליקציית Android';
 el('healthStatus').textContent=h?.otherProfile?'מחובר לפרופיל אחר':connected?(n!==null?'עודכן ב־'+new Date(h.updated).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}):'עדיין אין נתוני צעדים זמינים'):supported?'חיבור לקבלת צעדים אוטומטית.':'פתחו באפליקציה המותקנת כדי לחבר צעדים.';
 el('goalStatus').textContent=goal?(hit?'כל הכבוד! היעד הושג':(n===null?'יעד יומי: '+goal.toLocaleString('he-IL'):n.toLocaleString('he-IL')+' / '+goal.toLocaleString('he-IL'))):'ללא יעד יומי';
 el('optionalStepTask').hidden=!(!challengePending(day)&&goal&&day===state.active&&weeklyMissionDay(day)===day);
 el('stepTaskStatus').textContent=hit?'✓ היעד היומי הושג!':n===null?'מחכה לנתוני Health Connect · משימת רשות':n.toLocaleString('he-IL')+' / '+goal.toLocaleString('he-IL')+' צעדים · רשות';
 el('openStepEntry').textContent=connected?'לצעדים שלי':'לחיבור Health Connect';
 if(navTab==='widget'&&widgetDraft)previewWidget();
 if(hit&&state.profile&&!document.hidden&&el('dashboard')&&!el('dashboard').hidden){const k='sixty.steps.celebrated.'+activeId;if(read(k,'')!==localDate()){localStorage.setItem(k,JSON.stringify(localDate()));celebrateSteps()}}
}
function initSteps(){
 el('connectHealth').onclick=()=>nativeTracker?.connectHealth?.();
 el('refreshHealth').onclick=()=>nativeTracker?.refreshHealth?.();
 el('disconnectHealth').onclick=()=>nativeTracker?.disconnectHealth?.();
 el('openStepEntry').onclick=()=>{selectTab('home');el('stepsTitle').scrollIntoView({block:'center'})};
}
