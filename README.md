<p align="center"><img src="assets/banner.jpg" alt="Nova Music" width="100%"></p>

# Nova Music Bot

Bot de muzică pentru Discord care rulează pe un telefon Android vechi (Termux). Fără abonament și fără limite.

### ➕ [Adaugă botul pe server](https://discord.com/oauth2/authorize?client_id=1586754875918917855&scope=bot+applications.commands&permissions=3230720)

## Comenzi

| Comandă | Ce face |
|---|---|
| `/play song:<nume sau link>` | pune o melodie: nume, YouTube, playlist YouTube, Spotify (melodie, album, playlist), SoundCloud sau radio online. Dacă deja cântă ceva, o pune în coadă |
| `/skip` | sare la melodia următoare |
| `/pause` | pune pauză |
| `/resume` | pornește din nou după pauză |
| `/stop` | oprește muzica, golește coada și iese de pe canal |
| `/queue` | arată ce cântă acum și ce urmează |
| `/volume percent:<1-200>` | schimbă volumul pe loc (100 = normal) |
| `/repara` | doar proprietarul serverului: actualizează programul de muzică când melodiile nu mai merg |

La fiecare melodie botul trimite un cartonaș „Now playing”: bannerul, iar dedesubt poza melodiei de pe YouTube, numele, durata, cine a cerut-o și volumul.
Butoanele de sub cartonaș: ⏯ pauză / pornire, ⏭ skip, ⏹ stop, 📜 coada.
Skip, pauză, stop și volumul le poate folosi doar cine e pe același canal de voce cu botul.

## Ce face

- Merge pe mai multe servere deodată; fiecare are coada, canalul și volumul lui.
- Cartonașele melodiilor rămân în chat; doar butoanele dispar de pe cele vechi. Mesajele text ale botului („Starting…”, „Added…”, „skipped…”, „stopped…”) se șterg singure la 10 minute după ce botul iese de pe canal. Botul iese după un minut dacă rămâne singur și după 5 minute fără melodii.
- **Se repară singur:** botul ține `yt-dlp` (programul care ia melodiile) în `data/yt-dlp` și îl actualizează la pornire, în fiecare dimineață la 4 și imediat ce o melodie nu pornește (apoi o încearcă din nou). Când apare mesajul ❌, proprietarul serverului poate da `/repara`.
- Spotify nu lasă alte programe să-i redea melodiile: botul citește numele melodiei și o redă de pe YouTube, ca toți boții de muzică.

## 1. Creează botul în Discord (o singură dată)

1. [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application** → un nume.
2. **Bot** → **Reset Token** → copiază tokenul. Nu-l da nimănui.

Nu trebuie pornit niciun „Intent”: botul de muzică nu citește mesaje.

## 2. Pornește botul pe telefon (Termux)

Termux îl iei de pe F-Droid sau de pe [GitHub](https://github.com/termux/termux-app/releases) (`arm64-v8a.apk`), nu din Google Play. Apoi:

```sh
pkg update && pkg upgrade -y && pkg install -y nodejs-lts git python ffmpeg
cd ~ && git clone https://github.com/golitarares/nova-music-bot && cd nova-music-bot && npm install
npm run setup
sh start.sh
```

`npm run setup` cere tokenul și afișează linkul de invitație (pentru botul tău; linkul de sus e pentru NovaMusic). Deschide-l și adaugă botul pe server. La prima pornire botul descarcă singur `yt-dlp` (~3 MB) și scrie **„Muzica e gata.”**

## 3. Să meargă non-stop

1. Instalează **Termux:Boot** din același loc din care ai luat Termux și deschide-l o dată.
2. `sh install-boot.sh`
3. Setări Android → Baterie → Termux și Termux:Boot fără restricții. Ține telefonul la încărcător.

Pe același telefon poate rula și NovaBot (topul): fiecare bot are folderul și scriptul de pornire lui.

## Actualizare

Oprește botul (Ctrl+C), apoi:

```sh
cd ~/nova-music-bot && git pull && npm install && sh start.sh
```

## Setări (`config.json`)

| Cheie | Ce face | Implicit |
|---|---|---|
| `token` | tokenul botului (pus de `npm run setup`) | — |
| `guildId` | doar pe acest server; gol = pe toate serverele pe care e botul (fiecare cu coada și volumul lui) | gol |
| `ownerId` | cine poate folosi `/repara`; gol = proprietarul serverului | gol |
| `volume` | volumul la pornire, 1-200 | `80` |

După o schimbare, repornește botul.

## Probleme frecvente

| Mesaj | Ce faci |
|---|---|
| `CANNOT LINK EXECUTABLE "node"` | `pkg upgrade -y`, apoi din nou comanda care a dat eroarea |
| `python is missing` / `ffmpeg is missing` | `pkg install python ffmpeg`, apoi `/repara` |
| `/play` zice că nu poate intra pe canal | rolul botului are nevoie de **Connect** și **Speak** pe canalul de voce |
| ❌ la melodii și după `/repara` | YouTube a schimbat ceva nou; reparația vine de obicei în câteva ore (cel mult 1-2 zile). Botul verifică singur în fiecare dimineață |
| `Tokenul nu e bun` | Developer Portal → Bot → Reset Token, apoi `npm run setup` |

## Pentru dezvoltare

```sh
npm install && npm test
```

Node 22.13+, discord.js 14, @discordjs/voice; `yt-dlp` (Python) și `ffmpeg` pentru sunet.

## Pe un PC sau laptop cu Windows

1. Instalează, în PowerShell: `winget install OpenJS.NodeJS.LTS Python.Python.3.12 Gyan.FFmpeg Git.Git`, apoi închide și redeschide PowerShell.
2. `cd $HOME; git clone https://github.com/golitarares/nova-music-bot; cd nova-music-bot; npm install; npm run setup`
3. Pornește-l cu dublu-click pe `start.bat` (fereastra trebuie să rămână deschisă).
4. Ca să pornească singur cu Windows: Win+R → `shell:startup` → pune acolo o scurtătură spre `start.bat`.
5. Setări → Sistem → Alimentare: la priză, „Stare de repaus” = **Niciodată**; capacul închis = **Nu face nimic**.

Botul trebuie să ruleze într-un singur loc: oprește-l pe telefon înainte să-l pornești pe PC.
