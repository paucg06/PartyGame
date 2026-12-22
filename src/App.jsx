import React, { useState } from 'react';
import LandingPage from './pages/LandingPage.jsx';
import HostPage from './pages/HostPage.jsx';
import PlayerPage from './pages/PlayerPage.jsx';

function detectInitialRoute() {
  const path = window.location.pathname;
  const match = path.match(/^\/join\/([A-Za-z0-9]+)/i);
  if (match) {
    return { view: 'player', code: match[1].toUpperCase() };
  }
  if (path === '/join') {
    return { view: 'player', code: '' };
  }
  if (path === '/host') {
    return { view: 'host', code: '' };
  }
  return { view: 'landing', code: '' };
}

export default function App() {
  const [route, setRoute] = useState(detectInitialRoute);

  const navigate = (view, code = '') => {
    setRoute({ view, code });
    const nextPath = view === 'host' ? '/host' : view === 'player' ? (code ? `/join/${code}` : '/join') : '/';
    window.history.pushState({}, '', nextPath);
  };

  if (route.view === 'host') {
    return <HostPage onBackHome={() => navigate('landing')} />;
  }

  if (route.view === 'player') {
    return <PlayerPage initialCode={route.code} onBackHome={() => navigate('landing')} />;
  }

  return (
    <LandingPage
      onSelectHost={() => navigate('host')}
      onSelectJoin={() => navigate('player')}
    />
  );
}
