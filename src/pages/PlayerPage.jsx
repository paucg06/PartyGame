import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Dices, CheckCircle2, ArrowLeft, Flame, Sparkles, Trophy, X, ShoppingBag } from 'lucide-react';
import { getSocket } from '../utils/socket.js';
import { cropImageFileToSquareDataUrl } from '../utils/imageCrop.js';
import { PLAYER_COLORS, SHOP_ITEMS, MINIGAME_META, TOTAL_TILES } from '../../shared/boardData.js';
import AvatarCircle from '../components/AvatarCircle.jsx';
import { sfx } from '../utils/sounds.js';

const KAHOOT_BTNS = [
  { label: 'A', bg: '#ef4444', shadow: '#b91c1c' },
  { label: 'B', bg: '#3b82f6', shadow: '#1d4ed8' },
  { label: 'C', bg: '#eab308', shadow: '#a16207' },
  { label: 'D', bg: '#22c55e', shadow: '#15803d' },
  { label: 'E', bg: '#a855f7', shadow: '#7e22ce' },
  { label: 'F', bg: '#f97316', shadow: '#c2410c' },
];

// Translucent Face Alignment Guide SVG (head oval + eye dots + mouth guide)
function FaceAlignmentOverlay({ strong = false }) {
  const strokeAlpha = strong ? 0.95 : 0.85;
  return (
    <svg
      viewBox="0 0 120 120"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    >
      <ellipse
        cx="60"
        cy="58"
        rx="36"
        ry="44"
        fill="none"
        stroke={`rgba(255,255,255,${strokeAlpha})`}
        strokeWidth={strong ? 3 : 2.2}
        strokeDasharray="6 4"
      />
      {/* Eye alignment markers */}
      <circle cx="45" cy="49" r={strong ? 4.5 : 3.5} fill={`rgba(255,255,255,${strokeAlpha})`} />
      <circle cx="75" cy="49" r={strong ? 4.5 : 3.5} fill={`rgba(255,255,255,${strokeAlpha})`} />
      <line
        x1="28"
        y1="49"
        x2="92"
        y2="49"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      {/* Mouth guide */}
      <path
        d="M 46 74 Q 60 85 74 74"
        fill="none"
        stroke={`rgba(255,255,255,${strokeAlpha})`}
        strokeWidth={strong ? 3 : 2.2}
        strokeLinecap="round"
      />
    </svg>
  );
}

// Live Front-Camera Viewfinder Modal with Face Guide WHILE taking the selfie!
function LiveCameraModal({ color, onCapture, onClose, onFallbackFile }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [camError, setCamError] = useState('');

  useEffect(() => {
    let active = true;
    async function startCam() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCamError('Tu navegador requiere HTTPS para cámara en vivo. Usa el botón de abajo para abrir la cámara del móvil.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 512 }, height: { ideal: 512 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        if (active) {
          setCamError('No se pudo abrir la cámara en directo (permiso o HTTP local). Puedes usar la cámara nativa del móvil.');
        }
      }
    }
    startCam();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const minSide = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - minSide) / 2;
    const sy = (video.videoHeight - minSide) / 2;
    // Mirror horizontally to match front-camera preview
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, size, size);
    onCapture(canvas.toDataURL('image/jpeg', 0.85));
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(15, 23, 42, 0.94)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        gap: 18,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: 'min(360px, 92vw)' }}>
        <span className="font-display" style={{ color: '#fff', fontSize: 20, fontWeight: 700 }}>
          Encuadra tus ojos y boca
        </span>
        <button
          type="button"
          className="party-btn btn-dark"
          style={{ padding: 8, borderRadius: '50%' }}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>

      {camError ? (
        <div
          className="glass-panel"
          style={{
            width: 'min(360px, 92vw)',
            padding: 20,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <p style={{ fontSize: 14, fontWeight: 700, color: '#334155' }}>{camError}</p>
          <button
            type="button"
            className="party-btn btn-sky"
            style={{ width: '100%', padding: '14px', fontSize: 16 }}
            onClick={onFallbackFile}
          >
            <Camera size={20} /> Abrir cámara del móvil
          </button>
        </div>
      ) : (
        <>
          <div
            style={{
              width: 'min(300px, 80vw)',
              height: 'min(300px, 80vw)',
              borderRadius: '50%',
              overflow: 'hidden',
              border: `5px solid ${color}`,
              position: 'relative',
              background: '#000',
              boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
            }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: 'scaleX(-1)',
              }}
            />
            <FaceAlignmentOverlay strong />
          </div>

          <button
            type="button"
            className="party-btn btn-emerald"
            style={{ width: 'min(300px, 80vw)', padding: '16px', fontSize: 20 }}
            onClick={handleSnap}
          >
            <Camera size={24} /> ¡HACER FOTO!
          </button>
        </>
      )}
    </div>
  );
}

