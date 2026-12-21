const gameThemes=[['classic','מקורי','🔥',0],['sunset','שקיעה','🌅',20],['ocean','אוקיינוס','🌊',50],['forest','יער','🌿',80],['night','לילה','🌙',120]];
const medals=[[1,'התחלה חדשה','🌱'],[7,'שבוע של מסלול','⭐'],[15,'רבע הדרך','🏅'],[30,'חצי הדרך','🏆'],[45,'כמעט שם','🚀'],[60,'60 for the Best','👑']];
const surprises=['בחר שיר שעושה לך שמח','קח רגע להירגע ולהקשיב למוזיקה','צא ליהנות מהאוויר אם מתאים לך','שתף מישהו במשהו טוב שקרה היום','כתוב משהו שאתה גאה בו'];
function gameKey(){return 'sixty.game.1.'+activeId}
function gameData(){return {fun:!!state.profile?.fun,theme:'classic',unlocked:['classic'],avatar:'🦊',photo:'',bonus:{},...read(gameKey(),{})}}
function changeGame(patch){const g={...gameData(),...patch};try{localStorage.setItem(gameKey(),JSON.stringify(g));}catch{el('gameNotice').textContent='לא היה מקום לשמור את השינוי';return;}refreshGame()}
function gameButton(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b}
function refreshGame(){const g=gameData(),n=Object.keys(state.completed).length,earned=n*10,spent=gameThemes.filter(x=>g.unlocked.includes(x[0])).reduce((a,x)=>a+x[3],0);
 document.body.dataset.gameTheme=g.theme;el('funToggle').checked=g.fun;el('adventureCard').hidden=!g.fun;el('gamePoints').textContent=Math.max(0,earned-spent)+' 🪙';el('gameAvatar').textContent=g.avatar;el('profileImage').hidden=!g.photo;if(g.photo)el('profileImage').src=g.photo;else el('profileImage').removeAttribute('src');el('profilePlaceholder').hidden=!!g.photo;el('profilePlaceholder').textContent=state.profile?.name?.trim()?.[0]||'●';el('removePhoto').hidden=!g.photo;el('profileDisplayName').textContent=state.profile?.name||'הפרופיל שלי';el('mapTab').hidden=!g.fun;if(!g.fun&&navTab==='map')selectTab('home');
 const st=streaks(state.completed,localDate());el('gameStats').textContent=Math.round(n/60*100)+'% מהמסלול';el('profileDays').textContent=n+'/60';el('profileStreak').textContent=st.current;el('profileBest').textContent=st.best;el('profileProgressBar').value=n;el('homeAdventureStatus').textContent='תחנה '+state.active+' מתוך 60 · '+n+' הושלמו';el('mapProgressText').textContent=n+' / 60 תחנות הושלמו · גללו למעלה כדי לגלות את ההמשך';
 renderDreamMap();
 const m=el('medals');m.replaceChildren();for(const [count,label,emoji] of medals){const d=document.createElement('div');d.className=n>=count?'medal unlocked':'medal';d.textContent=emoji+' '+label+' · '+count+' ימים'+(n>=count?' ✓':'');m.append(d)}
 const shop=el('themeShop');shop.replaceChildren();for(const [id,name,emoji,cost] of gameThemes){const own=g.unlocked.includes(id),b=gameButton(emoji+' '+name+(g.theme===id?' ✓':own?' · בחירה':' · '+cost+' 🪙'),()=>{if(!own&&earned-spent<cost){el('gameNotice').textContent='אפשר לפתוח את העיצוב בהמשך המסלול.';return;}changeGame({theme:id,unlocked:[...new Set([...g.unlocked,id])]})});b.disabled=!own&&earned-spent<cost;shop.append(b)}
 const avatars=el('avatarShop');avatars.replaceChildren();for(const a of ['🦊','🐶','🐱','🦁','🐼','🐸','🐙','🦉']){const b=gameButton(a,()=>changeGame({avatar:a}));b.setAttribute('aria-pressed',String(a===g.avatar));avatars.append(b)}
 const date=localDate(), bonus=!!g.bonus[date];el('surpriseText').textContent=surprises[(Number(date.replaceAll('-',''))||0)%surprises.length];el('surpriseDone').textContent=bonus?'בוצע ✓':'סיימתי (רשות)';el('surpriseDone').onclick=()=>changeGame({bonus:{...g.bonus,[date]:!bonus}});const month=new Date().getMonth();el('seasonMessage').textContent=month===11||month<=1?'❄️ מהדורת חורף · בואו נתקדם בקצב נעים':month>=5&&month<=7?'☀️ מהדורת קיץ · נהנים מתנועה':'🌟 עונה חדשה · כל צעד בדרך נחשב';
 const key='sixty.game.celebrated.'+activeId;const previous=read(key,n);if(g.fun&&n>previous&&medals.some(x=>x[0]>previous&&x[0]<=n)){el('gameNotice').textContent='🎉 הישג חדש! כל הכבוד על הדרך שלך!';el('adventureCard').classList.add('celebrate');setTimeout(()=>el('adventureCard').classList.remove('celebrate'),900)}try{localStorage.setItem(key,JSON.stringify(n))}catch{}
}
function initGame(){el('funToggle').onchange=()=>changeGame({fun:el('funToggle').checked});el('openAdventure').onclick=()=>selectTab('map');el('mapJumpToday').onclick=jumpToCurrentMap;el('editProfilePhoto').onclick=()=>el('profilePhoto').click();el('answerUpdateQuestion').onclick=answerUpdateQuestion;el('removePhoto').onclick=()=>changeGame({photo:''});el('profilePhoto').onchange=e=>{const f=e.target.files?.[0];if(!f||!f.type.startsWith('image/'))return;const image=new Image(),url=URL.createObjectURL(f),owner=activeId;image.onload=()=>{try{if(owner!==activeId)return;const c=document.createElement('canvas'),size=240,scale=size/Math.max(image.width,image.height);c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale));c.getContext('2d').drawImage(image,0,0,c.width,c.height);changeGame({photo:c.toDataURL('image/jpeg',0.8)})}finally{URL.revokeObjectURL(url)}};image.onerror=()=>URL.revokeObjectURL(url);image.src=url;e.target.value=''}}

