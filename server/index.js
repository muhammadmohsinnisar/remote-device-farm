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

// Parse command line arguments for IP override
function parseArguments() {
  const args = process.argv.slice(2);
  const options = {
    overrideIP: null,
    listInterfaces: false
  };
  
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--ip' && args[i + 1]) {
      options.overrideIP = args[i + 1];
      i++; // Skip the next argument as it's the IP value
    } else if (args[i] === '--list-interfaces') {
      options.listInterfaces = true;
    } else if (args[i] === '--help') {
      console.log(`
🌐 Remote Device Farm - IP Override Help

Usage:
  npm run dev                           # Use auto-detected IP
  npm run dev -- --ip 192.168.1.100   # Use specific IP address
  npm run dev -- --list-interfaces     # List available network interfaces
  npm run dev -- --help               # Show this help message

VPN Usage Examples:
  npm run dev -- --ip 10.8.0.1        # Use VPN IP
  npm run dev -- --ip 192.168.2.114   # Use specific WiFi interface
  
Environment Variables:
  PORT=3002 npm run dev                 # Use different port
  HOST=127.0.0.1 npm run dev            # Bind to specific interface
      `);
      process.exit(0);
    }
  }
  
  return options;
}

// Function to list network interfaces
function listNetworkInterfaces() {
  const { networkInterfaces } = require('os');
  const interfaces = networkInterfaces();
  
  console.log(`\n🌐 Available Network Interfaces:\n`);
  
  for (const [name, addrs] of Object.entries(interfaces)) {
    for (const addr of addrs) {
      if (addr.family === 'IPv4') {
        const status = addr.internal ? '(loopback)' : '(external)';
        const primary = !addr.internal && name.includes('en') ? '⭐ ' : '   ';
        console.log(`${primary}${name}: ${addr.address} ${status}`);
      }
    }
  }
  console.log(`\n💡 Use --ip flag with any external IP address for network access.\n`);
}

// Function to get local IP address with override support
function getLocalIPAddress(overrideIP = null) {
  // If IP override is provided, validate and use it
  if (overrideIP) {
    if (isValidIP(overrideIP)) {
      console.log(`🎯 Using override IP: ${overrideIP}`);
      return overrideIP;
    } else {
      console.error(`❌ Invalid IP address provided: ${overrideIP}`);
      process.exit(1);
    }
  }
  
  // Auto-detect IP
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

// Validate IP address format
function isValidIP(ip) {
  const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  return ipRegex.test(ip);
}

// Parse command line arguments
const cliOptions = parseArguments();

// Handle special commands
if (cliOptions.listInterfaces) {
  listNetworkInterfaces();
  process.exit(0);
}

server.listen(PORT, HOST, () => {
  const localIP = getLocalIPAddress(cliOptions.overrideIP);
  
  console.log(`🚀 Remote Device Farm Server running on port ${PORT}`);
  console.log(`📱 Local Access: http://localhost:${PORT}`);
  console.log(`🌐 Network Access: http://${localIP}:${PORT}`);
  console.log(`🔧 API Endpoint: http://${localIP}:${PORT}/api`);
  console.log(`📋 WebSocket Server: ws://${localIP}:${PORT}`);
  
  if (cliOptions.overrideIP) {
    console.log(`\n🎯 IP Override Active:`);
    console.log(`   - Override IP: ${cliOptions.overrideIP}`);
    console.log(`   - Perfect for VPN scenarios!`);
  }
  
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
  
  if (!cliOptions.overrideIP) {
    console.log(`\n🔧 Advanced Usage:`);
    console.log(`   - Use custom IP: npm run dev -- --ip YOUR_IP_ADDRESS`);
    console.log(`   - List interfaces: npm run dev -- --list-interfaces`);
    console.log(`   - Get help: npm run dev -- --help`);
  }
  
  // Set server IP for client config endpoint
  app.locals.serverIP = localIP;
});
