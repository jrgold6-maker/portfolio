// Jacob Gold Rewards: sign-in and points. Used by /rewards and /play.
// Points are kept on the server (Supabase project ljxejjjnevwmitdhxggm, see supabase/rewards.sql), not in the browser.
// The publishable key below is meant to be public: the database only lets each signed-in player call the rw_* functions.
(function () {
  const SB_URL = "https://ljxejjjnevwmitdhxggm.supabase.co";
  const SB_KEY = "sb_publishable_EznGeuUp6of7pb8WsrPvlQ_VCE_wR3M";
  const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
  const AUTH_KEY = "jg-auth";

  // Invite links look like jgoldmedia.com/rewards/?ref=abc123. Remember the code until the visitor signs up.
  try { const r = new URLSearchParams(location.search).get("ref"); if (r && /^[a-z0-9]{6}$/i.test(r)) localStorage.setItem("jg-ref", r.toLowerCase()); } catch (e) {}

  let clientP;
  function client() {
    if (!clientP) clientP = new Promise((res, rej) => {
      const make = () => res(window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: AUTH_KEY } }));
      if (window.supabase && window.supabase.createClient) return make();
      const s = document.createElement("script"); s.src = LIB; s.onload = make; s.onerror = () => { clientP = null; rej(new Error("Couldn't reach the rewards server. Check your connection and try again.")); };
      document.head.appendChild(s);
    });
    return clientP;
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const hasSession = () => { try { return !!localStorage.getItem(AUTH_KEY); } catch (e) { return false; } };
  const todayET = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

  const ERR = {
    not_enough_points: "You don't have enough points for that prize yet.",
    claim_pending: "You already have a prize request waiting for Jacob's review.",
    already_claimed: "You've already claimed this prize this season.",
    bad_name: "Use 2 to 24 letters, numbers, spaces, periods, apostrophes or hyphens.",
    not_allowed: "This account can't claim prizes. Contact Jacob if you think that's a mistake.",
    no_reward: "That prize isn't available any more.",
    not_signed_in: "Please sign in again.",
    not_joined: "Finish setting up your account first.",
    locked: "Picks are locked. The playoff has started.",
    bad_picks: "Something was wrong with that bracket. Refresh and try again."
  };
  async function rpc(fn, args) {
    const c = await client(); const { data, error } = await c.rpc(fn, args || {});
    if (error) { const code = Object.keys(ERR).find(k => (error.message || "").includes(k)); const e = new Error(code ? ERR[code] : error.message); e.code = code; throw e; }
    return data;
  }

  // Plays made while signed out are saved for the day, and count if the player signs up or signs in the same day
  const loadQ = () => store.get("jg-pending", []).filter(x => x.day === todayET());
  function queue(game, score) { const q = loadQ(); q.push({ game, score: score | 0, day: todayET() }); store.set("jg-pending", q.slice(-10)); }

  window.JGR = {
    LABEL: {
      know: "Know Jacob? daily set", know_perfect: "Perfect 5/5 bonus", trivia: "Daily Sports Trivia", scramble: "Headline Scramble round",
      streak7: "7-day streak bonus", streak30: "30-day streak bonus", referral: "A friend you invited joined", welcome: "Invite welcome bonus", bonus: "Bonus from Jacob",
      accuracy: "Monthly accuracy ranking"
    },
    hasSession, todayET, client,
    async session() { const c = await client(); const { data } = await c.auth.getSession(); return data.session; },
    async sendCode(email) {
      const c = await client();
      const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + "/rewards/" } });
      if (error) throw new Error(/rate|seconds/i.test(error.message) ? "Too many codes were sent. Wait a minute and try again." : error.message);
    },
    async verify(email, token) {
      const c = await client(); const { data, error } = await c.auth.verifyOtp({ email, token, type: "email" });
      if (error) throw new Error(/expired|invalid/i.test(error.message) ? "That code didn't work. Check it, or send a new one." : error.message);
      return data.session;
    },
    async signOut() { const c = await client(); await c.auth.signOut(); },
    me: () => rpc("rw_me"),
    refCode() { try { return localStorage.getItem("jg-ref"); } catch (e) { return null; } },
    join(name) { return rpc("rw_join", { p_name: name, p_ref: this.refCode() }); },
    claim: id => rpc("rw_claim", { p_reward: id }),
    leaderboard: () => rpc("rw_leaderboard"),
    // CFP Pick'em tournament (bragging rights only)
    cfpSave: (id, picks) => rpc("cfp_save", { p_bracket: id, p_picks: picks }),
    cfpMine: id => rpc("cfp_mine", { p_bracket: id }),
    cfpBoard: id => rpc("cfp_board", { p_bracket: id }),
    async rewards() { const c = await client(); const { data, error } = await c.from("rw_rewards").select("id,title,blurb,cost").order("sort"); if (error) throw error; return data || []; },
    // Games call this when a round ends. Returns { earned: [...], season_points, streak } or null when signed out.
    async play(game, score) {
      if (!hasSession()) { queue(game, score); return null; }
      try { return await rpc("rw_play", { p_game: game, p_score: score | 0 }); }
      catch (e) { queue(game, score); return null; }
    },
    pending: loadQ,
    async flush() {
      const q = loadQ(); store.set("jg-pending", []); const out = [];
      for (const x of q) { try { out.push(await rpc("rw_play", { p_game: x.game, p_score: x.score })); } catch (e) {} }
      return out;
    },
    total: list => (list || []).reduce((s, r) => s + ((r && r.earned) || []).reduce((a, e) => a + e.points, 0), 0)
  };
})();
