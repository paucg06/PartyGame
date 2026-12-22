import React, { useEffect, useState } from 'react';
import { Flame, Sparkles, CheckCircle2, ArrowRight, Volume2, VolumeX, Users, Scale, MessageCircleQuestion } from 'lucide-react';
import AvatarCircle from './AvatarCircle.jsx';
import { speakSpanish, stopSpeaking } from '../utils/sounds.js';

const OPTION_STYLES = [
  { label: 'A', bg: '#ef4444', shadow: '#b91c1c' },
  { label: 'B', bg: '#3b82f6', shadow: '#1d4ed8' },
  { label: 'C', bg: '#eab308', shadow: '#a16207' },
  { label: 'D', bg: '#22c55e', shadow: '#15803d' },
  { label: 'E', bg: '#a855f7', shadow: '#7e22ce' },
  { label: 'F', bg: '#f97316', shadow: '#c2410c' },
];

const TYPE_META = {
  what_would: { title: '¿QUÉ HARÍA SI...?', color: '#2563eb', icon: Sparkles },
  spicy: { title: 'MODO SPICY +18', color: '#e11d48', icon: Flame },
  trivia: { title: 'INFO GENERAL', color: '#10b981', icon: MessageCircleQuestion },
  majority: { title: '¿QUÉ ELEGIRÍA LA MAYORÍA?', color: '#9333ea', icon: Users },
};

