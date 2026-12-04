// AZUBI SHK · "DAS LERNWETTER" (9:16, TikTok)
// Ein Handwerker steht wie ein Wettermoderator im Studio, hinter ihm (versetzt) eine Videowand mit der App.
// Jeder Bereich der App ist eine "Wetterlage": Heizung = sonnig, Sanitär = Regen, Klima = Frost.
// Diese Datei ist die einzige Zeitquelle für Musik UND Bild.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, makeChords } = MU;

  const FPS = 30;
  const FORMAT = '9:16';
  const STYLE = 'flat';
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const clock = makeClock({ bpm: 100, offset: 0.3 });
  const { T, BEAT, BAR } = clock;
  const DURATION = T(14) + 0.8; // ≈ 34.7 s

  // Abschnitte = Wetterlagen, je 2 Takte (4,8 s)
  const S = {
    intro: [0, T(2)], heizung: [T(2), T(4)], sanitaer: [T(4), T(6)], klima: [T(6), T(8)],
    bauteile: [T(8), T(10)], offline: [T(10), T(12)], outro: [T(12), DURATION],
  };
  const ORDER = ['intro', 'heizung', 'sanitaer', 'klima', 'bauteile', 'offline', 'outro'];
  const sectionAt = (t) => { for (let i = ORDER.length - 1; i >= 0; i--) if (t >= S[ORDER[i]][0]) return ORDER[i]; return 'intro'; };

  // Was die Videowand zeigt (Screenshot der echten App) – Wechsel immer auf dem Taktstrich
  const SCREENS = [
    { t: 0, img: 'heizung' },
    { t: T(3), img: 'heizung-merk' },
    { t: T(4), img: 'sanitaer' },
    { t: T(5), img: 'sanitaer-merk' },
    { t: T(6), img: 'klima' },
    { t: T(7), img: 'klima-merk' },
    { t: T(8), img: 'bauteile' },
    { t: T(9), img: 'bauteile-detail' },
    { t: T(10), img: 'heizung-merk' },
    { t: T(12), img: 'heizung' },
  ];

  // Bauchbinde (Lower Third) je Wetterlage
  const LOWER = {
    intro: { kicker: 'LIVE AUS DEM STUDIO', title: 'Das SHK-Lernwetter', color: '#1f78d1' },
    heizung: { kicker: 'WETTERLAGE HEIZUNG', title: 'sonnig & warm', color: '#e2412f' },
    sanitaer: { kicker: 'WETTERLAGE SANITÄR', title: 'Schauer, alles nass', color: '#1f78d1' },
    klima: { kicker: 'WETTERLAGE KLIMA', title: 'kühl bis frostig', color: '#1aa3a3' },
    bauteile: { kicker: 'NACHSCHLAGEWERK', title: '52 Bauteile', color: '#6b4bd6' },
    offline: { kicker: 'SONDERMELDUNG', title: 'Funkloch im Keller', color: '#e8a317' },
    outro: { kicker: 'AUSSICHTEN', title: 'Prüfung: sonnig', color: '#e8a317' },
  };

  const { chords, chordAt } = makeChords(clock, {
    C: { notes: ['G3', 'C4', 'E4'], bass: 'C2' },
    Am: { notes: ['A3', 'C4', 'E4'], bass: 'A1' },
    F: { notes: ['A3', 'C4', 'F4'], bass: 'F1' },
    G: { notes: ['G3', 'B3', 'D4'], bass: 'G1' },
    Dm7: { notes: ['A3', 'C4', 'F4'], bass: 'D2' },
    Em: { notes: ['G3', 'B3', 'E4'], bass: 'E2' },
    Cmaj9: { notes: ['B3', 'D4', 'E4', 'G4'], bass: 'C2' },
  }, [
    [0, 0, 4, 'C'], [1, 0, 4, 'G'],
    [2, 0, 4, 'C'], [3, 0, 4, 'F'],
    [4, 0, 4, 'Am'], [5, 0, 4, 'Em'],
    [6, 0, 4, 'Dm7'], [7, 0, 4, 'G'],
    [8, 0, 4, 'F'], [9, 0, 4, 'G'],
    [10, 0, 4, 'Am'], [11, 0, 2, 'F'], [11, 2, 2, 'G'],
    [12, 0, 4, 'C'], [13, 0, 4, 'F'], [14, 0, 4, 'Cmaj9'],
  ]);

  const ev = {
    jingle: T(0, 0),                     // Studio-Licht an, Titel stempelt
    cuts: [T(2), T(4), T(6), T(8), T(10), T(12)], // Wetterlagenwechsel: Wand + Symbol + Bauchbinde
    merk: [T(3), T(5), T(7), T(9)],      // Wand blättert zum Merkwissen
    offlineCheck: T(11),                 // "läuft trotzdem" – Haken
    sunUp: T(12),                        // Schluss-Sonne
    logo: T(13),                         // App-Icon + CTA
  };

  // Sync-Gimmicks: jedes Element erscheint auf einer Note
  const sunRays = [0, 1, 2, 3].map((i) => ({ i, t: T(2, i), midi: m(['C5', 'E5', 'G5', 'C6'][i]) }));
  const rain = [];
  for (let k = 0; k < 16; k++) rain.push({ k, t: T(4, k * 0.5), x: U.hash(k, 7), midi: m(['A4', 'C5', 'E5', 'A5', 'E5', 'C5', 'B4', 'E5'][k % 8]) });
  const snow = [];
  for (let k = 0; k < 8; k++) snow.push({ k, t: T(6, k), x: U.hash(k, 13), midi: m(['D6', 'A5', 'F5', 'C6', 'B5', 'G5', 'D6', 'G6'][k]) });
  const count = { t0: T(8, 0), t1: T(8, 3), ticks: [0, 1, 2, 3, 4, 5].map((i) => T(8, i * 0.5)) };
  const bars = [0, 1, 2, 3].map((i) => ({ i, t: T(10, i), midi: m(['A5', 'F5', 'D5', 'A4'][i]) })); // Empfangsbalken fallen weg

  // Sprechertext (der Moderator). t/end = wann die Zeile gesprochen wird → Untertitel + Mund
  const subtitles = [
    { t: T(0, 1), end: T(1, 0), text: 'Guten Abend und willkommen zum Lernwetter' },
    { t: T(1, 0.2), end: T(2, 0), text: 'für alle Azubis in Sanitär, Heizung, Klima!' },
    { t: T(2, 0.5), end: T(3, 0), text: "Im Bereich Heizung wird's richtig warm:" },
    { t: T(3, 0.2), end: T(4, 0), text: 'Wärmeerzeuger, Heizkreis, Sicherheit und mehr.' },
    { t: T(4, 0.5), end: T(5, 0), text: "Bei Sanitär bleibt's nass:" },
    { t: T(5, 0.2), end: T(6, 0), text: 'Trinkwasser, Abwasser und Sanitärobjekte.' },
    { t: T(6, 0.5), end: T(7, 0), text: "Im Klima-Gebiet wird's kühl:" },
    { t: T(7, 0.2), end: T(8, 0), text: 'Lüftung, Split-Geräte und der Kältekreis.' },
    { t: T(8, 0.5), end: T(9, 0), text: 'Dazu 52 Bauteile zum Nachschlagen,' },
    { t: T(9, 0.2), end: T(10, 0), text: 'mit Suche und Filter für jede Baustelle.' },
    { t: T(10, 0.5), end: T(11, 0), text: 'Kein Netz im Keller? Kein Problem:' },
    { t: T(11, 0.2), end: T(12, 0), text: 'Die App läuft auch offline.' },
    { t: T(12, 0.5), end: T(13, 0), text: 'Aussichten für deine Prüfung: sonnig!' },
    { t: T(13, 0.2), end: T(14, 0), text: 'Azubi SHK – Link in der Bio.' },
  ];

  const markers = {
    jingle: { t: ev.jingle, sync: 'a' },
    heizung: { t: T(2), sync: 'av' },
    merk1: T(3),
    sanitaer: { t: T(4), sync: 'av' },
    klima: { t: T(6), sync: 'av' },
    bauteile: { t: T(8), sync: 'av' },
    offline: { t: T(10), sync: 'av' },
    check: { t: ev.offlineCheck, sync: 'av' },
    outro: { t: T(12), sync: 'av' },
    logo: T(13),
  };

  const SCORE = {
    FPS, FORMAT, STYLE, W, H, SAFE, DURATION, clock, T, BEAT, BAR, S, ORDER, sectionAt, SCREENS, LOWER, m,
    chords, chordAt, ev, sunRays, rain, snow, count, bars, subtitles, markers,
  };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
