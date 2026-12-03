---
name: polycarbonate-guide
description: Guía de arquitectura, mapa de código, convenciones y recetas de extensión orgánica para el proyecto Polycarbonate (estudio interactivo 3D WebGL de discos ópticos y estuches). Úsala siempre que se necesite entender, modificar, depurar o integrar nuevas features en Polycarbonate.
---

# Polycarbonate — Guía de Arquitectura y Extensión

**Polycarbonate** es un estudio interactivo 3D WebGL de discos ópticos y estuches (`CD Jewel`, `Slimline`, `DVD Keep-Case`, `Blu-ray Keep-Case`) con shader GLSL de difracción iridiscente, audio procedural/foley con Web Audio API, archivo de dominio público conectado a Internet Archive y exportación de plantillas de impresión.

---

## 1. Stack Tecnológico

- **Frontend**: React `19.0.1` + TypeScript (`tsconfig.json`)
- **3D / WebGL**: Three.js (`^0.187.0`) + `@types/three`
- **Estilos y UI**: Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `motion` (`motion/react`)
- **Build & Dev**: Vite `8.3.0` (puerto `3000`, `base: './'` para GitHub Pages)
- **Package Manager**: Bun (`bun.lock`)

---

## 2. Mapa de Código

```
Polycarbonate/
├── index.html
├── package.json
├── vite.config.ts                     # base: './' y plugin copy-unbundled-src-assets
├── .github/workflows/deploy.yml       # CI/CD: lint + build + GitHub Pages
├── public/assets/                     # Assets estáticos (aistudio, disks)
└── src/
    ├── main.tsx                       # Entrypoint React
    ├── index.css                      # Estilos globales y Tailwind v4
    ├── App.tsx                        # Estado principal, atajos de teclado, persistencia localStorage y layout
    ├── types/
    │   └── cdCase.ts                  # Tipos centrales (CaseFormat, CdDiscType, AlbumPreset, CaseInteractionState, etc.)
    ├── data/
    │   ├── albums.ts                  # ALBUM_PRESETS y JAMES_RUSSELL_TRIBUTE_ALBUM
    │   └── publicArchive.ts           # Integración con Internet Archive (hydrateArchiveTracks, búsqueda)
    ├── audio/
    │   └── cdAudioEngine.ts           # CdAudioEngine: foley mecánico (tapa/disco/libreto) + sintetizador/streaming MP3
    ├── three/
    │   ├── cdCaseBuilder.ts           # Construcción de geometrías y materiales 3D de estuches y bandejas
    │   ├── discDiffractionShader.ts   # Shader GLSL personalizado de difracción iridiscente
    │   ├── proceduralTextures.ts      # Generación procedural de texturas (portadas, inlays, etiquetas)
    │   └── cdTemplateExporter.ts      # Exportación de plantillas (SVG, Disc PNG, Cover PNG 2048px)
    └── components/
        ├── CdCaseCanvas.tsx           # Escena Three.js, cámara, iluminación, interacción y captura PNG alfa
        ├── SideControls.tsx           # Panel lateral de estudio (StudioDrawerTab, controles de materiales/audio/archivo)
        ├── WelcomeModal.tsx           # Modal de bienvenida (persistido en localStorage)
        └── JamesRussellTributeModal.tsx # Modal homenaje a James T. Russell
```

---

## 3. Convenciones y Patrones Clave

1. **Estado centralizado en `src/App.tsx`**:
   - La interacción 3D (`lidOpen`, `discEjected`, `discFlipped`, `bookletOpen`, `isPlaying`, `spinSpeed`, `caseFinish`, `trayFinish`, `discFinish`) vive en `CaseInteractionState` (`src/types/cdCase.ts`).
   - Los álbumes personalizados del usuario se persisten en `localStorage` bajo `polycarbonate_custom_cds_v1`.
2. **Atajos de teclado**:
   - `O`: Abrir/cerrar tapa · `E`: Expulsar/insertar disco · `F`: Voltear disco · `Space`: Play/Pause · `H`: Mostrar/ocultar HUD.
3. **Rutas relativas**:
   - `vite.config.ts` usa `base: './'` para compatibilidad con GitHub Pages (`/Polycarbonate/`). Cualquier asset nuevo en `public/` debe referenciarse de forma relativa.

---

## 4. Recetas de Extensión Orgánica

### A. Añadir un nuevo formato de estuche (`CaseFormat`) o acabado (`CaseFinish` / `TrayFinish`)
1. Agrega el literal al union type correspondiente en `src/types/cdCase.ts`.
2. Implementa sus dimensiones, geometría o propiedades de material en `src/three/cdCaseBuilder.ts`.
3. Expón la opción en `src/components/SideControls.tsx` para que sea seleccionable desde el estudio.

### B. Añadir un nuevo tipo de disco (`CdDiscType`) o shader
1. Agrega el literal a `CdDiscType` en `src/types/cdCase.ts`.
2. Configura sus parámetros ópticos/iridiscentes en `src/three/discDiffractionShader.ts` (y textura si aplica en `src/three/proceduralTextures.ts`).
3. Añade el selector en `src/components/SideControls.tsx`.

### C. Añadir un nuevo álbum preset
1. Define un objeto `AlbumPreset` en `src/data/albums.ts` dentro de `ALBUM_PRESETS` (incluyendo `bpm`, `synthScale`, `tracks`, `artworkStyle` y acabados por defecto).

### D. Añadir un nuevo entorno de estudio (`StudioEnvironment`) o preset de cámara (`CameraPreset`)
1. Añade el literal en `src/types/cdCase.ts`.
2. Configura la iluminación/fondo o posición de cámara en `src/components/CdCaseCanvas.tsx`.
3. Si es una vista de cámara, regístrala en `CAMERA_VIEWS` dentro de `src/App.tsx`.

---

## 5. Comandos de Verificación

Antes de dar por terminada cualquier modificación, ejecuta siempre:

```bash
bun run lint   # Verificación de tipos TypeScript (tsc --noEmit)
bun run build  # Build de producción con Vite
```

Para desarrollo local:
```bash
bun run dev    # Inicia Vite en http://localhost:3000
```
