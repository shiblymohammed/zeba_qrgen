import React, { useState, Component, type ErrorInfo, type ReactNode } from 'react';
import StatsOverview from '../components/dashboard/StatsOverview';
import LocationList from '../components/dashboard/LocationList';
import ScanLogs from '../components/dashboard/ScanLogs';
import ExportButton from '../components/dashboard/ExportButton';
import './DashboardPage.css';

// Error Boundary Component
interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Dashboard Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h3>Something went wrong</h3>
          <p>{this.state.error?.message || 'An unexpected error occurred'}</p>
          <button onClick={() => window.location.reload()}>Reload Page</button>
        </div>
      );
    }

    return this.props.children;
  }
}

const DashboardPage: React.FC = () => {
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <div className="dashboard-actions">
          <ExportButton />
          <button onClick={handleRefresh} className="refresh-button">
            <span className="refresh-icon">↻</span>
            Refresh
          </button>
        </div>
      </div>

      <ErrorBoundary key={refreshKey}>
        <div className="dashboard-content">
          <StatsOverview key={`stats-${refreshKey}`} />
          
          <div className="dashboard-grid">
            <div className="dashboard-section">
              <LocationList key={`locations-${refreshKey}`} />
            </div>
            
            <div className="dashboard-section">
              <ScanLogs key={`logs-${refreshKey}`} />
            </div>
          </div>
        </div>
      </ErrorBoundary>
    </div>
  );
};

export default DashboardPage;
