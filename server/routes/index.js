const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Configure multer for APK uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const originalName = file.originalname.replace(/\s+/g, '_');
    cb(null, `${timestamp}_${originalName}`);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.android.package-archive' || 
        file.originalname.endsWith('.apk')) {
      cb(null, true);
    } else {
      cb(new Error('Only APK files are allowed'), false);
    }
  },
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB limit
  }
});

// Device routes
router.get('/devices', async (req, res) => {
  try {
    const deviceManager = req.app.locals.deviceManager;
    const devices = await deviceManager.discoverDevices();
    res.json({ success: true, devices });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/devices/:deviceId', async (req, res) => {
  try {
    const deviceManager = req.app.locals.deviceManager;
    const device = deviceManager.getDevice(req.params.deviceId);
    
    if (!device) {
      return res.status(404).json({ success: false, error: 'Device not found' });
    }

    res.json({ success: true, device });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/devices/:deviceId/enable-network', async (req, res) => {
  try {
    const deviceManager = req.app.locals.deviceManager;
    const success = await deviceManager.enableNetworkAdb(req.params.deviceId);
    
    res.json({ 
      success, 
      message: success ? 'Network ADB enabled' : 'Failed to enable network ADB' 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/devices/connect', async (req, res) => {
  try {
    const { ip, port = 5555 } = req.body;
    const deviceManager = req.app.locals.deviceManager;
    const success = await deviceManager.connectNetworkDevice(ip, port);
    
    res.json({ 
      success, 
      message: success ? 'Device connected' : 'Failed to connect device' 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Client configuration endpoint
router.get('/config', (req, res) => {
  try {
    const serverIP = req.app.locals.serverIP || 'localhost';
    const port = process.env.PORT || 3001;
    
    res.json({
      success: true,
      config: {
        backendUrl: `http://${serverIP}:${port}`,
        serverIP: serverIP,
        port: port,
        timestamp: Date.now()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get server configuration',
      error: error.message
    });
  }
});

// APK management routes
router.post('/devices/:deviceId/install', upload.single('apk'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No APK file provided' });
    }

    const adbService = req.app.locals.adbService;
    const result = await adbService.installApk(req.params.deviceId, req.file.path);
    
    // Clean up uploaded file
    fs.unlinkSync(req.file.path);
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/devices/:deviceId/apps', async (req, res) => {
  try {
    const adbService = req.app.locals.adbService;
    const apps = await adbService.getInstalledApps(req.params.deviceId);
    res.json({ success: true, apps });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/devices/:deviceId/apps/:packageName/launch', async (req, res) => {
  try {
    const adbService = req.app.locals.adbService;
    const result = await adbService.launchApp(req.params.deviceId, req.params.packageName);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Device control routes
router.post('/devices/:deviceId/input', async (req, res) => {
  try {
    const { type, x, y, text } = req.body;
    const adbService = req.app.locals.adbService;
    const result = await adbService.sendInput(req.params.deviceId, type, x, y, text);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Enhanced screenshot endpoint with download support
router.post('/devices/:deviceId/screenshot', async (req, res) => {
  try {
    const { download = false } = req.body;
    const adbService = req.app.locals.adbService;
    
    if (download) {
      // Return screenshot data for direct browser download
      const result = await adbService.takeScreenshot(req.params.deviceId, true);
      
      if (result.success) {
        // Send as downloadable file
        const imageBuffer = Buffer.from(result.data, 'base64');
        
        res.set({
          'Content-Type': 'image/png',
          'Content-Disposition': `attachment; filename="${result.filename}"`,
          'Content-Length': imageBuffer.length
        });
        
        res.send(imageBuffer);
      } else {
        res.status(500).json(result);
      }
    } else {
      // Original behavior: save to server
      const result = await adbService.takeScreenshot(req.params.deviceId);
      res.json(result);
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// New endpoint for getting screenshot as base64 data
router.get('/devices/:deviceId/screenshot/data', async (req, res) => {
  try {
    const adbService = req.app.locals.adbService;
    const result = await adbService.takeScreenshot(req.params.deviceId, true);
    
    if (result.success) {
      res.json({
        success: true,
        filename: result.filename,
        data: `data:${result.mimeType};base64,${result.data}`,
        size: result.size
      });
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/devices/:deviceId/state', async (req, res) => {
  try {
    const adbService = req.app.locals.adbService;
    const state = await adbService.getDeviceState(req.params.deviceId);
    res.json({ success: true, state });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Screen recording routes
router.post('/devices/:deviceId/record', async (req, res) => {
  try {
    const { duration = 30 } = req.body;
    const scrcpyService = req.app.locals.scrcpyService;
    const result = await scrcpyService.recordScreen(req.params.deviceId, duration);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// System info routes
router.get('/system/info', (req, res) => {
  const scrcpyService = req.app.locals.scrcpyService;
  const deviceManager = req.app.locals.deviceManager;
  
  res.json({
    success: true,
    info: {
      totalDevices: deviceManager.getAllDevices().length,
      activeDevices: deviceManager.getAllDevices().filter(d => d.status === 'available').length,
      activeStreams: scrcpyService.getActiveStreams(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      scrcpyAvailable: scrcpyService.isScrcpyAvailable()
    }
  });
});

// Enhanced log routes
router.post('/devices/:deviceId/logs/clear', async (req, res) => {
  try {
    const { buffer = 'all' } = req.body;
    const adbService = req.app.locals.adbService;
    const result = await adbService.clearLogs(req.params.deviceId, buffer);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/devices/:deviceId/logs/stats', async (req, res) => {
  try {
    const adbService = req.app.locals.adbService;
    const result = await adbService.getLogStats(req.params.deviceId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/devices/:deviceId/logs/buffers', async (req, res) => {
  try {
    const adbService = req.app.locals.adbService;
    const buffers = await adbService.getLogBuffers(req.params.deviceId);
    res.json({ success: true, buffers });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// File serving routes
router.get('/uploads/:filename', (req, res) => {
  const filePath = path.join(__dirname, '../uploads', req.params.filename);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ success: false, error: 'File not found' });
  }
});

module.exports = router;
