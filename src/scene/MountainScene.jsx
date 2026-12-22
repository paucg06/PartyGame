import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import MountainEnvironment from './MountainEnvironment.jsx';
import BoardTiles from './BoardTiles.jsx';
import PlayerPawn from './PlayerPawn.jsx';
import Dice3D from './Dice3D.jsx';
import PartyLinesBackdrop from '../components/PartyLinesBackdrop.jsx';
import { BOARD_TILES } from '../../shared/boardData.js';

function CameraDirector({ roomState, controlsRef, cameraMode, userInteractingRef, pawnPositionsRef, onUserCameraMove }) {
  const targetVec = useRef(new THREE.Vector3(0, 4.6, -0.5));
  const camPosVec = useRef(new THREE.Vector3(0, 12.8, 22.5));

  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(delta, 0.05);

    // PlayStation / Gamepad Analog Stick & Trigger 3D Camera Control (works in PS4/PS5 & Smart TV browsers!)
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && Array.from(pads).find((p) => p && p.connected);
    if (gp && controlsRef.current) {
      const dead = 0.22;
      const rx = Math.abs(gp.axes[2] || 0) > dead ? gp.axes[2] : 0;
      const ry = Math.abs(gp.axes[3] || 0) > dead ? gp.axes[3] : 0;
      const lx = Math.abs(gp.axes[0] || 0) > dead ? gp.axes[0] : 0;
      const ly = Math.abs(gp.axes[1] || 0) > dead ? gp.axes[1] : 0;
      const l2 = gp.buttons[6]?.value || 0;
      const r2 = gp.buttons[7]?.value || 0;

      if (rx !== 0 || ry !== 0 || lx !== 0 || ly !== 0 || l2 > 0.15 || r2 > 0.15) {
        if (!userInteractingRef.current) {
          userInteractingRef.current = true;
          if (onUserCameraMove) onUserCameraMove();
        }
        const ctrl = controlsRef.current;
        const offset = camera.position.clone().sub(ctrl.target);

        // Right stick: orbit horizontally & vertically
        if (rx !== 0 || ry !== 0) {
          const spherical = new THREE.Spherical().setFromVector3(offset);
          spherical.theta -= rx * dt * 1.9;
          spherical.phi = Math.max(0.25, Math.min(Math.PI / 2.05, spherical.phi + ry * dt * 1.4));
          offset.setFromSpherical(spherical);
        }

        // L2 / R2 triggers: smooth zoom out / zoom in
        if (l2 > 0.15 || r2 > 0.15) {
          const dist = offset.length();
          const newDist = Math.max(5, Math.min(46, dist + (l2 - r2) * dt * 14));
          offset.setLength(newDist);
        }

        // Left stick: pan target across the mountain
        if (lx !== 0 || ly !== 0) {
          const panSpeed = dt * 8.5;
          ctrl.target.x = Math.max(-10, Math.min(10, ctrl.target.x + lx * panSpeed));
          ctrl.target.y = Math.max(0.5, Math.min(11, ctrl.target.y - ly * panSpeed));
        }

        camera.position.copy(ctrl.target).add(offset);
        ctrl.update();
        return;
      }
    }

    // During DICE_ROLLING and MOVING, always follow the active player smoothly!
    const forceFollow = roomState?.phase === 'DICE_ROLLING' || roomState?.phase === 'MOVING';
    if (!forceFollow && (userInteractingRef.current || cameraMode === 'free')) return;

    const t = clock.getElapsedTime();

    if (!forceFollow && (cameraMode === 'overview' || !roomState || roomState.phase === 'LOBBY')) {
      const desiredTarget = new THREE.Vector3(0.0, 4.6, -0.5);
      const swayX = roomState?.phase === 'LOBBY' || !roomState ? Math.sin(t * 0.22) * 3.2 : 0;
      const desiredPos = new THREE.Vector3(swayX, 12.8, 22.5);
      targetVec.current.lerp(desiredTarget, dt * 2.6);
      camPosVec.current.lerp(desiredPos, dt * 2.2);
    } else if (roomState.phase === 'VICTORY') {
      const summit = BOARD_TILES[BOARD_TILES.length - 1].pos;
      const desiredTarget = new THREE.Vector3(summit[0], summit[1] + 0.8, summit[2]);
      const desiredPos = new THREE.Vector3(
        summit[0] + Math.sin(t * 0.65) * 5.2,
        summit[1] + 2.6,
        summit[2] + Math.cos(t * 0.65) * 5.2
      );
      targetVec.current.lerp(desiredTarget, dt * 3);
      camPosVec.current.lerp(desiredPos, dt * 2.5);
    } else if (roomState.phase === 'TURN_COOLDOWN') {
      const leader = [...roomState.players].sort((a, b) => b.tileIndex - a.tileIndex)[0];
      const leadTile = BOARD_TILES[leader?.tileIndex ?? 0] || BOARD_TILES[0];
      const [lx, ly, lz] = leadTile.pos;
      const desiredTarget = new THREE.Vector3(lx * 0.5, ly * 0.8 + 1.2, lz * 0.6);
      const desiredPos = new THREE.Vector3(lx * 0.4 + Math.sin(t * 0.4) * 2.5, ly + 8.5, lz + 15.5);
      targetVec.current.lerp(desiredTarget, dt * 2.4);
      camPosVec.current.lerp(desiredPos, dt * 2.0);
    } else {
      // Track the active pawn's LIVE 3D hopping position!
      const activePlayer = roomState.players[roomState.currentPlayerIndex];
      const livePos = activePlayer && pawnPositionsRef.current[activePlayer.id];
      const idx = activePlayer?.tileIndex ?? 0;
      const tile = BOARD_TILES[idx] || BOARD_TILES[0];
      const nextTile = BOARD_TILES[Math.min(BOARD_TILES.length - 1, idx + 1)] || tile;

      const tx = livePos ? livePos.x : tile.pos[0];
      const ty = livePos ? livePos.y : tile.pos[1];
      const tz = livePos ? livePos.z : tile.pos[2];

      // Elevated 3/4 SIDE-ANGLE tracking camera — never dead-on front, always clears trees!
      const forward = new THREE.Vector3(nextTile.pos[0] - tile.pos[0], 0, nextTile.pos[2] - tile.pos[2]);
      if (forward.lengthSq() < 0.01) forward.set(0, 0, -1);
      else forward.normalize();

      // Side perpendicular vector (always biased slightly toward +Z so we don't clip behind the mountain)
      const side = new THREE.Vector3(-forward.z, 0, forward.x);
      if (side.z < 0) side.negate();

      const viewOffsetDir = side
        .clone()
        .multiplyScalar(0.72)
        .add(forward.clone().multiplyScalar(-0.35))
        .add(new THREE.Vector3(0, 0, 0.55))
        .normalize();

      // Direct face view on TURN_READY; elevated 3/4 side-angle while MOVING so trees never block!
      const isTurnReady = roomState.phase === 'TURN_READY';
      const dist = isTurnReady ? 4.6 : roomState.phase === 'DICE_ROLLING' ? 6.0 : 6.8;
      const height = isTurnReady ? 2.8 : roomState.phase === 'DICE_ROLLING' ? 4.2 : 4.8;

      const desiredTarget = new THREE.Vector3(tx, ty + 0.5, tz);
      const desiredPos = new THREE.Vector3(
        tx + viewOffsetDir.x * dist,
        ty + height,
        tz + viewOffsetDir.z * dist
      );
      targetVec.current.lerp(desiredTarget, dt * 5.0);
      camPosVec.current.lerp(desiredPos, dt * 3.8);
    }

    if (controlsRef.current) {
      controlsRef.current.target.copy(targetVec.current);
      camera.position.lerp(camPosVec.current, dt * 4.0);
      controlsRef.current.update();
    }
  });

  return null;
}

