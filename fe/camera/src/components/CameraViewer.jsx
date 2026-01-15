import { useState, useRef, useEffect } from 'react';
import { io } from 'socket.io-client';
import './CameraViewer.css';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

function CameraViewer() {
  const [serverUrl, setServerUrl] = useState('http://localhost:5000');
  const [deviceId, setDeviceId] = useState('CAM001');
  const [flipMode, setFlipMode] = useState('none');
  const [isConnected, setIsConnected] = useState(false);
  const [isViewing, setIsViewing] = useState(false);
  const [status, setStatus] = useState({ type: 'info', message: 'Chưa kết nối' });
  const [stats, setStats] = useState({ connectionState: '-', bitrate: 0, fps: 0, resolution: '-' });

  const socketRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const videoRef = useRef(null);
  const statsIntervalRef = useRef(null);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  const connectToStream = () => {
    if (!deviceId) {
      setStatus({ type: 'error', message: '❌ Vui lòng nhập Device ID' });
      return;
    }

    setStatus({ type: 'info', message: '⏳ Đang kết nối...' });

    const socket = io(serverUrl);
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('✅ Connected to server');
      setStatus({ type: 'success', message: '✅ Đã kết nối server' });
      setIsConnected(true);

      socket.emit('webrtc-register', { deviceId, role: 'viewer' });
      socket.emit('webrtc-join-stream', { deviceId, viewerId: socket.id });
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      setStatus({ type: 'error', message: '❌ Mất kết nối server' });
      setIsConnected(false);
      disconnect();
    });

    socket.on('webrtc-broadcast-started', (data) => {
      console.log('📡 Broadcast started for device:', data.deviceId);
      setStatus({ type: 'info', message: '📡 Broadcaster đã bắt đầu stream' });
    });

    socket.on('webrtc-offer', async (data) => {
      console.log('📨 Received offer from broadcaster');
      await handleOffer(data.offer);
    });

    socket.on('webrtc-ice-candidate', async (data) => {
      console.log('🧊 Received ICE candidate');
      if (peerConnectionRef.current && data.candidate) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    });

    socket.on('webrtc-broadcast-stopped', () => {
      console.log('⏹️ Broadcast stopped');
      setStatus({ type: 'warning', message: '⚠️ Broadcaster đã dừng stream' });
      disconnect();
    });
  };

  const handleOffer = async (offer) => {
    try {
      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnectionRef.current = pc;

      pc.ontrack = (event) => {
        console.log('📺 Received remote stream');
        if (videoRef.current) {
          videoRef.current.srcObject = event.streams[0];
        }
        setStatus({ type: 'success', message: '✅ Đang xem stream' });
        setIsViewing(true);

        statsIntervalRef.current = setInterval(updateStats, 1000);

        videoRef.current.onloadedmetadata = () => {
          setStats(prev => ({
            ...prev,
            resolution: `${videoRef.current.videoWidth}x${videoRef.current.videoHeight}`
          }));
        };
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current.emit('webrtc-ice-candidate', {
            deviceId,
            candidate: event.candidate
          });
        }
      };

      pc.onconnectionstatechange = () => {
        console.log('Connection state:', pc.connectionState);
        setStats(prev => ({ ...prev, connectionState: pc.connectionState }));

        if (['disconnected', 'failed'].includes(pc.connectionState)) {
          setStatus({ type: 'error', message: '❌ Mất kết nối với broadcaster' });
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socketRef.current.emit('webrtc-answer', {
        deviceId,
        answer: pc.localDescription
      });

      console.log('📤 Sent answer to broadcaster');

    } catch (error) {
      console.error('Error handling offer:', error);
      setStatus({ type: 'error', message: '❌ Lỗi kết nối: ' + error.message });
    }
  };

  const disconnect = () => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
    }

    setIsConnected(false);
    setIsViewing(false);
    setStatus({ type: 'info', message: '⏹️ Đã ngắt kết nối' });
    setStats({ connectionState: '-', bitrate: 0, fps: 0, resolution: '-' });
  };

  const updateStats = () => {
    if (!peerConnectionRef.current) return;

    peerConnectionRef.current.getStats().then(stats => {
      stats.forEach(report => {
        if (report.type === 'inbound-rtp' && report.mediaType === 'video') {
          if (report.bytesReceived && report.timestamp) {
            const bitrate = Math.floor(report.bytesReceived * 8 / 1000);
            setStats(prev => ({ ...prev, bitrate }));
          }

          if (report.framesPerSecond) {
            setStats(prev => ({ ...prev, fps: Math.round(report.framesPerSecond) }));
          }
        }
      });
    });
  };

  const toggleFullscreen = () => {
    const container = videoRef.current?.parentElement;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => {
        console.error('Error entering fullscreen:', err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const getFlipClass = () => {
    switch (flipMode) {
      case 'horizontal': return 'flip-horizontal';
      case 'vertical': return 'flip-vertical';
      case 'both': return 'flip-both';
      default: return '';
    }
  };

  return (
    <div className="viewer">
      <div className="card">
        <h2>⚙️ Kết nối</h2>
        <div className="controls">
          <div className="control-group">
            <label>Server URL</label>
            <input
              type="text"
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              disabled={isConnected}
            />
          </div>

          <div className="control-group">
            <label>Device ID</label>
            <input
              type="text"
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              disabled={isConnected}
            />
          </div>

          <div className="control-group">
            <label>Lật Camera</label>
            <select value={flipMode} onChange={(e) => setFlipMode(e.target.value)}>
              <option value="none">Không lật</option>
              <option value="horizontal">Lật ngang ↔️</option>
              <option value="vertical">Lật dọc ↕️</option>
              <option value="both">Lật cả 2 ↔️↕️</option>
            </select>
          </div>
        </div>

        <div className="button-group">
          <button
            className="btn btn-primary"
            onClick={connectToStream}
            disabled={isConnected}
          >
            🔌 Kết nối & Xem Stream
          </button>
          <button
            className="btn btn-danger"
            onClick={disconnect}
            disabled={!isConnected}
          >
            ⏹️ Ngắt kết nối
          </button>
        </div>

        <div className={`status status-${status.type}`}>
          {status.message}
        </div>
      </div>

      <div className="card">
        <h2>📺 Live Stream</h2>
        <div className="video-container">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className={getFlipClass()}
          />
          {isViewing && (
            <>
              <div className="video-overlay">
                <span className="live-indicator"></span>
                <span>LIVE</span>
              </div>
              <button className="fullscreen-btn" onClick={toggleFullscreen}>
                🔲 Fullscreen
              </button>
            </>
          )}
          {!isViewing && (
            <div className="loading">
              <div className="spinner"></div>
              <p>Đang chờ stream từ broadcaster...</p>
            </div>
          )}
        </div>

        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-value">{stats.connectionState}</div>
            <div className="stat-label">Connection</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.bitrate}</div>
            <div className="stat-label">Kbps</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.fps}</div>
            <div className="stat-label">FPS</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.resolution}</div>
            <div className="stat-label">Resolution</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CameraViewer;
