import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MAP_DEFAULTS } from '../../shared/mapEffectsConfig.js';

function SkyDome() {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color('#dcf2b4') },
        midColor: { value: new THREE.Color('#fde3a0') },
        bottomColor: { value: new THREE.Color('#f7c9a0') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos + vec3(0.0, 10.0, 0.0)).y;
          vec3 c = mix(bottomColor, midColor, smoothstep(0.0, 0.25, h));
          c = mix(c, topColor, smoothstep(0.25, 0.6, h));
          gl_FragColor = vec4(c, 1.0);
        }
      `,
    });
  }, []);

  return (
    <mesh material={material} scale={[140, 140, 140]}>
      <sphereGeometry args={[1, 24, 24]} />
    </mesh>
  );
}

function SeaOfClouds({ cloudY = MAP_DEFAULTS.cloudY }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const clouds = useMemo(() => {
    const items = [];
    for (let i = 0; i < 96; i++) {
      const angle = (i / 96) * Math.PI * 2 + (i % 5) * 0.25;
      const r = 6.2 + (i % 8) * 3.2 + Math.sin(i * 2.1) * 1.2;
      const sx = 2.0 + (i % 4) * 0.95;
      items.push({
        x: Math.cos(angle) * r,
        baseRelY: (i % 3) * 0.26,
        z: Math.sin(angle) * r,
        sx,
        sy: 0.55 + (i % 3) * 0.22,
        sz: sx * 0.85,
        phase: i * 0.7,
        speed: 0.2 + (i % 4) * 0.08,
      });
    }
    return items;
  }, []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      dummy.position.set(
        c.x + Math.sin(t * 0.14 + c.phase) * 0.3,
        cloudY + c.baseRelY + Math.sin(t * c.speed + c.phase) * 0.14,
        c.z
      );
      dummy.scale.set(c.sx, c.sy, c.sz);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, cloudY - 0.55, 0]}>
        <circleGeometry args={[90, 36]} />
        <meshStandardMaterial color="#f4f2ee" roughness={1} />
      </mesh>
      <instancedMesh ref={meshRef} args={[null, null, clouds.length]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.96} />
      </instancedMesh>
    </group>
  );
}

function createWiiPartyMaterial(sourceMap, preset = MAP_DEFAULTS.shader) {
  const uniforms = {
    uMap: { value: sourceMap },
    uUvOffset: { value: sourceMap ? sourceMap.offset.clone() : new THREE.Vector2(0, 0) },
    uUvRepeat: { value: sourceMap ? sourceMap.repeat.clone() : new THREE.Vector2(1, 1) },
    uLightDir: { value: new THREE.Vector3(-0.55, 0.78, 0.45).normalize() },
    uDelight: { value: preset.delight },
    uPoster: { value: preset.poster },
    uRim: { value: preset.rim },
    uSat: { value: preset.sat },
    uOutline: { value: preset.outline },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: `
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
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec2 uUvOffset;
      uniform vec2 uUvRepeat;
      uniform vec3 uLightDir;
      uniform float uDelight;
      uniform float uPoster;
      uniform float uRim;
      uniform float uSat;
      uniform float uOutline;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      vec3 adjustSat(vec3 col, float sat) {
        float l = dot(col, vec3(0.299, 0.587, 0.114));
        return mix(vec3(l), col, sat);
      }

      void main() {
        vec2 uv = vUv * uUvRepeat + uUvOffset;
        vec3 albedo = texture2D(uMap, uv).rgb;

        float lum = dot(albedo, vec3(0.299, 0.587, 0.114));
        vec3 lifted = pow(max(albedo, 0.001), vec3(mix(1.0, 0.78, uDelight)));
        albedo = mix(albedo, lifted, smoothstep(0.6, 0.05, lum) * uDelight);
        albedo = adjustSat(albedo, uSat);

        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        float ndotl = dot(N, normalize(uLightDir));
        float light = 0.78 + smoothstep(-0.3, 0.85, ndotl) * 0.28;
        vec3 lightTint = mix(vec3(0.92, 0.96, 1.02), vec3(1.03, 1.01, 0.96), smoothstep(-0.2, 0.5, ndotl));
        vec3 col = albedo * light * lightTint;

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        col += vec3(1.0, 0.96, 0.86) * fresnel * uRim * 0.32;

        float edgeInk = smoothstep(0.22, 0.06, max(dot(N, V), 0.0));
        col = mix(col, vec3(0.24, 0.16, 0.12), edgeInk * uOutline * 0.32);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function MapaGLB({ onLoadProgress, onLoaded }) {
  const [modelScene, setModelScene] = useState(null);

  useEffect(() => {
    let mounted = true;
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://unpkg.com/three@0.174.0/examples/jsm/libs/draco/');
    loader.setDRACOLoader(draco);

    loader.load(
      '/models/mapa.glb',
      (gltf) => {
        if (!mounted) return;
        const root = gltf.scene;

        // Use original embedded GLB albedo texture with Wii Party shader!
        root.traverse((obj) => {
          if (obj.isMesh && obj.material) {
            obj.material = createWiiPartyMaterial(obj.material.map || null);
          }
        });

        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const scale = 18 / (Math.max(size.x, size.y, size.z) || 1);
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        setModelScene(root);
        if (onLoadProgress) onLoadProgress(100);
        if (onLoaded) onLoaded();
      },
      (xhr) => {
        if (!mounted || !onLoadProgress) return;
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          onLoadProgress(pct);
        }
      },
      () => {
        if (mounted && onLoaded) onLoaded();
      }
    );

    return () => {
      mounted = false;
    };
  }, []);

  if (!modelScene) return null;
  return <primitive object={modelScene} />;
}

