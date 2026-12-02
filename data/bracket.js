// College Football Playoff Pick'em for jgoldmedia.com/play
// status "pending" shows a countdown to the reveal; "open" lets visitors make picks; "locked" shows picks read-only.
// Each game has two slots: { seed, team } for a set team, or { from: "<game id>" } for the winner of an earlier game.
window.BRACKET = {
  title: "2026–27 College Football Playoff",
  status: "pending",
  reveal: "2026-12-06T12:00",          // Eastern time
  revealText: "The bracket is revealed Sunday, Dec 6. Come back Sunday afternoon to make your picks.",
  rounds: []
};
