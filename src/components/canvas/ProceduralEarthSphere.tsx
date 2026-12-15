'use client';

import React, { useMemo, useRef, useEffect, Suspense } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';

const EARTH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vTangentW;
  varying vec3 vBitangentW;
  varying vec3 vObjPos;

  void main() {
    vUv = uv;
    vObjPos = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec3 up = abs(normal.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    vTangentW = normalize(mat3(modelMatrix) * normalize(cross(up, normal)));
    vBitangentW = normalize(cross(vNormalW, vTangentW));
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const EARTH_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uNormalMap;
  uniform sampler2D uSpecMap;

  uniform float uTime;
  uniform float uEra;         // 0=Hadean .. 5=Cenozoic
  uniform float uShowClouds;  // 0..1
  uniform float uShowLights;  // 0..1
  uniform vec3 uSunDir;
  uniform int uMode;          // 0=natural, 1=thermal, 2=biosphere

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vTangentW;
  varying vec3 vBitangentW;
  varying vec3 vObjPos;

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

  float ridged(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
      v += a * n * n;
      p = p * 2.12 + vec3(3.7, 7.1, 2.3);
      a *= 0.5;
    }
    return v;
  }

  float fbm4(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.14 + vec3(11.3, 4.7, 7.9);
      a *= 0.5;
    }
    return v;
  }

  // Domain-warped 3D spherical weather clouds: zero pole pinching, zero seams, zero blocks
  float sampleClouds(vec3 p, float t) {
    float latBand = sin(p.y * 5.0 + 0.35);
    vec3 q = vec3(p.x * 1.12, p.y * 1.52, p.z * 1.12) + vec3(t + latBand * 0.14, 0.0, t * 0.36);
    float w1 = noise3(q * 2.25 + vec3(1.7, 9.2, 3.1));
    float w2 = noise3(q * 3.45 + vec3(8.3, 2.8, 5.4));
    vec3 warped = q * 2.95 + vec3(w1 - 0.5, (w2 - 0.5) * 0.62, w1 * 0.75 - w2 * 0.45) * 2.1;
    float dens = fbm4(warped);
    float cirrus = noise3(warped * 4.2 + vec3(0.0, t * 0.9, 1.3));
    float fineWisp = noise3(warped * 7.4 + vec3(t * 1.1, 0.0, -t * 0.5));
    float raw = dens * 0.74 + cirrus * 0.18 + fineWisp * 0.10;
    // Preserve ~68% clear sky so real continents, deserts, seas & glint stay razor crisp
    float bandBoost = 0.86 + 0.18 * smoothstep(0.18, 0.78, abs(sin(p.y * 3.8 + 0.4)));
    return clamp(smoothstep(0.55, 0.84, raw) * bandBoost, 0.0, 1.0);
  }

  float sampleCloudFast(vec3 p, float t) {
    float latBand = sin(p.y * 5.0 + 0.35);
    vec3 q = vec3(p.x * 1.12, p.y * 1.52, p.z * 1.12) + vec3(t + latBand * 0.14, 0.0, t * 0.36);
    float w1 = noise3(q * 2.25 + vec3(1.7, 9.2, 3.1));
    float w2 = noise3(q * 3.45 + vec3(8.3, 2.8, 5.4));
    vec3 warped = q * 2.95 + vec3(w1 - 0.5, (w2 - 0.5) * 0.62, w1 * 0.75 - w2 * 0.45) * 2.1;
    float dens = 0.5 * noise3(warped) + 0.28 * noise3(warped * 2.14 + vec3(11.3, 4.7, 7.9));
    return clamp(smoothstep(0.45, 0.74, dens), 0.0, 1.0);
  }

  void main() {
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Sample real NASA 2K satellite maps
    vec3 dayCol = texture2D(uDayMap, vUv).rgb;
    vec3 nightCol = texture2D(uNightMap, vUv).rgb;
    vec3 nTex = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
    float oceanMask = texture2D(uSpecMap, vUv).r; // 1 = ocean, 0 = land
    float landMask = 1.0 - oceanMask;

    // Slight natural Blue Marble saturation, ocean depth & subtle turquoise coastal shelf
    float coastalShelf = smoothstep(0.08, 0.36, oceanMask) * (1.0 - smoothstep(0.36, 0.82, oceanMask));
    vec3 richOcean = vec3(0.012, 0.082, 0.25) + dayCol * vec3(0.32, 0.76, 1.24) + vec3(0.02, 0.19, 0.24) * coastalShelf * 0.55;
    vec3 richLand = pow(max(dayCol, vec3(0.0)), vec3(0.90)) * vec3(1.08, 1.09, 0.98);
    vec3 modernDay = mix(richLand, richOcean, oceanMask * 0.76);

    // Tangent-space normal perturbation for real Himalayas, Andes, Rockies relief
    float bumpStrength = mix(0.25, 1.45, landMask) * smoothstep(0.0, 2.0, uEra + 0.5);
    vec3 N = normalize(vNormalW + (vTangentW * nTex.x + vBitangentW * nTex.y) * 0.28 * bumpStrength);
    vec3 Ngeom = normalize(vNormalW);

    float ndl = dot(N, L);
    float ndlGeom = dot(Ngeom, L);
    float diffuse = max(ndl, 0.0);
    float dayMask = smoothstep(-0.18, 0.22, ndlGeom);
    float twilight = exp(-pow((ndlGeom + 0.03) * 5.2, 2.0));

    // Geological era color transformations anchored directly to real Earth topography
    float era = clamp(uEra, 0.0, 5.0);
    float lat = abs(vObjPos.y);
    float riftNoise = ridged(vObjPos * 5.2 + vec3(uTime * 0.014, 0.0, 0.0));
    float plateNoise = ridged(vObjPos * 2.6 + vec3(1.3, 0.4, 2.1));

    // 0 Hadean: deep obsidian basalt crust + razor-sharp incandescent crimson-gold magma fissures
    float hadeanMicro = ridged(vObjPos * 9.8 + vec3(0.0, uTime * 0.012, 2.4));
    float fissureMask = smoothstep(0.56, 0.84, riftNoise) * (0.45 + 0.55 * smoothstep(0.38, 0.78, plateNoise));
    float microCrack = smoothstep(0.68, 0.90, hadeanMicro) * 0.35;
    float totalLava = clamp(fissureMask + microCrack, 0.0, 1.0);
    vec3 hadeanAlbedo = mix(vec3(0.018, 0.014, 0.013), vec3(0.09, 0.036, 0.022), smoothstep(0.32, 0.78, plateNoise));
    vec3 hadeanLava = mix(vec3(0.82, 0.11, 0.015), vec3(1.0, 0.72, 0.18), smoothstep(0.32, 0.88, totalLava));
    vec3 hadeanEmis = hadeanLava * pow(totalLava, 1.25) * (1.75 + 0.25 * sin(uTime * 2.2 + riftNoise * 9.0));

    // 1 Archean (3.48 Ga): iron-teal anoxic seas + procedural proto-craton volcanic arcs (zero modern continents)
    float cratonNoise = fbm4(vObjPos * 3.1 + vec3(4.2, -1.7, 2.9));
    float archeanLand = smoothstep(0.56, 0.68, cratonNoise + riftNoise * 0.14);
    float archeanShelf = smoothstep(0.46, 0.58, cratonNoise);
    vec3 archeanOcean = mix(vec3(0.012, 0.088, 0.125), vec3(0.025, 0.16, 0.17), archeanShelf);
    vec3 archeanCraton = mix(vec3(0.14, 0.11, 0.09), vec3(0.32, 0.21, 0.14), smoothstep(0.62, 0.80, cratonNoise));
    vec3 archeanAlbedo = mix(archeanOcean, archeanCraton, archeanLand);

    // 2 Proterozoic (Snowball Earth): global glacial albedo driven strictly by noise + latitude
    float proteroIce = fbm4(vObjPos * 4.5 + vec3(-2.1, 3.3, 0.8));
    float snowMix = clamp(0.70 + lat * 0.38 - riftNoise * 0.16 + (proteroIce - 0.5) * 0.22, 0.0, 0.97);
    vec3 snowballAlbedo = mix(
      vec3(0.14, 0.32, 0.48),
      vec3(0.84, 0.90, 0.96),
      snowMix
    );
    snowballAlbedo = mix(snowballAlbedo, vec3(0.34, 0.17, 0.12), smoothstep(0.66, 0.82, cratonNoise) * (1.0 - snowMix) * 0.72);

    // 3 Paleozoic / Cambrian (505 Ma): procedural Gondwana-style southern supercontinent (zero modern outlines)
    float paleoNoise = fbm4(vObjPos * 2.25 + vec3(1.8, 0.9, -3.4));
    float southBias = smoothstep(0.55, -0.55, vObjPos.y) * 0.22;
    float paleoLand = smoothstep(0.49, 0.62, paleoNoise + southBias);
    float paleoShelf = smoothstep(0.39, 0.52, paleoNoise + southBias);
    vec3 paleoOcean = mix(vec3(0.012, 0.095, 0.21), vec3(0.03, 0.22, 0.26), paleoShelf * (1.0 - paleoLand));
    vec3 paleoContinent = mix(vec3(0.28, 0.24, 0.16), vec3(0.16, 0.34, 0.17), smoothstep(0.58, 0.78, paleoNoise));
    vec3 paleoAlbedo = mix(paleoOcean, paleoContinent, paleoLand);

    // 4 Mesozoic: warm greenhouse amber-tinted Earth (richer jungles, warmer deserts, zero cities)
    vec3 mesoAlbedo = mix(
      modernDay * vec3(0.88, 1.04, 0.78),
      modernDay * vec3(0.92, 1.02, 1.08),
      oceanMask
    );

    // Smooth era ramp 0..5
    vec3 albedo = hadeanAlbedo;
    albedo = mix(albedo, archeanAlbedo, smoothstep(0.0, 1.0, era));
    albedo = mix(albedo, snowballAlbedo, smoothstep(1.0, 2.0, era));
    albedo = mix(albedo, paleoAlbedo, smoothstep(2.0, 3.0, era));
    albedo = mix(albedo, mesoAlbedo, smoothstep(3.0, 4.0, era));
    albedo = mix(albedo, modernDay, smoothstep(4.0, 5.0, era));

    // Scientific overlay modes
    if (uMode == 1) {
      float heat = clamp((1.0 - lat * 0.78) * 0.85 + (1.0 - era * 0.13) * 0.25 + landMask * 0.12, 0.0, 1.0);
      albedo = mix(vec3(0.05, 0.20, 0.56), vec3(0.96, 0.32, 0.08), heat);
      albedo = mix(albedo, vec3(1.0, 0.90, 0.32), smoothstep(0.76, 1.0, heat));
    } else if (uMode == 2) {
      float bio = landMask * smoothstep(0.82, 0.16, lat) * clamp((era - 1.5) / 2.5, 0.0, 1.0);
      albedo = mix(vec3(0.02, 0.05, 0.10), vec3(0.14, 0.78, 0.34), bio);
    }

    // Crisp procedural 3D spherical wispy weather systems + soft cast shadow
    float cloudT = uTime * 0.011;
    float cloudStrength = smoothstep(0.25, 1.2, era) * uShowClouds * (uMode == 0 ? 1.0 : 0.0);
    float cloud = cloudStrength > 0.001 ? sampleClouds(vObjPos, cloudT) * cloudStrength : 0.0;
    float shadow = cloudStrength > 0.001
      ? sampleCloudFast(normalize(vObjPos + vec3(-0.020, -0.009, -0.014)), cloudT) * cloudStrength
      : 0.0;

    // Specular sun glint strictly over ocean basins (procedural for pre-Mesozoic eras)
    float activeOceanMask = mix(
      mix(1.0 - archeanLand, 1.0 - paleoLand, smoothstep(1.5, 3.0, era)),
      oceanMask,
      smoothstep(3.0, 4.0, era)
    );
    vec3 H = normalize(L + V);
    float specPower = mix(14.0, 74.0, activeOceanMask);
    float oceanGlint = pow(max(dot(N, H), 0.0), specPower) * activeOceanMask * (1.0 - cloud * 0.85) * smoothstep(0.5, 1.8, era);

    // Subtle twilight sunset scatter tint along the day/night terminator
    vec3 sunTint = mix(vec3(1.0, 0.96, 0.90), vec3(1.0, 0.60, 0.28), twilight * 0.48);
    vec3 litSurface = albedo * (1.0 - shadow * 0.28) * (sunTint * diffuse * 1.52 + vec3(0.020, 0.034, 0.068));
    litSurface += vec3(1.0, 0.94, 0.84) * oceanGlint * 0.88;

    // Composite delicate translucent clouds (max 0.56 opacity so continents & seas stay crisp!)
    vec3 cloudDay = mix(vec3(0.92, 0.95, 1.0), vec3(1.0, 0.78, 0.58), twilight * 0.45);
    vec3 cloudCol = mix(vec3(0.05, 0.09, 0.16), cloudDay, smoothstep(-0.14, 0.34, ndlGeom)) * (0.18 + 1.02 * max(ndlGeom, 0.0));
    vec3 color = mix(litSurface, cloudCol, cloud * 0.56);

    // Night-side real NASA Black Marble city lights (filtered clean above dark-blue noise floor!)
    float cityLum = max(nightCol.r, max(nightCol.g, nightCol.b));
    vec3 cleanCities = nightCol * smoothstep(0.10, 0.48, cityLum) * vec3(1.38, 1.06, 0.56) * 2.55;
    float modernNight = smoothstep(4.2, 5.0, era) * uShowLights * (1.0 - dayMask) * (1.0 - cloud * 0.55);
    color += cleanCities * modernNight;

    // Hadean incandescent tectonic lava fissures
    color += hadeanEmis * (1.0 - smoothstep(0.1, 0.95, era));

    // Restrained high-latitude polar auroral ribbon on night hemisphere (modern Earth only)
    float auroraBand = smoothstep(0.80, 0.90, lat) * (1.0 - smoothstep(0.93, 0.99, lat));
    float auroraWave = 0.5 + 0.5 * sin(vObjPos.x * 18.0 + uTime * 0.7 + vObjPos.z * 14.0);
    float auroraMask = auroraBand * auroraWave * smoothstep(3.8, 5.0, era) * (1.0 - dayMask) * uShowLights * (uMode == 0 ? 1.0 : 0.0);
    color += mix(vec3(0.14, 0.85, 0.58), vec3(0.28, 0.62, 1.0), auroraWave) * auroraMask * 0.42;

    // Crisp, razor-thin electric Rayleigh sky-blue atmospheric limb scattering
    float fres = pow(1.0 - max(dot(Ngeom, V), 0.0), 4.2);
    vec3 scatterCol = mix(
      mix(vec3(1.0, 0.36, 0.08), vec3(0.18, 0.70, 0.82), clamp(era, 0.0, 1.0)),
      vec3(0.28, 0.64, 1.0),
      smoothstep(1.8, 4.8, era)
    );
    color += scatterCol * fres * (0.16 + 0.84 * smoothstep(-0.22, 0.38, ndlGeom)) * 0.90;

    // Filmic ACES-inspired tone map & sRGB encode
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
    gl_FragColor = vec4(color, 1.0);
  }
