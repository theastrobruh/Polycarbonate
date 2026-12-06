import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  buildCdCaseRig,
  CdCaseRig,
  getCaseFinishProps,
  getTrayFinishProps,
} from '../three/cdCaseBuilder';
import { getDiscAppearance } from '../three/discDiffractionShader';
import {
  createBackInlayTexture,
  createBluRayHeaderBadgeTexture,
  createContactShadowTexture,
  createDiscGrooveNormalMap,
  createDiscLabelTexture,
  createFrontCoverTexture,
  createInnerBookletTexture,
  createSpineTexture,
} from '../three/proceduralTextures';
import {
  AlbumPreset,
  CameraPreset,
  CaseInteractionState,
  CustomArtworkState,
  StudioEnvironment,
} from '../types/cdCase';

interface CdCaseCanvasProps {
  album: AlbumPreset;
  customArtwork: CustomArtworkState;
  state: CaseInteractionState;
  drawerOpen: boolean;
  cameraRequestTick: number;
  onPartClick: (part: 'lid' | 'disc' | 'booklet') => void;
  onRegisterSnapshotFn?: (fn: (() => string | null) | null) => void;
  getAudioEnergy?: () => number;
  onSceneReady?: () => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [2.28, 0.5, 5.34], target: [0.0, 0.0, 0.0] },
  front: { pos: [0.0, 0.02, 5.45], target: [0.0, 0.0, 0.0] },
  open: { pos: [-0.98, 0.54, 6.25], target: [-0.32, 0.0, 0.32] },
  back: { pos: [-1.85, 0.46, -5.58], target: [0.0, 0.0, 0.0] },
  spine: { pos: [-5.35, 0.28, 1.7], target: [-0.95, 0.0, 0.0] },
  disc: { pos: [0.68, 0.32, 3.65], target: [0.22, 0.04, 0.72] },
};

const ENVIRONMENT_THEMES: Record<
  StudioEnvironment,
  {
    bg: number | null;
    clearAlpha: number;
    useFog: boolean;
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    shadowOpacity: number;
  }
> = {
  black: {
    bg: 0x000000,
    clearAlpha: 1,
    useFog: true,
    keyColor: 0xfff8f0,
    keyIntensity: 1.42,
    hemiSky: 0xdbeafe,
    hemiGround: 0x18181b,
    hemiIntensity: 0.56,
    rimColor: 0xbae6fd,
    rimIntensity: 1.75,
    shadowOpacity: 0.0,
  },
  white: {
    bg: 0xeef1f5,
    clearAlpha: 1,
    useFog: true,
    keyColor: 0xfff8f0,
    keyIntensity: 1.35,
    hemiSky: 0xdbeafe,
    hemiGround: 0xd6d3d1,
    hemiIntensity: 0.58,
    rimColor: 0xe0f2fe,
    rimIntensity: 0.95,
    shadowOpacity: 0.22,
  },
  chroma: {
    bg: 0x00b140,
    clearAlpha: 1,
    useFog: false,
    keyColor: 0xfffaf2,
    keyIntensity: 1.38,
    hemiSky: 0xffffff,
    hemiGround: 0xd4d4d8,
    hemiIntensity: 0.56,
    rimColor: 0xffffff,
    rimIntensity: 1.15,
    shadowOpacity: 0.0,
  },
  transparent: {
    bg: null,
    clearAlpha: 0,
    useFog: false,
    keyColor: 0xfffaf2,
    keyIntensity: 1.4,
    hemiSky: 0xffffff,
    hemiGround: 0xd4d4d8,
    hemiIntensity: 0.58,
    rimColor: 0xffffff,
    rimIntensity: 1.35,
    shadowOpacity: 0.0,
  },
};

interface SpringScalar {
  value: number;
  velocity: number;
}

function stepSpring(
  spring: SpringScalar,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): boolean {
  const steps = dt > 0.022 ? 2 : 1;
  const subDt = Math.min(dt / steps, 0.02);
  for (let i = 0; i < steps; i++) {
    const force = (target - spring.value) * stiffness;
    const accel = force - spring.velocity * damping;
    spring.velocity += accel * subDt;
    spring.value += spring.velocity * subDt;
  }

  const settled =
    Math.abs(target - spring.value) < 0.0008 && Math.abs(spring.velocity) < 0.0015;
  if (settled) {
    spring.value = target;
    spring.velocity = 0;
  }
  return !settled;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function isVisibleInTree(obj: THREE.Object3D | null): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (!curr.visible) return false;
    curr = curr.parent;
  }
  return true;
}