export default function MountainScene({ roomState, cameraMode = 'follow', onUserCameraMove }) {
  const controlsRef = useRef();
  const userInteractingRef = useRef(false);
  const pawnPositionsRef = useRef({});
  const [mapLoaded, setMapLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);

  // Re-engage follow camera automatically whenever a roll or move begins!
  useEffect(() => {
    if (
      cameraMode === 'follow' ||
      cameraMode === 'overview' ||
      roomState?.phase === 'DICE_ROLLING' ||
      roomState?.phase === 'MOVING' ||
      roomState?.phase === 'TURN_READY'
    ) {
      userInteractingRef.current = false;
    }
  }, [cameraMode, roomState?.phase, roomState?.currentPlayerIndex]);

  const players = roomState?.players || [];
  const activePlayer = players[roomState?.currentPlayerIndex ?? 0];
  const activeTileIndex = roomState?.phase === 'LOBBY' ? -1 : activePlayer?.tileIndex ?? 0;

  const slotOffsets = useMemo(() => {
    const groups = new Map();
    players.forEach((p) => {
      const list = groups.get(p.tileIndex) || [];
      list.push(p.id);
      groups.set(p.tileIndex, list);
    });
    const map = {};
    for (const [tileIdx, ids] of groups.entries()) {
      if (ids.length === 1) {
        map[ids[0]] = [0, 0];
      } else {
        const tileRadius = BOARD_TILES[tileIdx]?.radius || 0.24;
        const spread = tileIdx === 0 ? 0.34 : Math.max(0.18, tileRadius * 0.75);
        ids.forEach((id, idx) => {
          const angle = (idx / ids.length) * Math.PI * 2;
          map[id] = [Math.cos(angle) * spread, Math.sin(angle) * spread];
        });
      }
    }
    return map;
  }, [players]);

  const diceAnchor = useMemo(() => {
    const tile = BOARD_TILES[activePlayer?.tileIndex ?? 0] || BOARD_TILES[0];
    return tile.pos;
  }, [activePlayer?.tileIndex]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 15.2, 30.5], fov: 44, near: 0.1, far: 220 }}
      >
        <fog attach="fog" args={['#fce8cf', 42, 105]} />
        <ambientLight intensity={0.76} color="#fff7ed" />
        <hemisphereLight args={['#fffbeb', '#7ba7d4', 0.65]} />
        <directionalLight
          castShadow
          position={[18, 30, 22]}
          intensity={1.35}
          color="#fff4d6"
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={24}
          shadow-camera-bottom={-12}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-16, 14, -14]} intensity={0.48} color="#bae6fd" />

        <MountainEnvironment
          onLoadProgress={setLoadProgress}
          onLoaded={() => setMapLoaded(true)}
        />
        <BoardTiles activeTileIndex={activeTileIndex} mode={roomState?.mode || 'mix'} />

        {players.map((p) => (
          <PlayerPawn
            key={p.id}
            player={p}
            moveTrace={roomState?.moveTrace}
            slotOffset={slotOffsets[p.id] || [0, 0]}
            isCurrentTurn={roomState?.phase !== 'LOBBY' && activePlayer?.id === p.id}
            isWinner={roomState?.winnerId === p.id}
            pawnPositionsRef={pawnPositionsRef}
            hideNameplate={roomState?.phase === 'DICE_ROLLING'}
          />
        ))}

        {roomState?.phase === 'DICE_ROLLING' && roomState?.diceRoll && (
          <Dice3D diceRoll={roomState.diceRoll} />
        )}

        <OrbitControls
          ref={controlsRef}
          enablePan
          enableZoom
          enableDamping
          dampingFactor={0.08}
          maxPolarAngle={Math.PI / 2.02}
          minDistance={5}
          maxDistance={46}
          onStart={() => {
            userInteractingRef.current = true;
            if (onUserCameraMove) onUserCameraMove();
          }}
        />
        <CameraDirector
          roomState={roomState}
          controlsRef={controlsRef}
          cameraMode={cameraMode}
          userInteractingRef={userInteractingRef}
          pawnPositionsRef={pawnPositionsRef}
          onUserCameraMove={onUserCameraMove}
        />
      </Canvas>

      {/* Warm Ochre Kahoot-Lines + Logo Loading Overlay while the 3D mapa.glb loads */}
      {!mapLoaded && (
        <PartyLinesBackdrop style={{ zIndex: 60 }}>
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 22,
              padding: 24,
            }}
          >
            <img
              src="/logo.png"
              alt="Logo del juego"
              style={{
                width: 'min(400px, 78vw)',
                maxHeight: '48vh',
                objectFit: 'contain',
                filter: 'drop-shadow(0 14px 30px rgba(15, 23, 42, 0.4))',
              }}
            />
            <div style={{ width: 'min(340px, 76vw)' }}>
              <div
                style={{
                  width: '100%',
                  height: 14,
                  borderRadius: 999,
                  background: 'rgba(15, 23, 42, 0.35)',
                  overflow: 'hidden',
                  border: '2px solid rgba(255,255,255,0.65)',
                }}
              >
                <div
                  style={{
                    width: `${Math.max(8, loadProgress)}%`,
                    height: '100%',
                    background: '#fde047',
                    borderRadius: 999,
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>
              <div
                className="font-display"
                style={{
                  textAlign: 'center',
                  color: '#ffffff',
                  fontSize: 18,
                  marginTop: 10,
                  textShadow: '0 2px 6px rgba(15,23,42,0.55)',
                }}
              >
                Cargando isla 3D... {loadProgress}%
              </div>
            </div>
          </div>
        </PartyLinesBackdrop>
      )}
    </div>
  );
}
