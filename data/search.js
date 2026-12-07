// Site search: videos, podcasts, articles (including the full text of articles hosted on this site),
// experience, live shows and page sections. Loaded after the homepage's main script.
(function () {
  const $ = id => document.getElementById(id);
  const dlg = $("search"), input = $("searchInput"), out = $("searchResults"), note = $("searchNote");
  if (!dlg) return;
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'");
  const escH = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const dateTxt = d => { try { return fmtDate(d); } catch (e) { return d || ""; } };

  // ---- Build the index ----
  const items = [];
  const add = o => { o.hay = norm([o.title, o.sub, o.text].join(" ")); o.thay = norm(o.title); items.push(o); };

  (typeof eps !== "undefined" ? eps : []).forEach(e => add({
    type: "Video", title: `${show(e)} · ${e.title}`,
    sub: [dateTxt(e.date), e.role, (typeof SPORTS !== "undefined" && SPORTS[e.sport]) || ""].filter(Boolean).join(" · "),
    text: [e.blurb, e.sport, e.short ? "short clip" : "episode video"].join(" "),
    go: () => { close(); openPlayer(e); }
  }));
  add({ type: "Podcast", title: "Bench Banter", sub: "Jacob's weekly podcast · Mondays 10–11 AM ET on CommRadio", text: "bench banter podcast spotify commradio live weekly", go: () => jump("podcast") });
  (typeof POD_EPS !== "undefined" ? POD_EPS : []).forEach(p => add({
    type: "Podcast", title: `${p.show || "CommRadio"} · ${p.title}`, sub: [dateTxt(p.date), p.role].filter(Boolean).join(" · "), text: p.desc + " podcast episode spotify",
    go: () => {
      close(); const grid = $("podGrid"); if (grid) { grid.classList.remove("clip"); grid.dataset.open = "1"; const m = grid.nextElementSibling; if (m && m.classList.contains("more")) m.hidden = true; }
      const box = document.querySelector(`.pep-actions[data-id="${p.id}"]`); if (!box) return jump("podcast");
      const card = box.closest(".pep"); card.scrollIntoView({ behavior: "smooth", block: "center" });
      const b = box.querySelector(".pep-play"); if (b) b.click();
      card.classList.add("hit"); setTimeout(() => card.classList.remove("hit"), 2200);
    }
  }));
  const ART = (window.ARTICLES || []).slice();
  if (!ART.some(a => /rory-story/.test(a.url))) ART.push({ url: "writing/rory-story.html", outlet: "Original", title: "The Rory Story", desc: "Rory McIlroy's highs and lows from his 2010 PGA Tour debut to the 2025 Masters and a career grand slam.", dateLabel: "Long read" });
  const artItems = ART.map(a => {
    const o = { type: "Article", title: a.title, sub: [a.outlet, a.dateLabel || dateTxt(a.date)].filter(Boolean).join(" · "), text: a.desc, href: a.url, ext: /^https?:/.test(a.url) };
    add(o); return o;
  });
  document.querySelectorAll("#experience .job").forEach(job => {
    const h = job.querySelector("h3"); if (!h) return;
    add({ type: "Experience", title: h.textContent.trim(), sub: [...job.querySelectorAll(".org")].map(x => x.textContent.trim()).join(" · "), text: job.textContent, go: () => { close(); job.scrollIntoView({ behavior: "smooth", block: "start" }); job.classList.add("hit"); setTimeout(() => job.classList.remove("hit"), 2200); } });
  });
  if (window.liveSchedule) {
    window.liveSchedule(new Date(), 6).forEach(s => add({ type: "Live", title: s.title, sub: `${window.liveFmt.day(s)} · ${window.liveFmt.range(s)} ET${s.youtube ? " · YouTube" : " · CommRadio"}`, text: (s.note || "") + " live show listen watch schedule", href: "live/", newTab: true }));
  }
  [["Watch: episodes & clips", "work", "videos episodes clips 360 sports sports night ripken report"],
   ["Podcasts", "podcast", "podcast bench banter commradio spotify"],
   ["Writing", "writing", "articles writing stories bylines"],
   ["Social", "social", "instagram x twitter posts social"],
   ["Experience", "experience", "resume experience jobs cbs espn"],
   ["About Jacob", "about", "about bio education penn state skills"],
   ["Contact Jacob", "contact", "contact email phone message hire internship form"]]
    .forEach(([t, id, words]) => add({ type: "Page", title: t, sub: "Section on this page", text: words, go: () => jump(id) }));
  [["Know Jacob? trivia", "know", "game quiz trivia about jacob career daily questions streak"], ["Daily Sports Trivia", "daily", "game quiz trivia daily sports questions streak"],
   ["Headline Scramble", "scramble", "game word puzzle scramble headlines"], ["CFP Pick'em", "bracket", "game college football playoff bracket picks pickem predictions"]]
    .forEach(([t, id, words]) => add({ type: "Game", title: t, sub: "Play on jgoldmedia.com", text: words + " play", href: "play/#" + id }));
  (window.PHOTO_ALBUMS || []).forEach(a => {
    const ps = (window.PHOTOS || []).filter(p => p.album === a.id); if (!ps.length) return;
    add({ type: "Photos", title: `Photos · ${a.title}`, sub: `${a.sub} · ${ps.length} photo${ps.length === 1 ? "" : "s"}`, text: "photos pictures gallery " + ps.map(p => p.caption).join(" "), href: "photos/#" + a.id });
  });
  add({ type: "Game", title: "Rewards", sub: "Season race, signed photo and Visa gift card", text: "rewards points giveaway prizes visa gift card signed photo season race standings accuracy streak invite friends referral honor roll leaderboard sign up", href: "rewards/" });
  add({ type: "Page", title: "Work Tracker", sub: "Live count of articles, interviews and podcasts", text: "tracker work count articles interviews podcasts ripken report guests latest new", href: "tracker/" });
  add({ type: "Page", title: "Pick Tracker", sub: "Every on-air pick, graded", text: "picks predictions tracker record betting bets graded hits misses tally nfl nba nhl college football frenzy", href: "picks/" });
  add({ type: "Page", title: "Listen Live", sub: "Live shows, schedule and alerts", text: "live listen watch radio alerts notifications schedule", href: "live/", newTab: true });

  function jump(id) { close(); const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }

  // Full text of articles hosted on this site, fetched the first time search opens
  let textLoaded = false;
  function loadArticleText() {
    if (textLoaded) return; textLoaded = true;
    const local = artItems.filter(o => !o.ext);
    note.textContent = "Also searching inside articles…";
    Promise.all(local.map(o => fetch(o.href).then(r => r.ok ? r.text() : "").then(html => {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const body = doc.querySelector("article") || doc.body;
      if (body) { o.full = norm(body.textContent); }
    }).catch(() => {}))).then(() => { note.textContent = ""; run(); });
  }

  // ---- Search ----
  const ORDER = ["Live", "Video", "Podcast", "Article", "Photos", "Game", "Experience", "Page"];
  const LABEL = { Live: "Live shows", Video: "Videos", Podcast: "Podcasts", Article: "Articles", Experience: "Experience", Game: "Games", Photos: "Photos", Page: "On this site" };
  function snippet(o, words) {
    if (!o.full) return "";
    const i = Math.min(...words.map(w => { const k = o.full.indexOf(w); return k < 0 ? Infinity : k; }));
    if (!isFinite(i) || o.thay.includes(words[0])) return "";
    const s = Math.max(0, i - 50);
    return (s ? "…" : "") + o.full.slice(s, i + 90).trim() + "…";
  }
  function mark(s, words) {
    let h = escH(s);
    words.forEach(w => { if (w.length < 2) return; const re = new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"); h = h.replace(re, "<mark>$1</mark>"); });
    return h;
  }
  let shown = [];
  function run() {
    const q = norm(input.value).trim();
    if (!q) { out.innerHTML = `<p class="s-hint">Try <button type="button" data-q="Penn State">Penn State</button><button type="button" data-q="Ripken">Ripken</button><button type="button" data-q="hockey">hockey</button><button type="button" data-q="golf">golf</button><button type="button" data-q="NFL">NFL</button><button type="button" data-q="Bench Banter">Bench Banter</button></p>`; shown = []; return; }
    const words = q.split(/\s+/).filter(Boolean);
    const scored = [];
    items.forEach(o => {
      const hay = o.full ? o.hay + " " + o.full : o.hay;
      if (!words.every(w => hay.includes(w))) return;
      let sc = 0; words.forEach(w => { if (o.thay.includes(w)) sc += 10; if (o.thay.startsWith(w)) sc += 5; if (o.hay.includes(w)) sc += 2; });
      scored.push({ o, sc, snip: o.hay.includes(words[0]) ? "" : snippet(o, words) });
    });
    if (!scored.length) { out.innerHTML = `<p class="s-none">No results for “${escH(input.value.trim())}”. Try a team, a sport, a show or a player's name.</p>`; shown = []; return; }
    scored.sort((a, b) => b.sc - a.sc);
    shown = [];
    out.innerHTML = ORDER.map(t => {
      const g = scored.filter(x => x.o.type === t).slice(0, t === "Video" ? 12 : 10); if (!g.length) return "";
      return `<div class="s-group"><h3>${LABEL[t]} <span>${scored.filter(x => x.o.type === t).length}</span></h3>` + g.map(x => {
        const i = shown.push(x.o) - 1, o = x.o;
        const attrs = o.href ? `href="${escH(o.href)}"${o.ext || o.newTab ? ' target="_blank" rel="noopener"' : ""}` : `href="#" data-i="${i}"`;
        return `<a class="s-item" ${attrs}><span class="s-type">${o.type}</span><span class="s-title">${mark(o.title, words)}${o.ext ? " ↗" : ""}</span><span class="s-sub">${mark(o.sub, words)}</span>${x.snip ? `<span class="s-snip">${mark(x.snip, words)}</span>` : ""}</a>`;
      }).join("") + `</div>`;
    }).join("");
  }

  // ---- Open / close ----
  let lastFocus = null;
  function open() {
    lastFocus = document.activeElement; dlg.hidden = false; document.body.style.overflow = "hidden";
    setTimeout(() => input.focus(), 20); run(); loadArticleText();
  }
  function close() { dlg.hidden = true; document.body.style.overflow = ""; if (location.hash === "#search") history.replaceState(null, "", location.pathname); lastFocus && lastFocus.focus && lastFocus.focus(); }
  document.querySelectorAll("[data-search-open]").forEach(b => b.addEventListener("click", ev => { ev.preventDefault(); open(); }));
  $("searchClose").addEventListener("click", close);
  dlg.addEventListener("click", ev => { if (ev.target === dlg) close(); });
  input.addEventListener("input", run);
  out.addEventListener("click", ev => {
    const hint = ev.target.closest("[data-q]"); if (hint) { input.value = hint.dataset.q; run(); input.focus(); return; }
    const a = ev.target.closest("a.s-item"); if (!a) return;
    if (a.dataset.i !== undefined) { ev.preventDefault(); const o = shown[+a.dataset.i]; o && o.go && o.go(); }
    else if (!a.target) close();
  });
  input.addEventListener("keydown", ev => { if (ev.key === "Enter") { const first = out.querySelector("a.s-item"); if (first) first.click(); } });
  document.addEventListener("keydown", ev => {
    if (ev.key === "Escape" && !dlg.hidden) close();
    const typing = /input|textarea|select/i.test((ev.target.tagName || "")) || ev.target.isContentEditable;
    if (dlg.hidden && ((ev.key === "/" && !typing) || ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k"))) { ev.preventDefault(); open(); }
  });
  if (location.hash === "#search") open();
})();
