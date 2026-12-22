import React from 'react';

export default function AvatarCircle({ player, size = 48, borderWidth = 3 }) {
  const initials = (player?.name || '?').slice(0, 2).toUpperCase();
  const color = player?.color || '#0ea5e9';

  return (
    <div
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius: '50%',
        border: `${borderWidth}px solid ${color}`,
        background: '#fff8ec',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
        position: 'relative',
      }}
    >
      {player?.avatar ? (
        <img
          src={player.avatar}
          alt={player.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <span
          className="font-display"
          style={{
            fontSize: Math.max(12, Math.floor(size * 0.38)),
            fontWeight: 700,
            color,
          }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}
