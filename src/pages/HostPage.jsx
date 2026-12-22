import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import {
  Play,
  Bot,
  Flame,
  Sparkles,
  Trophy,
  Dices,
  RotateCcw,
  Home,
  X,
  Wifi,
} from 'lucide-react';
import { getSocket } from '../utils/socket.js';
import { sfx } from '../utils/sounds.js';
import { TOTAL_TILES } from '../../shared/boardData.js';
import MountainScene from '../scene/MountainScene.jsx';
import AvatarCircle from '../components/AvatarCircle.jsx';
import MinigameOverlay from '../components/MinigameOverlay.jsx';

export default function HostPage({ onBackHome }) {
  const [roomState, setRoomState] = useState(null);
  const [lanIp, setLanIp] = useState(null);
  const [reactions, setReactions] = useState([]);
  const [cameraMode, setCameraMode] = useState('follow'); // 'follow' | 'overview' | 'free'
  const [cooldownSec, setCooldownSec] = useState(0);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [hostDisconnected, setHostDisconnected] = useState(false);
  const prevPhaseRef = useRef(null);
  const prevPlayersCountRef = useRef(0);
  const roomCodeRef = useRef(null);

  // PlayStation / Smart TV D-Pad + Keyboard Navigation for Host TV Screen
  useEffect(() => {
    const getFocusable = () =>
      Array.from(document.querySelectorAll('button:not(:disabled)')).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });

    const moveFocus = (delta) => {
      const list = getFocusable();
      if (list.length === 0) return;
      const idx = list.indexOf(document.activeElement);
      const next = idx === -1 ? 0 : (idx + delta + list.length) % list.length;
      list[next]?.focus();
    };

    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        moveFocus(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        moveFocus(-1);
      } else if (e.key === 'm' || e.key === 'M') {
        setCameraMode((prev) => (prev === 'overview' ? 'follow' : 'overview'));
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const onGpConnect = () => setGamepadConnected(true);
    const onGpDisconnect = () => setGamepadConnected(false);
    window.addEventListener('gamepadconnected', onGpConnect);
    window.addEventListener('gamepaddisconnected', onGpDisconnect);

    let rafId = 0;
    let lastActionAt = 0;
    const pollGamepad = (now) => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = pads && Array.from(pads).find((p) => p && p.connected);
      if (gp) {
        if (!gamepadConnected) setGamepadConnected(true);
        if (now - lastActionAt > 210) {
          const dpadUp = gp.buttons[12]?.pressed;
          const dpadDown = gp.buttons[13]?.pressed;
          const dpadLeft = gp.buttons[14]?.pressed;
          const dpadRight = gp.buttons[15]?.pressed;
          const btnX = gp.buttons[0]?.pressed;
          const btnTriangle = gp.buttons[3]?.pressed;
          const btnL1 = gp.buttons[4]?.pressed;
          const btnR1 = gp.buttons[5]?.pressed;

          if (dpadRight || dpadDown) {
            moveFocus(1);
            lastActionAt = now;
          } else if (dpadLeft || dpadUp) {
            moveFocus(-1);
            lastActionAt = now;
          } else if (btnX) {
            const activeEl = document.activeElement;
            if (activeEl && activeEl.tagName === 'BUTTON' && !activeEl.disabled) {
              activeEl.click();
            } else {
              moveFocus(1);
            }
            lastActionAt = now + 120;
          } else if (btnTriangle || btnL1 || btnR1) {
            setCameraMode((prev) => (prev === 'overview' ? 'follow' : 'overview'));
            lastActionAt = now + 150;
          }
        }
      }
      rafId = requestAnimationFrame(pollGamepad);
    };
    rafId = requestAnimationFrame(pollGamepad);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('gamepadconnected', onGpConnect);
      window.removeEventListener('gamepaddisconnected', onGpDisconnect);
      cancelAnimationFrame(rafId);
    };
  }, [gamepadConnected]);

  useEffect(() => {
    fetch('/api/network-info')
      .then((r) => r.json())
      .then((data) => {
        if (data?.lanIp) setLanIp(data.lanIp);
      })
      .catch(() => {});

    const socket = getSocket();

    const saveRoom = (nextState) => {
      setRoomState(nextState);
      if (nextState?.code) {
        roomCodeRef.current = nextState.code;
        try {
          sessionStorage.setItem('cumbre_host_code', nextState.code);
        } catch {
          // ignore
        }
      }
    };

    const createFreshRoom = () => {
      socket.emit('host:create-room', null, (res) => {
        if (res?.ok) {
          setHostDisconnected(false);
          saveRoom(res.state);
        }
      });
    };

    const reconnectOrCreate = (codeToTry) => {
      if (!codeToTry) {
        createFreshRoom();
        return;
      }
      socket.emit('host:reconnect-room', { code: codeToTry }, (res) => {
        if (res?.ok) {
          setHostDisconnected(false);
          saveRoom(res.state);
        } else {
          createFreshRoom();
        }
      });
    };

    const onRoomState = (nextState) => {
      setHostDisconnected(false);
      saveRoom(nextState);
    };

    const onReaction = (r) => {
      setReactions((prev) => [...prev.slice(-12), { ...r, left: 15 + Math.random() * 70 }]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((item) => item.id !== r.id));
      }, 2500);
    };

    const onConnect = () => {
      setHostDisconnected(false);
      if (roomCodeRef.current) {
        socket.emit('host:reconnect-room', { code: roomCodeRef.current }, (res) => {
          if (res?.ok) saveRoom(res.state);
        });
      }
    };

    const onDisconnect = () => {
      setHostDisconnected(true);
    };

    const wakeHost = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      if (!socket.connected) {
        socket.connect();
      } else if (roomCodeRef.current) {
        socket.emit('host:reconnect-room', { code: roomCodeRef.current }, (res) => {
          if (res?.ok) saveRoom(res.state);
        });
      }
    };

    socket.on('room:state', onRoomState);
    socket.on('room:reaction', onReaction);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    document.addEventListener('visibilitychange', wakeHost);
    window.addEventListener('focus', wakeHost);
    window.addEventListener('online', wakeHost);

    // Try recovering an existing room on TV reload; otherwise create a new room!
    let savedHostCode = null;
    try {
      savedHostCode = sessionStorage.getItem('cumbre_host_code');
    } catch {
      // ignore
    }
    reconnectOrCreate(savedHostCode);

    // Keepalive every 20s so Render proxy / TV browser never drops idle connections!
    const keepaliveId = setInterval(() => {
      if (socket.connected) {
        socket.emit('client:heartbeat');
      } else {
        socket.connect();
      }
      fetch('/api/ping').catch(() => {});
    }, 20000);

    // Keep TV screen awake
    let wakeLock = null;
    const reqWake = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // ignore
      }
    };
    reqWake();

    return () => {
      socket.off('room:state', onRoomState);
      socket.off('room:reaction', onReaction);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      document.removeEventListener('visibilitychange', wakeHost);
      window.removeEventListener('focus', wakeHost);
      window.removeEventListener('online', wakeHost);
      clearInterval(keepaliveId);
      wakeLock?.release?.().catch(() => {});
    };
  }, []);

  // Live countdown during the 5s map exploration cooldown
  useEffect(() => {
    if (roomState?.phase !== 'TURN_COOLDOWN' || !roomState?.cooldownEndsAt) {
      setCooldownSec(0);
      return;
    }
    const tick = () => {
      setCooldownSec(Math.max(0, Math.ceil((roomState.cooldownEndsAt - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [roomState?.phase, roomState?.cooldownEndsAt]);

  // Sound effects & Confetti on key phase transitions
  useEffect(() => {
    if (!roomState) return;
    if (roomState.players.length > prevPlayersCountRef.current) {
      sfx.join();
    }
    prevPlayersCountRef.current = roomState.players.length;

    if (roomState.phase !== prevPhaseRef.current) {
      if (roomState.phase === 'DICE_ROLLING' || roomState.phase === 'MOVING') {
        setCameraMode('follow');
      }
      if (roomState.phase === 'DICE_ROLLING') sfx.diceRoll();
      if (roomState.phase === 'MOVING') sfx.hop();
      if (roomState.phase === 'TILE_EVENT') {
        if (roomState.tileEvent?.type === 'retreat') sfx.trap();
        else if (roomState.tileEvent?.type === 'boost') sfx.boost();
      }
      if (roomState.phase === 'MINIGAME_VOTE') sfx.minigameStart();
      if (roomState.phase === 'VICTORY') {
        sfx.victory();
        confetti({ particleCount: 140, spread: 90, origin: { y: 0.55 } });
        setTimeout(() => confetti({ particleCount: 90, spread: 120, origin: { y: 0.4 } }), 700);
      }
      prevPhaseRef.current = roomState.phase;
    }
  }, [roomState]);

  const joinUrl = useMemo(() => {
    if (!roomState?.code) return '';
    const { protocol, hostname, port } = window.location;
    const effectiveHost =
      (hostname === 'localhost' || hostname === '127.0.0.1') && lanIp ? lanIp : hostname;
    const portSuffix = port ? `:${port}` : '';
    return `${protocol}//${effectiveHost}${portSuffix}/join/${roomState.code}`;
  }, [roomState?.code, lanIp]);

  const socket = getSocket();
  const activePlayer = roomState?.players?.[roomState.currentPlayerIndex];
  const sortedLeaderboard = useMemo(() => {
    if (!roomState?.players) return [];
    return [...roomState.players].sort((a, b) => b.tileIndex - a.tileIndex);
  }, [roomState?.players]);

  const handleStart = () => {
    if (!roomState?.code) return;
    socket.emit('host:start-game', { code: roomState.code });
  };

  const handleAddBot = () => {
    if (!roomState?.code) return;
    socket.emit('host:add-bot', { code: roomState.code });
  };

  const handleMode = (mode) => {
    if (!roomState?.code) return;
    socket.emit('host:set-mode', { code: roomState.code, mode });
  };

  const handleDiceMode = (diceMode) => {
    if (!roomState?.code) return;
    socket.emit('host:set-dice-mode', { code: roomState.code, diceMode });
  };

  const handleRemovePlayer = (playerId) => {
    if (!roomState?.code) return;
    socket.emit('host:remove-player', { code: roomState.code, playerId });
  };

  const handleForceRoll = () => {
    if (!roomState?.code) return;
    socket.emit('host:force-roll', { code: roomState.code });
  };

  const handleContinueReveal = () => {
    if (!roomState?.code) return;
    socket.emit('host:continue-reveal', { code: roomState.code });
  };

  const handleSkipCooldown = () => {
    if (!roomState?.code) return;
    setCameraMode('follow');
    socket.emit('host:skip-cooldown', { code: roomState.code });
  };

  const handleExitHome = () => {
    try {
      sessionStorage.removeItem('cumbre_host_code');
    } catch {
      // ignore
    }
    onBackHome();
  };

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      {hostDisconnected && (
        <div
          className="font-display"
          style={{
            position: 'absolute',
            top: 14,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 80,
            background: '#f59e0b',
            color: '#0f172a',
            padding: '8px 20px',
            borderRadius: 999,
            fontSize: 15,
            fontWeight: 700,
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
          }}
        >
          Reconectando servidor...
        </div>
      )}
      {/* Fullscreen 3D Mountain Board */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <MountainScene
          roomState={roomState}
          cameraMode={cameraMode}
          onUserCameraMove={() => setCameraMode('free')}
        />
      </div>

      {/* Floating Reactions from Phones */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 30, overflow: 'hidden' }}>
        {reactions.map((r) => (
          <div
            key={r.id}
            className="reaction-bubble"
            style={{
              position: 'absolute',
              bottom: 60,
              left: `${r.left}%`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 44 }}>{r.emoji}</span>
            <span
              className="font-display"
              style={{
                background: r.color || '#0f172a',
                color: '#fff',
                fontSize: 12,
                padding: '2px 8px',
                borderRadius: 999,
                fontWeight: 700,
              }}
            >
              {r.playerName}
            </span>
          </div>
        ))}
      </div>

      {/* LOBBY OVERLAY */}
      {roomState?.phase === 'LOBBY' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 20,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '24px 32px',
            gap: 24,
          }}
        >
          {/* Left Panel: QR + Room Code */}
          <div
            className="glass-panel animate-pop"
            style={{
              pointerEvents: 'auto',
              width: 'min(390px, 44vw)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
            }}
          >
            <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <button
                className="party-btn btn-dark"
                style={{ padding: '7px 12px', fontSize: 13 }}
                onClick={handleExitHome}
              >
                <Home size={15} /> Inicio
              </button>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 12,
                  fontWeight: 800,
                  color: '#0369a1',
                  background: '#e0f2fe',
                  padding: '5px 10px',
                  borderRadius: 999,
                }}
              >
                <Wifi size={14} /> Wi-Fi Listo
              </span>
            </div>

            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: 13, fontWeight: 800, color: '#64748b', letterSpacing: '0.08em' }}>
                ESCANEA CON TU MÓVIL
              </p>
              <div
                className="font-display"
                style={{
                  fontSize: 52,
                  fontWeight: 700,
                  letterSpacing: '0.16em',
                  color: '#0f172a',
                  lineHeight: 1.05,
                  marginTop: 4,
                }}
              >
                {roomState.code}
              </div>
            </div>

            <div
              style={{
                background: '#ffffff',
                padding: 16,
                borderRadius: 22,
                boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
                border: '3px solid #f1f5f9',
              }}
            >
              <QRCodeSVG value={joinUrl} size={220} level="M" />
            </div>

            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: '#475569',
                background: '#f1f5f9',
                padding: '7px 12px',
                borderRadius: 10,
                wordBreak: 'break-all',
                textAlign: 'center',
                width: '100%',
              }}
            >
              {joinUrl}
            </div>

            {/* Mode Selector (Mix / Normal / Solo Spicy +18) */}
            <div style={{ width: '100%' }}>
              <p style={{ fontSize: 12, fontWeight: 800, color: '#64748b', marginBottom: 6 }}>
                MODO DE PREGUNTAS:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {[
                  { id: 'mix', label: 'Mix', icon: Dices, activeBg: '#f59e0b' },
                  { id: 'normal', label: 'Normal', icon: Sparkles, activeBg: '#0ea5e9' },
                  { id: 'spicy', label: 'Solo Spicy', icon: Flame, activeBg: '#e11d48' },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = roomState.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      className="party-btn"
                      onClick={() => handleMode(m.id)}
                      style={{
                        padding: '9px 6px',
                        fontSize: 13,
                        background: active ? m.activeBg : '#e2e8f0',
                        color: active ? '#fff' : '#334155',
                        boxShadow: active ? '0 4px 0 rgba(0,0,0,0.2)' : 'none',
                      }}
                    >
                      <Icon size={15} /> {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Joined Players & Start */}
          <div
            className="glass-panel animate-pop"
            style={{
              pointerEvents: 'auto',
              width: 'min(360px, 42vw)',
              maxHeight: '88vh',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ fontSize: 22 }}>Jugadores ({roomState.players.length}/8)</h2>
              <button
                className="party-btn btn-sky"
                style={{ padding: '7px 12px', fontSize: 13 }}
                onClick={handleAddBot}
                disabled={roomState.players.length >= 8}
              >
                <Bot size={15} /> + Bot
              </button>
            </div>

            <div
              style={{
                flex: 1,
                minHeight: 150,
                maxHeight: '44vh',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {roomState.players.length === 0 ? (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    color: '#64748b',
                    padding: '24px 12px',
                    border: '2px dashed #cbd5e1',
                    borderRadius: 18,
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  Escanea el QR con el móvil, hazte un selfie y aparecerás aquí en el mapa 3D.
                </div>
              ) : (
                roomState.players.map((p) => (
                  <div
                    key={p.id}
                    className="animate-pop"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: '#ffffff',
                      padding: '8px 12px',
                      borderRadius: 16,
                      border: `2px solid ${p.color}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <AvatarCircle player={p} size={42} borderWidth={3} />
                      <div>
                        <div className="font-display" style={{ fontSize: 16, fontWeight: 700 }}>
                          {p.name}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b', fontWeight: 700 }}>
                          {p.isBot ? 'Bot automático' : p.avatar ? 'Selfie listo' : 'Conectado'}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemovePlayer(p.id)}
                      style={{
                        border: 'none',
                        background: '#f1f5f9',
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      title="Expulsar"
                    >
                      <X size={15} color="#475569" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <button
              className="party-btn btn-emerald pulse-cta"
              style={{ width: '100%', padding: '16px 20px', fontSize: 20 }}
              disabled={roomState.players.length < 1}
              onClick={handleStart}
            >
              <Play size={22} /> ¡EMPEZAR CARRERA!
            </button>
          </div>
        </div>
      )}

      {/* IN-GAME HUD */}
      {roomState && roomState.phase !== 'LOBBY' && (
        <>
          {/* Top-Left: Active Turn Banner */}
          <div
            className="glass-panel"
            style={{
              position: 'absolute',
              top: 18,
              left: 20,
              zIndex: 20,
              padding: '12px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <AvatarCircle player={activePlayer} size={52} borderWidth={4} />
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#64748b', letterSpacing: '0.06em' }}>
                TURNO {roomState.turnNumber} · SALA {roomState.code}
              </div>
              <div className="font-display" style={{ fontSize: 22, fontWeight: 700, color: '#0f172a' }}>
                {activePlayer?.name}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#d97706' }}>
                {roomState.phase === 'TURN_COOLDOWN' && `Explora el mapa (${cooldownSec}s)...`}
                {roomState.phase === 'TURN_READY' && 'Tira el dado desde tu móvil'}
                {roomState.phase === 'DICE_ROLLING' && '¡Lanzando dado 3D...!'}
                {roomState.phase === 'MOVING' && '¡Avanzando por la montaña!'}
                {roomState.phase === 'TILE_EVENT' && (roomState.tileEvent?.title || '¡Evento!')}
                {roomState.phase === 'MINIGAME_VOTE' && '¡Minijuego en marcha!'}
              </div>
            </div>

            {roomState.phase === 'TURN_COOLDOWN' && (
              <button
                className="party-btn btn-emerald"
                style={{ padding: '9px 14px', fontSize: 13, marginLeft: 6 }}
                onClick={handleSkipCooldown}
              >
                Siguiente ({cooldownSec}s)
              </button>
            )}

            {roomState.phase === 'TURN_READY' && !activePlayer?.isBot && (
              <button
                className="party-btn btn-primary"
                style={{ padding: '10px 14px', fontSize: 14, marginLeft: 6 }}
                onClick={handleForceRoll}
                title="Tirar dado desde el Host"
              >
                <Dices size={18} /> Tirar
              </button>
            )}
          </div>

          {/* Top-Right: Compact Leaderboard */}
          <div
            className="glass-dark"
            style={{
              position: 'absolute',
              top: 18,
              right: 20,
              zIndex: 20,
              padding: '12px 14px',
              width: 220,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: '#cbd5e1', letterSpacing: '0.07em' }}>
              CLASIFICACIÓN (META {TOTAL_TILES})
            </div>
            {sortedLeaderboard.map((p, idx) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '4px 6px',
                  borderRadius: 10,
                  background: p.id === activePlayer?.id ? 'rgba(250, 204, 21, 0.2)' : 'transparent',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span className="font-display" style={{ fontSize: 14, color: '#facc15', width: 18 }}>
                    #{idx + 1}
                  </span>
                  <AvatarCircle player={p} size={28} borderWidth={2} />
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: 13,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {p.name}
                  </span>
                </div>
                <span
                  className="font-display"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: 11,
                    whiteSpace: 'nowrap',
                  }}
                >
                  C.{p.tileIndex + 1} · {p.points || 0}p
                </span>
              </div>
            ))}
          </div>

          {/* Dramatic Tile Event Banner */}
          {roomState.phase === 'TILE_EVENT' && roomState.tileEvent && (
            <div
              style={{
                position: 'absolute',
                bottom: 36,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 25,
                pointerEvents: 'none',
              }}
            >
              <div
                className="animate-pop"
                style={{
                  background:
                    roomState.tileEvent.type === 'retreat'
                      ? '#dc2626'
                      : roomState.tileEvent.type === 'boost'
                        ? '#eab308'
                        : roomState.tileEvent.type === 'chaos'
                          ? '#9333ea'
                          : '#0f172a',
                  color: '#ffffff',
                  padding: '16px 32px',
                  borderRadius: 24,
                  border: '4px solid #ffffff',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
                  textAlign: 'center',
                }}
              >
                <div className="font-display" style={{ fontSize: 28, fontWeight: 700 }}>
                  {roomState.tileEvent.title}
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, opacity: 0.95, marginTop: 4 }}>
                  {roomState.tileEvent.subtitle}
                </div>
              </div>
            </div>
          )}

          {/* Dice Value Big Callout */}
          {roomState.phase === 'DICE_ROLLING' && roomState.diceRoll && (
            <div
              style={{
                position: 'absolute',
                bottom: 34,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 25,
                pointerEvents: 'none',
              }}
            >
              <div
                className="glass-dark animate-pop font-display"
                style={{ padding: '12px 28px', fontSize: 22, fontWeight: 700 }}
              >
                {roomState.diceRoll.diceType === 'gold'
                  ? `✨ ¡DADO DORADO (4-6)! ${activePlayer?.name} lanza...`
                  : roomState.diceRoll.diceType === 'cursed'
                    ? `🟣 ¡DADO MALDITO (1-3)! ${activePlayer?.name} lanza...`
                    : roomState.diceRoll.values?.length === 2
                      ? `🎲🎲 ¡DOBLE DADO! ${roomState.diceRoll.values[0]} + ${roomState.diceRoll.values[1]} = ${roomState.diceRoll.total}`
                      : `🎲 ${activePlayer?.name} lanza el dado...`}
              </div>
            </div>
          )}

          {/* Bottom-Left Minigame Color Legend + PS/TV Controls Hint */}
          <div
            className="glass-dark"
            style={{
              position: 'absolute',
              bottom: 18,
              left: 20,
              zIndex: 22,
              padding: '7px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              fontSize: 12,
              fontWeight: 700,
              pointerEvents: 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#2563eb' }} />
                ¿Qué haría?
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#e11d48' }} />
                Spicy
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }} />
                Cultura
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#9333ea' }} />
                Mayoría
              </span>
            </div>
            {gamepadConnected && (
              <div style={{ fontSize: 11, color: '#fde047', opacity: 0.95 }}>
                Mando PS/TV: Cruceta = Botones · X = Pulsar · Sticks/L2/R2 = Mapa · Triángulo = Vista
              </div>
            )}
          </div>

          {/* Bottom-Right Free-Cam & Map Overview Controls */}
          <div
            className="glass-dark"
            style={{
              position: 'absolute',
              bottom: 18,
              right: 20,
              zIndex: 22,
              padding: '8px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <button
              className="party-btn"
              onClick={() => setCameraMode('overview')}
              style={{
                padding: '7px 12px',
                fontSize: 13,
                background: cameraMode === 'overview' ? '#f59e0b' : 'rgba(255,255,255,0.14)',
                color: '#fff',
              }}
            >
              🗺️ Mapa Completo
            </button>
            <button
              className="party-btn"
              onClick={() => setCameraMode('follow')}
              style={{
                padding: '7px 12px',
                fontSize: 13,
                background: cameraMode === 'follow' ? '#0ea5e9' : 'rgba(255,255,255,0.14)',
                color: '#fff',
              }}
            >
              🎯 Seguir Jugador
            </button>
          </div>

          {/* Minigame Overlay */}
          {(roomState.phase === 'MINIGAME_VOTE' || roomState.phase === 'MINIGAME_REVEAL') && (
            <MinigameOverlay roomState={roomState} onContinue={handleContinueReveal} />
          )}

          {/* Victory Podium Overlay */}
          {roomState.phase === 'VICTORY' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 45,
                background: 'rgba(15, 23, 42, 0.62)',
                backdropFilter: 'blur(6px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
              }}
            >
              <div
                className="glass-panel animate-pop"
                style={{
                  width: 'min(520px, 94vw)',
                  padding: '32px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 18,
                }}
              >
                <Trophy size={56} color="#f59e0b" />
                <AvatarCircle
                  player={roomState.players.find((p) => p.id === roomState.winnerId)}
                  size={104}
                  borderWidth={5}
                />
                <h1 style={{ fontSize: 36, color: '#0f172a' }}>
                  ¡{roomState.players.find((p) => p.id === roomState.winnerId)?.name} GANA!
                </h1>
                <p style={{ fontSize: 16, fontWeight: 700, color: '#475569' }}>
                  Ha coronado el Templo Dorado de la Cumbre.
                </p>
                <div style={{ display: 'flex', gap: 12, width: '100%', marginTop: 8 }}>
                  <button
                    className="party-btn btn-emerald"
                    style={{ flex: 1, padding: '14px 18px', fontSize: 18 }}
                    onClick={handleStart}
                  >
                    <RotateCcw size={20} /> Revancha
                  </button>
                  <button
                    className="party-btn btn-dark"
                    style={{ padding: '14px 18px', fontSize: 16 }}
                    onClick={onBackHome}
                  >
                    <Home size={18} /> Inicio
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
