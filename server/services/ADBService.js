const { exec, spawn } = require('child_process');
const { promisify } = require('util');
const fs = require('fs');
const path = require('path');

const execAsync = promisify(exec);

class ADBService {
  constructor() {
    this.logStreams = new Map(); // socketId -> process
    this.logSubscriptions = new Map(); // deviceId -> Set of socketIds
  }

  async installApk(deviceId, apkPath) {
    try {
      const { stdout, stderr } = await execAsync(`adb -s ${deviceId} install -r "${apkPath}"`);
      
      if (stderr && stderr.includes('INSTALL_FAILED')) {
        throw new Error(stderr);
      }
      
      console.log(`📱 APK installed on device ${deviceId}: ${apkPath}`);
      return { success: true, message: 'APK installed successfully' };
    } catch (error) {
      console.error(`❌ Error installing APK on ${deviceId}:`, error.message);
      return { success: false, message: error.message };
    }
  }

  async uninstallApp(deviceId, packageName) {
    try {
      await execAsync(`adb -s ${deviceId} uninstall ${packageName}`);
      console.log(`📱 App uninstalled from device ${deviceId}: ${packageName}`);
      return { success: true, message: 'App uninstalled successfully' };
    } catch (error) {
      console.error(`❌ Error uninstalling app from ${deviceId}:`, error.message);
      return { success: false, message: error.message };
    }
  }

  async getInstalledApps(deviceId) {
    try {
      const { stdout } = await execAsync(`adb -s ${deviceId} shell pm list packages -3`);
      const apps = stdout
        .split('\n')
        .filter(line => line.startsWith('package:'))
        .map(line => line.replace('package:', '').trim())
        .filter(pkg => pkg.length > 0);
      
      return apps;
    } catch (error) {
      console.error(`❌ Error getting installed apps for ${deviceId}:`, error.message);
      return [];
    }
  }

  async launchApp(deviceId, packageName) {
    try {
      // Try to launch using monkey (simpler approach)
      await execAsync(`adb -s ${deviceId} shell monkey -p ${packageName} -c android.intent.category.LAUNCHER 1`);
      return { success: true, message: 'App launched successfully' };
    } catch (error) {
      console.error(`❌ Error launching app ${packageName} on ${deviceId}:`, error.message);
      return { success: false, message: error.message };
    }
  }

  async sendInput(deviceId, type, x, y, text) {
    try {
      let command;
      
      switch (type) {
        case 'tap':
          command = `adb -s ${deviceId} shell input tap ${x} ${y}`;
          break;
        case 'swipe':
          command = `adb -s ${deviceId} shell input swipe ${x} ${y} ${text.endX} ${text.endY}`;
          break;
        case 'text':
          command = `adb -s ${deviceId} shell input text "${text}"`;
          break;
        case 'key':
          command = `adb -s ${deviceId} shell input keyevent ${text}`;
          break;
        default:
          throw new Error(`Unknown input type: ${type}`);
      }

      await execAsync(command);
      return { success: true };
    } catch (error) {
      console.error(`❌ Error sending input to ${deviceId}:`, error.message);
      return { success: false, message: error.message };
    }
  }

  startLogStream(deviceId, socket, filters = {}) {
    const socketId = socket.id;
    
    // Stop existing stream for this socket
    this.stopLogStream(socketId);

    // Build logcat command with filters
    const logcatArgs = this.buildLogcatArgs(deviceId, filters);
    const logcat = spawn('adb', logcatArgs);
    
    logcat.stdout.on('data', (data) => {
      const logLines = data.toString().split('\n').filter(line => line.trim());
      for (const line of logLines) {
        const parsedLog = this.parseLogLine(line.trim());
        if (parsedLog) {
          socket.emit('device-log', {
            deviceId,
            timestamp: new Date().toISOString(),
            ...parsedLog
          });
        }
      }
    });

    logcat.stderr.on('data', (data) => {
      console.error(`❌ Logcat error for ${deviceId}:`, data.toString());
    });

    logcat.on('close', (code) => {
      console.log(`📋 Logcat process for ${deviceId} exited with code ${code}`);
      this.logStreams.delete(socketId);
    });

    // Store the process
    this.logStreams.set(socketId, logcat);

    // Track subscription
    if (!this.logSubscriptions.has(deviceId)) {
      this.logSubscriptions.set(deviceId, new Set());
    }
    this.logSubscriptions.get(deviceId).add(socketId);

    console.log(`📋 Started log stream for device ${deviceId} (socket: ${socketId})`);
  }

  stopLogStream(socketId) {
    const process = this.logStreams.get(socketId);
    if (process) {
      process.kill();
      this.logStreams.delete(socketId);
      
      // Remove from subscriptions
      for (const [deviceId, sockets] of this.logSubscriptions) {
        sockets.delete(socketId);
        if (sockets.size === 0) {
          this.logSubscriptions.delete(deviceId);
        }
      }
      
      console.log(`📋 Stopped log stream for socket ${socketId}`);
    }
  }

