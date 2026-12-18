import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import { initializePlaygamaBridge } from './game/playgamaBridge.ts';
import './index.css';

// Immediately initialize Playgama Bridge and notify 'game_ready' non-blocking on startup
try {
  void initializePlaygamaBridge();
} catch (error) {
  console.log('Bridge init error:', error);
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);
