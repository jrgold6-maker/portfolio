// College Football Playoff Pick'em for jgoldmedia.com/play
// status "pending" shows a countdown to the reveal; "open" lets visitors make picks; "locked" shows picks read-only.
// Tournament: brackets are saved to the leaderboard (supabase/cfp-1-tournament.sql). For fun only, no Rewards points.
// Scoring per correct pick by round: points[]. A pick scores only if the exact team picked wins that game.
// When a game ends, set win: "a" or "b" on it. Picks lock at lockAt (first kickoff).
// Each game has two slots: { seed, team } for a set team, or { from: "<game id>" } for the winner of an earlier game.
// Official bracket revealed Sun, Dec 6, 2026 (NCAA.com / ESPN / CBS Sports). Games are ordered so the bracket reads top to bottom:
// Orange Bowl semi = Peach (1 vs 8/9) winner vs Rose (4 vs 5/12) winner; Sugar Bowl semi = Fiesta (2 vs 7/10) winner vs Cotton (3 vs 6/11) winner.
window.BRACKET = {
  id: "cfp-2026",
  title: "2026–27 College Football Playoff",
  status: "locked",
  lockAt: "2026-12-19T01:00:00Z",      // Fri, Dec 18, 8 PM ET: Indiana at BYU kickoff
  points: [10, 20, 40, 80],
  host: { name: "Jacob Gold", picks: { fr1: "b", fr2: "a", fr3: "a", fr4: "b", qf1: "a", qf2: "b", qf3: "a", qf4: "a", sf1: "a", sf2: "b", ncg: "a" } },
  reveal: "2026-12-06T12:00",          // Eastern time
  revealText: "The bracket is revealed Sunday, Dec 6. Come back Sunday afternoon to make your picks.",
  rounds: [
    { name: "First round", games: [
      { id: "fr1", label: "Fri, Dec 18 · Provo",     a: { seed: 8, team: "BYU" },       b: { seed: 9, team: "Indiana" }, win: "a" },
      { id: "fr2", label: "Sat, Dec 19 · Austin",    a: { seed: 5, team: "Texas" },     b: { seed: 12, team: "Boise State" }, win: "a" },
      { id: "fr3", label: "Sat, Dec 19 · Miami Gardens", a: { seed: 7, team: "Miami" }, b: { seed: 10, team: "Texas Tech" }, win: "a" },
      { id: "fr4", label: "Sat, Dec 19 · Knoxville", a: { seed: 6, team: "Tennessee" }, b: { seed: 11, team: "Iowa" }, win: "b" }
    ] },
    { name: "Quarterfinals", games: [
      { id: "qf1", label: "Peach Bowl · Jan 1",  a: { seed: 1, team: "Georgia" },     b: { from: "fr1" } },
      { id: "qf2", label: "Rose Bowl · Jan 1",   a: { seed: 4, team: "Wake Forest" }, b: { from: "fr2" } },
      { id: "qf3", label: "Fiesta Bowl · Dec 30", a: { seed: 2, team: "Utah" },       b: { from: "fr3" } },
      { id: "qf4", label: "Cotton Bowl · Jan 1", a: { seed: 3, team: "Notre Dame" },  b: { from: "fr4" } }
    ] },
    { name: "Semifinals", games: [
      { id: "sf1", label: "Orange Bowl · Jan 14", a: { from: "qf1" }, b: { from: "qf2" } },
      { id: "sf2", label: "Sugar Bowl · Jan 15",  a: { from: "qf3" }, b: { from: "qf4" } }
    ] },
    { name: "National Championship", games: [
      { id: "ncg", label: "Las Vegas · Jan 25", a: { from: "sf1" }, b: { from: "sf2" } }
    ] }
  ]
};
