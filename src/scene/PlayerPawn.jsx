import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BOARD_TILES } from '../../shared/boardData.js';

function createNameplateTexture(label, color, isCurrentTurn) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 512, 128);
  const bg = isCurrentTurn ? '#facc15' : 'rgba(15, 23, 42, 0.90)';
  const fg = isCurrentTurn ? '#0f172a' : '#ffffff';

  ctx.font = 'bold 46px Fredoka, Nunito, sans-serif';
  const textW = Math.min(440, Math.max(130, ctx.measureText(label).width + 58));
  const rx = (512 - textW) / 2;

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(rx, 24, textW, 80, 40);
  ctx.fill();

  ctx.strokeStyle = color || '#ffffff';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66, 410);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFallbackFaceTexture(name, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fff8ec';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = color;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(68, 152, 24, 0, Math.PI * 2);
  ctx.arc(188, 152, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(92, 112, 16, 0, Math.PI * 2);
  ctx.arc(164, 112, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(97, 106, 6, 0, Math.PI * 2);
  ctx.arc(169, 106, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 140, 32, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = 'bold 42px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText((name || 'P').slice(0, 2).toUpperCase(), 128, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Animated Cartoon Crying Teardrops right over the eyes when player.mood === 'sad'!
function CryingTears() {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((drop, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const cycle = (t * 2.1 + Math.floor(i / 2) * 0.33) % 1;
      drop.position.set(side * (0.12 + cycle * 0.14), 0.96 - cycle * 0.42, 0.14);
      const s = Math.sin(cycle * Math.PI) * 1.15;
      drop.scale.set(s * 0.85, s * 1.25, s * 0.85);
    });
  });

  return (
    <group ref={groupRef}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.6} roughness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

// Expressive single laughing teardrop on each side (like the 😂 emoji!)
function LaughingTears() {
  const leftRef = useRef();
  const rightRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pop = 0.88 + Math.abs(Math.sin(t * 9)) * 0.32;
    const slide = Math.sin(t * 7) * 0.04;
    if (leftRef.current) {
      leftRef.current.position.set(-0.34 - slide, 0.88 - slide * 0.5, 0.14);
      leftRef.current.rotation.z = -0.65;
      leftRef.current.scale.set(0.8 * pop, 1.35 * pop, 0.8 * pop);
    }
    if (rightRef.current) {
      rightRef.current.position.set(0.34 + slide, 0.88 - slide * 0.5, 0.14);
      rightRef.current.rotation.z = 0.65;
      rightRef.current.scale.set(0.8 * pop, 1.35 * pop, 0.8 * pop);
    }
  });

  return (
    <group>
      <mesh ref={leftRef}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.75} roughness={0.1} />
      </mesh>
      <mesh ref={rightRef}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.75} roughness={0.1} />
      </mesh>
    </group>
  );
}

// Anime Fiery Aura & Rising Flames around the pawn's face when player taps 🔥!
function AnimeFireAura() {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((flame, i) => {
      const cyc = (t * 2.4 + i * 0.14) % 1;
      const angle = (i / 8) * Math.PI * 2 + t * 2.5;
      const r = 0.42 * (1 - cyc * 0.35);
      flame.position.set(Math.cos(angle) * r, 0.72 + cyc * 0.75, 0.08 + Math.sin(angle) * 0.12);
      const sc = Math.sin(cyc * Math.PI) * 1.15;
      flame.scale.set(sc * 0.85, sc * 1.35, sc * 0.85);
    });
  });

  return (
    <group ref={groupRef}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <mesh key={i}>
          <dodecahedronGeometry args={[0.09, 0]} />
          <meshBasicMaterial color={i % 2 === 0 ? '#ef4444' : '#facc15'} transparent opacity={0.92} />
        </mesh>
      ))}
    </group>
  );
}

