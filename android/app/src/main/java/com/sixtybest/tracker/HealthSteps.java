package com.sixtybest.tracker;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.OutcomeReceiver;
import android.health.connect.HealthConnectManager;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.StepsRecord;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.Instant;
import org.json.JSONObject;

final class HealthSteps {
    static final String READ = "android.permission.health.READ_STEPS";
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("sixty_health_steps",Context.MODE_PRIVATE);}
    static String owner(Context c){return prefs(c).getString("owner","");}
    static String active(Context c){return ProgressStore.load(c).optString("id","legacy");}
    static boolean permitted(Context c){return Build.VERSION.SDK_INT>=34&&c.checkSelfPermission(READ)==PackageManager.PERMISSION_GRANTED;}
    static void connect(Context c){prefs(c).edit().clear().putString("owner",active(c)).apply();}
    static void disconnect(Context c){if(active(c).equals(owner(c)))prefs(c).edit().clear().apply();}
    static long count(Context c,String id){return permitted(c)&&id.equals(owner(c))&&ProgressStore.today().equals(prefs(c).getString("date",""))?prefs(c).getLong("count",-1):-1;}
    static String state(Context c){
        JSONObject j=new JSONObject();
        try{j.put("supported",Build.VERSION.SDK_INT>=34);j.put("connected",permitted(c)&&active(c).equals(owner(c)));j.put("otherProfile",!owner(c).isEmpty()&&!active(c).equals(owner(c)));j.put("count",count(c,active(c)));j.put("updated",prefs(c).getLong("updated",0));}catch(Exception ignored){}
        return j.toString();
    }
    static void refresh(Context c,Runnable callback){
        if(!permitted(c)||!active(c).equals(owner(c))){callback.run();return;}
        Api34.read(c,active(c),callback);
    }
    static class Api34 {
        static void read(Context c,String id,Runnable callback){
            String date=ProgressStore.today();
            try{
                HealthConnectManager manager=c.getSystemService(HealthConnectManager.class);
                if(manager==null){callback.run();return;}
                Instant start=LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant();
                Instant end=Instant.now();
                if(!end.isAfter(start)){callback.run();return;}
                AggregateRecordsRequest<Long> request=new AggregateRecordsRequest.Builder<Long>(
                    new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                    .addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build();
                manager.aggregate(request,c.getMainExecutor(),new OutcomeReceiver<AggregateRecordsResponse<Long>,HealthConnectException>(){
                    public void onResult(AggregateRecordsResponse<Long> result){
                        Long value=result.get(StepsRecord.STEPS_COUNT_TOTAL);
                        if(id.equals(owner(c))&&permitted(c)&&date.equals(ProgressStore.today()))
                            prefs(c).edit().putString("date",date).putLong("count",value==null?-1:value).putLong("updated",System.currentTimeMillis()).apply();
                        callback.run();
                    }
                    public void onError(HealthConnectException error){callback.run();}
                });
            }catch(Exception e){callback.run();}
        }
    }
}
