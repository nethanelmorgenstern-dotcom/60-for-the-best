package com.sixtybest.tracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class TodayWidget extends AppWidgetProvider {
    private static final String FINISH = "com.sixtybest.tracker.mini.FINISH";

    static void refresh(Context c) {
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        int[] ids = manager.getAppWidgetIds(new ComponentName(c, TodayWidget.class));
        JSONObject state = ProgressStore.load(c);
        for (int id : ids) render(c, manager, id, state);
        CompactWidget.refresh(c);
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); ReminderReceiver.schedule(c); }

    @Override public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        if(CompactWidget.TASK.equals(intent.getAction())) {CompactWidget.applyTask(c,intent);return;}
        if (FINISH.equals(intent.getAction())) {
            ProgressStore.finishDay(c, intent.getStringExtra("profileId"), intent.getStringExtra("date"), intent.getIntExtra("day",-1),
                intent.getBooleanExtra("complete",true));
            if(intent.getBooleanExtra("complete",true))ReminderReceiver.clearNotification(c);
            refresh(c);
            ReminderReceiver.schedule(c);
        } else if (Intent.ACTION_DATE_CHANGED.equals(intent.getAction())
            || Intent.ACTION_TIMEZONE_CHANGED.equals(intent.getAction())
            || Intent.ACTION_TIME_CHANGED.equals(intent.getAction())) refresh(c);
    }

    private static void render(Context c, AppWidgetManager m, int id, JSONObject state) {
        RemoteViews views = new RemoteViews(c.getPackageName(), R.layout.today_widget);
        int day = state.optInt("active",1);
        String date = state.optString("date",ProgressStore.today());
        JSONObject completed = state.optJSONObject("completed");
        String key = Integer.toString(day);
        boolean done = completed != null && completed.has(key);
        boolean archived = done && !date.equals(completed.optString(key));
        JSONObject profile=state.optJSONObject("profile");
        JSONObject style=CompactWidget.style(state,"large");
        if(style==null)style=new JSONObject();
        String theme=style.optString("theme","dark");
        int fg=theme.equals("light")?Color.rgb(73,40,36):Color.WHITE;
        int accent=theme.equals("light")?Color.rgb(166,46,45):theme.equals("red")?Color.rgb(255,226,155):Color.rgb(255,181,69);
        views.setInt(R.id.widget_root,"setBackgroundResource",theme.equals("red")?R.drawable.widget_red:theme.equals("light")?R.drawable.widget_light:R.drawable.widget_panel);
        views.setTextColor(R.id.heading,accent);views.setTextColor(R.id.reminder,accent);views.setTextColor(R.id.tasks,fg);views.setTextColor(R.id.widget_streak,accent);
        String name=profile==null||!style.optBoolean("name",true)?"":profile.optString("name","");
        boolean showStreak=style.optBoolean("streak",false);
        views.setViewVisibility(R.id.widget_streak,showStreak?android.view.View.VISIBLE:android.view.View.GONE);
        long steps=HealthSteps.count(c,state.optString("id","legacy"));
        views.setViewVisibility(R.id.widget_steps,steps>=0?android.view.View.VISIBLE:android.view.View.GONE);
        views.setTextColor(R.id.widget_steps,accent);
        views.setTextViewText(R.id.widget_steps,"👟 "+steps+" צעדים · סנכרון אחרון");
        views.setTextViewText(R.id.widget_streak,"🔥 רצף "+ProgressStore.streak(state)+" ימים");
        String reminder=ReminderReceiver.time(state);
        views.setTextViewText(R.id.heading, (name.isEmpty()?"":name+" · ")+"יום " + day + (done ? "  ✓" : ""));
        views.setTextViewText(R.id.reminder,reminder.isEmpty()?"":"🔔 "+reminder+(ReminderReceiver.allowed(c)?"":" · יש לאפשר התראות"));
        views.setViewVisibility(R.id.reminder,reminder.isEmpty()||!style.optBoolean("reminder",true)?android.view.View.GONE:android.view.View.VISIBLE);
        String[] tasks=ProgressStore.tasks(state,day);
        views.removeAllViews(R.id.widget_task_rows);
        views.setViewVisibility(R.id.tasks,tasks.length==0||archived?android.view.View.VISIBLE:android.view.View.GONE);
        views.setViewVisibility(R.id.widget_task_rows,tasks.length==0||archived?android.view.View.GONE:android.view.View.VISIBLE);
        views.setTextViewText(R.id.tasks,archived?"המסלול הושלם!":ProgressStore.pending(state,day)?"המשימות בהכנה":"יום מנוחה");
        for(int index=0;index<tasks.length;index++){
            RemoteViews row=new RemoteViews(c.getPackageName(),R.layout.widget_task_row);
            boolean checked=done||ProgressStore.checked(state,index);
            row.setImageViewBitmap(R.id.row_check,CompactWidget.checkbox(accent,checked));
            row.setContentDescription(R.id.row_check,checked?"בטל סימון משימה":"סמן משימה");
            row.setTextViewText(R.id.row_label,tasks[index]);row.setTextColor(R.id.row_label,fg);
            PendingIntent toggle=CompactWidget.taskIntent(c,TodayWidget.class,id,state,index);
            row.setOnClickPendingIntent(R.id.row_check,toggle);row.setOnClickPendingIntent(R.id.row_label,toggle);
            views.addView(R.id.widget_task_rows,row);
        }
        views.setTextViewText(R.id.finish, archived ? "כל הכבוד!" : done ? "✓  הסתיים · ביטול" : "סיימתי להיום");
        views.setTextColor(R.id.finish, done||theme.equals("light") ? Color.WHITE : theme.equals("red")?Color.rgb(136,37,45):Color.rgb(33,25,22));
        views.setInt(R.id.finish,"setBackgroundResource", done ? R.drawable.task_panel : theme.equals("light")?R.drawable.widget_button_red:theme.equals("red")?R.drawable.widget_button_light:R.drawable.task_done);
        boolean stepTask=false;for(String task:tasks)if(task.contains("יעד הצעדים"))stepTask=true;
        if (!archived && tasks.length>0 && !stepTask && !state.optBoolean("strictTimer",false)) {
            Intent finish = new Intent(c,TodayWidget.class).setAction(FINISH)
                .putExtra("profileId",state.optString("id","legacy")).putExtra("date",date).putExtra("day",day).putExtra("complete",!done);
            views.setOnClickPendingIntent(R.id.finish,PendingIntent.getBroadcast(c,id,finish,
                PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
        } else {views.setTextViewText(R.id.finish,tasks.length==0?(ProgressStore.pending(state,day)?"פתח אפליקציה":"יום מנוחה"):archived?"כל הכבוד!":"פתח אימון");views.setOnClickPendingIntent(R.id.finish,PendingIntent.getActivity(c,id,new Intent(c,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));}
        Intent open = new Intent(c,MainActivity.class);
        PendingIntent launch = PendingIntent.getActivity(c,id,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.heading,launch);
        views.setOnClickPendingIntent(R.id.reminder,launch);
        views.setOnClickPendingIntent(R.id.tasks,launch);
        m.updateAppWidget(id,views);
    }
}
