// Phone / browser alerts (OneSignal web push).
// Any element with  data-alerts  becomes a "Get alerts" button; [data-alerts-label] inside it shows the state.
// An element with  data-alerts-help  is shown to iPhone/iPad visitors who first need to add the site to their Home Screen.
window.OneSignalDeferred = window.OneSignalDeferred || [];
(function () {
  const APP_ID = "c6e3971d-1c90-444e-9675-8e112888229f";
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  const needsHomeScreen = isIOS && !standalone;
  let OS = null, busy = false, failed = false;

  const btns = () => [...document.querySelectorAll("[data-alerts]")];
  function setLabel(text, on) {
    btns().forEach(b => {
      const l = b.querySelector("[data-alerts-label]") || b;
      l.textContent = text; b.classList.toggle("alerts-on", !!on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function showHelp(show) { document.querySelectorAll("[data-alerts-help]").forEach(h => { h.hidden = !show; }); }
  function update() {
    if (needsHomeScreen) { setLabel("Get alerts"); return; }
    if (failed) { setLabel("Alerts coming soon"); return; }
    if (!OS) { setLabel("Get alerts"); return; }
    if (!OS.Notifications.isPushSupported()) { setLabel("Alerts not available here"); return; }
    const on = OS.User.PushSubscription.optedIn && OS.Notifications.permission;
    setLabel(on ? "Alerts are on ✓" : "Get alerts", on);
    try { if (on) localStorage.setItem("jg-alerts-on", "1"); else localStorage.removeItem("jg-alerts-on"); } catch (e) {}
  }

  async function click(ev) {
    ev.preventDefault();
    if (busy) return;
    if (needsHomeScreen && window.showInstallGuide) { window.showInstallGuide(); return; }
    if (needsHomeScreen) { showHelp(true); const h = document.querySelector("[data-alerts-help]"); h && h.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (failed) { alert("Alerts aren't switched on yet. Please check back soon."); return; }
    if (!OS) { setLabel("Loading…"); setTimeout(update, 4000); return; }
    if (!OS.Notifications.isPushSupported()) { showHelp(isIOS); return; }
    busy = true;
    try {
      const on = OS.User.PushSubscription.optedIn && OS.Notifications.permission;
      if (on) {
        if (confirm("Turn off alerts from Jacob Gold?")) await OS.User.PushSubscription.optOut();
      } else {
        if (!OS.Notifications.permission) await OS.Notifications.requestPermission();
        if (OS.Notifications.permission) await OS.User.PushSubscription.optIn();
        else alert("Alerts are blocked in this browser's settings. To turn them on, allow notifications for jgoldmedia.com in your settings, then try again.");
      }
    } catch (e) { /* user closed the prompt */ }
    busy = false; update();
  }

  document.addEventListener("click", ev => { const b = ev.target.closest("[data-alerts]"); if (b) click(ev); });
  document.addEventListener("DOMContentLoaded", update);

  if (!needsHomeScreen) {
    const s = document.createElement("script");
    s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js"; s.defer = true;
    s.onerror = () => { failed = true; update(); };
    document.head.appendChild(s);
    OneSignalDeferred.push(async function (OneSignal) {
      try {
        await OneSignal.init({ appId: APP_ID, serviceWorkerPath: "/OneSignalSDKWorker.js", serviceWorkerParam: { scope: "/" }, notifyButton: { enable: false } });
      } catch (e) { failed = true; update(); return; }
      OS = OneSignal; update();
      OneSignal.User.PushSubscription.addEventListener("change", update);
      OneSignal.Notifications.addEventListener("permissionChange", update);
    });
  }
})();