`;

// Razor-thin outer Rayleigh glow (soft outer edge, zero fat dark-navy donut!)
const HALO_VERTEX = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const HALO_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uSunDir;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDir);
    // BackSide normals point away from camera: dot(N, V) == 0 at outer rim, negative inward.
    // Smooth zero-at-outer-edge falloff eliminates any hard halo ring cutoff!
    float facing = clamp(-dot(N, V), 0.0, 1.0);
    float intensity = pow(facing, 4.6) * 1.12;
    float sun = 0.22 + 0.78 * smoothstep(-0.35, 0.65, dot(N, normalize(uSunDir)));
    gl_FragColor = vec4(uColor, intensity * sun);
  }
`;

const ERA_HALO_COLORS = [
  new THREE.Color('#FF5A1F'), // 0 Hadean
  new THREE.Color('#2AA6B8'), // 1 Archean
  new THREE.Color('#A8DCFA'), // 2 Proterozoic
  new THREE.Color('#52B870'), // 3 Paleozoic
  new THREE.Color('#E88B2C'), // 4 Mesozoic
  new THREE.Color('#4EA8FF'), // 5 Cenozoic
];

export interface ProceduralEarthSphereProps {
  /** Continuous era value 0.0 (Hadean) .. 5.0 (Cenozoic/Modern) */
  era: number;
  radius?: number;
  showClouds?: boolean;
  showCityLights?: boolean;
  mode?: 'natural' | 'thermal' | 'biosphere';
  spinSpeed?: number;
  motionEnabled?: boolean;
  /** Initial Y longitude so Europe/Africa/India/Atlantic face camera immediately */
  initialYaw?: number;
  /** Optional custom sun direction vector */
  sunDir?: [number, number, number];
  /** Optional callback fired once textures load and the textured mesh mounts */
  onReady?: () => void;
}

