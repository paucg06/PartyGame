import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BOARD_TILES, MINIGAME_META, TILE_META } from '../../shared/boardData.js';

function getTileMeta(tile, mode = 'mix') {
  if (tile.type === 'minigame') {
    if (mode === 'spicy') return MINIGAME_META.spicy;
    if (tile.minigameType && MINIGAME_META[tile.minigameType]) {
      return MINIGAME_META[tile.minigameType];
    }
  }
  return TILE_META[tile.type] || TILE_META.normal;
}

function createTileTexture(tile, mode = 'mix') {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  const meta = getTileMeta(tile, mode);

  // Glossy tile fill
  ctx.fillStyle = meta.color;
  ctx.fillRect(0, 0, 192, 192);

  // Inner bright ring
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(96, 96, 78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (tile.type === 'normal') {
    // Bold crisp tile number
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 78px Fredoka, sans-serif';
    ctx.fillText(String(tile.number), 96, 98);
  } else if (tile.type === 'start') {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px Fredoka, sans-serif';
    ctx.fillText('1', 96, 72);
    ctx.font = 'bold 30px Fredoka, sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('SALIDA', 96, 128);
  } else if (tile.type === 'summit') {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 62px Fredoka, sans-serif';
    ctx.fillText('👑', 96, 76);
    ctx.font = 'bold 34px Fredoka, sans-serif';
    ctx.fillText('META', 96, 134);
  } else {
    // Special tile: big clear symbol + crisp number badge at bottom!
    ctx.fillStyle = '#ffffff';
    if (tile.type === 'retreat') {
      ctx.font = 'bold 62px Fredoka, sans-serif';
      ctx.fillText(String(tile.value || -2), 96, 76);
    } else if (tile.type === 'boost') {
      ctx.font = 'bold 62px Fredoka, sans-serif';
      ctx.fillText(`+${tile.value || 2}`, 96, 76);
    } else if (tile.type === 'double_dice') {
      ctx.font = 'bold 54px Fredoka, sans-serif';
      ctx.fillText('2x🎲', 96, 76);
    } else if (tile.type === 'gold_dice') {
      ctx.font = 'bold 56px Fredoka, sans-serif';
      ctx.fillText('✨🎲', 96, 76);
    } else if (tile.type === 'gate') {
      ctx.font = 'bold 52px Fredoka, sans-serif';
      ctx.fillText(`⛩️${tile.value || 4}+`, 96, 76);
    } else if (tile.type === 'minigame') {
      ctx.font = 'bold 62px Fredoka, sans-serif';
      ctx.fillText(meta.icon || '★', 96, 76);
    } else if (tile.type === 'chaos') {
      ctx.font = 'bold 68px Fredoka, sans-serif';
      ctx.fillText('?', 96, 76);
    }

    // Number pill at bottom
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.roundRect(62, 124, 68, 34, 14);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Fredoka, sans-serif';
    ctx.fillText(String(tile.number), 96, 142);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function TileMesh({ tile, isActive, mode }) {
  const ringRef = useRef();
  const meta = getTileMeta(tile, mode);
  const texture = useMemo(() => createTileTexture(tile, mode), [tile, mode]);

  useFrame(({ clock }) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 5) * 0.1;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  const radius = tile.radius || (tile.type === 'start' ? 0.56 : tile.type === 'summit' ? 0.44 : 0.24);
  const rotY = tile.rot ? THREE.MathUtils.degToRad(tile.rot[1] || 0) : 0;

  return (
    <group position={tile.pos}>
      {/* White crisp beveled rim */}
      <mesh castShadow receiveShadow position={[0, 0.03, 0]}>
        <cylinderGeometry args={[radius * 1.08, radius * 1.14, 0.07, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} />
      </mesh>
      {/* Colored numbered cap */}
      <mesh receiveShadow position={[0, 0.07, 0]} rotation={[0, rotY, 0]}>
        <cylinderGeometry args={[radius, radius, 0.025, 24]} />
        <meshStandardMaterial
          map={texture}
          emissive={meta.emissive}
          emissiveIntensity={isActive ? 0.48 : 0.14}
          roughness={0.3}
        />
      </mesh>
      {/* Active pulsing golden ring */}
      {isActive && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.095, 0]}>
          <ringGeometry args={[radius * 1.15, radius * 1.38, 28]} />
          <meshBasicMaterial color="#fde047" side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

export default function BoardTiles({ activeTileIndex, mode = 'mix' }) {
  return (
    <group>
      {BOARD_TILES.map((tile) => (
        <TileMesh key={tile.index} tile={tile} isActive={tile.index === activeTileIndex} mode={mode} />
      ))}
    </group>
  );
}
