import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import io from 'socket.io-client';
import apiConfig from '../config/api';
import { 
  ArrowLeft, 
  Camera, 
  Video, 
  Upload, 
  Terminal, 
  Play, 
  VolumeX, 
  Volume2, 
  Power, 
  ArrowLeft as BackIcon, 
  Home, 
  Menu, 
  Smartphone,
  MousePointer,
  Hand,
  Keyboard,
  Circle,
  MoreHorizontal
} from 'lucide-react';
import LogViewer from './LogViewer';

const DeviceController = () => {
  const { deviceId } = useParams();
  const [device, setDevice] = useState(null);
  const [apps, setApps] = useState([]);
  const [selectedApp, setSelectedApp] = useState('');
  const [loading, setLoading] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [apkFile, setApkFile] = useState(null);
  const [installing, setInstalling] = useState(false);
  const [message, setMessage] = useState(null);
  const [screenFrame, setScreenFrame] = useState(null);
  const [isLogging, setIsLogging] = useState(false);
  const [connectionTimeout, setConnectionTimeout] = useState(null);
  
  const socketRef = useRef(null);

  useEffect(() => {
    const decodedDeviceId = decodeURIComponent(deviceId);
    fetchDeviceInfo(decodedDeviceId);
    fetchApps(decodedDeviceId);
    
    // Setup WebSocket connection with dynamic backend URL
    const initializeWebSocket = async () => {
      try {
        const backendUrl = await apiConfig.getWebSocketUrl();
        socketRef.current = io(backendUrl);
      } catch (error) {
        console.error('Failed to initialize WebSocket:', error);
        // Fallback to direct connection
        socketRef.current = io();
      }
      
      // Setup event listeners after WebSocket is initialized
      setupWebSocketListeners();
    };
    
    const setupWebSocketListeners = () => {
      if (!socketRef.current) return;
      
      // Log handling is now managed by LogViewer component

      socketRef.current.on('screen-share-started', (data) => {
      setIsStreaming(true);
      setMessage({ type: 'success', text: data.message || 'Screen sharing started' });
    });

    socketRef.current.on('screen-share-error', (data) => {
      setMessage({ type: 'error', text: data.error });
      setIsStreaming(false);
      setScreenFrame(null);
    });

    socketRef.current.on('screen-share-ended', (data) => {
      setIsStreaming(false);
      setScreenFrame(null);
      setMessage({ type: 'info', text: data.message || 'Screen sharing ended' });
    });

    // Optimized screen frame handling with throttling
    let lastFrameTime = 0;
    const frameThrottle = 100; // Minimum 100ms between frame updates
    
    const handleScreenFrame = (data) => {
      if (data.deviceId === decodedDeviceId) {
        const now = Date.now();
        if (now - lastFrameTime >= frameThrottle) {
          setScreenFrame(data.frame);
          lastFrameTime = now;
          
          // Clear any existing error messages and timeout once we get frames
          setMessage(prevMessage => prevMessage && prevMessage.type === 'error' ? null : prevMessage);
          setConnectionTimeout(prevTimeout => {
            if (prevTimeout) {
              clearTimeout(prevTimeout);
            }
            return null;
          });
        }
      }
    };
    
      socketRef.current.on('screen-frame', handleScreenFrame);
    };
    
    // Initialize WebSocket connection
    initializeWebSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [deviceId]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (connectionTimeout) {
        clearTimeout(connectionTimeout);
      }
    };
  }, [connectionTimeout]);

  // Auto scroll handling moved to LogViewer component

  const fetchDeviceInfo = async (decodedDeviceId) => {
    try {
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${encodeURIComponent(decodedDeviceId)}`);
      const response = await axios.get(apiUrl);
      if (response.data.success) {
        setDevice(response.data.device);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to fetch device info' });
    } finally {
      setLoading(false);
    }
  };

  const fetchApps = async (decodedDeviceId) => {
    try {
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${encodeURIComponent(decodedDeviceId)}/apps`);
      const response = await axios.get(apiUrl);
      if (response.data.success) {
        setApps(response.data.apps);
      }
    } catch (err) {
      console.error('Error fetching apps:', err);
    }
  };

  const handleToggleLogging = (isLoggingActive) => {
    setIsLogging(isLoggingActive);
  };

  const startScreenShare = () => {
    if (socketRef.current) {
      socketRef.current.emit('start-screen-share', decodeURIComponent(deviceId));
      
      // Clear any existing timeout
      if (connectionTimeout) {
        clearTimeout(connectionTimeout);
      }
      
      // Set a timeout to show error if no screen frames received within 15 seconds
      const timeout = setTimeout(() => {
        if (!screenFrame && isStreaming) {
          setMessage({ 
            type: 'error', 
            text: 'Screen sharing is taking longer than expected. Check that the device is connected and authorized. You can try stopping and restarting screen share.' 
          });
        }
      }, 15000);
      
      setConnectionTimeout(timeout);
    }
  };

  const stopScreenShare = () => {
    if (socketRef.current) {
      socketRef.current.emit('stop-screen-share', decodeURIComponent(deviceId));
    }
  };

  const takeScreenshot = async () => {
    try {
      // Take screenshot and download it directly to browser
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${encodeURIComponent(deviceId)}/screenshot`);
      const response = await axios.post(
        apiUrl,
        { download: true },
        { 
          responseType: 'blob',
          headers: { 'Content-Type': 'application/json' }
        }
      );
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      link.download = `screenshot_${decodeURIComponent(deviceId)}_${timestamp}.png`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      window.URL.revokeObjectURL(url);
      
      setMessage({ type: 'success', text: 'Screenshot downloaded successfully!' });
    } catch (err) {
      console.error('Screenshot error:', err);
      setMessage({ type: 'error', text: 'Failed to take screenshot' });
    }
  };

  const viewScreenshot = async () => {
    try {
      // Get screenshot as base64 data for viewing
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${encodeURIComponent(deviceId)}/screenshot/data`);
      const response = await axios.get(apiUrl);
      
      if (response.data.success) {
        // Open screenshot in new tab
        const newWindow = window.open();
        newWindow.document.write(`
          <html>
            <head>
              <title>Screenshot - ${decodeURIComponent(deviceId)}</title>
              <style>
                body { margin: 0; background: #000; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
                img { max-width: 100%; max-height: 100vh; border-radius: 8px; box-shadow: 0 4px 20px rgba(255,255,255,0.1); }
              </style>
            </head>
            <body>
              <img src="${response.data.data}" alt="Device Screenshot" />
            </body>
          </html>
        `);
        
        setMessage({ type: 'success', text: 'Screenshot opened in new tab' });
      }
    } catch (err) {
      console.error('Screenshot view error:', err);
      setMessage({ type: 'error', text: 'Failed to view screenshot' });
    }
  };

  const installApk = async () => {
    if (!apkFile) return;

    setInstalling(true);
    const formData = new FormData();
    formData.append('apk', apkFile);

    try {
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${encodeURIComponent(deviceId)}/install`);
      const response = await axios.post(
        apiUrl,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      
      if (response.data.success) {
        setMessage({ type: 'success', text: 'APK installed successfully' });
        setApkFile(null);
        fetchApps(decodeURIComponent(deviceId)); // Refresh apps list
      } else {
        setMessage({ type: 'error', text: response.data.message });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to install APK' });
    } finally {
      setInstalling(false);
    }
  };

  const launchApp = async () => {
    if (!selectedApp) return;

    try {
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${encodeURIComponent(deviceId)}/apps/${selectedApp}/launch`);
      const response = await axios.post(apiUrl);
      if (response.data.success) {
        setMessage({ type: 'success', text: 'App launched successfully' });
      } else {
        setMessage({ type: 'error', text: response.data.message });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to launch app' });
    }
  };

  const handleDeviceInput = async (type, x, y, text = null) => {
    try {
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${encodeURIComponent(deviceId)}/input`);
      const response = await axios.post(apiUrl, {
        type,
        x: Math.round(x),
        y: Math.round(y),
        text
      });
      
      if (!response.data.success) {
        setMessage({ type: 'error', text: 'Failed to send input to device' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to send input to device' });
    }
  };

  // Hardware button controls
  const sendHardwareKey = async (keyCode) => {
    if (keyCode) {
      await handleDeviceInput('key', 0, 0, keyCode);
    }
  };

  // Handle special gestures
  const handleSpecialGesture = async (button) => {
    if (button.name === 'Notifications' && device) {
      // Pull down notification panel
      await handleDeviceInput('swipe', device.width / 2, 0, { 
        endX: device.width / 2, 
        endY: device.height / 3 
      });
    }
  };

  const handleButtonPress = async (button) => {
    if (button.isGesture) {
      await handleSpecialGesture(button);
    } else {
      await sendHardwareKey(button.keyCode);
    }
  };

  const getStatusBadge = (status) => {
    const statusClass = status === 'available' ? 'status-online' : 
                       status === 'offline' ? 'status-offline' : 'status-busy';
    return (
      <span className={`status-badge ${statusClass}`}>
        {status}
      </span>
    );
  };

  const hardwareButtons = {
    primary: [
      { 
        name: 'Home', 
        icon: Home, 
        keyCode: 3, 
        color: '#10b981', 
        description: 'Go to home screen',
        category: 'navigation'
      },
      { 
        name: 'Back', 
        icon: BackIcon, 
        keyCode: 4, 
        color: '#6b7280', 
        description: 'Navigate back',
        category: 'navigation'
      },
      { 
        name: 'Recent Apps', 
        icon: Menu, 
        keyCode: 187, 
        color: '#8b5cf6', 
        description: 'View recent apps',
        category: 'navigation'
      }
    ],
    volume: [
      { 
        name: 'Volume Up', 
        icon: Volume2, 
        keyCode: 24, 
        color: '#3b82f6', 
        description: 'Increase volume',
        category: 'volume'
      },
      { 
        name: 'Volume Down', 
        icon: VolumeX, 
        keyCode: 25, 
        color: '#3b82f6', 
        description: 'Decrease volume',
        category: 'volume'
      },
      { 
        name: 'Mute', 
        icon: VolumeX, 
        keyCode: 164, 
        color: '#f59e0b', 
        description: 'Mute/unmute',
        category: 'volume'
      }
    ],
    power: [
      { 
        name: 'Power', 
        icon: Power, 
        keyCode: 26, 
        color: '#ef4444', 
        description: 'Power button',
        category: 'power'
      },
      { 
        name: 'Sleep/Wake', 
        icon: Circle, 
        keyCode: 223, 
        color: '#6b7280', 
        description: 'Sleep or wake device',
        category: 'power'
      }
    ],
    media: [
      { 
        name: 'Play/Pause', 
        icon: Play, 
        keyCode: 126, 
        color: '#10b981', 
        description: 'Play or pause media',
        category: 'media'
      },
      { 
        name: 'Camera', 
        icon: Camera, 
        keyCode: 27, 
        color: '#8b5cf6', 
        description: 'Open camera',
        category: 'media'
      }
    ],
    system: [
      { 
        name: 'Search', 
        icon: Circle, 
        keyCode: 84, 
        color: '#f59e0b', 
        description: 'Open search',
        category: 'system'
      },
      { 
        name: 'Notifications', 
        icon: MoreHorizontal, 
        keyCode: null, // Special gesture
        color: '#6b7280', 
        description: 'Pull down notifications',
        category: 'system',
        isGesture: true
      }
    ]
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="text-lg">Loading device information...</div>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="alert alert-error">
        Device not found
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="device-header-section">
        <Link to="/" className="btn btn-secondary back-button">
          <ArrowLeft size={16} />
          Back to Devices
        </Link>
        <div className="device-info-header">
          <div className="device-title-wrapper">
            <h1 className="text-2xl font-bold device-title">{device.model || device.id}</h1>
            <div className="device-meta">
              <span className="device-brand">{device.brand}</span>
              <span className="device-divider">•</span>
              <span className="device-android">Android {device.androidVersion}</span>
              <span className="device-divider">•</span>
              <span className="device-resolution">{device.width}×{device.height}</span>
            </div>
          </div>
          <div className="device-status-wrapper">
            {getStatusBadge(device.status)}
          </div>
        </div>
      </div>

      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="device-controller">
        <div className="device-screen-area">
          <div className="card-header">
            <h3 className="text-lg font-semibold">Device Screen & Control</h3>
          </div>
          <div className="card-body">
            {!isStreaming ? (
              <div className="text-center py-12">
                <Video size={48} className="mx-auto mb-4 text-gray-400" />
                <p className="mb-2 text-lg font-semibold">Web-Only Screen Sharing</p>
                <p className="mb-4 text-sm text-gray-400">Control your device entirely through the browser</p>
                <button onClick={startScreenShare} className="btn btn-primary">
                  🌐 Start Web Screen Share
                </button>
                <div className="text-xs text-gray-500 mt-3 space-y-1">
                  <div>• No native windows - everything in browser</div>
                  <div>• Click screen to interact + hardware controls</div>
                  <div>• Perfect for remote device management</div>
                </div>
              </div>
            ) : (
              <div className="screen-viewer">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-green-600 font-semibold">🌐 Live Web Screen</span>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                      Web-Only Mode
                    </span>
                  </div>
                  <button onClick={stopScreenShare} className="btn btn-danger btn-sm">
                    Stop Screen Share
                  </button>
                </div>
                {screenFrame ? (
                  <div className="device-screen-container">
                    <img 
                      src={screenFrame} 
                      alt="Device Screen" 
                      className="device-screen-image"
                      onClick={(e) => {
                        // Add click handling for device interaction
                        const rect = e.target.getBoundingClientRect();
                        const x = ((e.clientX - rect.left) / rect.width) * device.width;
                        const y = ((e.clientY - rect.top) / rect.height) * device.height;
                        handleDeviceInput('tap', x, y);
                      }}
                    />
                    <div className="text-xs text-gray-500 mt-2 text-center space-y-1">
                      <div>• Click anywhere on screen to tap device</div>
                      <div>• Use hardware controls below for buttons</div>
                      <div>• All interactions happen in your browser</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="loading-spinner mx-auto mb-4"></div>
                    <div className="text-lg font-semibold mb-2">
                      {screenFrame ? 'Loading device screen...' : 'Connecting to device...'}
                    </div>
                    <div className="text-sm text-gray-400 mb-4">
                      Please wait while we establish the connection
                    </div>
                    <div className="text-xs text-gray-500 space-y-1">
                      <div>• Web-only mode - no native windows</div>
                      <div>• Live screenshots with click-to-interact</div>
                      <div>• Hardware controls via web buttons</div>
                      <div>• This may take 10-30 seconds on first connect</div>
                    </div>
                    
                    {/* Add a retry button after some time */}
                    <button 
                      onClick={startScreenShare} 
                      className="btn btn-secondary btn-sm mt-4"
                      title="Retry connection if taking too long"
                    >
                      🔄 Retry Connection
                    </button>
                  </div>
                )}
              </div>
            )}
            
            <div className="screenshot-controls">
              <button 
                onClick={takeScreenshot} 
                className="btn btn-primary"
                title="Take screenshot and download to your computer"
              >
                <Camera size={16} />
                Download Screenshot
              </button>
              <button 
                onClick={viewScreenshot} 
                className="btn btn-secondary"
                title="Take screenshot and view in new tab"
              >
                <Video size={16} />
                View Screenshot
              </button>
            </div>
          </div>
        </div>

        <div className="device-sidebar">
          {/* Hardware Controls */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <Smartphone size={20} className="text-accent" />
                <h3 className="text-lg font-semibold">Hardware Controls</h3>
              </div>
            </div>
            <div className="card-body">
              {/* Primary Navigation */}
              <div className="hardware-section">
                <div className="hardware-section-header">
                  <MousePointer size={16} />
                  <span>Navigation</span>
                </div>
                <div className="hardware-grid primary-grid">
                  {hardwareButtons.primary.map((button) => {
                    const IconComponent = button.icon;
                    return (
                      <button
                        key={button.name}
                        onClick={() => handleButtonPress(button)}
                        className="hardware-btn-modern"
                        style={{ '--btn-color': button.color }}
                        title={button.description}
                      >
                        <div className="hardware-btn-icon">
                          <IconComponent size={20} />
                        </div>
                        <span className="hardware-btn-label">{button.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Volume Controls */}
              <div className="hardware-section">
                <div className="hardware-section-header">
                  <Volume2 size={16} />
                  <span>Volume</span>
                </div>
                <div className="hardware-grid volume-grid">
                  {hardwareButtons.volume.map((button) => {
                    const IconComponent = button.icon;
                    return (
                      <button
                        key={button.name}
                        onClick={() => handleButtonPress(button)}
                        className="hardware-btn-modern compact"
                        style={{ '--btn-color': button.color }}
                        title={button.description}
                      >
                        <IconComponent size={16} />
                        <span>{button.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Power Controls */}
              <div className="hardware-section">
                <div className="hardware-section-header">
                  <Power size={16} />
                  <span>Power</span>
                </div>
                <div className="hardware-grid power-grid">
                  {hardwareButtons.power.map((button) => {
                    const IconComponent = button.icon;
                    return (
                      <button
                        key={button.name}
                        onClick={() => handleButtonPress(button)}
                        className="hardware-btn-modern"
                        style={{ '--btn-color': button.color }}
                        title={button.description}
                      >
                        <div className="hardware-btn-icon">
                          <IconComponent size={18} />
                        </div>
                        <span className="hardware-btn-label">{button.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Media & System */}
              <div className="hardware-section">
                <div className="hardware-section-header">
                  <MoreHorizontal size={16} />
                  <span>Quick Actions</span>
                </div>
                <div className="hardware-grid actions-grid">
                  {[...hardwareButtons.media, ...hardwareButtons.system].map((button) => {
                    const IconComponent = button.icon;
                    return (
                      <button
                        key={button.name}
                        onClick={() => handleButtonPress(button)}
                        className="hardware-btn-modern compact"
                        style={{ '--btn-color': button.color }}
                        title={button.description}
                      >
                        <IconComponent size={16} />
                        <span>{button.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              
              {/* Text Input */}
              <div className="text-input-section">
                <div className="hardware-section-header">
                  <Keyboard size={16} />
                  <span>Text Input</span>
                </div>
                <div className="text-input-wrapper">
                  <input
                    type="text"
                    placeholder="Type text to send to device..."
                    className="form-input"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        handleDeviceInput('text', 0, 0, e.target.value);
                        e.target.value = '';
                      }
                    }}
                  />
                  <button
                    onClick={(e) => {
                      const input = e.target.parentElement.querySelector('input');
                      if (input.value.trim()) {
                        handleDeviceInput('text', 0, 0, input.value);
                        input.value = '';
                      }
                    }}
                    className="btn btn-primary"
                  >
                    <Terminal size={16} />
                    Send
                  </button>
                </div>
              </div>

              {/* Gesture Controls */}
              <div className="gesture-section">
                <div className="hardware-section-header">
                  <Hand size={16} />
                  <span>Gesture Controls</span>
                </div>
                <div className="gesture-grid">
                  <button
                    onClick={async () => {
                      if (device) {
                        // Swipe up from bottom (recent apps gesture on modern Android)
                        await handleDeviceInput('swipe', device.width / 2, device.height - 50, { 
                          endX: device.width / 2, 
                          endY: device.height / 2 
                        });
                      }
                    }}
                    className="gesture-btn"
                    title="Swipe up from bottom to access recent apps or home gesture"
                  >
                    <ArrowLeft style={{ transform: 'rotate(90deg)' }} size={16} />
                    Swipe Up
                  </button>
                  <button
                    onClick={async () => {
                      if (device) {
                        // Swipe down from top
                        await handleDeviceInput('swipe', device.width / 2, 50, { 
                          endX: device.width / 2, 
                          endY: device.height / 2 
                        });
                      }
                    }}
                    className="gesture-btn"
                    title="Swipe down from top to access notifications or quick settings"
                  >
                    <ArrowLeft style={{ transform: 'rotate(-90deg)' }} size={16} />
                    Swipe Down
                  </button>
                  <button
                    onClick={async () => {
                      if (device) {
                        // Swipe left (back gesture on newer Android)
                        await handleDeviceInput('swipe', 50, device.height / 2, { 
                          endX: device.width / 2, 
                          endY: device.height / 2 
                        });
                      }
                    }}
                    className="gesture-btn"
                    title="Swipe left for back navigation on gesture-based navigation"
                  >
                    <ArrowLeft size={16} />
                    Swipe Left
                  </button>
                  <button
                    onClick={async () => {
                      if (device) {
                        // Swipe right
                        await handleDeviceInput('swipe', device.width - 50, device.height / 2, { 
                          endX: device.width / 2, 
                          endY: device.height / 2 
                        });
                      }
                    }}
                    className="gesture-btn"
                    title="Swipe right from edge"
                  >
                    <ArrowLeft style={{ transform: 'rotate(180deg)' }} size={16} />
                    Swipe Right
                  </button>
                </div>
              </div>
            </div>
          </div>
          {/* APK Installation */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold">Install APK</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <input
                  type="file"
                  accept=".apk"
                  onChange={(e) => setApkFile(e.target.files[0])}
                  className="form-input"
                />
              </div>
              <button
                onClick={installApk}
                disabled={!apkFile || installing}
                className="btn btn-primary w-full"
              >
                <Upload size={16} />
                {installing ? 'Installing...' : 'Install APK'}
              </button>
            </div>
          </div>

          {/* App Launcher */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold">Launch App</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <select
                  value={selectedApp}
                  onChange={(e) => setSelectedApp(e.target.value)}
                  className="form-input"
                >
                  <option value="">Select an app</option>
                  {apps.map(app => (
                    <option key={app} value={app}>{app}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={launchApp}
                disabled={!selectedApp}
                className="btn btn-success w-full"
              >
                <Play size={16} />
                Launch App
              </button>
            </div>
          </div>

          {/* Enhanced Device Logs */}
          <LogViewer 
            deviceId={decodeURIComponent(deviceId)}
            socket={socketRef.current}
            isStreaming={isLogging}
            onToggleStreaming={handleToggleLogging}
          />
        </div>
      </div>
    </div>
  );
};

export default DeviceController;
