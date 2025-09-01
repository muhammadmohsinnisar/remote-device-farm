import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Server, Activity, HardDrive, Cpu, Wifi } from 'lucide-react';
import apiConfig from '../config/api';

const SystemInfo = () => {
  const [systemInfo, setSystemInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSystemInfo();
    const interval = setInterval(fetchSystemInfo, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchSystemInfo = async () => {
    try {
      const apiUrl = await apiConfig.getApiUrl('api/system/info');
      const response = await axios.get(apiUrl);
      if (response.data.success) {
        setSystemInfo(response.data.info);
      }
    } catch (err) {
      console.error('Error fetching system info:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatUptime = (seconds) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="text-lg">Loading system information...</div>
      </div>
    );
  }

  if (!systemInfo) {
    return (
      <div className="alert alert-error">
        Failed to load system information
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="system-header">
        <h1 className="system-title">System Information</h1>
        <p className="system-subtitle">Monitor server health and device farm statistics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Server Status */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Server size={20} />
              <h3 className="font-semibold">Server Status</h3>
            </div>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="status-badge status-online">Running</span>
              </div>
              <div className="flex justify-between">
                <span>Uptime:</span>
                <span>{formatUptime(systemInfo.uptime)}</span>
              </div>
              <div className="flex justify-between">
                <span>scrcpy Available:</span>
                <span className={`status-badge ${systemInfo.scrcpyAvailable ? 'status-online' : 'status-offline'}`}>
                  {systemInfo.scrcpyAvailable ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Device Statistics */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Activity size={20} />
              <h3 className="font-semibold">Device Statistics</h3>
            </div>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span>Total Devices:</span>
                <span className="font-semibold">{systemInfo.totalDevices}</span>
              </div>
              <div className="flex justify-between">
                <span>Active Devices:</span>
                <span className="font-semibold text-green-600">{systemInfo.activeDevices}</span>
              </div>
              <div className="flex justify-between">
                <span>Offline Devices:</span>
                <span className="font-semibold text-red-600">
                  {systemInfo.totalDevices - systemInfo.activeDevices}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Memory Usage */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <HardDrive size={20} />
              <h3 className="font-semibold">Memory Usage</h3>
            </div>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span>RSS:</span>
                <span>{formatBytes(systemInfo.memory.rss)}</span>
              </div>
              <div className="flex justify-between">
                <span>Heap Used:</span>
                <span>{formatBytes(systemInfo.memory.heapUsed)}</span>
              </div>
              <div className="flex justify-between">
                <span>Heap Total:</span>
                <span>{formatBytes(systemInfo.memory.heapTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>External:</span>
                <span>{formatBytes(systemInfo.memory.external)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stream Statistics */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Wifi size={20} />
              <h3 className="font-semibold">Stream Statistics</h3>
            </div>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span>Active Streams:</span>
                <span className="font-semibold">{systemInfo.activeStreams.totalStreams}</span>
              </div>
              {Object.entries(systemInfo.activeStreams.deviceStreams).map(([deviceId, count]) => (
                <div key={deviceId} className="flex justify-between text-sm">
                  <span className="truncate">{deviceId}:</span>
                  <span>{count} stream{count !== 1 ? 's' : ''}</span>
                </div>
              ))}
              {Object.keys(systemInfo.activeStreams.deviceStreams).length === 0 && (
                <div className="text-sm text-gray-500 text-center">No active streams</div>
              )}
            </div>
          </div>
        </div>

        {/* System Requirements */}
        <div className="card md:col-span-2">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <Cpu size={20} />
              <h3 className="font-semibold">System Requirements & Setup</h3>
            </div>
          </div>
          <div className="card-body">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">Required Software:</h4>
                <ul className="text-sm space-y-1">
                  <li className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${systemInfo.scrcpyAvailable ? 'bg-green-500' : 'bg-red-500'}`}></span>
                    scrcpy (for screen sharing)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                    ADB (Android Debug Bridge)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                    Node.js Runtime
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Installation Commands:</h4>
                <div className="text-xs bg-gray-100 p-2 rounded">
                  <div>macOS: <code>brew install scrcpy</code></div>
                  <div>Ubuntu: <code>apt install scrcpy</code></div>
                  <div>Windows: <code>winget install scrcpy</code></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold">Quick Start Guide</h3>
          </div>
          <div className="card-body">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-3">For Android Devices:</h4>
                <ol className="text-sm space-y-2 list-decimal list-inside">
                  <li>Enable Developer Options on your Android device</li>
                  <li>Enable "USB Debugging" in Developer Options</li>
                  <li>Connect device via USB cable</li>
                  <li>Accept the USB debugging authorization prompt</li>
                  <li>Device should appear in the Devices tab</li>
                </ol>
              </div>
              <div>
                <h4 className="font-semibold mb-3">Features Available:</h4>
                <ul className="text-sm space-y-2">
                  <li>✅ Real-time device logs via ADB</li>
                  <li>✅ APK installation and app management</li>
                  <li>✅ Screenshot capture</li>
                  <li>✅ Remote device control (with scrcpy)</li>
                  <li>✅ Network ADB for wireless debugging</li>
                  <li>✅ Multi-device management</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemInfo;
