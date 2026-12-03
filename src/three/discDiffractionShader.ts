import * as THREE from 'three';
import { CdDiscType, DiscFinish } from '../types/cdCase';

export interface DiffractionUniforms {
  uTime: { value: number };
  uDiscRotation: { value: number };
  uIntensity: { value: number };
  uBaseTint: { value: THREE.Color };
}

export function getDiscAppearance(
  finish: DiscFinish,
  discType: CdDiscType
): {
  color: number;
  tint: number;
  roughness: number;
  metalness: number;
  iridescence: number;
  diffractionStrength: number;
} {
  if (discType === 'psx') {
    return {
      color: 0x0b0c12,
      tint: 0x6366f1,
      roughness: 0.06,
      metalness: 0.9,
      iridescence: 1.0,
      diffractionStrength: 1.08,
    };
  }
  if (discType === 'dvd') {
    return {
      color: 0xe6dcf8,
      tint: 0xd8b4fe,
      roughness: 0.08,
      metalness: 0.95,
      iridescence: 1.0,
      diffractionStrength: 1.48,
    };
  }
  if (discType === 'bluray') {
    return {
      color: 0xd4ecff,
      tint: 0x60a5fa,
      roughness: 0.06,
      metalness: 0.96,
      iridescence: 1.0,
      diffractionStrength: 1.65,
    };
  }
  if (discType === 'vinyl') {
    return {
      color: 0x16181f,
      tint: 0x9aa8ff,
      roughness: 0.09,
      metalness: 0.88,
      iridescence: 1.0,
      diffractionStrength: 1.15,
    };
  }
  if (discType === 'gold' || finish === 'gold') {
    return {
      color: 0xf7d788,
      tint: 0xffd27a,
      roughness: 0.1,
      metalness: 0.96,
      iridescence: 0.85,
      diffractionStrength: 1.0,
    };
  }
  if (discType === 'cdr') {
    return {
      color: 0x9deee2,
      tint: 0x80ffea,
      roughness: 0.08,
      metalness: 0.92,
      iridescence: 1.0,
      diffractionStrength: 1.35,
    };
  }

  switch (finish) {
    case 'obsidian':
      return {
        color: 0x1b1d24,
        tint: 0x7b8cff,
        roughness: 0.08,
        metalness: 0.92,
        iridescence: 1.0,
        diffractionStrength: 1.2,
      };
    case 'prism':
      return {
        color: 0xebf4ff,
        tint: 0xffffff,
        roughness: 0.07,
        metalness: 0.94,
        iridescence: 1.0,
        diffractionStrength: 1.55,
      };
    case 'silver':
    default:
      return {
        color: 0xe6eaf0,
        tint: 0xffffff,
        roughness: 0.1,
        metalness: 0.95,
        iridescence: 1.0,
        diffractionStrength: 1.2,
      };
  }
}

export function createDiffractionDiscMaterial(
  normalMap: THREE.Texture,
  finish: DiscFinish,
  discType: CdDiscType
): {
  material: THREE.MeshPhysicalMaterial;
  uniforms: DiffractionUniforms;
} {
  const spec = getDiscAppearance(finish, discType);

  const uniforms: DiffractionUniforms = {
    uTime: { value: 0 },
    uDiscRotation: { value: 0 },
    uIntensity: { value: spec.diffractionStrength },
    uBaseTint: { value: new THREE.Color(spec.tint) },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: spec.color,
    metalness: spec.metalness,
    roughness: spec.roughness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: spec.iridescence,
    iridescenceIOR: 1.42,
    iridescenceThicknessRange: [180, 620],
    anisotropy: 0.85,
    normalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
    envMapIntensity: 1.65,
    side: THREE.FrontSide,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uDiscRotation = uniforms.uDiscRotation;
    shader.uniforms.uIntensity = uniforms.uIntensity;
    shader.uniforms.uBaseTint = uniforms.uBaseTint;

    shader.vertexShader =
      `
      varying vec2 vDiscLocalPos;
      varying vec3 vDiscWorldPos;
      varying vec3 vDiscRadialWorld;
      ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vDiscLocalPos = position.xy;
        vec4 worldPos4 = modelMatrix * vec4(position, 1.0);
        vDiscWorldPos = worldPos4.xyz;
        vec2 radialLocal = length(position.xy) > 0.0001 ? normalize(position.xy) : vec2(1.0, 0.0);
        vDiscRadialWorld = normalize((modelMatrix * vec4(radialLocal, 0.0, 0.0)).xyz);
        `
      );

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uDiscRotation;
      uniform float uIntensity;
      uniform vec3 uBaseTint;
      varying vec2 vDiscLocalPos;
      varying vec3 vDiscWorldPos;
      varying vec3 vDiscRadialWorld;

      vec3 spectralColor(float t) {
        vec3 a = vec3(0.50, 0.50, 0.50);
        vec3 b = vec3(0.50, 0.50, 0.50);
        vec3 c = vec3(1.00, 1.00, 1.00);
        vec3 d = vec3(0.00, 0.33, 0.67);
        return clamp(a + b * cos(6.28318 * (c * t + d)), 0.0, 1.0);
      }
      ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float r = length(vDiscLocalPos);
        float dataZone = smoothstep(0.35, 0.40, r) * (1.0 - smoothstep(1.16, 1.195, r));

        vec3 V = normalize(cameraPosition - vDiscWorldPos);
        vec3 L1 = normalize(vec3(3.5, 4.2, 5.0));
        vec3 L2 = normalize(vec3(-3.8, -1.8, 3.6));

        vec3 Rw = normalize(vDiscRadialWorld);
        float path1 = abs(dot(Rw, V) + dot(Rw, L1));
        float path2 = abs(dot(Rw, V) - dot(Rw, L2));

        float angleWeight1 = pow(clamp(1.0 - abs(dot(Rw, cross(V, L1))), 0.0, 1.0), 1.4);
        vec3 rainbow1 = spectralColor(path1 * 1.45 + r * 0.14);
        vec3 rainbow2 = spectralColor(path2 * 1.25 - r * 0.10 + 0.35);

        float trackBands = 0.955 + 0.045 * sin(r * 58.0) * cos(r * 17.0);
        float microGroove = 0.975 + 0.025 * sin(r * 240.0);

        vec3 diffraction = (rainbow1 * (0.58 + 0.42 * angleWeight1) + rainbow2 * 0.45) * dataZone * uIntensity;
        diffuseColor.rgb = diffuseColor.rgb * trackBands * microGroove + diffraction * 0.56 * uBaseTint;
        `
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        float rEm = length(vDiscLocalPos);
        float dataZoneEm = smoothstep(0.36, 0.41, rEm) * (1.0 - smoothstep(1.16, 1.19, rEm));
        vec3 VEm = normalize(cameraPosition - vDiscWorldPos);
        vec3 LEm = normalize(vec3(3.5, 4.2, 5.0));
        vec3 RwEm = normalize(vDiscRadialWorld);
        float beam = pow(clamp(1.0 - abs(dot(RwEm, VEm) * 0.62 - 0.14), 0.0, 1.0), 2.6);
        float phase = abs(dot(RwEm, VEm) + dot(RwEm, LEm)) * 1.48 + rEm * 0.12;
        vec3 prismGlow = spectralColor(phase) * dataZoneEm * beam * 0.26 * uIntensity * uBaseTint;
        totalEmissiveRadiance += prismGlow;
        `
        );
  };

  material.customProgramCacheKey = () => 'cd-diffraction-grating-v3';

  return { material, uniforms };
}