function computeFramedCamera(
  presetKey: CameraPreset,
  aspect: number,
  drawerOpen: boolean,
  caseFormat: import('../types/cdCase').CaseFormat,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
) {
  const preset = CAMERA_PRESETS[presetKey];
  outTarget.set(preset.target[0], preset.target[1], preset.target[2]);
  outPos.set(preset.pos[0], preset.pos[1], preset.pos[2]);

  if ((caseFormat === 'dvd' || caseFormat === 'bluray') && presetKey !== 'disc') {
    _camOffset.copy(outPos).sub(outTarget).multiplyScalar(1.24);
    outPos.copy(outTarget).add(_camOffset);
  }

  if (aspect < 0.98) {
    const baseFactor =
      presetKey === 'open' || caseFormat === 'dvd' || caseFormat === 'bluray' ? 1.44 : 1.38;
    const distScale = Math.min(2.85, Math.max(1.16, baseFactor / Math.max(aspect, 0.44)));
    _camOffset.copy(outPos).sub(outTarget).multiplyScalar(distScale);
    outPos.copy(outTarget).add(_camOffset);
  } else if (drawerOpen) {
    outTarget.x -= 0.44;
    outPos.x -= 0.28;
    _camOffset.copy(outPos).sub(outTarget).multiplyScalar(1.06);
    outPos.copy(outTarget).add(_camOffset);
  }
}

