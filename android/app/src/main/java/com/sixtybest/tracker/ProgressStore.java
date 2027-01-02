package com.sixtybest.tracker;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONException;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;

final class ProgressStore {
    private static final String PREF = "progress";
    private static final int[][] WALKS = {
        {10,0,10,0,12,0,0},{12,0,14,0,15,0,0},{15,0,16,0,17,10,0},
        {18,0,18,0,20,12,0},{20,0,21,0,22,14,0},{22,0,23,0,25,15,0},
        {25,0,25,0,27,16,0},{27,0,28,0,30,18,0},{30,0,20,0}
    };
    private static final int[] SETS = {1,1,1,2,2,2,2,2,2};
    private static final int[] REPS = {5,6,8,6,7,8,9,10,10};
    private static final int[] HOLDS = {10,12,15,15,18,20,22,25,25};

    static String today() { return LocalDate.now().toString(); }

    static String[] tasks(int day) {
        int w = (day - 1) / 7, i = (day - 1) % 7;
        int walk = WALKS[w][i];
        if (walk > 0) return new String[]{"הליכה של " + walk + " דקות"};
        if (i != 1 && (i != 3 || w == 8)) return new String[]{"לקחתי יום מנוחה"};
        String multiplier = SETS[w] == 1 ? "" : SETS[w] + " סבבים × ";
        String amount = multiplier + REPS[w];
        String[] result = w >= 2 ? new String[5] : new String[4];
        result[0] = "החלקת עקב · " + amount + " לכל צד";
        result[1] = "יד ורגל נגדיות · " + amount + " לכל צד";
        result[2] = "קימה מכיסא · " + amount;
        result[3] = "דחיפה מול קיר · " + amount;
        if (w >= 2) result[4] = "פלאנק מול קיר · " + multiplier + HOLDS[w] + " שנ׳";
        return result;
    }

    private static int nextUnfinished(JSONObject completed) {
        for (int day = 1; day <= 60; day++)
            if (!completed.has(Integer.toString(day))) return day;
        return 60;
    }

    private static JSONObject fresh() throws JSONException {
        return new JSONObject().put("date", today()).put("active", 1)
                .put("checks", new JSONArray()).put("completed", new JSONObject())
                .put("restarted", false);
    }

    private static String activeId(Context c) { return c.getSharedPreferences(PREF,Context.MODE_PRIVATE).getString("activeId","legacy"); }
    private static String keyFor(String id) { return id.equals("legacy")?"state":"state."+id; }
    private static void persist(Context c, JSONObject state) {
        c.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit()
            .putString(keyFor(activeId(c)), state.toString()).commit();
    }

    static synchronized JSONObject load(Context c) {
        try {
            String raw = c.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString(keyFor(activeId(c)), null);
            JSONObject state = raw == null ? fresh() : new JSONObject(raw);
            state.put("id",activeId(c));
            String oldDate = state.getString("date");
            if (today().compareTo(oldDate) > 0) {
                JSONObject completed = state.getJSONObject("completed");
                boolean missed = !completed.has(Integer.toString(state.getInt("active")));
                state.put("restarted", missed && state.getJSONArray("checks").length() > 0);
                state.put("date", today()).put("active", nextUnfinished(completed)).put("checks", new JSONArray());
            }
            if(!today().equals(oldDate)) alignChallengeCalendar(state);
            JSONObject current=state.optJSONArray("plan")==null?null:state.optJSONArray("plan").optJSONObject(state.optInt("active",1)-1);
            if(current!=null&&current.optBoolean("rest")&&!state.getJSONObject("completed").has(String.valueOf(state.optInt("active",1)))){state.getJSONObject("completed").put(String.valueOf(state.optInt("active",1)),today());persist(c,state);}
            else if (raw == null || !oldDate.equals(state.getString("date"))) persist(c, state);
            return state;
        } catch (JSONException e) {
            try { JSONObject state = fresh(); persist(c, state); return state; }
            catch (JSONException impossible) { throw new IllegalStateException(impossible); }
        }
    }

