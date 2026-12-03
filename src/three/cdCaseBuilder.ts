import * as THREE from 'three';
import { CaseFinish, CaseFormat, CdDiscType, DiscFinish, TrayFinish } from '../types/cdCase';
import {
  createDiffractionDiscMaterial,
  DiffractionUniforms,
  getDiscAppearance,
} from './discDiffractionShader';

export interface CdCaseRig {
  root: THREE.Group;
  caseBody: THREE.Group;
  backShellGroup: THREE.Group;
  inlayGroup: THREE.Group;
  lidPivot: THREE.Group;
  bookletPivot: THREE.Group;
  discPivot: THREE.Group;
  discSpinGroup: THREE.Group;
  discScaleGroup: THREE.Group;
  discClearHub: THREE.Mesh;
  contactShadow: THREE.Mesh;

  // Dual-tier polycarbonate materials + keep-case polypropylene/sapphire shell
  plasticWindowMaterial: THREE.MeshPhysicalMaterial;
  plasticFrameMaterial: THREE.MeshPhysicalMaterial;
  trayMaterial: THREE.MeshPhysicalMaterial;
  keepCaseShellMaterial: THREE.MeshPhysicalMaterial;
  bdHeaderBadgeMaterial: THREE.MeshStandardMaterial;
  frontCoverMaterial: THREE.MeshStandardMaterial;
  innerBookletMaterial: THREE.MeshStandardMaterial;
  innerBookletRightMaterial: THREE.MeshStandardMaterial;
  backInlayMaterial: THREE.MeshStandardMaterial;
  spineMaterial: THREE.MeshStandardMaterial;
  discTopCoreMaterial: THREE.MeshPhysicalMaterial;
  discLabelMaterial: THREE.MeshPhysicalMaterial;
  discDataMaterial: THREE.MeshPhysicalMaterial;
  discUniforms: DiffractionUniforms;

  interactiveMeshes: THREE.Object3D[];
  applyFormatAndDiscType: (caseFormat: CaseFormat, discType: CdDiscType) => void;
  dispose: () => void;
}

export function getCaseFinishProps(
  finish: CaseFinish,
  isSoftwareGl: boolean
): {
  windowColor: number;
  windowOpacity: number;
  windowRoughness: number;
  frameColor: number;
  attenuationColor: number;
  frameOpacity: number;
  transmission: number;
  frameRoughness: number;
  clearcoat: number;
} {
  switch (finish) {
    case 'smoked':
      return {
        windowColor: 0x1c202a,
        windowOpacity: 0.18,
        windowRoughness: 0.03,
        frameColor: 0x363b47,
        attenuationColor: 0x1d2028,
        frameOpacity: isSoftwareGl ? 0.45 : 1.0,
        transmission: isSoftwareGl ? 0 : 0.82,
        frameRoughness: 0.06,
        clearcoat: 1.0,
      };
    case 'frosted':
      return {
        windowColor: 0xeaf0f6,
        windowOpacity: 0.24,
        windowRoughness: 0.34,
        frameColor: 0xe4ebf2,
        attenuationColor: 0xd8e2ee,
        frameOpacity: isSoftwareGl ? 0.52 : 1.0,
        transmission: isSoftwareGl ? 0 : 0.86,
        frameRoughness: 0.32,
        clearcoat: 0.4,
      };
    case 'amber':
      return {
        windowColor: 0xf4b668,
        windowOpacity: 0.14,
        windowRoughness: 0.03,
        frameColor: 0xf6c37b,
        attenuationColor: 0xde821c,
        frameOpacity: isSoftwareGl ? 0.38 : 1.0,
        transmission: isSoftwareGl ? 0 : 0.88,
        frameRoughness: 0.05,
        clearcoat: 1.0,
      };
    case 'cobalt':
      return {
        windowColor: 0x6cb4ff,
        windowOpacity: 0.14,
        windowRoughness: 0.03,
        frameColor: 0x8cc5ff,
        attenuationColor: 0x1b6ed6,
        frameOpacity: isSoftwareGl ? 0.38 : 1.0,
        transmission: isSoftwareGl ? 0 : 0.88,
        frameRoughness: 0.05,
        clearcoat: 1.0,
      };
    case 'clear':
    default:
      return {
        windowColor: 0xffffff,
        windowOpacity: 0.045,
        windowRoughness: 0.02,
        frameColor: 0xf6faff,
        attenuationColor: 0xe8f3ff,
        frameOpacity: isSoftwareGl ? 0.26 : 1.0,
        transmission: isSoftwareGl ? 0 : 0.92,
        frameRoughness: 0.04,
        clearcoat: 1.0,
      };
  }
}

export function getTrayFinishProps(
  finish: TrayFinish,
  isSoftwareGl: boolean
): {
  color: number;
  roughness: number;
  metalness: number;
  transmission: number;
  opacity: number;
  transparent: boolean;
} {
  switch (finish) {
    case 'clear':
      return {
        color: 0xf2f6fa,
        roughness: 0.14,
        metalness: 0.0,
        transmission: isSoftwareGl ? 0 : 0.82,
        opacity: isSoftwareGl ? 0.34 : 1.0,
        transparent: isSoftwareGl,
      };
    case 'cream':
      return {
        color: 0xebe6dc,
        roughness: 0.46,
        metalness: 0.02,
        transmission: 0,
        opacity: 1.0,
        transparent: false,
      };
    case 'teal':
      return {
        color: 0x2c8c89,
        roughness: 0.18,
        metalness: 0.04,
        transmission: isSoftwareGl ? 0 : 0.65,
        opacity: isSoftwareGl ? 0.72 : 1.0,
        transparent: isSoftwareGl,
      };
    case 'charcoal':
    default:
      return {
        color: 0x1c1e24,
        roughness: 0.44,
        metalness: 0.05,
        transmission: 0,
        opacity: 1.0,
        transparent: false,
      };
  }
}