export function CdCaseCanvas({
  album,
  customArtwork,
  state,
  drawerOpen,
  cameraRequestTick,
  onPartClick,
  onRegisterSnapshotFn,
  getAudioEnergy,
  onSceneReady,
}: CdCaseCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;

  const drawerOpenRef = useRef(drawerOpen);
  drawerOpenRef.current = drawerOpen;

  const albumRef = useRef(album);
  albumRef.current = album;
  const onSceneReadyRef = useRef(onSceneReady);
  onSceneReadyRef.current = onSceneReady;
  const hasNotifiedReadyRef = useRef(false);

  const customRef = useRef(customArtwork);
  customRef.current = customArtwork;

  const onPartClickRef = useRef(onPartClick);
  onPartClickRef.current = onPartClick;

  const sceneHandlesRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    rig: CdCaseRig;
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    isSoftwareGl: boolean;
    camAnimating: boolean;
    wakeLoop: () => void;
    textures: {
      front?: THREE.Texture;
      inner?: THREE.Texture;
      back?: THREE.Texture;
      spine?: THREE.Texture;
      label?: THREE.Texture;
    };
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const initAspect = width / height;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
    renderer.transmissionResolutionScale = 0.5;
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTheme = ENVIRONMENT_THEMES[stateRef.current.environment];
    renderer.setClearColor(envTheme.bg ?? 0x000000, envTheme.clearAlpha);
    scene.background = envTheme.bg !== null ? new THREE.Color(envTheme.bg) : null;
    scene.fog =
      envTheme.useFog && envTheme.bg !== null
        ? new THREE.FogExp2(envTheme.bg, 0.028)
        : null;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, initAspect, 0.1, 60);
    computeFramedCamera(
      stateRef.current.cameraPreset,
      initAspect,
      drawerOpenRef.current,
      stateRef.current.caseFormat,
      _camGoalPos,
      _camGoalTarget
    );
    camera.position.copy(_camGoalPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_camGoalTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 2.0;
    controls.maxDistance = 24.0;
    controls.enablePan = true;
    controls.update();

    const hemiLight = new THREE.HemisphereLight(
      envTheme.hemiSky,
      envTheme.hemiGround,
      envTheme.hemiIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(envTheme.keyColor, envTheme.keyIntensity);
    keyLight.position.set(3.8, 4.6, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(envTheme.rimColor, envTheme.rimIntensity);
    rimLight.position.set(-4.2, 2.2, -3.8);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxLeft = new THREE.RectAreaLight(0xffffff, 1.1, 4.5, 6.0);
      softboxLeft.position.set(-4.5, 1.5, 3.2);
      softboxLeft.lookAt(0, 0, 0);
      scene.add(softboxLeft);

      const softboxTop = new THREE.RectAreaLight(0xfff8f0, 0.9, 5.5, 3.5);
      softboxTop.position.set(1.2, 4.8, 2.5);
      softboxTop.lookAt(0, 0, 0);
      scene.add(softboxTop);
    }

    const grooveNormalMap = createDiscGrooveNormalMap(512);
    const contactShadowTex = createContactShadowTexture();
    const bdHeaderBadgeTex = createBluRayHeaderBadgeTexture(
      renderer.capabilities.getMaxAnisotropy()
    );

    const useAlphaFallback = isSoftwareGl || stateRef.current.environment === 'transparent';
    const rig = buildCdCaseRig({
      isSoftwareGl: useAlphaFallback,
      caseFinish: stateRef.current.caseFinish,
      trayFinish: stateRef.current.trayFinish,
      discFinish: stateRef.current.discFinish,
      discType: stateRef.current.discType,
      caseFormat: stateRef.current.caseFormat,
      grooveNormalMap,
      contactShadowTex,
    });
    rig.bdHeaderBadgeMaterial.map = bdHeaderBadgeTex;
    rig.bdHeaderBadgeMaterial.needsUpdate = true;
    rig.contactShadow.visible = envTheme.shadowOpacity > 0;
    (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = envTheme.shadowOpacity;

    // Audio-reactive Neon FX double-ring around the spinning disc
    const neonRingGeo = new THREE.RingGeometry(1.21, 1.26, 96);
    const neonRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(albumRef.current.accentColor),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const neonRing = new THREE.Mesh(neonRingGeo, neonRingMat);
    neonRing.position.set(0, 0, -0.008);
    rig.discPivot.add(neonRing);

    const neonHaloGeo = new THREE.RingGeometry(1.24, 1.38, 96);
    const neonHaloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(albumRef.current.secondaryColor),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const neonHalo = new THREE.Mesh(neonHaloGeo, neonHaloMat);
    neonHalo.position.set(0, 0, -0.01);
    rig.discPivot.add(neonHalo);

    // Audio-reactive starfield particles (visible only while music is playing)
    const starCount = 420;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 2.1 + Math.random() * 4.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: new THREE.Color('#ffffff'),
      size: 0.045,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.visible = false;
    scene.add(starPoints);

    // Shooting stars pool (active only while music plays)
    const shootingStars = Array.from({ length: 6 }, () => {
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array([0, 0, 0, -1, 0, 0]);
      const colors = new Float32Array([1, 1, 1, 0, 0, 0]);
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      scene.add(line);
      return {
        line,
        geo,
        mat,
        active: false,
        life: 0,
        maxLife: 0.7,
        vel: new THREE.Vector3(),
      };
    });
    scene.add(rig.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Second-order springs for organic, charming mechanical & entrance motion
    const skipIntro = prefersReducedMotion || isSoftwareGl;
    const springs = {
      entryY: { value: skipIntro ? 0 : -0.34, velocity: 0 },
      entryRotX: { value: skipIntro ? 0 : 0.14, velocity: 0 },
      entryRotY: { value: skipIntro ? 0 : -0.52, velocity: 0.45 },
      entryScale: { value: skipIntro ? 1 : 0.89, velocity: 0 },
      lid: { value: stateRef.current.lidOpen ? -1.96 : 0, velocity: 0 },
      booklet: { value: stateRef.current.lidOpen && stateRef.current.bookletOpen ? 1.12 : 0, velocity: 0 },
      discX: { value: stateRef.current.discEjected ? 0.34 : 0.11, velocity: 0 },
      discY: { value: stateRef.current.discEjected ? 0.08 : 0.0, velocity: 0 },
      discZ: { value: stateRef.current.discEjected ? 0.92 : -0.024, velocity: 0 },
      discFlip: {
        value: stateRef.current.discEjected && stateRef.current.discFlipped ? Math.PI : 0,
        velocity: 0,
      },
      spinVel: { value: 0, velocity: 0 },
    };

    let frameId = 0;
    let disposed = false;
    let loopActive = false;
    let lastTime = performance.now();
    let hoverCursorActive = false;
    let pointerDownPos = { x: 0, y: 0 };

    const handles = {
      renderer,
      scene,
      camera,
      controls,
      rig,
      keyLight,
      hemiLight,
      rimLight,
      isSoftwareGl,
      camAnimating: false,
      wakeLoop: () => {
        if (disposed || loopActive) return;
        loopActive = true;
        lastTime = performance.now();
        frameId = requestAnimationFrame(tick);
      },
      textures: {} as {
        front?: THREE.Texture;
        inner?: THREE.Texture;
        back?: THREE.Texture;
        spine?: THREE.Texture;
        label?: THREE.Texture;
      },
    };
    sceneHandlesRef.current = handles;

    const cancelCamAnim = () => {
      handles.camAnimating = false;
    };
    controls.addEventListener('start', cancelCamAnim);
    controls.addEventListener('change', () => {
      handles.wakeLoop();
    });

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick(now?: number) {
      if (disposed) return;
      const currentNow = now ?? performance.now();
      const rawDelta = (currentNow - lastTime) / 1000;
      lastTime = currentNow;
      const delta = Math.min(Math.max(rawDelta, 0.001), 0.1);

      const s = stateRef.current;
      let motionActive = false;

      // 1. Charming Spring Entrance Pose
      motionActive = stepSpring(springs.entryY, 0, 95, 13.5, delta) || motionActive;
      motionActive = stepSpring(springs.entryRotX, 0, 95, 14.0, delta) || motionActive;
      motionActive = stepSpring(springs.entryRotY, 0, 90, 13.5, delta) || motionActive;
      motionActive = stepSpring(springs.entryScale, 1, 105, 14.5, delta) || motionActive;

      // 2. Staged Collision-Free Mechanical Springs (Zero Lid/Booklet/Disc Clipping!)
      const desiredFlip = s.lidOpen && s.discEjected && s.discFlipped ? Math.PI : 0;
      const desiredEject = s.lidOpen && s.discEjected;
      const desiredBooklet = s.lidOpen && s.bookletOpen;

      // Booklet must wait until lid is substantially open before swinging out, and fold first when closing
      const lidClearForBooklet = springs.lid.value < -0.92;
      const targetBookletRot = desiredBooklet && lidClearForBooklet ? 1.12 : 0;
      motionActive =
        stepSpring(springs.booklet, targetBookletRot, 140, 24.5, delta) || motionActive;
      if (springs.booklet.value < 0) {
        springs.booklet.value = 0;
        springs.booklet.velocity = 0;
      }
      rig.bookletPivot.rotation.y = springs.booklet.value;

      // Disc waits for lid clearance to eject, and un-flips completely before retracting into the tray
      const lidClearForDisc = springs.lid.value < -0.80;
      const discFlipSafeToSeat = Math.abs(springs.discFlip.value) < 0.14;

      const targetDiscFlip =
        desiredFlip > 0 && springs.discZ.value > 0.76 ? Math.PI : 0;
      motionActive =
        stepSpring(springs.discFlip, targetDiscFlip, 115, 22.0, delta) || motionActive;
      if (springs.discFlip.value < 0) {
        springs.discFlip.value = 0;
        springs.discFlip.velocity = 0;
      }

      const holdOutForFlip = Math.abs(springs.discFlip.value) > 0.14;
      const shouldDiscBeOut = (desiredEject && lidClearForDisc) || holdOutForFlip;
      const isTallCase = s.caseFormat === 'dvd' || s.caseFormat === 'bluray';

      const targetDiscX = shouldDiscBeOut ? (isTallCase ? 0.22 : 0.34) : (isTallCase ? 0.0 : 0.11);
      const targetDiscY = shouldDiscBeOut ? 0.08 : 0.0;
      const targetDiscZ = shouldDiscBeOut ? (desiredFlip > 0 ? 1.08 : 0.94) : -0.024;

      motionActive = stepSpring(springs.discX, targetDiscX, 130, 23.2, delta) || motionActive;
      motionActive = stepSpring(springs.discY, targetDiscY, 130, 23.2, delta) || motionActive;
      motionActive = stepSpring(springs.discZ, targetDiscZ, 130, 23.2, delta) || motionActive;

      // Extra Z arc during 90-degree flip midpoint so disc rim stays strictly in front of tray & spindle
      const flipArc = Math.sin(Math.min(Math.PI, Math.max(0, springs.discFlip.value))) * 0.42;
      if (s.discOnly) {
        rig.discPivot.position.set(0, 0, 0);
      } else {
        rig.discPivot.position.set(
          springs.discX.value,
          springs.discY.value,
          springs.discZ.value + flipArc
        );
      }
      rig.discPivot.rotation.y = springs.discFlip.value;

      // Lid must wait for both disc and booklet to fully seat/fold before closing past -1.05 rad
      const discAndBookletCleared =
        springs.discZ.value < 0.03 &&
        discFlipSafeToSeat &&
        springs.booklet.value < 0.03;

      const targetLidRot = s.lidOpen
        ? -1.96
        : discAndBookletCleared
        ? 0
        : -1.05;
      motionActive = stepSpring(springs.lid, targetLidRot, 128, 23.4, delta) || motionActive;
      // Critically clamp lid angle to [ -2.1, 0 ] so front cover never overshoots into tray/back shell
      if (springs.lid.value > 0) {
        springs.lid.value = 0;
        springs.lid.velocity = 0;
      }
      rig.lidPivot.rotation.y = springs.lid.value;

      // 3. Smooth Spin-Up / Coast-Down Angular Velocity for Disc
      const targetSpinVel = s.isPlaying ? 1.85 * s.spinSpeed : 0;
      const spinChanging = stepSpring(springs.spinVel, targetSpinVel, 45, 11.5, delta);
      motionActive = spinChanging || Math.abs(springs.spinVel.value) > 0.002 || motionActive;

      if (Math.abs(springs.spinVel.value) > 0.001) {
        rig.discSpinGroup.rotation.z -= delta * springs.spinVel.value;
        rig.discUniforms.uDiscRotation.value = rig.discSpinGroup.rotation.z;
      }
      rig.discUniforms.uTime.value = currentNow * 0.001;

      // 4. Gentle Studio Levitation & Micro-Tilt when Active
      const tSec = currentNow * 0.001;

      // Audio-reactive Loop Neon FX & Starfield
      const energy = s.isPlaying ? (getAudioEnergy?.() ?? 0) : 0;
      const targetNeonOpacity = s.isPlaying ? 0.28 + energy * 0.68 : 0;
      neonRingMat.opacity += (targetNeonOpacity - neonRingMat.opacity) * Math.min(1, delta * 9);
      neonHaloMat.opacity += (targetNeonOpacity * 0.42 - neonHaloMat.opacity) * Math.min(1, delta * 7);
      neonRing.visible = neonRingMat.opacity > 0.005;
      neonHalo.visible = neonHaloMat.opacity > 0.005;
      if (neonRing.visible) {
        const pulseMix = 0.5 + 0.5 * Math.sin(tSec * 2.2);
        neonRingMat.color
          .set(albumRef.current.accentColor)
          .lerp(new THREE.Color(albumRef.current.secondaryColor), pulseMix);
        neonHaloMat.color
          .set(albumRef.current.secondaryColor)
          .lerp(new THREE.Color(albumRef.current.accentColor), pulseMix);
        const neonScale = 1 + energy * 0.075 + (s.isPlaying ? Math.sin(tSec * 4.5) * 0.01 : 0);
        const haloScale = 1 + energy * 0.14 + (s.isPlaying ? Math.cos(tSec * 3.1) * 0.018 : 0);
        neonRing.scale.set(neonScale, neonScale, 1);
        neonHalo.scale.set(haloScale, haloScale, 1);
        neonRing.rotation.z += delta * (1.2 + energy * 4.0);
        neonHalo.rotation.z -= delta * (0.7 + energy * 2.2);
      }

      const targetStarOpacity = s.isPlaying ? 0.35 + energy * 0.6 : 0;
      starMat.opacity += (targetStarOpacity - starMat.opacity) * Math.min(1, delta * 5);
      starPoints.visible = starMat.opacity > 0.008;
      if (starPoints.visible) {
        starMat.size = 0.036 + energy * 0.055;
        starMat.color
          .set('#ffffff')
          .lerp(new THREE.Color(albumRef.current.accentColor), 0.25 + energy * 0.5);
        starPoints.rotation.y += delta * (0.06 + energy * 0.28);
        starPoints.rotation.x += delta * (0.02 + energy * 0.1);
      }

      // Update shooting stars
      for (const st of shootingStars) {
        if (!st.active) {
          if (s.isPlaying && Math.random() < delta * (0.55 + energy * 2.2)) {
            st.active = true;
            st.life = 0;
            st.maxLife = 0.45 + Math.random() * 0.45;
            const sx = (Math.random() - 0.3) * 6.5;
            const sy = 1.2 + Math.random() * 2.8;
            const sz = -2.2 - Math.random() * 2.8;
            st.line.position.set(sx, sy, sz);
            st.vel.set(-(4.5 + Math.random() * 3.5), -(1.4 + Math.random() * 1.4), 0.3);
            st.mat.color
              .set('#ffffff')
              .lerp(new THREE.Color(albumRef.current.secondaryColor), 0.35 + energy * 0.4);
            st.line.visible = true;
          }
          continue;
        }
        st.life += delta;
        if (st.life >= st.maxLife || !s.isPlaying) {
          st.active = false;
          st.line.visible = false;
          st.mat.opacity = 0;
          continue;
        }
        st.line.position.addScaledVector(st.vel, delta);
        const progress = st.life / st.maxLife;
        const fade = Math.sin(progress * Math.PI);
        st.mat.opacity = fade * (0.75 + energy * 0.25);

        const tailLen = (0.45 + energy * 0.55) * fade;
        const posAttr = st.geo.getAttribute('position') as THREE.BufferAttribute;
        const dir = st.vel.clone().normalize().multiplyScalar(-tailLen);
        posAttr.setXYZ(1, dir.x, dir.y, dir.z);
        posAttr.needsUpdate = true;
      }
      const bobTarget = s.isPlaying && !prefersReducedMotion ? Math.sin(tSec * 1.65) * 0.036 : 0;
      const swayZTarget = s.isPlaying && !prefersReducedMotion ? Math.cos(tSec * 1.15) * 0.014 : 0;
      const swayXTarget = s.isPlaying && !prefersReducedMotion ? Math.sin(tSec * 0.9) * 0.01 : 0;

      rig.caseBody.position.y =
        springs.entryY.value + THREE.MathUtils.damp(rig.caseBody.position.y - springs.entryY.value, bobTarget, 4.5, delta);
      rig.caseBody.rotation.x =
        springs.entryRotX.value + THREE.MathUtils.damp(rig.caseBody.rotation.x - springs.entryRotX.value, swayXTarget, 4.0, delta);
      rig.caseBody.rotation.y = springs.entryRotY.value;
      rig.caseBody.rotation.z = THREE.MathUtils.damp(rig.caseBody.rotation.z, swayZTarget, 4.0, delta);
      rig.caseBody.scale.setScalar(springs.entryScale.value);

      // 5. Silky Camera Preset & Drawer Framing
      if (handles.camAnimating) {
        computeFramedCamera(
          s.cameraPreset,
          camera.aspect,
          drawerOpenRef.current,
          s.caseFormat,
          _camGoalPos,
          _camGoalTarget
        );

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.4, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.4, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.4, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.4, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.4, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.4, delta);

        if (
          camera.position.distanceToSquared(_camGoalPos) < 0.0003 &&
          controls.target.distanceToSquared(_camGoalTarget) < 0.0003
        ) {
          handles.camAnimating = false;
        }
      }

      const controlsChanged = controls.update();
      renderer.render(scene, camera);

      const stillAnimating =
        s.isPlaying ||
        handles.camAnimating ||
        controlsChanged ||
        motionActive ||
        Math.abs(rig.caseBody.position.y - bobTarget) > 0.001;

      if (stillAnimating) {
        if (isSoftwareGl) {
          afterDraw(() => tick());
        } else {
          frameId = requestAnimationFrame(tick);
        }
      } else {
        loopActive = false;
      }
    }

    const canvasEl = renderer.domElement;

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;

      const rect = canvasEl.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster
        .intersectObjects(rig.interactiveMeshes, false)
        .filter((h) => isVisibleInTree(h.object));
      if (hits.length > 0) {
        const part = hits[0].object.userData.interactivePart as 'lid' | 'disc' | 'booklet' | undefined;
        if (part) {
          onPartClickRef.current(part);
        }
      }
    };

    let lastHoverCheck = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      const rect = canvasEl.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster
        .intersectObjects(rig.interactiveMeshes, false)
        .filter((h) => isVisibleInTree(h.object));
      const hitInteractive = hits.length > 0;
      if (hitInteractive !== hoverCursorActive) {
        hoverCursorActive = hitInteractive;
        canvasEl.style.cursor = hitInteractive ? 'pointer' : 'grab';
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
      handles.wakeLoop();
    };

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      handles.camAnimating = true;
      handles.wakeLoop();
    };

    canvasEl.style.cursor = 'grab';
    canvasEl.addEventListener('pointerdown', handlePointerDown);
    canvasEl.addEventListener('pointerup', handlePointerUp);
    canvasEl.addEventListener('pointermove', handlePointerMove);
    canvasEl.addEventListener('webglcontextlost', handleContextLost);
    canvasEl.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('resize', handleResize);

    onRegisterSnapshotFn?.(() => {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    });

    handles.wakeLoop();

    return () => {
      onRegisterSnapshotFn?.(null);
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvasEl.removeEventListener('pointerdown', handlePointerDown);
      canvasEl.removeEventListener('pointerup', handlePointerUp);
      canvasEl.removeEventListener('pointermove', handlePointerMove);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);

      Object.values(handles.textures).forEach((t) => t?.dispose());
      grooveNormalMap.dispose();
      contactShadowTex.dispose();
      bdHeaderBadgeTex.dispose();
      envRT.texture.dispose();
      controls.dispose();
      rig.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
      sceneHandlesRef.current = null;
    };
  }, []);

  useEffect(() => {
    const h = sceneHandlesRef.current;
    if (!h) return;

    let cancelled = false;
    const maxAniso = h.renderer.capabilities.getMaxAnisotropy();

    const applyTextures = (
      customImg: HTMLImageElement | null,
      customDiscImg: HTMLImageElement | null,
      customBackImg: HTMLImageElement | null,
      customInsideImg: HTMLImageElement | null
    ) => {
      if (cancelled) return;
      const old = h.textures;

      const front = createFrontCoverTexture(
        album,
        customArtwork,
        customImg,
        maxAniso,
        state.caseFormat,
        state.discType
      );
      const inner = createInnerBookletTexture(
        album,
        customArtwork,
        maxAniso,
        state.caseFormat,
        customInsideImg,
        'left'
      );
      const innerRight = createInnerBookletTexture(
        album,
        customArtwork,
        maxAniso,
        state.caseFormat,
        null,
        'right'
      );
      const back = createBackInlayTexture(
        album,
        customArtwork,
        maxAniso,
        state.caseFormat,
        state.discType,
        customBackImg
      );
      const spine = createSpineTexture(
        album,
        customArtwork,
        maxAniso,
        state.caseFormat,
        state.discType
      );
      const label = createDiscLabelTexture(
        album,
        customArtwork,
        state.discFinish,
        state.discType,
        customImg,
        maxAniso,
        customDiscImg
      );

      h.rig.frontCoverMaterial.map = front;
      h.rig.frontCoverMaterial.needsUpdate = true;

      h.rig.innerBookletMaterial.map = inner;
      h.rig.innerBookletMaterial.needsUpdate = true;

      h.rig.innerBookletRightMaterial.map = innerRight;
      h.rig.innerBookletRightMaterial.needsUpdate = true;

      h.rig.backInlayMaterial.map = back;
      h.rig.backInlayMaterial.needsUpdate = true;

      h.rig.spineMaterial.map = spine;
      h.rig.spineMaterial.needsUpdate = true;

      h.rig.discLabelMaterial.map = label;
      h.rig.discLabelMaterial.needsUpdate = true;

      h.textures = { front, inner, back, spine, label };
      old.front?.dispose();
      old.inner?.dispose();
      old.back?.dispose();
      old.spine?.dispose();
      old.label?.dispose();

      h.wakeLoop();
      if (!hasNotifiedReadyRef.current) {
        hasNotifiedReadyRef.current = true;
        onSceneReadyRef.current?.();
      }
    };

    const loadOptionalImage = (url: string | null | undefined): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!url) {
          resolve(null);
          return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

    Promise.all([
      loadOptionalImage(customArtwork.coverImageUrl),
      loadOptionalImage(customArtwork.discImageUrl),
      loadOptionalImage(customArtwork.backImageUrl),
      loadOptionalImage(customArtwork.insideImageUrl),
    ]).then(([coverImg, discImg, backImg, insideImg]) => {
      applyTextures(coverImg, discImg, backImg, insideImg);
    });

    return () => {
      cancelled = true;
    };
  }, [album, customArtwork, state.discFinish, state.discType, state.caseFormat]);

  const isTransparentEnv = state.environment === 'transparent';

  useEffect(() => {
    const h = sceneHandlesRef.current;
    if (!h) return;

    h.rig.applyFormatAndDiscType(state.caseFormat, state.discType);

    const alphaSafeFallback = h.isSoftwareGl || isTransparentEnv;
    const caseProps = getCaseFinishProps(state.caseFinish, alphaSafeFallback);

    h.rig.plasticWindowMaterial.color.setHex(caseProps.windowColor);
    h.rig.plasticWindowMaterial.opacity = caseProps.windowOpacity;
    h.rig.plasticWindowMaterial.roughness = caseProps.windowRoughness;
    h.rig.plasticWindowMaterial.clearcoat = caseProps.clearcoat;
    h.rig.plasticWindowMaterial.needsUpdate = true;

    h.rig.plasticFrameMaterial.color.setHex(caseProps.frameColor);
    h.rig.plasticFrameMaterial.attenuationColor.setHex(caseProps.attenuationColor);
    h.rig.plasticFrameMaterial.opacity = caseProps.frameOpacity;
    h.rig.plasticFrameMaterial.transmission = caseProps.transmission;
    h.rig.plasticFrameMaterial.transparent = alphaSafeFallback;
    h.rig.plasticFrameMaterial.depthWrite = !alphaSafeFallback;
    h.rig.plasticFrameMaterial.roughness = caseProps.frameRoughness;
    h.rig.plasticFrameMaterial.clearcoat = caseProps.clearcoat;
    h.rig.plasticFrameMaterial.needsUpdate = true;

    const trayProps = getTrayFinishProps(state.trayFinish, alphaSafeFallback);
    h.rig.trayMaterial.color.setHex(trayProps.color);
    h.rig.trayMaterial.roughness = trayProps.roughness;
    h.rig.trayMaterial.metalness = trayProps.metalness;
    h.rig.trayMaterial.transmission = trayProps.transmission;
    h.rig.trayMaterial.transparent = trayProps.transparent;
    h.rig.trayMaterial.opacity = trayProps.opacity;
    h.rig.trayMaterial.needsUpdate = true;

    const isBdShell = state.caseFormat === 'bluray';
    h.rig.keepCaseShellMaterial.color.setHex(
      isBdShell ? 0x1b66e8 : state.trayFinish === 'cream' ? 0xded9cf : 0x17191f
    );
    h.rig.keepCaseShellMaterial.roughness = isBdShell ? 0.16 : 0.42;
    h.rig.keepCaseShellMaterial.transmission = isBdShell && !alphaSafeFallback ? 0.68 : 0.0;
    h.rig.keepCaseShellMaterial.transparent = isBdShell && alphaSafeFallback;
    h.rig.keepCaseShellMaterial.opacity = isBdShell && alphaSafeFallback ? 0.8 : 1.0;
    h.rig.keepCaseShellMaterial.clearcoat = isBdShell ? 1.0 : 0.26;
    h.rig.keepCaseShellMaterial.needsUpdate = true;

    const discSpec = getDiscAppearance(state.discFinish, state.discType);
    h.rig.discDataMaterial.color.setHex(discSpec.color);
    h.rig.discDataMaterial.roughness = discSpec.roughness;
    h.rig.discDataMaterial.metalness = discSpec.metalness;
    h.rig.discDataMaterial.iridescence = discSpec.iridescence;
    h.rig.discUniforms.uIntensity.value = discSpec.diffractionStrength;
    h.rig.discUniforms.uBaseTint.value.setHex(discSpec.tint);

    h.rig.discTopCoreMaterial.color.setHex(discSpec.color);
    h.rig.discTopCoreMaterial.roughness = discSpec.roughness;
    h.rig.discTopCoreMaterial.metalness = discSpec.metalness;

    const envTheme = ENVIRONMENT_THEMES[state.environment];
    h.renderer.setClearColor(envTheme.bg ?? 0x000000, envTheme.clearAlpha);
    h.scene.background = envTheme.bg !== null ? new THREE.Color(envTheme.bg) : null;
    h.scene.fog =
      envTheme.useFog && envTheme.bg !== null
        ? new THREE.FogExp2(envTheme.bg, 0.028)
        : null;
    h.keyLight.color.setHex(envTheme.keyColor);
    h.keyLight.intensity = envTheme.keyIntensity;
    h.hemiLight.color.setHex(envTheme.hemiSky);
    h.hemiLight.groundColor.setHex(envTheme.hemiGround);
    h.hemiLight.intensity = envTheme.hemiIntensity;
    h.rimLight.color.setHex(envTheme.rimColor);
    h.rimLight.intensity = envTheme.rimIntensity;

    h.rig.contactShadow.visible = envTheme.shadowOpacity > 0;
    (h.rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = envTheme.shadowOpacity;

    h.wakeLoop();
  }, [
    state.caseFinish,
    state.trayFinish,
    state.discFinish,
    state.discType,
    state.caseFormat,
    isTransparentEnv,
  ]);

  useEffect(() => {
    const h = sceneHandlesRef.current;
    if (!h) return;
    const envTheme = ENVIRONMENT_THEMES[state.environment];
    h.scene.background = envTheme.bg !== null ? new THREE.Color(envTheme.bg) : null;
    if (h.scene.fog instanceof THREE.FogExp2) {
      h.scene.fog.color.setHex(envTheme.bg ?? 0x000000);
      h.scene.fog.density = envTheme.useFog && envTheme.bg !== null ? 0.015 : 0;
    }
    h.rig.contactShadow.visible = envTheme.shadowOpacity > 0;
    (h.rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = envTheme.shadowOpacity;
    h.wakeLoop();
  }, [state.environment]);

  useEffect(() => {
    const h = sceneHandlesRef.current;
    if (!h) return;
    h.camAnimating = true;
    h.wakeLoop();
  }, [state.cameraPreset, state.caseFormat, drawerOpen, cameraRequestTick]);

  useEffect(() => {
    const h = sceneHandlesRef.current;
    if (!h) return;
    if (state.discOnly) {
      h.rig.root.traverse((obj) => {
        if (obj !== h.rig.root) {
          obj.visible = false;
        }
      });
      let p: THREE.Object3D | null = h.rig.discPivot;
      while (p && p !== h.rig.root) {
        p.visible = true;
        p = p.parent;
      }
      h.rig.discPivot.traverse((obj) => {
        obj.visible = true;
      });
      h.rig.contactShadow.visible = true;
    } else {
      h.rig.root.traverse((obj) => {
        obj.visible = true;
      });
      h.rig.applyFormatAndDiscType(state.caseFormat, state.discType);
    }
    h.wakeLoop();
  }, [state.discOnly, state.caseFormat, state.discType]);

  useEffect(() => {
    sceneHandlesRef.current?.wakeLoop();
  }, [
    state.lidOpen,
    state.discEjected,
    state.discFlipped,
    state.discOnly,
    state.bookletOpen,
    state.isPlaying,
    state.spinSpeed,
  ]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/90 text-zinc-100 z-20">
          <div className="text-center max-w-sm px-6">
            <p className="font-display text-lg font-semibold mb-1">WebGL Context Paused</p>
            <p className="text-sm text-zinc-400">
              Restoring 3D polycarbonate rendering context.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