function EarthSphereContent({
  era,
  radius = 1.0,
  showClouds = true,
  showCityLights = true,
  mode = 'natural',
  spinSpeed = 0.08,
  motionEnabled = true,
  initialYaw = -1.72, // Frames Europe, Mediterranean, Africa, Arabia, India & Atlantic dusk edge
  sunDir,
  onReady,
}: ProceduralEarthSphereProps) {
  const [dayMap, nightMap, normalMap, specMap] = useLoader(THREE.TextureLoader, [
    '/textures/earth/earth_atmos_2048.jpg',
    '/textures/earth/earth_lights_2048.png',
    '/textures/earth/earth_normal_2048.jpg',
    '/textures/earth/earth_specular_2048.jpg',
  ]);

  // Configure proper color spaces & crisp anisotropic filtering
  useMemo(() => {
    dayMap.colorSpace = THREE.SRGBColorSpace;
    nightMap.colorSpace = THREE.SRGBColorSpace;
    normalMap.colorSpace = THREE.NoColorSpace;
    specMap.colorSpace = THREE.NoColorSpace;
    [dayMap, nightMap, normalMap, specMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = 8;
      t.needsUpdate = true;
    });
  }, [dayMap, nightMap, normalMap, specMap]);

  const groupRef = useRef<THREE.Group>(null);
  const smoothEraRef = useRef(era);
  const elapsedRef = useRef(0);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  const { earthGeo, haloGeo, earthMat, haloMat } = useMemo(() => {
    const eGeo = new THREE.SphereGeometry(radius, 72, 72);
    const hGeo = new THREE.SphereGeometry(radius * 1.068, 64, 64);
    const sunVec = sunDir
      ? new THREE.Vector3(sunDir[0], sunDir[1], sunDir[2]).normalize()
      : new THREE.Vector3(6.6, 1.8, 3.4).normalize();
    const eMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERTEX,
      fragmentShader: EARTH_FRAGMENT,
      uniforms: {
        uDayMap: { value: dayMap },
        uNightMap: { value: nightMap },
        uNormalMap: { value: normalMap },
        uSpecMap: { value: specMap },
        uTime: { value: 0 },
        uEra: { value: era },
        uShowClouds: { value: showClouds ? 1 : 0 },
        uShowLights: { value: showCityLights ? 1 : 0 },
        uSunDir: { value: sunVec.clone() },
        uMode: { value: mode === 'thermal' ? 1 : mode === 'biosphere' ? 2 : 0 },
      },
    });
    const hMat = new THREE.ShaderMaterial({
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      uniforms: {
        uColor: { value: ERA_HALO_COLORS[Math.min(5, Math.max(0, Math.round(era)))].clone() },
        uSunDir: { value: sunVec.clone() },
      },
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return { earthGeo: eGeo, haloGeo: hGeo, earthMat: eMat, haloMat: hMat };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radius, dayMap, nightMap, normalMap, specMap]);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    if (!sunDir) return;
    earthMat.uniforms.uSunDir.value.set(sunDir[0], sunDir[1], sunDir[2]).normalize();
    haloMat.uniforms.uSunDir.value.copy(earthMat.uniforms.uSunDir.value);
  }, [sunDir, earthMat, haloMat]);

  useEffect(() => {
    return () => {
      earthGeo.dispose();
      haloGeo.dispose();
      earthMat.dispose();
      haloMat.dispose();
    };
  }, [earthGeo, haloGeo, earthMat, haloMat]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (motionEnabled) {
      elapsedRef.current += dt;
      earthMat.uniforms.uTime.value = elapsedRef.current;
      if (groupRef.current) {
        groupRef.current.rotation.y += dt * spinSpeed;
      }
    }

    smoothEraRef.current = THREE.MathUtils.lerp(smoothEraRef.current, era, Math.min(1, dt * 4.0));
    earthMat.uniforms.uEra.value = smoothEraRef.current;
    earthMat.uniforms.uShowClouds.value = THREE.MathUtils.lerp(
      earthMat.uniforms.uShowClouds.value,
      showClouds ? 1 : 0,
      Math.min(1, dt * 5)
    );
    earthMat.uniforms.uShowLights.value = showCityLights ? 1 : 0;
    earthMat.uniforms.uMode.value = mode === 'thermal' ? 1 : mode === 'biosphere' ? 2 : 0;

    const eIdxA = Math.min(5, Math.max(0, Math.floor(smoothEraRef.current)));
    const eIdxB = Math.min(5, eIdxA + 1);
    const frac = smoothEraRef.current - eIdxA;
    tmpColor.copy(ERA_HALO_COLORS[eIdxA]).lerp(ERA_HALO_COLORS[eIdxB], frac);
    haloMat.uniforms.uColor.value.copy(tmpColor);
  });

  return (
    <group rotation={[0.32, 0, -0.14]}>
      <group ref={groupRef} rotation={[0, initialYaw, 0]}>
        <mesh geometry={earthGeo} material={earthMat} />
      </group>
      <mesh geometry={haloGeo} material={haloMat} />
    </group>
  );
}

export function ProceduralEarthSphere(props: ProceduralEarthSphereProps) {
  const radius = props.radius ?? 1.0;
  const fallbackColor = props.era < 0.8 ? '#1B0E0A' : props.era < 2.5 ? '#12202E' : '#0B1628';
  return (
    <Suspense
      fallback={
        <mesh>
          <sphereGeometry args={[radius, 36, 36]} />
          <meshBasicMaterial color={fallbackColor} />
        </mesh>
      }
    >
      <EarthSphereContent {...props} />
    </Suspense>
  );
}
