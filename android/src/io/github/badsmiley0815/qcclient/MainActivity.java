/* QC-Client – Android-Hülle · https://github.com/BadSmiley0815/QC-Client
   Copyright (C) 2026 BadSmiley0815 · SPDX-License-Identifier: GPL-3.0-or-later

   Zeigt qc.html in einem WebView. Die Seite liegt in der App (assets/qc.html) und wird unter der
   Herkunft des HomeServers ausgeliefert (https://<HS>/qc-app/qc.html, per shouldInterceptRequest):
   Alle Abrufe an den HS sind damit „gleiche Herkunft“, CORS spielt keine Rolle.
   Das (meist selbst erstellte) Zertifikat des HS bestätigt man einmal; die App merkt sich den
   SHA-256-Fingerabdruck und lässt danach nur genau dieses Zertifikat zu.

   a2 – Fernzugriff über den Gira S1 (Gira Remote Access API): Sind Fernzugriffs-ID und Authentifizierungsschlüssel
   eingetragen und ist der HomeServer im Netz nicht erreichbar, wird die Seite unter
   https://<IP mit Bindestrichen>-u<Port>-<ID>.httpaccess.net/qc-app/qc.html?sdaAKey=<Schlüssel> ausgeliefert.
   qc.html erkennt das an der Adresse und hängt den Schlüssel an jeden Abruf. Der Schlüssel liegt nur im privaten
   Speicher der App (von Sicherung und Geräteumzug ausgenommen) und wird nie angezeigt oder protokolliert.

   a3 – Der Fernzugriff hat eine eigene Seite (askRemote): Schritt 2 der Einrichtung, überspringbar, und später über
   „Fernzugriff über Gira S1 …“ auf der Willkommen-Seite und im System-Blatt von qc.html. qc.html ruft dazu
   /qc-app/fernzugriff auf, die Hülle fängt das ab. Erkannt wird die Hülle am User-Agent „QC-Client-Android/3“ –
   die Zahl dort bei neuen Fähigkeiten der Hülle erhöhen.
   Der Weg wird auch im laufenden Betrieb neu geprüft (recheck): wenn die App wieder nach vorn kommt und wenn Android
   einen Netzwechsel meldet. Lokal hat Vorrang; antwortet der HomeServer im Netz zweimal nicht, geht es über den S1. */
package io.github.badsmiley0815.qcclient;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.Dialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.net.http.SslCertificate;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.CompoundButton;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.SecureRandom;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

public class MainActivity extends Activity {
    static final String ACTION_SETUP = "io.github.badsmiley0815.qcclient.SETUP";
    static final String APP_PATH = "/qc-app/qc.html", RA_PATH = "/qc-app/fernzugriff", OLD_PATH = "/qc-app/fernzugriff-alt", STORE_PATH = "/qc-app/store";
    static final String K_ADDR = "addr", K_PIN = "pin.", K_RA_ID = "ra.id", K_RA_KEY = "ra.key";
    static final int BG = 0xFF141716, INK = 0xFFE9ECE9, MUTED = 0xFF9AA29D, ACC = 0xFF8AB800, ACC_INK = 0xFF131A00, ERR = 0xFFFF6B5B;
    static final int PROBE = 1, APP = 2;
    static final String DEMO_HOST = "demo.invalid";   // wird nie aufgelöst: Die Hülle liefert die Seite, die Demo beantwortet ihre Abrufe selbst

    SharedPreferences prefs;
    WebView web;
    LinearLayout overlay;
    TextView msg;
    Button bRetry, bAnyway, bAddr, bRemote;
    Dialog raDialog;             // Seite „Fernzugriff“, solange sie offen ist

    volatile String lanHost;     // der HomeServer im eigenen Netz (bleibt, auch wenn host auf den Fernzugriff zeigt)
    boolean checking, resumed, switching;
    /* dual: Die Seite bleibt unter der Adresse des HomeServers geladen und wechselt selbst zwischen direkt und Fernzugriff
       (qc.html ab 0.9.73) – kein Neuladen beim Netzwechsel. forceOld: Die Seite hat gemeldet, dass das über den Fernzugriff
       nicht geht; bis zum Ende der App gilt wieder das alte Verfahren (Seite über den Fernzugriff laden). */
    boolean dual, forceOld;
    final Handler ui = new Handler(Looper.getMainLooper());
    final Runnable recheckLater = new Runnable() { public void run() { if (web != null && !isFinishing()) web.evaluateJavascript("window.qcResume&&window.qcResume()", null); recheck(); } };   // a12: Netzwechsel immer melden, auch ohne Fernzugriff
    ConnectivityManager.NetworkCallback netCb;
    volatile String host;        // nur der Name bzw. die IP
    volatile String authority;   // host[:port]
    volatile String startUrl;
    volatile boolean bundled;    // true: Seite aus der App, false: Seite vom HomeServer
    volatile boolean remote;     // true: über den Gira S1 (httpaccess.net)
    volatile boolean demo;       // a11: Demo ohne HomeServer (qc.html?demo=1 unter der erfundenen Herkunft DEMO_HOST)
    String pagePath;             // Pfad (und Abfrage) der Seite
    int port;                    // Port des HomeServers, -1 = Vorgabe (443)
    int startNo;                 // zählt die Starts: verspätete Antworten der Erreichbarkeitsprüfung verwerfen
    int phase;
    String probeError;
    boolean sslDenied;

    /* Zertifikatsfehler, die auf die Antwort im Dialog warten */
    final List<SslErrorHandler> sslWait = new ArrayList<SslErrorHandler>();
    final List<String> sslWaitFp = new ArrayList<String>();
    boolean sslDialog;

