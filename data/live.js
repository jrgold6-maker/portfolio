// Live shows: Jacob's live events and podcasts.
// All times are US Eastern (State College) time, 24-hour clock.
//
// To add a one-time event, add a line to "events":
//   { title: "Penn State Women's Hockey vs. Ohio State", start: "2026-12-05T19:00", end: "2026-12-05T21:30", note: "Play-by-play on CommRadio" },
// To skip a week of a weekly show, add the date to its "skip" list.
// After a show, add  replay: "<YouTube video id>"  to its event: an "In case you missed it" card shows for 7 days.
// For a show on YouTube, add  youtube: "<channel id>"  — the channel's live video then plays
// on the homepage and the Live page from 10 minutes before the start until it ends.
// A weekly show can have a one-off "special" for a date (new title, guest, topic).
// "promos" put a big announcement on the homepage and the Live page between "from" and "until".
window.LIVE = {
  // CommRadio's live stream (the same one its SGPlayer plays) and the player itself
  streamUrl: "https://commradio.streamguys1.com/live",
  playerUrl: "https://player.streamguys.com/commradio/sgplayer/index.php?l=layout-standard",
  listenUrl: "https://bellisariostudentmedia.psu.edu/audio/commradio",
  listenLabel: "CommRadio",

  weekly: [
    { title: "Bench Banter", day: 1 /* 0 = Sunday, 1 = Monday */, start: "10:00", end: "11:00",
      note: "Jacob's sports talk podcast, live on CommRadio",
      pastUrl: "https://open.spotify.com/show/3o9YV3AJ97xQkxngqPznv0", skip: ["2026-12-14", "2026-12-21", "2026-12-28"],
      specials: {
        "2026-12-07": { title: "Bench Banter with Harry Lyles Jr.", guest: "Harry Lyles Jr.", note: "Special guest ESPN's Harry Lyles Jr. breaks down the College Football Playoff bracket" }
      } }
  ],

  promos: [
    { from: "2026-12-01T00:00", until: "2026-12-07T11:00",
      kicker: "Special guest · Monday, Dec 7",
      headline: "ESPN's Harry Lyles Jr. joins Bench Banter",
      text: "The College Football Playoff bracket drops Sunday. Monday morning, Harry Lyles Jr., ESPN.com staff writer and longtime co-host of Countdown to GameDay, joins Jacob to break it all down: who got in, who got snubbed and who can win it all.",
      img: "/img/guests/harry-lyles-jr.jpg", imgAlt: "Harry Lyles Jr.", imgCredit: "Photo: ESPN Images",
      link: "https://x.com/harrylylesjr", linkText: "Follow Harry on X",
      when: "Monday, Dec 7 · 10–11 AM ET · Live on CommRadio" }
  ],

  events: [
    { title: "360 Sports", start: "2026-12-02T17:50", end: "2026-12-02T18:20", note: "Jacob hosts, live on the 360 Sports YouTube channel",
      youtube: "UC9QcXGiPFrzhSI8AwrJyUnA", video: "mlkE7ZXurFg", replay: "mlkE7ZXurFg", replayNote: "Jacob hosted 360 Sports live on YouTube. Catch the full show.", watchUrl: "https://www.youtube.com/@360Sports_PSU/streams" },
  ]
};

