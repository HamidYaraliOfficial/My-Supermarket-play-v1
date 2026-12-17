# Monetization

**Store build (`--mon=off`, the delivered APK):** no ad network, no billing, no permissions, no network access at all. The "Earn gems" tab only explains the in-game ways to earn gems (missions, daily reward, achievements). Real-money and ad buttons are not rendered. Everything in the game can be reached by playing.

**TEST build (`--mon=test`, `MySupermarket-1.0.0-test.apk`):** shows a clearly labelled *TEST REWARDED AD* (5 s countdown, the reward button is disabled until the end, skipping gives **nothing**) and a *TEST PURCHASE* confirmation. No network, no money. It exists so reviewers and developers can see the flows. Do **not** publish it.

**Native mode (`--mon=native`):** the JS side is finished; the Java side is **not** written, because no real SDK could be downloaded in the authoring environment. If `window.MSAds` / `window.MSBilling` are absent the ad/purchase UI stays hidden, so a native build without a bridge degrades to the store-clean behaviour.

## Bridge contract (what a developer must implement in `MainActivity`)

```java
web.addJavascriptInterface(new Object() {
  @JavascriptInterface public boolean isReady();                       // MSAds: is a rewarded ad loaded?
  @JavascriptInterface public void show(String adId, String rewardKey);// MSAds: show it
}, "MSAds");
// after the ad closes, on the UI thread:
web.evaluateJavascript("window.__msAdResult('" + adId + "', true)", null);   // true ONLY if the reward condition was met

web.addJavascriptInterface(new Object() {
  @JavascriptInterface public void purchase(String sku);               // MSBilling
}, "MSBilling");
web.evaluateJavascript("window.__msBillingResult('" + sku + "', true, '" + purchaseToken + "')", null);
```

Rules enforced by `src/sim/monetization.js`: rewards are granted **only** after the provider reports completion; offline ⇒ no reward; 60 s cool-down and 10 rewarded ads per day; ads are never forced; purchases credit gems / packs only on success. SKUs: `gems_small`, `gems_medium`, `gems_large`, `remove_ads`, and the content packs in `PACKS` (`pack_*`).

Cafe Bazaar (Poolakey), Adivery, Tapsell, Myket billing: each needs its Maven artifact, a manifest entry and the `INTERNET`/billing permissions — none of that is present in the delivered APK. Add the SDK, implement the two interfaces above, rebuild with `--mon=native`, and re-test on a device.

**Store text consequence:** the listings in `Store/` say "no ads, no in-app purchases" because that is what the delivered APK does. Change them if you ship a native build.
