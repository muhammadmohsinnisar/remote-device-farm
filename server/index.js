const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const DeviceManager = require('./services/DeviceManager');
const ADBService = require('./services/ADBService');
const ScrcpyService = require('./services/ScrcpyService');
const routes = require('./routes');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/build')));

// Services initialization
const deviceManager = new DeviceManager();
const adbService = new ADBService();
const scrcpyService = new ScrcpyService();

// Make services available to routes
app.locals.deviceManager = deviceManager;
app.locals.adbService = adbService;
app.locals.scrcpyService = scrcpyService;
app.locals.io = io;

// Routes
app.use('/api', routes);

// Serve React app for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/build/index.html'));
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  // Device logs subscription
  socket.on('subscribe-logs', (data) => {
    const { deviceId, filters = {} } = typeof data === 'string' ? { deviceId: data } : data;
    console.log(`📋 Client ${socket.id} subscribed to logs for device ${deviceId}`, filters);
    adbService.startLogStream(deviceId, socket, filters);
  });

  // Device control events
  socket.on('device-input', (data) => {
    const { deviceId, type, x, y, text } = data;
    adbService.sendInput(deviceId, type, x, y, text);
  });

  // Screen sharing events
  socket.on('start-screen-share', (deviceId) => {
    scrcpyService.startScreenShare(deviceId, socket);
  });

  socket.on('stop-screen-share', (deviceId) => {
    scrcpyService.stopScreenShare(deviceId);
  });

  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
    // Clean up any active streams for this client
    adbService.stopLogStream(socket.id);
    scrcpyService.stopScreenShare(socket.id);
  });
});

// Start device discovery
deviceManager.startDiscovery();

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '0.0.0.0'; // Bind to all network interfaces

// Function to get local IP address
function getLocalIPAddress() {
  const { networkInterfaces } = require('os');
  const interfaces = networkInterfaces();
  
  for (const interfaceName of Object.keys(interfaces)) {
    for (const interface of interfaces[interfaceName]) {
      if (interface.family === 'IPv4' && !interface.internal) {
        return interface.address;
      }
    }
  }
  return 'localhost';
}

server.listen(PORT, HOST, () => {
  const localIP = getLocalIPAddress();
  
  console.log(`🚀 Remote Device Farm Server running on port ${PORT}`);
  console.log(`📱 Local Access: http://localhost:${PORT}`);
  console.log(`🌐 Network Access: http://${localIP}:${PORT}`);
  console.log(`🔧 API Endpoint: http://${localIP}:${PORT}/api`);
  console.log(`📋 WebSocket Server: ws://${localIP}:${PORT}`);
  console.log(`\n🎯 Features Available:`);
  console.log(`   - Device Discovery & Management`);
  console.log(`   - Real-time ADB Logs`);
  console.log(`   - APK Installation`);
  console.log(`   - Remote Device Control (via scrcpy)`);
  console.log(`   - Screenshot & Screen Recording`);
  console.log(`\n💡 Connect Android devices via USB and enable USB debugging!`);
  console.log(`\n🌍 Network Access Instructions:`);
  console.log(`   - From same network: http://${localIP}:${PORT}`);
  console.log(`   - Make sure devices are on the same WiFi network`);
});
