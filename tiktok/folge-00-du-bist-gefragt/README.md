# Folge 00 – Du bist gefragt! (TikTok, 9:16, ca. 41 s) · das erste Video des Kanals

Der Handwerker läuft in die 3D-Werkstatt (ohne zu winken) und erklärt, wofür **Azubi SHK** da ist: eine Lern-App für
Anlagenmechaniker-Azubis (Heizung, Sanitär, Klima, Bauteile – überall nutzbar), die im Betrieb, in der Berufsschule
und vor der Prüfung hilft. Dann fragt er die Zuschauer, was noch fehlt, und zeigt Ideen:
**Berichtsheft-Helfer**, **Rohrdimensionen**, **Prüfungs-Quiz** und „Deine Idee?“.
Abgestimmt wird in den Kommentaren: Die Idee mit den meisten Likes kommt als Nächstes in die App.

| Takt | Abschnitt | Gesprochen |
|---|---|---|
| 0 | Auftritt | „Servus! Du lernst Anlagenmechaniker SHK? Dann bau ich gerade was für dich.“ |
| 2 | Die App | „Das ist Azubi SHK, deine Lern-App für Heizung, Sanitär und Klima. Du kannst sie überall nutzen: auf dem Klo, im Keller oder im Flugzeug.“ – dazu drei POV-Einschnitte à 3 Sekunden mit Schwenk-Überleitung: Blick aufs eigene Handy mit der App (Sanitär, Heizung-Merkwissen, Klima) |
| 7 | Wofür? | „Sie soll dir im Betrieb, in der Schule und vor der Prüfung echt weiterhelfen.“ |
| 9 | Ideen | „Und jetzt kommst du: Was fehlt dir noch? Ein Berichtsheft-Helfer? Rohrdimensionen auf einen Blick? Ein Prüfungs-Quiz?“ |
| 12 | Abstimmen | „Schreib's in die Kommentare! Was die meisten Likes bekommt, baue ich als Nächstes ein.“ |
| 14 | Schluss | „Folg mir und schau zu, wie die App wächst. Azubi SHK – von Azubis mitgebaut.“ |

Die Kommentare im Video (azubi_tim, lena.shk, maxi_heizung) sind **Beispiele**, die zeigen, wie das Abstimmen
funktioniert; im Video steht deshalb kein „echt“ daneben. Wer es ganz sauber will, ersetzt sie nach den ersten
echten Kommentaren in `score.js` (`COMMENTS`).

## Dateien
- `score.js`: Zeitplan, Sprechertext, Ideenkarten (`IDEAS`), Beispiel-Kommentare (`COMMENTS`)
- `film.js`: 3D-Werkstatt, Bildschirm-Inhalte (Logo, App, „Wofür?“, Ideen, Kommentare), Gesten, Kamera
- `pov.js`: POV-Einschnitte (Klo, Keller, Flugzeug) – eigenes Handy in einer Hand (Hand liegt hinter dem Handy), zeigt die App
- `song.js`: nur Sprecher + dezente Klänge (keine Musik); Ideenkarten und Orts-Einschnitte erscheinen, wenn ihr Wort gesprochen wird
- `elevenlabs.js`: Aufnahme mit ElevenLabs (Stimme „Liam“) → `voices/elevenlabs/take.mp3` + `take.json`
- `handwerker.js`, `engine/`, `vendor/` (three.js), `assets/` wie in Folge 01

## Video erzeugen
```bash
cd tiktok/folge-00-du-bist-gefragt
NODE_USE_ENV_PROXY=1 node elevenlabs.js   # nur bei neuem Text nötig (braucht ElevenLabs-Schlüssel)
LUFS=-14 node song.js
node engine/render.js video && node engine/render.js mux   # -> out/folge-00-du-bist-gefragt.mp4
```

**Beim Posten:** als KI-generiert kennzeichnen (KI-Stimme). Vorschlag für die Beschreibung:
„Ich baue eine Lern-App für SHK-Azubis – und du entscheidest mit 👇 Was brauchst du: Berichtsheft-Helfer,
Rohrdimensionen, Prüfungs-Quiz? Schreib's in die Kommentare! #azubi #shk #anlagenmechaniker #ausbildung #handwerk“
