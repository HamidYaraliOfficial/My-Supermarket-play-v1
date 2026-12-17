.class final Lcom/hamidyarali/mysupermarket/BackCallback;
.super Ljava/lang/Object;
.source "BackCallback.java"

# interfaces
.implements Landroid/webkit/ValueCallback;

# Receives the result of window.__ic.back(): 'exit' | 'game' | 'menu' | 'busy'.
# Only 'exit' (or a missing result) closes the app.


# instance fields
.field private final act:Landroid/app/Activity;


# direct methods
.method constructor <init>(Landroid/app/Activity;)V
    .registers 2

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lcom/hamidyarali/mysupermarket/BackCallback;->act:Landroid/app/Activity;

    return-void
.end method


# virtual methods
.method public onReceiveValue(Ljava/lang/Object;)V
    .registers 4

    if-eqz p1, :do_exit

    invoke-virtual {p1}, Ljava/lang/Object;->toString()Ljava/lang/String;

    move-result-object v0

    const-string v1, "exit"

    invoke-virtual {v0, v1}, Ljava/lang/String;->contains(Ljava/lang/CharSequence;)Z

    move-result v0

    if-nez v0, :do_exit

    return-void

    :do_exit
    iget-object v0, p0, Lcom/hamidyarali/mysupermarket/BackCallback;->act:Landroid/app/Activity;

    invoke-virtual {v0}, Landroid/app/Activity;->finish()V

    return-void
.end method
