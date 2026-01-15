import { useState } from 'react';
import CameraBroadcaster from './components/CameraBroadcaster';
import CameraViewer from './components/CameraViewer';
import './App.css';

function App() {
  const [mode, setMode] = useState('broadcaster');

  return (
    <div className="app">
      <header className="app-header">
        <h1>🌱 Smart Garden Camera</h1>
        <p>WebRTC Live Streaming Demo</p>
      </header>

      <div className="mode-selector">
        <button
          className={`mode-btn ${mode === 'broadcaster' ? 'active' : ''}`}
          onClick={() => setMode('broadcaster')}
        >
          📹 Broadcaster
        </button>
        <button
          className={`mode-btn ${mode === 'viewer' ? 'active' : ''}`}
          onClick={() => setMode('viewer')}
        >
          👁️ Viewer
        </button>
      </div>

      <div className="content">
        {mode === 'broadcaster' ? <CameraBroadcaster /> : <CameraViewer />}
      </div>

      <footer className="app-footer">
        <p>Smart Garden IoT System - WebRTC Camera Demo</p>
      </footer>
    </div>
  );
}

export default App;
