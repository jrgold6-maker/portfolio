// Jacob's on-air predictions, graded against final scores.
// One entry per clear, gradeable pick Jacob made himself (not panelists).
// result: "hit" | "miss" | "push" | "pending". t = seconds into the video.
// espn = ESPN game id, so the homepage ticker can show the pick live.
// spotify = Spotify episode id for picks made on Bench Banter; t = seconds into the episode (shown as text, Spotify links can't jump to a time).
// Picks Jacob sends in directly (not from a show) have no video; "said" records when he made the pick.
// Updated weekly after each show week; Jacob approves before publishing.
window.PICKS = [
  { week: "2026-12-07", aired: "2026-12-07", said: "Dec 7, 12:04 PM ET",
    sport: "College Football", pick: "Penn State beats Kentucky", espn: "401874428", game: "Music City Bowl · Wed, Dec 30, 3 PM ET",
    result: "pending" },
  { week: "2026-12-07", spotify: "673k7cAPpzRpUPq3Qq4F2h", show: "Bench Banter", aired: "2026-12-07", t: 3354,
    sport: "NBA", pick: "Hawks beat the Celtics", espn: "401937079", game: "NBA Cup East semifinal · Tue, Dec 8, 7 PM ET",
    result: "miss", final: "Celtics 111, Hawks 97",
    src: "https://www.espn.com/nba/game/_/gameId/401937079" },
  { week: "2026-12-07", spotify: "673k7cAPpzRpUPq3Qq4F2h", show: "Bench Banter", aired: "2026-12-07", t: 3357,
    sport: "NBA", pick: "Spurs beat the Grizzlies", espn: "401937080", game: "NBA Cup West semifinal · Tue, Dec 8, 9:30 PM ET",
    result: "hit", final: "Spurs 109, Grizzlies 91",
    src: "https://www.espn.com/nba/game/_/gameId/401937080" },
  { week: "2026-12-07", spotify: "673k7cAPpzRpUPq3Qq4F2h", show: "Bench Banter", aired: "2026-12-07", t: 3360,
    sport: "NBA", pick: "Spurs win the NBA Cup", espn: "401909456", game: "NBA Cup Championship vs. Celtics · Fri, Dec 11, 8 PM ET",
    result: "miss", final: "Celtics 94, Spurs 84",
    src: "https://www.espn.com/nba/game/_/gameId/401909456" },
  { week: "2026-11-30", video: "mlkE7ZXurFg", show: "Frenzy", aired: "2026-12-02", t: 1729,
    sport: "College Football", pick: "Wake Forest beats Miami", espn: "401858318", game: "ACC Championship · Sat, Dec 5",
    result: "hit", final: "Wake Forest 34, Miami 31",
    src: "https://www.espn.com/college-football/game/_/gameId/401858318" },
  { week: "2026-11-30", video: "mlkE7ZXurFg", show: "Frenzy", aired: "2026-12-02", t: 1760,
    sport: "NHL", pick: "Ducks beat the Kraken", game: "Fri, Dec 4",
    result: "hit", final: "Ducks 7, Kraken 4",
    src: "https://www.nhl.com/ducks/news/seattle-kraken-anaheim-ducks-game-recap-december-4-2026-x5402" },
  { week: "2026-11-30", video: "mlkE7ZXurFg", show: "Frenzy", aired: "2026-12-02", t: 1795,
    sport: "NBA", pick: "76ers beat the Hawks", game: "NBA Cup East quarterfinal · Fri, Dec 4",
    result: "miss", final: "Hawks 107, 76ers 98",
    src: "https://www.nba.com/game/-vs--0022601202" },
  { week: "2026-11-30", video: "mlkE7ZXurFg", show: "Frenzy", aired: "2026-12-02", t: 1820,
    sport: "NFL", pick: "Chiefs beat the Rams", game: "Thursday Night Football · Dec 3",
    result: "hit", final: "Chiefs 17, Rams 10",
    src: "https://www.therams.com/news/game-recap-rams-fall-to-chiefs-17-10-on-thursday-night-football" },
  { week: "2026-11-30", video: "mlkE7ZXurFg", show: "Frenzy", aired: "2026-12-02", t: 404,
    sport: "NBA", pick: "Spurs win the West in the NBA Cup", espn: "401937080", game: "NBA Cup West semifinal vs. Grizzlies · Tue, Dec 8, 9:30 PM ET",
    result: "hit", final: "Spurs 109, Grizzlies 91",
    src: "https://www.espn.com/nba/game/_/gameId/401937080" },
  { week: "2026-11-30", aired: "2026-12-05", said: "Dec 5, 4:44 PM ET, before kickoff",
    sport: "College Football", pick: "Indiana beats UCLA", espn: "401869534", game: "Big Ten Championship · Sat, Dec 5, 8 PM ET",
    result: "hit", final: "Indiana 31, UCLA 21",
    src: "https://www.espn.com/college-football/game/_/gameId/401869534" },
  { week: "2026-11-30", aired: "2026-12-05", said: "Dec 5, 4:44 PM ET, during the 1st quarter (kickoff was 4 PM)",
    sport: "College Football", pick: "Georgia beats Texas", espn: "401869545", game: "SEC Championship · Sat, Dec 5, 4 PM ET",
    result: "hit", final: "Georgia 34, Texas 17",
    src: "https://www.espn.com/college-football/game/_/gameId/401869545" }
];

// Guest picks: predictions guests made on Jacob's shows. Shown in their own section, never counted in Jacob's record.
window.GUEST_PICKS = [
  { who: "Harry Lyles Jr.", role: "ESPN college football analyst", spotify: "673k7cAPpzRpUPq3Qq4F2h", show: "Bench Banter", aired: "2026-12-07", t: 1667,
    sport: "College Football", pick: "Georgia wins the national championship", espn: "401874322", game: "CFP National Championship · Mon, Jan 25, 7:30 PM ET",
    quote: "It's going to be Georgia… I still think it's Georgia all the way.", result: "pending" },
  { who: "Harry Lyles Jr.", role: "ESPN college football analyst", spotify: "673k7cAPpzRpUPq3Qq4F2h", show: "Bench Banter", aired: "2026-12-07", t: 1809,
    sport: "College Football", pick: "Kentucky beats Penn State", espn: "401874428", game: "Music City Bowl · Wed, Dec 30, 3 PM ET",
    quote: "If we're kind of just going off of what we saw during the regular season, I would lean Kentucky.", result: "pending" }
];