    // Align remaining slots to the actual date after an interrupted day; never change completed entries.
    private static void alignChallengeCalendar(JSONObject state) throws JSONException {
        JSONObject p=state.optJSONObject("profile");
        JSONArray plan=state.optJSONArray("plan");
        if(p==null||p.optInt("planVersion")!=4||plan==null)return;
        int active=state.optInt("active",1);
        LocalDate base=LocalDate.parse(state.optString("date",today()));
        for(int i=active-1;i<plan.length();i++){
            if(state.getJSONObject("completed").has(String.valueOf(i+1))||(i+1==active&&state.getJSONArray("checks").length()>0))continue;
            JSONObject e=plan.optJSONObject(i);
            JSONObject training=e==null?null:e.optJSONObject("training");
            if(training==null)continue;
            JSONObject next=new JSONObject(training.toString()).put("training",training);
            int weekday=base.plusDays(i+1-active).getDayOfWeek().getValue();
            if(weekday==5||weekday==6)next.put("rest",true).put("tasks",new JSONArray()).put("moves",new JSONArray());
            plan.put(i,next);
        }
    }

    static boolean pending(JSONObject state,int day){
        JSONArray plan=state.optJSONArray("plan");
        JSONObject entry=plan==null?null:plan.optJSONObject(day-1);
        return entry!=null&&entry.optBoolean("pending");
    }
    static String[] tasks(JSONObject state,int day) {
        JSONArray plan=state.optJSONArray("plan");
        JSONObject entry=plan==null?null:plan.optJSONObject(day-1);
        JSONArray list=entry==null?null:entry.optJSONArray("tasks");
        if(list==null)return tasks(day);
        String[] result=new String[list.length()];
        for(int i=0;i<result.length;i++)result[i]=list.optString(i);
        return result;
    }
    static synchronized JSONArray profiles(Context c) {
        try { return new JSONArray(c.getSharedPreferences(PREF,Context.MODE_PRIVATE).getString("profiles","[{\"id\":\"legacy\",\"name\":\"הפרופיל שלי\"}]")); }
        catch(JSONException e){return new JSONArray();}
    }
    static synchronized JSONObject switchProfile(Context c,String id) {
        JSONArray list=profiles(c);
        for(int i=0;i<list.length();i++)if(id.equals(list.optJSONObject(i).optString("id"))) {
            c.getSharedPreferences(PREF,Context.MODE_PRIVATE).edit().putString("activeId",id).commit();
            break;
        }
        return load(c);
    }
    static synchronized JSONObject saveProfile(Context c,String id,String profileJson,String planJson,boolean create) {
        JSONObject old=load(c);
        try {
            if(!id.matches("legacy|p-[a-zA-Z0-9-]{1,60}")||(!create&&!id.equals(activeId(c))))return old;
            JSONObject profile=new JSONObject(profileJson);
            JSONArray plan=new JSONArray(planJson);
            if(plan.length()!=60||profile.optString("name").trim().isEmpty())return old;
            for(int i=0;i<60;i++){JSONArray t=plan.getJSONObject(i).getJSONArray("tasks");if(t.length()>12||(t.length()==0&&!plan.getJSONObject(i).optBoolean("rest")&&!plan.getJSONObject(i).optBoolean("pending")))return old;}
            JSONArray list=profiles(c),updated=new JSONArray();
            for(int i=0;i<list.length();i++){JSONObject item=list.getJSONObject(i);if(!id.equals(item.optString("id")))updated.put(item);else if(create)return old;}
            JSONObject previous=old.optJSONObject("profile");
            boolean challenge=profile.optInt("challengeVersion")==1;
            if(challenge){
                int age=profile.optInt("age",0);
                String difficulty=profile.optString("difficulty");
                if(age<1||age>120||!profile.optString("challenge").matches("plank|pullup|core|legs|squat|pushup")||!difficulty.matches("easy|medium|hard|veryHard")||(difficulty.equals("veryHard")&&age<16))return old;
            }
            boolean reset=challenge&&(previous==null||previous.optInt("challengeVersion")!=1||!previous.optString("challenge").equals(profile.optString("challenge"))||(!profile.optString("challengeRun").isEmpty()&&!profile.optString("challengeRun").equals(previous.optString("challengeRun"))));
            if(reset&&!create&&previous!=null)c.getSharedPreferences(PREF,Context.MODE_PRIVATE).edit().putString("previousChallenge."+id,old.toString()).commit();
            JSONObject state=create||reset?fresh():old;
            if(reset&&!create){if(old.has("widgetStyle"))state.put("widgetStyle",old.getJSONObject("widgetStyle"));state.put("strictTimer",old.optBoolean("strictTimer"));state.put("stepGoal",old.optLong("stepGoal"));}
            state.put("id",id).put("profile",profile).put("plan",plan);
            alignChallengeCalendar(state);
            updated.put(new JSONObject().put("id",id).put("name",profile.getString("name")));
            c.getSharedPreferences(PREF,Context.MODE_PRIVATE).edit().putString("activeId",id).putString("profiles",updated.toString()).putString(keyFor(id),state.toString()).commit();
            return state;
        }catch(JSONException e){return old;}
    }
    static synchronized JSONObject setReminder(Context c,String time){
        JSONObject state=load(c);
        if(time==null||(!time.isEmpty()&&!time.matches("([01][0-9]|2[0-3]):[0-5][0-9]")))return state;
        try {
            JSONObject profile=state.optJSONObject("profile");
            if(profile!=null){profile.put("reminder",time);persist(c,state);}
        }catch(JSONException ignored){}
        return state;
    }
    static synchronized JSONObject widgetStyle(Context c){
        JSONObject state=load(c), style=state.optJSONObject("widgetStyle");
        return style==null?new JSONObject():style;
    }
    static synchronized void setWidgetStyle(Context c,String json){
        try {
            JSONObject in=new JSONObject(json),style=new JSONObject();
            String theme=in.optString("theme","dark");
            if(!theme.equals("red")&&!theme.equals("light"))theme="dark";
            style.put("theme",theme).put("name",in.optBoolean("name",true)).put("reminder",in.optBoolean("reminder",true)).put("streak",in.optBoolean("streak",false)).put("compact",in.optBoolean("compact",false));
            JSONObject variants=in.optJSONObject("variants");if(variants!=null){JSONObject safe=new JSONObject();for(String kind:new String[]{"tasks","progress","steps","map","large"}){JSONObject v=variants.optJSONObject(kind);if(v==null)continue;String t=v.optString("theme","dark");if(!t.equals("dark")&&!t.equals("red")&&!t.equals("light"))t="dark";safe.put(kind,new JSONObject().put("theme",t).put("name",v.optBoolean("name",true)).put("reminder",v.optBoolean("reminder",false)).put("streak",v.optBoolean("streak",false)).put("compact",v.optBoolean("compact",false)).put("stepStyle",v.optString("stepStyle","number")));}style.put("variants",safe);}JSONObject state=load(c);state.put("widgetStyle",style);persist(c,state);
        }catch(JSONException ignored){}
    }
    static synchronized JSONObject deleteProfile(Context c,String id){
        JSONObject state=load(c);if(!activeId(c).equals(id))return state;
        try {
            JSONArray list=profiles(c),next=new JSONArray();
            for(int i=0;i<list.length();i++){JSONObject p=list.getJSONObject(i);if(!id.equals(p.optString("id")))next.put(p);}
            if(next.length()==0)next.put(new JSONObject().put("id","legacy").put("name","הפרופיל שלי"));
            if(HealthSteps.owner(c).equals(id))HealthSteps.disconnect(c);
            c.getSharedPreferences(PREF,Context.MODE_PRIVATE).edit().remove(keyFor(id)).remove("previousChallenge."+id).putString("profiles",next.toString()).putString("activeId",next.getJSONObject(0).getString("id")).commit();
            c.getSharedPreferences("reminders",Context.MODE_PRIVATE).edit().remove("sent."+id).apply();
            return load(c);
        }catch(JSONException e){return state;}
    }
    static synchronized void strictTimer(Context c,boolean strict){
        JSONObject state=load(c);try{state.put("strictTimer",strict);persist(c,state);}catch(JSONException ignored){}
    }
    static synchronized void setStepGoal(Context c,long goal){
        JSONObject state=load(c);try{state.put("stepGoal",Math.max(0,goal));persist(c,state);}catch(JSONException ignored){}
    }
    static boolean checked(JSONObject state, int index) {
        JSONArray checks = state.optJSONArray("checks");
        if (checks != null) for (int i = 0; i < checks.length(); i++)
            if (checks.optInt(i, -1) == index) return true;
        return false;
    }