export function buildCdCaseRig(options: {
  isSoftwareGl: boolean;
  caseFinish: CaseFinish;
  trayFinish: TrayFinish;
  discFinish: DiscFinish;
  discType: CdDiscType;
  caseFormat: CaseFormat;
  grooveNormalMap: THREE.Texture;
  contactShadowTex: THREE.Texture;
}): CdCaseRig {
  const {
    isSoftwareGl,
    caseFinish,
    trayFinish,
    discFinish,
    discType,
    caseFormat,
    grooveNormalMap,
    contactShadowTex,
  } = options;

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };

  // Standard CD jewel case proportions: 142mm (2.84) x 125mm (2.50) x 10mm (0.20)
  const W = 2.84;
  const H = 2.5;
  const D = 0.2;
  const wallT = 0.024;
  const discCenterX = 0.11; // Asymmetric offset due to left spine grip strip

  const root = new THREE.Group();
  const caseBody = new THREE.Group();
  root.add(caseBody);

  const caseProps = getCaseFinishProps(caseFinish, isSoftwareGl);

  // 1) Crisp flat clear window material (NO thick-slab transmission offset -> zero double-ghosted spine!)
  const plasticWindowMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: caseProps.windowColor,
      metalness: 0.04,
      roughness: caseProps.windowRoughness,
      ior: 1.586,
      reflectivity: 1.0,
      transparent: true,
      opacity: caseProps.windowOpacity,
      clearcoat: caseProps.clearcoat,
      clearcoatRoughness: 0.015,
      sheen: 0.14,
      sheenRoughness: 0.24,
      sheenColor: new THREE.Color(0xeef6ff),
      envMapIntensity: 2.25,
      specularIntensity: 1.0,
      depthWrite: false,
      side: THREE.FrontSide,
    })
  );

  // 2) Molded frame/rail/hinge polycarbonate material (subtle authentic thin-wall refraction)
  const plasticFrameMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: caseProps.frameColor,
      metalness: 0.0,
      roughness: caseProps.frameRoughness,
      ior: 1.586,
      thickness: 0.02,
      transmission: caseProps.transmission,
      transparent: isSoftwareGl,
      opacity: caseProps.frameOpacity,
      attenuationColor: new THREE.Color(caseProps.attenuationColor),
      attenuationDistance: 1.5,
      clearcoat: caseProps.clearcoat,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.1,
      specularIntensity: 1.0,
      depthWrite: !isSoftwareGl,
    })
  );

  const trayProps = getTrayFinishProps(trayFinish, isSoftwareGl);
  const trayMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: trayProps.color,
      roughness: trayProps.roughness,
      metalness: trayProps.metalness,
      transmission: trayProps.transmission,
      transparent: trayProps.transparent,
      opacity: trayProps.opacity,
      ior: 1.49,
      thickness: 0.04,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.1,
    })
  );

  const keepCaseShellMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: caseFormat === 'bluray' ? 0x1b66e8 : 0x17191f,
      roughness: caseFormat === 'bluray' ? 0.16 : 0.42,
      metalness: 0.02,
      transmission: caseFormat === 'bluray' && !isSoftwareGl ? 0.68 : 0.0,
      transparent: caseFormat === 'bluray' && isSoftwareGl,
      opacity: caseFormat === 'bluray' && isSoftwareGl ? 0.8 : 1.0,
      ior: 1.54,
      thickness: 0.06,
      attenuationColor: new THREE.Color(0x1e40af),
      attenuationDistance: 1.2,
      clearcoat: caseFormat === 'bluray' ? 1.0 : 0.26,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.45,
    })
  );

  const bdHeaderBadgeMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      roughness: 0.2,
      metalness: 0.72,
      depthWrite: false,
      envMapIntensity: 1.4,
    })
  );

  const frontCoverMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.32,
    })
  );
  const innerBookletMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.28,
      side: THREE.FrontSide,
    })
  );
  const innerBookletRightMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.28,
      side: THREE.FrontSide,
    })
  );
  const backInlayMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.32,
    })
  );
  const spineMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.76,
      metalness: 0.0,
      envMapIntensity: 0.32,
    })
  );

  const interactiveMeshes: THREE.Object3D[] = [];

  // ============================================================================
  // 1. CLEAR OUTER BACK SHELL & RAILS (Non-overlapping joinery)
  // ============================================================================
  const backShellGroup = new THREE.Group();
  caseBody.add(backShellGroup);

  // Back flat window pane (fits inside outer rails, zero overlap)
  const backPlateGeo = trackGeo(new THREE.PlaneGeometry(W - wallT * 2, H - wallT * 2));
  const backPlate = new THREE.Mesh(backPlateGeo, plasticWindowMaterial);
  backPlate.position.z = -D / 2;
  backPlate.rotation.y = Math.PI; // Outward normal -Z
  backPlate.renderOrder = 6;
  backShellGroup.add(backPlate);

  // Top & bottom back rails (cleanly separated from front lid at +0.028 to avoid closed-case rail clipping)
  const backRailDepth = D * 0.63;
  const backRailCenterZ = -D / 2 + backRailDepth * 0.5;
  const railGeo = trackGeo(new THREE.BoxGeometry(W, wallT, backRailDepth));
  const topBackRail = new THREE.Mesh(railGeo, plasticFrameMaterial);
  topBackRail.position.set(0, H / 2 - wallT / 2, backRailCenterZ);
  topBackRail.renderOrder = 5;
  backShellGroup.add(topBackRail);

  const bottomBackRail = new THREE.Mesh(railGeo, plasticFrameMaterial);
  bottomBackRail.position.set(0, -H / 2 + wallT / 2, backRailCenterZ);
  bottomBackRail.renderOrder = 5;
  backShellGroup.add(bottomBackRail);

  // Left & right side clear walls (height fits strictly between top/bottom rails!)
  const sideWallGeo = trackGeo(new THREE.BoxGeometry(wallT, H - wallT * 2, backRailDepth));
  const leftClearWall = new THREE.Mesh(sideWallGeo, plasticFrameMaterial);
  leftClearWall.position.set(-W / 2 + wallT / 2, 0, backRailCenterZ);
  leftClearWall.renderOrder = 5;
  backShellGroup.add(leftClearWall);

  const rightClearWall = new THREE.Mesh(sideWallGeo, plasticFrameMaterial);
  rightClearWall.position.set(W / 2 - wallT / 2, 0, backRailCenterZ);
  rightClearWall.renderOrder = 5;
  backShellGroup.add(rightClearWall);

  // ============================================================================
  // 2. BACK INLAY PAPER CARD & LEFT/RIGHT FOLDED SPINES
  // ============================================================================
  const inlayGroup = new THREE.Group();
  caseBody.add(inlayGroup);

  const backInlayGeo = trackGeo(new THREE.PlaneGeometry(W - wallT * 2 - 0.048, H - wallT * 2 - 0.048));
  const backInlayMesh = new THREE.Mesh(backInlayGeo, backInlayMaterial);
  backInlayMesh.position.set(0, 0, -D / 2 + 0.012);
  backInlayMesh.rotation.y = Math.PI; // Faces -Z (out the back)
  inlayGroup.add(backInlayMesh);

  // Inner backing sheet behind tray
  const innerInlaySheet = new THREE.Mesh(
    backInlayGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6e3dc,
        roughness: 0.72,
      })
    )
  );
  innerInlaySheet.position.set(0, 0, -D / 2 + 0.014);
  inlayGroup.add(innerInlaySheet);

  // Folded Left & Right Paper Spine Strips (placed cleanly inside the clear walls)
  const spineGeo = trackGeo(new THREE.PlaneGeometry(H - wallT * 2 - 0.02, D * 0.54));
  const leftSpineMesh = new THREE.Mesh(spineGeo, spineMaterial);
  leftSpineMesh.position.set(-W / 2 + wallT + 0.005, 0, backRailCenterZ);
  leftSpineMesh.rotation.y = -Math.PI / 2;
  leftSpineMesh.rotation.z = Math.PI / 2;
  inlayGroup.add(leftSpineMesh);

  const rightSpineMesh = new THREE.Mesh(spineGeo, spineMaterial);
  rightSpineMesh.position.set(W / 2 - wallT - 0.005, 0, backRailCenterZ);
  rightSpineMesh.rotation.y = Math.PI / 2;
  rightSpineMesh.rotation.z = -Math.PI / 2;
  inlayGroup.add(rightSpineMesh);

  // ============================================================================
  // 3. INNER MOLDED DISC TRAY + 80MM STEP WELL + RIBBED SPINE + ROSETTE SPINDLE
  // ============================================================================
  const trayGroup = new THREE.Group();
  caseBody.add(trayGroup);

  const trayFloorGeo = trackGeo(new THREE.BoxGeometry(W - wallT * 2 - 0.024, H - wallT * 2 - 0.024, 0.02));
  const trayFloor = new THREE.Mesh(trayFloorGeo, trayMaterial);
  trayFloor.position.set(0, 0, -D / 2 + 0.032);
  trayFloor.receiveShadow = true;
  trayGroup.add(trayFloor);

  // Raised tray frame with 120mm circular CD well cutout
  const trayOuterShape = new THREE.Shape();
  const tw = (W - wallT * 2 - 0.026) / 2;
  const th = (H - wallT * 2 - 0.026) / 2;
  trayOuterShape.moveTo(-tw, -th);
  trayOuterShape.lineTo(tw, -th);
  trayOuterShape.lineTo(tw, th);
  trayOuterShape.lineTo(-tw, th);
  trayOuterShape.closePath();

  const wellHole = new THREE.Path();
  wellHole.absarc(discCenterX, 0, 1.225, 0, Math.PI * 2, true);
  trayOuterShape.holes.push(wellHole);

  const trayRimGeo = trackGeo(
    new THREE.ExtrudeGeometry(trayOuterShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 64,
    })
  );
  const trayRim = new THREE.Mesh(trayRimGeo, trayMaterial);
  trayRim.position.set(0, 0, -D / 2 + 0.042);
  trayRim.castShadow = true;
  trayRim.receiveShadow = true;
  trayGroup.add(trayRim);

  // Recessed 80mm Mini-CD inner cradle ring inside the tray floor
  const miniStepGeo = trackGeo(new THREE.RingGeometry(0.815, 0.84, 64));
  const miniStepRing = new THREE.Mesh(miniStepGeo, trayMaterial);
  miniStepRing.position.set(discCenterX, 0, -D / 2 + 0.044);
  trayGroup.add(miniStepRing);

  // Iconic Left-Edge Ribbed Grip Strip (26 molded ribs via InstancedMesh)
  const ribCount = 26;
  const ribGeo = trackGeo(new THREE.BoxGeometry(0.145, 0.028, 0.02));
  const ribInstanced = new THREE.InstancedMesh(ribGeo, trayMaterial, ribCount);
  const ribDummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const yPos = -1.04 + (i / (ribCount - 1)) * 2.08;
    ribDummy.position.set(-1.255, yPos, -D / 2 + 0.095);
    ribDummy.updateMatrix();
    ribInstanced.setMatrixAt(i, ribDummy.matrix);
  }
  ribInstanced.instanceMatrix.needsUpdate = true;
  ribInstanced.computeBoundingSphere();
  trayGroup.add(ribInstanced);

  // Center Rosette Spindle Hub (10 clasp teeth)
  const spindleHubGroup = new THREE.Group();
  spindleHubGroup.position.set(discCenterX, 0, -D / 2 + 0.046);
  trayGroup.add(spindleHubGroup);

  const hubBaseGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.21, 0.014, 32));
  hubBaseGeo.rotateX(Math.PI / 2);
  const hubBase = new THREE.Mesh(hubBaseGeo, trayMaterial);
  spindleHubGroup.add(hubBase);

  const toothCount = 10;
  const toothGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.048, 0.056));
  const toothInstanced = new THREE.InstancedMesh(toothGeo, trayMaterial, toothCount);
  const toothDummy = new THREE.Object3D();
  for (let i = 0; i < toothCount; i++) {
    const ang = (i / toothCount) * Math.PI * 2;
    toothDummy.position.set(Math.cos(ang) * 0.12, Math.sin(ang) * 0.12, 0.024);
    toothDummy.rotation.set(0, 0, ang);
    toothDummy.updateMatrix();
    toothInstanced.setMatrixAt(i, toothDummy.matrix);
  }
  toothInstanced.instanceMatrix.needsUpdate = true;
  toothInstanced.computeBoundingSphere();
  spindleHubGroup.add(toothInstanced);

  // ============================================================================
  // 4. COMPACT DISC (WITH 80MM / 120MM SUPPORT + DIFFRACTION + SILKSCREEN)
  // ============================================================================
  const discPivot = new THREE.Group();
  discPivot.position.set(discCenterX, 0, -D / 2 + 0.072);
  caseBody.add(discPivot);

  const discSpinGroup = new THREE.Group();
  discPivot.add(discSpinGroup);

  const discScaleGroup = new THREE.Group();
  discSpinGroup.add(discScaleGroup);

  const discOuterRadius = 1.19;
  const discInnerRadius = 0.15;

  // Bottom / Data Face (Diffraction grating rainbow layer)
  const discDataGeo = trackGeo(new THREE.RingGeometry(0.35, discOuterRadius, 96, 4));
  const posAttr = discDataGeo.attributes.position;
  const uvAttr = discDataGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvAttr.setXY(i, x / (discOuterRadius * 2) + 0.5, y / (discOuterRadius * 2) + 0.5);
  }
  discDataGeo.computeVertexNormals();

  const { material: discDataMaterial, uniforms: discUniforms } =
    createDiffractionDiscMaterial(grooveNormalMap, discFinish, discType);
  trackMat(discDataMaterial);

  const discDataMesh = new THREE.Mesh(discDataGeo, discDataMaterial);
  discDataMesh.rotation.y = Math.PI;
  discDataMesh.position.z = -0.008;
  discDataMesh.userData.interactivePart = 'disc';
  interactiveMeshes.push(discDataMesh);
  discScaleGroup.add(discDataMesh);

  // Metallic reflective core layer on Top
  const discSpec = getDiscAppearance(discFinish, discType);
  const discTopCoreMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: discSpec.color,
      metalness: 0.94,
      roughness: 0.12,
      clearcoat: 1.0,
      iridescence: 0.7,
      iridescenceIOR: 1.4,
      envMapIntensity: 1.5,
    })
  );
  const discTopCoreGeo = trackGeo(new THREE.RingGeometry(0.34, discOuterRadius, 96, 1));
  const discTopCore = new THREE.Mesh(discTopCoreGeo, discTopCoreMaterial);
  discTopCore.position.z = 0.006;
  discScaleGroup.add(discTopCore);

  // Top Silkscreen Artwork Face
  const discLabelGeo = trackGeo(new THREE.RingGeometry(0.35, discOuterRadius, 96, 1));
  const lPos = discLabelGeo.attributes.position;
  const lUv = discLabelGeo.attributes.uv;
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const y = lPos.getY(i);
    lUv.setXY(i, x / (discOuterRadius * 2) + 0.5, y / (discOuterRadius * 2) + 0.5);
  }
  const discLabelMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const discLabelMesh = new THREE.Mesh(discLabelGeo, discLabelMaterial);
  discLabelMesh.position.z = 0.008;
  discLabelMesh.userData.interactivePart = 'disc';
  interactiveMeshes.push(discLabelMesh);
  discScaleGroup.add(discLabelMesh);

  // Inner Clear Polycarbonate Clamping Hub Ring (120mm vs 80mm Mini-CD exact 15mm spindle hole)
  const hubRingMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fc,
      roughness: 0.08,
      metalness: 0.0,
      transparent: true,
      opacity: 0.34,
      ior: 1.58,
      clearcoat: 1.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const hubRingGeo = trackGeo(new THREE.RingGeometry(discInnerRadius, 0.355, 64, 1));
  const discClearHub = new THREE.Mesh(hubRingGeo, hubRingMat);
  discClearHub.position.z = 0.0;
  discSpinGroup.add(discClearHub);

  const miniHubRingGeo = trackGeo(new THREE.RingGeometry(discInnerRadius, 0.242, 64, 1));
  const discMiniClearHub = new THREE.Mesh(miniHubRingGeo, hubRingMat);
  discMiniClearHub.position.z = 0.0;
  discMiniClearHub.visible = false;
  discSpinGroup.add(discMiniClearHub);

  // Outer cylindrical bevel edge of the CD
  const discEdgeGeo = trackGeo(
    new THREE.CylinderGeometry(discOuterRadius, discOuterRadius, 0.018, 96, 1, true)
  );
  discEdgeGeo.rotateX(Math.PI / 2);
  const discEdgeMesh = new THREE.Mesh(discEdgeGeo, hubRingMat);
  discScaleGroup.add(discEdgeMesh);

  // ============================================================================
  // 5. HINGED FRONT LID & BOOKLET RETENTION TABS (Non-overlapping joinery)
  // ============================================================================
  const hingeX = -W / 2 + 0.06;
  const hingeZ = D / 2 - 0.036;
  const lidPivot = new THREE.Group();
  lidPivot.position.set(hingeX, 0, hingeZ);
  caseBody.add(lidPivot);

  const lidOffsetX = W / 2 - 0.06;

  // Front clear polycarbonate flat window (uses plasticWindowMaterial -> zero double-vision!)
  const frontCoverPlateGeo = trackGeo(new THREE.PlaneGeometry(W - wallT * 2, H - wallT * 2));
  const frontCoverPlate = new THREE.Mesh(frontCoverPlateGeo, plasticWindowMaterial);
  frontCoverPlate.position.set(lidOffsetX, 0, 0.036);
  frontCoverPlate.renderOrder = 6;
  frontCoverPlate.userData.interactivePart = 'lid';
  interactiveMeshes.push(frontCoverPlate);
  lidPivot.add(frontCoverPlate);

  // Top & Bottom Lid Rails
  const lidRailGeo = trackGeo(new THREE.BoxGeometry(W, wallT, 0.072));
  const topLidRail = new THREE.Mesh(lidRailGeo, plasticFrameMaterial);
  topLidRail.position.set(lidOffsetX, H / 2 - wallT / 2, 0.0);
  topLidRail.renderOrder = 5;
  topLidRail.userData.interactivePart = 'lid';
  interactiveMeshes.push(topLidRail);
  lidPivot.add(topLidRail);

  const bottomLidRail = new THREE.Mesh(lidRailGeo, plasticFrameMaterial);
  bottomLidRail.position.set(lidOffsetX, -H / 2 + wallT / 2, 0.0);
  bottomLidRail.renderOrder = 5;
  bottomLidRail.userData.interactivePart = 'lid';
  interactiveMeshes.push(bottomLidRail);
  lidPivot.add(bottomLidRail);

  // Right Closure Lip on Front Lid (fits between top & bottom lid rails)
  const rightLidLipGeo = trackGeo(new THREE.BoxGeometry(wallT, H - wallT * 2, 0.072));
  const rightLidLip = new THREE.Mesh(rightLidLipGeo, plasticFrameMaterial);
  rightLidLip.position.set(lidOffsetX + W / 2 - wallT / 2, 0, 0.0);
  rightLidLip.renderOrder = 5;
  rightLidLip.userData.interactivePart = 'lid';
  interactiveMeshes.push(rightLidLip);
  lidPivot.add(rightLidLip);

  // Molded Hinge Pins (Top & Bottom Left)
  const pinGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.045, 16));
  const topPin = new THREE.Mesh(pinGeo, plasticFrameMaterial);
  topPin.position.set(0, H / 2 - 0.02, -0.02);
  lidPivot.add(topPin);

  const bottomPin = new THREE.Mesh(pinGeo, plasticFrameMaterial);
  bottomPin.position.set(0, -H / 2 + 0.02, -0.02);
  lidPivot.add(bottomPin);

  // 4 Inner Booklet Retention Tabs
  const tabGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.014, 20, 1, false, 0, Math.PI));
  tabGeo.rotateX(Math.PI / 2);
  const tabPositions = [
    [lidOffsetX - 0.65, H / 2 - wallT - 0.012, -0.018, Math.PI],
    [lidOffsetX + 0.65, H / 2 - wallT - 0.012, -0.018, Math.PI],
    [lidOffsetX - 0.65, -H / 2 + wallT + 0.012, -0.018, 0],
    [lidOffsetX + 0.65, -H / 2 + wallT + 0.012, -0.018, 0],
  ];
  tabPositions.forEach(([tx, ty, tz, rz]) => {
    const tab = new THREE.Mesh(tabGeo, plasticFrameMaterial);
    tab.position.set(tx, ty, tz);
    tab.rotation.z = rz;
    tab.renderOrder = 5;
    lidPivot.add(tab);
  });

  // ============================================================================
  // 6. INTERACTIVE HINGED BOOKLET (TUCKED INSIDE LID TABS)
  // ============================================================================
  const bookletW = 2.42;
  const bookletH = 2.4;
  const bookletSpineX = lidOffsetX - bookletW / 2 + 0.11;

  const bookletPivot = new THREE.Group();
  bookletPivot.position.set(bookletSpineX, 0, 0.012);
  lidPivot.add(bookletPivot);

  const bookletCoverGeo = trackGeo(new THREE.PlaneGeometry(bookletW, bookletH));
  const bookletFrontMesh = new THREE.Mesh(bookletCoverGeo, frontCoverMaterial);
  bookletFrontMesh.position.set(bookletW / 2, 0, 0.002);
  bookletFrontMesh.userData.interactivePart = 'booklet';
  interactiveMeshes.push(bookletFrontMesh);
  bookletPivot.add(bookletFrontMesh);

  const bookletFrontInsideMesh = new THREE.Mesh(bookletCoverGeo, innerBookletMaterial);
  bookletFrontInsideMesh.position.set(bookletW / 2, 0, -0.001);
  bookletFrontInsideMesh.rotation.y = Math.PI;
  bookletPivot.add(bookletFrontInsideMesh);

  const bookletBackPageMesh = new THREE.Mesh(bookletCoverGeo, innerBookletRightMaterial);
  bookletBackPageMesh.position.set(bookletSpineX + bookletW / 2, 0, -0.004);
  bookletBackPageMesh.rotation.y = Math.PI;
  bookletBackPageMesh.userData.interactivePart = 'booklet';
  interactiveMeshes.push(bookletBackPageMesh);
  lidPivot.add(bookletBackPageMesh);

  // ============================================================================
  // 7. TALL DVD (135x190MM) & BLU-RAY (135x171MM) KEEP-CASE ASSEMBLY
  // ============================================================================
  const tallW = 2.7;
  const tallDvdH = 3.76;
  const tallBdH = 3.38;
  const tallD = 0.24;
  const tallScaleBd = tallBdH / tallDvdH;

  const tallBackGroup = new THREE.Group();
  caseBody.add(tallBackGroup);

  // Back polypropylene/sapphire outer shell
  const tallBackShellGeo = trackGeo(new THREE.BoxGeometry(tallW, tallDvdH, 0.032));
  const tallBackShell = new THREE.Mesh(tallBackShellGeo, keepCaseShellMaterial);
  tallBackShell.position.set(0, 0, -tallD / 2 + 0.016);
  tallBackShell.receiveShadow = true;
  tallBackGroup.add(tallBackShell);

  // Tall spine wall (left hinge spine)
  const tallSpineWallGeo = trackGeo(new THREE.BoxGeometry(0.056, tallDvdH, tallD * 0.72));
  const tallSpineWall = new THREE.Mesh(tallSpineWallGeo, keepCaseShellMaterial);
  tallSpineWall.position.set(-tallW / 2 + 0.028, 0, -tallD / 2 + tallD * 0.36);
  tallBackGroup.add(tallSpineWall);

  // Tall top, bottom, and right back-side bevel lips
  const tallEdgeRailGeo = trackGeo(new THREE.BoxGeometry(tallW - 0.04, 0.036, tallD * 0.45));
  const tallTopRail = new THREE.Mesh(tallEdgeRailGeo, keepCaseShellMaterial);
  tallTopRail.position.set(0.02, tallDvdH / 2 - 0.018, -tallD / 2 + tallD * 0.225);
  tallBackGroup.add(tallTopRail);

  const tallBotRail = new THREE.Mesh(tallEdgeRailGeo, keepCaseShellMaterial);
  tallBotRail.position.set(0.02, -tallDvdH / 2 + 0.018, -tallD / 2 + tallD * 0.225);
  tallBackGroup.add(tallBotRail);

  // Wrap-around Back Cover Artwork & Tall Spine Artwork
  const tallBackArtGeo = trackGeo(new THREE.PlaneGeometry(tallW - 0.08, tallDvdH - 0.14));
  const tallBackArt = new THREE.Mesh(tallBackArtGeo, backInlayMaterial);
  tallBackArt.position.set(0, 0, -tallD / 2 - 0.002);
  tallBackArt.rotation.y = Math.PI;
  tallBackGroup.add(tallBackArt);

  const tallSpineArtGeo = trackGeo(new THREE.PlaneGeometry(tallDvdH - 0.14, tallD * 0.62));
  const tallSpineArt = new THREE.Mesh(tallSpineArtGeo, spineMaterial);
  tallSpineArt.position.set(-tallW / 2 - 0.002, 0, -tallD / 2 + tallD * 0.36);
  tallSpineArt.rotation.y = -Math.PI / 2;
  tallSpineArt.rotation.z = Math.PI / 2;
  tallBackGroup.add(tallSpineArt);

  // Tall circular-well inner disc trays (exact un-stretched 120mm circle for DVD and Blu-ray)
  const tallTrayGroup = new THREE.Group();
  caseBody.add(tallTrayGroup);

  const makeTallTrayRim = (h: number) => {
    const sh = new THREE.Shape();
    const xHalf = (tallW - 0.14) / 2;
    const yHalf = (h - 0.14) / 2;
    sh.moveTo(-xHalf, -yHalf);
    sh.lineTo(xHalf, -yHalf);
    sh.lineTo(xHalf, yHalf);
    sh.lineTo(-xHalf, yHalf);
    sh.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, 1.225, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    return trackGeo(
      new THREE.ExtrudeGeometry(sh, {
        depth: 0.044,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2,
        curveSegments: 64,
      })
    );
  };

  const dvdTallTrayRim = new THREE.Mesh(makeTallTrayRim(tallDvdH), keepCaseShellMaterial);
  dvdTallTrayRim.position.set(0.02, 0, -0.08);
  dvdTallTrayRim.castShadow = true;
  dvdTallTrayRim.receiveShadow = true;
  tallTrayGroup.add(dvdTallTrayRim);

  const bdTallTrayRim = new THREE.Mesh(makeTallTrayRim(tallBdH), keepCaseShellMaterial);
  bdTallTrayRim.position.set(0.02, 0, -0.08);
  bdTallTrayRim.castShadow = true;
  bdTallTrayRim.receiveShadow = true;
  tallTrayGroup.add(bdTallTrayRim);

  const tallSpindleHub = new THREE.Group();
  tallSpindleHub.position.set(0, 0, -0.072);
  tallTrayGroup.add(tallSpindleHub);

  const tallHubBase = new THREE.Mesh(hubBaseGeo, keepCaseShellMaterial);
  tallSpindleHub.add(tallHubBase);

  const tallTeeth = new THREE.InstancedMesh(toothGeo, keepCaseShellMaterial, toothCount);
  for (let i = 0; i < toothCount; i++) {
    const ang = (i / toothCount) * Math.PI * 2;
    toothDummy.position.set(Math.cos(ang) * 0.12, Math.sin(ang) * 0.12, 0.024);
    toothDummy.rotation.set(0, 0, ang);
    toothDummy.updateMatrix();
    tallTeeth.setMatrixAt(i, toothDummy.matrix);
  }
  tallTeeth.instanceMatrix.needsUpdate = true;
  tallTeeth.computeBoundingSphere();
  tallSpindleHub.add(tallTeeth);

  // Tall Hinged Front Lid inside lidPivot
  const tallLidGroup = new THREE.Group();
  lidPivot.add(tallLidGroup);

  const tallLidOffsetX = tallW / 2 - 0.04;

  const tallLidBackingGeo = trackGeo(new THREE.BoxGeometry(tallW, tallDvdH, 0.026));
  const tallLidBacking = new THREE.Mesh(tallLidBackingGeo, keepCaseShellMaterial);
  tallLidBacking.position.set(tallLidOffsetX, 0, 0.0);
  tallLidBacking.userData.interactivePart = 'lid';
  interactiveMeshes.push(tallLidBacking);
  tallLidGroup.add(tallLidBacking);

  // Exposed translucent cobalt-blue Blu-ray top header lip + molded separator ridge + embossed crest
  const bdHeaderBarGeo = trackGeo(new THREE.BoxGeometry(tallW + 0.008, 0.34, 0.056));
  const bdHeaderBar = new THREE.Mesh(bdHeaderBarGeo, keepCaseShellMaterial);
  bdHeaderBar.position.set(tallLidOffsetX, tallDvdH / 2 - 0.17, 0.014);
  bdHeaderBar.userData.interactivePart = 'lid';
  interactiveMeshes.push(bdHeaderBar);
  tallLidGroup.add(bdHeaderBar);

  const bdHeaderBadgeGeo = trackGeo(new THREE.PlaneGeometry(tallW - 0.12, 0.3));
  const bdHeaderBadge = new THREE.Mesh(bdHeaderBadgeGeo, bdHeaderBadgeMaterial);
  bdHeaderBadge.position.set(tallLidOffsetX, tallDvdH / 2 - 0.17, 0.044);
  bdHeaderBadge.renderOrder = 7;
  bdHeaderBadge.userData.interactivePart = 'lid';
  interactiveMeshes.push(bdHeaderBadge);
  tallLidGroup.add(bdHeaderBadge);

  const bdLipRidgeGeo = trackGeo(new THREE.BoxGeometry(tallW + 0.004, 0.024, 0.062));
  const bdLipRidge = new THREE.Mesh(bdLipRidgeGeo, keepCaseShellMaterial);
  bdLipRidge.position.set(tallLidOffsetX, tallDvdH / 2 - 0.34, 0.016);
  bdLipRidge.userData.interactivePart = 'lid';
  interactiveMeshes.push(bdLipRidge);
  tallLidGroup.add(bdLipRidge);

  // Molded top & bottom sleeve-retainer bezel trim on Keep-Case lid
  const tallLidBezelHGeo = trackGeo(new THREE.BoxGeometry(tallW + 0.004, 0.032, 0.038));
  const tallLidTopBezel = new THREE.Mesh(tallLidBezelHGeo, keepCaseShellMaterial);
  tallLidTopBezel.position.set(tallLidOffsetX, tallDvdH / 2 - 0.016, 0.01);
  tallLidGroup.add(tallLidTopBezel);

  const tallLidBotBezel = new THREE.Mesh(tallLidBezelHGeo, keepCaseShellMaterial);
  tallLidBotBezel.position.set(tallLidOffsetX, -tallDvdH / 2 + 0.016, 0.01);
  tallLidGroup.add(tallLidBotBezel);

  // DVD Full-Wrap Poster + Outer Sleeve Pocket
  const dvdFrontPosterGeo = trackGeo(new THREE.PlaneGeometry(tallW - 0.1, tallDvdH - 0.12));
  const dvdFrontPoster = new THREE.Mesh(dvdFrontPosterGeo, frontCoverMaterial);
  dvdFrontPoster.position.set(tallLidOffsetX, 0, 0.016);
  dvdFrontPoster.userData.interactivePart = 'lid';
  interactiveMeshes.push(dvdFrontPoster);
  tallLidGroup.add(dvdFrontPoster);

  const dvdFrontSleeveGeo = trackGeo(new THREE.PlaneGeometry(tallW - 0.04, tallDvdH - 0.06));
  const dvdFrontSleeve = new THREE.Mesh(dvdFrontSleeveGeo, plasticWindowMaterial);
  dvdFrontSleeve.position.set(tallLidOffsetX, 0, 0.025);
  dvdFrontSleeve.renderOrder = 6;
  dvdFrontSleeve.userData.interactivePart = 'lid';
  interactiveMeshes.push(dvdFrontSleeve);
  tallLidGroup.add(dvdFrontSleeve);

  // Blu-ray Poster & Outer Sleeve sitting cleanly BELOW the translucent cobalt-blue header bar
  const bdFrontPosterGeo = trackGeo(new THREE.PlaneGeometry(tallW - 0.1, tallDvdH - 0.4));
  const bdFrontPoster = new THREE.Mesh(bdFrontPosterGeo, frontCoverMaterial);
  bdFrontPoster.position.set(tallLidOffsetX, -0.17, 0.016);
  bdFrontPoster.userData.interactivePart = 'lid';
  interactiveMeshes.push(bdFrontPoster);
  tallLidGroup.add(bdFrontPoster);

  const bdFrontSleeveGeo = trackGeo(new THREE.PlaneGeometry(tallW - 0.04, tallDvdH - 0.37));
  const bdFrontSleeve = new THREE.Mesh(bdFrontSleeveGeo, plasticWindowMaterial);
  bdFrontSleeve.position.set(tallLidOffsetX, -0.17, 0.025);
  bdFrontSleeve.renderOrder = 6;
  bdFrontSleeve.userData.interactivePart = 'lid';
  interactiveMeshes.push(bdFrontSleeve);
  tallLidGroup.add(bdFrontSleeve);

  // Tall Inner Booklet inside bookletPivot + lidPivot
  const tallBookletW = 2.32;
  const tallBookletH = 3.24;
  const tallBookletGeo = trackGeo(new THREE.PlaneGeometry(tallBookletW, tallBookletH));

  const tallBookletFront = new THREE.Mesh(tallBookletGeo, frontCoverMaterial);
  tallBookletFront.position.set(tallBookletW / 2, 0, -0.022);
  tallBookletFront.userData.interactivePart = 'booklet';
  interactiveMeshes.push(tallBookletFront);
  bookletPivot.add(tallBookletFront);

  const tallBookletInside = new THREE.Mesh(tallBookletGeo, innerBookletMaterial);
  tallBookletInside.position.set(tallBookletW / 2, 0, -0.025);
  tallBookletInside.rotation.y = Math.PI;
  bookletPivot.add(tallBookletInside);

  const tallBookletBack = new THREE.Mesh(tallBookletGeo, innerBookletMaterial);
  tallBookletBack.position.set(0.16 + tallBookletW / 2, 0, -0.018);
  tallBookletBack.rotation.y = Math.PI;
  tallBookletBack.userData.interactivePart = 'booklet';
  interactiveMeshes.push(tallBookletBack);
  lidPivot.add(tallBookletBack);

  // ============================================================================
  // 8. STUDIO CONTACT SHADOW PLANE (Subtle & Tight)
  // ============================================================================
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(3.8, 2.1));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, -1.5, 0);
  root.add(contactShadow);

  const cdLidMeshes: THREE.Object3D[] = [
    frontCoverPlate,
    topLidRail,
    bottomLidRail,
    rightLidLip,
    topPin,
    bottomPin,
    bookletBackPageMesh,
  ];
  // Also include the 4 booklet tabs added earlier
  const cdTabMeshes = lidPivot.children.filter(
    (c) =>
      c !== tallLidGroup &&
      c !== bookletPivot &&
      c !== tallBookletBack &&
      !cdLidMeshes.includes(c)
  );

  const applyFormatAndDiscType = (fmt: CaseFormat, dType: CdDiscType) => {
    const isTall = fmt === 'dvd' || fmt === 'bluray';
    const isBd = fmt === 'bluray';

    // Toggle Jewel/Slim vs Tall Keep-Case assemblies
    backShellGroup.visible = !isTall;
    inlayGroup.visible = !isTall && fmt !== 'slim';
    trayGroup.visible = !isTall;
    cdLidMeshes.forEach((m) => {
      m.visible = !isTall;
    });
    cdTabMeshes.forEach((m) => {
      m.visible = !isTall;
    });
    bookletFrontMesh.visible = !isTall;
    bookletFrontInsideMesh.visible = !isTall;

    tallBackGroup.visible = isTall;
    tallTrayGroup.visible = isTall;
    tallLidGroup.visible = isTall;
    tallBookletFront.visible = isTall;
    tallBookletInside.visible = isTall;
    tallBookletBack.visible = isTall;

    if (isTall) {
      const yScale = isBd ? tallScaleBd : 1.0;
      tallBackGroup.scale.set(1, yScale, 1);
      tallLidGroup.scale.set(1, yScale, 1);
      tallBookletFront.scale.set(1, yScale, 1);
      tallBookletInside.scale.set(1, yScale, 1);
      tallBookletBack.scale.set(1, yScale, 1);

      dvdTallTrayRim.visible = !isBd;
      bdTallTrayRim.visible = isBd;
      bdHeaderBar.visible = isBd;
      bdHeaderBadge.visible = isBd;
      bdLipRidge.visible = isBd;
      tallLidTopBezel.visible = !isBd;
      dvdFrontPoster.visible = !isBd;
      dvdFrontSleeve.visible = !isBd;
      bdFrontPoster.visible = isBd;
      bdFrontSleeve.visible = isBd;

      lidPivot.position.set(-tallW / 2 + 0.04, 0, 0.082);
      bookletPivot.position.set(0.16, 0, 0.008);
      contactShadow.position.y = isBd ? -1.92 : -2.12;
    } else {
      lidPivot.position.set(hingeX, 0, hingeZ);
      bookletPivot.position.set(bookletSpineX, 0, 0.012);
      contactShadow.position.y = -1.5;

      // Slimline vs Jewel Case proportions
      if (fmt === 'slim') {
        backShellGroup.scale.z = 0.74;
        backShellGroup.position.z = 0.014;
        trayGroup.scale.z = 0.68;
        trayGroup.position.z = 0.0;
      } else {
        backShellGroup.scale.z = 1.0;
        backShellGroup.position.z = 0.0;
        trayGroup.scale.z = 1.0;
        trayGroup.position.z = 0.0;
      }
    }

    // 80mm Mini-CD vs 120mm Standard CD scaling (keeping center 15mm spindle hole exact)
    const isMini = dType === 'mini';
    const targetScale = isMini ? 0.672 : 1.0;
    discScaleGroup.scale.set(targetScale, targetScale, 1.0);
    discClearHub.visible = !isMini;
    discMiniClearHub.visible = isMini;
  };

  applyFormatAndDiscType(caseFormat, discType);

  return {
    root,
    caseBody,
    backShellGroup,
    inlayGroup,
    lidPivot,
    bookletPivot,
    discPivot,
    discSpinGroup,
    discScaleGroup,
    discClearHub,
    contactShadow,
    plasticWindowMaterial,
    plasticFrameMaterial,
    trayMaterial,
    keepCaseShellMaterial,
    bdHeaderBadgeMaterial,
    frontCoverMaterial,
    innerBookletMaterial,
    innerBookletRightMaterial,
    backInlayMaterial,
    spineMaterial,
    discTopCoreMaterial,
    discLabelMaterial,
    discDataMaterial,
    discUniforms,
    interactiveMeshes,
    applyFormatAndDiscType,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };
}
