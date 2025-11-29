import React, { useEffect, useState } from 'react';
import api, { apiCall } from '../../utils/api';
import './ScanLogs.css';

interface ScanLog {
  id: string;
  locationId: string;
  locationName: string;
  scannedAt: string;
  userAgent: string | null;
  ipAddress: string | null;
}

interface ScanLogsResponse {
  logs: ScanLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface Location {
  id: string;
  locationName: string;
}

const ScanLogs: React.FC = () => {
  const [logs, setLogs] = useState<ScanLog[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [locationFilter, setLocationFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const limit = 20;

  // Fetch locations for filter dropdown
  useEffect(() => {
    const fetchLocations = async () => {
      const result = await apiCall<{ locations: Location[] }>(() => 
        api.get('/api/qr/locations?limit=100')
      );
      if (result.data) {
        setLocations(result.data.locations);
      }
    };
    fetchLocations();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    if (locationFilter) {
      params.append('locationId', locationFilter);
    }
    if (startDate) {
      params.append('startDate', startDate);
    }
    if (endDate) {
      params.append('endDate', endDate);
    }

    const result = await apiCall<ScanLogsResponse>(() => 
      api.get(`/api/scans/logs?${params.toString()}`)
    );

    if (result.error) {
      setError(result.error);
    } else if (result.data) {
      setLogs(result.data.logs);
      setTotalPages(result.data.pagination.totalPages);
      setTotal(result.data.pagination.total);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, [page, locationFilter, startDate, endDate]);

  const handleFilterChange = () => {
    setPage(1);
  };

  const clearFilters = () => {
    setLocationFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const formatTimestamp = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };

  const truncateUserAgent = (userAgent: string | null) => {
    if (!userAgent) return 'N/A';
    if (userAgent.length > 50) {
      return userAgent.substring(0, 50) + '...';
    }
    return userAgent;
  };

  const renderPagination = () => {
    const pages = [];
    const maxVisible = 5;
    let startPage = Math.max(1, page - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);

    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => setPage(i)}
          className={`page-button ${i === page ? 'active' : ''}`}
        >
          {i}
        </button>
      );
    }

    return (
      <div className="pagination">
        <button
          onClick={() => setPage(page - 1)}
          disabled={page === 1}
          className="page-button"
        >
          Previous
        </button>
        {startPage > 1 && (
          <>
            <button onClick={() => setPage(1)} className="page-button">1</button>
            {startPage > 2 && <span className="page-ellipsis">...</span>}
          </>
        )}
        {pages}
        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className="page-ellipsis">...</span>}
            <button onClick={() => setPage(totalPages)} className="page-button">{totalPages}</button>
          </>
        )}
        <button
          onClick={() => setPage(page + 1)}
          disabled={page === totalPages}
          className="page-button"
        >
          Next
        </button>
      </div>
    );
  };

  const hasActiveFilters = locationFilter || startDate || endDate;

  return (
    <div className="scan-logs">
      <div className="scan-logs-header">
        <h2>Scan Logs</h2>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label htmlFor="location-filter">Location:</label>
          <select
            id="location-filter"
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              handleFilterChange();
            }}
            className="filter-select"
          >
            <option value="">All Locations</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.locationName}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="start-date">Start Date:</label>
          <input
            id="start-date"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              handleFilterChange();
            }}
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label htmlFor="end-date">End Date:</label>
          <input
            id="end-date"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              handleFilterChange();
            }}
            className="filter-input"
          />
        </div>

        {hasActiveFilters && (
          <button onClick={clearFilters} className="clear-filters-button">
            Clear Filters
          </button>
        )}
      </div>

      {error && (
        <div className="error-message">
          <p>Failed to load scan logs: {error}</p>
          <button onClick={fetchLogs} className="retry-button">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="loading-skeleton">
          <div className="skeleton-row"></div>
          <div className="skeleton-row"></div>
          <div className="skeleton-row"></div>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="scan-logs-table">
              <thead>
                <tr>
                  <th>Location Name</th>
                  <th>Timestamp</th>
                  <th>User Agent</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="no-data">
                      {hasActiveFilters ? 'No scan logs found matching your filters' : 'No scan logs yet'}
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id}>
                      <td className="location-name">{log.locationName}</td>
                      <td className="timestamp">{formatTimestamp(log.scannedAt)}</td>
                      <td className="user-agent" title={log.userAgent || 'N/A'}>
                        {truncateUserAgent(log.userAgent)}
                      </td>
                      <td className="ip-address">{log.ipAddress || 'N/A'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {logs.length > 0 && (
            <div className="table-footer">
              <div className="results-info">
                Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, total)} of {total} scan logs
              </div>
              {totalPages > 1 && renderPagination()}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ScanLogs;
