import React, { useEffect } from 'react';
import PartyLinesBackdrop from '../components/PartyLinesBackdrop.jsx';

export default function LandingPage({ onSelectHost, onSelectJoin }) {
  // Support PlayStation / Smart TV D-pad & Arrow keys right on the initial screen!
  useEffect(() => {
    const getButtons = () => Array.from(document.querySelectorAll('button:not(:disabled)'));
    const moveFocus = (delta) => {
      const list = getButtons();
      if (!list.length) return;
      const idx = list.indexOf(document.activeElement);
      const next = idx === -1 ? 0 : (idx + delta + list.length) % list.length;
      list[next]?.focus();
    };
    const onKeyDown = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        moveFocus(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        moveFocus(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    let lastAt = 0;
    const poll = (now) => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = pads && Array.from(pads).find((p) => p && p.connected);
      if (gp && now - lastAt > 220) {
        if (gp.buttons[13]?.pressed || gp.buttons[15]?.pressed) {
          moveFocus(1);
          lastAt = now;
        } else if (gp.buttons[12]?.pressed || gp.buttons[14]?.pressed) {
          moveFocus(-1);
          lastAt = now;
        } else if (gp.buttons[0]?.pressed) {
          const el = document.activeElement;
          if (el && el.tagName === 'BUTTON') el.click();
          else moveFocus(1);
          lastAt = now + 150;
        }
      }
      rafId = requestAnimationFrame(poll);
    };
    rafId = requestAnimationFrame(poll);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <PartyLinesBackdrop>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            gap: 28,
          }}
        >
          <img
            src="/logo.png"
            alt="Logo del juego"
            className="animate-pop"
            style={{
              width: 'min(420px, 82vw)',
              maxHeight: '42vh',
              objectFit: 'contain',
              filter: 'drop-shadow(0 14px 28px rgba(15, 23, 42, 0.35))',
            }}
          />

          <div
            className="animate-pop"
            style={{
              width: 'min(420px, 90vw)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <button
              className="party-btn btn-primary"
              style={{ width: '100%', padding: '20px 24px', fontSize: 22 }}
              onClick={onSelectHost}
            >
              Crear Partida
            </button>

            <button
              className="party-btn btn-sky"
              style={{ width: '100%', padding: '18px 24px', fontSize: 21 }}
              onClick={onSelectJoin}
            >
              Unirse a Partida
            </button>
          </div>
        </div>
      </PartyLinesBackdrop>
    </div>
  );
}
