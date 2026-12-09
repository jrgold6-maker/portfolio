// "Add to Home Screen" step-by-step guide for first-time phone visitors.
// Shows once (slides up after a few seconds) on phones that haven't installed the site yet,
// and opens any time via window.showInstallGuide() or a link with  data-install-guide.
// <div id="installGuideInline"></div> on a page renders the guide inline instead (used by /app/).
(function () {
  const ua = navigator.userAgent;
  const forced = new URLSearchParams(location.search).get("device");   // /app/?device=iphone or android
  const isIOS = forced ? forced === "iphone" : /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = forced ? forced === "android" : /Android/i.test(ua);
  const inApp = !forced && /Instagram|FBAN|FBAV|FB_IAB|Twitter|TikTok|LinkedInApp|Snapchat|GSA\//i.test(ua);
  const iosChrome = !forced && isIOS && /CriOS/.test(ua), iosFirefox = !forced && isIOS && /FxiOS/.test(ua), iosEdge = !forced && isIOS && /EdgiOS/.test(ua);
  const standalone = !forced && navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  const mobile = isIOS || isAndroid;
  const title = (document.querySelector('meta[name="apple-mobile-web-app-title"]') || {}).content || "Jgold Media";
  const ICON = "/img/icon.jpg";
  let deferred = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; render(); });

  // ---------- Pictures ----------
  const W = (inner, h = 150) => `<svg viewBox="0 0 300 ${h}" role="img" aria-hidden="true" class="ig-art">${inner}</svg>`;
  const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#f2b33d" stroke-width="4"><animate attributeName="r" values="${r};${r + 5};${r}" dur="1.6s" repeatCount="indefinite"/></circle>`;
  const shareIcon = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#1d4ed8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M-8 -2 V12 H8 V-2"/><path d="M0 4 V-14"/><path d="M-6 -8 L0 -14 L6 -8"/></g>`;
  const art = {
    safariBar: W(`<rect x="10" y="20" width="280" height="110" rx="16" fill="#f4f4f6" stroke="#d0d0d6"/>
      <rect x="24" y="34" width="252" height="30" rx="10" fill="#fff" stroke="#d0d0d6"/><text x="150" y="54" font-size="13" text-anchor="middle" fill="#333" font-family="system-ui">jgoldmedia.com</text>
      <g fill="#1d4ed8" font-family="system-ui"><text x="40" y="104" font-size="24">‹</text><text x="88" y="104" font-size="24" fill="#bbb">›</text></g>
      ${shareIcon(150, 96)}${ring(150, 95, 22)}<text x="232" y="104" font-size="22" fill="#1d4ed8" font-family="system-ui">•••</text>`),
    safariMore: W(`<rect x="10" y="20" width="280" height="110" rx="16" fill="#f4f4f6" stroke="#d0d0d6"/>
      <rect x="24" y="34" width="200" height="30" rx="10" fill="#fff" stroke="#d0d0d6"/><text x="124" y="54" font-size="13" text-anchor="middle" fill="#333" font-family="system-ui">jgoldmedia.com</text>
      <text x="248" y="57" font-size="24" fill="#1d4ed8" font-family="system-ui" text-anchor="middle">•••</text>${ring(248, 48, 20)}
      <rect x="120" y="76" width="160" height="44" rx="10" fill="#fff" stroke="#d0d0d6"/>${shareIcon(144, 98, .8)}<text x="164" y="104" font-size="15" fill="#111" font-family="system-ui">Share</text>`),
    menu: W(`<rect x="30" y="8" width="240" height="160" rx="14" fill="#fff" stroke="#d0d0d6"/>
      <g font-family="system-ui" font-size="15" fill="#111"><text x="50" y="40">Copy</text><text x="50" y="76">Add to Favorites</text><text x="50" y="148" fill="#888">Find on Page</text></g>
      <line x1="30" y1="54" x2="270" y2="54" stroke="#eee"/><line x1="30" y1="90" x2="270" y2="90" stroke="#eee"/><line x1="30" y1="126" x2="270" y2="126" stroke="#eee"/>
      <rect x="34" y="93" width="232" height="30" rx="6" fill="#fff6dd"/><text x="50" y="113" font-size="15" font-weight="600" fill="#111" font-family="system-ui">Add to Home Screen</text>
      <g transform="translate(236 108)" fill="none" stroke="#111" stroke-width="2"><rect x="-10" y="-10" width="20" height="20" rx="5"/><path d="M0 -5 V5 M-5 0 H5"/></g>${ring(236, 108, 18)}`, 176),
    add: W(`<rect x="10" y="10" width="280" height="130" rx="14" fill="#fff" stroke="#d0d0d6"/>
      <g font-family="system-ui" font-size="15"><text x="28" y="40" fill="#1d4ed8">Cancel</text><text x="146" y="40" text-anchor="middle" font-weight="600" font-size="13" fill="#111">Add to Home Screen</text><text x="262" y="40" text-anchor="end" font-weight="700" fill="#1d4ed8">Add</text></g>${ring(248, 35, 22)}
      <image href="${ICON}" x="28" y="60" width="48" height="48" preserveAspectRatio="xMidYMid slice" clip-path="inset(0 round 11px)"/><text x="90" y="82" font-size="15" fill="#111" font-family="system-ui">${title}</text><text x="90" y="102" font-size="12" fill="#888" font-family="system-ui">jgoldmedia.com</text>
      <text x="28" y="130" font-size="13" fill="#111" font-family="system-ui">Open as Web App</text><rect x="232" y="116" width="40" height="22" rx="11" fill="#34c759"/><circle cx="261" cy="127" r="9" fill="#fff"/>`),
    home: W(`<rect x="60" y="4" width="180" height="160" rx="22" fill="#1b2a4a"/>
      ${[0, 1, 2, 3].map(i => `<rect x="${80 + i * 38}" y="22" width="28" height="28" rx="7" fill="#33456b"/>`).join("")}
      ${[0, 1, 2].map(i => `<rect x="${80 + i * 38}" y="66" width="28" height="28" rx="7" fill="#33456b"/>`).join("")}
      <image href="${ICON}" x="194" y="66" width="28" height="28" preserveAspectRatio="xMidYMid slice"/>${ring(208, 80, 22)}
      <text x="208" y="108" font-size="9" fill="#fff" text-anchor="middle" font-family="system-ui">${title}</text>`, 168),
    bell: W(`<rect x="40" y="38" width="220" height="64" rx="14" fill="#0b1220"/><text x="150" y="78" font-size="20" fill="#fff" text-anchor="middle" font-family="system-ui" font-weight="700">🔔 Get alerts</text>${ring(150, 70, 44)}
      <text x="150" y="128" font-size="13" fill="#555" text-anchor="middle" font-family="system-ui">then tap Allow</text>`, 140),
    chromeShare: W(`<rect x="10" y="20" width="280" height="56" rx="12" fill="#f4f4f6" stroke="#d0d0d6"/><rect x="22" y="32" width="210" height="32" rx="16" fill="#fff" stroke="#d0d0d6"/>
      <text x="127" y="53" font-size="13" text-anchor="middle" fill="#333" font-family="system-ui">jgoldmedia.com</text>${shareIcon(258, 50, .9)}${ring(258, 48, 20)}
      <text x="150" y="118" font-size="13" fill="#555" text-anchor="middle" font-family="system-ui">The Share button is at the right end of the address bar</text>`, 140),
    androidMenu: W(`<rect x="10" y="20" width="280" height="56" rx="12" fill="#f4f4f6" stroke="#d0d0d6"/><rect x="22" y="32" width="220" height="32" rx="16" fill="#fff" stroke="#d0d0d6"/>
      <text x="132" y="53" font-size="13" text-anchor="middle" fill="#333" font-family="system-ui">jgoldmedia.com</text><text x="268" y="56" font-size="22" text-anchor="middle" fill="#333" font-family="system-ui">⋮</text>${ring(266, 48, 18)}
      <rect x="120" y="86" width="168" height="44" rx="8" fill="#fff" stroke="#d0d0d6"/><text x="134" y="113" font-size="14" fill="#111" font-family="system-ui" font-weight="600">Add to Home screen</text>`, 140),
    inApp: W(`<rect x="10" y="20" width="280" height="56" rx="12" fill="#f4f4f6" stroke="#d0d0d6"/><text x="30" y="54" font-size="15" fill="#333" font-family="system-ui">jgoldmedia.com</text>
      <text x="262" y="56" font-size="22" text-anchor="middle" fill="#333" font-family="system-ui">•••</text>${ring(262, 48, 20)}
      <rect x="110" y="86" width="178" height="44" rx="8" fill="#fff" stroke="#d0d0d6"/><text x="124" y="113" font-size="14" fill="#111" font-family="system-ui" font-weight="600">Open in ${isIOS ? "Safari" : "browser"}</text>`, 140)
  };

  // ---------- Steps for each kind of phone ----------
  function steps() {
    const last = [
      { art: art.home, h: `Open ${title} from your Home Screen`, p: "It works like an app now, with no address bar. Always open it from this icon." },
      { art: art.bell, h: "Tap “Get alerts”, then “Allow”", p: "You'll get a notice 30 minutes before Jacob goes live and when he posts new work. That's it!" }
    ];
    if (inApp) return [
      { art: art.inApp, h: "First, open this page in your phone's browser", p: `You're inside an app's browser (like Instagram or X). Tap the ••• or ⋮ menu and choose “Open in ${isIOS ? "Safari" : "browser"}”.`, pick: true },
      ...(isIOS ? iosSafari() : android()), ...last
    ];
    if (isIOS && (iosChrome || iosEdge)) return [
      { art: art.chromeShare, h: "Tap the Share button", p: "In Chrome, it's the square with an arrow, at the right end of the address bar at the top." },
      { art: art.menu, h: "Tap “Add to Home Screen”", p: "Scroll down the list if you don't see it right away." },
      { art: art.add, h: "Tap “Add”", p: "Top right corner." }, ...last
    ];
    if (isIOS && iosFirefox) return [
      { art: art.safariMore, h: "Tap the ☰ or ••• menu, then “Share”", p: "Firefox keeps Share inside its menu at the bottom of the screen." },
      { art: art.menu, h: "Tap “Add to Home Screen”", p: "Scroll down the list if you don't see it right away." },
      { art: art.add, h: "Tap “Add”", p: "Top right corner." }, ...last
    ];
    if (isIOS) return [...iosSafari(), ...last];
    return [...android(), ...last.slice(0, 1).map(s => ({ ...s, p: "It opens like an app. Use this icon from now on." })), last[1]];
    function iosSafari() {
      return [
        { art: art.safariBar, h: "Tap the Share button", p: "It's the square with an arrow pointing up, at the bottom of Safari. Don't see it? Tap ••• first, then “Share”." },
        { art: art.menu, h: "Tap “Add to Home Screen”", p: "Scroll down the list if you don't see it. You may need to tap “View More” first." },
        { art: art.add, h: "Tap “Add”", p: "If you see “Open as Web App”, leave it on. Then tap Add in the top right corner." }
      ];
    }
    function android() {
      return [
        { art: art.androidMenu, h: "Tap ⋮, then “Add to Home screen”", p: "The ⋮ menu is in the top right of Chrome. On some phones it says “Install app”.", install: true },
        { art: art.add, h: "Tap “Add” or “Install”", p: "Your phone may ask you to confirm once more." }
      ];
    }
  }

  // ---------- UI ----------
  const css = `
  .ig-back{position:fixed;inset:0;z-index:90;background:rgba(4,7,14,.55);display:flex;align-items:flex-end;justify-content:center}
  .ig-back[hidden]{display:none}
  .ig{width:min(480px,100%);max-height:92dvh;overflow:auto;background:#fff;color:#111;border-radius:22px 22px 0 0;padding:18px 20px calc(18px + env(safe-area-inset-bottom,0px));font-family:"Atkinson Hyperlegible",system-ui,-apple-system,sans-serif;box-shadow:0 -10px 40px rgba(0,0,0,.35);animation:igUp .35s ease}
  @keyframes igUp{from{transform:translateY(100%)}to{transform:none}}
  @media (prefers-reduced-motion:reduce){.ig{animation:none}.ig-art animate{display:none}}
  .ig-inline .ig{border-radius:18px;box-shadow:none;border:2px solid #e3e0d6;animation:none;max-height:none}
  .ig-head{display:flex;gap:12px;align-items:center;margin-bottom:6px}
  .ig-head img{width:44px;height:44px;border-radius:11px;flex:none}
  .ig-head b{font-size:20px;line-height:1.2}
  .ig-close{margin-left:auto;background:none;border:0;font-size:28px;line-height:1;color:#666;cursor:pointer;padding:4px 8px}
  .ig-why{margin:2px 0 12px;color:#444;font-size:17px}
  .ig-step{text-align:center}
  .ig-num{display:inline-block;background:#0b1220;color:#fff;border-radius:999px;padding:3px 12px;font-size:14px;font-weight:700;letter-spacing:.04em}
  .ig-step h3{font-size:24px;margin:10px 0 6px;line-height:1.2}
  .ig-step p{font-size:18px;color:#333;margin:0 0 6px;line-height:1.45}
  .ig-art{width:100%;max-width:330px;height:auto;margin:8px auto 4px;display:block}
  .ig-dots{display:flex;gap:6px;justify-content:center;margin:12px 0}
  .ig-dots i{width:8px;height:8px;border-radius:50%;background:#d6d2c6}.ig-dots i.on{background:#f2b33d;width:22px;border-radius:5px}
  .ig-nav{display:flex;gap:10px}
  .ig-btn{flex:1;min-height:56px;border-radius:14px;border:2px solid #0b1220;background:#fff;color:#0b1220;font-size:19px;font-weight:700;cursor:pointer;font-family:inherit}
  .ig-btn.pri{background:#f2b33d;border-color:#1a1204;color:#1a1204}
  .ig-later{display:block;margin:12px auto 0;background:none;border:0;color:#555;font-size:16px;text-decoration:underline;cursor:pointer;font-family:inherit}
  .ig-links{display:flex;justify-content:center;gap:24px;flex-wrap:wrap}.ig-links .ig-later{margin:12px 0 0}
  .ig-done{text-align:center;padding:10px 0}.ig-done h3{font-size:24px;margin:8px 0}`;
  let i = 0, host = null, inline = false;
  function mount() {
    if (host) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const spot = document.getElementById("installGuideInline");
    host = document.createElement("div");
    if (spot) { inline = true; host.className = "ig-inline"; spot.appendChild(host); }
    else { host.className = "ig-back"; host.hidden = true; host.addEventListener("click", e => { if (e.target === host) close(); }); document.body.appendChild(host); }
  }
  function render() {
    if (!host) return;
    if (standalone) { host.innerHTML = `<div class="ig" role="dialog" aria-label="Add to Home Screen"><div class="ig-done"><img src="${ICON}" alt="" width="56" height="56" style="border-radius:13px"><h3>You're all set ✓</h3><p class="ig-why">You opened ${title} from your Home Screen. Tap “Get alerts” anywhere on the site to turn on notifications.</p></div></div>`; return; }
    if (!mobile) { host.innerHTML = `<div class="ig" role="dialog" aria-label="Add to Home Screen"><div class="ig-head"><img src="${ICON}" alt=""><b>Get alerts on your phone</b></div><p class="ig-why">Open <b>jgoldmedia.com/app</b> on your iPhone or Android phone and follow the steps there. On this computer, just click “Get alerts”. No installing needed.</p></div>`; return; }
    const S = steps(); i = Math.max(0, Math.min(i, S.length - 1)); const s = S[i];
    const installBtn = s.install && deferred ? `<button class="ig-btn pri ig-install" type="button">Install now</button>` : "";
    host.innerHTML = `<div class="ig" role="dialog" aria-modal="${!inline}" aria-label="How to add ${title} to your Home Screen">
      <div class="ig-head"><img src="${ICON}" alt=""><b>Add ${title} to your Home Screen</b>${inline ? "" : `<button class="ig-close" type="button" aria-label="Close">×</button>`}</div>
      ${i === 0 ? `<p class="ig-why">One tap to listen live, plus alerts before every show. Takes about 30 seconds.</p>` : ""}
      <div class="ig-step"><span class="ig-num">Step ${i + 1} of ${S.length}</span>${s.art}<h3>${s.h}</h3><p>${s.p}</p>${installBtn}</div>
      <div class="ig-dots">${S.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
      <div class="ig-nav">${i > 0 ? `<button class="ig-btn ig-prev" type="button">Back</button>` : ""}<button class="ig-btn pri ig-next" type="button">${i < S.length - 1 ? "Next" : "Got it"}</button></div>
      ${inline ? "" : `<div class="ig-links"><button class="ig-later" type="button">Maybe later</button><button class="ig-later ig-have" type="button">I already get alerts</button></div>`}</div>`;
    const q = c => host.querySelector(c);
    q(".ig-next").onclick = () => { if (i < S.length - 1) { i++; render(); } else close(); };
    if (q(".ig-prev")) q(".ig-prev").onclick = () => { i--; render(); };
    if (q(".ig-close")) q(".ig-close").onclick = close;
    if (q(".ig-later")) q(".ig-later").onclick = () => { remember(14); close(); };
    if (q(".ig-have")) q(".ig-have").onclick = () => { remember(3650); try { localStorage.setItem("jg-alerts-on", "1"); } catch (e) {} close(); };
    if (q(".ig-install")) q(".ig-install").onclick = async () => { deferred.prompt(); const r = await deferred.userChoice.catch(() => null); deferred = null; if (r && r.outcome === "accepted") { i = S.length - 2; } render(); };
  }
  function remember(days) { try { localStorage.setItem("jg-install-snooze", String(Date.now() + days * 864e5)); } catch (e) {} }
  function snoozed() { try { return Date.now() < +(localStorage.getItem("jg-install-snooze") || 0); } catch (e) { return false; } }
  // Already subscribed in this browser (or said so): never slide the guide up on its own
  function subscribed() {
    try { if (localStorage.getItem("jg-alerts-on") === "1") return true; } catch (e) {}
    try { if (window.Notification && Notification.permission === "granted") return true; } catch (e) {}
    return /[?&]from=alert\b/.test(location.search);
  }
  function open() { mount(); i = 0; render(); if (!inline) { host.hidden = false; document.body.style.overflow = "hidden"; const b = host.querySelector(".ig-next"); b && b.focus(); } }
  function close() { if (inline || !host) return; host.hidden = true; document.body.style.overflow = ""; if (!snoozed()) remember(14); }
  window.showInstallGuide = open;
  document.addEventListener("keydown", e => { if (e.key === "Escape" && host && !host.hidden && !inline) close(); });
  document.addEventListener("click", e => { const a = e.target.closest("[data-install-guide]"); if (a) { e.preventDefault(); open(); } });
  function boot() {
    if (document.getElementById("installGuideInline")) { mount(); render(); return; }
    // First-time phone visitors: slide up once after a few seconds, then wait two weeks before asking again
    if (mobile && !standalone && !snoozed() && !subscribed() && !document.body.hasAttribute("data-no-install-prompt")) setTimeout(() => { if (!document.querySelector(".player:not([hidden]), .search:not([hidden])")) open(); }, 6000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
