import React, { useState, useEffect } from 'react';
import { Activity, Cpu, HardDrive, AlertTriangle, Bell, BellOff } from 'lucide-react';

const ServerMonitor = () => {
  const [metrics, setMetrics] = useState({
    cpu: 0,
    memory: 0,
    disk: 0,
    timestamp: new Date()
  });
  const [alerts, setAlerts] = useState([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [history, setHistory] = useState({ cpu: [], memory: [], disk: [] });

  const [isConnected, setIsConnected] = useState(false);

  // Fetch real server metrics from backend
  const fetchMetrics = async () => {
    try {
      const response = await fetch('http://backend:8008/metrics');
      const data = await response.json();
      
      const newMetrics = {
        cpu: data.cpu,
        memory: data.memory,
        disk: data.disk,
        timestamp: new Date(data.timestamp)
      };
      
      setMetrics(newMetrics);
      setIsConnected(true);
      
      // Update history (keep last 20 points)
      setHistory(prev => ({
        cpu: [...prev.cpu.slice(-19), newMetrics.cpu],
        memory: [...prev.memory.slice(-19), newMetrics.memory],
        disk: [...prev.disk.slice(-19), newMetrics.disk]
      }));
      
      // Check for alerts
      checkAlerts(newMetrics);
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
      setIsConnected(false);
    }
  };

  const checkAlerts = (metrics) => {
    const threshold = 80;
    const newAlerts = [];
    
    if (metrics.cpu > threshold) {
      newAlerts.push({
        id: Date.now() + 'cpu',
        type: 'CPU',
        value: metrics.cpu.toFixed(1),
        timestamp: new Date()
      });
    }
    
    if (metrics.memory > threshold) {
      newAlerts.push({
        id: Date.now() + 'memory',
        type: 'Memory',
        value: metrics.memory.toFixed(1),
        timestamp: new Date()
      });
    }
    
    if (metrics.disk > threshold) {
      newAlerts.push({
        id: Date.now() + 'disk',
        type: 'Disk',
        value: metrics.disk.toFixed(1),
        timestamp: new Date()
      });
    }
    
    if (newAlerts.length > 0 && notificationsEnabled) {
      setAlerts(prev => [...newAlerts, ...prev].slice(0, 10));
      
      // Browser notification
      if ('Notification' in window && Notification.permission === 'granted') {
        newAlerts.forEach(alert => {
          new Notification('⚠️ Server Alert', {
            body: `${alert.type} usage is at ${alert.value}%!`,
            icon: '🔴'
          });
        });
      }
    }
  };

  useEffect(() => {
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    
    // Fetch metrics every 5 seconds
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 5000);
    
    return () => clearInterval(interval);
  }, [notificationsEnabled]);

  const getColor = (value) => {
    if (value >= 80) return 'text-red-500';
    if (value >= 60) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getBarColor = (value) => {
    if (value >= 80) return 'bg-red-500';
    if (value >= 60) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const MetricCard = ({ icon: Icon, title, value, history }) => (
    <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Icon className={`w-8 h-8 ${getColor(value)}`} />
          <div>
            <h3 className="text-sm font-medium text-gray-600">{title}</h3>
            <p className={`text-3xl font-bold ${getColor(value)}`}>
              {value.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
        <div 
          className={`h-full ${getBarColor(value)} transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
      </div>
      
      {/* Mini chart */}
      <div className="mt-4 h-12 flex items-end gap-1">
        {history.map((val, idx) => (
          <div 
            key={idx} 
            className={`flex-1 ${getBarColor(val)} rounded-t transition-all`}
            style={{ height: `${val}%` }}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-blue-500" />
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Server Monitor</h1>
                <p className="text-sm text-gray-600">
                  {isConnected ? (
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                      Connected - Last updated: {metrics.timestamp.toLocaleTimeString()}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                      Disconnected - Check if backend is running on localhost:8008
                    </span>
                  )}
                </p>
              </div>
            </div>
            
            <button
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                notificationsEnabled 
                  ? 'bg-blue-500 text-white hover:bg-blue-600' 
                  : 'bg-gray-300 text-gray-600 hover:bg-gray-400'
              }`}
            >
              {notificationsEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
              {notificationsEnabled ? 'Notifications On' : 'Notifications Off'}
            </button>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <MetricCard 
            icon={Cpu} 
            title="CPU Usage" 
            value={metrics.cpu} 
            history={history.cpu}
          />
          <MetricCard 
            icon={Activity} 
            title="Memory Usage" 
            value={metrics.memory} 
            history={history.memory}
          />
          <MetricCard 
            icon={HardDrive} 
            title="Disk Usage" 
            value={metrics.disk} 
            history={history.disk}
          />
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-6 h-6 text-red-500" />
              <h2 className="text-xl font-bold text-gray-800">Recent Alerts</h2>
            </div>
            
            <div className="space-y-2">
              {alerts.map(alert => (
                <div 
                  key={alert.id}
                  className="flex items-center justify-between p-3 bg-red-50 border-l-4 border-red-500 rounded"
                >
                  <div>
                    <span className="font-semibold text-red-700">{alert.type}</span>
                    <span className="text-gray-600"> usage exceeded 80% </span>
                    <span className="font-bold text-red-600">({alert.value}%)</span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {alert.timestamp.toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Setup Instructions */}
        <div className="mt-6 bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
          <p className="text-sm text-blue-700 mt-2">
            {isConnected ? '✅ Successfully fetching real-time metrics' : '❌ Unable to connect - make sure the Python backend is running'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ServerMonitor;