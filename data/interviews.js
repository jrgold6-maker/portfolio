// Interviews Jacob has conducted that are on video or audio, newest first.
// Powers the Interviews number on the homepage and the list on /tracker/.
// The starting total (68 as of Dec 1, 2026) = 53 Ripken League interviews (including ones made for league social media
// that aren't in an episode) + 10 for the Landon Bears Broadcasting Network + 5 on Penn State sports for CommRadio; anything added here with a date after Dec 1, 2026 is counted on top.
// video = YouTube id, spotify = Spotify episode id, t = seconds into the episode.
window.INTERVIEWS = [
  { date: "2026-12-07", name: "Harry Lyles Jr.", role: "ESPN college football analyst", show: "Bench Banter", ep: "CFB with Harry Lyles Jr.", spotify: "673k7cAPpzRpUPq3Qq4F2h", t: 61,
    topic: "College GameDay, the conference title games and his College Football Playoff picks" },

  // Ripken Report, summer 2026 (on-camera interviews in each episode)
  { date: "2026-08-04", name: "Zachary Malvasio", role: "Player", team: "Bethesda Big Train", show: "Ripken Report", ep: "Championship Episode", video: "2ZBSY-T-epc", t: 245, topic: "His Game 1 home run and pitching" },
  { date: "2026-08-04", name: "Will Haacke", role: "Player", team: "Bethesda Big Train", show: "Ripken Report", ep: "Championship Episode", video: "2ZBSY-T-epc", t: 248, topic: "His extra-inning, game-winning double in Game 1" },
  { date: "2026-08-04", name: "Patrick Gozdan", role: "Player", team: "Olney Cropdusters", show: "Ripken Report", ep: "Championship Episode", video: "2ZBSY-T-epc", t: 557, topic: "Three hits in Olney's Game 2 win" },
  { date: "2026-08-04", name: "Brian Scott", role: "Championship series MVP", team: "Olney Cropdusters", show: "Ripken Report", ep: "Championship Episode", video: "2ZBSY-T-epc", t: 878, topic: "Winning Olney's first league title" },
  { date: "2026-08-04", name: "Adam Leader", role: "Coach", team: "Olney Cropdusters", show: "Ripken Report", ep: "Championship Episode", video: "2ZBSY-T-epc", t: 945, topic: "The championship and the season" },
  { date: "2026-07-30", name: "Brody Juntunen", role: "Pitcher", team: "Southern Maryland Senators", show: "Ripken Report", ep: "Playoff Edition", video: "regi6n7u74U", t: 842, topic: "Six innings and seven strikeouts against the Thunderbolts" },
  { date: "2026-07-30", name: "Charlie Hoagland", role: "Pitcher", team: "Bethesda Big Train", show: "Ripken Report", ep: "Playoff Edition", video: "regi6n7u74U", t: 1485, topic: "Six scoreless innings and his unusual arm angle" },
  { date: "2026-07-30", name: "Zachary Malvasio", role: "Player", team: "Bethesda Big Train", show: "Ripken Report", ep: "Playoff Edition", video: "regi6n7u74U", t: 2134, topic: "Two home runs in the 20–5 semifinal clincher" },
  { date: "2026-07-09", name: "Brennon Wright", role: "All-Star", team: "Bethesda Big Train", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 87, topic: "His second All-Star selection" },
  { date: "2026-07-09", name: "Andrew Duncan", role: "All-Star", team: "Olney Cropdusters", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 164, topic: "His first All-Star selection" },
  { date: "2026-07-09", name: "Daniel McGinnis", role: "All-Star", team: "Alexandria Aces", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 193, topic: "Representing the Ripken League" },
  { date: "2026-07-09", name: "Bryce Dolby", role: "All-Star pitcher", team: "Bethesda Big Train", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 228, topic: "Facing Valley League hitters" },
  { date: "2026-07-09", name: "Ripken League All-Star", role: "Player", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 273, topic: "Growing up around the Big Train" },
  { date: "2026-07-09", name: "Ripken League All-Star", role: "Player", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 338, topic: "Playing for his father and his Phillies dream" },
  { date: "2026-07-09", name: "Brian Wirth", role: "All-Star head coach", team: "Alexandria Aces", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 406, topic: "Coaching a roster from all eight teams" },
  { date: "2026-07-09", name: "Tim Kurkjian", role: "ESPN baseball analyst", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 563, topic: "Shirley Povich Field and memories of Shirley Povich" },
  { date: "2026-07-09", name: "Valley League All-Star Game MVP", role: "Player", team: "Valley League", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 1886, topic: "Winning MVP in the 12–3 win" },
  { date: "2026-07-09", name: "Jason Woodward", role: "Commissioner", team: "Cal Ripken Sr. Collegiate Baseball League", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 1960, topic: "How the All-Star Game came together" },
  { date: "2026-07-09", name: "Rick Furr", role: "Commissioner", team: "Valley Baseball League", show: "Ripken Report", ep: "All-Star Game Edition", video: "pZTUFLQqWj8", t: 1986, topic: "The future of the game" },
  { date: "2026-06-30", name: "Ryan Bouma", role: "Third baseman", team: "Olney Cropdusters", show: "Ripken Report", ep: "Episode 4", video: "Z8MMQ7c-pwA", t: 511, topic: "Adjusting to third base and the Cropdusters' culture" },
  { date: "2026-06-23", name: "Bud Coombs", role: "Player", team: "Southern Maryland Senators", show: "Ripken Report", ep: "Episode 3", video: "B5OgpMTGcyE", t: 120, topic: "His grand slam and transferring to Vanderbilt" },
  { date: "2026-06-23", name: "Chris Fortunato", role: "Pitcher", team: "D.C. Grays", show: "Ripken Report", ep: "Episode 3", video: "B5OgpMTGcyE", t: 333, topic: "Seven innings and seven strikeouts against the Thunderbolts" },
  { date: "2026-06-23", name: "Drew Cobb", role: "Player", team: "Gaithersburg Giants", show: "Ripken Report", ep: "Episode 3", video: "B5OgpMTGcyE", t: 381, topic: "Snapping the Giants' losing streak" },
  { date: "2026-06-09", name: "Robert Kelly", role: "Player of the game", team: "Metro South County Braves", show: "Ripken Report", ep: "Episode 1", video: "egbSweik3JA", t: 468, topic: "Beating the Grays and coming back from Tommy John surgery" }
];