export default function MinigameOverlay({ roomState, onContinue }) {
  const mg = roomState?.minigame;
  const [secondsLeft, setSecondsLeft] = useState(25);
  const [revealSecondsLeft, setRevealSecondsLeft] = useState(8);
  const [voiceOn, setVoiceOn] = useState(true);

  useEffect(() => {
    if (!mg?.endsAt || roomState.phase !== 'MINIGAME_VOTE') return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((mg.endsAt - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [mg?.endsAt, roomState.phase]);

  useEffect(() => {
    if (!mg?.revealEndsAt || roomState.phase !== 'MINIGAME_REVEAL') return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((mg.revealEndsAt - Date.now()) / 1000));
      setRevealSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [mg?.revealEndsAt, roomState.phase]);

  useEffect(() => {
    if (roomState.phase === 'MINIGAME_VOTE' && mg?.prompt) {
      speakSpanish(mg.prompt, voiceOn);
    } else {
      stopSpeaking();
    }
    return () => stopSpeaking();
  }, [mg?.id, mg?.prompt, roomState.phase, voiceOn]);

  if (!mg) return null;

  const subject = roomState.players.find((p) => p.id === mg.subjectPlayerId);
  const isReveal = roomState.phase === 'MINIGAME_REVEAL';
  const results = mg.results;
  const votedSet = new Set(mg.votedPlayerIds || []);
  const tMeta = TYPE_META[mg.type] || TYPE_META.what_would;
  const TypeIcon = tMeta.icon;
  const isMajorityMode = mg.type === 'majority';
  const isQuizMode = mg.type === 'trivia';
  const winIdx = results?.winningOption ?? results?.subjectChoice ?? 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        background: 'rgba(15, 23, 42, 0.78)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        className="glass-panel animate-pop"
        style={{
          width: 'min(960px, 96vw)',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '28px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* Top Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              className="font-display"
              style={{
                background: tMeta.color || '#2563eb',
                color: '#fff',
                padding: '7px 16px',
                borderRadius: '999px',
                fontSize: 16,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              {mg.type === 'spicy' ? <Flame size={17} /> : <TypeIcon size={17} />}
              {isQuizMode
                ? 'CULTURA GENERAL (TODOS VOTAN)'
                : isMajorityMode
                  ? '¿QUÉ ELEGIRÍA LA MAYORÍA? (VOTO DE GRUPO)'
                  : mg.type === 'spicy'
                    ? `MODO SPICY: SOBRE ${subject?.name?.toUpperCase() || ''}`
                    : `ADIVINA SOBRE ${subject?.name?.toUpperCase() || ''}`}
            </span>

            <button
              className="party-btn"
              onClick={() => {
                const next = !voiceOn;
                setVoiceOn(next);
                if (!next) stopSpeaking();
                else if (mg.prompt) speakSpanish(mg.prompt, true);
              }}
              style={{
                padding: '6px 12px',
                fontSize: 13,
                background: voiceOn ? '#e0f2fe' : '#f1f5f9',
                color: voiceOn ? '#0369a1' : '#64748b',
              }}
            >
              {voiceOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              {voiceOn ? 'Voz ON' : 'Voz OFF'}
            </button>
          </div>

          {!isReveal ? (
            <div
              className="font-display"
              style={{
                background: secondsLeft <= 5 ? '#ef4444' : '#0f172a',
                color: '#fff',
                padding: '6px 18px',
                borderRadius: '999px',
                fontSize: 22,
                fontWeight: 700,
                minWidth: 74,
                textAlign: 'center',
              }}
            >
              {secondsLeft}s
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                className="font-display"
                style={{
                  background: '#0f172a',
                  color: '#fde047',
                  padding: '8px 16px',
                  borderRadius: '999px',
                  fontSize: 16,
                  fontWeight: 700,
                  border: '2px solid #f59e0b',
                }}
              >
                Volviendo al tablero en {revealSecondsLeft}s...
              </div>
              <button
                className="party-btn btn-emerald"
                style={{ padding: '10px 20px', fontSize: 16 }}
                onClick={onContinue}
              >
                Seguir ya <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Question Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            background: '#fffbeb',
            border: '3px solid #fde68a',
            borderRadius: 20,
            padding: '18px 22px',
          }}
        >
          {!isMajorityMode && !isQuizMode && <AvatarCircle player={subject} size={78} borderWidth={4} />}
          <div>
            <h2 style={{ fontSize: 'clamp(22px, 2.8vw, 34px)', lineHeight: 1.2, color: '#0f172a' }}>
              {mg.prompt}
            </h2>
            <p style={{ marginTop: 6, fontSize: 15, color: '#475569', fontWeight: 800 }}>
              {isReveal
                ? results?.summaryNote || '¡Puntos repartidos para la Tienda de Puteo!'
                : isQuizMode
                  ? 'Votad todos la respuesta correcta: cuanto más rápido aciertes, más puntos ganas.'
                  : isMajorityMode
                    ? 'Voto de grupo: quienes elijan la opción más votada por la mayoría ganan puntos según su rapidez.'
                    : `Adivina qué elegirá ${subject?.name}: si aciertan algunos (ni todos ni ninguno), acertantes ganan por velocidad y ${subject?.name} x1.5.`}
            </p>
          </div>
        </div>

        {/* Dynamic Kahoot Option Cards (2, 4, or up to 6 for Most Likely!) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 16,
          }}
        >
          {mg.options.map((opt, idx) => {
            const st = OPTION_STYLES[idx % OPTION_STYLES.length];
            const isCorrect = isReveal && winIdx === idx;
            const voters = isReveal
              ? roomState.players.filter((p) => mg.votes?.[p.id] === idx)
              : [];

            return (
              <div
                key={idx}
                style={{
                  background: st.bg,
                  color: '#ffffff',
                  borderRadius: 22,
                  padding: mg.options.length === 2 ? '32px 24px' : '20px 22px',
                  boxShadow: isCorrect
                    ? `0 0 0 5px #fde047, 0 8px 0 ${st.shadow}`
                    : `0 6px 0 ${st.shadow}`,
                  opacity: isReveal && !isCorrect ? 0.5 : 1,
                  transform: isCorrect ? 'scale(1.02)' : 'scale(1)',
                  transition: 'all 0.25s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span
                    className="font-display"
                    style={{
                      background: 'rgba(0,0,0,0.22)',
                      width: 42,
                      height: 42,
                      minWidth: 42,
                      borderRadius: 14,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      fontWeight: 700,
                    }}
                  >
                    {st.label}
                  </span>
                  <span
                    className="font-display"
                    style={{
                      fontSize: mg.options.length === 2 ? 'clamp(24px, 2.8vw, 34px)' : 'clamp(20px, 2.2vw, 28px)',
                      fontWeight: 700,
                      lineHeight: 1.15,
                    }}
                  >
                    {opt}
                  </span>
                </div>

                {isReveal && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {voters.map((vp) => (
                        <AvatarCircle key={vp.id} player={vp} size={34} borderWidth={2} />
                      ))}
                    </div>
                    {isCorrect && (
                      <span
                        className="font-display"
                        style={{
                          background: '#fef08a',
                          color: '#0f172a',
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 13,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <CheckCircle2 size={15} /> {isMajorityMode ? 'MAYORÍA' : subject?.name?.toUpperCase()}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Status: Who has voted / Board Rewards */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {roomState.players.map((p) => {
            const hasVoted = votedSet.has(p.id);
            const reward = isReveal ? results?.rewards?.[p.id] : null;
            return (
              <div
                key={p.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 12px 5px 6px',
                  borderRadius: 999,
                  background: isReveal
                    ? reward
                      ? '#dcfce7'
                      : '#f1f5f9'
                    : hasVoted
                      ? '#dbeafe'
                      : '#f1f5f9',
                  border: `2px solid ${hasVoted ? '#3b82f6' : '#cbd5e1'}`,
                  opacity: hasVoted || isReveal ? 1 : 0.65,
                }}
              >
                <AvatarCircle player={p} size={28} borderWidth={2} />
                <span style={{ fontWeight: 800, fontSize: 13 }}>{p.name}</span>
                {!isReveal && hasVoted && <CheckCircle2 size={16} color="#16a34a" />}
                {isReveal && reward?.points && (
                  <span
                    className="font-display"
                    style={{
                      background: '#f59e0b',
                      color: '#0f172a',
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 12,
                    }}
                  >
                    +{reward.points} pts
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
