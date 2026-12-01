package com.marketpoas.app;

import android.app.Activity;
import android.net.Uri;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.widget.ProgressBar;
import android.view.View;

public class AppWebChromeClient extends WebChromeClient {
    private Activity activity;
    private ProgressBar progressBar;
    public ValueCallback<Uri[]> filePathCallback;

    public AppWebChromeClient(Activity activity, ProgressBar progressBar) {
        this.activity = activity;
        this.progressBar = progressBar;
    }

    @Override
    public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
        // Pedir permiso de ubicacion en runtime (Android 6+)
        if (activity instanceof MainActivity) {
            ((MainActivity) activity).requestGeolocationPermission(origin, callback);
        } else {
            callback.invoke(origin, true, false);
        }
    }

    @Override
    public void onPermissionRequest(final PermissionRequest request) {
        // Solo CAMERA y MICROPHONE vienen aqui. Para CAMERA, pedir en runtime.
        String[] resources = request.getResources();
        boolean onlyCamera = resources.length == 1 && PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resources[0]);
        if (activity instanceof MainActivity && onlyCamera) {
            ((MainActivity) activity).requestCameraPermission(request);
        } else {
            // Otros permisos: conceder directamente (solo a la web app local)
            activity.runOnUiThread(() -> request.grant(resources));
        }
    }

    @Override
    public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback, FileChooserParams params) {
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
        }
        // Construimos acceptType desde params
        String[] types = params.getAcceptTypes();
        String acceptType = (types != null && types.length > 0) ? types[0] : "image/*";
        boolean multiple = params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE;

        if (activity instanceof MainActivity) {
            ((MainActivity) activity).openFileChooser(callback, acceptType, multiple);
        } else {
            callback.onReceiveValue(null);
        }
        return true;
    }

    @Override
    public void onProgressChanged(WebView view, int progress) {
        if (progress < 100) {
            progressBar.setVisibility(View.VISIBLE);
            progressBar.setProgress(progress);
        } else {
            progressBar.setVisibility(View.GONE);
        }
    }
}
