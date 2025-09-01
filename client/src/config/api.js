// API Configuration - Dynamic Backend URL Detection with CLI Override Support
class ApiConfig {
  constructor() {
    this.backendUrl = null;
    this.isInitialized = false;
    this.initPromise = null;
  }

  async initialize() {
    if (this.isInitialized) {
      return this.backendUrl;
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this._detectBackendUrl();
    this.backendUrl = await this.initPromise;
    this.isInitialized = true;
    return this.backendUrl;
  }

  async _detectBackendUrl() {
    // Priority order for backend URL detection:
    // 1. Server config endpoint (CLI override support)
    // 2. Environment variable (for Docker/production)
    // 3. Auto-detection based on current window location
    // 4. Fallback to localhost (development)

    try {
      // Try to fetch server configuration (supports CLI IP override)
      const configResponse = await fetch('/api/config');
      if (configResponse.ok) {
        const config = await configResponse.json();
        if (config.success && config.config.backendUrl) {
          console.log(`🌐 Backend URL from server config: ${config.config.backendUrl}`);
          console.log(`🎯 Server IP: ${config.config.serverIP} (CLI override supported)`);
          return config.config.backendUrl;
        }
      }
    } catch (error) {
      console.log(`⚠️  Failed to fetch server config, falling back to auto-detection:`, error.message);
    }

    // Fallback to environment variable
    if (process.env.REACT_APP_BACKEND_URL) {
      console.log(`🌐 Backend URL from environment: ${process.env.REACT_APP_BACKEND_URL}`);
      return process.env.REACT_APP_BACKEND_URL;
    }

    // Auto-detect based on current location
    const currentHost = window.location.hostname;
    const currentProtocol = window.location.protocol;
    
    // If we're accessing via network IP, use the same IP for backend
    if (currentHost !== 'localhost' && currentHost !== '127.0.0.1') {
      const autoUrl = `${currentProtocol}//${currentHost}:3001`;
      console.log(`🌐 Backend URL auto-detected: ${autoUrl}`);
      return autoUrl;
    }

    // Development fallback
    const fallbackUrl = 'http://localhost:3001';
    console.log(`🌐 Backend URL fallback: ${fallbackUrl}`);
    return fallbackUrl;
  }

  async getApiUrl(endpoint) {
    await this.initialize();
    // Remove leading slash if present to avoid double slashes
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    return `${this.backendUrl}/${cleanEndpoint}`;
  }

  async getWebSocketUrl() {
    await this.initialize();
    return this.backendUrl;
  }

  async getBackendUrl() {
    await this.initialize();
    return this.backendUrl;
  }

  // Method to update backend URL at runtime (useful for testing)
  updateBackendUrl(newUrl) {
    this.backendUrl = newUrl;
    this.isInitialized = true;
    console.log(`Backend URL updated to: ${this.backendUrl}`);
  }

  // Reset configuration (useful for testing)
  reset() {
    this.backendUrl = null;
    this.isInitialized = false;
    this.initPromise = null;
  }
}

// Export a singleton instance
const apiConfig = new ApiConfig();

// Debug logging in development
if (process.env.NODE_ENV === 'development') {
  // Initialize and log config on startup
  apiConfig.initialize().then((url) => {
    console.log(`🚀 API Config initialized successfully`);
    console.log(`📍 Backend URL: ${url}`);
    console.log(`🔧 Detection method: ${url.includes('localhost') ? 'Development fallback' : 'Dynamic detection'}`);
    console.log(`🖥️  Current window location: ${window.location.origin}`);
  }).catch((error) => {
    console.error('❌ Failed to initialize API config:', error);
  });
}

export default apiConfig;
