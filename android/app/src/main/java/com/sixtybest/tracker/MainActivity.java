package com.sixtybest.tracker;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

public class MainActivity extends Activity {
    private WebView web;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFFF2F0EF);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setAllowFileAccessFromFileURLs(false);
        web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !request.getUrl().toString().startsWith("file:///android_asset/");
            }
        });
        web.addJavascriptInterface(new TrackerBridge(), "AndroidTracker");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }
    @Override protected void onResume() {
        super.onResume();
        TodayWidget.refresh(this);
        if (web != null) { web.onResume(); web.evaluateJavascript("if(typeof syncDay==='function')syncDay()",null); }
    }
    @Override protected void onPause() { if(web != null) web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { if(web != null){web.removeJavascriptInterface("AndroidTracker");web.destroy();}super.onDestroy(); }
    public final class TrackerBridge {
        @JavascriptInterface public String getState() { return ProgressStore.load(MainActivity.this).toString(); }
        @JavascriptInterface public String setTask(String date,int day,int index,boolean value) {
            String result=ProgressStore.setTask(MainActivity.this,date,day,index,value).toString();
            runOnUiThread(()->TodayWidget.refresh(MainActivity.this));
            return result;
        }
    }
}
