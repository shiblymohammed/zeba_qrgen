import React, { useEffect, useState } from 'react';
import api, { apiCall } from '../../utils/api';
import './StatsOverview.css';

interface OverviewStats {
  totalScans: number;
  totalLocations: number;
  mostScannedLocation: {
    id: string;
    location_name: string;
    scan_count: number;
  } | null;
  scansToday: number;
  scansThisWeek: number;
  scansThisMonth: number;
}

const StatsOverview: React.FC = () => {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    
    const result = await apiCall<OverviewStats>(() => api.get('/api/analytics/overview'));
    
    if (result.error) {
      setError(result.error);
    } else {
      setStats(result.data);
    }
    
    setLoading(false);
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="stats-overview">
        <div className="stats-grid">
          <div className="stat-card skeleton">
            <div className="skeleton-title"></div>
            <div className="skeleton-value"></div>
          </div>
          <div className="stat-card skeleton">
            <div className="skeleton-title"></div>
            <div className="skeleton-value"></div>
          </div>
          <div className="stat-card skeleton">
            <div className="skeleton-title"></div>
            <div className="skeleton-value"></div>
          </div>
          <div className="stat-card skeleton">
            <div className="skeleton-title"></div>
            <div className="skeleton-value"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="stats-overview">
        <div className="error-message">
          <p>Failed to load statistics: {error}</p>
          <button onClick={fetchStats} className="retry-button">Retry</button>
        </div>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <div className="stats-overview">
      <div className="stats-grid">
        <div className="stat-card">
          <h3 className="stat-title">Total Scans</h3>
          <p className="stat-value">{stats.totalScans.toLocaleString()}</p>
        </div>
        
        <div className="stat-card">
          <h3 className="stat-title">Total Locations</h3>
          <p className="stat-value">{stats.totalLocations.toLocaleString()}</p>
        </div>
        
        <div className="stat-card">
          <h3 className="stat-title">Most Scanned Location</h3>
          <p className="stat-value">
            {stats.mostScannedLocation 
              ? `${stats.mostScannedLocation.location_name} (${stats.mostScannedLocation.scan_count})`
              : 'N/A'}
          </p>
        </div>
        
        <div className="stat-card">
          <h3 className="stat-title">Recent Activity</h3>
          <div className="stat-breakdown">
            <p>Today: {stats.scansToday}</p>
            <p>This Week: {stats.scansThisWeek}</p>
            <p>This Month: {stats.scansThisMonth}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsOverview;
