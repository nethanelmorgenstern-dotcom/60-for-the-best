const gameThemes=[['classic','מקורי','🔥',0],['sunset','שקיעה','🌅',20],['ocean','אוקיינוס','🌊',50],['forest','יער','🌿',80],['night','לילה','🌙',120]];
const medals=[[1,'התחלה חדשה','🌱'],[7,'שבוע של מסלול','⭐'],[15,'רבע הדרך','🏅'],[30,'חצי הדרך','🏆'],[45,'כמעט שם','🚀'],[60,'60 for the Best','👑']];
const surprises=['בחר שיר שעושה לך שמח','קח רגע להירגע ולהקשיב למוזיקה','צא ליהנות מהאוויר אם מתאים לך','שתף מישהו במשהו טוב שקרה היום','כתוב משהו שאתה גאה בו'];
function gameKey(){return 'sixty.game.1.'+activeId}
function gameData(){return {fun:!!state.profile?.fun,theme:'classic',unlocked:['classic'],avatar:'🦊',photo:'',bonus:{},...read(gameKey(),{})}}
function changeGame(patch){const g={...gameData(),...patch};try{localStorage.setItem(gameKey(),JSON.stringify(g));}catch{el('gameNotice').textContent='לא היה מקום לשמור את השינוי';return;}refreshGame()}
function gameButton(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b}
const dailyPointReward=10;
function refreshGame(){const g=gameData(),n=Object.keys(state.completed).length,earned=n*dailyPointReward,spent=gameThemes.filter(x=>g.unlocked.includes(x[0])).reduce((a,x)=>a+x[3],0);
 document.body.dataset.gameTheme=g.theme;el('funToggle').checked=g.fun;el('adventureCard').hidden=!g.fun;el('gamePoints').textContent=Math.max(0,earned-spent)+' 🪙';el('gameAvatar').textContent=g.avatar;el('profileImage').hidden=!g.photo;if(g.photo)el('profileImage').src=g.photo;else el('profileImage').removeAttribute('src');el('profilePlaceholder').hidden=!!g.photo;el('profilePlaceholder').textContent=state.profile?.name?.trim()?.[0]||'●';el('removePhoto').hidden=!g.photo;el('profileDisplayName').textContent=state.profile?.name||'הפרופיל שלי';el('mapTab').hidden=!g.fun;if(!g.fun&&navTab==='map')selectTab('home');
 const st=streaks(state.completed,localDate(),state.profile?.planVersion===4);el('gameStats').textContent=Math.round(n/60*100)+'% מהמסלול';el('profileDays').textContent=n+'/60';el('profileStreak').textContent=st.current;el('profileBest').textContent=st.best;el('profileProgressBar').value=n;el('homeAdventureStatus').textContent='תחנה '+state.active+' מתוך 60 · '+n+' הושלמו';el('mapProgressText').textContent=n+' מתוך 60 ימים הושלמו';
 renderDreamMap();
 const m=el('medals');m.replaceChildren();for(const [count,label,emoji] of medals){const d=document.createElement('div');d.className=n>=count?'medal unlocked':'medal';d.textContent=emoji+' '+label+' · '+count+' ימים'+(n>=count?' ✓':'');m.append(d)}
 const shop=el('themeShop');shop.replaceChildren();for(const [id,name,emoji,cost] of gameThemes){const own=g.unlocked.includes(id),b=gameButton(emoji+' '+name+(g.theme===id?' ✓':own?' · בחירה':' · '+cost+' 🪙'),()=>{if(!own&&earned-spent<cost){el('gameNotice').textContent='אפשר לפתוח את העיצוב בהמשך המסלול.';return;}changeGame({theme:id,unlocked:[...new Set([...g.unlocked,id])]})});b.disabled=!own&&earned-spent<cost;shop.append(b)}
 const avatars=el('avatarShop');avatars.replaceChildren();for(const a of ['🦊','🐶','🐱','🦁','🐼','🐸','🐙','🦉']){const b=gameButton(a,()=>changeGame({avatar:a}));b.setAttribute('aria-pressed',String(a===g.avatar));avatars.append(b)}
 const date=localDate(), bonus=!!g.bonus[date];el('surpriseText').textContent=surprises[(Number(date.replaceAll('-',''))||0)%surprises.length];el('surpriseDone').textContent=bonus?'בוצע ✓':'סיימתי (רשות)';el('surpriseDone').onclick=()=>changeGame({bonus:{...g.bonus,[date]:!bonus}});const month=new Date().getMonth();el('seasonMessage').textContent=month===11||month<=1?'❄️ מהדורת חורף · בואו נתקדם בקצב נעים':month>=5&&month<=7?'☀️ מהדורת קיץ · נהנים מתנועה':'🌟 עונה חדשה · כל צעד בדרך נחשב';
 const key='sixty.game.celebrated.'+activeId;const previous=read(key,n);if(g.fun&&n>previous&&medals.some(x=>x[0]>previous&&x[0]<=n)){el('gameNotice').textContent='🎉 הישג חדש! כל הכבוד על הדרך שלך!';el('adventureCard').classList.add('celebrate');setTimeout(()=>el('adventureCard').classList.remove('celebrate'),900)}try{localStorage.setItem(key,JSON.stringify(n))}catch{}
}
function initGame(){el('funToggle').onchange=()=>changeGame({fun:el('funToggle').checked});el('openAdventure').onclick=()=>selectTab('map');el('mapJumpToday').onclick=jumpToCurrentMap;el('editProfilePhoto').onclick=()=>el('profilePhoto').click();el('answerUpdateQuestion').onclick=answerUpdateQuestion;el('removePhoto').onclick=()=>changeGame({photo:''});el('profilePhoto').onchange=e=>{const f=e.target.files?.[0];if(!f||!f.type.startsWith('image/'))return;const image=new Image(),url=URL.createObjectURL(f),owner=activeId;image.onload=()=>{try{if(owner!==activeId)return;const c=document.createElement('canvas'),size=240,scale=size/Math.max(image.width,image.height);c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale));c.getContext('2d').drawImage(image,0,0,c.width,c.height);changeGame({photo:c.toDataURL('image/jpeg',0.8)})}finally{URL.revokeObjectURL(url)}};image.onerror=()=>URL.revokeObjectURL(url);image.src=url;e.target.value=''}}

