package com.sixtybest.tracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class TodayWidget extends AppWidgetProvider {
    private static final String TOGGLE = "com.sixtybest.tracker.TOGGLE";
    private static final int[] ROWS = {R.id.task0,R.id.task1,R.id.task2,R.id.task3,R.id.task4};

    static void refresh(Context c) {
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        int[] ids = manager.getAppWidgetIds(new ComponentName(c, TodayWidget.class));
        JSONObject state = ProgressStore.load(c);
        for (int id : ids) render(c, manager, id, state);
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }

    @Override public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        if (TOGGLE.equals(intent.getAction())) {
            ProgressStore.setTask(c, intent.getStringExtra("date"), intent.getIntExtra("day",-1),
                intent.getIntExtra("index",-1), intent.getBooleanExtra("value",false));
            refresh(c);
        } else if (Intent.ACTION_DATE_CHANGED.equals(intent.getAction())
            || Intent.ACTION_TIMEZONE_CHANGED.equals(intent.getAction())
            || Intent.ACTION_TIME_CHANGED.equals(intent.getAction())) refresh(c);
    }

    private static void render(Context c, AppWidgetManager m, int id, JSONObject state) {
        RemoteViews views = new RemoteViews(c.getPackageName(), R.layout.today_widget);
        int day = state.optInt("active",1);
        String date = state.optString("date",ProgressStore.today());
        String[] tasks = ProgressStore.tasks(day);
        JSONObject completed = state.optJSONObject("completed");
        boolean archived = completed != null && completed.has(Integer.toString(day))
            && !date.equals(completed.optString(Integer.toString(day)));
        int count = 0;
        for (int i = 0; i < tasks.length; i++) if (archived || ProgressStore.checked(state,i)) count++;
        views.setTextViewText(R.id.status,"יום " + day + " · " + count + "/" + tasks.length + " · 🔥 " + ProgressStore.streak(state));
        views.setProgressBar(R.id.progress, tasks.length, count, false);
        for (int i = 0; i < ROWS.length; i++) {
            int row = ROWS[i];
            views.setViewVisibility(row, i < tasks.length ? View.VISIBLE : View.GONE);
            if (i >= tasks.length) continue;
            boolean done = archived || ProgressStore.checked(state,i);
            views.setTextViewText(row,(done ? "☑  " : "☐  ") + tasks[i]);
            views.setTextColor(row,done ? Color.rgb(33,25,22) : Color.WHITE);
            views.setInt(row,"setBackgroundResource",done ? R.drawable.task_done : R.drawable.task_panel);
            if (!archived) {
                Intent toggle = new Intent(c,TodayWidget.class).setAction(TOGGLE)
                    .putExtra("date",date).putExtra("day",day).putExtra("index",i).putExtra("value",!done);
                views.setOnClickPendingIntent(row,PendingIntent.getBroadcast(c,id*10+i,toggle,
                    PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
            } else views.setOnClickPendingIntent(row,null);
        }
        Intent open = new Intent(c,MainActivity.class);
        PendingIntent launch = PendingIntent.getActivity(c,id,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.heading,launch);
        views.setOnClickPendingIntent(R.id.open,launch);
        m.updateAppWidget(id,views);
    }
}
