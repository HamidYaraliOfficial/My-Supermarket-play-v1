.class public Lcom/hamidyarali/mysupermarket/MainActivity;
.super Landroid/app/Activity;
.source "MainActivity.java"

# My Supermarket - WebView shell
# Developers: Hamid & Hamed Yarali
# Hand-written smali equivalent of android/app/src/main/java/com/hamidyarali/mysupermarket/MainActivity.java


# instance fields
.field private web:Landroid/webkit/WebView;


# direct methods
.method public constructor <init>()V
    .registers 1

    invoke-direct {p0}, Landroid/app/Activity;-><init>()V

    return-void
.end method

.method private hideSystemUi()V
    .registers 3

    invoke-virtual {p0}, Lcom/hamidyarali/mysupermarket/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object v0

    if-eqz v0, :done

    invoke-virtual {v0}, Landroid/view/Window;->getDecorView()Landroid/view/View;

    move-result-object v0

    if-eqz v0, :done

    # IMMERSIVE_STICKY | LAYOUT_FULLSCREEN | LAYOUT_HIDE_NAVIGATION | LAYOUT_STABLE | FULLSCREEN | HIDE_NAVIGATION
    const/16 v1, 0x1706

    invoke-virtual {v0, v1}, Landroid/view/View;->setSystemUiVisibility(I)V

    :done
    return-void
.end method


# virtual methods
.method protected onCreate(Landroid/os/Bundle;)V
    .registers 7

    invoke-super {p0, p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V

    invoke-virtual {p0}, Lcom/hamidyarali/mysupermarket/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object v0

    # FLAG_KEEP_SCREEN_ON (0x80) | FLAG_FULLSCREEN (0x400)
    const/16 v1, 0x480

    invoke-virtual {v0, v1}, Landroid/view/Window;->addFlags(I)V

    sget v1, Landroid/os/Build$VERSION;->SDK_INT:I

    const/16 v2, 0x1c

    if-lt v1, v2, :no_cutout

    invoke-virtual {v0}, Landroid/view/Window;->getAttributes()Landroid/view/WindowManager$LayoutParams;

    move-result-object v1

    # LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
    const/4 v2, 0x1

    iput v2, v1, Landroid/view/WindowManager$LayoutParams;->layoutInDisplayCutoutMode:I

    invoke-virtual {v0, v1}, Landroid/view/Window;->setAttributes(Landroid/view/WindowManager$LayoutParams;)V

    :no_cutout
    new-instance v0, Landroid/webkit/WebView;

    invoke-direct {v0, p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V

    iput-object v0, p0, Lcom/hamidyarali/mysupermarket/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;

    move-result-object v1

    const/4 v2, 0x1

    const/4 v3, 0x0

    invoke-virtual {v1, v2}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V

    invoke-virtual {v1, v2}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V

    invoke-virtual {v1, v3}, Landroid/webkit/WebSettings;->setMediaPlaybackRequiresUserGesture(Z)V

    invoke-virtual {v1, v3}, Landroid/webkit/WebSettings;->setAllowFileAccess(Z)V

    invoke-virtual {v1, v3}, Landroid/webkit/WebSettings;->setAllowContentAccess(Z)V

    invoke-virtual {v1, v3}, Landroid/webkit/WebSettings;->setSupportZoom(Z)V

    invoke-virtual {v1, v3}, Landroid/webkit/WebSettings;->setBuiltInZoomControls(Z)V

    invoke-virtual {v1, v3}, Landroid/webkit/WebSettings;->setDisplayZoomControls(Z)V

    const/16 v4, 0x64

    invoke-virtual {v1, v4}, Landroid/webkit/WebSettings;->setTextZoom(I)V

    new-instance v1, Lcom/hamidyarali/mysupermarket/AssetClient;

    invoke-direct {v1, p0}, Lcom/hamidyarali/mysupermarket/AssetClient;-><init>(Landroid/app/Activity;)V

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setWebViewClient(Landroid/webkit/WebViewClient;)V

    new-instance v1, Landroid/webkit/WebChromeClient;

    invoke-direct {v1}, Landroid/webkit/WebChromeClient;-><init>()V

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V

    # background 0xFF123B4A
    const v1, -0xedc4b6

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setBackgroundColor(I)V

    invoke-virtual {p0, v0}, Lcom/hamidyarali/mysupermarket/MainActivity;->setContentView(Landroid/view/View;)V

    invoke-direct {p0}, Lcom/hamidyarali/mysupermarket/MainActivity;->hideSystemUi()V

    const-string v1, "https://appassets.androidplatform.net/index.html"

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V

    return-void
.end method

.method public onWindowFocusChanged(Z)V
    .registers 2

    invoke-super {p0, p1}, Landroid/app/Activity;->onWindowFocusChanged(Z)V

    if-eqz p1, :done

    invoke-direct {p0}, Lcom/hamidyarali/mysupermarket/MainActivity;->hideSystemUi()V

    :done
    return-void
.end method

.method protected onPause()V
    .registers 4

    invoke-super {p0}, Landroid/app/Activity;->onPause()V

    iget-object v0, p0, Lcom/hamidyarali/mysupermarket/MainActivity;->web:Landroid/webkit/WebView;

    if-eqz v0, :done

    const-string v1, "try{window.__ic&&window.__ic.pause&&window.__ic.pause()}catch(e){}"

    const/4 v2, 0x0

    invoke-virtual {v0, v1, v2}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V

    invoke-virtual {v0}, Landroid/webkit/WebView;->onPause()V

    :done
    return-void
.end method

.method protected onResume()V
    .registers 4

    invoke-super {p0}, Landroid/app/Activity;->onResume()V

    iget-object v0, p0, Lcom/hamidyarali/mysupermarket/MainActivity;->web:Landroid/webkit/WebView;

    if-eqz v0, :done

    invoke-virtual {v0}, Landroid/webkit/WebView;->onResume()V

    const-string v1, "try{window.__ic&&window.__ic.resume&&window.__ic.resume()}catch(e){}"

    const/4 v2, 0x0

    invoke-virtual {v0, v1, v2}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V

    :done
    invoke-direct {p0}, Lcom/hamidyarali/mysupermarket/MainActivity;->hideSystemUi()V

    return-void
.end method

.method public onBackPressed()V
    .registers 4

    iget-object v0, p0, Lcom/hamidyarali/mysupermarket/MainActivity;->web:Landroid/webkit/WebView;

    if-nez v0, :has_web

    invoke-super {p0}, Landroid/app/Activity;->onBackPressed()V

    return-void

    :has_web
    const-string v1, "(function(){try{return (window.__ic&&window.__ic.back)?String(window.__ic.back()):'exit'}catch(e){return 'exit'}})()"

    new-instance v2, Lcom/hamidyarali/mysupermarket/BackCallback;

    invoke-direct {v2, p0}, Lcom/hamidyarali/mysupermarket/BackCallback;-><init>(Landroid/app/Activity;)V

    invoke-virtual {v0, v1, v2}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V

    return-void
.end method

.method protected onDestroy()V
    .registers 2

    iget-object v0, p0, Lcom/hamidyarali/mysupermarket/MainActivity;->web:Landroid/webkit/WebView;

    if-eqz v0, :done

    invoke-virtual {v0}, Landroid/webkit/WebView;->destroy()V

    const/4 v0, 0x0

    iput-object v0, p0, Lcom/hamidyarali/mysupermarket/MainActivity;->web:Landroid/webkit/WebView;

    :done
    invoke-super {p0}, Landroid/app/Activity;->onDestroy()V

    return-void
.end method
