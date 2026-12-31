package dev.signify.app;

import android.content.Intent;
import android.net.Uri;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final String APP_ORIGIN = "https://signify.ksoh0907.workers.dev";
    private static final String APP_HOST = "signify.ksoh0907.workers.dev";
    private static final String APP_SCHEME = "dev.signify.app";
    private static final String AUTH_HOST = "auth-callback";

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthIntent(intent);
    }

    private void handleAuthIntent(Intent intent) {
        if (intent == null || bridge == null) {
            return;
        }
        Uri data = intent.getData();
        if (data == null) {
            return;
        }

        String scheme = data.getScheme();
        String host = data.getHost();
        String encodedQuery = data.getEncodedQuery();
        String encodedFragment = data.getEncodedFragment();
        boolean hasAuthPayload =
            (encodedQuery != null && !encodedQuery.isEmpty()) ||
            (encodedFragment != null && !encodedFragment.isEmpty());

        String targetPath = null;
        if (APP_SCHEME.equalsIgnoreCase(scheme) && AUTH_HOST.equalsIgnoreCase(host)) {
            targetPath = "/";
        } else if ("https".equalsIgnoreCase(scheme) && APP_HOST.equalsIgnoreCase(host)) {
            String path = data.getEncodedPath();
            if (path != null && path.startsWith("/downloads/")) {
                return;
            }
            if (!hasAuthPayload) {
                return;
            }
            targetPath = (path == null || path.isEmpty()) ? "/" : (path.startsWith("/") ? path : "/" + path);
        }

        if (targetPath == null) {
            return;
        }

        // If an Android browser handed off implicit-grant tokens in query params (to avoid double '#'),
        // move them into the URL fragment where supabase-js detectSessionInUrl expects them.
        if (
            (encodedFragment == null || encodedFragment.isEmpty()) &&
            encodedQuery != null &&
            encodedQuery.contains("access_token=")
        ) {
            encodedFragment = encodedQuery;
            encodedQuery = null;
        }

        StringBuilder target = new StringBuilder();
        target.append(APP_ORIGIN).append(targetPath).append('?');
        if (encodedQuery != null && !encodedQuery.isEmpty()) {
            target.append(encodedQuery).append('&');
        }
        // Cache-bust query forces WebView to reload rather than do a hash-only jump,
        // ensuring Supabase detectSessionInUrl parses tokens reliably on warm resume.
        target.append("auth_cb=").append(System.currentTimeMillis());
        if (encodedFragment != null && !encodedFragment.isEmpty()) {
            target.append('#').append(encodedFragment);
        }

        final String finalUrl = target.toString();
        intent.setData(null);
        setIntent(intent);

        WebView webView = bridge.getWebView();
        if (webView != null) {
            webView.post(() -> webView.loadUrl(finalUrl));
        }
    }
}
