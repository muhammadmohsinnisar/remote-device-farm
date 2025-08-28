const { exec } = require('child_process');
const { promisify } = require('util');
const cron = require('node-cron');

const execAsync = promisify(exec);

class DeviceManager {
  constructor() {
    this.devices = new Map();
    this.discoveryInterval = null;
  }

  async discoverDevices() {
    try {
      const { stdout } = await execAsync('adb devices -l');
      const devices = this.parseAdbDevices(stdout);
      
      // Update device states
      for (const device of devices) {
        const existingDevice = this.devices.get(device.id);
        if (existingDevice) {
          // Update existing device
          this.devices.set(device.id, { ...existingDevice, ...device, lastSeen: new Date() });
        } else {
          // New device discovered
          const deviceInfo = await this.getDeviceInfo(device.id);
          this.devices.set(device.id, {
            ...device,
            ...deviceInfo,
            status: 'available',
            lastSeen: new Date(),
            sessions: []
          });
          console.log(`📱 New device discovered: ${device.id} (${deviceInfo.model})`);
        }
      }

      // Mark offline devices
      const currentDeviceIds = devices.map(d => d.id);
      for (const [deviceId, device] of this.devices) {
        if (!currentDeviceIds.includes(deviceId)) {
          this.devices.set(deviceId, { ...device, status: 'offline' });
        }
      }

      return Array.from(this.devices.values());
    } catch (error) {
      console.error('❌ Error discovering devices:', error.message);
      return Array.from(this.devices.values());
    }
  }

  parseAdbDevices(output) {
    const lines = output.split('\n').slice(1); // Skip header
    const devices = [];

    for (const line of lines) {
      if (line.trim() && !line.includes('List of devices')) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 2) {
          const deviceId = parts[0];
          const status = parts[1];
          
          if (status === 'device') {
            devices.push({
              id: deviceId,
              status: 'online',
              transport: deviceId.includes(':') ? 'tcp' : 'usb'
            });
          }
        }
      }
    }

    return devices;
  }

  async getDeviceInfo(deviceId) {
    try {
      const commands = {
        model: `adb -s ${deviceId} shell getprop ro.product.model`,
        brand: `adb -s ${deviceId} shell getprop ro.product.brand`,
        version: `adb -s ${deviceId} shell getprop ro.build.version.release`,
        api: `adb -s ${deviceId} shell getprop ro.build.version.sdk`,
        resolution: `adb -s ${deviceId} shell wm size`,
        density: `adb -s ${deviceId} shell wm density`,
        battery: `adb -s ${deviceId} shell dumpsys battery | grep level`
      };

      const results = {};
      for (const [key, command] of Object.entries(commands)) {
        try {
          const { stdout } = await execAsync(command);
          results[key] = stdout.trim();
        } catch (error) {
          results[key] = 'Unknown';
        }
      }

      // Parse resolution
      const resMatch = results.resolution.match(/(\d+)x(\d+)/);
      if (resMatch) {
        results.width = parseInt(resMatch[1]);
        results.height = parseInt(resMatch[2]);
      }

      // Parse battery level
      const batteryMatch = results.battery.match(/level: (\d+)/);
      if (batteryMatch) {
        results.batteryLevel = parseInt(batteryMatch[1]);
      }

      return {
        model: results.model,
        brand: results.brand,
        androidVersion: results.version,
        apiLevel: results.api,
        width: results.width || 1080,
        height: results.height || 1920,
        density: results.density.replace('Physical density: ', ''),
        batteryLevel: results.batteryLevel || 0
      };
    } catch (error) {
      console.error(`❌ Error getting device info for ${deviceId}:`, error.message);
      return {
        model: 'Unknown',
        brand: 'Unknown',
        androidVersion: 'Unknown',
        apiLevel: 'Unknown',
        width: 1080,
        height: 1920,
        density: '420dpi',
        batteryLevel: 0
      };
    }
  }

  async enableNetworkAdb(deviceId) {
    try {
      await execAsync(`adb -s ${deviceId} tcpip 5555`);
      console.log(`📶 Network ADB enabled for device ${deviceId}`);
      return true;
    } catch (error) {
      console.error(`❌ Error enabling network ADB for ${deviceId}:`, error.message);
      return false;
    }
  }

  async connectNetworkDevice(ip, port = 5555) {
    try {
      await execAsync(`adb connect ${ip}:${port}`);
      console.log(`📶 Connected to network device ${ip}:${port}`);
      return true;
    } catch (error) {
      console.error(`❌ Error connecting to ${ip}:${port}:`, error.message);
      return false;
    }
  }

  getAllDevices() {
    return Array.from(this.devices.values());
  }

  getDevice(deviceId) {
    return this.devices.get(deviceId);
  }

  updateDeviceStatus(deviceId, status) {
    const device = this.devices.get(deviceId);
    if (device) {
      this.devices.set(deviceId, { ...device, status });
    }
  }

  startDiscovery() {
    // Initial discovery
    this.discoverDevices();

    // Schedule periodic discovery every 10 seconds
    this.discoveryInterval = cron.schedule('*/10 * * * * *', () => {
      this.discoverDevices();
    });

    console.log('🔍 Device discovery started');
  }

  stopDiscovery() {
    if (this.discoveryInterval) {
      this.discoveryInterval.destroy();
      this.discoveryInterval = null;
    }
    console.log('🛑 Device discovery stopped');
  }
}

module.exports = DeviceManager;
