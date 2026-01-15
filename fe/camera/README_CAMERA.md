# 🎥 Smart Garden Camera - React App

React application cho WebRTC camera streaming demo.

## 🚀 Khởi động

### 1. Cài đặt dependencies

```bash
cd fe/camera
npm install
```

### 2. Chạy development server

```bash
npm run dev
```

App sẽ chạy tại: **http://localhost:5173**

### 3. Build production

```bash
npm run build
```

## 📱 Tính năng

### Broadcaster Mode
- ✅ Quay video từ webcam
- ✅ Stream qua WebRTC P2P
- ✅ Hỗ trợ nhiều viewers
- ✅ Chọn chất lượng (Low/Medium/High)
- ✅ Chọn frame rate (15/24/30 FPS)
- ✅ Lật camera (horizontal/vertical/both)
- ✅ Thống kê real-time (viewers, bitrate, uptime, resolution)

### Viewer Mode
- ✅ Xem live stream
- ✅ Fullscreen mode
- ✅ Lật camera
- ✅ Thống kê (connection state, bitrate, FPS, resolution)
- ✅ Auto-reconnect

## 🔧 Cấu hình

### Server URL
Mặc định: `http://localhost:5000`

Đảm bảo backend server đang chạy:
```bash
cd ../..
npm start
```

### Device ID
Mặc định: `CAM001`

Broadcaster và Viewer phải dùng cùng Device ID để kết nối.

## 📖 Cách sử dụng

### Bước 1: Khởi động Backend
```bash
# Từ thư mục root
npm start
```

### Bước 2: Khởi động React App
```bash
cd fe/camera
npm run dev
```

### Bước 3: Mở Broadcaster
1. Truy cập http://localhost:5173
2. Chọn tab **"📹 Broadcaster"**
3. Nhập Device ID (ví dụ: CAM001)
4. Click **"🔌 Kết nối Server"**
5. Click **"▶️ Bắt đầu Broadcast"**
6. Cho phép truy cập webcam

### Bước 4: Mở Viewer
1. Mở tab mới hoặc trình duyệt khác
2. Truy cập http://localhost:5173
3. Chọn tab **"👁️ Viewer"**
4. Nhập cùng Device ID (CAM001)
5. Click **"🔌 Kết nối & Xem Stream"**

## 🌐 Tech Stack

- **React 19** - UI framework
- **Vite** - Build tool
- **Socket.IO Client** - WebSocket signaling
- **WebRTC** - P2P video streaming

## 📁 Cấu trúc

```
fe/camera/
├── src/
│   ├── components/
│   │   ├── CameraBroadcaster.jsx    # Broadcaster component
│   │   ├── CameraBroadcaster.css
│   │   ├── CameraViewer.jsx         # Viewer component
│   │   └── CameraViewer.css
│   ├── App.jsx                      # Main app
│   ├── App.css
│   ├── main.jsx                     # Entry point
│   └── index.css
├── public/
├── package.json
└── vite.config.js
```

## 🔍 Troubleshooting

### Lỗi: "Cannot access camera"
- Đảm bảo truy cập qua HTTPS hoặc localhost
- Cho phép quyền camera trong trình duyệt
- Kiểm tra camera không bị app khác sử dụng

### Lỗi: "Connection failed"
- Kiểm tra backend server đang chạy
- Kiểm tra Server URL đúng
- Kiểm tra firewall/antivirus

### Không thấy video
- Đảm bảo Broadcaster đã bật camera
- Kiểm tra Device ID giống nhau
- Mở Console (F12) để xem logs

## 💡 Tips

- Sử dụng Chrome/Firefox/Edge phiên bản mới
- Chọn "Medium" quality cho cân bằng
- Có thể mở nhiều Viewer tabs
- Fullscreen để xem tốt hơn

## 📞 Support

Nếu gặp vấn đề, kiểm tra:
1. Console logs (F12)
2. Backend server logs
3. Network tab trong DevTools

---

**Happy Streaming! 🎉**