// Classic goofy anime blush cheek hash-lines (///) + floating rosy pink hearts!
function createAnimeBlushTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // Soft rosy pink cheek blobs
  for (const cx of [64, 192]) {
    const grad = ctx.createRadialGradient(cx, 152, 6, cx, 152, 42);
    grad.addColorStop(0, 'rgba(255, 77, 136, 0.85)');
    grad.addColorStop(0.65, 'rgba(255, 117, 168, 0.45)');
    grad.addColorStop(1, 'rgba(255, 117, 168, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, 152, 42, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hand-drawn anime diagonal hash-lines (///) on each cheek!
    ctx.strokeStyle = '#ff2a78';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const dx of [-18, -5, 8, 21]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx + 6, 138);
      ctx.lineTo(cx + dx - 6, 166);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHeartTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#ff4d8d';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(64, 102);
  ctx.bezierCurveTo(18, 72, 16, 30, 42, 26);
  ctx.bezierCurveTo(54, 24, 62, 34, 64, 42);
  ctx.bezierCurveTo(66, 34, 74, 24, 86, 26);
  ctx.bezierCurveTo(112, 30, 110, 72, 64, 102);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function AnimeBlushOverlay() {
  const blushTex = useMemo(() => createAnimeBlushTexture(), []);
  const heartTex = useMemo(() => createHeartTexture(), []);
  const heartsRef = useRef();

  useEffect(() => {
    return () => {
      blushTex.dispose();
      heartTex.dispose();
    };
  }, [blushTex, heartTex]);

  useFrame(({ clock }) => {
    if (!heartsRef.current) return;
    const t = clock.getElapsedTime();
    heartsRef.current.children.forEach((h, i) => {
      const cyc = (t * 1.3 + i * 0.33) % 1;
      const side = i === 0 ? -0.44 : i === 1 ? 0.44 : 0;
      h.position.set(side + Math.sin(t * 4 + i * 2) * 0.08, 1.18 + cyc * 0.65, 0.14);
      const sc = Math.sin(cyc * Math.PI) * 0.34;
      h.scale.set(sc, sc, 1);
    });
  });

  return (
    <group>
      {/* Classic anime cheek hash-lines right in front of the selfie medallion */}
      <mesh position={[0, 0.94, 0.086]}>
        <circleGeometry args={[0.385, 32]} />
        <meshBasicMaterial map={blushTex} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.94, -0.086]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[0.385, 32]} />
        <meshBasicMaterial map={blushTex} transparent depthWrite={false} />
      </mesh>
      {/* Floating cute pink hearts */}
      <group ref={heartsRef}>
        {[0, 1, 2].map((i) => (
          <sprite key={i}>
            <spriteMaterial map={heartTex} transparent depthWrite={false} />
          </sprite>
        ))}
      </group>
    </group>
  );
}