    static synchronized JSONObject setTask(Context c, String date, int day, int index, boolean value) {
        JSONObject state = load(c);
        try {
            JSONObject completed = state.getJSONObject("completed");
            String key = Integer.toString(day);
            if (!today().equals(date) || !date.equals(state.getString("date"))
                || day != state.getInt("active") || index < 0 || index >= tasks(state,day).length
                || (completed.has(key) && !date.equals(completed.optString(key)))) return state;
            JSONArray checks = new JSONArray();
            for (int i = 0; i < tasks(state,day).length; i++)
                if (i == index ? value : checked(state, i)) checks.put(i);
            state.put("checks", checks);
            if (checks.length() == tasks(state,day).length) completed.put(key, date);
            else completed.remove(key);
            persist(c, state);
            return state;
        } catch (JSONException e) { return state; }
    }

    static synchronized JSONObject finishDay(Context c, String profileId, String date, int day, boolean complete) {
        JSONObject state = load(c);
        if(day<1||day>60||!activeId(c).equals(profileId)||tasks(state,day).length==0||state.optBoolean("strictTimer",false))return state;
        try {
            JSONObject completed = state.getJSONObject("completed");
            String key = Integer.toString(day);
            if (!today().equals(date) || !date.equals(state.getString("date"))
                || day != state.getInt("active")
                || (completed.has(key) && !date.equals(completed.optString(key)))) return state;
            JSONArray checks = new JSONArray();
            if (complete) {
                for (int index = 0; index < tasks(state,day).length; index++) checks.put(index);
                completed.put(key, date);
            } else {
                completed.remove(key);
            }
            state.put("checks", checks);
            persist(c, state);
        } catch (JSONException e) { return state; }
        return state;
    }

