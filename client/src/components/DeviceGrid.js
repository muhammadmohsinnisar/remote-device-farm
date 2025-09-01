import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Smartphone, Battery, Wifi, Play } from 'lucide-react';
import apiConfig from '../config/api';

const DeviceGrid = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDevices();
    const interval = setInterval(fetchDevices, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchDevices = async () => {
    try {
      const apiUrl = await apiConfig.getApiUrl('api/devices');
      const response = await axios.get(apiUrl);
      if (response.data.success) {
        setDevices(response.data.devices);
        setError(null);
      }
    } catch (err) {
      setError('Failed to fetch devices');
      console.error('Error fetching devices:', err);
    } finally {
      setLoading(false);
    }
  };

  const enableNetworkAdb = async (deviceId) => {
    try {
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${deviceId}/enable-network`);
      const response = await axios.post(apiUrl);
      if (response.data.success) {
        // Create a modern notification instead of alert
        showNotification('success', 'Network ADB enabled! You can now connect remotely.');
      } else {
        showNotification('error', 'Failed to enable network ADB');
      }
    } catch (err) {
      showNotification('error', 'Error enabling network ADB');
    }
  };

  const showNotification = (type, message) => {
    // Simple notification - could be enhanced with a toast library
    console.log(`${type.toUpperCase()}: ${message}`);
    // For now, we'll use alert but this could be a modern toast notification
    alert(message);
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

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="text-lg">Loading devices...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <strong>Error:</strong> {error}
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Connected Devices</h1>
          <p className="text-gray-500 mt-1">Manage and control your Android devices remotely</p>
        </div>
        <div className="device-stats">
          <div className="stat-item">
            <span className="stat-number">{devices.filter(d => d.status === 'available').length}</span>
            <span className="stat-label">Available</span>
          </div>
          <div className="stat-divider"></div>
          <div className="stat-item">
            <span className="stat-number">{devices.length}</span>
            <span className="stat-label">Total</span>
          </div>
        </div>
      </div>

      {devices.length === 0 ? (
        <div className="card empty-state">
          <div className="card-body text-center py-12">
            <div className="empty-icon">
              <Smartphone size={64} color="rgba(255, 255, 255, 0.6)" />
              <div className="empty-icon-glow"></div>
            </div>
            <h3 className="text-lg font-semibold mb-2">No devices found</h3>
            <p className="text-gray-600 mb-6">
              Connect Android devices via USB and ensure USB debugging is enabled.
            </p>
            <div className="setup-steps">
              <h4 className="setup-title">Quick Setup Guide:</h4>
              <div className="setup-grid">
                <div className="setup-step">
                  <div className="setup-number">1</div>
                  <p>Enable Developer Options</p>
                </div>
                <div className="setup-step">
                  <div className="setup-number">2</div>
                  <p>Enable USB Debugging</p>
                </div>
                <div className="setup-step">
                  <div className="setup-number">3</div>
                  <p>Connect via USB</p>
                </div>
                <div className="setup-step">
                  <div className="setup-number">4</div>
                  <p>Accept debugging prompt</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="device-grid">
          {devices.map((device) => (
            <div key={device.id} className="device-card">
              <div className="device-header">
                <div>
                  <h3 className="font-semibold text-lg">{device.model || device.id}</h3>
                  <p className="text-sm text-gray-600">{device.brand} • Android {device.androidVersion}</p>
                </div>
                {getStatusBadge(device.status)}
              </div>

              <div className="device-info">
                <div>
                  <strong>Device ID:</strong><br />
                  <span className="font-mono text-xs">{device.id}</span>
                </div>
                <div>
                  <strong>API Level:</strong><br />
                  {device.apiLevel}
                </div>
                <div>
                  <strong>Resolution:</strong><br />
                  {device.width}x{device.height}
                </div>
                <div>
                  <strong>Transport:</strong><br />
                  <span className="flex items-center gap-1">
                    {device.transport === 'tcp' ? <Wifi size={14} /> : 'USB'}
                    {device.transport}
                  </span>
                </div>
              </div>

              {device.batteryLevel !== undefined && (
                <div className="flex items-center gap-2 mb-3">
                  <Battery size={16} />
                  <span className="text-sm">Battery: {device.batteryLevel}%</span>
                </div>
              )}

              <div className="device-actions">
                <Link 
                  to={`/device/${encodeURIComponent(device.id)}`}
                  className={`btn btn-primary ${device.status !== 'available' ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <Play size={16} />
                  Control Device
                </Link>
                
                <button
                  onClick={() => enableNetworkAdb(device.id)}
                  className="btn btn-secondary"
                  disabled={device.transport === 'tcp'}
                >
                  <Wifi size={16} />
                  {device.transport === 'tcp' ? 'Network Ready' : 'Enable Network'}
                </button>
              </div>

              <div className="text-xs text-gray-500 mt-2">
                Last seen: {device.lastSeen ? new Date(device.lastSeen).toLocaleTimeString() : 'Unknown'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DeviceGrid;