(function () {
  const TZ = "America/New_York";
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  function parts(date) {
    const p = {}; fmt.formatToParts(date).forEach(x => p[x.type] = x.value);
    return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute };
  }
  // Eastern wall-clock time -> real moment
  function eastern(y, m, d, h, mi) {
    const want = Date.UTC(y, m - 1, d, h, mi);
    let t = want;
    for (let i = 0; i < 3; i++) { const p = parts(new Date(t)); t -= Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - want; }
    return new Date(t);
  }
  function fromString(s) { const [dt, tm] = s.split("T"); const [y, m, d] = dt.split("-").map(Number); const [h, mi] = tm.split(":").map(Number); return eastern(y, m, d, h, mi); }
  const pad = n => String(n).padStart(2, "0");

  // All upcoming (or happening now) shows, soonest first.
  window.liveSchedule = function (now, count) {
    now = now || new Date(); count = count || 8;
    const L = window.LIVE, out = [];
    const today = parts(now);
    for (let k = 0; k < 7 * Math.ceil(count / Math.max(1, L.weekly.length) + 1); k++) {
      const base = new Date(Date.UTC(today.y, today.m - 1, today.d + k, 12));
      const y = base.getUTCFullYear(), m = base.getUTCMonth() + 1, d = base.getUTCDate(), dow = base.getUTCDay();
      const iso = `${y}-${pad(m)}-${pad(d)}`;
      L.weekly.forEach(w => {
        if (w.day !== dow || (w.skip || []).includes(iso)) return;
        const sp = (w.specials || {})[iso] || {};
        out.push({ title: sp.title || w.title, note: sp.note || w.note, guest: sp.guest, special: !!sp.title, pastUrl: w.pastUrl, weekly: true, start: fromString(`${iso}T${w.start}`), end: fromString(`${iso}T${w.end}`) });
      });
    }
    L.events.forEach(e => out.push({ title: e.title, note: e.note, url: e.url, youtube: e.youtube, video: e.video, watchUrl: e.video ? `https://www.youtube.com/watch?v=${e.video}` : e.watchUrl, start: fromString(e.start), end: fromString(e.end) }));
    // Video shows keep the player up 15 minutes past the scheduled end in case they run long
    const until = s => s.youtube ? new Date(+s.end + 15 * 6e4) : s.end;
    return out.filter(s => until(s) > now).sort((a, b) => a.start - b.start).slice(0, count)
      .map(s => Object.assign(s, { live: s.start <= now, soon: !!s.youtube && s.start > now && s.start - now <= 10 * 6e4 }));
  };

  // The announcement to show right now, if any
  window.livePromo = function (now) {
    now = now || new Date();
    return (window.LIVE.promos || []).find(p => fromString(p.from) <= now && now < fromString(p.until)) || null;
  };

  // "In case you missed it": events with  replay: "<YouTube video id>"  that ended in the last few days, newest first
  window.liveRecent = function (now, days) {
    now = now || new Date(); days = days || 7;
    return (window.LIVE.events || []).filter(e => e.replay && fromString(e.end) <= now && now - fromString(e.end) < days * 864e5)
      .map(e => ({ title: e.title, note: e.note, replay: e.replay, replayNote: e.replayNote, start: fromString(e.start), end: fromString(e.end) }))
      .sort((a, b) => b.end - a.end);
  };

  // YouTube player for a channel's current livestream
  // (an event's  video: "<YouTube video id>"  plays that exact stream instead of the channel's)
  window.liveVideoSrc = (id, video) => video
    ? `https://www.youtube.com/embed/${encodeURIComponent(video)}?autoplay=1&mute=1&playsinline=1&rel=0`
    : `https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(id)}&autoplay=1&mute=1&playsinline=1&rel=0`;

  // "Monday, December 7"  /  "10:00 – 11:00 AM"
  const dayF = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "long", month: "long", day: "numeric" });
  const shortDayF = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" });
  const timeF = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
  window.liveFmt = {
    day: s => dayF.format(s.start),
    shortDay: s => shortDayF.format(s.start),
    time: d => timeF.format(d),
    range: s => {
      const a = timeF.format(s.start), b = timeF.format(s.end);
      const am = x => x.slice(-2);
      return am(a) === am(b) ? `${a.slice(0, -3)} – ${b}` : `${a} – ${b}`;
    },
    // "Today", "Tomorrow" or "" (Eastern calendar)
    when: (s, now) => {
      const a = parts(now || new Date()), b = parts(s.start);
      const diff = Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5);
      return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : "";
    },
    // The viewer's own clock time when they're outside Eastern time
    local: s => {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const off = d => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d);
      return off(s.start) === timeF.format(s.start) ? "" : `${off(s.start)} your time`;
    }
  };
})();
