package io.github.vtlo.w3b1;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URL;
import java.net.UnknownHostException;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.security.interfaces.ECPublicKey;
import java.security.interfaces.RSAPublicKey;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.HostnameVerifier;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSession;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.TrustManagerFactory;
import javax.net.ssl.X509TrustManager;

/**
 * window.VTLONative — the network bridge used by the web app inside the APK.
 * Async calls: call(id, method, json) -> window.__vtNative(id, base64(json)).
 * The scanner deliberately accepts any certificate so that sites with broken TLS
 * can still be inspected; the "trusted" field reports the real validation result.
 */
public class Bridge {
    private final MainActivity act;
    private final WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService pool = Executors.newFixedThreadPool(8);
    private String pendingTermux;

    Bridge(MainActivity act, WebView web) {
        this.act = act;
        this.web = web;
    }

    /* ------------------------------------------------------------ async RPC */
    @JavascriptInterface
    public void call(final String id, final String method, final String argsJson) {
        pool.execute(new Runnable() {
            public void run() {
                JSONObject out;
                try {
                    JSONObject a = new JSONObject(argsJson == null ? "{}" : argsJson);
                    if ("http".equals(method)) out = http(a);
                    else if ("tls".equals(method)) out = tls(a);
                    else if ("tlsVersions".equals(method)) out = tlsVersions(a);
                    else if ("ports".equals(method)) out = ports(a);
                    else if ("tcp".equals(method)) out = tcp(a);
                    else if ("udp".equals(method)) out = udp(a);
                    else if ("ping".equals(method)) out = new JSONObject().put("vtlo", true).put("mode", "android");
                    else out = err("Not available on Android: " + method + " (use the PC server)").put("skipped", true);
                } catch (Throwable t) {
                    out = err(t.getClass().getSimpleName() + ": " + t.getMessage());
                }
                reply(id, out);
            }
        });
    }

    private void reply(final String id, JSONObject out) {
        final String b64 = Base64.encodeToString(out.toString().getBytes(), Base64.NO_WRAP);
        ui.post(new Runnable() {
            public void run() {
                web.evaluateJavascript("window.__vtNative('" + id.replaceAll("[^A-Za-z0-9]", "") + "','" + b64 + "')", null);
            }
        });
    }

