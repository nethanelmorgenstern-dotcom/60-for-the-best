// Shared celebration artwork and presentation for the app and its read-only demo.
const streakTier=n=>n>=60?'legend':n>=45?'violet':n>=30?'blue':n>=7?'gold':'fire';
const streakFlame=(tier='fire')=>`<svg class="flameArt" viewBox="0 0 180 192" aria-hidden="true"><defs><linearGradient id="flame-${tier}" x1="0" y1="1" x2=".7" y2="0"><stop offset="0" stop-color="var(--flame-bottom)"/><stop offset=".48" stop-color="var(--flame-mid)"/><stop offset="1" stop-color="var(--flame-top)"/></linearGradient><linearGradient id="core-${tier}" x1="0" y1="1" x2="0" y2="0"><stop stop-color="var(--flame-inner)"/><stop offset="1" stop-color="#fff9ed"/></linearGradient></defs><path d="M94 8C99 41 73 47 77 73C60 64 59 51 59 44C26 67 13 99 21 130C28 161 52 180 86 183C129 186 160 159 160 123C160 95 143 78 129 63C134 88 119 89 116 78C108 55 115 35 94 8Z" fill="url(#flame-${tier})"/><path d="M89 99C94 119 111 124 116 142C122 163 106 178 89 178C71 178 57 165 61 148C65 132 78 125 89 99Z" fill="url(#core-${tier})"/><path d="M137 34l4 11 10 4-10 4-4 11-4-11-10-4 10-4zM39 15l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="var(--flame-top)" opacity=".9"/><circle cx="158" cy="76" r="4" fill="var(--flame-inner)"/><circle cx="23" cy="88" r="4" fill="var(--flame-top)"/></svg>`;
function streakCopy(n){
 return n>=60?['אגדי!','שישים. רצוף. מדהים!','השגת את פסגת הרצף. כל הכבוד על ההתמדה!']:n>=45?['אש סגולה!','אתגר אמיתי, התמדה אדירה.','עוד צעד בדרך לשישים!']:n>=30?['אש כחולה!','חצי הדרך לרצף האגדי.','כל הכבוד על ההתמדה שלך!']:n>=7?['הרצף מתחזק!','איזו התמדה!','עוד הצלחה ועוד צעד קדימה.']:n===1?['התחלה לוהטת!','הרצף הראשון שלך נולד.','כל הכבוד שהשלמת את האימון!']:['איזה רצף!','האש ממשיכה לגדול.','כל הכבוד על עוד יום מוצלח!'];
}
function streakConfetti(tier){if(tier!=='legend')return '';return Array.from({length:22},(_,i)=>{const x=(i*37+8)%100,y=(i*23+5)%58,rot=(i*53)%180;return '<i class="streak confetti" style="--x:'+x+'%;--y:'+y+'%;--r:'+rot+'deg;--i:'+i+';--c:'+['#ff5161','#775af4','#b651e0','#3b9af4','#ffc95c'][i%5]+'"></i>'}).join('')}
function streakCard(n,{preview=false}={}){
 const tier=streakTier(n),[title,subtitle,detail]=streakCopy(n);
 return `<div class="streakScene" data-tier="${tier}"><div class="streakBurst" aria-hidden="true"></div><div class="streakConfetti" aria-hidden="true">${streakConfetti(tier)}</div><div class="streakSpark s1" aria-hidden="true">✦</div><div class="streakSpark s2" aria-hidden="true">✦</div><div class="streakSpark s3" aria-hidden="true">✧</div><div class="streakSpark s4" aria-hidden="true">✦</div><div class="streakMiniBrand" dir="ltr">60 <span>for the Best</span></div><div class="streakHeroArt">${streakFlame(tier)}<strong class="streakBigNumber" dir="ltr">${n}</strong></div><p class="streakCountLabel">רצף</p><h2>${title}</h2><p class="streakSubtitle">${subtitle}</p><p class="streakDetail">${detail}</p><div class="streakMilestones" dir="ltr" aria-label="יעדי רצף"><span class="${n>=30?'achieved':''}">30</span><i></i><span class="${n>=45?'achieved':''}">45</span><i></i><span class="${n>=60?'achieved':''}">60</span></div>${preview?'':'<button class="streakContinue" type="button">יאללה, ממשיכים!</button>'}</div>`;
}
function streakEvent(completed,today,weekendFree,seen={}){
 const yesterday=dateOffset(today,-1),prior=streaks(completed,yesterday,weekendFree);
 if(!prior.current||!prior.lastSuccess)return null;
 // The preceding exercise must be completed. Never celebrate an unfinished workday.
 if(prior.lastSuccess!==yesterday&&!freeStreakDate(yesterday,weekendFree))return null;
 const differentRun=seen.runStart!==prior.runStart;
 const newSuccess=differentRun||prior.lastSuccess>String(seen.lastSuccess||'');
 const crossedTier=[7,30,45,60].some(m=>prior.current>=m&&(differentRun||Number(seen.count||0)<m));
 if(!newSuccess&&!crossedTier)return null;
 return {count:prior.current,lastSuccess:prior.lastSuccess,runStart:prior.runStart};
}
function streakStorageKey(){return 'sixty.streak.seen.3.'+activeId+'.'+(state.profile?.challengeRun||state.profile?.startDate||'legacy')}
function updateStreakDesign(n){
 const hero=el('streakHero');if(!hero)return;
 hero.dataset.tier=streakTier(n);el('streak').textContent=String(n);el('streakFlameSmall').innerHTML=streakFlame('mini-'+streakTier(n));hero.classList.toggle('streakIdle',n===0);
}
let streakUIReady=false;
function checkStreakCelebration(){
 if(!streakUIReady||!state?.profile||el('dashboard').hidden||document.hidden||document.querySelector('dialog[open]')||document.querySelector('.stepCelebration'))return;
 const key=streakStorageKey(),event=streakEvent(state.completed,localDate(),state.profile?.planVersion===4,read(key,{}));if(!event)return;
 const d=el('streakCelebration');d.innerHTML=streakCard(event.count);
 d.querySelector('.streakContinue').onclick=()=>d.close();
 d.showModal();try{localStorage.setItem(key,JSON.stringify(event))}catch{}
}
function openStreakPreview(n=1){
 const d=el('streakPreviewDialog'),area=el('streakPreviewArea'),buttons=[...d.querySelectorAll('[data-demo-streak]')];
 const paint=value=>{area.innerHTML=streakCard(value,{preview:true});buttons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.demoStreak)===value)))};
 buttons.forEach(b=>b.onclick=()=>paint(Number(b.dataset.demoStreak)));paint(n);d.showModal();
}
function initStreak(){
 el('streakPreviewButton').onclick=()=>openStreakPreview(1);el('closeStreakPreview').onclick=()=>el('streakPreviewDialog').close();
 window.addEventListener('focus',()=>setTimeout(checkStreakCelebration,120));document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(checkStreakCelebration,120)});
}
