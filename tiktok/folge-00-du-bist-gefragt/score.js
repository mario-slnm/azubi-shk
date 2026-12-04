// AZUBI SHK · FOLGE 00 "DU BIST GEFRAGT!" (9:16, TikTok) — das erste Video des Kanals.
// Der Handwerker läuft in die Werkstatt, erklärt, wofür die App da ist, und fragt die Zuschauer,
// was noch hinein soll (Berichtsheft-Helfer, Rohrdimensionen, Prüfungs-Quiz …): Abstimmung per Kommentar + Like.
// Diese Datei ist die einzige Zeitquelle für Ton UND Bild.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock } = MU;

  const FPS = 30;
  const FORMAT = '9:16';
  const STYLE = 'flat';
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const clock = makeClock({ bpm: 80, offset: 0.3 }); // 1 Takt = 3 s (Raster für Schnitte und Einblendungen)
  const { T, BEAT, BAR } = clock;

  // Abschnitte (Takte)
  const B = { intro: 0, app: 2, ziel: 7, ideen: 9, abstimmen: 12, outro: 14, end: 16 };
  const DURATION = T(B.end) + 2.2;
  const ORDER = ['intro', 'app', 'ziel', 'ideen', 'abstimmen', 'outro'];
  const S = {};
  ORDER.forEach((k, i) => { S[k] = [T(B[k]), i + 1 < ORDER.length ? T(B[ORDER[i + 1]]) : DURATION]; });
  const sectionAt = (t) => { for (let i = ORDER.length - 1; i >= 0; i--) if (t >= S[ORDER[i]][0]) return ORDER[i]; return 'intro'; };

  // Bauchbinde je Abschnitt
  const LOWER = {
    intro: { kicker: 'LIVE AUS DER WERKSTATT', title: 'Du bist gefragt!', color: '#1f78d1' },
    app: { kicker: 'DIE APP', title: 'Azubi SHK', color: '#e2412f' },
    ziel: { kicker: 'WOFÜR?', title: 'Betrieb · Schule · Prüfung', color: '#2fbf71' },
    ideen: { kicker: 'DEINE MEINUNG', title: 'Was fehlt dir noch?', color: '#e8a317' },
    abstimmen: { kicker: 'SO GEHT’S', title: 'Kommentieren & liken', color: '#6b4bd6' },
    outro: { kicker: 'FOLG DEM PROJEKT', title: 'Von Azubis mitgebaut', color: '#e2412f' },
  };

  // Was der Bildschirm zeigt
  const SCREENS = [
    { t: 0, img: 'logo' },
    { t: T(B.app), img: 'heizung' },
    { t: T(B.app, 1), img: 'sanitaer' },
    { t: T(B.app, 2), img: 'klima' },
    { t: T(B.app, 3), img: 'bauteile' },
    { t: T(B.app + 1, 0), img: 'bauteile-detail' },
    { t: T(B.app + 1, 2), img: 'heizung-merk' },
  ];

  // Ideenkarten (Abschnitt "ideen"): jede Karte erscheint, wenn ihr Wort gesprochen wird (Zeit aus voice.json,
  // Ersatzzeit hier). key = Wort in der Aufnahme, das die Karte auslöst.
  const IDEAS = [
    { key: 'Berichtsheft', title: 'Berichtsheft-Helfer', sub: 'Wochenbericht in 2 Minuten', icon: 'book', color: '#1f78d1', t: T(B.ideen + 1, 0) },
    { key: 'Rohrdimensionen', title: 'Rohrdimensionen', sub: 'DN, Zoll, mm auf einen Blick', icon: 'pipe', color: '#c27a46', t: T(B.ideen + 1, 2) },
    { key: 'Quiz', title: 'Prüfungs-Quiz', sub: 'Gesellenprüfung üben', icon: 'quiz', color: '#2fbf71', t: T(B.ideen + 2, 0) },
    { key: null, title: 'Deine Idee?', sub: 'Schreib sie in die Kommentare', icon: 'plus', color: '#e8a317', t: T(B.ideen + 2, 2) },
  ];
  // Kommentare (Abschnitt "abstimmen"): Beispiele, wie Abstimmen aussieht; Likes zählen hoch, Platz 1 bekommt die Krone
  const COMMENTS = [
    { name: 'azubi_tim', text: 'Berichtsheft-Helfer bitte!!', likes: 128, t: T(B.abstimmen, 0.5) },
    { name: 'lena.shk', text: 'Rohrdimensionen + Gewinde-Tabelle', likes: 96, t: T(B.abstimmen, 1.5) },
    { name: 'maxi_heizung', text: 'Quiz für die Zwischenprüfung', likes: 74, t: T(B.abstimmen, 2.5) },
  ];
  const crown = T(B.abstimmen + 1, 2);
  // Einschnitte aus der Ich-Perspektive: Blick aufs eigene Handy mit der App, je Ort ein anderer Bereich.
  // Jeder Ort steht CLIP_DUR Sekunden; der erste beginnt bei „überall“ (Zeit aus voice.json, sonst Ersatzzeit hier),
  // die Sätze „im Keller“ / „oder im Flugzeug“ setzt song.js jeweils kurz nach dem Wechsel ein.
  const CLIP_DUR = 3, CLIP_TR = 0.5; // Dauer je Ort, Dauer der Überleitung
  const CLIPS = [
    { key: 'Klo', place: 'klo', label: 'Auf dem Klo', img: 'sanitaer', t: T(B.app + 1, 3) },
    { key: 'Keller', place: 'keller', label: 'Im Keller', img: 'heizung-merk', t: T(B.app + 1, 3) + CLIP_DUR },
    { key: 'Flugzeug', place: 'flugzeug', label: 'Im Flugzeug', img: 'klima', t: T(B.app + 1, 3) + 2 * CLIP_DUR },
  ];

  const ev = {
    jingle: T(0, 0),
    cuts: ORDER.slice(1).map((k) => T(B[k])),
    crown,
    logo: T(B.outro + 1),
  };

  // Sprechertext: je Abschnitt zwei Zeilen (A direkt nach dem Taktstrich, B danach). sayA/sayB = Aussprache.
  const VO = [
    { bar: B.intro, a: 'Servus! Du lernst Anlagenmechaniker SHK?', sayA: 'Servus! Du lernst Anlagenmechaniker, Es Ha Ka?', b: 'Dann bau ich gerade was für dich.' },
    { bar: B.app, a: 'Das ist Azubi SHK, deine Lern-App für Heizung, Sanitär und Klima.', sayA: 'Das ist Azubi, Es Ha Ka, deine Lern-App für Heizung, Sanitär und Klima.', b: 'Du kannst sie überall nutzen: auf dem Klo, im Keller oder im Flugzeug.' },
    { bar: B.ziel, a: 'Sie soll dir im Betrieb, in der Schule', b: 'und vor der Prüfung echt weiterhelfen.' },
    { bar: B.ideen, a: 'Und jetzt kommst du: Was fehlt dir noch?', b: 'Ein Berichtsheft-Helfer? Rohrdimensionen auf einen Blick? Ein Prüfungs-Quiz?' },
    { bar: B.abstimmen, a: "Schreib's in die Kommentare!", b: 'Was die meisten Likes bekommt, baue ich als Nächstes ein.' },
    { bar: B.outro, a: 'Folg mir und schau zu, wie die App wächst.', b: 'Azubi SHK – von Azubis mitgebaut.', sayB: 'Azubi, Es Ha Ka. Von Azubis mitgebaut.' },
  ];
  const VO_START = (bar) => T(bar, bar === 0 ? 0.6 : 0.06);
  const VO_GAP = 0.18;
  const VO_END = (bar) => { const i = ORDER.findIndex((k) => B[k] === bar); return i + 1 < ORDER.length ? T(B[ORDER[i + 1]]) - 0.05 : DURATION - 1.2; };
  const subtitles = VO.flatMap((v) => [
    { t: VO_START(v.bar), end: T(v.bar + 1, 0), text: v.a },
    { t: T(v.bar + 1, 0.2), end: T(v.bar + 2, 0), text: v.b },
  ]);

  const markers = {
    app: { t: T(B.app), sync: 'v' },
    ideen: { t: T(B.ideen), sync: 'v' },
    abstimmen: { t: T(B.abstimmen), sync: 'v' },
    outro: { t: T(B.outro), sync: 'v' },
  };

  const SCORE = {
    FPS, FORMAT, STYLE, W, H, SAFE, DURATION, clock, T, BEAT, BAR, B, S, ORDER, sectionAt, SCREENS, LOWER, m,
    IDEAS, COMMENTS, CLIPS, CLIP_DUR, CLIP_TR, ev, subtitles, VO, VO_START, VO_GAP, VO_END, markers,
  };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
