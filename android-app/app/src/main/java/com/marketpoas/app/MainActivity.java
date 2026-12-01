package com.marketpoas.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.view.View;
import android.os.Environment;
import java.io.File;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import android.content.Context;

public class MainActivity extends Activity {
    private WebView webView;
    private ProgressBar progressBar;
    private AppWebChromeClient chromeClient;
    private static final String APP_URL = "https://marketpoas.vercel.app";

    // Para permisos en runtime
    private static final int RC_CAMERA_PERM    = 0x10;
    private static final int RC_LOCATION_PERM  = 0x11;
    private PermissionRequest pendingPermissionRequest;
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;

    // ParaFileChooser (subida de fotos en publicar/KYC)
    private static final int RC_FILE_CHOOSER = 100;
    private static final int RC_FILE_CHOOSER_LEGACY = 101;
    private Uri cameraImageUri; // imagen temporal capturada por camara

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 8));
        progressBar.setMax(100);
        progressBar.setVisibility(View.GONE);
        layout.addView(progressBar);

        webView = new WebView(this);
        webView.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));
        layout.addView(webView);
        setContentView(layout);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setGeolocationEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        // NO permitir mixed content en produccion (todo HTTPS)
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setUserAgentString(settings.getUserAgentString() + " MarketPoasApp/1.0 (Android)");

        chromeClient = new AppWebChromeClient(this, progressBar);
        webView.setWebChromeClient(chromeClient);
        webView.setWebViewClient(new AppWebViewClient());

        // Permitir back dentro de la WebView
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);

        if (savedInstanceState == null) {
            // Si la app se abre desde un deep link ?listing=ID, usa esa URL
            Uri deepLink = getIntentDeepLinkUrl(getIntent());
            String url = (deepLink != null) ? deepLink.toString() : APP_URL;
            webView.loadUrl(url);
        }
    }

    /** Extrae la URL completa si el Intent abrio la app via deep link https://marketpoas.vercel.app/... */
    private Uri getIntentDeepLinkUrl(Intent intent) {
        if (intent == null || intent.getAction() == null) return null;
        if (!Intent.ACTION_VIEW.equals(intent.getAction())) return null;
        Uri data = intent.getData();
        if (data == null) return null;
        if (!"https".equals(data.getScheme())) return null;
        if (!"marketpoas.vercel.app".equals(data.getHost())) return null;
        return data;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // Si llega un deep link mientras la app ya esta abierta, cargarlo
        Uri deepLink = getIntentDeepLinkUrl(intent);
        if (deepLink != null && webView != null) {
            webView.loadUrl(deepLink.toString());
        }
        setIntent(intent);
    }

    // ---- File chooser: subida de fotos en publicar anuncio y KYC ----
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if ((requestCode == RC_FILE_CHOOSER || requestCode == RC_FILE_CHOOSER_LEGACY)
                && chromeClient.filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK) {
                if (data != null && data.getData() != null) {
                    // Galleria: el usuario eligio una imagen
                    results = new Uri[]{data.getData()};
                } else if (cameraImageUri != null) {
                    // Camara: la imagen temporal capturada
                    results = new Uri[]{cameraImageUri};
                }
            }
            chromeClient.filePathCallback.onReceiveValue(results);
            chromeClient.filePathCallback = null;
            cameraImageUri = null;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    // ---- Permisos en runtime ----
    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == RC_CAMERA_PERM) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (pendingPermissionRequest != null) {
                if (granted) {
                    pendingPermissionRequest.grant(pendingPermissionRequest.getResources());
                } else {
                    pendingPermissionRequest.deny();
                }
                pendingPermissionRequest = null;
            }
        } else if (requestCode == RC_LOCATION_PERM) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (pendingGeoCallback != null) {
                pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
                pendingGeoCallback = null;
                pendingGeoOrigin = null;
            }
        }
    }

    // Helper para que AppWebChromeClient solicite permisos
    public void requestCameraPermission(PermissionRequest request) {
        pendingPermissionRequest = request;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            requestPermissions(new String[]{Manifest.permission.CAMERA}, RC_CAMERA_PERM);
        } else {
            request.grant(request.getResources());
        }
    }

    public void requestGeolocationPermission(String origin, GeolocationPermissions.Callback callback) {
        pendingGeoOrigin = origin;
        pendingGeoCallback = callback;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            requestPermissions(new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
            }, RC_LOCATION_PERM);
        } else {
            callback.invoke(origin, true, false);
        }
    }

    // Helper para que AppWebChromeClient abra el file chooser (camara + galeria)
    public void openFileChooser(android.webkit.ValueCallback<Uri[]> filePathCallback, String acceptType, boolean allowMultiple) {
        chromeClient.filePathCallback = filePathCallback;
        Intent galleryIntent = new Intent(Intent.ACTION_GET_CONTENT);
        galleryIntent.setType(acceptType != null && !acceptType.isEmpty() ? acceptType : "image/*");
        galleryIntent.addCategory(Intent.CATEGORY_OPENABLE);
        if (allowMultiple) {
            galleryIntent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        }

        Intent cameraIntent = null;
        // Solo ofrecer camara si acceptType incluye image/* o no se especifica
        boolean offerCamera = (acceptType == null || acceptType.contains("image") || acceptType.isEmpty());
        if (offerCamera) {
            try {
                Intent takePhoto = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                cameraImageUri = createTempImageUri();
                if (cameraImageUri != null) {
                    takePhoto.putExtra(MediaStore.EXTRA_OUTPUT, cameraImageUri);
                    takePhoto.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    cameraIntent = takePhoto;
                }
            } catch (Exception ignored) { /* sin almacenamiento, omitir camara */ }
        }

        Intent chooser;
        if (cameraIntent != null) {
            chooser = Intent.createChooser(galleryIntent, "Elegir foto");
            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cameraIntent});
        } else {
            chooser = Intent.createChooser(galleryIntent, "Elegir foto");
        }
        try {
            startActivityForResult(chooser, RC_FILE_CHOOSER);
        } catch (Exception e) {
            chromeClient.filePathCallback = null;
        }
    }

    private Uri createTempImageUri() throws IOException {
        File dir = new File(getCacheDir(), "captures");
        if (!dir.exists()) dir.mkdirs();
        String name = "img_" + new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date()) + ".jpg";
        File file = new File(dir, name);
        return Uri.fromFile(file);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onRestoreInstanceState(Bundle savedInstanceState) {
        super.onRestoreInstanceState(savedInstanceState);
        if (webView != null) webView.restoreState(savedInstanceState);
    }
}
