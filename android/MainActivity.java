package vn.srimpviet.demo;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.*;
import android.webkit.*;
import android.net.Uri;
import android.graphics.Color;
import android.content.*;
import android.util.Base64;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/** Offline WebView. A private asset origin permits localStorage without file or network access. */
public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private static final int EXPORT=42;
    private WebView web;
    private byte[] pending;
    private final class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri u=request.getUrl();
            String path=u.getPath();
            if ("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && path!=null &&
                path.matches("/(art/)?[A-Za-z0-9_-]+[.](png|jpg|mp3|css|js|html|ttf|webmanifest|svg)")) {
                String ext=path.substring(path.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
                String type="text/plain";
                switch(ext) {
                    case "mp3":type="audio/mpeg";break;
                    case "png": type="image/png";break;
                    case "jpg": type="image/jpeg";break;
                    case "html":type="text/html";break;
                    case "css":type="text/css";break;
                    case "svg":type="image/svg+xml";break;
                    case "js":type="application/javascript";break;
                    case "ttf":type="font/ttf";break;
                    case "webmanifest":type="application/manifest+json";break;
                }
                try {
                    return new WebResourceResponse(type,type.startsWith("text") || ext.equals("js") ? "UTF-8":null,getAssets().open(path.substring(1)));
                }catch(IOException ignored){}
            }
            return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream("Missing".getBytes(StandardCharsets.UTF_8)));
        }
    }
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout safe=new FrameLayout(this);
        safe.setBackgroundColor(Color.rgb(5,28,29));
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(5,28,29));
        safe.addView(web, new FrameLayout.LayoutParams(-1,-1));
        setContentView(safe);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            safe.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
                return WindowInsets.CONSUMED;
            });
            safe.requestApplyInsets();
        }else safe.setFitsSystemWindows(true);
        WebSettings s=web.getSettings();
        s.setDomStorageEnabled(true); s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100); s.setSupportZoom(false);
        web.setWebViewClient(new Client());
        web.addJavascriptInterface(new PhotoExport(),"SrimpNative");
        web.loadUrl("https://"+HOST+"/index.html");
    }
    public final class PhotoExport {
        @JavascriptInterface public void savePhoto(String url) {
            if(url==null||url.length()>15000000||!url.startsWith("data:image/jpeg;base64,"))return;
            final byte[] jpeg;
            try { jpeg=Base64.decode(url.substring(23),Base64.DEFAULT); } catch(IllegalArgumentException bad){return;}
            runOnUiThread(()->{
                if(pending!=null)return;
                pending=jpeg;
                Intent pick=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/jpeg");
                pick.putExtra(Intent.EXTRA_TITLE,"SrimpViet-"+System.currentTimeMillis()+".jpg");
                try {startActivityForResult(pick,EXPORT);}catch(ActivityNotFoundException e){pending=null;toast("Máy chưa có bộ chọn tệp.");}
            });
        }
    }
    private void toast(String text){Toast.makeText(this,text,Toast.LENGTH_SHORT).show();}
    @Override protected void onActivityResult(int code,int result,Intent intent){
        super.onActivityResult(code,result,intent);
        if(code!=EXPORT)return;
        final byte[] data=pending;pending=null;
        if(data==null||result!=RESULT_OK||intent==null||intent.getData()==null)return;
        final Uri uri=intent.getData();
        new Thread(()->{
            try(OutputStream dest=getContentResolver().openOutputStream(uri)){
                if(dest==null)throw new IOException();dest.write(data);
                runOnUiThread(()->toast("Đã lưu ảnh hồ."));
            }catch(Exception e){runOnUiThread(()->toast("Chưa lưu được ảnh."));}
        }).start();
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("typeof back==='function' && back()",value->{if(!"true".equals(value))finish();});
    }
    @Override protected void onPause(){
        web.evaluateJavascript("if(typeof suspend==='function') suspend()",null);web.onPause();super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();web.onResume();web.evaluateJavascript("if(typeof resume==='function') resume()",null);
    }
    @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
