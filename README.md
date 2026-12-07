<div align="center">

<img src="public/assets/logo-animated.svg" alt="Polycarbonate Animated Logo" width="680" />

> **Interactive 3D WebGL optical disc studio (CD Jewel, Slimline, PSX, DVD, Blu-ray) with iridescent diffraction grating, procedural audio, public-domain archive, and print templates.**

> *Dedicated in tribute to **James T. Russell (1931–2026)**, inventor of digital-optical recording (`US Patent 3,501,586`), whose work made the Compact Disc, DVD, and Blu-ray possible.*

[![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)](https://github.com/theastrobruh/Polycarbonate/actions)
[![GitHub Pages](https://img.shields.io/badge/Live%20on-GitHub%20Pages-222?logo=github&logoColor=white)](https://theastrobruh.github.io/Polycarbonate/)
[![Three.js](https://img.shields.io/badge/Three.js-r187-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![React 19](https://img.shields.io/badge/React%2019-v19.0.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-v7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-v8.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Version](https://img.shields.io/badge/Version-v1.0.0-00E5FF)](#)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
[![Ko-fi](https://img.shields.io/badge/Support-Ko--fi-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/theastrobruh)

<br/>

[**💿 Open Polycarbonate**](https://theastrobruh.github.io/Polycarbonate/) · [**🎨 Astro.Studio**](https://theastrobruh.github.io/Astro.Studio/) · [**🚀 the.astro.os**](https://theastrobruh.github.io/the.astro.os/) · [**🎴 CardGram**](https://theastrobruh.github.io/CardGram/) · [**🖨️ Inkra**](https://theastrobruh.github.io/Inkra/) · [**☕ Support the Project**](https://ko-fi.com/theastrobruh)

</div>

---

## ✨ An Ecosystem: theAstroBruh Universe

**Polycarbonate** is part of the creative ecosystem built by **[theAstroBruh](https://github.com/theastrobruh)** (ft. Hydrogen), sharing the same web engineering philosophy: fast, tactile creative tools running directly in the browser with no heavy dependencies or external servers.

```
                          ┌───────────────────────────┐
                          │   theAstroBruh Universe   │
                          └─────────────┬─────────────┘
                                        │
        ┌───────────────────────────────┼───────────────────────────────┐
        ▼                               ▼                               ▼
  the.astro.os                    Polycarbonate                    Astro.Studio
  Web Desktop OS                 3D Optical Studio             Photo & Color Studio
```

---

## 🛠️ Key Features

| | Module | Details |
|---|---|---|
| 💿 | **3D Cases & Materials** | Switch between **Jewel Case**, **Slimline**, **DVD Keep-Case** (`135×190mm`), and translucent sapphire **Blu-ray Keep-Case** (`135×171mm`), with Clear, Smoked, Frosted, Amber, and Cobalt shells and customizable trays. |
| 🌈 | **Iridescent Diffraction Shader** | Custom GLSL shader with spectral iridescence for Standard 120mm, CD-R, Mini-CD 80mm, Vinyl-Top CD, 24K Gold Master, Picture Disc, **PSX Black Disc**, **DVD Dual-Layer**, and **Blu-ray 405nm**. |
| 🎨 | **Studio & Print Templates** | Upload your own cover, disc label, and audio, customize tracklists and liner notes, or download ready-to-edit **SVG**, **Disc PNG**, and **Cover PNG** (`2048px`) templates. |
| 📚 | **Public CD Archive** | Curated collection of public-domain and Creative Commons classics, plus live search powered by the Internet Archive (`archive.org`). |
| 🔊 | **Procedural Audio & Analog Foley** | Mechanical lid, disc, and booklet foley with spring physics and polyphonic Web Audio API playback (or direct MP3 streaming where available). |
| 📸 | **Studio Backdrops & Alpha PNG** | Transparent Checkerboard PNG, Matte Black, Gallery White, and Chroma Key Green (`#00b140`) stages with one-click high-resolution capture. |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `O` | Open / close the case lid |
| `E` | Eject / insert the disc |
| `F` | Flip the disc between label and diffraction side |
| `Space` | Play / pause audio and spin |
| `H` | Show / hide the interface (HUD) |

---

## 💻 Local Development

```bash
# Install dependencies (with Bun or npm)
bun install

# Start development server (http://localhost:3000)
bun run dev

# Type-check and build for production
bun run lint
bun run build
```

---

## 🚀 GitHub Pages Deployment

This repository includes the [deploy.yml](.github/workflows/deploy.yml) workflow and relative path configuration in [vite.config.ts](vite.config.ts):

1. Push the project to GitHub on the `main` branch.
2. Under **Settings → Pages**, select **Source: GitHub Actions**.
3. Every `push` to `main` will run `bun install --frozen-lockfile`, `bun run lint`, `bun run build`, and publish `dist/` to `https://<username>.github.io/Polycarbonate/`.

---

## 📄 License

MIT © 2026 [theAstroBruh](https://github.com/theastrobruh) ft Hydrogen
