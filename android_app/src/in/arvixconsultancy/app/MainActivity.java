package in.arvixconsultancy.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final int FILE_CHOOSER_CODE = 1001;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    private static final Map<String, String> SCREEN_ALIASES = new HashMap<>();
    static {
        SCREEN_ALIASES.put("dashboardpage.html", "dashboard_page");
        SCREEN_ALIASES.put("dashboardmobile.html", "dashboard_mobile");
        SCREEN_ALIASES.put("exploreservicespage.html", "explore_services");
        SCREEN_ALIASES.put("exploreservicesmobile.html", "explore_services_mobile");
        SCREEN_ALIASES.put("graphicdesigndetail.html", "graphic_design_service_detail");
        SCREEN_ALIASES.put("graphicdesigndetailmobile.html", "graphic_design_detail_mobile");
        SCREEN_ALIASES.put("itrgstreturndetail.html", "itr_gst_return_service_detail");
        SCREEN_ALIASES.put("itrgstreturndetailmobile.html", "itr_gst_return_detail_mobile");
        SCREEN_ALIASES.put("accountingtaxdetail.html", "itr_gst_return_service_detail");
        SCREEN_ALIASES.put("accountingtaxdetailmobile.html", "itr_gst_return_detail_mobile");
        SCREEN_ALIASES.put("materialtradingdetail.html", "material_trading_service_detail");
        SCREEN_ALIASES.put("materialtradingdetailmobile.html", "material_trading_detail_mobile");
        SCREEN_ALIASES.put("projectengineeringdetail.html", "project_engineering_service_detail");
        SCREEN_ALIASES.put("projectengineeringdetailmobile.html", "project_engineering_detail_mobile");
        SCREEN_ALIASES.put("ordertrackingpage.html", "order_confirmation_tracking");
        SCREEN_ALIASES.put("ordertrackingmobile.html", "order_tracking_mobile");
        SCREEN_ALIASES.put("userportfoliopage.html", "user_portfolio_page");
        SCREEN_ALIASES.put("userportfoliomobile.html", "user_portfolio_mobile");
        SCREEN_ALIASES.put("admin.html", "admin_portal");
        SCREEN_ALIASES.put("joinus.html", "partner_onboarding");
        SCREEN_ALIASES.put("portal.html", "client_portal");
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (APP_HOST.equals(url.getHost())) {
                    return serveLocalAsset(url.getPath());
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (APP_HOST.equals(url.getHost())) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), FILE_CHOOSER_CODE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        webView.loadUrl("https://" + APP_HOST + "/dashboard_mobile/code.html");
    }

    private WebResourceResponse serveLocalAsset(String rawPath) {
        String p = (rawPath == null || rawPath.isEmpty() || "/".equals(rawPath))
                ? "/dashboard_mobile/code.html"
                : rawPath;

        if ("/screens".equals(p)) p = "/index.html";
        else if ("/admin".equals(p)) p = "/admin_portal/code.html";
        else if ("/join-us".equals(p)) p = "/partner_onboarding/code.html";
        else if ("/portal".equals(p)) p = "/client_portal/code.html";
        else if (p.startsWith("/service-detail/")) p = "/service_detail_dynamic/code.html";
        else if (p.startsWith("/service-detail-mobile/")) p = "/service_detail_mobile_dynamic/code.html";
        else {
            String[] parts = p.split("/");
            if (parts.length > 0) {
                String tail = parts[parts.length - 1].toLowerCase();
                String mapped = SCREEN_ALIASES.get(tail);
                if (mapped != null) {
                    p = "/" + mapped + "/code.html";
                }
            }
        }

        String assetPath = "www" + p;
        try {
            InputStream stream = getAssets().open(assetPath);
            String mime = detectMime(assetPath);
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-store");
            return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, stream);
        } catch (Exception e) {
            byte[] notFound = "Not found".getBytes(StandardCharsets.UTF_8);
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, new ByteArrayInputStream(notFound));
        }
    }

    private String detectMime(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js")) return "text/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".webmanifest")) return "application/manifest+json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        return "application/octet-stream";
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_CODE && filePathCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