// Joy Golden Sparkles when dancing/celebrating!
function JoySparkles() {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((star, i) => {
      const angle = t * 3.2 + (i / 5) * Math.PI * 2;
      const r = 0.56 + Math.sin(t * 5 + i) * 0.08;
      star.position.set(Math.cos(angle) * r, 0.95 + Math.sin(t * 4 + i) * 0.25, Math.sin(angle) * r * 0.5);
      star.rotation.z = t * 4;
    });
  });

  return (
    <group ref={groupRef}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

export default function PlayerPawn({ player, moveTrace, slotOffset = [0, 0], isCurrentTurn, isWinner, pawnPositionsRef, hideNameplate = false }) {
  const groupRef = useRef();
  const bodyRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const [faceTexture, setFaceTexture] = useState(null);

  const fallbackTexture = useMemo(
    () => createFallbackFaceTexture(player.name, player.color),
    [player.name, player.color]
  );

  useEffect(() => {
    if (!player.avatar) {
      setFaceTexture(null);
      return;
    }
    const loader = new THREE.TextureLoader();
    let mounted = true;
    loader.load(player.avatar, (tex) => {
      if (!mounted) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.center.set(0.5, 0.5);
      setFaceTexture(tex);
    });
    return () => {
      mounted = false;
    };
  }, [player.avatar]);

  const animRef = useRef({
    displayedTile: player.tileIndex,
    fromPos: new THREE.Vector3(...(BOARD_TILES[player.tileIndex]?.pos || [0, 0, 0])),
    toPos: new THREE.Vector3(...(BOARD_TILES[player.tileIndex]?.pos || [0, 0, 0])),
    progress: 1,
    queue: [],
    lastTraceKey: null,
  });

  useEffect(() => {
    const a = animRef.current;
    if (moveTrace && moveTrace.playerId === player.id && moveTrace.steps?.length > 0) {
      const traceKey = `${moveTrace.from}-${moveTrace.to}-${moveTrace.steps.join(',')}`;
      if (a.lastTraceKey !== traceKey) {
        a.lastTraceKey = traceKey;
        a.queue.push(...moveTrace.steps);
        return;
      }
    }

    const currentTarget = a.queue.length > 0 ? a.queue[a.queue.length - 1] : a.displayedTile;
    if (player.tileIndex === currentTarget) return;

    const dir = player.tileIndex > currentTarget ? 1 : -1;
    if (Math.abs(player.tileIndex - currentTarget) > 7) {
      a.queue.push(player.tileIndex);
    } else {
      for (let t = currentTarget + dir; dir > 0 ? t <= player.tileIndex : t >= player.tileIndex; t += dir) {
        a.queue.push(t);
      }
    }
  }, [player.tileIndex, player.id, moveTrace]);

  useFrame(({ clock, camera }, delta) => {
    if (!groupRef.current) return;
    const a = animRef.current;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    if (a.progress >= 1 && a.queue.length > 0) {
      const nextTile = a.queue.shift();
      const prevTilePos = BOARD_TILES[a.displayedTile]?.pos || [0, 0, 0];
      const nextTilePos = BOARD_TILES[nextTile]?.pos || [0, 0, 0];
      a.fromPos.set(prevTilePos[0] + slotOffset[0], prevTilePos[1] + 0.08, prevTilePos[2] + slotOffset[1]);
      a.toPos.set(nextTilePos[0] + slotOffset[0], nextTilePos[1] + 0.08, nextTilePos[2] + slotOffset[1]);
      a.displayedTile = nextTile;
      a.progress = 0;
    }

    const expr = player.expression?.type || null;
    const isHopping = a.progress < 1;
    const isLaughing = !isHopping && expr === 'laugh';
    const isClapping = !isHopping && expr === 'clap';
    const isBlushing = !isHopping && expr === 'blush';
    const isDancing = !isHopping && (isWinner || player.mood === 'dance');
    const isSad = !isHopping && (player.mood === 'sad' || expr === 'cry');
    const isFiery = !isHopping && expr === 'fire';

    if (isHopping) {
      a.progress = Math.min(1, a.progress + dt * 2.8);
      const ease = 1 - Math.pow(1 - a.progress, 2);
      const pos = new THREE.Vector3().lerpVectors(a.fromPos, a.toPos, ease);
      const hopHeight = Math.sin(a.progress * Math.PI) * 0.72;
      groupRef.current.position.set(pos.x, pos.y + hopHeight, pos.z);

      if (bodyRef.current) {
        const stretch = 1 + Math.sin(a.progress * Math.PI) * 0.2;
        const squash = 1 / Math.sqrt(stretch);
        bodyRef.current.scale.set(squash, stretch, squash);
        bodyRef.current.rotation.z = 0;
        bodyRef.current.rotation.x = 0;
      }
      // Arms raised OUTWARD & UP during jump!
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.set(0, 0, -2.35);
        rightArmRef.current.rotation.set(0, 0, 2.35);
      }
    } else {
      const tilePos = BOARD_TILES[a.displayedTile]?.pos || [0, 0, 0];
      const targetX = tilePos[0] + slotOffset[0];
      const targetY = tilePos[1] + 0.08;
      const targetZ = tilePos[2] + slotOffset[1];
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, dt * 8);
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, dt * 8);

      const bounce = isWinner
        ? Math.abs(Math.sin(t * 9)) * 0.35
        : isLaughing
          ? Math.abs(Math.sin(t * 15)) * 0.28
          : isClapping
            ? Math.abs(Math.sin(t * 10)) * 0.1
            : isDancing
              ? Math.abs(Math.sin(t * 11)) * 0.22
              : isCurrentTurn
                ? Math.abs(Math.sin(t * 4.5)) * 0.1
                : Math.sin(t * 2.4 + player.name.length) * 0.025;
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY + bounce, dt * 12);

      if (bodyRef.current) {
        bodyRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 10);
        if (isFiery) {
          bodyRef.current.rotation.z = Math.sin(t * 28) * 0.12;
          bodyRef.current.rotation.x = 0;
        } else if (isLaughing) {
          // Laughing straight up with joyful head-back tilt (no dizzy sway!)
          bodyRef.current.rotation.z = 0;
          bodyRef.current.rotation.x = -0.14 - Math.abs(Math.sin(t * 15)) * 0.12;
        } else if (isClapping) {
          bodyRef.current.rotation.z = 0;
          bodyRef.current.rotation.x = 0.06;
        } else if (isBlushing) {
          // Shy bashful side-to-side anime wiggle!
          bodyRef.current.rotation.z = Math.sin(t * 7) * 0.14;
          bodyRef.current.rotation.x = 0.08;
        } else if (isDancing) {
          bodyRef.current.rotation.z = Math.sin(t * 14) * 0.2;
          bodyRef.current.rotation.x = 0;
        } else if (isSad) {
          bodyRef.current.rotation.z = Math.sin(t * 9) * 0.12;
          bodyRef.current.rotation.x = 0.1;
        } else {
          bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, 0, dt * 8);
          bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, dt * 8);
        }
      }

      // CORRECT OUTWARD ARM ROTATIONS (Left = negative Z, Right = positive Z!)
      if (leftArmRef.current && rightArmRef.current) {
        if (isClapping) {
          // Real clapping motion in front of the chest!
          const clap = Math.abs(Math.sin(t * 14));
          leftArmRef.current.rotation.set(-1.15, 0.3 + clap * 0.55, -0.32);
          rightArmRef.current.rotation.set(-1.15, -(0.3 + clap * 0.55), 0.32);
        } else if (isLaughing) {
          // Hands bouncing excitedly while hopping with laughter!
          const laughPop = Math.abs(Math.sin(t * 15)) * 0.35;
          leftArmRef.current.rotation.set(-0.35, 0, -1.05 - laughPop);
          rightArmRef.current.rotation.set(-0.35, 0, 1.05 + laughPop);
        } else if (isBlushing) {
          // Shy hands raised near cheeks!
          const shy = Math.sin(t * 7) * 0.12;
          leftArmRef.current.rotation.set(-0.85, 0.25, -1.75 + shy);
          rightArmRef.current.rotation.set(-0.85, -0.25, 1.75 - shy);
        } else if (isDancing) {
          // Pumping silly celebration dance high in the air!
          leftArmRef.current.rotation.set(0, 0, -2.25 + Math.sin(t * 16) * 0.55);
          rightArmRef.current.rotation.set(0, 0, 2.25 + Math.sin(t * 16) * 0.55);
        } else if (isSad) {
          // Droopy sad arms hanging low outside the body
          leftArmRef.current.rotation.set(0, 0, -0.18);
          rightArmRef.current.rotation.set(0, 0, 0.18);
        } else if (isCurrentTurn) {
          // Friendly wave with right arm!
          leftArmRef.current.rotation.set(0, 0, -0.52 - Math.sin(t * 5) * 0.12);
          rightArmRef.current.rotation.set(0, 0, 2.15 + Math.sin(t * 9) * 0.38);
        } else {
          // Clean relaxed outward pose
          leftArmRef.current.rotation.set(0, 0, -0.48 - Math.sin(t * 2.5 + player.name.length) * 0.08);
          rightArmRef.current.rotation.set(0, 0, 0.48 + Math.sin(t * 2.5 + player.name.length) * 0.08);
        }
      }
    }

    // Report live animated 3D position to CameraDirector so the camera smoothly tracks every single hop!
    if (pawnPositionsRef?.current) {
      pawnPositionsRef.current[player.id] = groupRef.current.position.clone();
    }

    const lookPos = new THREE.Vector3(camera.position.x, groupRef.current.position.y, camera.position.z);
    groupRef.current.lookAt(lookPos);
  });

  const activeTex = faceTexture || fallbackTexture;
  const exprType = player.expression?.type || null;
  const showSadTears = player.mood === 'sad' || exprType === 'cry';
  const showLaughTears = exprType === 'laugh';
  const showJoyStars = isWinner || player.mood === 'dance' || exprType === 'clap';
  const showAnimeFire = exprType === 'fire';
  const showAnimeBlush = exprType === 'blush';

  const diceBadge =
    player.specialDice === 'gold'
      ? '✨'
      : player.specialDice === 'double'
        ? '2x'
        : player.specialDice === 'cursed'
          ? '🟣'
          : '';

  const nameLabel = `${diceBadge ? `${diceBadge} ` : ''}${player.name}`;
  const nameplateTexture = useMemo(
    () => createNameplateTexture(nameLabel, player.color, isCurrentTurn),
    [nameLabel, player.color, isCurrentTurn]
  );

  useEffect(() => {
    return () => nameplateTexture?.dispose?.();
  }, [nameplateTexture]);

  return (
    <group ref={groupRef} scale={0.54}>
      <group ref={bodyRef}>
        {/* Ground shadow */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <circleGeometry args={[0.32, 16]} />
          <meshBasicMaterial color="#0f172a" transparent opacity={0.28} />
        </mesh>

        {/* Cute Toy Feet */}
        {[-0.13, 0.13].map((xOff, i) => (
          <mesh key={i} castShadow position={[xOff, 0.09, 0.06]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color={player.color} roughness={0.35} />
          </mesh>
        ))}

        {/* Tapered Toy Body (back to the sleeker shape, no sticking-out neck!) */}
        <mesh castShadow position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.18, 0.26, 0.48, 18]} />
          <meshStandardMaterial color={player.color} roughness={0.32} metalness={0.04} />
        </mesh>

        {/* LEFT ARM — pivots cleanly outside rounded shoulder, bigger cute white hand */}
        <group ref={leftArmRef} position={[-0.25, 0.44, 0]}>
          <mesh castShadow position={[0, -0.14, 0]}>
            <capsuleGeometry args={[0.072, 0.2, 6, 10]} />
            <meshStandardMaterial color={player.color} roughness={0.35} />
          </mesh>
          <mesh castShadow position={[0, -0.3, 0]}>
            <sphereGeometry args={[0.125, 12, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.28} />
          </mesh>
        </group>

        {/* RIGHT ARM — pivots cleanly outside rounded shoulder, bigger cute white hand */}
        <group ref={rightArmRef} position={[0.25, 0.44, 0]}>
          <mesh castShadow position={[0, -0.14, 0]}>
            <capsuleGeometry args={[0.072, 0.2, 6, 10]} />
            <meshStandardMaterial color={player.color} roughness={0.35} />
          </mesh>
          <mesh castShadow position={[0, -0.3, 0]}>
            <sphereGeometry args={[0.125, 12, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.28} />
          </mesh>
        </group>

        {/* Bigger Selfie Medallion Head seated cleanly flush on the body */}
        <group position={[0, 0.94, 0]}>
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.44, 0.44, 0.14, 32]} />
            <meshStandardMaterial
              color={showAnimeFire ? '#ef4444' : showAnimeBlush ? '#f472b6' : isCurrentTurn ? '#fde047' : player.color}
              emissive={showAnimeFire ? '#dc2626' : showAnimeBlush ? '#ec4899' : isCurrentTurn ? '#f59e0b' : '#000000'}
              emissiveIntensity={showAnimeFire ? 0.75 : showAnimeBlush ? 0.55 : isCurrentTurn ? 0.35 : 0}
              roughness={0.25}
            />
          </mesh>
          <mesh position={[0, 0, 0.076]}>
            <circleGeometry args={[0.385, 32]} />
            <meshBasicMaterial
              map={activeTex}
              color={showAnimeFire ? '#ff9988' : showAnimeBlush ? '#ffadc9' : '#ffffff'}
            />
          </mesh>
          <mesh position={[0, 0, -0.076]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.385, 32]} />
            <meshBasicMaterial
              map={activeTex}
              color={showAnimeFire ? '#ff9988' : showAnimeBlush ? '#ffadc9' : '#ffffff'}
            />
          </mesh>
        </group>

        {/* Mood & Live Reaction Effects right over the Selfie Face! */}
        {showSadTears && <CryingTears />}
        {showLaughTears && <LaughingTears />}
        {showJoyStars && <JoySparkles />}
        {showAnimeFire && <AnimeFireAura />}
        {showAnimeBlush && <AnimeBlushOverlay />}

        {/* 3D Sprite Nameplate (hidden while dice rolls & depth-tested so 3D Dice is ALWAYS in front!) */}
        {!hideNameplate && (
          <sprite position={[0, 1.62, 0]} scale={[1.75, 0.44, 1]}>
            <spriteMaterial map={nameplateTexture} transparent depthTest depthWrite={false} />
          </sprite>
        )}
      </group>
    </group>
  );
}
