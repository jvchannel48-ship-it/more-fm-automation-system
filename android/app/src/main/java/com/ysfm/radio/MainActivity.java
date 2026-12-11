package com.ysfm.radio;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.view.KeyEvent;

public class MainActivity extends Activity {
    private WebView webView;
    private static final String HOME = "https://more-fm-automation-system-rn2g-five.vercel.app/";
    private static final String OFFLINE_HTML =
        "<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'>" +
        "<meta name='theme-color' content='#071a3c'><style>body{margin:0;background:#071a3c;color:#fff;font:16px Arial;display:grid;min-height:100vh;place-items:center;text-align:center}" +
        "main{padding:28px;max-width:340px}h2{color:#f4d58a}p{color:#d8deeb;line-height:1.5}button{border:0;border-radius:14px;padding:14px 24px;background:#d6ad63;color:#071a3c;font-weight:bold}</style></head>" +
        "<body><main><h2>YS FM 107.1</h2><p>You are offline. Previously cached pages may still be available. Connect to the internet to refresh live radio, search and video streams.</p>" +
        "<button onclick='location.href="" + HOME + ""'>Try again</button></main></body></html>";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadsImagesAutomatically(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setSaveFormData(true);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    view.loadDataWithBaseURL(HOME, OFFLINE_HTML, "text/html", "UTF-8", null);
                }
            }
        });

        if (savedInstanceState == null) {
            webView.loadUrl(HOME);
        } else {
            if (webView.restoreState(savedInstanceState) == null) webView.loadUrl(HOME);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
        }
        super.onDestroy();
    }
}
