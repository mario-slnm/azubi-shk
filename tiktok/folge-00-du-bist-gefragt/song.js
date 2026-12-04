// DER TON — Folge 00: keine Musik, nur der Sprecher (ElevenLabs, Stimme "Liam") und dezente Klänge,
// die an Ereignissen aus score.js hängen (Ideenkarten, Kommentare, Krone, Logo).   node song.js
// Schreibt out/music.wav (Ton) und out/voice.json (Wortzeiten, Mundbewegung, Zeitpunkte der Ideenkarten).
const path = require('path');
const fs = require('fs');
const Voice = require('./engine/audio/voice');
const { SR, Bus, reverb } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const { mtof } = require('./engine/music');
const sc = require('./score');
const { T, DURATION, m, ev } = sc;

const N = Math.ceil(DURATION * SR);
const voice = new Bus(N), fx = new Bus(N), verb = new Bus(N);
const outDir = path.join(__dirname, 'out');
const TAKE = path.join(__dirname, 'voices', 'elevenlabs', 'take.json');
if (!fs.existsSync(TAKE)) throw new Error('Aufnahme fehlt: erst `node elevenlabs.js` ausführen (siehe README)');

// ---------- SPRECHER: je Abschnitt beide Zeilen als ein Block aus der Aufnahme ----------
const tk = JSON.parse(fs.readFileSync(TAKE, 'utf8'));
const src = Voice.decode(path.join(path.dirname(TAKE), 'take.mp3'));
let s2 = 0, c = 0; for (let i = 0; i < src.length; i++) if (Math.abs(src[i]) > 0.01) { s2 += src[i] * src[i]; c++; }
const g = Math.min(6, 0.12 / Math.sqrt(s2 / Math.max(1, c)));
const POST = 0.15, lines = [];
// Stimmeinsatz: von t aus rückwärts, solange es in 10-ms-Fenstern noch hörbar ist (höchstens `max` Sekunden), plus 30 ms Luft
function onset(t, max) {
  const win = Math.round(0.01 * SR), peak = (i0) => { let m = 0; for (let i = i0; i < i0 + win && i < src.length; i++) m = Math.max(m, Math.abs(src[i])); return m; };
  let i = Math.round(t * SR); const lim = Math.max(0, Math.round((t - max) * SR));
  while (i - win >= lim && peak(i - win) > 0.006) i -= win;
  return Math.max(0, i / SR - 0.03);
}
// Aufnahme-Zeilen der Reihe nach den Abschnitten zuordnen (Taktnummern können sich seit der Aufnahme verschoben haben)
const takeBars = [...new Set(tk.lines.map((l) => l.bar))];
const place = (from, to, t) => {
  const seg = src.slice(Math.round(from * SR), Math.round(to * SR));
  for (let i = 0; i < 240 && i < seg.length; i++) { seg[i] *= i / 240; seg[seg.length - 1 - i] *= i / 240; }
  voice.addMono(seg.map((x) => x * g), t, 1);
};
// Teil einer Zeile (Wörter i0..i1) als eigene Untertitel-Zeile, um `shift` verschoben
const part = (l, i0, i1, shift) => {
  const ws = l.words.slice(i0, i1 + 1);
  return { t: +(ws[0].t + shift).toFixed(3), end: +(ws[ws.length - 1].end + shift).toFixed(3), text: ws.map((w) => w.w).join(' ').replace(/Es Ha Ka/, 'SHK'), who: 'mod',
    words: ws.map((w) => ({ w: w.w, t: +(w.t + shift).toFixed(3), end: +(w.end + shift).toFixed(3) })) };
};
let clips = null, clipsEnd = null;
for (const [vi, v] of sc.VO.entries()) {
  const A = tk.lines.find((l) => l.bar === takeBars[vi] && l.slot === 'a'), Bl = tk.lines.find((l) => l.bar === takeBars[vi] && l.slot === 'b');
  if (v.bar === sc.B.app) { appBlock(v, A, Bl); continue; }
  // Zeile A und B getrennt einsetzen; ist der Block zu lang für den Abschnitt, wird die Pause dazwischen gekürzt.
  // Die Zeitstempel von ElevenLabs liegen oft etwas zu spät: echten Stimmeinsatz im Ton suchen (sonst fehlt z. B. „Ser-“).
  const fromA = onset(A.t, 0.4), fromB = Math.max(A.end + 0.02, onset(Bl.t, Math.min(0.4, Bl.t - A.end - 0.02)));
  const at = sc.VO_START(v.bar);
  const gap0 = fromB - A.end, total = (Bl.end + POST) - fromA;
  const over = at + total - sc.VO_END(v.bar);
  const gap = over > 0 ? Math.max(0.2, gap0 - over) : gap0;
  const atB = at + (A.end - fromA) + gap;
  const endB = atB + (Bl.end + POST - fromB);
  if (endB - POST > sc.VO_END(v.bar) + 0.1) console.warn(`Achtung: Sprecher in Takt ${v.bar} endet bei ${endB.toFixed(2)}s, Abschnitt endet ${sc.VO_END(v.bar).toFixed(2)}s`);
  place(fromA, Math.min(A.end + Math.min(POST, gap0 / 2), fromB), at);
  place(fromB, Bl.end + POST, atB);
  for (const l of [A, Bl]) { const shift = l === A ? at - fromA : atB - fromB; lines.push({
    t: +(l.t + shift).toFixed(3), end: +(l.end + shift).toFixed(3), text: l.say, who: 'mod',
    ...(l.say !== l.display ? { display: l.display } : {}),
    words: l.words.map((w) => ({ w: w.w, t: +(w.t + shift).toFixed(3), end: +(w.end + shift).toFixed(3) })),
  }); }
}

