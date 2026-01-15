import { useState, useRef, useEffect } from 'react';
import { io } from 'socket.io-client';
import './CameraBroadcaster.css';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

function CameraBroadcaster() {
  const [serverUrl, setServerUrl] = useState('http://localhost:5000');
  const [deviceId, setDeviceId] = useState('CAM001');
  const [quality, setQuality] = useState('medium');
  const [frameRate, setFrameRate] = useState(24);
  const [flipMode, setFlipMode] = useState('none');
  const [facingMode, setFacingMode] = useState('user'); // 'user' = front, 'environment' = back
  const [isConnected, setIsConnected] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [status, setStatus] = useState({ type: 'info', message: 'Chưa kết nối' });
  const [viewerCount, setViewerCount] = useState(0);
  const [stats, setStats] = useState({ uptime: '00:00', bitrate: 0, resolution: '-' });

  const socketRef = useRef(null);
  const localStreamRef = useRef(null);
  const videoRef = useRef(null);
  const peerConnectionsRef = useRef(new Map());
  const startTimeRef = useRef(null);
  const statsIntervalRef = useRef(null);

  useEffect(() => {
    return () => {
      stopBroadcast();
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const connectToServer = () => {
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

      socket.emit('webrtc-register', { deviceId, role: 'broadcaster' });
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      setStatus({ type: 'error', message: '❌ Mất kết nối server' });
      setIsConnected(false);
      stopBroadcast();
    });

    socket.on('webrtc-viewer-joined', async (data) => {
      console.log('👁️ New viewer joined:', data.viewerId);
      await createPeerConnection(data.viewerId);
      setViewerCount(prev => prev + 1);
    });

    socket.on('webrtc-answer', async (data) => {
      console.log('📨 Received answer from viewer:', data.viewerId);
      const pc = peerConnectionsRef.current.get(data.viewerId);
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
      }
    });

    socket.on('webrtc-ice-candidate', async (data) => {
      console.log('🧊 Received ICE candidate from viewer');
      const pc = peerConnectionsRef.current.get(data.viewerId);
      if (pc && data.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    });
  };

  const startBroadcast = async () => {
    try {
      setStatus({ type: 'info', message: '⏳ Đang khởi động camera...' });

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Trình duyệt không hỗ trợ truy cập camera');
      }

      const constraints = getVideoConstraints();
      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      localStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      socketRef.current.emit('webrtc-start-broadcast', { deviceId });

      setStatus({ type: 'success', message: '✅ Đang broadcast - Chờ viewers...' });
      setIsBroadcasting(true);

      const videoTrack = stream.getVideoTracks()[0];
      const settings = videoTrack.getSettings();
      setStats(prev => ({ ...prev, resolution: `${settings.width}x${settings.height}` }));

      startTimeRef.current = Date.now();
      statsIntervalRef.current = setInterval(updateStats, 1000);

    } catch (error) {
      console.error('Error starting broadcast:', error);
      setStatus({ type: 'error', message: '❌ ' + error.message });
    }
  };

  const stopBroadcast = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }

    peerConnectionsRef.current.forEach(pc => pc.close());
    peerConnectionsRef.current.clear();

    if (socketRef.current) {
      socketRef.current.emit('webrtc-stop-broadcast', { deviceId });
    }

    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
    }

    setIsBroadcasting(false);
    setViewerCount(0);
    setStatus({ type: 'info', message: '⏹️ Broadcast đã dừng' });
  };

  const createPeerConnection = async (viewerId) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionsRef.current.set(viewerId, pc);

    localStreamRef.current.getTracks().forEach(track => {
      pc.addTrack(track, localStreamRef.current);
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('webrtc-ice-candidate', {
          deviceId,
          viewerId,
          candidate: event.candidate
        });
      }
    };

    pc.onconnectionstatechange = () => {
      console.log(`Viewer ${viewerId} connection state:`, pc.connectionState);
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        peerConnectionsRef.current.delete(viewerId);
        setViewerCount(prev => Math.max(0, prev - 1));
      }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socketRef.current.emit('webrtc-offer', {
      deviceId,
      viewerId,
      offer: pc.localDescription
    });

    console.log('📤 Sent offer to viewer:', viewerId);
  };

  const getVideoConstraints = () => {
    const constraints = {
      video: { 
        frameRate: { ideal: frameRate },
        facingMode: facingMode // 'user' for front, 'environment' for back
      },
      audio: false
    };

    switch (quality) {
      case 'low':
        constraints.video.width = { ideal: 320 };
        constraints.video.height = { ideal: 240 };
        break;
      case 'medium':
        constraints.video.width = { ideal: 640 };
        constraints.video.height = { ideal: 480 };
        break;
      case 'high':
        constraints.video.width = { ideal: 1280 };
        constraints.video.height = { ideal: 720 };
        break;
    }

    return constraints;
  };

  const switchCamera = async () => {
    if (!isBroadcasting) return;

    try {
      // Stop current stream
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }

      // Switch facing mode
      const newFacingMode = facingMode === 'user' ? 'environment' : 'user';
      setFacingMode(newFacingMode);

      // Get new stream with new facing mode
      const constraints = getVideoConstraints();
      constraints.video.facingMode = newFacingMode;
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Update all peer connections with new stream
      peerConnectionsRef.current.forEach((pc) => {
        const senders = pc.getSenders();
        const videoTrack = stream.getVideoTracks()[0];
        
        const videoSender = senders.find(sender => sender.track?.kind === 'video');
        if (videoSender) {
          videoSender.replaceTrack(videoTrack);
        }
      });

      // Update resolution display
      const videoTrack = stream.getVideoTracks()[0];
      const settings = videoTrack.getSettings();
      setStats(prev => ({ ...prev, resolution: `${settings.width}x${settings.height}` }));

      setStatus({ type: 'success', message: `✅ Đã chuyển sang camera ${newFacingMode === 'user' ? 'trước' : 'sau'}` });

    } catch (error) {
      console.error('Error switching camera:', error);
      setStatus({ type: 'error', message: '❌ Không thể chuyển camera: ' + error.message });
    }
  };

  const updateStats = () => {
    if (startTimeRef.current) {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      setStats(prev => ({
        ...prev,
        uptime: `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      }));
    }

    if (peerConnectionsRef.current.size > 0) {
      const pc = Array.from(peerConnectionsRef.current.values())[0];
      pc.getStats().then(stats => {
        stats.forEach(report => {
          if (report.type === 'outbound-rtp' && report.mediaType === 'video') {
            const bitrate = Math.floor(report.bytesSent * 8 / 1000);
            setStats(prev => ({ ...prev, bitrate }));
          }
        });
      });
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
    <div className="broadcaster">
      <div className="card">
        <h2>⚙️ Cài đặt</h2>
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
            <label>Chất lượng</label>
            <select value={quality} onChange={(e) => setQuality(e.target.value)} disabled={isBroadcasting}>
              <option value="low">Thấp (320x240)</option>
              <option value="medium">Trung bình (640x480)</option>
              <option value="high">Cao (1280x720)</option>
            </select>
          </div>

          <div className="control-group">
            <label>Frame Rate</label>
            <select value={frameRate} onChange={(e) => setFrameRate(Number(e.target.value))} disabled={isBroadcasting}>
              <option value={15}>15 FPS</option>
              <option value={24}>24 FPS</option>
              <option value={30}>30 FPS</option>
            </select>
          </div>

          <div className="control-group">
            <label>Camera</label>
            <select value={facingMode} onChange={(e) => setFacingMode(e.target.value)} disabled={isBroadcasting}>
              <option value="user">📷 Camera trước</option>
              <option value="environment">📸 Camera sau</option>
            </select>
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
            onClick={connectToServer}
            disabled={isConnected}
          >
            🔌 Kết nối Server
          </button>
          <button
            className="btn btn-success"
            onClick={startBroadcast}
            disabled={!isConnected || isBroadcasting}
          >
            ▶️ Bắt đầu Broadcast
          </button>
          <button
            className="btn btn-warning"
            onClick={switchCamera}
            disabled={!isBroadcasting}
          >
            🔄 Chuyển Camera
          </button>
          <button
            className="btn btn-danger"
            onClick={stopBroadcast}
            disabled={!isBroadcasting}
          >
            ⏹️ Dừng Broadcast
          </button>
        </div>

        <div className={`status status-${status.type}`}>
          {status.message}
        </div>
      </div>

      <div className="card">
        <h2>📹 Video Preview</h2>
        <div className="video-container">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={getFlipClass()}
          />
          {isBroadcasting && (
            <div className="video-overlay">
              <span className="live-indicator"></span>
              <span>LIVE</span>
            </div>
          )}
        </div>

        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-value">{viewerCount}</div>
            <div className="stat-label">Viewers</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.bitrate}</div>
            <div className="stat-label">Kbps</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.uptime}</div>
            <div className="stat-label">Uptime</div>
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

export default CameraBroadcaster;