    private static JSONObject err(String m) {
        try {
            return new JSONObject().put("error", m == null ? "error" : m);
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    /* ------------------------------------------------------------ trust-all for inspection */
    private static final X509TrustManager TRUST_ALL = new X509TrustManager() {
        public void checkClientTrusted(X509Certificate[] c, String a) { }
        public void checkServerTrusted(X509Certificate[] c, String a) { }
        public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
    };
    private static SSLSocketFactory looseFactory(String protocol) throws Exception {
        SSLContext ctx = SSLContext.getInstance(protocol == null ? "TLS" : protocol);
        ctx.init(null, new TrustManager[]{TRUST_ALL}, null);
        return ctx.getSocketFactory();
    }

    /* ------------------------------------------------------------ DNS fallback */
    /**
     * Host names resolve through Android's system resolver. If it fails (no network bound to the
     * process, private DNS hiccup, restricted profile...), ask the device's own DNS servers, then
     * public resolvers, directly over UDP, so every check still reaches its target.
     */
    private InetAddress resolve(String host) throws Exception {
        try {
            return InetAddress.getByName(host);
        } catch (UnknownHostException e) {
            List<String> servers = new ArrayList<String>();
            try {
                ConnectivityManager cm = (ConnectivityManager) act.getSystemService(Context.CONNECTIVITY_SERVICE);
                if (android.os.Build.VERSION.SDK_INT >= 23) {
                    Network n = (Network) cm.getClass().getMethod("getActiveNetwork").invoke(cm);
                    LinkProperties lp = n == null ? null : cm.getLinkProperties(n);
                    if (lp != null) for (InetAddress d : lp.getDnsServers()) servers.add(d.getHostAddress());
                } else {
                    for (Network n : cm.getAllNetworks()) {
                        LinkProperties lp = cm.getLinkProperties(n);
                        if (lp != null) for (InetAddress d : lp.getDnsServers()) servers.add(d.getHostAddress());
                    }
                }
            } catch (Throwable ignored) { }
            for (String d : new String[]{"1.1.1.1", "8.8.8.8", "9.9.9.9"}) if (!servers.contains(d)) servers.add(d);
            for (int type : new int[]{1, 28}) {
                for (String d : servers) {
                    try {
                        InetAddress r = udpLookup(host, type, d);
                        if (r != null) return InetAddress.getByAddress(host, r.getAddress());
                    } catch (Exception ignored) { }
                }
            }
            throw e;
        }
    }

    private static InetAddress udpLookup(String host, int type, String server) throws Exception {
        ByteArrayOutputStream q = new ByteArrayOutputStream();
        int id = (int) (Math.random() * 65535);
        q.write(id >> 8); q.write(id & 255); q.write(1); q.write(0);
        q.write(0); q.write(1); for (int i = 0; i < 6; i++) q.write(0);
        for (String label : host.split("\\.")) {
            if (label.length() == 0) continue;
            byte[] b = label.getBytes("UTF-8");
            q.write(b.length); q.write(b, 0, b.length);
        }
        q.write(0); q.write(type >> 8); q.write(type & 255); q.write(0); q.write(1);
        byte[] qb = q.toByteArray();
        DatagramSocket s = new DatagramSocket();
        try {
            s.setSoTimeout(2500);
            s.send(new DatagramPacket(qb, qb.length, InetAddress.getByName(server), 53));
            byte[] buf = new byte[1500];
            DatagramPacket p = new DatagramPacket(buf, buf.length);
            s.receive(p);
            int len = p.getLength();
            if (len < 12 || ((buf[0] & 255) << 8 | (buf[1] & 255)) != id || (buf[3] & 15) != 0) return null;
            int an = (buf[6] & 255) << 8 | (buf[7] & 255);
            int o = 12;
            while (o < len && buf[o] != 0) { if ((buf[o] & 0xC0) == 0xC0) { o++; break; } o += (buf[o] & 255) + 1; }
            o += 5;
            for (int i = 0; i < an && o < len; i++) {
                while (o < len) {
                    int l = buf[o] & 255;
                    if ((l & 0xC0) == 0xC0) { o += 2; break; }
                    o++; if (l == 0) break; o += l;
                }
                int t = (buf[o] & 255) << 8 | (buf[o + 1] & 255);
                int rdl = (buf[o + 8] & 255) << 8 | (buf[o + 9] & 255);
                o += 10;
                if ((t == 1 && rdl == 4) || (t == 28 && rdl == 16)) {
                    byte[] ad = new byte[rdl];
                    System.arraycopy(buf, o, ad, 0, rdl);
                    return InetAddress.getByAddress(ad);
                }
                o += rdl;
            }
            return null;
        } finally {
            s.close();
        }
    }

    /** Keeps the real host name for SNI when the connection goes to a fallback-resolved IP. */
    private static SSLSocketFactory sniFactory(final SSLSocketFactory d, final String host) {
        return new SSLSocketFactory() {
            public String[] getDefaultCipherSuites() { return d.getDefaultCipherSuites(); }
            public String[] getSupportedCipherSuites() { return d.getSupportedCipherSuites(); }
            private Socket sni(Socket s) { if (s instanceof SSLSocket) setSni((SSLSocket) s, host); return s; }
            public Socket createSocket(Socket s, String h, int p, boolean ac) throws java.io.IOException { return sni(d.createSocket(s, host, p, ac)); }
            public Socket createSocket(String h, int p) throws java.io.IOException { return sni(d.createSocket(h, p)); }
            public Socket createSocket(String h, int p, InetAddress la, int lp) throws java.io.IOException { return sni(d.createSocket(h, p, la, lp)); }
            public Socket createSocket(InetAddress h, int p) throws java.io.IOException { return sni(d.createSocket(h, p)); }
            public Socket createSocket(InetAddress h, int p, InetAddress la, int lp) throws java.io.IOException { return sni(d.createSocket(h, p, la, lp)); }
        };
    }

    /* ------------------------------------------------------------ http */
    private JSONObject http(JSONObject a) throws Exception {
        String url = a.getString("url");
        boolean follow = a.optBoolean("follow", false);
        int timeout = a.optInt("timeout", 15000), max = a.optInt("max", 2000000);
        long t0 = System.currentTimeMillis();
        JSONArray chain = new JSONArray();
        for (int hop = 0; hop < 12; hop++) {
            URL u = new URL(url);
            String viaIp = null;
            try {
                InetAddress.getByName(u.getHost());
            } catch (UnknownHostException e) {
                viaIp = resolve(u.getHost()).getHostAddress();
            }
            URL target = viaIp == null ? u : new URL(u.getProtocol(), viaIp.contains(":") ? "[" + viaIp + "]" : viaIp, u.getPort(), u.getFile());
            HttpURLConnection c = (HttpURLConnection) target.openConnection();
            if (viaIp != null) c.setRequestProperty("Host", u.getPort() > 0 ? u.getHost() + ":" + u.getPort() : u.getHost());
            if (c instanceof HttpsURLConnection) {
                ((HttpsURLConnection) c).setSSLSocketFactory(viaIp == null ? looseFactory(null) : sniFactory(looseFactory(null), u.getHost()));
                ((HttpsURLConnection) c).setHostnameVerifier(new HostnameVerifier() {
                    public boolean verify(String h, SSLSession s) { return true; }
                });
            }
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(timeout);
            c.setReadTimeout(timeout);
            c.setRequestMethod(a.optString("method", "GET"));
            String ua = a.optString("ua", "");
            c.setRequestProperty("User-Agent", ua.length() > 0 ? ua : "Mozilla/5.0 (Linux; Android) VTLO-W3B1");
            c.setRequestProperty("Accept", "*/*");
            c.setRequestProperty("Accept-Encoding", "identity");
            JSONObject hs = a.optJSONObject("headers");
            if (hs != null) {
                JSONArray names = hs.names();
                for (int i = 0; names != null && i < names.length(); i++) c.setRequestProperty(names.getString(i), hs.getString(names.getString(i)));
            }
            String body = a.isNull("body") ? null : a.optString("body", null);
            if (body != null && body.length() > 0) {
                c.setDoOutput(true);
                OutputStream os = c.getOutputStream();
                os.write(body.getBytes("UTF-8"));
                os.close();
            }
            int status = c.getResponseCode();
            String loc = c.getHeaderField("Location");
            if (follow && loc != null && status >= 300 && status < 400) {
                chain.put(new JSONObject().put("url", url).put("status", status));
                url = new URL(new URL(url), loc).toString();
                c.disconnect();
                continue;
            }
            JSONArray headers = new JSONArray();
            for (Map.Entry<String, List<String>> e : c.getHeaderFields().entrySet()) {
                if (e.getKey() == null) continue;
                for (String v : e.getValue()) headers.put(new JSONArray().put(e.getKey().toLowerCase(Locale.ROOT)).put(v));
            }
            InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
            String text = in == null ? "" : new String(readAll(in, max), "UTF-8");
            c.disconnect();
            return new JSONObject().put("status", status).put("url", url).put("headers", headers).put("body", text)
                    .put("ms", System.currentTimeMillis() - t0).put("redirected", chain.length() > 0).put("chain", chain).put("via", "android");
        }
        return err("Too many redirects");
    }

    private static byte[] readAll(InputStream in, int max) throws Exception {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        try {
            while ((n = in.read(buf)) > 0) {
                bo.write(buf, 0, n);
                if (bo.size() >= max) break;
            }
        } catch (Exception e) {
            if (bo.size() == 0) throw e;
        } finally {
            try { in.close(); } catch (Exception ignored) { }
        }
        return bo.toByteArray();
    }

    /* ------------------------------------------------------------ tls */
    private static String iso(java.util.Date d) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.ROOT);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(d);
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < b.length; i++) sb.append(i > 0 ? ":" : "").append(String.format("%02X", b[i]));
        return sb.toString();
    }

    private JSONObject tls(JSONObject a) throws Exception {
        String host = a.getString("host");
        int port = a.optInt("port", 443);
        Socket raw = new Socket();
        raw.connect(new InetSocketAddress(resolve(host), port), 12000);
        raw.setSoTimeout(12000);
        SSLSocket s = (SSLSocket) looseFactory(null).createSocket(raw, host, port, true);
        setSni(s, host);
        s.startHandshake();
        SSLSession ss = s.getSession();
        Certificate[] certs = ss.getPeerCertificates();
        X509Certificate c = (X509Certificate) certs[0];
        X509Certificate[] x = new X509Certificate[certs.length];
        JSONArray chain = new JSONArray();
        for (int i = 0; i < certs.length; i++) {
            x[i] = (X509Certificate) certs[i];
            chain.put(new JSONObject().put("subject", x[i].getSubjectX500Principal().getName()).put("issuer", x[i].getIssuerX500Principal().getName()));
        }
        boolean trusted;
        String authError = null;
        try {
            TrustManagerFactory tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
            tmf.init((java.security.KeyStore) null);
            ((X509TrustManager) tmf.getTrustManagers()[0]).checkServerTrusted(x, "RSA");
            trusted = javax.net.ssl.HttpsURLConnection.getDefaultHostnameVerifier().verify(host, ss);
            if (!trusted) authError = "hostname mismatch";
        } catch (Exception e) {
            trusted = false;
            authError = e.getMessage();
        }
        JSONArray san = new JSONArray();
        Collection<List<?>> alt = c.getSubjectAlternativeNames();
        if (alt != null) for (List<?> l : alt) if (l.size() > 1) san.put(String.valueOf(l.get(1)));
        PublicKey pk = c.getPublicKey();
        int bits = 0;
        String alg = pk.getAlgorithm();
        if (pk instanceof RSAPublicKey) bits = ((RSAPublicKey) pk).getModulus().bitLength();
        else if (pk instanceof ECPublicKey) bits = ((ECPublicKey) pk).getParams().getCurve().getField().getFieldSize();
        JSONObject out = new JSONObject()
                .put("subject", c.getSubjectX500Principal().getName()).put("issuer", c.getIssuerX500Principal().getName())
                .put("validFrom", iso(c.getNotBefore())).put("validTo", iso(c.getNotAfter()))
                .put("serial", c.getSerialNumber().toString(16).toUpperCase(Locale.ROOT))
                .put("fingerprint256", hex(MessageDigest.getInstance("SHA-256").digest(c.getEncoded())))
                .put("sigAlg", c.getSigAlgName()).put("keyAlg", alg).put("keyBits", bits)
                .put("san", san).put("protocol", ss.getProtocol()).put("cipher", ss.getCipherSuite())
                .put("trusted", trusted).put("authError", authError).put("chain", chain);
        s.close();
        return out;
    }

    /** SNI on older stacks (Conscrypt exposes setHostname). */
    private static void setSni(SSLSocket s, String host) {
        try {
            s.getClass().getMethod("setHostname", String.class).invoke(s, host);
        } catch (Exception ignored) { }
    }

    private JSONObject tlsVersions(JSONObject a) throws Exception {
        String host = a.getString("host");
        int port = a.optInt("port", 443);
        JSONArray arr = new JSONArray();
        InetAddress addr = resolve(host);
        for (String v : new String[]{"TLSv1", "TLSv1.1", "TLSv1.2", "TLSv1.3"}) {
            JSONObject o = new JSONObject().put("version", v);
            SSLSocket s = null;
            try {
                Socket raw = new Socket();
                raw.connect(new InetSocketAddress(addr, port), 8000);
                raw.setSoTimeout(8000);
                s = (SSLSocket) looseFactory("TLS").createSocket(raw, host, port, true);
                setSni(s, host);
                s.setEnabledProtocols(new String[]{v});
                s.startHandshake();
                o.put("supported", true).put("cipher", s.getSession().getCipherSuite());
            } catch (IllegalArgumentException e) {
                o.put("supported", false).put("error", "not supported by this device");
            } catch (Exception e) {
                o.put("supported", false).put("error", e.getClass().getSimpleName());
            } finally {
                try { if (s != null) s.close(); } catch (Exception ignored) { }
            }
            arr.put(o);
        }
        return new JSONObject().put("versions", arr);
    }

    /* ------------------------------------------------------------ sockets */
    private JSONObject ports(JSONObject a) throws Exception {
        final String host = a.getString("host");
        final int timeout = a.optInt("timeout", 2500);
        JSONArray ps = a.getJSONArray("ports");
        final InetAddress addr = resolve(host);
        ExecutorService ex = Executors.newFixedThreadPool(32);
        List<Integer> list = new ArrayList<Integer>();
        List<Future<Boolean>> fs = new ArrayList<Future<Boolean>>();
        for (int i = 0; i < Math.min(ps.length(), 1024); i++) {
            final int p = ps.getInt(i);
            list.add(p);
            fs.add(ex.submit(new java.util.concurrent.Callable<Boolean>() {
                public Boolean call() {
                    Socket s = new Socket();
                    try {
                        s.connect(new InetSocketAddress(addr, p), timeout);
                        return true;
                    } catch (Exception e) {
                        return false;
                    } finally {
                        try { s.close(); } catch (Exception ignored) { }
                    }
                }
            }));
        }
        List<Integer> open = new ArrayList<Integer>(), closed = new ArrayList<Integer>();
        for (int i = 0; i < fs.size(); i++) (fs.get(i).get() ? open : closed).add(list.get(i));
        ex.shutdown();
        ex.awaitTermination(1, TimeUnit.SECONDS);
        Collections.sort(open);
        return new JSONObject().put("open", new JSONArray(open)).put("closed", new JSONArray(closed));
    }

    private JSONObject tcp(JSONObject a) throws Exception {
        Socket s = new Socket();
        s.connect(new InetSocketAddress(resolve(a.getString("host")), a.getInt("port")), a.optInt("timeout", 10000));
        s.setSoTimeout(a.optInt("timeout", 10000));
        s.getOutputStream().write(Base64.decode(a.optString("data", ""), Base64.DEFAULT));
        s.getOutputStream().flush();
        byte[] got = readAll(s.getInputStream(), a.optInt("max", 200000));
        s.close();
        return new JSONObject().put("data", Base64.encodeToString(got, Base64.NO_WRAP));
    }

    private JSONObject udp(JSONObject a) throws Exception {
        DatagramSocket s = new DatagramSocket();
        try {
            s.setSoTimeout(a.optInt("timeout", 4000));
            byte[] q = Base64.decode(a.getString("data"), Base64.DEFAULT);
            InetAddress addr = resolve(a.getString("host"));
            s.send(new DatagramPacket(q, q.length, addr, a.optInt("port", 53)));
            byte[] buf = new byte[4096];
            DatagramPacket p = new DatagramPacket(buf, buf.length);
            s.receive(p);
            byte[] r = new byte[p.getLength()];
            System.arraycopy(buf, 0, r, 0, r.length);
            return new JSONObject().put("data", Base64.encodeToString(r, Base64.NO_WRAP));
        } finally {
            s.close();
        }
    }

    /* ------------------------------------------------------------ device integration (sync) */
    @JavascriptInterface
    public void copy(String text) {
        ClipboardManager cm = (ClipboardManager) act.getSystemService(Context.CLIPBOARD_SERVICE);
        cm.setPrimaryClip(ClipData.newPlainText("VTLO", text));
    }

    @JavascriptInterface
    public void open(final String url, final String mode, final String ua) {
        ui.post(new Runnable() {
            public void run() {
                try {
                    if ("external".equals(mode) || !(url.startsWith("http://") || url.startsWith("https://"))) {
                        act.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                    } else {
                        Intent i = new Intent(act, BrowserActivity.class);
                        i.putExtra("url", url);
                        i.putExtra("ua", ua == null ? "" : ua);
                        act.startActivity(i);
                    }
                } catch (Exception e) {
                    toast("No app can open this link");
                }
            }
        });
    }

    @JavascriptInterface
    public void share(final String title, final String text) {
        ui.post(new Runnable() {
            public void run() {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, title);
                i.putExtra(Intent.EXTRA_TEXT, text);
                act.startActivity(Intent.createChooser(i, title));
            }
        });
    }

    @JavascriptInterface
    public void saveFile(final String name, final String mime, final String b64) {
        final byte[] data = Base64.decode(b64, Base64.DEFAULT);
        ui.post(new Runnable() {
            public void run() { act.saveFile(name, mime, data); }
        });
    }

    @JavascriptInterface
    public String info() {
        return "{\"platform\":\"android\",\"sdk\":" + android.os.Build.VERSION.SDK_INT + "}";
    }

    void toast(final String m) {
        ui.post(new Runnable() {
            public void run() { Toast.makeText(act, m, Toast.LENGTH_SHORT).show(); }
        });
    }

    /* ------------------------------------------------------------ Termux */
    @JavascriptInterface
    public String termux(String script) {
        try {
            act.getPackageManager().getPackageInfo("com.termux", 0);
        } catch (PackageManager.NameNotFoundException e) {
            open("https://f-droid.org/packages/com.termux/", "external", "");
            return "Termux is not installed — opening F-Droid";
        }
        pendingTermux = script;
        if (MainActivity.atLeast(23) && act.checkSelfPermission("com.termux.permission.RUN_COMMAND") != PackageManager.PERMISSION_GRANTED) {
            act.requestPermissions(new String[]{"com.termux.permission.RUN_COMMAND"}, MainActivity.REQ_TERMUX);
            return "Grant the Termux permission, then the command runs";
        }
        return runPendingTermux();
    }

    String runPendingTermux() {
        if (pendingTermux == null) return "Nothing to run";
        Intent i = new Intent();
        i.setClassName("com.termux", "com.termux.app.RunCommandService");
        i.setAction("com.termux.RUN_COMMAND");
        i.putExtra("com.termux.RUN_COMMAND_PATH", "/data/data/com.termux/files/usr/bin/bash");
        i.putExtra("com.termux.RUN_COMMAND_ARGUMENTS", new String[]{"-c", pendingTermux});
        i.putExtra("com.termux.RUN_COMMAND_WORKDIR", "/data/data/com.termux/files/home");
        i.putExtra("com.termux.RUN_COMMAND_BACKGROUND", false);
        i.putExtra("com.termux.RUN_COMMAND_SESSION_ACTION", "0");
        pendingTermux = null;
        try {
            if (MainActivity.atLeast(26)) Context.class.getMethod("startForegroundService", Intent.class).invoke(act, i);
            else act.startService(i);
            Intent launch = act.getPackageManager().getLaunchIntentForPackage("com.termux");
            if (launch != null) act.startActivity(launch);
            return "Sent to Termux";
        } catch (Exception e) {
            return "Termux refused: enable allow-external-apps (see Termux setup)";
        }
    }

}
