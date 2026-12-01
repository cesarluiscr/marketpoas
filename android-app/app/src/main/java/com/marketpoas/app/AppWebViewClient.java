package com.marketpoas.app;

import android.content.Intent;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.content.Context;

public class AppWebViewClient extends WebViewClient {
    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri url = request.getUrl();
        String scheme = url.getScheme();
        String host = url.getHost();

        // Enlaces dentro del dominio de la app: cargar dentro del WebView
        if ("https".equals(scheme) && "marketpoas.vercel.app".equals(host)) {
            return false; // dejar que el WebView lo cargue
        }

        // Esquemas externos (tel, mailto, whatsapp, sms, intent): abrir en app externa
        if (scheme != null && (scheme.equals("tel") || scheme.equals("mailto")
                || scheme.equals("sms") || scheme.equals("whatsapp")
                || scheme.equals("intent") || scheme.equals("geo"))) {
            try {
                Context ctx = view.getContext();
                Intent i = new Intent(Intent.ACTION_VIEW, url);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) {}
            return true;
        }

        // Otros https (enlaces externos): abrir en navegador externo
        if ("https".equals(scheme) || "http".equals(scheme)) {
            try {
                Context ctx = view.getContext();
                Intent i = new Intent(Intent.ACTION_VIEW, url);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) {}
            return true;
        }

        return false;
    }
}