function WaterfallsLayer() {
  const timeUniform = useMemo(() => ({ uTime: { value: 0 } }), []);
  const puffsRefs = useRef([]);

  const wfMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: timeUniform,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y);
        }
        void main() {
          vec2 uv1 = vec2(vUv.x * 6.0, vUv.y * 3.5 + uTime * 2.2);
          vec2 uv2 = vec2(vUv.x * 11.0 + 1.7, vUv.y * 6.0 + uTime * 3.4);
          float n = noise(uv1) * 0.65 + noise(uv2) * 0.35;
          float foam = smoothstep(0.54, 0.82, n);
          float edgeFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float topBottomFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          float splash = smoothstep(0.24, 0.0, vUv.y) * 0.7;
          vec3 waterCol = mix(vec3(0.42, 0.84, 0.98), vec3(0.96, 0.99, 1.0), clamp(foam + splash, 0.0, 1.0));
          float alpha = (0.4 + foam * 0.5 + splash * 0.35) * edgeFade * topBottomFade;
          gl_FragColor = vec4(waterCol, alpha);
        }
      `,
    });
  }, [timeUniform]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    timeUniform.uTime.value = t;
    puffsRefs.current.forEach((group, wIdx) => {
      if (!group) return;
      const wf = MAP_DEFAULTS.waterfalls[wIdx];
      const baseY = -(wf.h || 2.3) / 2 + 0.08;
      group.children.forEach((pf, idx) => {
        const cyc = (t * 2.2 + idx * 0.37) % 1;
        pf.position.y = baseY + Math.sin(cyc * Math.PI) * 0.2;
        pf.scale.setScalar(0.65 + Math.sin(cyc * Math.PI) * 0.7);
      });
    });
  });

  return (
    <group>
      {MAP_DEFAULTS.waterfalls.map((wf, idx) => (
        <group
          key={idx}
          position={wf.pos}
          rotation={[
            THREE.MathUtils.degToRad(wf.rot[0] || 0),
            THREE.MathUtils.degToRad(wf.rot[1] || 0),
            THREE.MathUtils.degToRad(wf.rot[2] || 0),
          ]}
        >
          <mesh material={wfMaterial} scale={[wf.w || 0.95, wf.h || 2.3, 1]}>
            <planeGeometry args={[1, 1]} />
          </mesh>
          <group ref={(el) => (puffsRefs.current[idx] = el)}>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh
                key={i}
                position={[(i - 2) * 0.14 * (wf.w || 1), -(wf.h || 2.3) / 2 + 0.08, 0.1]}
              >
                <dodecahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial color="#eaf9ff" transparent opacity={0.72} roughness={0.9} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

// Flat Solid-Color Leaf Texture (clean flat teardrop shape, no veins or relief)
function createFlatLeafTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.translate(64, 64);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#5ec944';
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.bezierCurveTo(36, -20, 34, 26, 0, 44);
  ctx.bezierCurveTo(-34, 26, -36, -20, 0, -46);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMistTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(195, 202, 212, 0.7)');
  g.addColorStop(0.5, 'rgba(175, 184, 196, 0.32)');
  g.addColorStop(1, 'rgba(160, 170, 182, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ParticleEmitter({ fx, leafTexture, mistTexture }) {
  const groupRef = useRef();
  const isFire = fx.fxType === 'fire';
  const isSnow = fx.fxType === 'snow';
  const isHeat = fx.fxType === 'heat';
  const isMist = fx.fxType === 'mist';
  const count = isFire ? 16 : isSnow ? 26 : isHeat ? 20 : isMist ? 14 : 18;

  const seeds = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      ox: Math.sin(i * 12.7) * 0.5 * (isFire ? 0.45 : 2.6),
      oz: Math.cos(i * 9.3) * 0.5 * (isFire ? 0.45 : 2.6),
      phase: i / count,
      speed: isFire ? 1.4 + (i % 4) * 0.3 : isHeat ? 0.5 + (i % 4) * 0.12 : isMist ? 0.14 + (i % 4) * 0.04 : isSnow ? 0.32 + (i % 5) * 0.08 : 0.24 + (i % 4) * 0.06,
      color: isFire
        ? i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#f97316' : '#ef4444'
        : isHeat
          ? i % 2 === 0 ? '#fef08a' : '#fb923c'
          : '#ffffff',
    }));
  }, [count, isFire, isSnow, isHeat, isMist]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const op = fx.opacity ?? 0.72;
    groupRef.current.children.forEach((child, idx) => {
      const p = seeds[idx];
      if (!p) return;
      const cyc = (t * p.speed + p.phase) % 1;
      if (isFire) {
        child.position.set(
          p.ox * (1 - cyc * 0.5) + Math.sin(t * 7 + p.phase * 12) * 0.08,
          cyc * 1.15,
          p.oz * (1 - cyc * 0.5)
        );
        const sc = Math.sin(cyc * Math.PI) * 1.15;
        child.scale.setScalar(Math.max(0.01, sc));
      } else if (isSnow) {
        child.position.set(
          p.ox + Math.sin(t * 1.8 + p.phase * 10) * 0.35,
          1.4 - cyc * 2.8,
          p.oz + Math.cos(t * 1.5 + p.phase * 10) * 0.35
        );
      } else if (isHeat) {
        child.position.set(
          p.ox + Math.sin(t * 3.0 + p.phase * 12) * 0.25,
          -0.2 + cyc * 1.8,
          p.oz + Math.cos(t * 2.5 + p.phase * 10) * 0.25
        );
        const sc = Math.sin(cyc * Math.PI) * 1.1;
        child.scale.setScalar(Math.max(0.01, sc));
        child.rotation.y = t * 4;
      } else if (isMist) {
        child.position.set(
          p.ox + Math.sin(t * 0.8 + p.phase * 9) * 0.65,
          Math.sin(t * 0.6 + p.phase * 6) * 0.22,
          p.oz + Math.cos(t * 0.7 + p.phase * 9) * 0.55
        );
        const pulse = 1.25 + Math.sin(cyc * Math.PI) * 0.65;
        child.scale.set(pulse * 1.35, pulse * 0.95, 1);
        child.material.opacity = Math.sin(cyc * Math.PI) * op * 0.75;
      } else {
        child.position.set(
          p.ox + Math.sin(t * 2.1 + p.phase * 9) * 0.6,
          1.4 - cyc * 2.6,
          p.oz + Math.cos(t * 1.8 + p.phase * 9) * 0.45
        );
        child.material.rotation = Math.sin(t * 3.0 + p.phase * 8) * 0.85;
        child.material.opacity = Math.sin(cyc * Math.PI) * op;
      }
    });
  });

  return (
    <group
      position={fx.pos}
      rotation={[
        THREE.MathUtils.degToRad(fx.rot?.[0] || 0),
        THREE.MathUtils.degToRad(fx.rot?.[1] || 0),
        THREE.MathUtils.degToRad(fx.rot?.[2] || 0),
      ]}
      scale={fx.scale || 1}
    >
      <group ref={groupRef}>
        {seeds.map((s, idx) =>
          isFire ? (
            <mesh key={idx}>
              <dodecahedronGeometry args={[0.11, 0]} />
              <meshBasicMaterial color={s.color} transparent opacity={0.9} />
            </mesh>
          ) : isSnow ? (
            <mesh key={idx}>
              <sphereGeometry args={[0.055, 6, 6]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.92} />
            </mesh>
          ) : isHeat ? (
            <mesh key={idx}>
              <octahedronGeometry args={[0.045, 0]} />
              <meshBasicMaterial color={s.color} transparent opacity={0.78} />
            </mesh>
          ) : isMist ? (
            <sprite key={idx} scale={[1.6, 1.15, 1]}>
              <spriteMaterial map={mistTexture} transparent depthWrite={false} />
            </sprite>
          ) : (
            <sprite key={idx} scale={[0.22, 0.22, 1]}>
              <spriteMaterial map={leafTexture} transparent depthWrite={false} />
            </sprite>
          )
        )}
      </group>
    </group>
  );
}

export default function MountainEnvironment({ onLoadProgress, onLoaded }) {
  const leafTexture = useMemo(() => createFlatLeafTexture(), []);
  const mistTexture = useMemo(() => createMistTexture(), []);

  return (
    <group>
      <SkyDome />
      <SeaOfClouds cloudY={MAP_DEFAULTS.cloudY} />
      <MapaGLB onLoadProgress={onLoadProgress} onLoaded={onLoaded} />
      <WaterfallsLayer />
      {MAP_DEFAULTS.effects.map((fx, idx) => (
        <ParticleEmitter key={idx} fx={fx} leafTexture={leafTexture} mistTexture={mistTexture} />
      ))}
    </group>
  );
}
