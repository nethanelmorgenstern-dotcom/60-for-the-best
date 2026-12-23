package com.sixtybest.tracker;

import android.app.Activity;
import android.Manifest;
import android.os.Build;
import android.content.pm.PackageManager;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final String UPDATE_MANIFEST =
        "https://raw.githubusercontent.com/nethanelmorgenstern-dotcom/60-for-the-best/android-widget/downloads/update.json";
    private static final String DOWNLOAD =
        "https://github.com/nethanelmorgenstern-dotcom/60-for-the-best/raw/refs/heads/android-widget/downloads/60-for-the-best-stable.apk";
    private WebView web;
    private boolean checkingUpdate;
    private boolean updatePromptOpen;
    private long lastUpdateCheck;
    private final android.os.Handler healthHandler=new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable healthTick=new Runnable(){public void run(){refreshHealth();healthHandler.postDelayed(this,60000);}};
    private android.webkit.ValueCallback<Uri[]> fileCallback;
    private void refreshHealth(){HealthSteps.refresh(this,()->{TodayWidget.refresh(this);if(web!=null)web.evaluateJavascript("if(typeof refreshSteps==='function')refreshSteps()",null);});}


    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFFF2F0EF);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(true);
        web.getSettings().setAllowFileAccessFromFileURLs(false);
        web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        web.getSettings().setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !request.getUrl().toString().startsWith("file:///android_asset/");
            }
        });
        web.setWebChromeClient(new android.webkit.WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,android.webkit.ValueCallback<Uri[]> cb,FileChooserParams params){
                if(fileCallback!=null)fileCallback.onReceiveValue(null);
                fileCallback=cb;
                try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,603);return true;}
                catch(Exception e){fileCallback=null;cb.onReceiveValue(null);return true;}
            }
        });
        web.addJavascriptInterface(new TrackerBridge(), "AndroidTracker");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onResume() {
        super.onResume();
        if(lastUpdateCheck==0 || android.os.SystemClock.elapsedRealtime()-lastUpdateCheck>=120000L)checkUpdate(false);
        healthHandler.removeCallbacks(healthTick);healthHandler.post(healthTick);
        TodayWidget.refresh(this);
        ReminderReceiver.channel(this);
        ReminderReceiver.schedule(this);
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("if(typeof syncDay==='function')syncDay()",null);
        }
    }

    @Override public void onBackPressed(){if(web==null){super.onBackPressed();return;}web.evaluateJavascript("(()=>{let d=document.querySelector('dialog[open]');if(d){if(d.id==='workoutDialog')document.getElementById('closeWorkout').click();else d.close();return true}return false})()",v->{if(!"true".equals(v))finish();});}
    @Override protected void onPause() { healthHandler.removeCallbacks(healthTick);if(web != null) web.onPause(); super.onPause(); }
    @Override protected void onDestroy() {
        if (web != null) { web.removeJavascriptInterface("AndroidTracker"); web.destroy(); web = null; }
        super.onDestroy();
    }

    private void enableReminders(){
        ReminderReceiver.channel(this);
        if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},601);
        }else if(!ReminderReceiver.allowed(this)){
            new AlertDialog.Builder(this).setMessage("כדי לקבל תזכורות, אפשר להפעיל התראות בהגדרות האפליקציה.").setPositiveButton("הגדרות",(d,w)->startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()))).setNegativeButton("אחר כך",null).show();
        }
        ReminderReceiver.schedule(this);
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grantResults){
        super.onRequestPermissionsResult(requestCode,permissions,grantResults);
        if(requestCode==602){if(HealthSteps.permitted(this))HealthSteps.connect(this);refreshHealth();}
        if(requestCode==601){ReminderReceiver.schedule(this);TodayWidget.refresh(this);}
    }

    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode==603&&fileCallback!=null){fileCallback.onReceiveValue(resultCode==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null);fileCallback=null;}
    }
    private void connectHealth(){
        if(Build.VERSION.SDK_INT<34){showMessage("החיבור נתמך כאן ב־Android 14 ומעלה.");return;}
        if(!HealthSteps.owner(this).isEmpty()&&!HealthSteps.owner(this).equals(HealthSteps.active(this))){showMessage("Health Connect כבר מחובר לפרופיל אחר במכשיר. יש לנתק אותו שם תחילה.");return;}
        if(!HealthSteps.permitted(this)){requestPermissions(new String[]{HealthSteps.READ},602);}
        else{HealthSteps.connect(this);refreshHealth();}
    }
    private void checkUpdate(boolean manual) {
        if (isFinishing() || updatePromptOpen) return;
        if(checkingUpdate){if(manual)showMessage("בדיקת העדכון כבר מתבצעת. נא להמתין רגע.");return;}
        checkingUpdate = true;
        lastUpdateCheck=android.os.SystemClock.elapsedRealtime();
        new Thread(() -> {
            HttpsURLConnection connection = null;
            try {
                connection = (HttpsURLConnection) new URL(UPDATE_MANIFEST+"?check="+System.currentTimeMillis()).openConnection();
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(10000);
                connection.setUseCaches(false);
                connection.setRequestProperty("Cache-Control","no-cache, no-store, max-age=0");
                connection.setRequestProperty("Pragma","no-cache");
                connection.setInstanceFollowRedirects(false);
                if (connection.getResponseCode() != 200) throw new IllegalStateException("Update check unavailable");
                ByteArrayOutputStream body = new ByteArrayOutputStream();
                try (InputStream stream = connection.getInputStream()) {
                    byte[] buffer = new byte[1024]; int count;
                    while ((count = stream.read(buffer)) != -1) {
                        if (body.size() + count > 4096) throw new IllegalStateException("Invalid response");
                        body.write(buffer, 0, count);
                    }
                }
                JSONObject update = new JSONObject(new String(body.toByteArray(), StandardCharsets.UTF_8));
                if(!getPackageName().equals(update.optString("packageName")))throw new IllegalStateException("Invalid update package");
                int newest = update.getInt("versionCode");
                String releaseName=update.optString("versionName",Integer.toString(newest));
                int installed = getPackageManager().getPackageInfo(getPackageName(),0).versionCode;
                runOnUiThread(() -> {
                    checkingUpdate = false;
                    if (isFinishing() || isDestroyed()) return;
                    if (newest > installed) {
                        updatePromptOpen=true;
                        AlertDialog prompt=new AlertDialog.Builder(this)
                            .setTitle("גרסה "+releaseName+" זמינה! 🎉")
                            .setMessage("אפשר להוריד אותה ולהתקין על האפליקציה הקיימת. ההתקדמות נשארת במכשיר.")
                            .setPositiveButton("עדכן עכשיו",(dialog,which)-> {
                                try { startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(DOWNLOAD+"?version="+newest))); }
                                catch (Exception e) { showMessage("לא ניתן לפתוח את הקישור כרגע."); }
                            })
                            .setNegativeButton("אחר כך",null).create();
                        prompt.setOnDismissListener(dialog->updatePromptOpen=false);prompt.show();
                    } else if(manual)showMessage("יש לך את הגרסה העדכנית ביותר! ✓ ("+releaseName+")");
                });
            } catch (Exception error) {
                runOnUiThread(() -> { checkingUpdate = false; if (manual && !isFinishing() && !isDestroyed()) showMessage("לא ניתן לבדוק עדכונים כרגע. בדוק את החיבור לאינטרנט ונסה שוב."); });
            } finally { if (connection != null) connection.disconnect(); }
        }).start();
    }

    private void showMessage(String text) {
        new AlertDialog.Builder(this).setMessage(text).setPositiveButton("אישור",null).show();
    }

    public final class TrackerBridge {
        @JavascriptInterface public String finishRest(){return ProgressStore.load(MainActivity.this).toString();}
        @JavascriptInterface public String deleteProfile(String id){String result=ProgressStore.deleteProfile(MainActivity.this,id).toString();runOnUiThread(()->{ReminderReceiver.clearNotification(MainActivity.this);TodayWidget.refresh(MainActivity.this);ReminderReceiver.schedule(MainActivity.this);});return result;}
        @JavascriptInterface public void setStrictTimer(boolean strict){ProgressStore.strictTimer(MainActivity.this,strict);runOnUiThread(()->TodayWidget.refresh(MainActivity.this));}
        @JavascriptInterface public boolean pinWidget(String kind){
            if(android.os.Build.VERSION.SDK_INT<26)return false;
            android.appwidget.AppWidgetManager m=android.appwidget.AppWidgetManager.getInstance(MainActivity.this);
            if(!m.isRequestPinAppWidgetSupported())return false;
            Class<?> cls=CompactWidget.classFor(kind);
            runOnUiThread(()->{try{if(!m.requestPinAppWidget(new android.content.ComponentName(MainActivity.this,cls),null,null))showMessage("הוספה לא זמינה כרגע. אפשר להוסיף דרך מסך הבית.");}catch(Exception e){showMessage("אפשר להוסיף דרך מסך הבית: לחיצה ארוכה > ווידג׳טים.");}});
            return true;
        }
        @JavascriptInterface public void setStepGoal(long goal){ProgressStore.setStepGoal(MainActivity.this,goal);runOnUiThread(()->TodayWidget.refresh(MainActivity.this));}

        @JavascriptInterface public String getState() { return ProgressStore.load(MainActivity.this).toString(); }
        @JavascriptInterface public String setTask(String date,int day,int index,boolean value) {
            String result=ProgressStore.setTask(MainActivity.this,date,day,index,value).toString();
            runOnUiThread(()->{TodayWidget.refresh(MainActivity.this);ReminderReceiver.schedule(MainActivity.this);});
            return result;
        }
        @JavascriptInterface public String listProfiles(){return ProgressStore.profiles(MainActivity.this).toString();}
        @JavascriptInterface public String switchProfile(String id){String result=ProgressStore.switchProfile(MainActivity.this,id).toString();runOnUiThread(()->{ReminderReceiver.clearNotification(MainActivity.this);TodayWidget.refresh(MainActivity.this);ReminderReceiver.schedule(MainActivity.this);});return result;}
        @JavascriptInterface public String saveProfile(String id,String profile,String plan,boolean create){String result=ProgressStore.saveProfile(MainActivity.this,id,profile,plan,create).toString();runOnUiThread(()->{TodayWidget.refresh(MainActivity.this);ReminderReceiver.schedule(MainActivity.this);});return result;}
        @JavascriptInterface public boolean remindersAllowed(){return ReminderReceiver.allowed(MainActivity.this);}
        @JavascriptInterface public void enableReminders(){runOnUiThread(()->MainActivity.this.enableReminders());}
        @JavascriptInterface public String setReminder(String time){String result=ProgressStore.setReminder(MainActivity.this,time).toString();runOnUiThread(()->{if(time.isEmpty())ReminderReceiver.clearNotification(MainActivity.this);TodayWidget.refresh(MainActivity.this);ReminderReceiver.schedule(MainActivity.this);});return result;}
        @JavascriptInterface public String getWidgetStyle(){return ProgressStore.widgetStyle(MainActivity.this).toString();}
        @JavascriptInterface public void setWidgetStyle(String json){ProgressStore.setWidgetStyle(MainActivity.this,json);runOnUiThread(()->TodayWidget.refresh(MainActivity.this));}
        @JavascriptInterface public String healthSteps(){return HealthSteps.state(MainActivity.this);}
        @JavascriptInterface public void connectHealth(){runOnUiThread(()->MainActivity.this.connectHealth());}
        @JavascriptInterface public void disconnectHealth(){runOnUiThread(()->{HealthSteps.disconnect(MainActivity.this);refreshHealth();});}
        @JavascriptInterface public void refreshHealth(){runOnUiThread(()->MainActivity.this.refreshHealth());}
        @JavascriptInterface public void checkUpdate() { runOnUiThread(()->MainActivity.this.checkUpdate(true)); }
    }
}
