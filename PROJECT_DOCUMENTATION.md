# 🚀 Remote Device Farm

A comprehensive web-based Android device farm with remote control capabilities using ADB and scrcpy.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [WebSocket Events](#websocket-events)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## 🎯 Overview

Remote Device Farm is a complete solution for managing, controlling, and testing Android devices remotely through a modern web interface. It combines the power of ADB (Android Debug Bridge) with scrcpy for screen sharing to provide a seamless device management experience.

### Key Benefits

- **Centralized Device Management**: Control multiple Android devices from a single web interface
- **Remote Access**: Work with devices from anywhere with network connectivity
- **Real-time Monitoring**: Live logs, battery status, and system information
- **Automated Testing**: Perfect for CI/CD pipelines and automated testing workflows
- **Team Collaboration**: Share device access across development teams

## ✨ Features

### 📱 Device Management
- **Automatic Discovery**: Real-time detection of USB and network-connected devices
- **Device Information**: Model, brand, Android version, resolution, battery level
- **Status Monitoring**: Online/offline status with last seen timestamps
- **Network ADB**: Enable wireless debugging for remote access

### 🔧 Remote Control
- **Screen Sharing**: Real-time screen mirroring using scrcpy
- **Touch Input**: Tap, swipe, and gesture support
- **Keyboard Input**: Text input and hardware key events
- **Screenshot Capture**: High-quality device screenshots

### 📦 Application Management
- **APK Installation**: Upload and install applications remotely
- **App Launching**: Start installed applications
- **Package Management**: List and uninstall applications
- **Bulk Operations**: Manage multiple devices simultaneously

### 📊 Monitoring & Logging
- **Real-time Logs**: Live ADB logcat streaming via WebSocket
- **System Information**: CPU, memory, storage statistics
- **Battery Monitoring**: Real-time battery level and status
- **Performance Metrics**: Device health and performance indicators

## 🏗️ Architecture

### System Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────────┐
│   Web Browser   │◄──►│   React Client   │    │   Android Devices   │
│   (Frontend)    │    │   (Port 3000)    │    │                     │
└─────────────────┘    └──────────────────┘    │  ┌─────────────────┐ │
         ▲                        ▲             │  │    Device 1     │ │
         │                        │             │  │   USB/Network   │ │
         │              ┌─────────────────────┐  │  └─────────────────┘ │
         │              │   Express Server    │  │                     │
         └──────────────┤   (Port 3001)       │  │  ┌─────────────────┐ │
                        │                     │  │  │    Device 2     │ │
                        │  ┌─────────────────┐│  │  │   USB/Network   │ │
                        │  │  Socket.IO      ││◄─┤  └─────────────────┘ │
                        │  │  WebSocket      ││  │                     │
                        │  └─────────────────┘│  │  ┌─────────────────┐ │
                        │                     │  │  │    Device N     │ │
                        │  ┌─────────────────┐│  │  │   USB/Network   │ │
                        │  │   ADB Service   ││◄─┤  └─────────────────┘ │
                        │  └─────────────────┘│  └─────────────────────┘
                        │                     │             ▲
                        │  ┌─────────────────┐│             │
                        │  │ Scrcpy Service  ││─────────────┘
                        │  └─────────────────┘│
                        │                     │
                        │  ┌─────────────────┐│
                        │  │ Device Manager  ││
                        │  └─────────────────┘│
                        └─────────────────────┘
```

### Component Architecture

#### Backend Services

**DeviceManager**
- Automatic device discovery every 10 seconds
- Device state management (online/offline/busy)
- Device information retrieval and caching
- Network ADB connection management

**ADBService**
- APK installation and management
- Input handling (tap, swipe, text, keys)
- Real-time logcat streaming
- Screenshot capture
- System state monitoring

**ScrcpyService**
- Screen sharing session management
- Real-time screen mirroring
- Input forwarding to devices
- Session cleanup and error handling

#### Frontend Components

**DeviceGrid**
- Grid view of all available devices
- Real-time status updates
- Device filtering and searching
- Quick actions (screenshot, logs)

**DeviceController**
- Individual device control interface
- Screen sharing display
- Input controls and virtual keyboard
- Log streaming viewer

**SystemInfo**
- Server health monitoring
- Device statistics dashboard
- Performance metrics

## 🛠️ Prerequisites

### Required Software

- **Node.js** (v16 or higher)
- **npm** or **yarn** package manager
- **ADB** (Android Debug Bridge) - included with Android SDK
- **scrcpy** - for screen sharing functionality

### Installing Prerequisites

#### macOS
```bash
# Install Node.js
brew install node

# Install ADB (via Android SDK)
brew install --cask android-platform-tools

# Install scrcpy
brew install scrcpy
```

#### Ubuntu/Debian
```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install ADB
sudo apt-get install adb

# Install scrcpy
sudo apt-get install scrcpy
```

#### Windows
```powershell
# Install Node.js
winget install OpenJS.NodeJS

# Install ADB (via Android SDK)
winget install Google.AndroidStudio

# Install scrcpy
winget install Genymobile.scrcpy
```

### Android Device Setup

1. **Enable Developer Options**
   - Go to Settings → About Phone
   - Tap "Build Number" 7 times

2. **Enable USB Debugging**
   - Go to Settings → Developer Options
   - Enable "USB Debugging"

3. **Connect Device**
   - Connect via USB cable
   - Accept USB debugging authorization prompt

4. **Verify Connection**
   ```bash
   adb devices
   ```

## 🚀 Installation

### Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd remote-device-farm

# Install all dependencies
npm run install-all

# Start the application
npm run dev
```

### Manual Installation

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..

# Build frontend for production
npm run build

# Start the application
npm start
```

### Docker Installation (Optional)

```bash
# Build Docker image
docker build -t remote-device-farm .

# Run container
docker run -p 3001:3001 --privileged -v /dev/bus/usb:/dev/bus/usb remote-device-farm
```

## 📚 Usage

### Starting the Application

```bash
# Development mode (hot reload)
npm run dev

# Production mode
npm start
```

Access the web interface at: **http://localhost:3000**

### Basic Workflow

1. **Connect Devices**
   - Connect Android devices via USB
   - Enable USB debugging on devices
   - Devices will appear automatically in the interface

2. **Device Management**
   - View device grid with real-time status
   - Click on device cards to access controls
   - Monitor battery, memory, and storage

3. **Remote Control**
   - Click "Control Device" to start screen sharing
   - Use mouse/touch to interact with device screen
   - Send text input and hardware key events

4. **APK Management**
   - Upload APK files via the interface
   - Install apps on selected devices
   - Launch and manage installed applications

5. **Monitoring**
   - View real-time logs in the log viewer
   - Take screenshots for documentation
   - Monitor system performance

## 📡 API Documentation

### Device Endpoints

#### Get All Devices
```http
GET /api/devices
```

**Response:**
```json
[
  {
    "id": "emulator-5554",
    "status": "online",
    "transport": "usb",
    "model": "Pixel 6",
    "brand": "Google",
    "androidVersion": "13",
    "apiLevel": "33",
    "width": 1080,
    "height": 2400,
    "density": "420dpi",
    "batteryLevel": 85,
    "lastSeen": "2024-01-15T10:30:00Z"
  }
]
```

#### Get Device Details
```http
GET /api/devices/:deviceId
```

#### Enable Network ADB
```http
POST /api/devices/:deviceId/enable-network
```

### APK Management Endpoints

#### Install APK
```http
POST /api/devices/:deviceId/install
Content-Type: multipart/form-data

{
  "apk": <file>
}
```

#### Get Installed Apps
```http
GET /api/devices/:deviceId/apps
```

#### Launch Application
```http
POST /api/devices/:deviceId/apps/:packageName/launch
```

### Device Control Endpoints

#### Send Input
```http
POST /api/devices/:deviceId/input
Content-Type: application/json

{
  "type": "tap",
  "x": 500,
  "y": 800
}
```

**Input Types:**
- `tap`: Single tap at coordinates
- `swipe`: Swipe gesture
- `text`: Text input
- `key`: Hardware key event

#### Take Screenshot
```http
POST /api/devices/:deviceId/screenshot
```

#### Get Device State
```http
GET /api/devices/:deviceId/state
```

### System Endpoints

#### Get System Information
```http
GET /api/system/info
```

## 🔌 WebSocket Events

### Client to Server Events

#### Subscribe to Device Logs
```javascript
socket.emit('subscribe-logs', deviceId);
```

#### Send Device Input
```javascript
socket.emit('device-input', {
  deviceId: 'emulator-5554',
  type: 'tap',
  x: 500,
  y: 800
});
```

#### Screen Sharing Control
```javascript
// Start screen sharing
socket.emit('start-screen-share', deviceId);

// Stop screen sharing
socket.emit('stop-screen-share', deviceId);
```

### Server to Client Events

#### Device Log Messages
```javascript
socket.on('device-log', (data) => {
  console.log(`[${data.deviceId}] ${data.line}`);
});
```

#### Screen Sharing Events
```javascript
socket.on('screen-share-started', (data) => {
  console.log('Screen sharing started for', data.deviceId);
});

socket.on('screen-share-error', (error) => {
  console.error('Screen sharing error:', error);
});

socket.on('screen-share-ended', (data) => {
  console.log('Screen sharing ended for', data.deviceId);
});
```

## ⚙️ Configuration

### Environment Variables

```bash
# Server configuration
PORT=3001                    # Server port
NODE_ENV=production         # Environment mode

# Device discovery
DISCOVERY_INTERVAL=10000    # Device discovery interval (ms)

# File upload
MAX_FILE_SIZE=500MB         # Maximum APK file size

# WebSocket configuration
WEBSOCKET_TIMEOUT=30000     # WebSocket timeout (ms)
```

### Server Configuration

```javascript
// server/config.js
module.exports = {
  server: {
    port: process.env.PORT || 3001,
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  },
  devices: {
    discoveryInterval: 10000,
    maxConcurrentSessions: 10
  },
  upload: {
    maxFileSize: 500 * 1024 * 1024, // 500MB
    allowedTypes: ['.apk']
  }
};
```

## 🚨 Troubleshooting

### Common Issues

#### No Devices Found
**Problem:** Device list is empty despite connected devices

**Solutions:**
1. Check USB debugging is enabled on device
2. Verify device authorization: `adb devices`
3. Try different USB cable/port
4. Restart ADB daemon: `adb kill-server && adb start-server`
5. Check device permissions in Developer Options

#### Screen Sharing Not Working
**Problem:** scrcpy fails to start or shows black screen

**Solutions:**
1. Install scrcpy: `brew install scrcpy` (macOS)
2. Check device authorization for screen recording
3. Ensure device supports screen mirroring
4. Close other screen sharing applications
5. Restart device and reconnect

#### WebSocket Connection Issues
**Problem:** Real-time features not working

**Solutions:**
1. Check firewall settings (ports 3000, 3001)
2. Verify WebSocket connection in browser dev tools
3. Restart the application
4. Check network connectivity
5. Try different browser

#### APK Installation Failures
**Problem:** APK installation fails with errors

**Solutions:**
1. Check APK file integrity
2. Ensure sufficient device storage
3. Enable "Install from unknown sources"
4. Check app permissions and compatibility
5. Try installing manually via ADB

#### High CPU/Memory Usage
**Problem:** Server consuming excessive resources

**Solutions:**
1. Reduce discovery interval
2. Limit concurrent log streams
3. Clean up old screenshot files
4. Monitor active WebSocket connections
5. Restart server periodically

### Debug Mode

Enable debug logging:

```bash
# Start with debug logging
DEBUG=* npm run dev

# ADB-specific debugging
DEBUG=adb:* npm run dev

# WebSocket debugging
DEBUG=socket:* npm run dev
```

### Log Analysis

Check server logs for errors:

```bash
# View real-time logs
tail -f server.log

# Search for specific errors
grep "ERROR" server.log

# Monitor WebSocket connections
grep "socket" server.log
```

## 🤝 Contributing

### Development Setup

```bash
# Fork and clone the repository
git clone <your-fork-url>
cd remote-device-farm

# Install dependencies
npm run install-all

# Start development servers
npm run dev

# Run tests
npm test
```

### Code Style

- **ESLint**: Enforced code style and quality
- **Prettier**: Automatic code formatting
- **Conventional Commits**: Structured commit messages

### Pull Request Process

1. **Create Feature Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Changes**
   - Follow existing code patterns
   - Add tests for new functionality
   - Update documentation

3. **Test Thoroughly**
   ```bash
   npm test
   
   npm run lint
   ```

4. **Submit Pull Request**
   - Provide clear description
   - Include screenshots if UI changes
   - Reference related issues

### Development Guidelines

- **Backend**: Follow Node.js best practices
- **Frontend**: Use React hooks and functional components
- **API**: RESTful design with consistent error handling
- **WebSocket**: Proper event naming and error handling
- **Documentation**: Update relevant docs with changes

## 📄 License

MIT License

Copyright (c) 2024 Remote Device Farm Team

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## 🙏 Acknowledgments

- **[scrcpy](https://github.com/Genymobile/scrcpy)** - Excellent Android screen mirroring solution
- **[Android Debug Bridge](https://developer.android.com/tools/adb)** - Core device communication
- **[React](https://reactjs.org/)** - Modern frontend framework
- **[Socket.IO](https://socket.io/)** - Real-time bidirectional communication
- **[Express.js](https://expressjs.com/)** - Fast, minimalist web framework
- **[Node.js](https://nodejs.org/)** - JavaScript runtime environment

---

## 🚀 **Ready to build your Android device farm!**

For support, questions, or feature requests, please open an issue on the GitHub repository.

**Happy Testing! 📱✨**

## 🔧 **Step 1: Find Your Mac's IP Address**

Run this command in a new terminal:
```bash
ipconfig getifaddr en0
```

This will give you an IP address like `192.168.1.100` or `10.0.0.50`.

## 🌐 **Step 2: URL for Other Devices**

On other devices, open a web browser and go to:
```
http://YOUR_MAC_IP:3001
```

**Example:**
- If your IP is `192.168.1.100`, use: `http://192.168.1.100:3001`
- If your IP is `10.0.0.50`, use: `http://10.0.0.50:3001`

## ⚠️ **Important: Enable Network Access**

Your server is currently bound to localhost only. To make it accessible from other devices, you need to:

1. **Stop your current server** (press `Ctrl+C` in the terminal where it's running)

2. **Start the server with network access:**
```bash
HOST=0.0.0.0 npm run dev
```

3. **Then use the IP address from Step 1** on other devices

## 🔍 **Quick Test**

To verify your IP address is working, you can:
1. Find your IP using the command above
2. On your Mac, try opening `http://YOUR_IP:3001` in a browser
3. If it works locally, it should work from other devices too

## 📱 **Access from Different Devices:**

- **iPhone/iPad:** Open Safari → `http://192.168.1.100:3001`
- **Android Phone:** Open Chrome → `http://192.168.1.100:3001`  
- **Another Computer:** Any browser → `http://192.168.1.100:3001`

Make sure all devices are connected to the same WiFi network! 🌐✨
