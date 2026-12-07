<div align="center">

<img src="public/assets/logo-animated.svg" alt="Polycarbonate Animated Logo" width="680" />

> **Estudio interactivo 3D WebGL de discos ópticos y estuches (CD Jewel, Slimline, PSX, DVD, Blu-ray) con shader de difracción iridiscente, audio procedural, archivo de dominio público y plantillas de impresión.**

> *Dedicado en homenaje a **James T. Russell (1931–2026)**, inventor de la grabación digital-óptica (`US Patent 3,501,586`), cuyo trabajo hizo posible el Compact Disc, el DVD y el Blu-ray.*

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

## ✨ Un Ecosistema: theAstroBruh Universe

**Polycarbonate** forma parte del ecosistema creativo desarrollado por **[theAstroBruh](https://github.com/theastrobruh)** (ft. Hydrogen), compartiendo la misma filosofía de ingeniería web: herramientas creativas rápidas, táctiles y ejecutadas directamente en el navegador sin dependencias pesadas ni servidores externos.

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

## 🛠️ Características principales

| | Módulo | Detalles |
|---|---|---|
| 💿 | **Estuches y Materiales 3D** | Cambia entre **Jewel Case**, **Slimline**, **DVD Keep-Case** (`135×190mm`) y **Blu-ray Keep-Case** zafiro translúcido (`135×171mm`), con carcasas Clear, Smoked, Frosted, Amber y Cobalt y bandejas personalizables. |
| 🌈 | **Shader de Difracción Iridiscente** | Shader GLSL personalizado con iridiscencia espectral para Standard 120mm, CD-R, Mini-CD 80mm, Vinyl-Top CD, 24K Gold Master, Picture Disc, **PSX Black Disc**, **DVD Dual-Layer** y **Blu-ray 405nm**. |
| 🎨 | **Estudio y Plantillas de Impresión** | Sube tu propia portada, etiqueta de disco y audio, personaliza tracklists y notas, o descarga plantillas listas para editar en **SVG**, **Disc PNG** y **Cover PNG** (`2048px`). |
| 📚 | **Archivo Público de CDs** | Colección curada de clásicos en dominio público y Creative Commons, además de búsqueda en vivo conectada a Internet Archive (`archive.org`). |
| 🔊 | **Audio Procedural y Foley Analógico** | Foley mecánico de tapa, disco y libreto con física de resorte y reproducción polifónica con Web Audio API (o streaming MP3 directo donde esté disponible). |
| 📸 | **Fondos de Estudio y PNG Alfa** | Escenarios Transparent Checkerboard PNG, Matte Black, Gallery White y Chroma Key Green (`#00b140`) con captura en alta resolución con un clic. |

---

## ⌨️ Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `O` | Abrir / cerrar la tapa del estuche |
| `E` | Expulsar / insertar el disco |
| `F` | Voltear el disco entre la etiqueta y la cara de difracción |
| `Space` | Reproducir / pausar audio y giro |
| `H` | Mostrar / ocultar la interfaz (HUD) |

---

## 💻 Desarrollo local

```bash
# Instalar dependencias (con Bun o npm)
bun install

# Iniciar servidor de desarrollo (http://localhost:3000)
bun run dev

# Verificar tipos y compilar para producción
bun run lint
bun run build
```

---

## 🚀 Despliegue en GitHub Pages

Este repositorio incluye el flujo de trabajo [deploy.yml](.github/workflows/deploy.yml) y la configuración de rutas relativas en [vite.config.ts](vite.config.ts):

1. Sube el proyecto a GitHub en la rama `main`.
2. En **Settings → Pages**, selecciona **Source: GitHub Actions**.
3. Cada `push` a `main` ejecutará `bun install --frozen-lockfile`, `bun run lint`, `bun run build` y publicará `dist/` en `https://<usuario>.github.io/Polycarbonate/`.

---

## 📄 Licencia

MIT © 2026 [theAstroBruh](https://github.com/theastrobruh) ft Hydrogen