// App-Abschnitt: Zeile A, dann „Du kannst sie überall nutzen: auf dem Klo,“ – ab „überall“ läuft der Klo-Einschnitt.
// Jeder Ort steht CLIP_DUR Sekunden; „im Keller“ und „oder im Flugzeug.“ setzen jeweils kurz nach dem Wechsel ein.
function appBlock(v, A, Bl) {
  const at = sc.VO_START(v.bar), fromA = onset(A.t, 0.4);
  const idx = (re, from = 0) => Bl.words.findIndex((w, i) => i >= from && re.test(w.w));
  const iUe = idx(/überall/), iKlo = idx(/Klo/), iIm = iKlo + 1, iKel = idx(/Keller/), iOder = idx(/oder/);
  const endA = A.end + POST;
  place(fromA, endA, at);
  { const sh = at - fromA; lines.push({ t: +(A.t + sh).toFixed(3), end: +(A.end + sh).toFixed(3), text: A.say, who: 'mod', ...(A.say !== A.display ? { display: A.display } : {}),
    words: A.words.map((w) => ({ w: w.w, t: +(w.t + sh).toFixed(3), end: +(w.end + sh).toFixed(3) })) }); }
  // Satz 1 nach einer kurzen Pause
  const from1 = Math.max(endA, onset(Bl.t, 0.4)), at1 = at + (endA - fromA) + 0.25;
  const to1 = Bl.words[iKlo].end + 0.12;
  place(from1, to1, at1);
  lines.push(part(Bl, 0, iKlo, at1 - from1));
  const c0 = +(Bl.words[iUe].t + (at1 - from1) - 0.12).toFixed(3);
  clips = [c0, c0 + sc.CLIP_DUR, c0 + 2 * sc.CLIP_DUR];
  clipsEnd = +(c0 + 3 * sc.CLIP_DUR).toFixed(3);
  // „im Keller“ und „oder im Flugzeug.“ jeweils 0,45 s nach dem Wechsel
  for (const [k, i0, i1, to] of [[1, iIm, iKel, Bl.words[iKel].end + 0.12], [2, iOder, Bl.words.length - 1, Bl.end + POST]]) {
    const from = onset(Bl.words[i0].t, 0.12), atk = clips[k] + 0.45;
    place(from, to, atk);
    lines.push(part(Bl, i0, i1, atk - from));
  }
  if (clipsEnd > sc.VO_END(v.bar) + 0.05) console.warn(`Achtung: Einschnitte enden bei ${clipsEnd.toFixed(2)}s, Abschnitt endet ${sc.VO_END(v.bar).toFixed(2)}s`);
}