const dreamLands=['עמק הזריחה','יער האגדות','ארץ האגמים','איי העננים','הרי הזוהר','ממלכת הירח'];
const cityNames=[['שחר','גבעת השמש','עיר הפרחים','נחל הזהב','שער העמק'],['אלונים','יער הכוכבים','כפר הטחב','עיר הצמרות','שער היער'],['נמל הפנינה','עיר המים','אגם השקט','מגדל הגלים','האי הכחול'],['כפר הרוח','עיר העננים','מגדל השמיים','גשר הקשת','שער הרקיע'],['כפר האבן','פסגת האור','עיר הקרח','מגדל השלג','שער ההרים'],['עיר הדמדומים','נמל הכוכבים','ארמון האור','מגדל הירח','עיר הכתר']];
const worldArt=['valley','forest','lake','clouds','mountains','castle'];
let mapRenderedSignature='',viewWorld=null;
function renderDreamMap(){
 const currentWorld=Math.min(5,Math.floor((state.active-1)/10)),world=viewWorld===null?currentWorld:Math.min(viewWorld,currentWorld),currentCity=Math.floor(((state.active-1)%10)/2),doneCount=Object.keys(state.completed).length;
 const map=el('adventureMap'),sig=activeId+'|'+state.active+'|'+world+'|'+Object.keys(state.completed).join(',')+'|'+(state.checks||[]).join(',')+'|'+labelsFor(state.active).length;if(sig===mapRenderedSignature)return;mapRenderedSignature=sig;map.replaceChildren();
 const track=el('worldTrack');track.replaceChildren();for(let i=0;i<6;i++){const b=gameButton(String(i+1),()=>{viewWorld=i;renderDreamMap()});b.className='worldDot'+(world===i?' selected':'')+(i===currentWorld?' current':'');b.disabled=i>currentWorld;b.setAttribute('aria-label','עולם '+(i+1)+' · '+dreamLands[i]+(i>currentWorld?', נעול':''));if(world===i)b.setAttribute('aria-current','step');track.append(b)}
 const hero=document.createElement('div');hero.className='treasureHeader';const caption=document.createElement('div');const title=document.createElement('h3');title.textContent=dreamLands[world];const sub=document.createElement('small');sub.textContent='עולם '+(world+1)+' מתוך 6';caption.append(sub,title);hero.append(caption);map.append(hero);
 const cities=document.createElement('div');cities.className='treasureBoard';cities.setAttribute('aria-label','מסלול מפת האוצר');
 const positions=[[73,14],[28,32],[73,50],[28,68],[73,86]];
 const ns='http://www.w3.org/2000/svg',route=document.createElementNS(ns,'svg');route.setAttribute('viewBox','0 0 100 100');route.setAttribute('preserveAspectRatio','none');route.setAttribute('aria-hidden','true');route.classList.add('treasureRoute');
 for(let j=0;j<4;j++){const [x,y]=positions[j],[nx,ny]=positions[j+1],p=document.createElementNS(ns,'path');p.setAttribute('d',`M ${x} ${y} C ${x} ${y+12} ${nx} ${ny-12} ${nx} ${ny}`);p.classList.add('treasureLeg');if(world<currentWorld||(world===currentWorld&&j<currentCity))p.classList.add('traveled');route.append(p)}
 cities.append(route);
 for(let j=0;j<5;j++){
   const first=world*10+j*2+1,last=first+1,completed=Object.hasOwn(state.completed,first)&&Object.hasOwn(state.completed,last),active=world===currentWorld&&j===currentCity&&doneCount<60;
   const tile=document.createElement('article');tile.className='treasureStop'+(active?' cityActive':completed?' cityComplete':' cityLocked');tile.style.left=positions[j][0]+'%';tile.style.top=positions[j][1]+'%';
   if(active){
     const todayDone=Object.hasOwn(state.completed,state.active),total=labelsFor(state.active).length,remaining=todayDone?0:Math.max(0,total-new Set((state.checks||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<total)).size);
     const marker=document.createElement('span');marker.className='treasureX';marker.setAttribute('aria-hidden','true');marker.textContent='×';tile.append(marker);
     const info=gameButton('',()=>{selectTab('tasks');go(state.active)});info.className='treasureCurrentInfo';
     const tasks=document.createElement('strong');tasks.textContent=challengePending(state.active)?'המשימות בהכנה':todayDone?'היום הושלם ✓':remaining===1?'נותרה משימה אחת':'נותרו '+remaining+' משימות';
     const points=document.createElement('span');points.className='treasurePrize';points.hidden=challengePending(state.active);points.textContent=todayDone?'קיבלת '+dailyPointReward+' נקודות':'+'+dailyPointReward+' נקודות בסיום היום';
     info.append(tasks,points);info.setAttribute('aria-label','יום '+state.active+' · '+tasks.textContent+' · '+points.textContent+' · פתח משימות');tile.append(info);
   }else{
     const marker=gameButton(completed?'✓':'',()=>{if(completed){selectTab('tasks');go(last)}});marker.className='treasurePin'+(completed?' finished':'');marker.disabled=!completed;marker.setAttribute('aria-label',cityNames[world][j]+' · '+(completed?'הושלמה':'נעולה'));tile.append(marker);
   }
   cities.append(tile);
 }map.append(cities);
 const next=document.createElement('div');next.className='nextWorld';next.textContent=doneCount===60?'כל הכבוד! המסע הושלם':world<5?'העולם הבא: '+dreamLands[world+1]+' · '+(world<currentWorld?'פתוח':'ייפתח לאחר 5 ערים'):'העולם האחרון';map.append(next);
 el('mapJumpToday').hidden=world===currentWorld;el('mapProgressText').textContent=doneCount+' מתוך 60 ימים הושלמו';
}
function jumpToCurrentMap(){viewWorld=null;renderDreamMap();window.scrollTo?.(0,0)}
function maybeAskUpdateQuestion(){
 if(!state.profile)return;if(gameData().mapQuestion20){maybeAskStepGoal();return;}
 el('updateMapYes').checked=!!gameData().fun;el('updateMapNo').checked=!gameData().fun;
 el('wizard').hidden=true;el('dashboard').hidden=true;el('updateQuestion').hidden=false;window.scrollTo?.(0,0);
}
function answerUpdateQuestion(){
 if(!el('updateMapYes').checked&&!el('updateMapNo').checked){el('updateQuestionFeedback').textContent='בחר אפשרות להמשך';return}
 changeGame({fun:el('updateMapYes').checked,mapQuestion18:true,mapQuestion20:true});
 if(!gameData().mapQuestion20){el('updateQuestionFeedback').textContent='לא הצלחנו לשמור. נסה שוב';return}
 el('updateQuestion').hidden=true;el('dashboard').hidden=false;selectTab('home');maybeAskStepGoal();
}
