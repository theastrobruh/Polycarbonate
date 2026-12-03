# Polycarbonate

Interactive 3D WebGL optical disc & case studio by **theAstroBruh ft Hydrogen** — built with Three.js, React 19, TypeScript, Tailwind CSS, and procedural Web Audio.

> Dedicated in tribute to **James T. Russell (1931–2026)**, inventor of digital-to-optical recording (`US Patent 3,501,586`), whose work made the Compact Disc, DVD, and Blu-ray possible.

## Features

- **Physical 3D Cases & Materials**: Switch between **Jewel Case**, **Slimline**, **DVD Keep-Case** (`135×190mm`), and translucent sapphire **Blu-ray Keep-Case** (`135×171mm`), with Clear, Smoked, Frosted, Amber, and Cobalt polycarbonate shells and customizable inner trays.
- **Custom Diffraction-Grating Shader**: Spectral iridescence across Standard 120mm, Burnable CD-R, 80mm Mini-CD, Vinyl-Top CD, 24K Gold Master, Picture Disc, **PSX Black Disc**, **DVD Dual-Layer**, and **Blu-ray 405nm** surfaces.
- **Custom Disc Studio & Print Templates**: Upload your own cover art, disc label art, and audio files, customize tracklists and liner notes, or download ready-to-edit **SVG**, **Disc PNG**, and **Cover PNG** (2048px) print templates.
- **Public CD Archive**: Curated public-domain & Creative Commons classics plus live search powered by the Internet Archive (`archive.org`).
- **Procedural Audio & Analog Foley**: Spring-staged mechanical lid/disc/booklet foley and polyphonic Web Audio playback (or direct MP3 streaming where supported).
- **Studio Backgrounds & Alpha PNG Export**: Seamless Transparent Checkerboard PNG, Matte Black, Gallery White, and Chroma Key Green (`#00b140`) stages with one-click high-res PNG capture.

## Tech Stack

- **3D Rendering**: Three.js (`MeshPhysicalMaterial`, PMREM `RoomEnvironment`, custom GLSL diffraction shader, `OrbitControls`, ACES Filmic tone mapping)
- **UI & Motion**: React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Lucide icons
- **Audio**: Web Audio API procedural polyphonic synth + analog mechanical foley

## Getting Started

```bash
# Install dependencies
npm install

# Run development server (http://localhost:3000)
npm run dev

# Type-check & lint
npm run lint

# Build production bundle (dist/)
npm run build
```

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `O` | Open / close case lid |
| `E` | Eject / seat disc |
| `F` | Flip disc between label and diffraction side |
| `Space` | Play / pause audio & spin |
| `H` | Toggle clean UI / HUD visibility |

## Deploying to GitHub Pages

A pre-configured workflow is included in `.github/workflows/deploy.yml`. Enable **Settings → Pages → Source: GitHub Actions** in your repository to publish automatically on every push to `main`.

## License

MIT © 2026 [theAstroBruh](https://github.com/theAstroBruh) ft Hydrogen