    GeolocationPermissions.Callback geoCb;
    String geoOrigin;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        prefs = getSharedPreferences("qc", MODE_PRIVATE);
        buildUi();
        if (ACTION_SETUP.equals(getIntent().getAction())) askAddress(); else start();
        // a10: Ab Ziel-API 36 ruft Android onBackPressed nicht mehr von sich aus auf; die Zurück-Geste kommt über diesen Weg.
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, new android.window.OnBackInvokedCallback() { @Override public void onBackInvoked() { onBackPressed(); } });
        try {   // Netzwechsel (WLAN verlassen, WLAN wieder da): Weg neu prüfen
            netCb = new ConnectivityManager.NetworkCallback() {
                @Override public void onAvailable(Network n) { ui.removeCallbacks(recheckLater); ui.postDelayed(recheckLater, 1200); }
                @Override public void onLost(Network n) { ui.removeCallbacks(recheckLater); ui.postDelayed(recheckLater, 1200); }
            };
            ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE)).registerDefaultNetworkCallback(netCb);
        } catch (Exception e) { netCb = null; }
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (ACTION_SETUP.equals(i.getAction())) askAddress();
    }

    @Override protected void onResume() { super.onResume(); web.onResume();
        // a12: Rueckkehr aus dem Hintergrund immer melden (auch ohne Fernzugriff); qc.html prueft dann die Verbindung und verbindet bei Bedarf sofort neu.
        if (resumed) { web.evaluateJavascript("window.qcResume&&window.qcResume()", null); recheck(); }
        resumed = true; }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() {
        ui.removeCallbacks(recheckLater);
        if (netCb != null) try { ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE)).unregisterNetworkCallback(netCb); } catch (Exception e) { /* war nicht angemeldet */ }
        closePage(); web.destroy(); super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (pageBox != null) { if (pageWeb.canGoBack()) pageWeb.goBack(); else closePage(); return; }
        if (overlay.getVisibility() == View.VISIBLE) { moveTaskToBack(true); return; }
        /* a12: Erst die Seite fragen. window.qcBack() (in qc.html) geht einen Schritt zurueck und liefert true;
           auf der obersten Ebene liefert es false, dann geht die App wie bisher in den Hintergrund.
           Fehlt qcBack (aeltere qc.html), bleibt das Verhalten wie bisher. */
        web.evaluateJavascript("(function(){try{return !!(window.qcBack&&window.qcBack())}catch(e){return false}})()",
            new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String v) {
                if ("true".equals(v) || isFinishing()) return;
                if (web.canGoBack()) web.goBack(); else moveTaskToBack(true);
            } });
    }

    /* ---------------- Oberfläche ---------------- */
    /* a10: Ab Ziel-API 35 zeichnet Android die App bis unter Statusleiste, Navigationsleiste und Kamera-Aussparung.
       Die äußerste Ansicht hält diese Ränder (und die Bildschirmtastatur) selbst frei; dahinter liegt die Hintergrundfarbe. */
    void fit(View v) {
        v.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public android.view.WindowInsets onApplyWindowInsets(View x, android.view.WindowInsets in) {
                if (Build.VERSION.SDK_INT >= 30) {
                    android.graphics.Insets i = in.getInsets(android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
                    x.setPadding(i.left, i.top, i.right, i.bottom);
                    return android.view.WindowInsets.CONSUMED;
                }
                x.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
                return in.consumeSystemWindowInsets();
            }
        });
        v.requestApplyInsets();
    }

    int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    Button button(String text, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(text); b.setAllCaps(false); b.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(240), ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        overlay.addView(b, lp);
        return b;
    }

    /* a9: Seiten, die das Einbetten verbieten (X-Frame-Options, z. B. Home Assistant), zeigt die App als eigene Seite über der Visu.
       Die Seite läuft in einem eigenen WebView ohne die Brücke QCShell; „zurück“ oder die Zurück-Taste schließt sie. */
    FrameLayout pageBox; WebView pageWeb;
    void openPage(String url) {
        closePage();
        pageBox = new FrameLayout(this); pageBox.setBackgroundColor(BG); pageBox.setClickable(true);
        LinearLayout col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL);
        LinearLayout bar = new LinearLayout(this); bar.setOrientation(LinearLayout.HORIZONTAL); bar.setGravity(Gravity.CENTER_VERTICAL);
        Button back = new Button(this); back.setText("\u2039 zur\u00fcck"); back.setAllCaps(false);
        back.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { closePage(); } });
        bar.addView(back, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        final TextView title = new TextView(this); title.setTextColor(INK); title.setTextSize(15); title.setSingleLine(true); title.setPadding(dp(10), 0, dp(10), 0);
        title.setText(Uri.parse(url).getHost());
        bar.addView(title, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        col.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        pageWeb = new WebView(this);
        WebSettings s = pageWeb.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportMultipleWindows(false);
        pageWeb.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { String sc = r.getUrl().getScheme(); return !("https".equals(sc) || "http".equals(sc)); }
        });
        pageWeb.setWebChromeClient(new WebChromeClient() {
            @Override public void onReceivedTitle(WebView v, String t) { if (t != null && t.length() > 0) title.setText(t); }
        });
        col.addView(pageWeb, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        pageBox.addView(col, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ((ViewGroup) web.getParent()).addView(pageBox, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        pageWeb.loadUrl(url);
    }
    void closePage() {
        if (pageBox == null) return;
        ((ViewGroup) pageBox.getParent()).removeView(pageBox); pageWeb.destroy(); pageBox = null; pageWeb = null;
    }

    /* a9: Verbindungs-Anzeige – die vier Felder des App-Symbols pulsieren reihum (qc.html zeigt ab 0.9.83 dasselbe Bild weiter,
       bis die Visu steht; so sieht man beim Start weder Adresse noch Anmeldedaten). */
    Squares sq;
    class Squares extends View {
        final android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        final android.graphics.RectF r = new android.graphics.RectF();
        Squares() { super(MainActivity.this); }
        @Override protected void onDraw(android.graphics.Canvas c) {
            float s = dp(42), g = dp(8), rad = dp(9); long t = android.os.SystemClock.uptimeMillis();
            int[] order = { 0, 1, 3, 2 };                      // reihum: oben links, oben rechts, unten rechts, unten links
            for (int i = 0; i < 4; i++) {
                float ph = ((t % 1600) / 1600f - order[i] * 0.125f + 1f) % 1f;
                float k = ph < 0.2f ? ph / 0.2f : ph < 0.6f ? 1f - (ph - 0.2f) / 0.4f : 0f;
                float sc = 0.86f + 0.14f * k, cx = (i % 2) * (s + g) + s / 2, cy = (i / 2) * (s + g) + s / 2, h = s * sc / 2;
                p.setColor(i == 0 ? 0xFFE8862F : 0xFFE9EBE8); p.setAlpha(Math.round(255 * (0.35f + 0.65f * k)));
                r.set(cx - h, cy - h, cx + h, cy + h); c.drawRoundRect(r, rad * sc, rad * sc, p);
            }
            if (getVisibility() == VISIBLE && overlay.getVisibility() == VISIBLE) postInvalidateOnAnimation();
        }
    }

    void buildUi() {
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        fit(root);

        web = new WebView(this);
        web.setBackgroundColor(BG);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        overlay = new LinearLayout(this);
        overlay.setOrientation(LinearLayout.VERTICAL);
        overlay.setGravity(Gravity.CENTER);
        overlay.setBackgroundColor(BG);
        overlay.setPadding(dp(24), dp(24), dp(24), dp(24));
        overlay.setClickable(true);
        sq = new Squares();
        LinearLayout.LayoutParams sqp = new LinearLayout.LayoutParams(dp(92), dp(92)); sqp.bottomMargin = dp(26);
        overlay.addView(sq, sqp);
        msg = new TextView(this);
        msg.setTextColor(INK); msg.setTextSize(16); msg.setGravity(Gravity.CENTER);
        overlay.addView(msg, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        bRetry = button("Erneut versuchen", new View.OnClickListener() { public void onClick(View v) { start(); } });
        bAnyway = button("Trotzdem öffnen", new View.OnClickListener() { public void onClick(View v) { openApp(); } });
        bAddr = button("Adresse ändern", new View.OnClickListener() { public void onClick(View v) { askAddress(); } });
        bRemote = button("Fernzugriff über Gira S1 …", new View.OnClickListener() { public void onClick(View v) { askRemote(false); } });
        root.addView(overlay, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                 // localStorage: Anmeldung, Ansicht, Zwischenspeicher
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);   // Kamerabilder per http
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportMultipleWindows(false);           // target=_blank läuft über shouldOverrideUrlLoading
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " QC-Client-Android/11");   // 9: QCShell.openPage, qcFrameBlocked · 3: Seite „Fernzugriff“, 4: Diagnose QCShell.wsProbe, 5: gemeinsamer Speicher /qc-app/store, 8: beide Wege in einer Seite (qcNet)
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web.addJavascriptInterface(new Bridge(), "QCShell");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
    }

    void showOverlay(String text, boolean buttons, boolean anyway) {
        msg.setText(text); msg.setTextColor(buttons ? INK : MUTED);
        sq.setVisibility(buttons ? View.GONE : View.VISIBLE); sq.invalidate();   // a9: beim Verbinden pulsieren die vier Felder
        bRetry.setVisibility(buttons ? View.VISIBLE : View.GONE);
        bAddr.setVisibility(buttons ? View.VISIBLE : View.GONE);
        bRemote.setVisibility(buttons ? View.VISIBLE : View.GONE);
        bAnyway.setVisibility(buttons && anyway ? View.VISIBLE : View.GONE);
        overlay.setVisibility(View.VISIBLE);
    }

    /* ---------------- Adresse ---------------- */
    /* „192.168.1.10“ oder „hs.example:8443“ -> Seite aus der App;
       „https://<HS>/opt/hs-client/qc.html“ -> Seite vom HomeServer. Immer https. */
    boolean parse(String addr) {
        String a = addr == null ? "" : addr.trim();
        if (a.isEmpty()) return false;
        if (!a.contains("://")) a = "https://" + a;
        Uri u = Uri.parse(a);
        String h = u.getHost(), au = u.getEncodedAuthority();
        if (h == null || h.isEmpty() || au == null || au.contains("@")) return false;
        String path = u.getEncodedPath();
        host = h; lanHost = h; authority = au; port = u.getPort(); remote = false; demo = false;
        bundled = path == null || path.isEmpty() || path.equals("/");
        pagePath = bundled ? APP_PATH : path + (u.getEncodedQuery() != null ? "?" + u.getEncodedQuery() : "");
        startUrl = "https://" + au + pagePath;
        return true;
    }

    void askAddress() {
        final EditText in = new EditText(this);
        in.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        in.setHint("z. B. 192.168.1.10");
        in.setText(prefs.getString(K_ADDR, ""));
        in.setSingleLine(true);
        FrameLayout box = new FrameLayout(this);
        box.setPadding(dp(20), dp(4), dp(20), 0);
        box.addView(in);
        new AlertDialog.Builder(this)
            .setTitle("Schritt 1 von 2 · Adresse des HomeServers")
            .setMessage("IP-Adresse oder Name genügt – der QC-Client steckt in der App.\n\n"
                + "Wer die Seite lieber vom HomeServer lädt, gibt die ganze Adresse an, "
                + "z. B. https://…/opt/hs-client/qc.html.")
            .setView(box)
            .setCancelable(false)
            .setPositiveButton("Weiter", (d, w) -> {
                String a = in.getText().toString().trim();
                if (!parse(a)) { askAddress(); return; }
                prefs.edit().putString(K_ADDR, a).apply();
                askRemote(true);
            })
            .setNegativeButton("Abbrechen", (d, w) -> {
                if (prefs.getString(K_ADDR, null) == null && !demo) finish();   // in der Demo bleibt die Demo offen
            })
            .setNeutralButton("Demo ansehen", (d, w) -> startDemo())
            .show();
    }

    /* a11: Demo ohne HomeServer. qc.html (ab 0.9.88) zeigt mit ?demo=1 eine erfundene Visualisierung und ruft dabei nichts
       im Netz ab; die Hülle liefert nur die Seite aus. Gespeichert wird nichts, die eingerichtete Adresse bleibt. */
    void startDemo() {
        ++startNo;
        demo = true; remote = false; dual = false; bundled = true; lanHost = null; port = -1;
        host = DEMO_HOST; authority = DEMO_HOST; pagePath = APP_PATH;
        startUrl = "https://" + DEMO_HOST + APP_PATH + "?demo=1";
        showOverlay("Lade die Demo …", false, false);
        probeError = null; sslDenied = false; phase = APP;
        web.loadUrl(startUrl);
    }

    /* „Demo beenden“ in qc.html lädt die Seite ohne ?demo=1: zurück zur Einrichtung bzw. zum eingerichteten HomeServer. */
    boolean demoExit(Uri u) {
        return demo && sameHost(u) && APP_PATH.equals(u.getPath()) && !"1".equals(u.getQueryParameter("demo"));
    }
    void endDemo() { if (!demo) return; demo = false; web.clearHistory(); start(); }

    /* ---------------- Fernzugriff über den Gira S1 ---------------- */
    TextView label(LinearLayout box, String text, float size, int color, int top) {
        TextView t = new TextView(this);
        t.setText(text); t.setTextSize(size); t.setTextColor(color);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(top);
        box.addView(t, lp);
        return t;
    }

    Button wide(LinearLayout box, String text, boolean primary, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(text); b.setAllCaps(false); b.setTextSize(16); b.setOnClickListener(l);
        if (primary) { b.setBackgroundColor(ACC); b.setTextColor(ACC_INK); } else { b.setBackgroundColor(0x00000000); b.setTextColor(INK); }
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52));
        lp.topMargin = dp(primary ? 22 : 6);
        box.addView(b, lp);
        return b;
    }

    /* Eigene Seite: als Schritt 2 der Einrichtung (wizard, überspringbar) und später über „Fernzugriff über Gira S1 …“.
       Der gespeicherte Schlüssel wird nie in das Feld geschrieben – „anzeigen“ gilt nur für das gerade Getippte. */
    void askRemote(final boolean wizard) {
        if (raDialog != null || isFinishing()) return;
        final String oldId = prefs.getString(K_RA_ID, "");
        final boolean hasKey = !prefs.getString(K_RA_KEY, "").isEmpty(), active = hasKey && !oldId.isEmpty();
        final Dialog d = new Dialog(this, android.R.style.Theme_DeviceDefault_NoActionBar);
        raDialog = d;
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(24), dp(28), dp(24), dp(24));
        if (wizard) label(box, "Schritt 2 von 2", 13, MUTED, 0);
        label(box, "Fernzugriff über Gira S1", 24, INK, 4);
        label(box, "Damit erreicht die App den HomeServer auch von unterwegs. Zu Hause verbindet sie weiter direkt; "
            + "antwortet der HomeServer im Netz nicht, geht sie über den Gira S1.", 15, MUTED, 10);
        label(box, active ? "Der Fernzugriff ist eingerichtet." : "Der Fernzugriff ist nicht eingerichtet.", 15, active ? ACC : MUTED, 14);

        label(box, "Fernzugriffs-ID", 13, MUTED, 20);
        final EditText id = new EditText(this);
        id.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS);
        id.setHint("z. B. GI-0123456 oder IS-…"); id.setSingleLine(true); id.setTextColor(INK); id.setHintTextColor(0xFF6B736E);
        id.setText(oldId);
        box.addView(id, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        label(box, "Authentifizierungsschlüssel", 13, MUTED, 14);
        final EditText key = new EditText(this);
        final int hidden = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS;
        final int shown = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS;
        key.setInputType(hidden); key.setTypeface(android.graphics.Typeface.DEFAULT); key.setSingleLine(true); key.setTextColor(INK); key.setHintTextColor(0xFF6B736E);
        key.setHint(hasKey ? "gespeichert – leer lassen, um ihn zu behalten" : "aus dem Gira Geräteportal");
        box.addView(key, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        CheckBox eye = new CheckBox(this);
        eye.setText("Schlüssel beim Tippen anzeigen"); eye.setTextColor(MUTED); eye.setTextSize(14);
        eye.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener() { public void onCheckedChanged(CompoundButton b, boolean on) {
            int pos = key.getSelectionEnd(); key.setInputType(on ? shown : hidden); key.setTypeface(android.graphics.Typeface.DEFAULT); key.setSelection(Math.max(0, Math.min(pos, key.length()))); } });
        box.addView(eye);
        label(box, "Beides steht im Geräteportal beim Gira S1 (oder ise Remote Access) unter „Applikationszugänge“: einen Zugang anlegen "
            + "und über „Bearbeiten“ den Authentifizierungsschlüssel kopieren. Das ist nicht der Aktivierungscode der Gira-App.", 13, MUTED, 8);
        final TextView err = label(box, "", 14, ERR, 10);

        wide(box, wizard ? "Weiter" : "Speichern", true, new View.OnClickListener() { public void onClick(View v) {
            String i = id.getText().toString().trim(), k = key.getText().toString().trim();
            if (i.isEmpty() && k.isEmpty() && wizard) { closeRemote(); start(); return; }
            if (i.replaceAll("[^A-Za-z0-9]", "").isEmpty()) { err.setText("Bitte die Fernzugriffs-ID eintragen."); return; }
            if (k.isEmpty() && !hasKey) { err.setText("Bitte den Authentifizierungsschlüssel eintragen."); return; }
            SharedPreferences.Editor ed = prefs.edit().putString(K_RA_ID, i);
            if (!k.isEmpty()) ed.putString(K_RA_KEY, k);
            ed.apply();
            closeRemote(); start();
        } });
        if (wizard) wide(box, "Überspringen", false, new View.OnClickListener() { public void onClick(View v) { closeRemote(); start(); } });
        if (active) wide(box, "Fernzugriff abschalten", false, new View.OnClickListener() { public void onClick(View v) {
            prefs.edit().remove(K_RA_ID).remove(K_RA_KEY).apply(); closeRemote(); start(); } });
        wide(box, wizard ? "Zurück" : "Abbrechen", false, new View.OnClickListener() { public void onClick(View v) { closeRemote(); if (wizard) askAddress(); } });

        ScrollView sc = new ScrollView(this);
        sc.setBackgroundColor(BG); sc.setFillViewport(true); fit(sc);
        sc.addView(box);
        d.setContentView(sc);
        d.setCancelable(true);
        d.setOnCancelListener(new android.content.DialogInterface.OnCancelListener() { public void onCancel(android.content.DialogInterface x) { raDialog = null; if (wizard) askAddress(); } });
        d.show();
    }

    void closeRemote() { Dialog d = raDialog; raDialog = null; if (d != null) d.dismiss(); }

    /* Diagnose für qc.html (window.QCShell.wsProbe): baut den WebSocket zum HomeServer über den Fernzugriff selbst auf und nennt
       die Antwortzeile – der WebView verrät bei einem gescheiterten WebSocket nur „Code 1006“. Geht ausschließlich an den
       eigenen Fernzugriffs-Host; Adresse, Schlüssel und Anmeldung kommen in der Antwort nicht vor. Nichts wird gespeichert. */
    class Bridge {
        /* a9: qc.html bittet darum, eine Seite, die sich nicht einbetten lässt, als eigene Seite zu zeigen (nur http/https) */
        @JavascriptInterface
        public void openPage(final String url) {
            if (url == null || !url.matches("https?://[\\x21-\\x7e]+")) return;
            runOnUiThread(new Runnable() { public void run() { if (phase == APP && !isFinishing()) MainActivity.this.openPage(url); } });
        }
        @JavascriptInterface
        public String wsProbe(String pq, String variant) {
            if (!remote) return "nur im Fernzugriff";
            if (pq == null || !pq.startsWith("/quad/ws?") || !pq.matches("[\\x21-\\x7e]+")) return "ungültig";
            String h = host, key = prefs.getString(K_RA_KEY, "");
            if ("http".equals(variant)) {
                String id = prefs.getString(K_RA_ID, "").toLowerCase().replaceAll("[^a-z0-9]", "");
                h = lanHost.toLowerCase().replace('.', '-') + "-h-" + id + ".httpaccess.net";
            }
            SSLSocket s = null;
            long t0 = System.currentTimeMillis();
            try {
                s = (SSLSocket) SSLSocketFactory.getDefault().createSocket();
                s.connect(new InetSocketAddress(h, 443), 4000);
                s.setSoTimeout(5000);
                SSLParameters sp = s.getSSLParameters(); sp.setEndpointIdentificationAlgorithm("HTTPS"); s.setSSLParameters(sp);
                s.startHandshake();
                byte[] rnd = new byte[16]; new SecureRandom().nextBytes(rnd);
                String req = "GET " + pq + " HTTP/1.1\r\nHost: " + h + "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: "
                    + android.util.Base64.encodeToString(rnd, android.util.Base64.NO_WRAP) + "\r\nSec-WebSocket-Version: 13\r\n"
                    + ("plain".equals(variant) || "http".equals(variant) ? "" : "Origin: https://" + h + "\r\n")
                    + ("deflate".equals(variant) ? "Sec-WebSocket-Extensions: permessage-deflate; client_max_window_bits\r\n" : "")
                    + "User-Agent: QC-Client-Android\r\n\r\n";
                s.getOutputStream().write(req.getBytes("ISO-8859-1")); s.getOutputStream().flush();
                InputStream in = s.getInputStream();
                StringBuilder sb = new StringBuilder();
                int c;
                while (sb.length() < 3000 && sb.indexOf("\r\n\r\n") < 0 && (c = in.read()) >= 0) sb.append((char) c);
                String head = sb.toString();
                int e = head.indexOf("\r\n");
                String out = (e < 0 ? head : head.substring(0, e)).trim();
                for (String line : head.split("\r\n")) {
                    String l = line.toLowerCase();
                    if (l.startsWith("server:") || l.startsWith("content-type:") || l.startsWith("content-length:") || l.startsWith("sec-websocket-extensions:")) out += " · " + line.trim();
                }
                if (out.contains(" 101")) {                     // angenommen: kommt auch die Begrüßung des HomeServers an?
                    s.setSoTimeout(2500);
                    try { int b = in.read(); out += b < 0 ? " · danach sofort geschlossen" : " · erste Daten kommen an (Rahmen 0x" + Integer.toHexString(b) + ")"; }
                    catch (IOException x) { out += " · danach keine Daten in 2,5 s"; }
                } else if (head.indexOf("\r\n\r\n") >= 0) {     // abgelehnt: Anfang des Antworttexts, ohne Geheimnisse
                    s.setSoTimeout(800);
                    StringBuilder body = new StringBuilder();
                    try { while (body.length() < 160 && (c = in.read()) >= 0) body.append(c >= 32 && c < 127 ? (char) c : ' '); } catch (IOException x) { /* genug */ }
                    String bt = body.toString().trim();
                    if (!bt.isEmpty()) out += " · „" + bt + "“";
                }
                out += " · " + (System.currentTimeMillis() - t0) + " ms";
                if (!key.isEmpty()) out = out.replace(key, "…").replace(Uri.encode(key), "…");
                return out.replaceAll("(sdaAKey|authorization)=[^&\\s\"'<>]+", "$1=…").replace(h, "<Fernzugriff>").replace(host, "<Fernzugriff>");
            } catch (Exception x) {
                return "Fehler: " + x.getClass().getSimpleName() + " nach " + (System.currentTimeMillis() - t0) + " ms";
            } finally {
                if (s != null) try { s.close(); } catch (IOException x) { /* zu */ }
            }
        }
    }

    /* ---------------- Start ---------------- */
    void start() {
        if (!parse(prefs.getString(K_ADDR, null))) { askAddress(); return; }
        showOverlay(switching ? "Wechsle die Verbindung …" : "Verbinde …", false, false);
        switching = false;
        probeError = null; sslDenied = false;
        final int no = ++startNo;
        if (raHost() == null) { dual = false; startLocal(); return; }
        dual = bundled && !forceOld;
        /* Fernzugriff eingerichtet: kurz prüfen, ob der HomeServer im Netz antwortet – wenn ja lokal (mit Zertifikatsprobe),
           sonst die Seite ohne Probe öffnen (dual: sie verbindet selbst über den S1) oder über den S1 laden. */
        final String h = lanHost; final int p = port > 0 ? port : 443;
        new Thread(new Runnable() { public void run() {
            final boolean local = reachable(h, p);
            runOnUiThread(new Runnable() { public void run() { if (no != startNo || isFinishing()) return; if (local) startLocal(); else if (dual) openApp(); else startRemote(); } });
        } }).start();
    }

    static boolean reachable(String h, int p) {
        try { Socket s = new Socket(); s.connect(new InetSocketAddress(h, p), 1500); s.close(); return true; } catch (Exception e) { return false; }
    }

    /* Im laufenden Betrieb: Passt der Weg noch? Über den S1 verbunden und der HomeServer antwortet wieder im Netz -> lokal
       (schneller). Lokal verbunden und der HomeServer antwortet zweimal nicht -> über den S1. Nur wenn der Fernzugriff
       eingerichtet ist und die Seite läuft; die Seite wird dabei neu geladen. */
    void recheck() {
        if (checking || phase != APP || isFinishing() || raDialog != null || lanHost == null || overlay.getVisibility() == View.VISIBLE) return;
        if (prefs.getString(K_RA_ID, "").isEmpty() || prefs.getString(K_RA_KEY, "").isEmpty()) return;
        if (dual) { web.evaluateJavascript("window.qcNet&&window.qcNet()", null); return; }   // die Seite wechselt den Weg selbst, ohne Neuladen
        checking = true;
        final int no = startNo; final boolean was = remote; final String h = lanHost; final int p = port > 0 ? port : 443;
        new Thread(new Runnable() { public void run() {
            boolean up = reachable(h, p);
            if (!up && !was) { try { Thread.sleep(500); } catch (InterruptedException e) { /* weiter */ } up = reachable(h, p); }
            final boolean local = up;
            runOnUiThread(new Runnable() { public void run() {
                checking = false;
                if (no != startNo || isFinishing() || raDialog != null) return;
                if (local == was) { switching = true; start(); }   // Weg hat sich geändert; qc.html öffnet danach wieder dieselbe Seite
            } });
        } }).start();
    }

    /* <IP mit Bindestrichen>-u<Port>-<ID>.httpaccess.net oder null, wenn kein Fernzugriff eingerichtet ist.
       u = HTTPS ohne Zertifikatsprüfung (der HomeServer hat in aller Regel ein selbst erstelltes Zertifikat). */
    String raHost() {
        String id = prefs.getString(K_RA_ID, "").toLowerCase().replaceAll("[^a-z0-9]", ""), key = prefs.getString(K_RA_KEY, "");
        if (id.isEmpty() || key.isEmpty() || lanHost == null) return null;
        return lanHost.toLowerCase().replace('.', '-') + "-u" + (port > 0 && port != 443 ? String.valueOf(port) : "") + "-" + id + ".httpaccess.net";
    }

    void startRemote() {
        String rh = raHost();
        if (rh == null) { startLocal(); return; }
        remote = true; host = rh; authority = rh;
        startUrl = "https://" + rh + pagePath + (pagePath.contains("?") ? "&" : "?") + "sdaAKey=" + Uri.encode(prefs.getString(K_RA_KEY, ""));
        showOverlay("Verbinde über den Fernzugriff (Gira S1) …", false, false);
        probeError = null; phase = APP;
        web.loadUrl(startUrl);
    }

    void startLocal() {
        if (bundled) {
            /* Erst ein echter Abruf beim HS: Dabei meldet der WebView das Zertifikat. Die Zustimmung gilt
               danach für alle Verbindungen zu diesem Server mit diesem Zertifikat, auch für den WebSocket. */
            phase = PROBE;
            web.loadUrl("https://" + authority + "/?probe=" + System.currentTimeMillis());
        } else openApp();
    }

    void openApp() {
        showOverlay(remote ? "Verbinde über den Fernzugriff (Gira S1) …" : "Verbinde …", false, false);
        probeError = null;
        phase = APP;
        web.loadUrl(startUrl);
    }

    boolean sameHost(Uri u) {
        String h = u.getHost(), sc = u.getScheme();
        return h != null && h.equalsIgnoreCase(host) && ("https".equals(sc) || "http".equals(sc));
    }

    /* ---------------- Zertifikat ---------------- */
    static String fingerprint(SslCertificate c) {
        try {
            byte[] der = null;
            if (Build.VERSION.SDK_INT >= 29 && c.getX509Certificate() != null) der = c.getX509Certificate().getEncoded();
            if (der == null) { Bundle b = SslCertificate.saveState(c); if (b != null) der = b.getByteArray("x509-certificate"); }
            if (der == null) return null;
            byte[] h = MessageDigest.getInstance("SHA-256").digest(der);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < h.length; i++) { if (i > 0) sb.append(i % 8 == 0 ? '\n' : ':'); sb.append(String.format("%02X", h[i])); }
            return sb.toString();
        } catch (Exception e) { return null; }
    }

    void sslAnswer(String fp, boolean trust) {
        for (int i = 0; i < sslWait.size(); i++) {
            if (trust && fp.equals(sslWaitFp.get(i))) sslWait.get(i).proceed(); else sslWait.get(i).cancel();
        }
        sslWait.clear(); sslWaitFp.clear(); sslDialog = false;
    }

    void onSsl(SslErrorHandler h, SslError e) {
        Uri u = Uri.parse(e.getUrl());
        String hs = u.getHost();
        final String fp = fingerprint(e.getCertificate());
        if (fp == null || hs == null || host == null || !hs.equalsIgnoreCase(host)) { h.cancel(); return; }   // fremde Server: nie
        final String key = K_PIN + host.toLowerCase();
        String pin = prefs.getString(key, null);
        if (fp.equals(pin)) { h.proceed(); return; }
        sslWait.add(h); sslWaitFp.add(fp);
        if (sslDialog) return;
        sslDialog = true;
        String text = pin == null
            ? "Der HomeServer " + host + " weist sich mit einem Zertifikat aus, das Android nicht prüfen kann. "
              + "Bei einem selbst erstellten Zertifikat ist das normal.\n\nFingerabdruck (SHA-256):\n" + fp
              + "\n\nNur bestätigen, wenn du im eigenen Netz bist. Die App lässt danach nur genau dieses Zertifikat zu."
            : "Achtung: Der HomeServer " + host + " zeigt ein anderes Zertifikat als bisher.\n\nNeu:\n" + fp
              + "\n\nBisher:\n" + pin + "\n\nNach einem Firmware-Update oder einem neuen Zertifikat ist das normal. "
              + "Im Zweifel abbrechen.";
        new AlertDialog.Builder(this)
            .setTitle(pin == null ? "Zertifikat des HomeServers" : "Zertifikat hat sich geändert")
            .setMessage(text)
            .setCancelable(false)
            .setPositiveButton("Vertrauen", (d, w) -> { prefs.edit().putString(key, fp).apply(); sslAnswer(fp, true); })
            .setNegativeButton("Abbrechen", (d, w) -> { sslDenied = true; sslAnswer(fp, false); })
            .show();
    }

    /* ---------------- WebView ---------------- */
    class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String au = authority;
            if (r.isForMainFrame() && demoExit(u)) {             // falls shouldOverrideUrlLoading nicht gefragt wurde
                runOnUiThread(new Runnable() { public void run() { endDemo(); } });
                return new WebResourceResponse("text/plain", "utf-8", 204, "No Content", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
            }
            if (STORE_PATH.equals(u.getPath()) && sameHost(u)) return storeRequest(r);
            if (r.isForMainFrame() && OLD_PATH.equals(u.getPath()) && sameHost(u)) {
                runOnUiThread(new Runnable() { public void run() { if (dual) { forceOld = true; dual = false; startRemote(); } } });
                return new WebResourceResponse("text/plain", "utf-8", 204, "No Content", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
            }
            if (r.isForMainFrame() && RA_PATH.equals(u.getPath()) && sameHost(u)) {     // falls shouldOverrideUrlLoading nicht gefragt wurde
                runOnUiThread(new Runnable() { public void run() { askRemote(false); } });
                return new WebResourceResponse("text/plain", "utf-8", 204, "No Content", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
            }
            if (bundled && r.isForMainFrame() && au != null && "https".equals(u.getScheme())
                    && au.equalsIgnoreCase(u.getEncodedAuthority()) && APP_PATH.equals(u.getPath())) {
                try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("qc.html")); }
                catch (IOException e) { return null; }
            }
            return null;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (!r.isForMainFrame()) return false;              // eingebettete Seiten bleiben eingebettet
            Uri u = r.getUrl();
            if (demoExit(u)) { endDemo(); return true; }
            if (sameHost(u) && OLD_PATH.equals(u.getPath())) { if (dual) { forceOld = true; dual = false; startRemote(); } return true; }   // qc.html: beide Wege in einer Seite gehen nicht
            if (sameHost(u) && RA_PATH.equals(u.getPath())) { askRemote(false); return true; }   // Knopf „Fernzugriff über Gira S1 …“ in qc.html
            if (sameHost(u)) return false;
            if (phase == APP) {                                 // fremde Seiten (z. B. open-meteo.com) im Browser öffnen
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* keine passende App */ }
            }
            return true;
        }

        @Override
        public void onReceivedSslError(WebView v, SslErrorHandler h, SslError e) { onSsl(h, e); }

        @Override
        public void onPageStarted(WebView v, String url, Bitmap icon) { if (phase == APP) probeError = null; }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) probeError = String.valueOf(e.getDescription());
            else if (phase == APP && String.valueOf(e.getDescription()).contains("ERR_BLOCKED_BY_RESPONSE")) {   // a9: eingebettete Seite verbietet das Einbetten – qc.html entscheidet, was sie zeigt
                String u = r.getUrl().toString();
                if (u.matches("https?://[\\x21-\\x7e]+")) v.evaluateJavascript("window.qcFrameBlocked&&window.qcFrameBlocked(" + org.json.JSONObject.quote(u) + ")", null);
            }
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            if (phase == PROBE) {
                if (probeError == null) { openApp(); return; }
                phase = 0;
                showOverlay(sslDenied ? "Zertifikat nicht bestätigt – ohne das kommt keine Verbindung zum HomeServer zustande."
                    : "HomeServer " + authority + " nicht erreichbar.\n(" + probeError + ")\n\nWLAN an? Adresse richtig?", true, !sslDenied);
            } else if (phase == APP) {
                if (probeError != null) {
                    showOverlay((remote ? "Fernzugriff über den Gira S1 nicht möglich.\n(" + probeError + ")\n\nInternet an? Fernzugriffs-ID und Schlüssel richtig? S1 online?"
                        : "Seite konnte nicht geladen werden.\n(" + probeError + ")"), true, false);
                    return;
                }
                web.clearHistory();                             // die Probe-Seite soll nicht über „Zurück“ erreichbar sein
                overlay.setVisibility(View.GONE);
            }
        }
    }

    /* Gemeinsamer Speicher für qc.html (Anmeldung, Einstellungen): gilt für beide Wege, direkt und über den Fernzugriff.
       Liegt im privaten Speicher der App. Nur die eigene Seite kommt heran: Der Aufruf muss sie als Referer nennen –
       eingebettete fremde Seiten werden abgewiesen (und könnten die Antwort ohnehin nicht lesen). Ohne Kopfzeilen: alles lesen;
       x-qc-k + x-qc-v: schreiben; x-qc-k + x-qc-d: löschen. */
    WebResourceResponse storeRequest(WebResourceRequest r) {
        HashMap<String, String> hd = new HashMap<String, String>();
        hd.put("Cache-Control", "no-store");
        String site = null, k = null, v = null, del = null, ra = null;
        for (java.util.Map.Entry<String, String> e : r.getRequestHeaders().entrySet()) {
            String n = e.getKey().toLowerCase();
            if (n.equals("referer")) site = e.getValue(); else if (n.equals("x-qc-k")) k = e.getValue();
            else if (n.equals("x-qc-v")) v = e.getValue(); else if (n.equals("x-qc-d")) del = e.getValue(); else if (n.equals("x-qc-ra")) ra = e.getValue();
        }
        Uri ref = site == null ? null : Uri.parse(site);
        String page = Uri.parse(startUrl).getPath();
        if (ref == null || !sameHost(ref) || page == null || !page.equals(ref.getPath()) || r.isForMainFrame() || !"GET".equals(r.getMethod()))
            return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", hd, new ByteArrayInputStream(new byte[0]));
        SharedPreferences st = getSharedPreferences("qcstore", MODE_PRIVATE);
        try {
            if (ra != null) {       // Fernzugriff für „beide Wege in einer Seite“: nur an die eigene Seite (Prüfung oben), nur im Modus dual
                org.json.JSONObject o = new org.json.JSONObject();
                if (dual && raHost() != null) { o.put("id", prefs.getString(K_RA_ID, "").toLowerCase().replaceAll("[^a-z0-9]", "")); o.put("key", prefs.getString(K_RA_KEY, "")); }
                return new WebResourceResponse("application/json", "utf-8", 200, "OK", hd, new ByteArrayInputStream(o.toString().getBytes("UTF-8")));
            }
            if (k != null) {
                String key = Uri.decode(k);
                if (del != null) st.edit().remove(key).apply(); else if (v != null) st.edit().putString(key, Uri.decode(v)).apply();
                return new WebResourceResponse("text/plain", "utf-8", 204, "No Content", hd, new ByteArrayInputStream(new byte[0]));
            }
            org.json.JSONObject o = new org.json.JSONObject();
            for (java.util.Map.Entry<String, ?> e : st.getAll().entrySet()) if (e.getValue() instanceof String) o.put(e.getKey(), (String) e.getValue());
            return new WebResourceResponse("application/json", "utf-8", 200, "OK", hd, new ByteArrayInputStream(o.toString().getBytes("UTF-8")));
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 500, "Error", hd, new ByteArrayInputStream(new byte[0]));
        }
    }

    class Chrome extends WebChromeClient {
        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) { cb.invoke(origin, true, false); return; }
            geoCb = cb; geoOrigin = origin;
            requestPermissions(new String[] { Manifest.permission.ACCESS_COARSE_LOCATION }, 1);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code != 1 || geoCb == null) return;
        geoCb.invoke(geoOrigin, res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED, false);
        geoCb = null;
    }
}
