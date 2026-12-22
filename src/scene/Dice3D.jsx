import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Hud, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

function createPipTexture(value, diceType = 'normal') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (diceType === 'gold') {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, 234, 234);
  } else if (diceType === 'cursed') {
    ctx.fillStyle = '#7e22ce';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#4c1d95';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, 234, 234);
  } else {
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#e5dcc5';
    ctx.lineWidth = 20;
    ctx.strokeRect(10, 10, 236, 236);
  }

  const pipPositions = {
    1: [[128, 128]],
    2: [
      [72, 72],
      [184, 184],
    ],
    3: [
      [72, 72],
      [128, 128],
      [184, 184],
    ],
    4: [
      [72, 72],
      [184, 72],
      [72, 184],
      [184, 184],
    ],
    5: [
      [72, 72],
      [184, 72],
      [128, 128],
      [72, 184],
      [184, 184],
    ],
    6: [
      [72, 66],
      [184, 66],
      [72, 128],
      [184, 128],
      [72, 190],
      [184, 190],
    ],
  };

  const radius = value === 1 ? 32 : 23;
  if (diceType === 'gold') {
    ctx.fillStyle = '#78350f';
  } else if (diceType === 'cursed') {
    ctx.fillStyle = '#f5d0fe';
  } else {
    ctx.fillStyle = value === 1 ? '#e11d48' : '#1e293b';
  }

  for (const [x, y] of pipPositions[value] || []) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const TARGET_ROTATIONS = {
  1: [0, 0, 0],
  6: [0, Math.PI, 0],
  3: [0, -Math.PI / 2, 0],
  4: [0, Math.PI / 2, 0],
  2: [Math.PI / 2, 0, 0],
  5: [-Math.PI / 2, 0, 0],
};

function SingleDie({ value, rollId, xOffset = 0, stagger = 0, diceType = 'normal' }) {
  const cubeRef = useRef();
  const haloRef = useRef();
  const startTimeRef = useRef(null);
  const lastRollIdRef = useRef(null);

  const materials = useMemo(() => {
    const faceOrder = [3, 4, 2, 5, 1, 6];
    const isGold = diceType === 'gold';
    const isCursed = diceType === 'cursed';
    return faceOrder.map(
      (val) =>
        new THREE.MeshStandardMaterial({
          map: createPipTexture(val, diceType),
          roughness: isGold ? 0.18 : 0.25,
          metalness: isGold ? 0.5 : 0.06,
          emissive: isGold ? '#d97706' : isCursed ? '#581c87' : '#000000',
          emissiveIntensity: isGold ? 0.25 : isCursed ? 0.3 : 0,
        })
    );
  }, [diceType]);

  useFrame(({ clock }) => {
    if (!cubeRef.current) return;
    if (lastRollIdRef.current !== rollId) {
      lastRollIdRef.current = rollId;
      startTimeRef.current = clock.getElapsedTime();
    }

    const elapsed = Math.max(0, clock.getElapsedTime() - (startTimeRef.current || 0) - stagger);
    const tumbleDuration = 1.48;
    const t = Math.min(1, elapsed / tumbleDuration);

    // Weighty gravity-style 3-bounce drop ("plom... plom... plom!") from top of screen!
    let yBounce = 0;
    if (t < 0.30) {
      // Initial drop from high up
      const p = t / 0.30;
      yBounce = (1 - p * p) * 2.4;
    } else if (t < 0.62) {
      // Bounce 1 (big "PLOM!")
      const p = (t - 0.30) / 0.32;
      yBounce = Math.sin(p * Math.PI) * 1.15;
    } else if (t < 0.84) {
      // Bounce 2 (medium "plom!")
      const p = (t - 0.62) / 0.22;
      yBounce = Math.sin(p * Math.PI) * 0.48;
    } else if (t < 1.0) {
      // Bounce 3 (small "plom")
      const p = (t - 0.84) / 0.16;
      yBounce = Math.sin(p * Math.PI) * 0.16;
    }
    cubeRef.current.position.set(xOffset, yBounce - 0.25, 0);

    const [tx, ty, tz] = TARGET_ROTATIONS[value] || [0, 0, 0];
    const easeOut = 1 - Math.pow(1 - t, 3);
    const extraSpins = Math.PI * 5 * (1 - easeOut);
    cubeRef.current.rotation.set(tx + extraSpins, ty + extraSpins * 1.25, tz + extraSpins * 0.5);

    const pop =
      t >= 1
        ? 1 + Math.sin(Math.min(1, (elapsed - tumbleDuration) * 6) * Math.PI) * 0.24
        : 0.88 + easeOut * 0.12;
    cubeRef.current.scale.setScalar(pop);

    if (haloRef.current) {
      haloRef.current.rotation.z = clock.getElapsedTime() * 2.5;
      haloRef.current.position.set(xOffset, yBounce - 0.25, -0.45);
    }
  });

  return (
    <group>
      <mesh ref={cubeRef} renderOrder={999} material={materials}>
        <boxGeometry args={[1.08, 1.08, 1.08]} />
      </mesh>
      {(diceType === 'gold' || diceType === 'cursed') && (
        <mesh ref={haloRef} renderOrder={998}>
          <ringGeometry args={[0.85, 1.08, 24]} />
          <meshBasicMaterial
            color={diceType === 'gold' ? '#fde047' : '#c084fc'}
            side={THREE.DoubleSide}
            transparent
            opacity={0.75}
          />
        </mesh>
      )}
    </group>
  );
}

export default function Dice3D({ diceRoll }) {
  if (!diceRoll) return null;

  const values = diceRoll.values || [diceRoll.value || 1];
  const isDouble = values.length === 2;
  const diceType = diceRoll.diceType || 'normal';

  // Dedicated <Hud> render pass clears depth & draws STRICTLY ON TOP of all 3D models, trees, cliffs & pawns!
  return (
    <Hud renderPriority={1}>
      <PerspectiveCamera makeDefault position={[0, 0, 5.6]} fov={44} />
      <ambientLight intensity={1.15} color="#fff7ed" />
      <directionalLight position={[4, 6, 8]} intensity={1.45} color="#ffffff" />
      <directionalLight position={[-4, -3, 5]} intensity={0.45} color="#bae6fd" />

      <group>
        {/* Semi-transparent dark-grey spotlight screen behind the dice so it ALWAYS pops cleanly! */}
        <mesh position={[0, 0, -1.35]}>
          <planeGeometry args={[20, 14]} />
          <meshBasicMaterial color="#0f172a" transparent opacity={0.46} depthWrite={false} />
        </mesh>
        {isDouble ? (
          <>
            <SingleDie value={values[0]} rollId={diceRoll.rollId} xOffset={-0.84} stagger={0} diceType="normal" />
            <SingleDie value={values[1]} rollId={diceRoll.rollId} xOffset={0.84} stagger={0.14} diceType="normal" />
          </>
        ) : (
          <SingleDie value={values[0]} rollId={diceRoll.rollId} xOffset={0} stagger={0} diceType={diceType} />
        )}
      </group>
    </Hud>
  );
}
