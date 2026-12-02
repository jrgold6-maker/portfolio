// Photos for jgoldmedia.com/photos and the homepage Photos section.
// Albums: one per experience, plus Sports Photography. An album with no photos stays hidden.
// Each photo: { album, file, w, h, caption, date }  (file is under img/photos/<album>/, its thumbnail under img/photos/<album>/t/)
// job: the Experience entry (its <h3> text) that gets a "See photos" link to this album.
// Optional photo fields: credit ("Photo: …" when someone else took it), cover: true (album's cover photo).
window.PHOTO_ALBUMS = [
  { id: "sports",   title: "Sports Photography", sub: "Jacob's photos from games and events" },
  { id: "cbs",      title: "CBS Sports",          sub: "NFL on CBS · Eagles vs. Steelers", job: "CBS Sports" },
  { id: "espn",     title: "ESPN",                sub: "PGA Championship · SportsCenter · College GameDay", job: "ESPN" },
  { id: "commradio",title: "CommRadio",           sub: "Penn State women's hockey and Bench Banter", job: "CommRadio" },
  { id: "ripken",   title: "Cal Ripken League",   sub: "The Ripken Report, summer 2026", job: "Cal Ripken Sr. Collegiate Baseball League" },
  { id: "psn",      title: "Penn State Sports Night", sub: "Host and analyst", job: "Penn State Sports Night" },
  { id: "360",      title: "360 Sports",          sub: "On-air personality", job: "360 Sports" },
  { id: "landon",   title: "Landon Bears Broadcasting", sub: "Founder and president", job: "Landon Bears Broadcasting Network" },
  { id: "more",     title: "Behind the Scenes",   sub: "Everything else" }
];

window.PHOTOS = [
];
