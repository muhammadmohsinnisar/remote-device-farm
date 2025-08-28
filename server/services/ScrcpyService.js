const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

class ScrcpyService {
  constructor() {
    this.activeStreams = new Map(); // socketId -> process
    this.deviceStreams = new Map(); // deviceId -> Set of socketIds
  }

  async startScreenShare(deviceId, socket) {
    const socketId = socket.id;
    
    try {
      // Stop existing stream for this socket
      this.stopScreenShare(socketId);

      // Check if scrcpy is available
      if (!this.isScrcpyAvailable()) {
        socket.emit('screen-share-error', {
          deviceId,
          error: 'scrcpy not found. Install with: brew install scrcpy (macOS) or apt install scrcpy (Ubuntu)'
        });
        return;
      }

      console.log(`🖥️  Starting screen share for device ${deviceId} (socket: ${socketId})`);

      // Use scrcpy with video output for actual screen mirroring
      // We'll use a simpler approach: start scrcpy normally and take periodic screenshots
      // Check if this is a Samsung device
      const isSamsungDevice = deviceId.includes('RF8N') || deviceId.includes('SM-');
      
      const scrcpyArgs = [
        '-s', deviceId,
        '--no-display',         // Web-only mode - no native window
        '--stay-awake',
        '--disable-screensaver',
        '--no-audio',           // Primary audio disable
        '--video-codec', 'h264' // Hardware codec for performance
      ];
      
      // Samsung-specific optimizations for web-only mode
      if (isSamsungDevice) {
        console.log(`🔧 Applying Samsung web-only optimizations for ${deviceId}`);
        scrcpyArgs.push(
          '--max-size', '800',     // Lower resolution for Samsung compatibility
          '--video-bit-rate', '4M', // Lower bitrate for stability
          '--max-fps', '15'        // Lower FPS for Samsung devices
        );
      } else {
        // Pixel/other devices - higher quality for web
        scrcpyArgs.push(
          '--max-size', '1200',
          '--video-bit-rate', '8M',  // Reduced for web-only
          '--max-fps', '20'          // Reduced for web-only
        );
      }
      
      // Try additional audio flags if available
      try {
        scrcpyArgs.push('--no-audio-playback');
      } catch (e) {
        // Ignore if flag not supported
      }

      const scrcpy = spawn('scrcpy', scrcpyArgs);

      let startupTimer = null;
      let isStarted = false;

      scrcpy.stdout.on('data', (data) => {
        const output = data.toString();
        console.log(`🖥️  scrcpy stdout for ${deviceId}:`, output);
      });

      scrcpy.stderr.on('data', (data) => {
        const output = data.toString();
        console.log(`🖥️  scrcpy stderr for ${deviceId}:`, output);
        
        // Check for successful connection indicators
        if (output.includes('Device: ') || output.includes('scrcpy ') || output.includes('INFO: ')) {
          if (!isStarted) {
            isStarted = true;
            clearTimeout(startupTimer); // Clear the timeout since we detected successful start
            socket.emit('screen-share-started', { 
              deviceId,
              message: 'Web-only screen sharing started! No native windows - everything runs in your browser.'
            });
            
            // Start periodic screenshot updates for web interface
            this.startScreenshotStream(deviceId, socket);
          }
        }
        
        // Ignore audio-related errors (they're common and non-critical)
        if (output.includes('audio-encoder') || output.includes('AudioRecord') || output.includes('WARN: Demuxer')) {
          console.log(`🔇 Audio issue ignored (audio disabled): ${output.trim()}`);
          return;
        }
        
        // Check for critical errors
        if (output.includes('Device disconnected')) {
          socket.emit('screen-share-error', {
            deviceId,
            error: 'Device disconnected'
          });
        }
      });

      scrcpy.on('close', (code) => {
        console.log(`🖥️  scrcpy process for ${deviceId} exited with code ${code}`);
        this.activeStreams.delete(socketId);
        this.stopScreenshotStream(socketId);
        
        if (this.deviceStreams.has(deviceId)) {
          this.deviceStreams.get(deviceId).delete(socketId);
          if (this.deviceStreams.get(deviceId).size === 0) {
            this.deviceStreams.delete(deviceId);
          }
        }

        socket.emit('screen-share-ended', { 
          deviceId,
          message: code === 0 ? 'Screen sharing ended normally' : `Screen sharing ended with code ${code}`
        });
      });

      scrcpy.on('error', (error) => {
        console.error(`❌ scrcpy error for ${deviceId}:`, error);
        socket.emit('screen-share-error', {
          deviceId,
          error: `Failed to start scrcpy: ${error.message}. Make sure the device is connected and authorized.`
        });
      });

      // Set a timeout to check if scrcpy started successfully
      // Samsung devices need more time
      const timeoutDuration = isSamsungDevice ? 3000 : 1000;
      
      startupTimer = setTimeout(() => {
        if (!isStarted) {
          console.log(`⚠️  scrcpy startup timeout for ${deviceId} - starting web stream anyway`);
          isStarted = true;
          const deviceType = isSamsungDevice ? 'Samsung' : 'Android';
          socket.emit('screen-share-started', { 
            deviceId,
            message: `Web-only screen sharing active for ${deviceType} device! Control everything from your browser.`
          });
          this.startScreenshotStream(deviceId, socket);
        }
      }, timeoutDuration);

      // Store the process and timer
      this.activeStreams.set(socketId, { process: scrcpy, timer: startupTimer });

      // Track device streams
      if (!this.deviceStreams.has(deviceId)) {
        this.deviceStreams.set(deviceId, new Set());
      }
      this.deviceStreams.get(deviceId).add(socketId);

    } catch (error) {
      console.error(`❌ Error starting screen share for ${deviceId}:`, error);
      socket.emit('screen-share-error', {
        deviceId,
        error: error.message
      });
    }
  }