export default function PlayerPage({ initialCode = '', onBackHome }) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [name, setName] = useState('');
  const [color, setColor] = useState(PLAYER_COLORS[0].hex);
  const [takenColors, setTakenColors] = useState([]);
  const [avatar, setAvatar] = useState(null);
  const [showLiveCam, setShowLiveCam] = useState(false);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  const [player, setPlayer] = useState(null);
  const [roomState, setRoomState] = useState(null);
  const [myVote, setMyVote] = useState(null);
  const [showShop, setShowShop] = useState(false);
  const [selectedShopItem, setSelectedShopItem] = useState(null);
  const [shopNotice, setShopNotice] = useState('');
  const [isDisconnected, setIsDisconnected] = useState(false);
  const fileInputRef = useRef(null);
  const activeSessionRef = useRef(null);

  // Sync activeSessionRef whenever player & roomState are active
  useEffect(() => {
    if (player && roomState?.code) {
      const sess = {
        code: roomState.code,
        playerId: player.id,
        name: player.name,
        color: player.color,
      };
      activeSessionRef.current = sess;
      try {
        localStorage.setItem('cumbre_player_session', JSON.stringify(sess));
      } catch {
        // ignore storage errors
      }
    }
  }, [player, roomState?.code]);

  // Bulletproof Socket Reconnect, Auto-Rejoin on Reload/App-Switch, Keepalive & Wake Lock!
  useEffect(() => {
    const socket = getSocket();

    const rejoinSession = (sess) => {
      if (!sess?.code || !sess?.playerId) return;
      socket.emit(
        'player:join',
        {
          code: sess.code,
          playerId: sess.playerId,
          name: sess.name,
          color: sess.color,
        },
        (res) => {
          if (res?.ok) {
            setIsDisconnected(false);
            setPlayer(res.player);
            setRoomState(res.state);
            setCode(res.state.code);
          } else if (res?.error && !activeSessionRef.current) {
            try {
              localStorage.removeItem('cumbre_player_session');
            } catch {
              // ignore
            }
          }
        }
      );
    };

    // 1. Auto-rejoin immediately if the player closed/reloaded the tab and came back!
    try {
      const raw = localStorage.getItem('cumbre_player_session');
      if (raw) {
        const saved = JSON.parse(raw);
        const initClean = initialCode.trim().toUpperCase();
        if (saved?.code && saved?.playerId && (!initClean || initClean === saved.code)) {
          rejoinSession(saved);
        }
      }
    } catch {
      // ignore
    }

    const onRoomState = (next) => {
      setIsDisconnected(false);
      setRoomState(next);
    };
    const onTakenColors = ({ code: roomCode, takenColors: list }) => {
      if (roomCode === code.trim().toUpperCase()) {
        setTakenColors(list || []);
      }
    };
    const onConnect = () => {
      setIsDisconnected(false);
      if (activeSessionRef.current) {
        rejoinSession(activeSessionRef.current);
      }
    };
    const onDisconnect = () => {
      setIsDisconnected(true);
    };

    const wakeAndResync = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      if (!socket.connected) {
        socket.connect();
      } else if (activeSessionRef.current) {
        rejoinSession(activeSessionRef.current);
      }
    };

    socket.on('room:state', onRoomState);
    socket.on('room:taken-colors', onTakenColors);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    document.addEventListener('visibilitychange', wakeAndResync);
    window.addEventListener('focus', wakeAndResync);
    window.addEventListener('pageshow', wakeAndResync);
    window.addEventListener('online', wakeAndResync);

    // 2. Keepalive heartbeat every 20s so Render proxy / routers never drop idle players!
    const keepaliveId = setInterval(() => {
      if (socket.connected) {
        socket.emit('client:heartbeat');
      } else if (activeSessionRef.current) {
        socket.connect();
      }
      if (activeSessionRef.current) {
        fetch('/api/ping').catch(() => {});
      }
    }, 20000);

    // 3. Keep mobile screen awake while playing (Wake Lock API)
    let wakeLock = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // ignore if unsupported
      }
    };
    requestWakeLock();
    const onVisWake = () => {
      if (document.visibilityState === 'visible') requestWakeLock();
    };
    document.addEventListener('visibilitychange', onVisWake);

    return () => {
      socket.off('room:state', onRoomState);
      socket.off('room:taken-colors', onTakenColors);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      document.removeEventListener('visibilitychange', wakeAndResync);
      document.removeEventListener('visibilitychange', onVisWake);
      window.removeEventListener('focus', wakeAndResync);
      window.removeEventListener('pageshow', wakeAndResync);
      window.removeEventListener('online', wakeAndResync);
      clearInterval(keepaliveId);
      wakeLock?.release?.().catch(() => {});
    };
  }, [code, initialCode]);

  // Peek room taken colors as soon as a 4-char code is entered (or via QR!)
  useEffect(() => {
    const clean = code.trim().toUpperCase();
    if (clean.length < 4 || player) return;
    getSocket().emit('room:peek', { code: clean }, (res) => {
      if (res?.ok) setTakenColors(res.takenColors || []);
      else setTakenColors([]);
    });
  }, [code, player]);

  // Auto-switch to first free color if current color gets taken!
  useEffect(() => {
    if (takenColors.includes(color)) {
      const free = PLAYER_COLORS.find((c) => !takenColors.includes(c.hex));
      if (free) setColor(free.hex);
    }
  }, [takenColors, color]);

  useEffect(() => {
    if (roomState?.phase === 'MINIGAME_VOTE') setMyVote(null);
  }, [roomState?.minigame?.id, roomState?.phase]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageFileToSquareDataUrl(file, 256);
      setAvatar(cropped);
    } catch {
      setError('No se pudo procesar la foto. Intenta con otra.');
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    setError('');
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length < 4) {
      setError('Introduce el código de 4 caracteres de la pantalla.');
      return;
    }
    if (!name.trim()) {
      setError('Escribe tu nombre para entrar.');
      return;
    }
    if (takenColors.includes(color)) {
      setError('Ese color ya está cogido. Elige otro color disponible.');
      return;
    }

    setJoining(true);
    const socket = getSocket();
    const savedId =
      localStorage.getItem(`cumbre_pid_${cleanCode}`) ||
      sessionStorage.getItem(`cumbre_pid_${cleanCode}`) ||
      undefined;

    socket.emit(
      'player:join',
      {
        code: cleanCode,
        playerId: savedId,
        name: name.trim(),
        color,
        avatar,
      },
      (res) => {
        setJoining(false);
        if (res?.error) {
          setError(res.error);
          return;
        }
        if (res?.ok) {
          localStorage.setItem(`cumbre_pid_${cleanCode}`, res.player.id);
          sessionStorage.setItem(`cumbre_pid_${cleanCode}`, res.player.id);
          setPlayer(res.player);
          setRoomState(res.state);
        }
      }
    );
  };

  const me = useMemo(() => {
    if (!player || !roomState) return player;
    return roomState.players.find((p) => p.id === player.id) || player;
  }, [player, roomState]);

  const activePlayer = roomState?.players?.[roomState.currentPlayerIndex];
  const isMyTurn = Boolean(me && activePlayer && me.id === activePlayer.id);

  const [mgSecondsLeft, setMgSecondsLeft] = useState(25);
  const [revealSecondsLeft, setRevealSecondsLeft] = useState(8);
  const lastBeepSecRef = useRef(-1);

  useEffect(() => {
    if (roomState?.phase !== 'MINIGAME_REVEAL' || !roomState?.minigame?.revealEndsAt) return;
    const endsAt = roomState.minigame.revealEndsAt;
    const tick = () => {
      setRevealSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [roomState?.phase, roomState?.minigame?.revealEndsAt]);

  useEffect(() => {
    if (isMyTurn && roomState?.phase === 'TURN_READY' && navigator.vibrate) {
      navigator.vibrate([120, 60, 120]);
    }
  }, [isMyTurn, roomState?.phase]);

  // Live mobile countdown timer + pip-pip-pip audio beep during minigames!
  useEffect(() => {
    if (roomState?.phase !== 'MINIGAME_VOTE' || !roomState?.minigame?.endsAt) {
      lastBeepSecRef.current = -1;
      return;
    }
    const endsAt = roomState.minigame.endsAt;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setMgSecondsLeft(rem);
      if (rem !== lastBeepSecRef.current) {
        lastBeepSecRef.current = rem;
        if (myVote === null) {
          if (rem > 0) {
            sfx.countdownBeep(rem <= 5);
            if (rem <= 5 && navigator.vibrate) navigator.vibrate(35);
          } else {
            sfx.timeUp();
          }
        }
      }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [roomState?.phase, roomState?.minigame?.id, roomState?.minigame?.endsAt, myVote]);

  const handleRoll = () => {
    if (!roomState || !me) return;
    if (navigator.vibrate) navigator.vibrate(80);
    getSocket().emit('player:roll', { code: roomState.code, playerId: me.id });
  };

  const handleVote = (idx) => {
    if (!roomState || !me || myVote !== null) return;
    setMyVote(idx);
    if (navigator.vibrate) navigator.vibrate(50);
    getSocket().emit('player:vote', {
      code: roomState.code,
      playerId: me.id,
      optionIndex: idx,
    });
  };

  const sendReaction = (emoji) => {
    if (!roomState || !me) return;
    getSocket().emit('player:reaction', {
      code: roomState.code,
      playerId: me.id,
      playerName: me.name,
      color: me.color,
      emoji,
    });
  };

  const handleBuyItem = (item, targetPlayerId = null) => {
    if (!roomState || !me) return;
    getSocket().emit(
      'player:buy-item',
      { code: roomState.code, buyerId: me.id, itemId: item.id, targetPlayerId },
      (res) => {
        if (res?.error) {
          setShopNotice(res.error);
        } else if (res?.ok) {
          setShopNotice(res.message);
          setSelectedShopItem(null);
          if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
          setTimeout(() => {
            setShopNotice('');
            setShowShop(false);
          }, 1500);
        }
      }
    );
  };

  // JOIN FORM SCREEN
  if (!player || !roomState) {
    return (
      <div
        style={{
          width: '100%',
          height: '100dvh',
          overflowY: 'auto',
          background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
          padding: '16px 14px 32px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {showLiveCam && (
          <LiveCameraModal
            color={color}
            onCapture={(dataUrl) => {
              setAvatar(dataUrl);
              setShowLiveCam(false);
            }}
            onClose={() => setShowLiveCam(false)}
            onFallbackFile={() => {
              setShowLiveCam(false);
              fileInputRef.current?.click();
            }}
          />
        )}

        <div style={{ width: 'min(440px, 100%)', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <button
            className="party-btn btn-dark"
            style={{ alignSelf: 'flex-start', padding: '8px 14px', fontSize: 14 }}
            onClick={onBackHome}
          >
            <ArrowLeft size={16} /> Volver
          </button>

          <form
            onSubmit={handleJoin}
            className="glass-panel animate-pop"
            style={{
              padding: '22px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ fontSize: 26, color: '#0f172a' }}>Únete a la Cumbre</h1>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#64748b', marginTop: 3 }}>
                Hazte un selfie centrando ojos y boca en la guía
              </p>
            </div>

            {/* Selfie Preview (cute light-tinted smiling face by default) + Single "Hacer Selfie" Button */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handlePhotoChange}
                style={{ display: 'none' }}
              />
              <div
                style={{
                  width: 124,
                  height: 124,
                  borderRadius: '50%',
                  border: `4px solid ${color}`,
                  background: `color-mix(in srgb, ${color} 22%, #ffffff)`,
                  overflow: 'hidden',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 10px 24px rgba(15,23,42,0.16)',
                }}
              >
                {avatar ? (
                  <img
                    src={avatar}
                    alt="Tu selfie"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%' }}>
                    <circle cx="34" cy="68" r="10" fill={color} opacity="0.28" />
                    <circle cx="86" cy="68" r="10" fill={color} opacity="0.28" />
                    <circle cx="44" cy="52" r="7" fill="#1e293b" />
                    <circle cx="76" cy="52" r="7" fill="#1e293b" />
                    <circle cx="46" cy="49" r="2.5" fill="#ffffff" />
                    <circle cx="78" cy="49" r="2.5" fill="#ffffff" />
                    <path
                      d="M 45 72 Q 60 85 75 72"
                      fill="none"
                      stroke="#1e293b"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
              <button
                type="button"
                className="party-btn btn-sky"
                onClick={() => setShowLiveCam(true)}
                style={{ padding: '10px 20px', fontSize: 15 }}
              >
                <Camera size={18} /> {avatar ? 'Repetir Selfie' : 'Hacer Selfie'}
              </button>
            </div>

            {/* Room Code & Name */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 4 }}>
                  CÓDIGO
                </label>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="A7K2"
                  className="font-display"
                  style={{
                    width: '100%',
                    padding: '11px 10px',
                    fontSize: 20,
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    textAlign: 'center',
                    borderRadius: 14,
                    border: '2px solid #cbd5e1',
                    outline: 'none',
                    textTransform: 'uppercase',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 4 }}>
                  TU NOMBRE
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 16))}
                  placeholder="Ej. Pepe"
                  style={{
                    width: '100%',
                    padding: '11px 12px',
                    fontSize: 17,
                    fontWeight: 800,
                    borderRadius: 14,
                    border: '2px solid #cbd5e1',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Unique Color Swatches (locks already taken colors in real time!) */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 8 }}>
                ELIGE TU COLOR (ÚNICO POR JUGADOR)
              </label>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                {PLAYER_COLORS.map((c) => {
                  const isTaken = takenColors.includes(c.hex);
                  const isSelected = color === c.hex && !isTaken;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={isTaken}
                      onClick={() => setColor(c.hex)}
                      title={isTaken ? `${c.name} (Ocupado)` : c.name}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        background: c.hex,
                        border: isSelected ? '4px solid #0f172a' : '2px solid #fff',
                        transform: isSelected ? 'scale(1.18)' : 'scale(1)',
                        opacity: isTaken ? 0.28 : 1,
                        cursor: isTaken ? 'not-allowed' : 'pointer',
                        boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#0f172a',
                        fontWeight: 900,
                        fontSize: 14,
                      }}
                    >
                      {isTaken ? '✕' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div
                style={{
                  background: '#fee2e2',
                  color: '#b91c1c',
                  padding: '10px 14px',
                  borderRadius: 12,
                  fontWeight: 800,
                  fontSize: 13,
                  textAlign: 'center',
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="party-btn btn-emerald"
              disabled={joining}
              style={{ width: '100%', padding: '15px', fontSize: 19 }}
            >
              {joining ? 'Entrando...' : '¡ENTRAR A LA PARTIDA!'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // CONNECTED CONTROLLER SCREEN
  const mg = roomState.minigame;
  const isSubject = mg && me && mg.subjectPlayerId === me.id;
  const isMajorityMode = mg && mg.type === 'majority';
  const isTriviaMode = mg && mg.type === 'trivia';
  const mgMeta = (mg && MINIGAME_META[mg.type]) || MINIGAME_META.what_would;
  const subjectPlayer = mg ? roomState.players.find((p) => p.id === mg.subjectPlayerId) : null;

  return (
    <div
      style={{
        width: '100%',
        height: '100dvh',
        background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
        color: '#ffffff',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 14,
        overflowY: 'auto',
      }}
    >
      {/* Reconnecting Banner if phone briefly lost signal */}
      {isDisconnected && (
        <div
          className="font-display"
          style={{
            background: '#f59e0b',
            color: '#0f172a',
            textAlign: 'center',
            padding: '7px 12px',
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          Reconectando con la partida...
        </div>
      )}

      {/* Top Player Identity Bar + Mobile-Only Tienda Button */}
      <div
        className="glass-dark"
        style={{
          padding: '10px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <AvatarCircle player={me} size={40} borderWidth={3} />
          <div style={{ minWidth: 0 }}>
            <div className="font-display" style={{ fontSize: 16, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {me.name}
            </div>
            <div style={{ fontSize: 11, color: '#fde047', fontWeight: 800 }}>
              Casilla {(me.tileIndex ?? 0) + 1}/{TOTAL_TILES} · {me.points || 0} pts
            </div>
          </div>
        </div>

        {roomState.phase !== 'LOBBY' && roomState.phase !== 'VICTORY' && (
          <button
            type="button"
            className="party-btn btn-primary"
            onClick={() => {
              setSelectedShopItem(null);
              setShopNotice('');
              setShowShop(true);
            }}
            style={{ padding: '8px 12px', fontSize: 13, borderRadius: 14, flexShrink: 0 }}
          >
            <ShoppingBag size={16} /> Tienda ({me.points || 0})
          </button>
        )}
      </div>

      {/* Mobile Sabotage Shop Modal */}
      {showShop && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 70,
            background: 'rgba(15, 23, 42, 0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="glass-panel animate-pop"
            style={{
              width: 'min(420px, 95vw)',
              maxHeight: '88dvh',
              overflowY: 'auto',
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              color: '#0f172a',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ fontSize: 22 }}>Tienda de Puteo</h2>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#d97706' }}>
                  Tus puntos: {me.points || 0} pts
                </div>
              </div>
              <button
                type="button"
                className="party-btn btn-dark"
                style={{ padding: 7, borderRadius: '50%' }}
                onClick={() => setShowShop(false)}
              >
                <X size={18} />
              </button>
            </div>

            {shopNotice && (
              <div
                style={{
                  background: '#dcfce7',
                  color: '#166534',
                  padding: '10px 12px',
                  borderRadius: 12,
                  fontWeight: 800,
                  fontSize: 13,
                  textAlign: 'center',
                }}
              >
                {shopNotice}
              </div>
            )}

            {selectedShopItem ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#334155' }}>
                  Elige a quién lanzarle <strong>{selectedShopItem.name}</strong> ({selectedShopItem.cost} pts):
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                  {roomState.players
                    .filter((p) => p.id !== me.id)
                    .map((target) => (
                      <button
                        key={target.id}
                        type="button"
                        className="party-btn"
                        onClick={() => handleBuyItem(selectedShopItem, target.id)}
                        style={{
                          flexDirection: 'column',
                          padding: 12,
                          background: '#f8fafc',
                          border: `3px solid ${target.color}`,
                          color: '#0f172a',
                        }}
                      >
                        <AvatarCircle player={target} size={56} borderWidth={3} />
                        <span style={{ fontSize: 15, marginTop: 4 }}>{target.name}</span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>Casilla {target.tileIndex + 1}</span>
                      </button>
                    ))}
                </div>
                <button
                  type="button"
                  className="party-btn btn-dark"
                  style={{ padding: 10, fontSize: 14 }}
                  onClick={() => setSelectedShopItem(null)}
                >
                  Volver a objetos
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {SHOP_ITEMS.map((item) => {
                  const canAfford = (me.points || 0) >= item.cost;
                  const needsOther = item.target === 'other';
                  const hasOthers = roomState.players.length > 1;
                  const disabled = !canAfford || (needsOther && !hasOthers);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={disabled}
                      className="party-btn"
                      onClick={() => {
                        if (needsOther) setSelectedShopItem(item);
                        else handleBuyItem(item);
                      }}
                      style={{
                        width: '100%',
                        justifyContent: 'space-between',
                        textAlign: 'left',
                        padding: '12px 14px',
                        background: canAfford ? (needsOther ? '#fee2e2' : '#fef3c7') : '#f1f5f9',
                        color: '#0f172a',
                        border: `2px solid ${canAfford ? (needsOther ? '#ef4444' : '#f59e0b') : '#cbd5e1'}`,
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>{item.name}</div>
                        <div style={{ fontSize: 11, fontFamily: 'Nunito, sans-serif', fontWeight: 700, color: '#475569' }}>
                          {item.desc}
                        </div>
                      </div>
                      <span
                        className="font-display"
                        style={{
                          background: canAfford ? '#0f172a' : '#94a3b8',
                          color: '#fff',
                          padding: '5px 10px',
                          borderRadius: 999,
                          fontSize: 13,
                        }}
                      >
                        {item.cost} pts
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Dynamic Controller Area */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          width: '100%',
        }}
      >
        {roomState.phase === 'LOBBY' && (
          <div className="animate-pop" style={{ textAlign: 'center', padding: 16 }}>
            <AvatarCircle player={me} size={110} borderWidth={5} />
            <h2 style={{ fontSize: 28, marginTop: 18 }}>¡Estás dentro!</h2>
            <p style={{ color: '#cbd5e1', fontWeight: 700, marginTop: 8 }}>
              Mírate en la pantalla principal. Esperando a que el Host empiece la carrera...
            </p>
          </div>
        )}

        {roomState.phase === 'TURN_READY' && isMyTurn && (
          <div className="animate-pop" style={{ textAlign: 'center', width: '100%' }}>
            <div
              className="font-display"
              style={{ fontSize: 24, color: '#fde047', marginBottom: 12 }}
            >
              {me.specialDice === 'gold'
                ? '✨ ¡TIENES DADO DORADO (4-6)!'
                : me.specialDice === 'cursed'
                  ? '🟣 ¡DADO MALDITO (1-3)!'
                  : roomState.diceMode === 'double' || me.specialDice === 'double'
                    ? '🎲🎲 ¡TIENES DOBLE DADO!'
                    : '¡ES TU TURNO!'}
            </div>
            {TOTAL_TILES - 1 - me.tileIndex > 0 && TOTAL_TILES - 1 - me.tileIndex <= 6 && (
              <div
                className="font-display"
                style={{
                  display: 'inline-block',
                  marginBottom: 16,
                  padding: '6px 16px',
                  borderRadius: 999,
                  background: '#fef3c7',
                  color: '#92400e',
                  fontSize: 15,
                  border: '2px solid #f59e0b',
                }}
              >
                ¡META A {TOTAL_TILES - 1 - me.tileIndex}! Saca un {TOTAL_TILES - 1 - me.tileIndex} EXACTO para ganar
              </div>
            )}
            <button
              className="party-btn btn-primary pulse-cta"
              onClick={handleRoll}
              style={{
                width: 'min(280px, 82vw)',
                height: 'min(280px, 82vw)',
                borderRadius: '50%',
                flexDirection: 'column',
                fontSize: 26,
                background:
                  me.specialDice === 'gold'
                    ? '#eab308'
                    : me.specialDice === 'cursed'
                      ? '#9333ea'
                      : roomState.diceMode === 'double' || me.specialDice === 'double'
                        ? '#f97316'
                        : '#f59e0b',
                boxShadow: '0 12px 0 rgba(0,0,0,0.35), 0 20px 50px rgba(245, 158, 11, 0.45)',
              }}
            >
              <Dices size={76} />
              {me.specialDice === 'gold'
                ? 'DADO DORADO'
                : me.specialDice === 'cursed'
                  ? 'DADO MALDITO'
                  : roomState.diceMode === 'double' || me.specialDice === 'double'
                    ? 'TIRAR 2 DADOS'
                    : 'TIRAR DADO'}
            </button>
          </div>
        )}

        {(roomState.phase === 'TURN_READY' && !isMyTurn) ||
        roomState.phase === 'TURN_COOLDOWN' ||
        roomState.phase === 'DICE_ROLLING' ||
        roomState.phase === 'MOVING' ||
        roomState.phase === 'TILE_EVENT' ? (
          <div className="animate-pop" style={{ textAlign: 'center', padding: 12 }}>
            <AvatarCircle player={activePlayer} size={84} borderWidth={4} />
            <h2 style={{ fontSize: 24, marginTop: 14 }}>
              {roomState.phase === 'TURN_COOLDOWN'
                ? `Preparando turno de ${activePlayer?.name}...`
                : roomState.phase === 'DICE_ROLLING'
                  ? `¡${activePlayer?.name} ha tirado el dado!`
                  : roomState.phase === 'MOVING'
                    ? `¡${activePlayer?.name} está subiendo!`
                    : roomState.phase === 'TILE_EVENT'
                      ? roomState.tileEvent?.title || '¡Evento en la montaña!'
                      : `Turno de ${activePlayer?.name}`}
            </h2>
            <p style={{ color: '#94a3b8', fontWeight: 700, marginTop: 6 }}>
              Mira la pantalla grande para ver el tablero 3D
            </p>
          </div>
        ) : null}

        {roomState.phase === 'MINIGAME_VOTE' && mg && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* BIG LIVE COUNTDOWN TIMER ON MOBILE */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
              }}
            >
              <div
                className="font-display"
                style={{
                  fontSize: 42,
                  lineHeight: 1,
                  padding: '8px 24px',
                  borderRadius: 999,
                  background: mgSecondsLeft <= 5 ? '#dc2626' : '#0f172a',
                  border: `3px solid ${mgSecondsLeft <= 5 ? '#fca5a5' : mgMeta.color}`,
                  color: mgSecondsLeft <= 5 ? '#ffffff' : '#fde047',
                  boxShadow:
                    mgSecondsLeft <= 5
                      ? '0 0 24px rgba(239,68,68,0.65)'
                      : '0 6px 18px rgba(0,0,0,0.35)',
                  transform: mgSecondsLeft <= 5 ? 'scale(1.06)' : 'scale(1)',
                  transition: 'all 0.15s ease',
                }}
              >
                {mgSecondsLeft}s
              </div>
            </div>

            <div
              style={{
                background: mgMeta.color,
                padding: '12px 14px',
                borderRadius: 16,
                textAlign: 'center',
                boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
              }}
            >
              <div
                className="font-display"
                style={{
                  fontSize: 15,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(15, 23, 42, 0.35)',
                  padding: '4px 12px',
                  borderRadius: 999,
                  marginBottom: 4,
                }}
              >
                {mg.type === 'spicy' ? <Flame size={15} /> : <Sparkles size={15} />}
                {isTriviaMode
                  ? 'CULTURA GENERAL · TODOS VOTAN'
                  : isMajorityMode
                    ? 'VOTO DE MAYORÍA · ELIGE CON EL GRUPO'
                    : isSubject
                      ? `PROTAGONISTA: ¡ELIGE LO QUE HARÍAS TÚ!`
                      : `ADIVINA SOBRE ${subjectPlayer?.name?.toUpperCase()}`}
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4, lineHeight: 1.3 }}>
                {mg.prompt}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>
                {isTriviaMode
                  ? 'Acierta lo más rápido posible para ganar más puntos'
                  : isMajorityMode
                    ? 'Si coincides con la opción más votada del grupo, ganas puntos'
                    : isSubject
                      ? 'Ganas x1.5 si aciertan algunos (ni todos ni ninguno)'
                      : `Adivina rápido qué va a votar ${subjectPlayer?.name}`}
              </div>
            </div>

            {myVote !== null || (me && mg.votedPlayerIds?.includes(me.id)) ? (
              <div
                className="animate-pop"
                style={{
                  padding: '32px 16px',
                  textAlign: 'center',
                  background: 'rgba(255,255,255,0.08)',
                  borderRadius: 20,
                }}
              >
                <CheckCircle2 size={56} color="#4ade80" style={{ margin: '0 auto' }} />
                <h3 style={{ fontSize: 22, marginTop: 12 }}>¡Respuesta enviada!</h3>
                <p style={{ color: '#cbd5e1', fontSize: 14, marginTop: 6, fontWeight: 700 }}>
                  Esperando al resto de jugadores...
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {mg.options.map((opt, idx) => {
                  const st = KAHOOT_BTNS[idx % KAHOOT_BTNS.length];
                  return (
                    <button
                      key={idx}
                      className="party-btn"
                      onClick={() => handleVote(idx)}
                      style={{
                        width: '100%',
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        padding: mg.options.length === 2 ? '22px 18px' : '14px 16px',
                        background: st.bg,
                        color: '#ffffff',
                        boxShadow: `0 5px 0 ${st.shadow}`,
                        fontSize: mg.options.length === 2 ? 20 : 16,
                      }}
                    >
                      <span
                        className="font-display"
                        style={{
                          background: 'rgba(0,0,0,0.22)',
                          width: 32,
                          height: 32,
                          minWidth: 32,
                          borderRadius: 10,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 16,
                        }}
                      >
                        {st.label}
                      </span>
                      <span className="font-display" style={{ fontWeight: 700 }}>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {roomState.phase === 'MINIGAME_REVEAL' && mg?.results && (
          <div className="animate-pop" style={{ textAlign: 'center', padding: 16 }}>
            <h2 style={{ fontSize: 28, color: '#fde047' }}>
              {mg.results.rewards?.[me.id]?.points
                ? `¡GANASTE +${mg.results.rewards[me.id].points} PTS!`
                : '¡Resultados en la TV!'}
            </h2>
            <p style={{ color: '#cbd5e1', fontWeight: 700, marginTop: 8 }}>
              {mg.results.summaryNote || 'Usa tus puntos en la Tienda arriba para putear rivales.'}
            </p>
            <div
              className="font-display"
              style={{
                display: 'inline-block',
                marginTop: 14,
                padding: '6px 16px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.7)',
                border: '2px solid #f59e0b',
                color: '#fde047',
                fontSize: 15,
              }}
            >
              Volviendo al tablero en {revealSecondsLeft}s...
            </div>
          </div>
        )}

        {roomState.phase === 'VICTORY' && (
          <div className="animate-pop" style={{ textAlign: 'center', padding: 16 }}>
            <Trophy size={64} color="#facc15" style={{ margin: '0 auto' }} />
            <h2 style={{ fontSize: 30, marginTop: 12 }}>
              {roomState.winnerId === me.id ? '¡HAS CONQUISTADO LA CUMBRE!' : '¡Fin de la partida!'}
            </h2>
          </div>
        )}
      </div>

      {/* Bottom Quick Reactions Bar (5 Reactions including Anime Blush!) */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, paddingTop: 6 }}>
        {['🔥', '😂', '😱', '👏', '😳'].map((em) => (
          <button
            key={em}
            className="party-btn"
            onClick={() => sendReaction(em)}
            style={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.12)',
              fontSize: 23,
            }}
          >
            {em}
          </button>
        ))}
      </div>
    </div>
  );
}
