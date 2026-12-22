import React from 'react';
import { Monitor, Smartphone, Mountain } from 'lucide-react';
import MountainScene from '../scene/MountainScene.jsx';

export default function LandingPage({ onSelectHost, onSelectJoin }) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {/* Live 3D Mountain Preview in Background */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <MountainScene roomState={null} />
      </div>

      {/* Centered Hero Overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          background: 'radial-gradient(circle at center, rgba(15,23,42,0.12), rgba(15,23,42,0.45))',
          pointerEvents: 'none',
        }}
      >
        <div
          className="glass-panel animate-pop"
          style={{
            pointerEvents: 'auto',
            width: 'min(540px, 94vw)',
            padding: '34px 30px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div
            style={{
              background: '#fef3c7',
              color: '#b45309',
              padding: '6px 16px',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: 13,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Mountain size={16} /> EDICIÓN 3D MULTIJUGADOR
          </div>

          <div>
            <h1
              style={{
                fontSize: 'clamp(36px, 6vw, 52px)',
                lineHeight: 1.02,
                color: '#0f172a',
                letterSpacing: '-0.02em',
              }}
            >
              CUMBRE <span style={{ color: '#f59e0b' }}>PARTY</span>
            </h1>
            <p style={{ marginTop: 10, fontSize: 16, fontWeight: 700, color: '#475569' }}>
              Sube a la cima en 3D con dados, trampas, selfies como personajes y minijuegos desde el móvil.
            </p>
          </div>

          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              marginTop: 6,
            }}
          >
            <button
              className="party-btn btn-primary"
              style={{ width: '100%', padding: '18px 24px', fontSize: 20 }}
              onClick={onSelectHost}
            >
              <Monitor size={24} />
              CREAR PARTIDA (Pantalla TV / PC)
            </button>

            <button
              className="party-btn btn-sky"
              style={{ width: '100%', padding: '16px 24px', fontSize: 19 }}
              onClick={onSelectJoin}
            >
              <Smartphone size={22} />
              UNIRSE A PARTIDA (Móvil)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
