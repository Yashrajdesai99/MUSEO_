import * as THREE from 'three';

/**
 * Custom GLSL shaders for MUSEO's persistent 3D museum stage.
 * Calibrated for ACESFilmic tone mapping with zero heavy post-processing passes.
 */

export const GALLERY_PARTICLES_VERTEX = /* glsl */ `
  attribute vec3 aSeed;
  attribute float aLayer;

  uniform float uTime;
  uniform float uChapter; // 0=hero, 1=strata, 2=pedestal, 3=antikythera
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vTint;

  void main() {
    float s0 = aSeed.x;
    float s1 = aSeed.y;
    float s2 = aSeed.z;

    // Hero: warm dust motes strictly concentrated inside the right-side halogen spotlight cone
    float hAng = s0 * 6.28318;
    float hRad = sqrt(s2) * 1.45;
    vec3 pHero = vec3(
      0.76 + cos(hAng) * hRad + sin(uTime * 0.22 + s1 * 6.2831) * 0.08,
      (s1 - 0.42) * 3.0 + cos(uTime * 0.16 + s0 * 6.2831) * 0.09,
      sin(hAng) * hRad * 0.75
    );

    // Strata: fine suspended sedimentary mineral haze orbiting the core
    float stAng = s0 * 6.28318 + uTime * (0.04 + aLayer * 0.03);
    float stRad = 0.85 + s2 * 1.15;
    vec3 pStrata = vec3(
      cos(stAng) * stRad,
      (s1 - 0.5) * 2.1 + sin(uTime * 0.25 + s0 * 12.0) * 0.04,
      sin(stAng) * stRad * 0.65
    );

    // Pedestal: calm archival motes suspended above basalt plinth
    float pAng = s0 * 6.28318 + uTime * (0.05 + aLayer * 0.03);
    float pRad = sqrt(s2) * 1.3;
    vec3 pPedestal = vec3(
      cos(pAng) * pRad,
      (s1 - 0.42) * 2.4 + sin(uTime * 0.2 + pAng) * 0.04,
      sin(pAng) * pRad * 0.7
    );

    // Antikythera: delicate suspended marine/museum motes inside spotlight beam
    float aAng = s0 * 6.28318;
    float aRad = sqrt(s2) * 1.25;
    vec3 pMarine = vec3(
      cos(aAng) * aRad + sin(uTime * 0.15 + s2 * 9.0) * 0.08,
      mod((s1 - 0.5) * 2.6 - uTime * (0.03 + aLayer * 0.025) + 1.3, 2.6) - 1.3,
      sin(aAng) * aRad * 0.6
    );

    float w0 = clamp(1.0 - abs(uChapter - 0.0), 0.0, 1.0);
    float w1 = clamp(1.0 - abs(uChapter - 1.0), 0.0, 1.0);
    float w2 = clamp(1.0 - abs(uChapter - 2.0), 0.0, 1.0);
    float w3 = clamp(1.0 - abs(uChapter - 3.0), 0.0, 1.0);
    float wSum = max(w0 + w1 + w2 + w3, 0.0001);

    vec3 worldPos = (pHero * w0 + pStrata * w1 + pPedestal * w2 + pMarine * w3) / wSum;
    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.55 + 0.45 * sin(uTime * (0.65 + aLayer * 0.8) + s0 * 31.4);
    // Subtle optical bokeh dot size (1.6..5.2 px scaled by perspective depth)
    float basePx = (1.6 + aLayer * aLayer * 3.8) * uPixelRatio;
    gl_PointSize = clamp(basePx * (4.6 / max(-mvPos.z, 1.0)), 1.0, 9.0);

    // Fade gently near vertical extremes to mimic real halogen falloff
    float beamFade = smoothstep(-1.7, -0.4, worldPos.y) * smoothstep(2.1, 0.5, worldPos.y);
    vAlpha = (0.06 + 0.24 * twinkle) * (0.35 + 0.65 * aLayer) * beamFade;
    vTint = aLayer;
  }
`;

export const GALLERY_PARTICLES_FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying float vAlpha;
  varying float vTint;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    // Soft circular optical lens bokeh disc
    float disc = pow(smoothstep(0.5, 0.0, d), 1.85);
    vec3 col = mix(uColorA, uColorB, vTint);
    gl_FragColor = vec4(col, disc * vAlpha);
  }
