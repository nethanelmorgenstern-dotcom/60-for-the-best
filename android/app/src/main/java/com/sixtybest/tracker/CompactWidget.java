package com.sixtybest.tracker;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.*;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.util.Locale;

public class CompactWidget extends AppWidgetProvider {
    private static final String FINISH="com.sixtybest.tracker.compact.FINISH";
    public static class Tasks extends CompactWidget {}
    public static class Steps extends CompactWidget {}
    public static class Progress extends CompactWidget {}
    public static class Map extends CompactWidget {}
    private static final Class<?>[] TYPES={Tasks.class,Steps.class,Progress.class,Map.class};
    static boolean hasWidgets(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);for(Class<?> cls:TYPES)if(m.getAppWidgetIds(new ComponentName(c,cls)).length>0)return true;return false;}
    static void refresh(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);JSONObject state=ProgressStore.load(c);for(Class<?> cls:TYPES)for(int id:m.getAppWidgetIds(new ComponentName(c,cls)))render(c,m,id,cls,state);}
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);ReminderReceiver.schedule(c);}
    @Override public void onReceive(Context c,Intent i){super.onReceive(c,i);if(FINISH.equals(i.getAction())){ProgressStore.finishDay(c,i.getStringExtra("profileId"),i.getStringExtra("date"),i.getIntExtra("day",-1),i.getBooleanExtra("complete",true));TodayWidget.refresh(c);ReminderReceiver.schedule(c);}}
    static JSONObject style(JSONObject state,String kind){JSONObject s=state.optJSONObject("widgetStyle");if(s==null)return new JSONObject();JSONObject variants=s.optJSONObject("variants");JSONObject v=variants==null?null:variants.optJSONObject(kind);return v==null?s:v;}
    private static void render(Context c,AppWidgetManager m,int id,Class<?> cls,JSONObject state){
        String type=cls==Tasks.class?"tasks":cls==Steps.class?"steps":cls==Progress.class?"progress":"map";
        JSONObject style=style(state,type),profile=state.optJSONObject("profile");String theme=style.optString("theme","dark");
        int fg=theme.equals("light")?0xff492824:Color.WHITE,accent=theme.equals("light")?0xffa62e2d:theme.equals("red")?0xffffe29b:0xffffb545;
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.compact_widget);
        v.setInt(R.id.compact_root,"setBackgroundResource",theme.equals("red")?R.drawable.widget_red:theme.equals("light")?R.drawable.widget_light:R.drawable.widget_panel);
        v.setTextColor(R.id.compact_title,accent);v.setTextColor(R.id.compact_value,fg);
        int day=state.optInt("active",1),n=state.optJSONObject("completed").length();String date=state.optString("date"),profileId=state.optString("id","legacy");boolean done=state.optJSONObject("completed").has(String.valueOf(day));
        String title="",value=""; boolean button=false,bar=false;int percent=0;
        if(type.equals("tasks")){
            String[] tasks=ProgressStore.tasks(state,day);title="יום "+day;value=tasks.length==0?"יום מנוחה":done?"כל הכבוד!":tasks[0];button=tasks.length>0&&!done&&!state.optBoolean("strictTimer");
        }else if(type.equals("steps")){
            long steps=HealthSteps.count(c,profileId),goal=state.optLong("stepGoal",0);String mode=style.optString("stepStyle","number");title="צעדים היום";value=steps<0?"—":String.format(Locale.US,"%,d",steps);if(steps>=0&&goal>0&&!mode.equals("number")){percent=(int)Math.min(100,steps*100.0/goal);bar=true;if(mode.equals("ring"))value=percent+"% · "+value;}
        }else if(type.equals("progress")){title="התקדמות";value=n+" / 60";bar=true;percent=(int)(100*n/60.0);}
        else {title="המסע שלי";value=n==60?"המסע הושלם":"תחנה "+day+"/60";bar=true;percent=(int)(100*n/60.0);}
        if(style.optBoolean("name",false)&&profile!=null&&!profile.optString("name").isEmpty())title=profile.optString("name")+" · "+title;
        v.setTextViewText(R.id.compact_title,title);v.setTextViewText(R.id.compact_value,value);
        v.setViewVisibility(R.id.compact_progress,bar?View.VISIBLE:View.GONE);v.setProgressBar(R.id.compact_progress,100,percent,false);
        v.setViewVisibility(R.id.compact_action,button?View.VISIBLE:View.GONE);v.setTextViewText(R.id.compact_action,"סיימתי להיום");
        Intent open=new Intent(c,MainActivity.class);
        PendingIntent launch=PendingIntent.getActivity(c,id,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.compact_root,launch);
        if(button){Intent finish=new Intent(c,cls).setAction(FINISH).putExtra("profileId",profileId).putExtra("date",date).putExtra("day",day).putExtra("complete",true);v.setOnClickPendingIntent(R.id.compact_action,PendingIntent.getBroadcast(c,id,finish,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));}
        m.updateAppWidget(id,v);
    }
}
