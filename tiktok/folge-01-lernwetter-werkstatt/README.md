# Folge 01 – Das SHK-Lernwetter · Werkstatt (3D, Vorschlag)

Dieselbe Folge wie `../folge-01-lernwetter/` (2D), aber in 3D: der Handwerker moderiert aus einer **SHK-Werkstatt**
(three.js r170, liegt in `vendor/`):

- Werkbank mit Schraubstock (Kupferrohr eingespannt), Schubladen-Unterschrank, Fittings, Presszangen-Koffer, Armaturen
- Lochwand mit Werkzeug: Maulschlüssel, Rohrzange, Hammer, Zangen, Säge, Wasserwaage, Schraubendreher
- Gastherme mit Display, Vorlauf/Rücklauf mit Kugelhähnen, Gasleitung, Kupferleitungen mit Rohrschellen unter der Decke
- Waschbecken mit Einhebel-Mischer, Röhrenheizkörper, Regal mit Materialkisten und Kupferrohren, Fenster, Betonboden
- die App läuft auf einem rollbaren Bildschirm; Kamerafahrten wie im TV (Kranfahrt zum Start, je Wetterlage ein neuer Winkel, Rückfahrt am Ende)
- Standard: **ohne Musik**, nur der Sprecher (andere Stile mit `MUSIK=`, siehe `song.js`)

```bash
cd tiktok/folge-01-lernwetter-werkstatt
LUFS=-14 node song.js && node engine/render.js video && node engine/render.js mux && node engine/render.js verify
```

**KI-Stimme:** Beim Posten in TikTok als KI-generiert kennzeichnen.