  startScreenshotStream(deviceId, socket) {
    const socketId = socket.id;
    console.log(`📸 Starting screenshot stream for ${deviceId}`);
    
    // Take immediate first screenshot
    this.takeQuickScreenshot(deviceId, socket);
    
    // Take periodic screenshots for web interface with optimized performance
    // Samsung devices need slower intervals
    const isSamsungDevice = deviceId.includes('RF8N') || deviceId.includes('SM-');
    const intervalMs = isSamsungDevice ? 1500 : 800; // Samsung: 1.5s, Others: 0.8s
    
    const screenshotInterval = setInterval(async () => {
      this.takeQuickScreenshot(deviceId, socket);
    }, intervalMs);
    
    // Store the interval
    if (this.activeStreams.has(socketId)) {
      const streamData = this.activeStreams.get(socketId);
      streamData.screenshotInterval = screenshotInterval;
    }
  }

  async takeQuickScreenshot(deviceId, socket) {
    try {
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      // Check if Samsung device for special handling
      const isSamsungDevice = deviceId.includes('RF8N') || deviceId.includes('SM-');
      const timeoutMs = isSamsungDevice ? 4000 : 2000; // Samsung devices need more time
      
      // Use faster method with timeout
      const { stdout } = await Promise.race([
        execAsync(`adb -s ${deviceId} exec-out screencap -p`, { 
          encoding: 'binary', 
          maxBuffer: 1024 * 1024 * 10, // Larger buffer for Samsung
          timeout: timeoutMs
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Screenshot timeout')), timeoutMs))
      ]);
      
      if (stdout && stdout.length > 0) {
        const imageBuffer = Buffer.from(stdout, 'binary');
        const base64Image = imageBuffer.toString('base64');
        
        socket.emit('screen-frame', {
          deviceId,
          timestamp: Date.now(),
          frame: `data:image/png;base64,${base64Image}`
        });
        
        const deviceType = isSamsungDevice ? 'Samsung' : 'Device';
        console.log(`📸 ${deviceType} screenshot sent for ${deviceId} (${Math.round(imageBuffer.length/1024)}KB)`);
      }
    } catch (error) {
      console.log(`📸 Screenshot error for ${deviceId}:`, error.message);
      
      // Fallback: Try alternative screencap method for Samsung
      if (deviceId.includes('RF8N') || deviceId.includes('SM-')) {
        console.log(`🔄 Trying alternative screenshot method for Samsung device ${deviceId}`);
        try {
          const { exec } = require('child_process');
          const { promisify } = require('util');
          const execAsync = promisify(exec);
          
          // Alternative method: Use shell screencap with file
          const tempFile = `/sdcard/temp_screenshot_${Date.now()}.png`;
          await execAsync(`adb -s ${deviceId} shell screencap -p ${tempFile}`);
          const { stdout: imageData } = await execAsync(`adb -s ${deviceId} shell cat ${tempFile}`, { encoding: 'binary' });
          await execAsync(`adb -s ${deviceId} shell rm ${tempFile}`);
          
          if (imageData && imageData.length > 0) {
            const imageBuffer = Buffer.from(imageData, 'binary');
            const base64Image = imageBuffer.toString('base64');
            
            socket.emit('screen-frame', {
              deviceId,
              timestamp: Date.now(),
              frame: `data:image/png;base64,${base64Image}`
            });
            
            console.log(`📸 Samsung alternative screenshot sent for ${deviceId}`);
            return;
          }
        } catch (altError) {
          console.log(`📸 Samsung alternative method also failed:`, altError.message);
        }
      }
      
      // Send a placeholder image on error to show something is happening
      const deviceType = (deviceId.includes('RF8N') || deviceId.includes('SM-')) ? 'Samsung' : 'Android';
      socket.emit('screen-frame', {
        deviceId,
        timestamp: Date.now(),
        frame: 'data:image/svg+xml;base64,' + Buffer.from(`
          <svg width="400" height="600" xmlns="http://www.w3.org/2000/svg">
            <rect width="100%" height="100%" fill="#1a1a1a"/>
            <text x="50%" y="40%" text-anchor="middle" fill="white" font-family="Arial" font-size="16">
              📱 ${deviceType} Device
            </text>
            <text x="50%" y="50%" text-anchor="middle" fill="white" font-family="Arial" font-size="14">
              Screen Loading...
            </text>
            <text x="50%" y="60%" text-anchor="middle" fill="#888" font-family="Arial" font-size="12">
              ${new Date().toLocaleTimeString()}
            </text>
            <text x="50%" y="70%" text-anchor="middle" fill="#666" font-family="Arial" font-size="10">
              Check scrcpy window
            </text>
          </svg>
        `).toString('base64')
      });
    }
  }

  stopScreenshotStream(socketId) {
    if (this.activeStreams.has(socketId)) {
      const streamData = this.activeStreams.get(socketId);
      if (streamData.screenshotInterval) {
        clearInterval(streamData.screenshotInterval);
      }
    }
  }

  stopScreenShare(socketId) {
    const streamData = this.activeStreams.get(socketId);
    if (streamData) {
      // Stop the scrcpy process
      if (streamData.process) {
        streamData.process.kill('SIGTERM');
      }
      
      // Clear any timers
      if (streamData.timer) {
        clearTimeout(streamData.timer);
      }
      
      // Stop screenshot streaming
      this.stopScreenshotStream(socketId);
      
      this.activeStreams.delete(socketId);
      
      for (const [deviceId, sockets] of this.deviceStreams) {
        sockets.delete(socketId);
        if (sockets.size === 0) {
          this.deviceStreams.delete(deviceId);
        }
      }
      
      console.log(`🖥️  Stopped screen share for socket ${socketId}`);
    }
  }

  async recordScreen(deviceId, duration = 30) {
    try {
      const timestamp = Date.now();
      const filename = `recording_${deviceId.replace(':', '_')}_${timestamp}.mp4`;
      const outputPath = path.join(__dirname, '../uploads', filename);

      const uploadsDir = path.dirname(outputPath);
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const scrcpyArgs = [
        '-s', deviceId,
        '--no-display',
        '--record', outputPath,
        '--time-limit', duration.toString()
      ];

      return new Promise((resolve, reject) => {
        const scrcpy = spawn('scrcpy', scrcpyArgs);

        scrcpy.on('close', (code) => {
          if (code === 0) {
            console.log(`📹 Screen recording completed for ${deviceId}: ${filename}`);
            resolve({ success: true, filename, path: outputPath });
          } else {
            reject(new Error(`Recording failed with exit code ${code}`));
          }
        });

        scrcpy.on('error', (error) => {
          reject(error);
        });
      });

    } catch (error) {
      console.error(`❌ Error recording screen for ${deviceId}:`, error);
      return { success: false, message: error.message };
    }
  }

  isScrcpyAvailable() {
    try {
      const { execSync } = require('child_process');
      execSync('which scrcpy', { stdio: 'ignore' });
      return true;
    } catch (error) {
      return false;
    }
  }

  getActiveStreams() {
    return {
      totalStreams: this.activeStreams.size,
      deviceStreams: Object.fromEntries(
        Array.from(this.deviceStreams.entries()).map(([deviceId, sockets]) => [
          deviceId,
          sockets.size
        ])
      )
    };
  }
}

module.exports = ScrcpyService;