// ---------- Zeitpunkte der Ideenkarten: wenn ihr Stichwort gesprochen wird ----------
const words = lines.flatMap((l) => l.words);
const ideas = sc.IDEAS.map((it, i) => {
  if (!it.key) { const prev = words.filter((w) => /Quiz/.test(w.w)); return prev.length ? +(prev[0].end + 0.45).toFixed(3) : it.t; }
  const w = words.find((x) => x.w.includes(it.key));
  return w ? w.t : it.t;
});

// ---------- Klänge ----------
// Überleitungen: Wusch bei jedem Ortswechsel (Schwenk) und beim Zurück in die Werkstatt
for (const t of clips) fx.addMono(I.noiseSweep(0.5, 5000, 900, { q: 0.7, pink: true }), t - 0.05, 0.09);
fx.addMono(I.noiseSweep(0.5, 900, 5000, { q: 0.7, pink: true }), clipsEnd - sc.CLIP_TR - 0.05, 0.07);
for (const t of ev.cuts) fx.addMono(I.noiseSweep(0.45, 5000, 900, { q: 0.7, pink: true }), t - 0.1, 0.1);
for (const [i, t] of ideas.entries()) { const x = I.marimba(m(['C5', 'E5', 'G5', 'C6'][i])); fx.addMono(x, t, 0.14, -0.2 + i * 0.13); fx.addMono(I.pop(1800 + i * 300, 40 + i), t, 0.12); verb.addMono(x, t, 0.06); }
for (const [i, cm] of sc.COMMENTS.entries()) { fx.addMono(I.pop(2400 + i * 200, 60 + i), cm.t, 0.16, 0.2); fx.addMono(I.bell(mtof(m(['E6', 'G6', 'A6'][i])), 0.25, 1.2, 3.5), cm.t + 0.03, 0.05); }
for (const [i, f] of ['C6', 'E6', 'G6', 'C7'].entries()) { const x = I.bell(mtof(m(f)), 0.9, 1.4, 3.5); fx.addMono(x, ev.crown + i * 0.05, 0.06, -0.2 + i * 0.13); verb.addMono(x, ev.crown + i * 0.05, 0.05); }
for (const [i, f] of ['G5', 'C6', 'E6', 'G6'].entries()) fx.addMono(I.bell(mtof(m(f)), 1.2, 1.6, 3.5), ev.logo + i * 0.06, 0.05, -0.3 + i * 0.2);

const VOX = { engine: 'elevenlabs', voice: tk.voice, model: tk.model, lines, mouth: Voice.mouthTrack(voice, 30), cues: { ideas, clips, clipsEnd } };
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'voice.json'), JSON.stringify(VOX));
console.log(`Sprecher: elevenlabs, ${lines.length} Zeilen, letzte endet bei ${lines[lines.length - 1].end.toFixed(2)}s; Ideenkarten bei ${ideas.map((x) => x.toFixed(2)).join(', ')}s; Handy-Einschnitte bei ${clips.map((x) => x.toFixed(2)).join(', ')}s bis ${clipsEnd.toFixed(2)}s`);

// ---------- Mix ----------
const stems = { voice, fx, verb: reverb(verb, { room: 0.7, damp: 0.5 }) };
const mix = MIX.mixdown(stems, { voice: 2.2, fx: 0.9, verb: 1 }, { stemDir: process.env.STEMS ? outDir : null });
MIX.highpass(mix, 60);
MIX.fadeOut(mix, DURATION - 1.2, DURATION);
const M = MIX.master(mix, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : null });
MIX.writeWav(path.join(outDir, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)}` : ''})`);
