// Sprecher-Aufnahme mit ElevenLabs (Folge 00) (Stimme "Liam", Modell Eleven v3).   node elevenlabs.js
// Spricht ALLE Zeilen aus score.js (VO) in einem Durchgang, damit Stimmung und Tempo durchgehend gleich sind,
// und speichert die Aufnahme + Zeitmarken je Buchstabe in voices/elevenlabs/. song.js schneidet daraus die
// Zeilen. Danach braucht man für ein neues Rendering kein ElevenLabs mehr (nur für einen neuen Text).
// API-Schlüssel: Umgebungsvariable ELEVENLABS_API_KEY oder (in der Cloud-Sitzung) vom Proxy eingesetzt.
const fs = require('fs');
const path = require('path');
const sc = require('./score');

const VOICE_ID = process.env.EL_VOICE || 'TX3LPaxmHKxFdv7VOQHJ'; // Liam – Energetic, Social Media Creator
const MODEL = 'eleven_v3';
const OUT = path.join(__dirname, 'voices', 'elevenlabs');

// Regieanweisungen (Audio Tags von Eleven v3) je Zeile; der Rest wird so gesprochen wie im Untertitel,
// außer sayA/sayB geben eine andere Aussprache vor (z. B. "Es-Ha-Ka" für SHK).
const TAGS = {
  0: ['[cheerful]', ''], 2: ['[excited]', '[playfully]'], 5: ['[warmly]', ''], 7: ['[curious]', '[playfully]'],
  10: ['[excited]', '[confident]'], 12: ['[cheerful]', '[warmly]'],
};

async function main() {
  // Volltext bauen und merken, wo jede gesprochene Zeile darin steht (ohne Tags)
  let text = '';
  const lines = [];
  for (const v of sc.VO) {
    for (const [k, slot] of [['a', 0], ['b', 1]]) {
      const tag = (TAGS[v.bar] || [])[slot] || '';
      const say = v['say' + k.toUpperCase()] || v[k];
      if (tag) text += tag + ' ';
      const from = text.length;
      text += say;
      lines.push({ bar: v.bar, slot: k, say, display: v[k], from, to: text.length });
      text += k === 'a' ? ' ' : '\n\n';
    }
  }
  text = text.trim();
  console.log(`${text.length} Zeichen an ElevenLabs (${MODEL}, Stimme ${VOICE_ID})`);
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'xi-api-key': process.env.ELEVENLABS_API_KEY || 'proxy-injected' },
    body: JSON.stringify({ text, model_id: MODEL, language_code: 'de', voice_settings: { stability: 0.5, similarity_boost: 0.8 } }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  const j = await res.json();
  const al = j.alignment;
  if (!al || al.characters.length !== text.length) console.warn(`Achtung: Zeitmarken für ${al ? al.characters.length : 0} von ${text.length} Zeichen`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'take.mp3'), Buffer.from(j.audio_base64, 'base64'));
  // je Zeile: Start/Ende und Wortzeiten (Sekunden in take.mp3)
  const S0 = al.character_start_times_seconds, S1 = al.character_end_times_seconds;
  for (const l of lines) {
    const words = [];
    const re = /\S+/g; let m;
    while ((m = re.exec(l.say))) {
      const a = l.from + m.index, b = a + m[0].length - 1;
      words.push({ w: m[0], t: S0[a], end: S1[b] });
    }
    l.t = words[0].t; l.end = words[words.length - 1].end; l.words = words;
  }
  fs.writeFileSync(path.join(OUT, 'take.json'), JSON.stringify({ voice: VOICE_ID, model: MODEL, text, lines }, null, 1));
  for (const l of lines) console.log(`${l.t.toFixed(2).padStart(6)}–${l.end.toFixed(2).padStart(6)}  ${l.say}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