    static String summary(int day) {
        int w = (day - 1) / 7, i = (day - 1) % 7;
        int walk = WALKS[w][i];
        if (walk > 0) return "הליכה " + walk + " דקות";
        if (i != 1 && (i != 3 || w == 8)) return "יום מנוחה";
        String sets = SETS[w] == 1 ? "סבב אחד" : SETS[w] + " סבבים";
        return sets + " × " + REPS[w] + " חזרות\n"
            + "החלקת עקב · יד/רגל\n"
            + "קימה מכיסא · דחיפה לקיר"
            + (w >= 2 ? "\nפלאנק מול קיר · " + HOLDS[w] + " שנ׳" : "");
    }

    private static boolean freeStreakDate(LocalDate date, boolean weekendFree) {
        int weekday=date.getDayOfWeek().getValue();return weekendFree&&(weekday==5||weekday==6);
    }

    static int streak(JSONObject state) {
        JSONObject completed = state.optJSONObject("completed");
        JSONObject profile=state.optJSONObject("profile");
        boolean weekendFree=profile!=null&&profile.optInt("planVersion")==4;
        Set<LocalDate> training=new HashSet<>();
        LocalDate today=LocalDate.now();
        if(completed!=null){Iterator<String> keys=completed.keys();while(keys.hasNext()){
            String value=completed.optString(keys.next(),"");
            try{LocalDate date=LocalDate.parse(value);if(!date.isAfter(today)&&!freeStreakDate(date,weekendFree))training.add(date);}catch(Exception ignored){}
        }}
        LocalDate end=training.contains(today)||freeStreakDate(today,weekendFree)?today:today.minusDays(1);
        LocalDate cursor=end;
        while(freeStreakDate(cursor,weekendFree))cursor=cursor.minusDays(1);
        if(!training.contains(cursor))return 0;
        LocalDate start=cursor;
        while(true){
            LocalDate prior=start.minusDays(1);
            while(freeStreakDate(prior,weekendFree))prior=prior.minusDays(1);
            if(!training.contains(prior))break;
            start=prior;
        }
        return (int)java.time.temporal.ChronoUnit.DAYS.between(start,end)+1;
    }
}
