# 🚀 Remote Device Farm

A complete **web-based Android device farm** with network access, modern UI, and comprehensive remote control capabilities. Control Android devices from any device on your network through a beautiful web interface.

## ✨ Key Highlights

- 🌐 **Network Access**: Access from any device on your WiFi network
- 🎨 **Modern UI/UX**: Glass morphism design with smooth animations
- 🖥️ **Web-Only Control**: No native apps needed - everything in the browser
- 📱 **Samsung Optimized**: Special optimizations for Samsung devices
- 🔍 **Advanced Logging**: Android Studio-like log filtering and search

## 🎯 Features

### Core Device Management
- **📱 Device Discovery**: Auto-detection of USB-connected Android devices
- **🌐 Network Access**: Control devices from any device on your network
- **🖥️ Web-Only Screen Sharing**: Real-time device control entirely in browser
- **🎛️ Hardware Controls**: Volume, power, home, back, and gesture buttons
- **📸 Screenshot Tools**: Capture and download screenshots directly in browser

### Advanced Logging & Monitoring
- **📋 Enhanced ADB Logs**: Android Studio-like log viewer with real-time streaming
- **🔍 Advanced Filtering**: Filter by log level, tag, package, search text, and buffer
- **💾 Export Capabilities**: Export filtered logs for analysis
- **🎨 Color-Coded Display**: Different colors for various log levels
- **🔄 Auto-Scroll Control**: Smart auto-scrolling with manual override

### APK & App Management
- **📦 APK Installation**: Upload and install APK files remotely (up to 500MB)
- **🚀 App Launching**: Launch installed applications
- **📊 App Monitoring**: View installed app information

### System & Network
- **🔧 System Monitoring**: Real-time server health and device statistics
- **🌐 Network ADB**: Enable wireless debugging capabilities
- **🔐 Device Authorization**: Secure device connection management

## 🛠️ Prerequisites

### Required Software
- **Node.js** (v16 or higher)
- **ADB** (Android Debug Bridge) - included with Android SDK
- **scrcpy** (for screen sharing) - `brew install scrcpy` on macOS

### Android Device Setup
1. Enable **Developer Options** on your Android device
2. Enable **USB Debugging** in Developer Options
3. Connect device via USB
4. Accept USB debugging authorization prompt

## 🌐 Network Configuration & VPN Support

### 🎯 IP Override Feature

Perfect for **VPN scenarios** and **custom network configurations**! You can now specify exactly which IP address the server should use.

#### 📋 Available Commands

```bash
# Standard usage - auto-detect IP
npm run dev

# Specify custom IP address (perfect for VPNs!)
npm run dev -- --ip 10.8.0.1

# Use specific WiFi interface
npm run dev -- --ip 192.168.2.114

# List all available network interfaces
npm run dev -- --list-interfaces

# Get help with IP override options
npm run dev -- --help
```

#### 🌍 Network Interface Examples

After running `npm run dev -- --list-interfaces`, you'll see:

```
🌐 Available Network Interfaces:

⭐ en0: 192.168.2.114 (external)     # Main WiFi - use for local network
   utun0: 10.8.0.1 (external)       # VPN tunnel - use for VPN access
   utun1: 10.9.0.1 (external)       # Another VPN tunnel
   lo0: 127.0.0.1 (loopback)        # Localhost - for development only
```

#### 🔧 VPN Usage Scenarios

1. **Connected to VPN** - Use VPN IP for remote access:
   ```bash
   npm run dev -- --ip 10.8.0.1
   ```

2. **Multiple VPN connections** - Choose specific tunnel:
   ```bash
   npm run dev -- --ip 10.9.0.1
   ```

3. **Specific WiFi interface** - Force specific network:
   ```bash
   npm run dev -- --ip 192.168.1.100
   ```

4. **Development mode** - Auto-detect (default):
   ```bash
   npm run dev
   ```

#### ⚡ How It Works

- **Dynamic Detection**: Server automatically detects and validates IP
- **Client Sync**: Frontend automatically connects to the specified IP
- **Fallback Support**: Falls back to auto-detection if IP is invalid
- **Real-time Config**: No need to restart - IP is configured at startup

#### 🛡️ IP Validation

The system validates IP addresses and provides helpful error messages:

```bash
❌ Invalid IP address provided: 999.999.999.999
✅ Using override IP: 10.8.0.1
```

## 🚀 Quick Start

### Method 1: Automated Installation (Recommended)
```bash
# One-line installer - downloads, installs, and configures everything
curl -fsSL https://raw.githubusercontent.com/muhammadmohsinnisar/remote-device-farm/main/install.sh | bash
```

### Method 2: Manual Installation
```bash
# Clone repository
git clone https://github.com/muhammadmohsinnisar/remote-device-farm.git
cd remote-device-farm

# Install dependencies
npm run install-all
```

