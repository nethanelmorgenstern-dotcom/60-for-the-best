package com.sixtybest.tracker;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.*;
import android.graphics.Color;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.util.Locale;

public class CompactWidget extends AppWidgetProvider {
    private static final String FINISH="com.sixtybest.tracker.compact.FINISH";
    static final String TASK="com.sixtybest.tracker.widget.TASK";
    public static class Tasks extends CompactWidget {}
    public static class Steps extends CompactWidget {}
    public static class Progress extends CompactWidget {}
    public static class Map extends CompactWidget {}
    private static final Class<?>[] TYPES={Tasks.class,Steps.class,Progress.class,Map.class};
    static boolean hasWidgets(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);for(Class<?> cls:TYPES)if(m.getAppWidgetIds(new ComponentName(c,cls)).length>0)return true;return false;}
    static void refresh(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);JSONObject state=ProgressStore.load(c);for(Class<?> cls:TYPES)for(int id:m.getAppWidgetIds(new ComponentName(c,cls)))render(c,m,id,cls,state);}
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);ReminderReceiver.schedule(c);}
    @Override public void onReceive(Context c,Intent i){super.onReceive(c,i);if(TASK.equals(i.getAction())){applyTask(c,i);return;}if(FINISH.equals(i.getAction())){ProgressStore.finishDay(c,i.getStringExtra("profileId"),i.getStringExtra("date"),i.getIntExtra("day",-1),i.getBooleanExtra("complete",true));TodayWidget.refresh(c);ReminderReceiver.schedule(c);}}
    static JSONObject style(JSONObject state,String kind){JSONObject s=state.optJSONObject("widgetStyle");if(s==null)return new JSONObject();JSONObject variants=s.optJSONObject("variants");JSONObject v=variants==null?null:variants.optJSONObject(kind);return v==null?s:v;}
        static Class<?> classFor(String type){
        switch(type){case "steps":return Steps.class;case "progress":return Progress.class;case "map":return Map.class;case "large":return TodayWidget.class;default:return Tasks.class;}
    }
    // One anatomically shaped footprint with five distinct toes, mirrored for the other foot.
    static Bitmap footprint(int color,boolean right){
        Bitmap b=Bitmap.createBitmap(72,100,Bitmap.Config.ARGB_8888);
        Canvas canvas=new Canvas(b);Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);p.setColor(color);
        if(right){canvas.translate(72,0);canvas.scale(-1,1);}
        Path sole=new Path();sole.moveTo(16,32);sole.cubicTo(10,43,13,56,23,66);
        sole.cubicTo(28,72,22,84,29,92);sole.cubicTo(37,101,51,94,52,83);
        sole.cubicTo(54,73,44,67,48,56);sole.cubicTo(52,45,55,35,45,28);
        sole.cubicTo(36,20,22,23,16,32);sole.close();canvas.drawPath(sole,p);
        canvas.drawOval(new RectF(8,5,25,24),p);
        canvas.drawOval(new RectF(27,3,39,19),p);
        canvas.drawOval(new RectF(41,6,51,20),p);
        canvas.drawOval(new RectF(52,12,60,24),p);
        canvas.drawOval(new RectF(60,20,67,30),p);return b;
    }
    static Bitmap checkbox(int color,boolean checked){
        Bitmap b=Bitmap.createBitmap(64,64,Bitmap.Config.ARGB_8888);Canvas c=new Canvas(b);
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);p.setColor(color);p.setStrokeWidth(5);p.setStyle(Paint.Style.STROKE);
        c.drawRoundRect(new RectF(8,8,56,56),9,9,p);
        if(checked){p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeJoin(Paint.Join.ROUND);Path path=new Path();path.moveTo(19,32);path.lineTo(28,41);path.lineTo(45,22);c.drawPath(path,p);}return b;
    }
    static PendingIntent taskIntent(Context c,Class<?> cls,int widgetId,JSONObject state,int index){
        String date=state.optString("date"),profileId=state.optString("id","legacy");int day=state.optInt("active",1);
        boolean checked=ProgressStore.checked(state,index);
        if(state.optBoolean("strictTimer")||!date.equals(ProgressStore.today())||
           (state.optJSONObject("completed").has(String.valueOf(day))&&!date.equals(state.optJSONObject("completed").optString(String.valueOf(day)))))
            return PendingIntent.getActivity(c,widgetId,new Intent(c,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Intent toggle=new Intent(c,cls).setAction(TASK)
            .setData(android.net.Uri.parse("sixty://widget/"+widgetId+"/"+index))
            .putExtra("profileId",profileId).putExtra("date",date).putExtra("day",day).putExtra("index",index).putExtra("expected",checked);
        return PendingIntent.getBroadcast(c,widgetId,toggle,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void applyTask(Context c,Intent i){
        JSONObject state=ProgressStore.load(c);int index=i.getIntExtra("index",-1),day=i.getIntExtra("day",-1);
        boolean expected=i.getBooleanExtra("expected",false);
        if(!state.optBoolean("strictTimer")&&state.optString("id","legacy").equals(i.getStringExtra("profileId"))&&
            state.optString("date").equals(i.getStringExtra("date"))&&state.optInt("active")==day&&
            index>=0&&index<ProgressStore.tasks(state,day).length&&ProgressStore.checked(state,index)==expected){
            // Step-goal tasks are verified by Health Connect, not by a manual check.
            String task=ProgressStore.tasks(state,day)[index];
            if(!task.contains("יעד הצעדים")||expected){
                ProgressStore.setTask(c,i.getStringExtra("date"),day,index,!expected);
            }else{
                long goal=state.optLong("stepGoal",0);
                if(goal>0&&HealthSteps.count(c,state.optString("id","legacy"))>=goal)ProgressStore.setTask(c,i.getStringExtra("date"),day,index,true);
            }
        }
        TodayWidget.refresh(c);ReminderReceiver.schedule(c);
    }
    private static void renderSteps(Context c,AppWidgetManager m,int id,JSONObject state,String theme,int fg,int accent){
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.steps_widget);
        v.setInt(R.id.steps_widget_root,"setBackgroundResource",theme.equals("red")?R.drawable.widget_red:theme.equals("light")?R.drawable.widget_light:R.drawable.widget_panel);
        long steps=HealthSteps.count(c,state.optString("id","legacy")),goal=state.optLong("stepGoal",0);
        int pct=steps>=0&&goal>0?(int)Math.min(100,steps*100.0/goal):0;
        v.setTextViewText(R.id.steps_widget_count,steps<0?"—":String.format(Locale.US,"%,d",steps));v.setTextColor(R.id.steps_widget_count,fg);
        v.setTextViewText(R.id.steps_widget_caption,steps>=0&&goal>0&&steps>=goal?"היעד הושג ✓":"צעדים היום");v.setTextColor(R.id.steps_widget_caption,accent);
        v.setImageViewBitmap(R.id.step_left,footprint(accent,false));v.setImageViewBitmap(R.id.step_right,footprint(accent,true));
        v.setViewVisibility(R.id.step_goal_progress,steps>=0&&goal>0?View.VISIBLE:View.GONE);v.setProgressBar(R.id.step_goal_progress,100,pct,false);
        PendingIntent launch=PendingIntent.getActivity(c,id,new Intent(c,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.steps_widget_root,launch);m.updateAppWidget(id,v);
    }
    private static void render(Context c,AppWidgetManager m,int id,Class<?> cls,JSONObject state){
        String type=cls==Tasks.class?"tasks":cls==Steps.class?"steps":cls==Progress.class?"progress":"map";
        JSONObject style=style(state,type),profile=state.optJSONObject("profile");String theme=style.optString("theme","dark");
        int fg=theme.equals("light")?0xff492824:Color.WHITE,accent=theme.equals("light")?0xffa62e2d:theme.equals("red")?0xffffe29b:0xffffb545;
        if(type.equals("steps")){renderSteps(c,m,id,state,theme,fg,accent);return;}
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.compact_widget);
        v.setInt(R.id.compact_root,"setBackgroundResource",theme.equals("red")?R.drawable.widget_red:theme.equals("light")?R.drawable.widget_light:R.drawable.widget_panel);
        v.setTextColor(R.id.compact_title,accent);v.setTextColor(R.id.compact_value,fg);
        int day=state.optInt("active",1),n=state.optJSONObject("completed").length();String date=state.optString("date"),profileId=state.optString("id","legacy");boolean done=state.optJSONObject("completed").has(String.valueOf(day));
        String title="",value=""; int taskIndex=-1; boolean button=false,bar=false;int percent=0;
        if(type.equals("tasks")){
            String[] tasks=ProgressStore.tasks(state,day);title="יום "+day;
            if(tasks.length==0)value=ProgressStore.pending(state,day)?"המשימות בהכנה":"יום מנוחה";
            else {
                taskIndex=0;for(int k=0;k<tasks.length;k++)if(!ProgressStore.checked(state,k)){taskIndex=k;break;}
                value=tasks[taskIndex];title+=" · "+(done?tasks.length:state.optJSONArray("checks").length())+"/"+tasks.length;
            }
        }else if(type.equals("progress")){title="התקדמות";value=n+" / 60";bar=true;percent=(int)(100*n/60.0);}
        else {title="המסע שלי";value=n==60?"המסע הושלם":"עולם "+((day-1)/10+1)+" · עיר "+(((day-1)%10)/2+1);bar=true;percent=(int)(100*n/60.0);}
        
        v.setTextViewText(R.id.compact_title,title);v.setTextViewText(R.id.compact_value,value);
        v.setViewVisibility(R.id.compact_progress,bar?View.VISIBLE:View.GONE);v.setProgressBar(R.id.compact_progress,100,percent,false);
        v.setViewVisibility(R.id.compact_action,button?View.VISIBLE:View.GONE);v.setTextViewText(R.id.compact_action,"סיימתי להיום");
        Intent open=new Intent(c,MainActivity.class);
        PendingIntent launch=PendingIntent.getActivity(c,id,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.compact_root,launch);
        v.setViewVisibility(R.id.compact_check,taskIndex>=0?View.VISIBLE:View.GONE);
        if(taskIndex>=0){boolean checked=done||ProgressStore.checked(state,taskIndex);
            v.setImageViewBitmap(R.id.compact_check,checkbox(accent,checked));
            v.setContentDescription(R.id.compact_check,checked?"בטל סימון משימה":"סמן משימה");
            PendingIntent toggle=taskIntent(c,cls,id,state,taskIndex);
            v.setOnClickPendingIntent(R.id.compact_check,toggle);v.setOnClickPendingIntent(R.id.compact_value,toggle);
        }
        if(button){Intent finish=new Intent(c,cls).setAction(FINISH).putExtra("profileId",profileId).putExtra("date",date).putExtra("day",day).putExtra("complete",true);v.setOnClickPendingIntent(R.id.compact_action,PendingIntent.getBroadcast(c,id,finish,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));}
        m.updateAppWidget(id,v);
    }
}
