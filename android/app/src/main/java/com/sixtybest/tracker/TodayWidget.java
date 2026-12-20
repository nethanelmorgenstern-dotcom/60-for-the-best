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
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }

    @Override public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        if (FINISH.equals(intent.getAction())) {
            ProgressStore.finishDay(c, intent.getStringExtra("profileId"), intent.getStringExtra("date"), intent.getIntExtra("day",-1),
                intent.getBooleanExtra("complete",true));
            refresh(c);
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
        views.setTextViewText(R.id.heading, "יום " + day + (done ? "  ✓" : ""));
        views.setTextViewText(R.id.tasks, archived ? "המסלול הושלם!" : String.join("\n",ProgressStore.tasks(state,day)));
        views.setTextViewText(R.id.finish, archived ? "כל הכבוד!" : done ? "✓  הסתיים · ביטול" : "סיימתי להיום");
        views.setTextColor(R.id.finish, done ? Color.WHITE : Color.rgb(33,25,22));
        views.setInt(R.id.finish,"setBackgroundResource", done ? R.drawable.task_panel : R.drawable.task_done);
        if (!archived) {
            Intent finish = new Intent(c,TodayWidget.class).setAction(FINISH)
                .putExtra("profileId",state.optString("id","legacy")).putExtra("date",date).putExtra("day",day).putExtra("complete",!done);
            views.setOnClickPendingIntent(R.id.finish,PendingIntent.getBroadcast(c,id,finish,
                PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
        } else views.setOnClickPendingIntent(R.id.finish,null);
        Intent open = new Intent(c,MainActivity.class);
        PendingIntent launch = PendingIntent.getActivity(c,id,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.heading,launch);
        views.setOnClickPendingIntent(R.id.tasks,launch);
        m.updateAppWidget(id,views);
    }
}