### Method 3: Download Release Package
1. Visit [Releases](https://github.com/muhammadmohsinnisar/remote-device-farm/releases)
2. Download the latest `remote-device-farm-v*.zip`
3. Extract and run `npm run install-all`

---

## 🏃 Starting the Application

### 1. Install Dependencies (if not using automated installer)
```bash
npm run install-all
```

### 2. Start the Application

#### For Local Access Only:
```bash
npm run dev
```

#### For Network Access (Recommended):
```bash
HOST=0.0.0.0 npm run dev
```

This will start:
- **Backend server** on port 3001 (with network access enabled)
- **Frontend React app** on port 3000 (accessible from network)
- **WebSocket server** for real-time features
- **Device discovery** service for USB-connected Android devices

### 3. Access the Interface

#### Local Access:
- **http://localhost:3000** (from the host machine)

#### Network Access:
- **http://YOUR_IP:3000** (from any device on the same WiFi)
- Example: `http://192.168.1.100:3000`

**Find your IP address:**
```bash
# On macOS/Linux:
ipconfig getifaddr en0

# The server will also display your network IP in the console
```

### 4. Connect Your Android Device
1. Connect Android device via USB
2. Accept USB debugging authorization
3. Device should appear in the web interface automatically

## 📁 Project Structure

```
remote-device-farm/
├── server/                 # Backend Node.js server
│   ├── services/          # Core services (DeviceManager, ADB, scrcpy)
│   ├── routes/            # API routes
│   └── index.js           # Server entry point
├── client/                # Frontend React app
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── App.js         # Main app component
│   │   └── App.css        # Styles
│   └── public/            # Static files
├── uploads/               # Temporary file storage
└── package.json           # Main package file
```

## 🔧 Available Scripts

### Development Scripts
- `npm run dev` - Start both frontend and backend (localhost only)
- `HOST=0.0.0.0 npm run dev` - Start with network access enabled
- `npm run server` - Start only the backend server
- `npm run client` - Start only the frontend
- `npm run install-all` - Install dependencies for both client and server

### Production Scripts
- `npm run build` - Build the React app for production
- `npm start` - Start production server
- `HOST=0.0.0.0 npm start` - Start production server with network access

### Utility Scripts
- `npm run setup` - Install dependencies and build client
- `npm run quick-start` - Complete setup and start development server

## 🌐 API Endpoints

### Device Management
- `GET /api/devices` - List all connected devices
- `GET /api/devices/:deviceId` - Get specific device details
- `POST /api/devices/:deviceId/enable-network` - Enable network ADB for device

### APK Management
- `POST /api/devices/:deviceId/install` - Install APK file (multipart/form-data)
- `GET /api/devices/:deviceId/apps` - List installed applications
- `POST /api/devices/:deviceId/apps/:packageName/launch` - Launch specific app

### Device Control & Input
- `POST /api/devices/:deviceId/input` - Send input commands (tap, swipe, text, key)
- `POST /api/devices/:deviceId/key/:keyCode` - Send hardware key press
- `GET /api/devices/:deviceId/state` - Get current device state

### Screenshot & Media
- `POST /api/devices/:deviceId/screenshot` - Take screenshot
  - **Body**: `{ "download": true }` - Download directly
  - **Body**: `{ "download": false }` - Save to server
- `GET /api/devices/:deviceId/screenshot/data` - Get screenshot as base64 data

### Advanced Logging
- `POST /api/devices/:deviceId/logs/clear` - Clear device logs
- `GET /api/devices/:deviceId/logs/buffers` - Get available log buffers

### System Information
- `GET /api/system/info` - Get server system information and statistics

## 📡 WebSocket Events

### Client -> Server
- `subscribe-logs` - Subscribe to device logs with optional filters
  ```javascript
  {
    deviceId: "RF8N111NMKL",
    filters: {
      level: "error",     // verbose, debug, info, warn, error
      tags: ["MyApp"],    // Filter by specific tags
      search: "crash",    // Text search in log messages
      package: "com.app", // Filter by package name
      buffer: "main"      // main, system, radio, events, crash
    }
  }
  ```
- `device-input` - Send input commands to device
- `start-screen-share` - Start web-only screen sharing
- `stop-screen-share` - Stop screen sharing
- `device-tap` - Send tap input to device coordinates

### Server -> Client
- `device-log` - Real-time filtered log messages with metadata
- `screen-share-started` - Screen sharing initialized
- `screen-share-error` - Screen sharing error occurred
- `screen-share-ended` - Screen sharing session ended
- `screen-frame` - Live screenshot frame data (base64)
- `device-connected` - New device connected
- `device-disconnected` - Device disconnected

## 🔧 Configuration

### Environment Variables
- `PORT` - Server port (default: 3001)
- `HOST` - Server bind address (default: 'localhost', use '0.0.0.0' for network access)
- `NODE_ENV` - Environment (development/production)

### Network Access Configuration
For network access from other devices:
```bash
# Set HOST environment variable
export HOST=0.0.0.0

# Or start with inline environment variable
HOST=0.0.0.0 npm run dev
```

### Client Proxy Configuration
The React client uses a proxy configuration in `client/package.json`:
```json
{
  "proxy": "http://YOUR_SERVER_IP:3001"
}
```

### Server Auto-Configuration
The server automatically:
- **Device Discovery**: Scans for USB devices every 10 seconds
- **Network Detection**: Detects and displays local IP address
- **Connection Management**: Handles device authorization and state
- **File Handling**: Manages APK uploads up to 500MB
- **Real-time Communication**: Provides WebSocket-based live updates
- **Samsung Optimization**: Applies special settings for Samsung devices

## 🚨 Troubleshooting

### No Devices Found
1. **USB Debugging**: Ensure USB debugging is enabled on device
2. **Device Authorization**: Verify device is authorized: `adb devices`
3. **Hardware**: Try different USB cable/port
4. **ADB Reset**: Restart ADB daemon: `adb kill-server && adb start-server`
5. **Driver Issues**: Install device-specific USB drivers (Windows)

### Network Access Issues
1. **Server Not Accessible**: Ensure server started with `HOST=0.0.0.0`
2. **Firewall**: Check macOS firewall settings (System Preferences → Security & Privacy → Firewall)
3. **WiFi Network**: Ensure all devices are on the same WiFi network
4. **IP Address**: Verify IP address using: `ipconfig getifaddr en0`
5. **Port Conflicts**: Check if port 3000/3001 are available: `lsof -i :3000`

### Screen Sharing Problems
1. **scrcpy Installation**: Install scrcpy: `brew install scrcpy` (macOS)
2. **Device Authorization**: Accept screen capture permissions on device
3. **Samsung Devices**: May require additional setup time (optimized automatically)
4. **Web-Only Mode**: Use browser-based control if native scrcpy fails
5. **Performance**: Reduce screen quality if experiencing lag

### Log Viewer Issues
1. **No Logs Displayed**: Check if device is generating logs
2. **Filtering Not Working**: Clear filters and restart log stream
3. **Connection Lost**: Refresh browser and reconnect to device
4. **Memory Issues**: Clear browser cache if logs become unresponsive

### Samsung Device Specific
1. **Screen Sharing Delay**: Samsung devices may take longer to connect (automatic optimization applied)
2. **Performance**: Lower quality settings applied automatically for Samsung devices
3. **Authorization**: May require additional permissions for screen capture

### General Connection Issues
1. **WebSocket Errors**: Check browser dev tools console for WebSocket connection issues
2. **Proxy Errors**: Ensure client proxy is correctly configured for your network IP
3. **Server Restart**: Restart the application: `Ctrl+C` then `HOST=0.0.0.0 npm run dev`
4. **Browser Cache**: Clear browser cache and refresh the page

## 🎯 Use Cases

### Development & Testing
- **Remote Debugging**: Debug Android apps from any device on your network
- **Cross-location Testing**: Test devices remotely without physical access
- **Log Analysis**: Advanced filtering and monitoring like Android Studio IDE
- **APK Deployment**: Automated installation and testing workflows
- **Team Collaboration**: Multiple developers accessing shared device pool

### Demos & Presentations
- **Client Presentations**: Demonstrate apps remotely through web browser
- **Sales Demos**: Show mobile apps to clients from any location
- **Training Sessions**: Teach mobile development with shared device access
- **QA Demonstrations**: Show bugs and testing scenarios remotely

### Enterprise & Scaling
- **CI/CD Integration**: Automated testing on real devices in pipelines  
- **Device Farm Management**: Centralized control of multiple devices
- **Remote Support**: IT support for mobile devices across organization
- **Multi-location Teams**: Share devices across different offices

### Network Benefits
- **BYOD Support**: Access from personal devices (phones, tablets, laptops)
- **Flexible Workspace**: Work from meeting rooms, home, or anywhere on WiFi
- **Cost Efficiency**: Reduce need for multiple physical devices per developer
- **Instant Access**: No need to install native apps - just use web browser

## 🔐 Security Considerations

### Network Security
- **Trusted Networks**: Run only on trusted WiFi networks
- **Firewall Configuration**: Configure firewall rules for production use
- **VPN Access**: Consider VPN for secure remote access
- **Device Authorization**: Monitor USB debugging authorization prompts
- **Access Logging**: Review device access logs regularly

### Production Deployment
- **Authentication**: Implement user authentication for production
- **HTTPS**: Use SSL/TLS encryption for production deployments
- **Network Isolation**: Use isolated network segments for device farms
- **Access Control**: Restrict network access to authorized IP ranges

## 🎨 UI/UX Features

### Modern Design System
- **Glass Morphism**: Modern translucent design with backdrop blur effects
- **Smooth Animations**: Fluid transitions and micro-interactions
- **Responsive Layout**: Works perfectly on mobile, tablet, and desktop
- **Dark Theme Elements**: Professional dark interface with accent colors
- **Custom Components**: Beautifully designed buttons, cards, and form elements

### User Experience
- **Intuitive Navigation**: Clear visual hierarchy and user flow
- **Real-time Feedback**: Live status updates and progress indicators
- **Accessible Controls**: Touch-friendly buttons and keyboard navigation
- **Performance Optimized**: Fast loading and smooth interactions

## 📈 Future Enhancements

### Platform Support
- [ ] iOS device support with iOS Development Bridge
- [ ] Windows mobile device compatibility
- [ ] Chrome OS Android app testing

### Authentication & Access
- [ ] Multi-user authentication system
- [ ] Role-based access control (admin, developer, viewer)
- [ ] Device reservation and scheduling system
- [ ] LDAP/SSO integration

### Advanced Features
- [ ] Test automation framework integration (Appium, Espresso)
- [ ] Performance monitoring and analytics
- [ ] Device health monitoring and alerts
- [ ] Video recording of test sessions
- [ ] Automated screenshot comparison
- [ ] Device usage analytics and reporting

### Deployment & Scaling
- [ ] Docker containerization
- [ ] Kubernetes deployment configurations
- [ ] Cloud platform guides (AWS, GCP, Azure)
- [ ] Load balancing for multiple server instances
- [ ] Database integration for persistent storage

## �� Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🛠️ Technical Stack

### Backend
- **Node.js** - Server runtime environment
- **Express.js** - Web application framework
- **Socket.IO** - Real-time bidirectional communication
- **Multer** - File upload handling
- **CORS** - Cross-origin resource sharing

### Frontend
- **React 18** - Modern UI library with hooks
- **Lucide React** - Beautiful icon library
- **Axios** - HTTP client for API calls
- **CSS3** - Modern styling with custom properties
- **Glass Morphism** - Contemporary design aesthetic

### Android Integration
- **ADB (Android Debug Bridge)** - Device communication
- **scrcpy** - High-performance screen mirroring
- **Android Logcat** - Real-time log streaming
- **USB Debugging** - Device authorization and control

### Development Tools
- **Nodemon** - Development server with hot reload
- **Concurrently** - Run multiple npm scripts
- **ESLint** - Code linting and quality
- **React Scripts** - Build and development tools

## 🌍 Network Architecture

```
┌─────────────────┐    WiFi Network    ┌─────────────────┐
│   Your Mac      │ ◄─────────────────► │ Other Devices   │
│                 │                     │                 │
│ ┌─────────────┐ │                     │ ┌─────────────┐ │
│ │   Server    │ │                     │ │   Browser   │ │
│ │ Port: 3001  │ │                     │ │ Port: 3000  │ │
│ └─────────────┘ │                     │ └─────────────┘ │
│ ┌─────────────┐ │                     │                 │
│ │   Client    │ │                     │ iPhone, iPad,   │
│ │ Port: 3000  │ │                     │ Laptop, etc.    │
│ └─────────────┘ │                     │                 │
│ ┌─────────────┐ │                     └─────────────────┘
│ │ USB Devices │ │
│ │   🤖 📱     │ │
│ └─────────────┘ │
└─────────────────┘
```

## 🙏 Acknowledgments

- **[scrcpy](https://github.com/Genymobile/scrcpy)** - Excellent Android screen mirroring solution
- **[Appium](https://appium.io/)** - Mobile automation framework inspiration
- **[React](https://reactjs.org/)** - Modern frontend framework
- **[Socket.IO](https://socket.io/)** - Real-time communication library
- **[Lucide](https://lucide.dev/)** - Beautiful icon system
- **[Glass Morphism](https://glassmorphism.com/)** - Design inspiration
- **[Android Open Source Project](https://source.android.com/)** - ADB and development tools

---

## 🎉 **Ready to Experience Next-Generation Remote Device Control!**

🌐 **Network-Ready** • 🎨 **Beautiful UI** • 📱 **Production-Ready** • ⚡ **High Performance**

**Start your Remote Device Farm now:**
```bash
git clone <repository-url>
cd remote-device-farm
npm run install-all
HOST=0.0.0.0 npm run dev
```

**Then access from any device on your network:** `http://YOUR_IP:3000` 🚀
