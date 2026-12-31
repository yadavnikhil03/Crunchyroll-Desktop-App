<p align="center">
  <img src="docs/assets/cards/peek.webp" alt="Version 2.0, Eyecatch: an odd-eyed cartoon cat peeking over the edge of the window" width="100%">
</p>

<h1 align="center">Crunchyroll Desktop App for Windows</h1>

<p align="center">
  <strong>An unofficial, open-source Crunchyroll client for Windows PC.</strong><br>
  Version 2.0 is a special version: <strong>Eyecatch</strong>.
</p>

<p align="center">
  <a href="https://github.com/yadavnikhil03/Crunchyroll-Desktop-App/releases/latest"><img src="https://img.shields.io/github/v/release/yadavnikhil03/Crunchyroll-Desktop-App?style=for-the-badge&color=ff7391&label=Latest%20Release" alt="Latest Release"></a>
  <a href="https://github.com/yadavnikhil03/Crunchyroll-Desktop-App/releases"><img src="https://img.shields.io/github/downloads/yadavnikhil03/Crunchyroll-Desktop-App/total?style=for-the-badge&color=ffc531" alt="Downloads"></a>
  <img src="https://img.shields.io/badge/Platform-Windows-3d2a80?style=for-the-badge" alt="Platform: Windows">
</p>

## Special version: Eyecatch

An **eyecatch** is the short illustrated card anime shows on either side of an ad break. In this version the app opens with one, then a cat's pupil opens and Crunchyroll is behind it. The cat is called Catch. Look for them in the name.

| | | | |
|---|---|---|---|
| ![Stare-down](docs/assets/cards/stare.webp) | ![Zoomies](docs/assets/cards/zoom.webp) | ![Lights out](docs/assets/cards/midnight.webp) | ![Petal](docs/assets/cards/hanami.webp) |
| ![Fireworks](docs/assets/cards/hanabi.webp) | ![Moon viewing](docs/assets/cards/tsukimi.webp) | ![Under the kotatsu](docs/assets/cards/kotatsu.webp) | ![Peekaboo](docs/assets/cards/peek.webp) |

## What it does

- **Eyecatches:** Eight cards. Some only turn up in one season or late at night, and you can play any of them from Settings.
- **Break card:** Leave a video paused for 90 seconds and an eyecatch shows the episode and how much is left. Move the mouse to go back.
- **A cat in the title bar:** Catch follows your pointer, watches the video with you and takes you home when clicked.
- **A cat on the page:** Catch sits in the corner of Crunchyroll while you browse, watches your pointer and hops to the other side when clicked. It stays off video pages, and you can turn it off.
- **Protected playback:** Widevine is built in, so Crunchyroll's video plays as it does in a browser.
- **Picture enhancement:** Optional sharpening and richer colour, applied on your GPU. Auto picks a level for your PC and lowers it if video drops frames. Stream resolution is still set by Crunchyroll.
- **Graphics modes:** Automatic, Best quality (dedicated GPU), Battery saver (integrated GPU) and Compatibility (no GPU, for black-screen-free Discord screen sharing).
- **Discord status:** Shows friends the series, episode and time left.
- **Winter theme:** Night blues and optional snowfall while you browse. It never snows over a video.
- **Picks up where you left off:** Remembers the window's size and position, and can reopen your last page.
- **Automatic updates.**

## Installation

1. Go to the [Releases](https://github.com/yadavnikhil03/Crunchyroll-Desktop-App/releases/latest) page.
2. Download the latest installer (e.g., `Crunchyroll-Desktop-App-Setup-2.0.0.exe`).
3. Run it, sign in to Crunchyroll and start watching.

Windows SmartScreen might show a warning, because the installer isn't widely known. Click **More info**, then **Run anyway**.

Already using the app? It updates by itself, and you stay signed in.

## Tech Stack

- **[Electron](https://www.electronjs.org/)** (CastLabs fork for Widevine DRM support)
- **[React](https://reactjs.org/)** 
- **[Tailwind CSS](https://tailwindcss.com/)**
- **Webpack**

## Build From Source

If you are a developer and want to build the app locally, you will need Node.js, Python, and a free [CastLabs EVS account](https://github.com/castlabs/electron-releases/wiki/EVS).

```bash
# Clone the repository
git clone https://github.com/yadavnikhil03/Crunchyroll-Desktop-App.git
cd Crunchyroll-Desktop-App

# Install dependencies
npm install

# Build the React frontend
npm run build

# Log in to CastLabs EVS (needed for Widevine signing)
python -m castlabs_evs.account reauth

# Package, sign and create the installer
npx electron-builder --win --publish never

# Check the signature before sharing the installer
python -m castlabs_evs.vmp verify-pkg release\win-unpacked
```


### Publishing a release

Upload these three files from `release\` to the GitHub release **without renaming them**. The auto-updater looks them up by name:

- `Crunchyroll-Desktop-App-Setup-<version>.exe`
- `Crunchyroll-Desktop-App-Setup-<version>.exe.blockmap`
- `latest.yml`

## Project layout

- `src/main` is the Electron main process. `eyecatch.js` decides when a card plays and `stage.js` shows it above the page.
- `src/renderer/art` holds the cat, the cards and the logo, all drawn in code.
- `src/shared/cards.js` lists the cards and when each can appear. To add one, add it there and draw it in `art/Cards.jsx`.

## Credits

Type is [Dela Gothic One](https://github.com/syakuzen/DelaGothic) and [M PLUS 2](https://github.com/coz-m/MPLUS_FONTS), both under the SIL Open Font License.

A fan project by Nikhil Yadav. Not affiliated with or endorsed by Crunchyroll.