  async takeScreenshot(deviceId, returnData = false) {
    try {
      const timestamp = Date.now();
      const filename = `screenshot_${deviceId.replace(':', '_')}_${timestamp}.png`;
      
      if (returnData) {
        // Direct method: get screenshot data without saving to disk
        const { stdout } = await execAsync(`adb -s ${deviceId} exec-out screencap -p`);
        const imageBuffer = Buffer.from(stdout, 'binary');
        const base64Image = imageBuffer.toString('base64');
        
        return {
          success: true,
          filename,
          data: base64Image,
          mimeType: 'image/png',
          size: imageBuffer.length
        };
      } else {
        // Original method: save to server uploads folder
        const remotePath = `/sdcard/${filename}`;
        const localPath = path.join(__dirname, '../uploads', filename);

        // Ensure uploads directory exists
        const uploadsDir = path.dirname(localPath);
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }

        // Take screenshot on device
        await execAsync(`adb -s ${deviceId} shell screencap -p ${remotePath}`);
        
        // Pull screenshot to local
        await execAsync(`adb -s ${deviceId} pull ${remotePath} "${localPath}"`);
        
        // Clean up remote file
        await execAsync(`adb -s ${deviceId} shell rm ${remotePath}`);

        return { success: true, filename, path: localPath };
      }
    } catch (error) {
      console.error(`❌ Error taking screenshot for ${deviceId}:`, error.message);
      return { success: false, message: error.message };
    }
  }

  async getDeviceState(deviceId) {
    try {
      const commands = {
        battery: `adb -s ${deviceId} shell dumpsys battery | grep level`,
        memory: `adb -s ${deviceId} shell dumpsys meminfo | grep "Total RAM"`,
        storage: `adb -s ${deviceId} shell df /data | tail -1`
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

      return {
        battery: this.parseBatteryLevel(results.battery),
        memory: results.memory,
        storage: this.parseStorageInfo(results.storage)
      };
    } catch (error) {
      console.error(`❌ Error getting device state for ${deviceId}:`, error.message);
      return {};
    }
  }

  parseBatteryLevel(batteryOutput) {
    const match = batteryOutput.match(/level: (\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  parseStorageInfo(storageOutput) {
    const parts = storageOutput.trim().split(/\s+/);
    if (parts.length >= 4) {
      return { used: parts[2], available: parts[3] };
    }
    return { used: 'Unknown', available: 'Unknown' };
  }

  buildLogcatArgs(deviceId, filters = {}) {
    const args = ['-s', deviceId, 'logcat', '-v', 'threadtime'];
    
    // Add buffer type if specified
    if (filters.buffer) {
      args.push('-b', filters.buffer);
    }
    
    // Add log level filter
    if (filters.minLevel) {
      args.push('*:' + filters.minLevel);
    }
    
    // Add tag filters
    if (filters.tags && filters.tags.length > 0) {
      // Clear default and add specific tags
      args.push('-s');
      filters.tags.forEach(tag => {
        args.push(tag + ':V');
      });
    }
    
    // Add package filter (grep style)
    if (filters.package) {
      // We'll handle this in parsing since logcat doesn't directly support package filtering
    }
    
    return args;
  }

  parseLogLine(line) {
    // Parse Android logcat threadtime format:
    // MM-DD HH:MM:SS.mmm  PID  TID LEVEL TAG: message
    const threadtimeRegex = /^(\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3})\s+(\d+)\s+(\d+)\s+([VDIWEF])\s+([^:]+):\s*(.*)$/;
    
    const match = line.match(threadtimeRegex);
    if (!match) {
      // Handle continuation lines or malformed logs
      return {
        level: 'V',
        tag: 'System',
        pid: '0',
        tid: '0',
        message: line,
        raw: line,
        datetime: new Date().toISOString()
      };
    }
    
    const [, datetime, pid, tid, level, tag, message] = match;
    
    return {
      level: level,
      tag: tag.trim(),
      pid: pid,
      tid: tid,
      message: message.trim(),
      raw: line,
      datetime: this.parseLogTime(datetime)
    };
  }

  parseLogTime(timeStr) {
    // Convert MM-DD HH:MM:SS.mmm to ISO string
    const currentYear = new Date().getFullYear();
    const [datePart, timePart] = timeStr.split(' ');
    const [month, day] = datePart.split('-');
    const [hour, minute, second] = timePart.split(':');
    const [sec, ms] = second.split('.');
    
    const date = new Date(currentYear, month - 1, day, hour, minute, sec, ms);
    return date.toISOString();
  }

  // Enhanced log stream with filters
  startLogStreamWithFilters(deviceId, socket, filters) {
    this.startLogStream(deviceId, socket, filters);
  }

  // Get available log buffers
  async getLogBuffers(deviceId) {
    try {
      const { stdout } = await execAsync(`adb -s ${deviceId} logcat -g`);
      // Parse buffer information
      return {
        main: true,
        system: true,
        radio: true,
        events: true,
        crash: true
      };
    } catch (error) {
      return { main: true };
    }
  }

  // Clear logs
  async clearLogs(deviceId, buffer = 'all') {
    try {
      if (buffer === 'all') {
        await execAsync(`adb -s ${deviceId} logcat -c`);
      } else {
        await execAsync(`adb -s ${deviceId} logcat -b ${buffer} -c`);
      }
      return { success: true, message: 'Logs cleared successfully' };
    } catch (error) {
      console.error(`❌ Error clearing logs for ${deviceId}:`, error.message);
      return { success: false, message: error.message };
    }
  }

  // Get log statistics
  async getLogStats(deviceId) {
    try {
      const { stdout } = await execAsync(`adb -s ${deviceId} logcat -g`);
      return { success: true, stats: stdout };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

module.exports = ADBService;