`;

/**
 * Volumetric overhead halogen light-shaft shader.
 * Double-faded vertically and along grazing Fresnel normals so zero polygon edges ever show.
 */
export function createLightConeMaterial(colorHex = '#FFE6B8', opacity = 0.085): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      void main() {
        // vUv.y = 1 near overhead ceiling fixture, 0 near floor
        float vertical = pow(smoothstep(0.0, 0.85, vUv.y), 1.25) * smoothstep(1.0, 0.88, vUv.y);
        float edge = pow(abs(dot(normalize(vNormalW), normalize(vViewDir))), 2.2);
        float alpha = vertical * edge * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

/**
 * Soft radial halogen pool + contact shadow projected onto the matte gallery floor.
 */
export function createFloorPoolMaterial(colorHex = '#FFDDA0'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: 0.22 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        float pool = exp(-d * d * 2.6);
        float coreShadow = smoothstep(0.08, 0.38, d);
        vec3 col = uColor * pool * coreShadow * uIntensity;
        float alpha = clamp(pool * (0.28 + 0.14 * (1.0 - coreShadow)), 0.0, 0.45);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Museum-grade procedural cast-bronze to marine-malachite oxidation shader
 * (Cook-Torrance / Schlick Fresnel metallic reflectance + procedural pitted normal relief +
 * virtual museum softbox reflection strips + tooth-root cavity AO).
 */
export const ANTIKYTHERA_OXIDATION_VERTEX = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vPosLocal;
  varying vec3 vViewDir;

  void main() {
    vPosLocal = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const ANTIKYTHERA_OXIDATION_FRAGMENT = /* glsl */ `
  uniform float uCorrosion;
  uniform vec3 uKeyDir;
  uniform vec3 uKeyColor;
  uniform vec3 uRimColor;

  varying vec3 vNormalWorld;
  varying vec3 vPosLocal;
  varying vec3 vViewDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p *= 2.13;
      a *= 0.5;
    }
    return v;
  }

  // Procedural museum softbox studio reflection probe (zero texture lookups)
  vec3 sampleMuseumEnv(vec3 R, float roughness) {
    float sharp = mix(18.0, 2.0, roughness);
    vec3 col = vec3(0.02, 0.02, 0.025);
    // Warm overhead halogen strip
    float topStrip = pow(max(dot(R, normalize(vec3(0.15, 0.92, 0.35))), 0.0), sharp);
    col += vec3(1.15, 0.96, 0.72) * topStrip * 1.35;
    // Strong right Rembrandt softbox
    float keyBox = pow(max(dot(R, normalize(vec3(0.76, 0.35, 0.54))), 0.0), sharp * 0.7);
    col += vec3(1.05, 0.85, 0.58) * keyBox * 1.65;
    // Cool left gallery wall bounce
    float coolBox = pow(max(dot(R, normalize(vec3(-0.85, 0.25, 0.42))), 0.0), sharp * 0.55);
    col += vec3(0.52, 0.68, 0.88) * coolBox * 0.82;
    // Subtle rear grazing horizon line
    float rimLine = pow(max(dot(R, normalize(vec3(-0.2, 0.15, -0.96))), 0.0), sharp * 1.1);
    col += vec3(0.95, 0.78, 0.42) * rimLine * 0.7;
    return col;
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uKeyDir);

    // Multi-scale corrosion pitting & concentric hand-filed bronze striations
    float radius = length(vPosLocal.xy);
    float lathe = 0.5 + 0.5 * sin(radius * 260.0 + noise3(vPosLocal * 30.0) * 1.6);
    float nMacro = fbm(vPosLocal * 10.5);
    float nPits = fbm(vPosLocal * 38.0);
    float nMicro = noise3(vPosLocal * 88.0);

    // Perturb normal slightly for authentic pitted cast bronze & encrusted malachite grain
    float bump = (nPits - 0.5) * mix(0.18, 0.52, uCorrosion) + (lathe - 0.5) * 0.08 * (1.0 - uCorrosion);
    vec3 grad = normalize(vec3(
      noise3(vPosLocal * 44.0 + vec3(0.02, 0.0, 0.0)) - nPits,
      noise3(vPosLocal * 44.0 + vec3(0.0, 0.02, 0.0)) - nPits,
      0.0
    ));
    N = normalize(N + grad * (0.28 + uCorrosion * 0.25) + vec3(0.0, 0.0, bump * 0.08));

    float NdotV = max(dot(N, V), 0.0);
    float fresnelEdge = pow(1.0 - NdotV, 3.0);

    // Recessed faces darken strongly for physical gear-depth separation
    float zFace = abs(vPosLocal.z);
    float cavityAO = mix(0.32, 1.0, smoothstep(0.004, 0.032, zFace) * 0.55 + smoothstep(0.05, 0.28, nMacro) * 0.45);
    // Keep outer tooth tips slightly brighter/worn than deep root pockets
    float wearMask = smoothstep(0.38, 0.82, nMacro + fresnelEdge * 0.32);

    // Organic multi-scale corrosion progression (zero hard cow-spot camo edges)
    float localC = clamp(uCorrosion * 1.18 - (1.0 - nMacro) * 0.24 - wearMask * 0.08 * (1.0 - uCorrosion), 0.0, 1.0);
    float oxidePatch = smoothstep(0.02, 0.34, uCorrosion * 1.4 - (1.0 - nMacro) * 0.16);
    float patinaPatch = smoothstep(0.08, 0.56, localC + (nPits - 0.5) * 0.14);
    float crustPatch = smoothstep(0.46, 0.96, localC + (nMacro - 0.5) * 0.18 + (nPits - 0.5) * 0.10);

    // Cohesive museum bronze -> olive-green marine patina (#6E7A56) -> malachite -> mineralized teal (#2E594F)
    vec3 colDarkBronze = vec3(0.20, 0.11, 0.042);    // recessed oiled bronze
    vec3 colBrightBronze = vec3(0.84, 0.54, 0.22);   // burnished high-copper cast bronze
    vec3 colExposedScratch = vec3(0.92, 0.68, 0.34); // worn tooth-tip brass flash
    vec3 colOxide = vec3(0.24, 0.21, 0.13);          // warm antique bronze tarnish
    vec3 colOlivePatina = vec3(0.22, 0.28, 0.16);    // authentic marine submersion olive (#6E7A56 sRGB approx)
    vec3 colMalachite = vec3(0.14, 0.30, 0.22);      // deep-sea CuCO3 malachite
    vec3 colTealCrust = vec3(0.09, 0.23, 0.20);      // mineralized paratacamite (#2E594F sRGB approx)

    vec3 metalAlbedo = mix(colDarkBronze, colBrightBronze, 0.36 + lathe * 0.34 + nMicro * 0.30);
    metalAlbedo = mix(metalAlbedo, colExposedScratch, smoothstep(0.72, 0.96, wearMask) * (1.0 - uCorrosion * 0.8));

    vec3 albedo = mix(metalAlbedo, colOxide, oxidePatch * 0.65);
    albedo = mix(albedo, colOlivePatina, patinaPatch);
    albedo = mix(albedo, colMalachite, smoothstep(0.32, 0.78, localC + (nPits - 0.5) * 0.14));
    albedo = mix(albedo, colTealCrust, crustPatch * 0.88);
    albedo *= cavityAO * (0.82 + nMicro * 0.30);

    // Physical metalness & roughness drop smoothly as mineral crust grows
    float metalness = mix(0.92, 0.10, patinaPatch * 0.72 + crustPatch * 0.28);
    float roughness = clamp(mix(0.24, 0.88, patinaPatch * 0.72 + crustPatch * 0.28) + (nPits - 0.5) * 0.14, 0.16, 0.95);

    // Schlick Fresnel F0
    vec3 F0 = mix(vec3(0.04), albedo, metalness);
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - NdotV, 5.0);

    // Direct Rembrandt key + cool museum fill
    vec3 H = normalize(L + V);
    float NdotL = max(dot(N, L), 0.0);
    float specPow = mix(160.0, 12.0, roughness);
    vec3 specDirect = F * pow(max(dot(N, H), 0.0), specPow) * mix(2.4, 0.14, roughness);

    vec3 L2 = normalize(vec3(-0.82, 0.32, 0.48));
    float NdotL2 = max(dot(N, L2), 0.0);

    // Procedural studio softbox IBL reflection
    vec3 R = reflect(-V, N);
    vec3 envSpec = sampleMuseumEnv(R, roughness) * F * mix(1.25, 0.18, roughness);

    // Diffuse only on non-metallic areas (conserves energy!)
    vec3 kD = (vec3(1.0) - F) * (1.0 - metalness);
    vec3 diffuse = kD * albedo * (uKeyColor * NdotL * 1.18 + vec3(0.55, 0.68, 0.84) * NdotL2 * 0.44 + vec3(0.12, 0.13, 0.14));

    // Crisp amber-gold grazing rim separating teeth sharply against #0A0A0A
    vec3 rim = uRimColor * pow(1.0 - NdotV, 3.8) * mix(0.62, 0.22, patinaPatch);

    vec3 color = diffuse + specDirect + envSpec + rim;
    // ACES-like filmic curve for deep obsidian blacks & gleaming bronze highlights
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
    gl_FragColor = vec4(color, 1.0);
  }
`;
