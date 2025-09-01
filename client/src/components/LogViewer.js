import React, { useState, useEffect, useRef, useMemo } from 'react';
import apiConfig from '../config/api';
import { 
  Filter, 
  Search, 
  Download, 
  Trash2, 
  Play, 
  Pause, 
  X,
  Info,
  AlertTriangle,
  XCircle,
  Zap,
  Bug,
  FileText
} from 'lucide-react';

const LogViewer = ({ deviceId, socket, isStreaming, onToggleStreaming }) => {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [filters, setFilters] = useState({
    levels: ['V', 'D', 'I', 'W', 'E', 'F'], // All levels enabled by default
    searchText: '',
    selectedTags: [],
    package: '',
    buffer: 'main'
  });
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [availableTags, setAvailableTags] = useState(new Set());
  const [tagFilter, setTagFilter] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  
  const logViewerRef = useRef(null);
  const maxLogs = 10000; // Limit logs for performance

  const logLevels = [
    { id: 'V', label: 'Verbose', color: '#6b7280', icon: FileText },
    { id: 'D', label: 'Debug', color: '#3b82f6', icon: Bug },
    { id: 'I', label: 'Info', color: '#10b981', icon: Info },
    { id: 'W', label: 'Warning', color: '#f59e0b', icon: AlertTriangle },
    { id: 'E', label: 'Error', color: '#ef4444', icon: XCircle },
    { id: 'F', label: 'Fatal', color: '#dc2626', icon: Zap }
  ];

  const bufferTypes = [
    { id: 'main', label: 'Main' },
    { id: 'system', label: 'System' },
    { id: 'radio', label: 'Radio' },
    { id: 'events', label: 'Events' },
    { id: 'crash', label: 'Crash' }
  ];

  useEffect(() => {
    if (!socket) return;

    const handleLog = (logData) => {
      if (logData.deviceId === deviceId) {
        const newLog = {
          id: Date.now() + Math.random(),
          timestamp: new Date().toISOString(),
          ...logData
        };

        setLogs(prevLogs => {
          const updated = [...prevLogs, newLog].slice(-maxLogs);
          return updated;
        });

        // Update available tags
        if (logData.tag) {
          setAvailableTags(prev => new Set([...prev, logData.tag]));
        }
      }
    };

    socket.on('device-log', handleLog);

    return () => {
      socket.off('device-log', handleLog);
    };
  }, [socket, deviceId]);

  // Filter logs based on current filters
  useEffect(() => {
    const filtered = logs.filter(log => {
      // Level filter
      if (!filters.levels.includes(log.level)) return false;
      
      // Search text filter
      if (filters.searchText && !log.message?.toLowerCase().includes(filters.searchText.toLowerCase())) {
        return false;
      }
      
      // Tag filter
      if (filters.selectedTags.length > 0 && !filters.selectedTags.includes(log.tag)) {
        return false;
      }
      
      // Package filter (search in message for package name)
      if (filters.package && !log.message?.toLowerCase().includes(filters.package.toLowerCase())) {
        return false;
      }
      
      return true;
    });
    
    setFilteredLogs(filtered);
  }, [logs, filters]);

  // Auto scroll to bottom
  useEffect(() => {
    if (autoScroll && logViewerRef.current) {
      logViewerRef.current.scrollTop = logViewerRef.current.scrollHeight;
    }
  }, [filteredLogs, autoScroll]);

  const startLogging = () => {
    if (socket) {
      socket.emit('subscribe-logs', { 
        deviceId, 
        filters: {
          minLevel: getMinLogLevel(),
          tags: filters.selectedTags,
          buffer: filters.buffer,
          package: filters.package
        }
      });
      onToggleStreaming(true);
    }
  };

  const stopLogging = () => {
    onToggleStreaming(false);
  };

  const getMinLogLevel = () => {
    const levelOrder = ['V', 'D', 'I', 'W', 'E', 'F'];
    for (let level of levelOrder) {
      if (filters.levels.includes(level)) {
        return level;
      }
    }
    return 'V';
  };

  const clearLogs = async () => {
    try {
      const apiUrl = await apiConfig.getApiUrl(`api/devices/${encodeURIComponent(deviceId)}/logs/clear`);
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ buffer: filters.buffer })
      });
      
      if (response.ok) {
        setLogs([]);
        setFilteredLogs([]);
      }
    } catch (error) {
      console.error('Error clearing logs:', error);
    }
  };

  const exportLogs = () => {
    const logText = filteredLogs.map(log => 
      `${log.datetime} ${log.pid}/${log.tid} ${log.level}/${log.tag}: ${log.message}`
    ).join('\n');
    
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deviceId}_logs_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const toggleLogLevel = (level) => {
    setFilters(prev => ({
      ...prev,
      levels: prev.levels.includes(level)
        ? prev.levels.filter(l => l !== level)
        : [...prev.levels, level]
    }));
  };

  const addTagFilter = (tag) => {
    if (tag && !filters.selectedTags.includes(tag)) {
      setFilters(prev => ({
        ...prev,
        selectedTags: [...prev.selectedTags, tag]
      }));
      setTagFilter('');
    }
  };

  const removeTagFilter = (tag) => {
    setFilters(prev => ({
      ...prev,
      selectedTags: prev.selectedTags.filter(t => t !== tag)
    }));
  };

  const getLogLevelIcon = (level) => {
    const levelInfo = logLevels.find(l => l.id === level);
    if (!levelInfo) return FileText;
    return levelInfo.icon;
  };

  const getLogLevelColor = (level) => {
    const levelInfo = logLevels.find(l => l.id === level);
    return levelInfo?.color || '#6b7280';
  };

  const filteredAvailableTags = useMemo(() => {
    return Array.from(availableTags)
      .filter(tag => tag.toLowerCase().includes(tagFilter.toLowerCase()))
      .sort();
  }, [availableTags, tagFilter]);

  return (
    <div className="card">
      <div className="card-header">
        <div className="log-header-main">
          <div className="log-header-left">
            <h3 className="text-lg font-semibold">Device Logs</h3>
            <div className="log-stats">
              <span className="text-sm text-gray-500">
                {filteredLogs.length} / {logs.length} logs
              </span>
              {isStreaming && (
                <span className="status-badge status-online">
                  Live
                </span>
              )}
            </div>
          </div>
          
          <div className="log-controls">
            <button
              onClick={() => setAutoScroll(!autoScroll)}
              className={`btn btn-sm ${autoScroll ? 'btn-primary' : 'btn-secondary'}`}
              title="Auto scroll"
            >
              {autoScroll ? '🔒' : '🔓'}
            </button>
            
            <button
              onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
              className={`btn btn-sm ${isFilterPanelOpen ? 'btn-primary' : 'btn-secondary'}`}
            >
              <Filter size={16} />
              Filters
            </button>
            
            <button onClick={exportLogs} className="btn btn-secondary btn-sm">
              <Download size={16} />
              Export
            </button>
            
            <button onClick={clearLogs} className="btn btn-secondary btn-sm">
              <Trash2 size={16} />
              Clear
            </button>
            
            {/* Always show button for testing - will show current state */}
            <button 
              onClick={!isStreaming ? startLogging : stopLogging}
              className={`btn btn-sm ${!isStreaming ? 'btn-primary' : 'btn-danger'}`}
              style={{ 
                minWidth: '80px',
                backgroundColor: !isStreaming ? '#2563eb' : '#dc2626',
                color: 'white',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              {!isStreaming ? <Play size={16} /> : <Pause size={16} />}
              {!isStreaming ? 'Start Logs' : 'Stop Logs'}
            </button>
          </div>
        </div>
        
        {/* Filter Panel */}
        {isFilterPanelOpen && (
          <div className="log-filter-panel">
            {/* Search */}
            <div className="filter-section">
              <label className="filter-label">Search Message</label>
              <div className="search-input-wrapper">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search in log messages..."
                  value={filters.searchText}
                  onChange={(e) => setFilters(prev => ({ ...prev, searchText: e.target.value }))}
                  className="form-input search-input"
                />
              </div>
            </div>
            
            {/* Log Levels */}
            <div className="filter-section">
              <label className="filter-label">Log Levels</label>
              <div className="log-levels-grid">
                {logLevels.map(level => {
                  const Icon = level.icon;
                  const isActive = filters.levels.includes(level.id);
                  return (
                    <button
                      key={level.id}
                      onClick={() => toggleLogLevel(level.id)}
                      className={`log-level-btn ${isActive ? 'active' : ''}`}
                      style={{ 
                        '--level-color': level.color,
                        backgroundColor: isActive ? level.color + '20' : 'transparent',
                        borderColor: isActive ? level.color : 'rgba(255,255,255,0.2)',
                        color: isActive ? level.color : 'rgba(255,255,255,0.7)'
                      }}
                    >
                      <Icon size={14} />
                      <span>{level.id}</span>
                      <span className="level-label">{level.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            
            {/* Tag Filters */}
            <div className="filter-section">
              <label className="filter-label">Filter by Tags</label>
              <div className="tag-filter-wrapper">
                <input
                  type="text"
                  placeholder="Add tag filter..."
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      addTagFilter(tagFilter);
                    }
                  }}
                  className="form-input"
                />
                {tagFilter && filteredAvailableTags.length > 0 && (
                  <div className="tag-suggestions">
                    {filteredAvailableTags.slice(0, 10).map(tag => (
                      <button
                        key={tag}
                        onClick={() => addTagFilter(tag)}
                        className="tag-suggestion"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              {filters.selectedTags.length > 0 && (
                <div className="selected-tags">
                  {filters.selectedTags.map(tag => (
                    <span key={tag} className="tag-chip">
                      {tag}
                      <button
                        onClick={() => removeTagFilter(tag)}
                        className="tag-remove"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            
            {/* Package Filter */}
            <div className="filter-section">
              <label className="filter-label">Package Filter</label>
              <input
                type="text"
                placeholder="Filter by package name..."
                value={filters.package}
                onChange={(e) => setFilters(prev => ({ ...prev, package: e.target.value }))}
                className="form-input"
              />
            </div>
            
            {/* Buffer Selection */}
            <div className="filter-section">
              <label className="filter-label">Log Buffer</label>
              <select
                value={filters.buffer}
                onChange={(e) => setFilters(prev => ({ ...prev, buffer: e.target.value }))}
                className="form-input"
              >
                {bufferTypes.map(buffer => (
                  <option key={buffer.id} value={buffer.id}>
                    {buffer.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
      
      <div className="card-body p-0">
        <div ref={logViewerRef} className="enhanced-log-viewer">
          {filteredLogs.length === 0 ? (
            <div className="log-empty-state">
              <FileText size={48} color="rgba(255, 255, 255, 0.5)" />
              <p>No logs to display</p>
              <p className="text-sm">
                {logs.length === 0 
                  ? "Click 'Start' to begin logging" 
                  : "Adjust filters to see logs"
                }
              </p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const Icon = getLogLevelIcon(log.level);
              const color = getLogLevelColor(log.level);
              
              return (
                <div key={log.id} className="log-entry" style={{ '--level-color': color }}>
                  <div className="log-meta">
                    <div className="log-level">
                      <Icon size={12} style={{ color }} />
                      <span style={{ color }}>{log.level}</span>
                    </div>
                    <div className="log-time">
                      {new Date(log.datetime).toLocaleTimeString()}
                    </div>
                    <div className="log-process">
                      {log.pid}/{log.tid}
                    </div>
                    <div className="log-tag">
                      {log.tag}
                    </div>
                  </div>
                  <div className="log-message">
                    {log.message}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default LogViewer;