const dreamLands=['עמק הזריחה','יער פיות','אגם הכוכבים','איי העננים','הרי הזוהר','ארמון הירח'];
let mapRenderedSignature='';
function drawMapTrail(canvas,points){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 // The road follows the actual station positions, from one illustrated land to the next.
 const coords=[[.5,0],...points,[.5,1]].map(([x,y])=>[x*360,y*720]);
 ctx.lineJoin='round';ctx.lineCap='round';
 function road(){ctx.beginPath();ctx.moveTo(...coords[0]);for(let i=1;i<coords.length;i++){const a=coords[i-1],b=coords[i],mid=(a[1]+b[1])/2;ctx.bezierCurveTo(a[0],mid,b[0],mid,b[0],b[1])}}
 for(const [width,color] of [[28,'rgba(47,39,58,.38)'],[23,'#846e53'],[18,'#efdcad'],[12,'#f8eacb']]){road();ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
 ctx.setLineDash([3,8]);road();ctx.lineWidth=2;ctx.strokeStyle='#b29168';ctx.stroke();ctx.setLineDash([]);
}
function renderDreamMap(){
 const map=el('adventureMap'),sig=activeId+'|'+state.active+'|'+Object.keys(state.completed).join(',');
 if(sig===mapRenderedSignature)return;mapRenderedSignature=sig;map.replaceChildren();
 const finish=document.createElement('div');finish.className='mapFinish';finish.textContent='סוף המסע · יום 60';map.append(finish);
 const course=[.48,.27,.19,.38,.68,.80,.65,.35,.22,.49];
 for(let land=5;land>=0;land--){
  const region=document.createElement('div');region.className='mapLand';region.dataset.land=land;
  const title=document.createElement('h3');title.className='landTitle';title.textContent=dreamLands[land];const subtitle=document.createElement('small');subtitle.textContent='ימים '+(land*10+1)+'–'+((land+1)*10);title.append(subtitle);region.append(title);
  const trail=document.createElement('canvas');trail.className='mapTrail';trail.width=360;trail.height=720;trail.setAttribute('aria-hidden','true');region.append(trail);
  const points=[];
  for(let j=0;j<10;j++){
   const i=(land+1)*10-j;
   const done=Object.hasOwn(state.completed,i),current=i===state.active,locked=!done&&!current;
   const x=land%2===0?course[j]:1-course[j],y=.14+j*.087;points.push([x,y]);
   const row=document.createElement('div');row.className='dreamNode';row.id='dream-day-'+i;row.style.setProperty('--left',(100*x)+'%');row.style.setProperty('--top',(100*y)+'%');
   const b=gameButton('',()=>{if(locked)return;selectTab('tasks');go(i)});b.className=done?'mapDone':current?'mapNow':'mapLocked';b.disabled=locked;
   const number=document.createElement('span');number.textContent=i;b.append(number);
   const status=document.createElement('span');status.className=locked?'nodeLock':'nodeState';if(!locked)status.textContent=done?'✓':'כאן';b.append(status);
   b.setAttribute('aria-label','יום '+i+(done?', הושלם':locked?', נעול':', התחנה שלך'));if(current&&!done)b.setAttribute('aria-current','step');row.append(b);
   if(current&&!done){const flag=document.createElement('span');flag.className='mapNodeFlag';flag.textContent='התחנה שלך';row.append(flag)}
   region.append(row);
  }drawMapTrail(trail,points);map.append(region);
 }
 const start=document.createElement('div');start.className='mapStart';start.textContent='כאן מתחילה הדרך';map.append(start);
}
function jumpToCurrentMap(){renderDreamMap();requestAnimationFrame(()=>el('dream-day-'+state.active)?.scrollIntoView({block:'center',behavior:'auto'}))}
function maybeAskUpdateQuestion(){
 if(!state.profile||gameData().mapQuestion20)return;
 el('updateMapYes').checked=!!gameData().fun;el('updateMapNo').checked=!gameData().fun;
 el('wizard').hidden=true;el('dashboard').hidden=true;el('updateQuestion').hidden=false;window.scrollTo?.(0,0);
}
function answerUpdateQuestion(){
 if(!el('updateMapYes').checked&&!el('updateMapNo').checked){el('updateQuestionFeedback').textContent='בחר אפשרות להמשך';return}
 changeGame({fun:el('updateMapYes').checked,mapQuestion18:true,mapQuestion20:true});
 if(!gameData().mapQuestion20){el('updateQuestionFeedback').textContent='לא הצלחנו לשמור. נסה שוב';return}
 el('updateQuestion').hidden=true;el('dashboard').hidden=false;selectTab('home');
}
