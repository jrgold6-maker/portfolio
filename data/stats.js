// Resume numbers, shared by the homepage (stats and Experience) and the Know Jacob? quiz.
// base = the number as of asOf. Anything added to the site's lists after asOf (data/episodes.js, data/articles.js, data/interviews.js)
// is counted on top automatically, so these grow as new work goes up. Stats without a list are updated by hand.
window.RESUME_STATS = {
  hosted360:     { base: 7,  asOf: "2026-12-01", list: "EPISODES", match: e => (e.show || "360 Sports") === "360 Sports" && /^Host/.test(e.role || "") },
  psn:           { base: 10, plus: true, asOf: "2026-12-01", list: "EPISODES", match: e => e.show === "Penn State Sports Night" },
  articles:      { base: 35, plus: true, asOf: "2026-12-01", list: "ARTICLES" },
  interviews:    { base: 68, asOf: "2026-12-01", list: "INTERVIEWS" },  // 68 = 53 Ripken League + 10 Landon (LBBN) + 5 Penn State sports for CommRadio; new ones in data/interviews.js add on
  commradioPods: { base: 20, plus: true, asOf: "2026-12-01", list: "POD_EPS", match: p => !p.show },  // CommRadio shows only (resume line)
  podcasts:      { base: 26, plus: true, asOf: "2026-12-01", list: "POD_EPS" },  // 26 = 20 CommRadio podcasts (resume) + 6 Bench Banter episodes on Spotify before Dec 1
  hockeyGames:   { base: 5 },    // Penn State women's hockey games covered as CommRadio insider (update by hand)
  baseballCalls: { base: 3 }     // live Penn State baseball games called (update by hand)
};

window.resumeStat = function (key) {
  const s = window.RESUME_STATS[key]; if (!s) return null;
  let n = s.base;
  if (s.list && s.asOf) n += (window[s.list] || []).filter(x => x.date && x.date > s.asOf && (!s.match || s.match(x))).length;
  return { n, text: n + (s.plus ? "+" : "") };
};

// Fill any <span data-stat="key"> on the page
(function () {
  function fill() { document.querySelectorAll("[data-stat]").forEach(el => { const v = window.resumeStat(el.dataset.stat); if (v) el.textContent = v.text; }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill); else fill();
})();
