package com.sixtybest.tracker;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONObject;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;

public class ReminderReceiver extends BroadcastReceiver {
    private static final String REMIND = "com.sixtybest.tracker.REMIND";
    private static final String MIDNIGHT = "com.sixtybest.tracker.MIDNIGHT";
    private static final String CHANNEL = "daily_reminders";
    private static final int NOTIFICATION_ID = 601;

    static String time(JSONObject state) {
        JSONObject profile = state.optJSONObject("profile");
        String value=profile==null?"":profile.optString("reminder","");
        return value.matches("([01][0-9]|2[0-3]):[0-5][0-9]")?value:"";
    }
    static boolean allowed(Context c) {
        NotificationManager mgr=c.getSystemService(NotificationManager.class);
        return mgr.areNotificationsEnabled() &&
          (Build.VERSION.SDK_INT<33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED);
    }
    private static PendingIntent alarm(Context c,String action) {
        return PendingIntent.getBroadcast(c,action.equals(REMIND)?601:602,new Intent(c,ReminderReceiver.class).setAction(action),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    private static String sentKey(JSONObject state) {return "sent."+state.optString("id","legacy");}
    private static boolean sent(Context c,JSONObject state) {return ProgressStore.today().equals(c.getSharedPreferences("reminders",Context.MODE_PRIVATE).getString(sentKey(state),""));}
    static void channel(Context c) {
        c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CHANNEL,"תזכורות יומיות",NotificationManager.IMPORTANCE_DEFAULT));
    }
    static void schedule(Context c) {
        JSONObject state=ProgressStore.load(c);
        AlarmManager mgr=c.getSystemService(AlarmManager.class);
        if(mgr==null)return;
        ZonedDateTime now=ZonedDateTime.now();
        PendingIntent pi=alarm(c,REMIND);
        mgr.cancel(pi);
        String time=time(state);
        if(!time.isEmpty()&&allowed(c)&&state.optJSONObject("completed").length()<60) {
            ZonedDateTime next=LocalDate.now().atTime(LocalTime.parse(time)).atZone(now.getZone());
            boolean done=state.optJSONObject("completed").has(String.valueOf(state.optInt("active",1)));
            if(sent(c,state)||done||next.isBefore(now.minusHours(2)))next=next.plusDays(1);
            long millis=Math.max(now.toInstant().toEpochMilli()+3000,next.toInstant().toEpochMilli());
            mgr.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,millis,pi);
        }
        PendingIntent midnight=alarm(c,MIDNIGHT);
        mgr.cancel(midnight);
        if(AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c,TodayWidget.class)).length>0||CompactWidget.hasWidgets(c)) {
            mgr.set(AlarmManager.RTC,now.toLocalDate().plusDays(1).atStartOfDay(now.getZone()).toInstant().toEpochMilli(),midnight);
        }
    }
    private static void remind(Context c) {
        JSONObject state=ProgressStore.load(c);
        String time=time(state);
        if(time.isEmpty()||!allowed(c)||sent(c,state)||state.optJSONObject("completed").has(String.valueOf(state.optInt("active",1))))return;
        ZonedDateTime now=ZonedDateTime.now();
        ZonedDateTime expected=now.toLocalDate().atTime(LocalTime.parse(time)).atZone(now.getZone());
        if(now.isBefore(expected)||now.isAfter(expected.plusHours(2)))return;
        channel(c);
        PendingIntent open=PendingIntent.getActivity(c,601,new Intent(c,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n=new Notification.Builder(c,CHANNEL)
            .setSmallIcon(R.drawable.app_icon).setContentTitle("60 for the Best 🔥")
            .setContentText("זמן לעצמך! המשימות של היום מחכות לך, בקצב שלך.")
            .setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open).setAutoCancel(true).build();
        c.getSystemService(NotificationManager.class).notify(NOTIFICATION_ID,n);
        c.getSharedPreferences("reminders",Context.MODE_PRIVATE).edit().putString(sentKey(state),ProgressStore.today()).apply();
    }
    static void clearNotification(Context c){c.getSystemService(NotificationManager.class).cancel(NOTIFICATION_ID);}
    @Override public void onReceive(Context c,Intent intent) {
        if(REMIND.equals(intent.getAction()))remind(c);
        TodayWidget.refresh(c);
        schedule(c);
    }
}
